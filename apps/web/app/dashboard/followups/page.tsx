'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bot, CalendarClock, CalendarPlus, Lock, Mail, MessageCircle, Search, ShieldCheck, Workflow } from 'lucide-react'
import { api, canWrite, CHANNEL_LABEL, type Conversation, type FollowUp } from '@/lib/api'
import { cn, formatDateTime, timeAgo } from '@/lib/format'
import {
  Avatar, Badge, Button, Card, CardHeader, Input, Modal, Notice, PageHeader, PolicyRow, ProviderBadge, SafetyRules, Select, StatCard, Table, Textarea,
} from '@/components'
import { useWorkspace } from '../workspace-context'

function defaultWhen() {
  const d = new Date(Date.now() + 24 * 3600 * 1000)
  d.setHours(10, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function FollowupsPage() {
  const { workspace, role, profile, ai } = useWorkspace()
  const writable = canWrite(role)
  const [items, setItems] = useState<FollowUp[] | null>(null)
  const [convs, setConvs] = useState<Conversation[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ customer_identifier: '', channel: 'WHATSAPP', purpose: '', scheduled_for: defaultWhen() })
  const [query, setQuery] = useState('')
  const [channel, setChannel] = useState('ALL')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => api<FollowUp[]>(`/api/followups/${workspace.id}`).then(setItems), [workspace.id])
  useEffect(() => {
    load().catch(e => setError(e.message))
    api<Conversation[]>(`/api/inbox/${workspace.id}/conversations`).then(setConvs).catch(() => {})
  }, [load, workspace.id])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setBusy(true)
    try {
      const when = new Date(form.scheduled_for)
      if (Number.isNaN(when.getTime())) throw new Error('Choose a valid date and time')
      await api(`/api/followups/${workspace.id}`, { method: 'POST', json: { ...form, scheduled_for: when.toISOString() } })
      setForm(f => ({ ...f, purpose: '', customer_identifier: '' }))
      setOpen(false)
      await load()
    } catch (err: any) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const visible = useMemo(() => (items ?? []).filter(i => {
    if (channel !== 'ALL' && i.channel !== channel) return false
    const q = query.trim().toLowerCase()
    return !q || i.customer.toLowerCase().includes(q) || i.purpose.toLowerCase().includes(q)
  }), [items, query, channel])

  const pending = (items ?? []).filter(i => i.status === 'PENDING').length
  const customerName = (id: string) => convs.find(c => c.customer_identifier === id)?.customer_name

  return (
    <div className="space-y-space-lg">
      <PageHeader
        breadcrumb={[{ label: 'Workspace', href: '/dashboard' }, { label: 'Follow-ups & automation' }]}
        title="Automation & Follow-ups"
        subtitle="Choose what your AI may handle and schedule customer follow-ups under strict safety guardrails."
        actions={<Button icon={<CalendarPlus className="h-4 w-4" />} onClick={() => setOpen(true)} disabled={!writable}>Schedule follow-up</Button>}
      />
      {error && <Notice tone="error">{error}</Notice>}

      <Card>
        <div className="flex flex-col gap-space-md lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-fixed/70 text-primary"><Workflow className="h-5 w-5" /></span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline-sm text-headline-sm">AI automation status</h2>
                <Badge variant="draft">{profile?.autonomy_level === 'auto' ? 'Supervised' : 'Draft only'}</Badge>
                <ProviderBadge ai={ai} showModel={false} />
              </div>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                Your AI prepares drafts for review; {profile?.autonomy_level === 'auto' ? 'routine drafts are auto-approved, sensitive ones wait' : 'every draft waits for approval'}.
                No message is ever delivered from this build and follow-ups are not executed automatically.
              </p>
            </div>
          </div>
          <Button variant="secondary" href="/dashboard/ai">Change autonomy</Button>
        </div>
      </Card>

      <div className="grid gap-gutter sm:grid-cols-3">
        <StatCard label="Scheduled" value={items ? pending : '—'} icon={<CalendarClock />} footer="Recorded follow-ups" />
        <StatCard label="Auto-dispatched" value={0} icon={<Bot />} tone="secondary" footer="No executor exists yet" />
        <StatCard label="Outbound delivery" value="Off" icon={<Lock />} tone="warning" footer="Disabled for safety" />
      </div>

      <Card>
        <CardHeader icon={<ShieldCheck />} title="Response rules & hallucination guardrails" subtitle="Deterministic rules enforced by the API on every AI draft." />
        <SafetyRules columns={3} />
      </Card>

      <div className="grid gap-gutter lg:grid-cols-2">
        {[
          { name: 'WhatsApp Business API', icon: <MessageCircle className="h-5 w-5" />, rules: ['24-hour customer service window would be enforced', 'Pre-approved templates required outside the window', 'Auto-reply eligibility: drafts only'] },
          { name: 'Corporate email', icon: <Mail className="h-5 w-5" />, rules: ['Draft-only mode with inline review', 'Sensitive financial or warranty disputes go to your team', 'Routine categories configurable later'] },
        ].map(ch => (
          <Card key={ch.name}>
            <CardHeader icon={ch.icon} title={ch.name} actions={<Badge variant="outline">Not connected</Badge>} />
            <ul className="space-y-2">
              {ch.rules.map(r => (
                <li key={r} className="flex items-start gap-2 rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {r}</li>
              ))}
            </ul>
            <p className="mt-3 text-body-sm text-on-surface-variant">Channel policies apply once a connection exists. Connecting channels is not available yet.</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader icon={<CalendarClock />} title="Scheduled follow-ups queue"
          subtitle={items ? `${items.length} item${items.length === 1 ? '' : 's'} recorded · none will be sent automatically` : 'Loading…'} />
        <div className="mb-space-md flex flex-col gap-2 sm:flex-row">
          <div className="flex-1"><Input aria-label="Search follow-ups" placeholder="Search customer or purpose" iconLeft={<Search />} value={query} onChange={e => setQuery(e.target.value)} /></div>
          <select aria-label="Channel filter" className="input sm:w-48" value={channel} onChange={e => setChannel(e.target.value)}>
            <option value="ALL">All channels</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="EMAIL">Email</option>
          </select>
        </div>
        <Table<FollowUp>
          data={visible}
          keyExtractor={r => r.id}
          emptyMessage={items?.length ? 'No follow-ups match these filters.' : 'No follow-ups scheduled yet.'}
          columns={[
            { key: 'customer', header: 'Customer', render: r => (
              <span className="flex items-center gap-2.5"><Avatar name={customerName(r.customer) || r.customer} size="sm" />
                <span><span className="block font-semibold">{customerName(r.customer) || r.customer}</span>{customerName(r.customer) && <span className="text-on-surface-variant">{r.customer}</span>}</span></span>
            ) },
            { key: 'channel', header: 'Channel', render: r => <Badge variant={r.channel === 'EMAIL' ? 'primary' : 'success'} size="sm">{CHANNEL_LABEL[r.channel] ?? r.channel}</Badge> },
            { key: 'purpose', header: 'Reason / intent', render: r => <span className="line-clamp-2">{r.purpose}</span> },
            { key: 'scheduled_for', header: 'Scheduled for', render: r => <span><span className="block">{formatDateTime(r.scheduled_for)}</span><span className="text-on-surface-variant">{timeAgo(r.scheduled_for)}</span></span> },
            { key: 'status', header: 'Status', render: r => <Badge variant={r.status === 'PENDING' ? 'draft' : 'neutral'} size="sm">{r.status === 'PENDING' ? 'Recorded · not executed' : r.status}</Badge> },
          ]}
        />
      </Card>

      <Notice tone="info" title="Consent-first follow-ups">
        Schedule follow-ups only for customers who asked for one or have an open enquiry. When execution is built, every follow-up will still require approval before it is sent.
      </Notice>

      <Modal open={open} onClose={() => setOpen(false)} placement="right" eyebrow={<Badge variant="primary">Consent-based</Badge>}
        title="Schedule new follow-up" description="Records a customer touchpoint in the queue. It is not sent automatically.">
        <form onSubmit={add} className="space-y-space-md">
          {formError && <Notice tone="error">{formError}</Notice>}
          <Input id="fcid" label="Recipient customer (phone or email)" required maxLength={200} list="known-customers"
            value={form.customer_identifier} onChange={e => setForm({ ...form, customer_identifier: e.target.value })} placeholder="+234 803 112 4490" />
          <datalist id="known-customers">
            {convs.map(c => <option key={c.id} value={c.customer_identifier}>{c.customer_name ?? ''}</option>)}
          </datalist>
          <div>
            <p className="label">Communication channel</p>
            <div className="grid grid-cols-2 gap-2">
              {(['WHATSAPP', 'EMAIL'] as const).map(c => (
                <button key={c} type="button" onClick={() => setForm({ ...form, channel: c })}
                  className={cn('flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-label-lg text-label-lg ring-1 transition-colors',
                    form.channel === c ? 'bg-primary-fixed/60 text-primary ring-primary/40' : 'bg-surface-container-low text-on-surface-variant ring-transparent hover:text-on-surface')}>
                  {c === 'EMAIL' ? <Mail className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}{CHANNEL_LABEL[c]}
                </button>
              ))}
            </div>
          </div>
          <Input id="fwhen" type="datetime-local" label="Schedule date & time (your local time)" required value={form.scheduled_for} onChange={e => setForm({ ...form, scheduled_for: e.target.value })} />
          <Textarea id="fpurpose" label="Purpose" required rows={3} maxLength={2000} value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })}
            placeholder="Quotation check-in for the 5kVA solar & battery enquiry" />
          <Select id="consent" label="Consent basis" disabled hint="Consent tracking is not available yet.">
            <option>Customer request in conversation</option>
          </Select>
          <div className="rounded-xl bg-surface-container-low p-space-md opacity-75">
            <p className="flex items-center gap-2 font-label-lg text-label-lg font-semibold">AI-prepared draft message <Badge variant="draft" size="sm">Not available</Badge></p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Generating follow-up drafts is not supported yet.</p>
          </div>
          <PolicyRow title="Require manual sign-off before dispatch" description="Follow-ups will always wait in the approval queue. Nothing is sent from this build." checked locked />
          <div className="flex justify-end gap-2 border-t border-outline-variant/40 pt-space-md">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Schedule follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
