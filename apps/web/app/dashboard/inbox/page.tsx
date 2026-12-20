'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Ban, Bot, Check, FlaskConical, Hand, Lock, Mail, MessageCircle, Search, Send, User, X } from 'lucide-react'
import {
  api, canWrite, CHANNEL_LABEL, CLASSIFICATION_LABEL, describeError, STATUS_LABEL, type Conversation, type Message,
} from '@/lib/api'
import { cn, formatDateTime, timeAgo } from '@/lib/format'
import { Avatar, Badge, Button, Card, EmptyState, Input, Modal, Notice, PageHeader, Select, Textarea } from '@/components'
import { useWorkspace } from '../workspace-context'

type Filter = 'all' | 'approval' | 'human'

const STATUS_VARIANT: Record<string, 'warning' | 'primary' | 'success' | 'neutral' | 'secondary'> = {
  AWAITING_APPROVAL: 'warning', HUMAN_HANDLING: 'secondary', AI_HANDLING: 'primary', RESOLVED: 'success', OPEN: 'neutral',
}

function DeliveryBadge({ status }: { status: string }) {
  switch (status) {
    case 'pending_approval': return <Badge variant="warning" dot>Generated draft · awaiting approval</Badge>
    case 'blocked_outbound_disabled': return <Badge variant="draft" icon={<Lock />}>Approved · NOT sent (outbound disabled)</Badge>
    case 'mock_sent': return <Badge variant="mock" dot>Approved · mock send only</Badge>
    case 'rejected': return <Badge variant="error" icon={<Ban />}>Rejected · never sent</Badge>
    default: return <Badge variant="neutral">{status}</Badge>
  }
}

