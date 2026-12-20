'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen, Bot, CheckCircle2, Circle, FileUp, FlaskConical, GraduationCap, Lock, Plus, Save, Send, ShieldCheck, Sparkles, User,
} from 'lucide-react'
import { api, canAdmin, CLASSIFICATION_LABEL, describeError, type AIPreview, type KnowledgeDoc, type Profile } from '@/lib/api'
import { cn, timeAgo } from '@/lib/format'
import { Badge, Button, Card, CardHeader, EmptyState, KeyValue, Notice, PageHeader, ProviderBadge, Tabs } from '@/components'
import { SafetyRules } from '@/components/SafetyRules'
import { useWorkspace } from '../workspace-context'

type Turn = { role: 'user' | 'assistant'; content: string; saved?: boolean }
type Test = { question: string; result?: AIPreview; error?: string }

const TONES = ['professional', 'friendly', 'casual']

export default function AIEmployeePage() {
  const { workspace, ai, profile, role, refresh } = useWorkspace()
  const admin = canAdmin(role)
  const live = !!ai?.live && !!ai?.configured
  const [tab, setTab] = useState('overview')
  const [docs, setDocs] = useState<KnowledgeDoc[] | null>(null)
  const [error, setError] = useState('')

  // Live testing (right rail)
  const [question, setQuestion] = useState('')
  const [tests, setTests] = useState<Test[]>([])
  const [testing, setTesting] = useState(false)
  const testRef = useRef<HTMLDivElement>(null)

  // Training chat
  const [turns, setTurns] = useState<Turn[]>([])
  const [trainInput, setTrainInput] = useState('')
  const [training, setTraining] = useState(false)

  // Personality
  const [tone, setTone] = useState('professional')
  const [customTone, setCustomTone] = useState('')
  const [autonomy, setAutonomy] = useState<Profile['autonomy_level']>('approval_required')
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => { api<KnowledgeDoc[]>(`/api/knowledge/${workspace.id}`).then(setDocs).catch(e => setError(e.message)) }, [workspace.id])

  useEffect(() => {
    if (!profile) return
    const t = (profile.ai_tone || 'professional').toLowerCase()
    if (TONES.includes(t)) { setTone(t); setCustomTone('') } else { setTone('custom'); setCustomTone(profile.ai_tone) }
    setAutonomy(profile.autonomy_level)
  }, [profile])

  const runTest = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const q = question.trim()
    if (!q) return
    setTesting(true)
    setQuestion('')
    setTests(t => [...t, { question: q }])
    try {
      const result = await api<AIPreview>(`/api/ai/${workspace.id}/test-response`, { method: 'POST', json: { question: q } })
      setTests(t => t.map((x, i) => (i === t.length - 1 ? { ...x, result } : x)))
    } catch (err: any) {
      setTests(t => t.map((x, i) => (i === t.length - 1 ? { ...x, error: describeError(err) } : x)))
    } finally {
      setTesting(false)
    }
  }

  const sendTraining = async (e: React.FormEvent) => {
    e.preventDefault()
    const message = trainInput.trim()
    if (!message) return
    setTraining(true)
    setTrainInput('')
    const history = turns.map(({ role, content }) => ({ role, content }))
    setTurns(t => [...t, { role: 'user', content: message }])
    try {
      const res = await api<{ reply: string }>(`/api/ai/${workspace.id}/train`, { method: 'POST', json: { message, history } })
      setTurns(t => [...t, { role: 'assistant', content: res.reply }])
    } catch (err: any) {
      setError(describeError(err))
    } finally {
      setTraining(false)
    }
  }

  const saveTurnAsKnowledge = async (index: number) => {
    const turn = turns[index]
    try {
      await api(`/api/knowledge/${workspace.id}`, { method: 'POST', json: { title: `Training note — ${new Date().toLocaleDateString()}`, content: turn.content } })
      setTurns(t => t.map((x, i) => (i === index ? { ...x, saved: true } : x)))
      setDocs(await api<KnowledgeDoc[]>(`/api/knowledge/${workspace.id}`))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const saveProfile = async (patch: Partial<Profile>) => {
    if (!profile) return
    setSaving(true)
    setSavedMsg('')
    setError('')
    try {
      const { role: _role, ...current } = profile
      await api(`/api/workspaces/${workspace.id}/profile`, { method: 'PUT', json: { ...current, ...patch } })
      refresh()
      setSavedMsg('Saved')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const effectiveTone = tone === 'custom' ? customTone.trim() : tone
  const toneDirty = profile && effectiveTone && effectiveTone !== profile.ai_tone
  const testsPassed = tests.filter(t => t.result).length

  const readiness = [
    { label: 'Business profile completed', done: !!(profile?.description && profile?.industry), meta: profile?.description ? 'Done' : 'Add a description' },
    { label: 'Knowledge base grounded', done: !!docs?.length, meta: `${docs?.length ?? 0} documents` },
    { label: 'Live model configured', done: live, meta: ai?.model ?? 'Mock engine' },
    { label: 'Tested in sandbox', done: testsPassed > 0, meta: `${testsPassed} this session` },
    { label: 'Customer channel connected', done: false, meta: 'Not available yet' },
  ]
  const readyCount = readiness.filter(r => r.done).length

  return (
    <div className="space-y-space-lg">
      <PageHeader
        title="AI Employee"
        badges={<><ProviderBadge ai={ai} /><Badge variant="draft">Draft only</Badge></>}
        subtitle="Teach your assistant how your business works, test its replies safely and decide how much it may do on its own."
        actions={<Button variant="secondary" icon={<FlaskConical className="h-4 w-4" />} onClick={() => testRef.current?.scrollIntoView({ behavior: 'smooth' })}>Test AI</Button>}
      />

      <Notice tone="info" title="Test sandbox">
        Previews on this page are generated by {live ? <strong>{ai?.provider.toUpperCase()} · {ai?.model}</strong> : <strong>the mock engine (no real model)</strong>}.
        They are not stored and never reach a customer — outbound delivery is disabled.
      </Notice>
      {error && <Notice tone="error">{error}</Notice>}
      {!admin && <Notice tone="warning">Only owners and admins can change knowledge, tone and autonomy. You can still run test questions.</Notice>}

      <Tabs activeTab={tab} onChange={setTab} tabs={[
        { key: 'overview', label: 'Overview', icon: <Bot /> },
        { key: 'training', label: 'Training', icon: <GraduationCap /> },
        { key: 'personality', label: 'Personality & autonomy', icon: <Sparkles /> },
        { key: 'rules', label: 'Response rules', icon: <ShieldCheck />, badge: 7 },
      ]} />

      <div className="grid gap-gutter xl:grid-cols-12">
        <div className="space-y-gutter xl:col-span-8">
          {tab === 'overview' && (
            <>
              <Card>
                <div className="mb-space-md flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-container to-secondary text-white"><Bot className="h-6 w-6" /></span>
                    <div>
                      <h2 className="font-headline-md text-headline-md">{profile?.business_name ?? workspace.name} Assistant</h2>
                      <p className="text-body-sm text-on-surface-variant">{profile?.industry || 'Customer service assistant'}</p>
                    </div>
                  </div>
                  <Badge variant={live ? 'live' : 'mock'} dot>{live ? 'Live drafts' : 'Mock testing'}</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    ['Business', profile?.business_name ?? '—'],
                    ['Territory', profile?.country || '—'],
                    ['Tone profile', <span key="t" className="capitalize">{profile?.ai_tone ?? '—'}</span>],
                    ['Active channels', 'None (simulator only)'],
                    ['Automation mode', profile?.autonomy_level === 'auto' ? 'Supervised' : 'Draft only (safe)'],
                    ['Inference target', ai?.model ?? '—'],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="tile">
                      <p className="kicker">{k}</p>
                      <p className="mt-1 truncate font-label-lg text-label-lg font-semibold">{v}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <CardHeader icon={<BookOpen />} title="What your AI knows" subtitle="Replies are grounded only in these documents."
                  actions={<>
                    <Badge variant="primary">{docs?.length ?? 0} documents</Badge>
                    <Button size="sm" href="/dashboard/knowledge" icon={<Plus className="h-4 w-4" />} disabled={!admin}>Add knowledge</Button>
                  </>} />
                {docs && docs.length === 0 ? (
                  <EmptyState icon={<BookOpen />} title="No knowledge yet" description="Without knowledge the assistant will say it needs to check with your team." action={<Button size="sm" href="/dashboard/knowledge">Add your first document</Button>} />
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(docs ?? []).slice(0, 6).map(d => (
                      <Link key={d.id} href="/dashboard/knowledge" className="rounded-xl bg-surface-container-low p-space-md transition-colors hover:bg-surface-container">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-label-lg text-label-lg font-semibold">{d.title}</p>
                          <span className="shrink-0 text-body-sm text-on-surface-variant">{timeAgo(d.created_at)}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-body-sm text-on-surface-variant">{d.content}</p>
                      </Link>
                    ))}
                  </div>
                )}
                <div className="mt-space-md flex items-center gap-3 rounded-xl border border-dashed border-outline-variant p-space-md opacity-70">
                  <FileUp className="h-5 w-5 shrink-0 text-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <p className="font-label-lg text-label-lg font-semibold">Upload manuals or rate cards (PDF, DOCX)</p>
                    <p className="text-body-sm text-on-surface-variant">File upload and URL extraction are not available yet. Paste text on the knowledge page instead.</p>
                  </div>
                  <Badge variant="draft">Not available</Badge>
                </div>
              </Card>
            </>
          )}

          {tab === 'training' && (
            <Card>
              <CardHeader icon={<GraduationCap />} title="Interactive conversational training"
                subtitle="Talk to the onboarding assistant about your business. Save your own answers into knowledge — that is what the assistant actually uses."
                actions={<Badge variant="training" dot>Coaching</Badge>} />
              <div className="space-y-3 rounded-xl bg-surface-container-low/60 p-space-md">
                {turns.length === 0 && (
                  <p className="text-body-sm text-on-surface-variant">Start by describing what you sell, e.g. “We install residential solar systems in Lagos.”</p>
                )}
                {turns.map((t, i) => t.role === 'assistant' ? (
                  <div key={i} className="flex max-w-[88%] gap-2">
                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-container to-secondary text-white"><Bot className="h-4 w-4" /></span>
                    <div className="bubble-ai whitespace-pre-wrap text-body-md">{t.content}</div>
                  </div>
                ) : (
                  <div key={i} className="ml-auto flex max-w-[88%] flex-row-reverse gap-2">
                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><User className="h-4 w-4" /></span>
                    <div>
                      <div className="rounded-2xl rounded-br-[4px] bg-primary px-4 py-3 text-body-md text-on-primary">{t.content}</div>
                      <div className="mt-1 text-right">
                        {t.saved ? <span className="text-body-sm text-emerald-700">Saved to knowledge</span>
                          : admin && <button type="button" className="text-body-sm text-primary hover:underline" onClick={() => saveTurnAsKnowledge(i)}>Save to knowledge</button>}
                      </div>
                    </div>
                  </div>
                ))}
                {training && <p className="text-body-sm text-on-surface-variant">Assistant is thinking…</p>}
              </div>
              <form onSubmit={sendTraining} className="mt-space-md flex gap-2">
                <input className="input" aria-label="Training message" placeholder="Explain a policy, price rule or edge case…" value={trainInput} onChange={e => setTrainInput(e.target.value)} maxLength={4000} />
                <Button type="submit" loading={training} icon={<Send className="h-4 w-4" />}>Teach AI</Button>
              </form>
              <p className="mt-2 text-body-sm text-on-surface-variant">Proposed response rules and rule approval are not available yet; the conversation itself is not stored.</p>
            </Card>
          )}

          {tab === 'personality' && (
            <>
              <Card>
                <CardHeader icon={<Sparkles />} title="Voice & communication style" subtitle="How replies should sound."
                  actions={admin && toneDirty ? <Button size="sm" icon={<Save className="h-4 w-4" />} loading={saving} onClick={() => saveProfile({ ai_tone: effectiveTone })}>Save changes</Button> : savedMsg ? <Badge variant="ready">{savedMsg}</Badge> : undefined} />
                <p className="label">Tone of voice</p>
                <div className="segmented flex-wrap">
                  {[...TONES, 'custom'].map(t => (
                    <button key={t} type="button" disabled={!admin} onClick={() => setTone(t)} className={cn('segment capitalize', tone === t && 'segment-active')}>{t}</button>
                  ))}
                </div>
                {tone === 'custom' && (
                  <input className="input mt-3" aria-label="Custom tone" maxLength={40} placeholder="e.g. Warm and reassuring" value={customTone} onChange={e => setCustomTone(e.target.value)} disabled={!admin} />
                )}
                <div className="mt-space-md grid gap-2 sm:grid-cols-2">
                  {['Response length', 'Greeting directive', 'Outbound signature', 'Prohibited phrases & claims'].map(s => (
                    <div key={s} className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low p-3 opacity-70">
                      <span className="font-label-lg text-label-lg">{s}</span>
                      <Badge variant="draft" size="sm">Not available</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <CardHeader icon={<ShieldCheck />} title="Autonomy mode & safety controls" subtitle="Decides which drafts may skip human approval. Nothing is ever delivered in this build."
                  actions={<Badge variant="success" icon={<Lock />}>Safety enforced</Badge>} />
                <div className="grid gap-3 md:grid-cols-3">
                  {[
                    { key: 'approval_required', title: 'Draft only', desc: 'Every AI draft waits for a human to approve or reject it.', tag: 'Recommended' },
                    { key: 'auto', title: 'Supervised', desc: 'Routine product and support drafts are auto-approved. Pricing, complaints, human requests and unclear messages still wait.', tag: 'Routine only' },
                  ].map(m => {
                    const active = autonomy === m.key
                    return (
                      <button key={m.key} type="button" disabled={!admin || saving} onClick={() => { setAutonomy(m.key as Profile['autonomy_level']); saveProfile({ autonomy_level: m.key as Profile['autonomy_level'] }) }}
                        className={cn('rounded-xl p-space-md text-left ring-1 transition-shadow disabled:cursor-not-allowed', active ? 'bg-surface-container-lowest shadow-focus ring-primary/45' : 'bg-surface-container-low ring-transparent hover:ring-outline-variant')}>
                        <div className="mb-2 flex items-center justify-between">
                          <span className={cn('h-4 w-4 rounded-full border-2', active ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_white]' : 'border-outline-variant')} />
                          <Badge variant={active ? 'primary' : 'outline'} size="sm">{active ? 'Current mode' : m.tag}</Badge>
                        </div>
                        <p className="font-label-lg text-label-lg font-semibold">{m.title}</p>
                        <p className="mt-1 text-body-sm text-on-surface-variant">{m.desc}</p>
                      </button>
                    )
                  })}
                  <div className="rounded-xl bg-surface-container-low p-space-md opacity-70">
                    <div className="mb-2 flex items-center justify-between"><Lock className="h-4 w-4 text-on-surface-variant" /><Badge variant="draft" size="sm">Locked</Badge></div>
                    <p className="font-label-lg text-label-lg font-semibold">Bounded autonomy</p>
                    <p className="mt-1 text-body-sm text-on-surface-variant">Autonomous sending. Not available — there is no live channel and outbound delivery is disabled.</p>
                  </div>
                </div>
              </Card>
            </>
          )}

          {tab === 'rules' && (
            <Card>
              <CardHeader icon={<ShieldCheck />} title="Response rules & guardrails" subtitle="Rules enforced by the RayneOps API on every draft. They cannot be switched off here." />
              <SafetyRules />
            </Card>
          )}
        </div>

        {/* Right rail: live testing + readiness */}
        <div className="space-y-gutter xl:col-span-4" ref={testRef}>
          <Card>
            <CardHeader title="Live AI testing" subtitle="Ask a customer-style question. Not stored, not sent."
              actions={<Badge variant={live ? 'live' : 'mock'} size="sm">{live ? ai?.model : 'Mock'}</Badge>} />
            <div className="max-h-[480px] space-y-3 overflow-y-auto rounded-xl bg-surface-container-low/60 p-3">
              {tests.length === 0 && <p className="text-body-sm text-on-surface-variant">Try “Do you install on Sundays?” or “How much is a 5kW system?”</p>}
              {tests.map((t, i) => (
                <div key={i} className="space-y-2">
                  <div className="bubble-customer max-w-[90%] text-body-sm">{t.question}</div>
                  {t.result && (
                    <div className="ml-auto max-w-[95%]">
                      <div className="bubble-ai whitespace-pre-wrap text-body-sm">{t.result.reply}</div>
                      <div className="mt-1.5 flex flex-wrap justify-end gap-1">
                        <Badge variant="outline" size="sm">{CLASSIFICATION_LABEL[t.result.classification] ?? t.result.classification}</Badge>
                        <Badge variant={t.result.requires_approval ? 'warning' : 'ready'} size="sm">{t.result.requires_approval ? 'Would need approval' : 'Would be auto-approved'}</Badge>
                      </div>
                      <p className="mt-1 text-right font-code-sm text-code-sm text-on-surface-variant">Generated draft · {t.result.provider} · {t.result.model}</p>
                    </div>
                  )}
                  {t.error && <Notice tone="error">{t.error}</Notice>}
                  {!t.result && !t.error && <p className="text-right text-body-sm text-on-surface-variant">Drafting…</p>}
                </div>
              ))}
            </div>
            <form onSubmit={runTest} className="mt-3 flex gap-2">
              <input className="input" aria-label="Customer question" placeholder="Ask a customer question…" value={question} onChange={e => setQuestion(e.target.value)} maxLength={4000} />
              <Button type="submit" loading={testing} icon={<Send className="h-4 w-4" />}>Send</Button>
            </form>
          </Card>

          <Card>
            <CardHeader title="Deployment readiness" actions={<Badge variant="primary">{readyCount} / {readiness.length}</Badge>} />
            <div className="space-y-1">
              {readiness.map(r => (
                <div key={r.label} className="flex items-center justify-between gap-2 py-1.5 text-body-sm">
                  <span className="flex items-center gap-2">
                    {r.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-slate-400" />}{r.label}
                  </span>
                  <span className="truncate text-on-surface-variant">{r.meta}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="tonal">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="text-body-sm">
                <p className="font-label-lg text-label-lg font-semibold">Zero customer impact</p>
                <p className="mt-1 text-on-surface-variant">Tests here never reach WhatsApp, email or any customer. Live sending does not exist in this build.</p>
                <KeyValue label="Provider" value={ai?.provider ?? '—'} />
                <KeyValue label="Configured" value={ai ? (ai.configured ? 'Yes' : 'No') : '—'} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