function Bubble({ m }: { m: Message }) {
  if(m.sender_type==='human')return <div className="bubble-ai whitespace-pre-wrap">{m.content}<p>Staff reply · {m.delivery_status}</p></div>
  if (m.sender_type === 'customer') {
    return (
      <div className="flex max-w-[85%] gap-2">
        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600"><User className="h-4 w-4" /></span>
        <div>
          <div className="bubble-customer whitespace-pre-wrap text-body-md">{m.content}</div>
          <p className="mt-1 text-body-sm text-on-surface-variant">Customer · {m.delivery_status==='received'?'WhatsApp':'simulated inbound'} · {timeAgo(m.created_at)}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="ml-auto flex max-w-[88%] flex-row-reverse gap-2">
      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-container to-secondary text-white"><Bot className="h-4 w-4" /></span>
      <div className="min-w-0">
        <div className="bubble-ai whitespace-pre-wrap text-body-md">{m.content}</div>
        <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">
          {m.ai_classification && <Badge variant="outline" size="sm">{CLASSIFICATION_LABEL[m.ai_classification] ?? m.ai_classification}</Badge>}
          <DeliveryBadge status={m.delivery_status} />
        </div>
        <p className="mt-1 text-right font-code-sm text-code-sm text-on-surface-variant">
          {m.proposal&&<span className="block">Suggested details · {Object.entries(m.proposal.evidence).map(([field,value])=>field+' “'+value+'”').join(', ')} · Missing {m.proposal.missing.join(', ')} · {m.proposal.escalation}</span>}
          {m.sources?.map(s=><span className="block" key={s.id}>Context · {s.title} v{s.version}</span>)}{m.ai_provider ?? '?'} · {m.ai_model ?? '?'} · {timeAgo(m.created_at)}
        </p>
      </div>
    </div>
  )
}

export default function InboxPage() {
  const { workspace, role, ai, refresh: refreshShell } = useWorkspace()
  const base = `/api/inbox/${workspace.id}`
  const writable = canWrite(role)
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [pending, setPending] = useState<Message[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [simOpen, setSimOpen] = useState(false)
  const [form, setForm] = useState({ channel: 'WHATSAPP', customer_identifier: '', customer_name: '', content: '' })
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const refresh = useCallback(async (convId: string | null = selected) => {
    const [c, p] = await Promise.all([api<Conversation[]>(`${base}/conversations`), api<Message[]>(`${base}/approvals`)])
    setConvs(c)
    setPending(p)
    if (convId) setMessages(await api<Message[]>(`${base}/conversations/${convId}/messages`))
  }, [base, selected])

  useEffect(() => {
    const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('c') : null
    if (fromUrl) setSelected(fromUrl)
  }, [])

  useEffect(() => { refresh().catch(e => setError(e.message)) }, [refresh])

  const visible = useMemo(() => (convs ?? []).filter(c => {
    if (filter === 'approval' && c.status !== 'AWAITING_APPROVAL') return false
    if (filter === 'human' && c.status !== 'HUMAN_HANDLING') return false
    const q = query.trim().toLowerCase()
    return !q || [c.customer_name, c.customer_identifier, c.last_message].some(v => (v || '').toLowerCase().includes(q))
  }), [convs, filter, query])

  const conv = convs?.find(c => c.id === selected) ?? null

  const simulate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy('simulate')
    try {
      const res = await api<{ conversation_id: string }>(`${base}/messages`, { method: 'POST', json: form })
      setSelected(res.conversation_id)
      setForm(f => ({ ...f, content: '' }))
      setSimOpen(false)
      await refresh(res.conversation_id)
    } catch (err: any) {
      setError(describeError(err))
      setSimOpen(false)
      await refresh().catch(() => {})
    } finally {
      setBusy(null)
      refreshShell()
    }
  }

  const decide = async (id: string, action: 'approve' | 'reject') => {
    setError('')
    setBusy(id + action)
    try {
      const edited = edits[id]
      await api(`${base}/messages/${id}/${action}`, { method: 'POST', json: action === 'approve' && edited ? { edited_content: edited } : {} })
      await refresh()
      refreshShell()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  const pendingHere = pending.filter(p => p.conversation_id === selected)

  return (
    <div className="space-y-space-lg">
      <PageHeader
        title="Unified Inbox"
        subtitle="Review every AI draft before it could reach a customer. No live WhatsApp or email channel is connected: inbound messages are simulated."
        badges={pending.length > 0 ? <Badge variant="warning" dot>{pending.length} awaiting approval</Badge> : undefined}
        actions={<Button onClick={() => setSimOpen(true)} disabled={!writable} icon={<FlaskConical className="h-4 w-4" />}>Simulate inbound message</Button>}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {!writable && <Notice tone="warning">Your role is read-only: you can view conversations but not approve, reject or simulate messages.</Notice>}

      <div className="grid gap-gutter lg:grid-cols-12">
        {/* Conversation list */}
        <Card padding="none" className={cn('flex flex-col overflow-hidden lg:col-span-4', selected && 'hidden lg:flex')}>
          <div className="space-y-3 border-b border-outline-variant/40 p-space-md">
            <Input aria-label="Search conversations" placeholder="Search name, number or message" iconLeft={<Search />} value={query} onChange={e => setQuery(e.target.value)} />
            <div className="segmented w-full" role="tablist">
              {([['all', 'All'], ['approval', 'Approval'], ['human', 'Human']] as const).map(([k, label]) => {
                const count = k === 'all' ? convs?.length : convs?.filter(c => c.status === (k === 'approval' ? 'AWAITING_APPROVAL' : 'HUMAN_HANDLING')).length
                return (
                  <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={cn('segment flex-1', filter === k && 'segment-active')}>
                    {label} {count ? <span className="ml-1 text-on-surface-variant">{count}</span> : null}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="max-h-[65vh] flex-1 overflow-y-auto p-2">
            {convs === null && <p className="p-4 text-body-sm text-on-surface-variant">Loading…</p>}
            {convs && visible.length === 0 && (
              <div className="p-2"><EmptyState title={convs.length ? 'No matches' : 'No conversations yet'} description={convs.length ? 'Try another filter.' : 'Use “Simulate inbound message” to create one.'} /></div>
            )}
            {visible.map(c => (
              <button key={c.id} type="button" onClick={() => setSelected(c.id)}
                className={cn('mb-1 flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors', selected === c.id ? 'bg-primary-fixed/50 ring-1 ring-primary/25' : 'hover:bg-surface-container-low')}>
                <Avatar name={c.customer_name || c.customer_identifier} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-label-lg text-label-lg font-semibold">{c.customer_name || c.customer_identifier}</p>
                    <span className="shrink-0 text-body-sm text-on-surface-variant">{timeAgo(c.updated_at)}</span>
                  </div>
                  <p className="truncate text-body-sm text-on-surface-variant">{c.last_message}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant={c.channel === 'EMAIL' ? 'primary' : 'success'} size="sm" icon={c.channel === 'EMAIL' ? <Mail /> : <MessageCircle />}>{CHANNEL_LABEL[c.channel]}</Badge>
                    <Badge variant={STATUS_VARIANT[c.status] ?? 'neutral'} size="sm">{STATUS_LABEL[c.status] ?? c.status}</Badge>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {/* Thread */}
        <Card padding="none" className={cn('flex min-h-[60vh] flex-col overflow-hidden lg:col-span-8', !selected && 'hidden lg:flex')}>
          {!conv ? (
            <div className="flex flex-1 items-center justify-center p-space-lg">
              <EmptyState icon={<MessageCircle />} title="Select a conversation" description="Pick a thread on the left to read messages and review AI drafts." />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-outline-variant/40 p-space-md">
                <div className="flex min-w-0 items-center gap-3">
                  <button type="button" className="btn-ghost !p-1.5 lg:hidden" onClick={() => setSelected(null)} aria-label="Back to conversations"><ArrowLeft className="h-4 w-4" /></button>
                  <Avatar name={conv.customer_name || conv.customer_identifier} />
                  <div className="min-w-0">
                    <p className="truncate font-label-lg text-label-lg font-semibold">{conv.customer_name || conv.customer_identifier}</p>
                    <p className="truncate text-body-sm text-on-surface-variant">{CHANNEL_LABEL[conv.channel]} · {conv.customer_identifier} · updated {formatDateTime(conv.updated_at)}</p>
                  </div>
                </div>
                <Badge variant={STATUS_VARIANT[conv.status] ?? 'neutral'} dot>{STATUS_LABEL[conv.status] ?? conv.status}</Badge>
              </div>

              <div className="flex-1 space-y-space-md overflow-y-auto bg-surface-container-low/40 p-space-md sm:p-space-lg">
                {conv.status === 'HUMAN_HANDLING' && (
                  <Notice tone="warning" title="Handed to a human">
                    The AI could not draft a reply for the latest message (or a draft was rejected). Reply from your own channel; replying from RayneOps is not available yet.
                  </Notice>
                )}
                {messages.map(m => <Bubble key={m.id} m={m} />)}
              </div>

              {pendingHere.length > 0 && (
                <div className="space-y-3 border-t border-amber-200 bg-amber-50/60 p-space-md">
                  {pendingHere.map(p => (
                    <div key={p.id} className="space-y-2" data-testid="pending-approval">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 font-label-lg text-label-lg font-semibold text-amber-900"><Hand className="h-4 w-4" /> Review the AI draft before approving</p>
                        <span className="font-code-sm text-code-sm text-amber-800">{CLASSIFICATION_LABEL[p.ai_classification ?? ''] ?? p.ai_classification} · {p.ai_provider}/{p.ai_model}</span>
                      </div>
                      <Textarea aria-label="Reply text" rows={3} value={edits[p.id] ?? p.content} disabled={!writable}
                        onChange={e => setEdits({ ...edits, [p.id]: e.target.value })} className="!bg-white" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-body-sm text-amber-800">
                          {ai?.live ? 'Generated by a live model — check facts against your knowledge before approving.' : 'Mock draft — not written by a real model.'} Approving records your decision; outbound delivery is disabled, so nothing is sent.
                        </p>
                        <div className="flex gap-2">
                          <Button variant="danger" size="sm" icon={<X className="h-4 w-4" />} disabled={!writable} loading={busy === p.id + 'reject'} onClick={() => decide(p.id, 'reject')}>Reject</Button>
                          <Button size="sm" icon={<Check className="h-4 w-4" />} disabled={!writable} loading={busy === p.id + 'approve'} onClick={() => decide(p.id, 'approve')}>Approve</Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {writable&&<ThreadTools key={conv.id} conv={conv} onChange={()=>refresh()} base={base}/>}
            </>
          )}
        </Card>
      </div>

      <Modal open={simOpen} onClose={() => setSimOpen(false)} placement="right"
        eyebrow={<Badge variant="mock">Simulator</Badge>} title="Simulate an inbound message"
        description="Creates a customer message as if it arrived on a channel, then asks the AI for a draft. Nothing is sent anywhere.">
        <form onSubmit={simulate} className="space-y-space-md">
          <Select id="channel" label="Channel" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="EMAIL">Email</option>
          </Select>
          <Input id="cid" label="Customer phone / email" required maxLength={200} value={form.customer_identifier} onChange={e => setForm({ ...form, customer_identifier: e.target.value })} placeholder="+234 800 000 0000" />
          <Input id="cname" label="Customer name" value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} placeholder="Optional" />
          <Textarea id="content" label="Inbound message" required rows={5} maxLength={4000} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
            placeholder="How much does a 5kW system cost?" />
          <Notice tone="info">The draft is generated by <strong>{ai?.live ? `${ai.provider.toUpperCase()} (${ai.model})` : 'the mock engine'}</strong>. Pricing, complaints and requests for a human always wait for approval.</Notice>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSimOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy === 'simulate'}>{busy === 'simulate' ? 'Drafting…' : 'Simulate inbound message'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function ThreadTools({conv,base,onChange}:{conv:Conversation,base:string,onChange:()=>Promise<void>}){
 const [text,set]=useState('')
 const [issue,warn]=useState('')
 const [busy,wait]=useState(false)
 async function save(action:string,value=''){
  wait(true);warn('')
  try{
   await api(base+'/conversations/'+conv.id+'/action',{method:'POST',json:{action,version:conv.version,text:value}})
   if(action==='manual')set('')
   await onChange()
  }catch(e:any){warn(e.message)}finally{wait(false)}
 }
 return <fieldset disabled={busy} className="sticky bottom-0 space-y-3 border-t bg-white p-4">
 <details><summary>Thread controls · {conv.details.paused?'Paused':'Review required'}</summary>
 <div className="my-3 flex flex-wrap gap-3">
 <button onClick={()=>save(conv.details.paused?'resume':'pause')}>{conv.details.paused?'Resume':'Take over'}</button>
 <button onClick={()=>save('read')}>Mark read</button>
 <button onClick={()=>{const s=prompt('Private note');if(s)save('note',s)}}>Add private note</button>
 <button onClick={()=>{const s=prompt('Tags separated by commas');if(s!==null)save('tags',s)}}>Edit tags</button>
 </div>
 <p>{conv.details.tags?.join(' · ')}</p>
 {conv.details.notes?.map((note,i)=><p key={i}>Private · {note}</p>)}
 </details>
 {issue&&<p role="alert">{issue}</p>}
 {conv.live?<><textarea className="input" aria-label="Manual reply" value={text} onChange={e=>set(e.target.value)}/>
 <button className="ca-action" disabled={!text.trim()} onClick={()=>save('manual',text)}>Queue staff reply</button></>:<p>Simulation only · No live recipient</p>}
 </fieldset>
}
