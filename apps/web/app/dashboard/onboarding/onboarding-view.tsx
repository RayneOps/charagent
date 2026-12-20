'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Clock, Globe2, LogOut, ShieldCheck, Sparkles } from 'lucide-react'
import { api, describeError, type AIPreview, type AIStatus, type KnowledgeDoc, type Profile, type Workspace } from '@/lib/api'
import { cn, slugify } from '@/lib/format'
import { Badge, Button, Card, Input, KeyValue, Logo, Notice, Progress, ProviderBadge, Select, Textarea } from '@/components'

const STEPS = [
  { n: 1, label: 'Your Business', href: '/dashboard/onboarding', desc: 'Core identity, operating territory and hours.' },
  { n: 2, label: 'Products & Services', href: '/dashboard/knowledge', desc: 'Describe what you sell, prices and packages as knowledge documents.' },
  { n: 3, label: 'AI Personality', href: '/dashboard/ai', desc: 'Tone of voice and how much autonomy the assistant has.' },
  { n: 4, label: 'Business Knowledge', href: '/dashboard/knowledge', desc: 'Policies, warranties, FAQs. Text entry today; file upload is not available yet.' },
  { n: 5, label: 'Test Assistant', href: '/dashboard/ai', desc: 'Ask sample customer questions and review the drafts.' },
  { n: 6, label: 'Connect Channels', href: '/dashboard/integrations', desc: 'WhatsApp and email connections (not available yet).' },
]

const INDUSTRIES = ['Energy & Renewables', 'Retail & E-Commerce', 'Professional Services', 'Healthcare & Clinics', 'Hospitality & Food', 'Real Estate', 'Logistics & Transport', 'Education & Training', 'Financial Services', 'Other']

const TIMEZONES = ['Africa/Lagos', 'Africa/Accra', 'Africa/Nairobi', 'Africa/Johannesburg', 'Africa/Cairo', 'Europe/London', 'Europe/Paris', 'America/New_York', 'Asia/Dubai', 'UTC']

type Hours = { weekdays: string; saturday: string; sunday: string }

function parseHours(s: string | null | undefined): Hours {
  const m = (s || '').match(/Mon[–-]Fri:\s*([^;]*);\s*Sat:\s*([^;]*);\s*Sun:\s*(.*)$/)
  if (m) return { weekdays: m[1].trim(), saturday: m[2].trim(), sunday: m[3].trim() }
  return { weekdays: s || '', saturday: '', sunday: '' }
}

function formatHours(h: Hours): string {
  if (!h.saturday && !h.sunday) return h.weekdays.trim()
  return `Mon–Fri: ${h.weekdays.trim() || 'Closed'}; Sat: ${h.saturday.trim() || 'Closed'}; Sun: ${h.sunday.trim() || 'Closed'}`
}

interface Props {
  mode: 'create' | 'edit'
  workspace?: Workspace
  profile?: Profile | null
  ai: AIStatus | null
  onCreated?: (ws: Workspace) => void
  onSaved?: () => void
}

export function OnboardingView({ mode, workspace, profile, ai, onCreated, onSaved }: Props) {
  const [form, setForm] = useState({ business_name: '', industry: '', description: '', country: '', timezone: '' })
  const [hours, setHours] = useState<Hours>({ weekdays: '08:00 – 18:00', saturday: '09:00 – 14:00', sunday: 'Closed' })
  const [docs, setDocs] = useState<KnowledgeDoc[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [sample, setSample] = useState<AIPreview | null>(null)
  const [sampleBusy, setSampleBusy] = useState(false)
  const [sampleError, setSampleError] = useState('')
  const readOnly = mode === 'edit' && profile && profile.role !== 'OWNER' && profile.role !== 'ADMIN'

  useEffect(() => {
    if (!profile) return
    setForm({
      business_name: profile.business_name || '',
      industry: profile.industry || '',
      description: profile.description || '',
      country: profile.country || '',
      timezone: profile.timezone || '',
    })
    if (profile.operating_hours) setHours(parseHours(profile.operating_hours))
  }, [profile])

  useEffect(() => {
    if (mode === 'edit' && workspace) api<KnowledgeDoc[]>(`/api/knowledge/${workspace.id}`).then(setDocs).catch(() => setDocs(null))
  }, [mode, workspace])

  useEffect(() => {
    if (!form.timezone && typeof Intl !== 'undefined') {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      if (tz) setForm(f => ({ ...f, timezone: f.timezone || tz }))
    }
  }, [form.timezone])

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => { setSaved(false); setForm(f => ({ ...f, [k]: e.target.value })) }
  const completed = [form.business_name, form.industry, form.description, form.country, hours.weekdays].filter(v => v.trim()).length
  const completion = Math.round((completed / 5) * 100)

  const profilePayload = () => ({
    business_name: form.business_name.trim(),
    industry: form.industry || null,
    description: form.description.trim() || null,
    country: form.country.trim() || null,
    timezone: form.timezone || null,
    operating_hours: formatHours(hours) || null,
    ai_tone: profile?.ai_tone || 'professional',
    autonomy_level: profile?.autonomy_level || 'approval_required',
  })

  const submit = async (e: React.FormEvent, exit = false) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'create') {
        let ws: Workspace
        const base = slugify(form.business_name) || 'workspace'
        try {
          ws = await api<Workspace>('/api/workspaces', { method: 'POST', json: { name: form.business_name.trim(), slug: base } })
        } catch (err: any) {
          if (err.status !== 400) throw err
          ws = await api<Workspace>('/api/workspaces', { method: 'POST', json: { name: form.business_name.trim(), slug: `${base.slice(0, 54)}-${Math.random().toString(36).slice(2, 7)}` } })
        }
        await api(`/api/workspaces/${ws.id}/profile`, { method: 'PUT', json: profilePayload() })
        onCreated?.(ws)
      } else if (workspace) {
        await api(`/api/workspaces/${workspace.id}/profile`, { method: 'PUT', json: profilePayload() })
        setSaved(true)
        onSaved?.()
        window.location.assign(exit ? '/dashboard' : '/dashboard/knowledge')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const trySample = async () => {
    if (!workspace) return
    setSampleError('')
    setSampleBusy(true)
    try {
      setSample(await api<AIPreview>(`/api/ai/${workspace.id}/test-response`, { method: 'POST', json: { question: `What do you offer, and when are you open?` } }))
    } catch (err: any) {
      setSampleError(describeError(err))
    } finally {
      setSampleBusy(false)
    }
  }

  const tone = profile?.ai_tone || 'professional'

  return (
    <div className="min-h-screen bg-surface">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/[0.85] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-margin">
          <div className="flex items-center gap-4">
            <Logo href={mode === 'edit' ? '/dashboard' : '/'} />
            <span className="hidden items-center gap-1.5 text-body-sm text-on-surface-variant sm:flex">
              <span className={cn('h-1.5 w-1.5 rounded-full', saved ? 'bg-emerald-500' : 'bg-amber-500')} />
              {saved ? 'Profile saved' : 'Changes are saved when you continue'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'edit' ? (
              <Button variant="secondary" size="sm" onClick={e => submit(e as any, true)} disabled={busy || !!readOnly || !form.business_name.trim()}>Save &amp; Exit</Button>
            ) : (
              <Button variant="ghost" size="sm" icon={<LogOut className="h-4 w-4" />} onClick={async () => { await api('/api/auth/logout',{method:'POST'}); localStorage.removeItem('token'); window.location.href = '/login' }}>Sign out</Button>
            )}
          </div>
        </div>
        {/* Step strip */}
        <div className="mx-auto max-w-7xl overflow-x-auto px-4 pb-3 sm:px-margin">
          <ol className="flex min-w-max gap-2">
            {STEPS.map(s => {
              const current = s.n === 1
              const reachable = mode === 'edit' && !current
              const inner = (
                <span className={cn('flex items-center gap-2 rounded-lg px-4 py-2 font-label-lg text-label-lg',
                  current ? 'bg-primary-container text-on-primary-container shadow-sm' : 'bg-surface-container-low text-on-surface-variant',
                  reachable && 'hover:bg-surface-container hover:text-on-surface')}>
                  <span className={cn('flex h-5 w-5 items-center justify-center rounded-full text-label-sm', current ? 'bg-white/25' : 'bg-surface-container-lowest')}>{s.n}</span>
                  {s.label}
                </span>
              )
              return <li key={s.n} className="lg:flex-1">{reachable ? <Link href={s.href}>{inner}</Link> : inner}</li>
            })}
          </ol>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-space-lg sm:px-margin">
        {/* Milestone */}
        <Card padding="sm" className="mb-space-lg flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="w-full max-w-xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="eyebrow">Onboarding milestone</span>
              <span className="text-body-sm text-on-surface-variant">Step 1 of 6 · {completion}% of this step complete</span>
            </div>
            <Progress value={completion} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ProviderBadge ai={ai} />
            <Badge variant="outline" icon={<ShieldCheck />}>{workspace ? `Workspace: ${workspace.slug}` : 'New workspace'}</Badge>
          </div>
        </Card>

        <div className="grid gap-space-lg lg:grid-cols-12">
          {/* Form */}
          <form onSubmit={e => submit(e)} className="lg:col-span-7">
            <Card padding="lg" className="space-y-space-lg">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="eyebrow">Step 1 · Business identity</span>
                  {mode === 'edit' && <Badge variant="outline">Editing existing profile</Badge>}
                </div>
                <h1 className="font-headline-xl text-headline-xl text-on-surface">Let’s get to know your business.</h1>
                <p className="mt-2 text-body-lg text-on-surface-variant">
                  Your AI employee anchors every reply in what your business delivers, where you operate and when you are available.
                </p>
              </div>

              {readOnly && <Notice tone="warning">Your role can view this profile but only owners and admins can change it.</Notice>}
              {error && <Notice tone="error">{error}</Notice>}

              <fieldset disabled={!!readOnly || busy} className="space-y-space-lg">
                <div className="grid gap-space-md md:grid-cols-2">
                  <Input id="business_name" label="Business name *" required maxLength={120} value={form.business_name} onChange={set('business_name')}
                    placeholder="e.g. Solara Energy" hint="Used in replies and customer introductions." />
                  <Select id="industry" label="Operating industry" value={form.industry} onChange={set('industry')} hint="Helps the assistant use the right vocabulary.">
                    <option value="">Select an industry…</option>
                    {[...INDUSTRIES, ...(form.industry && !INDUSTRIES.includes(form.industry) ? [form.industry] : [])].map(i => <option key={i} value={i}>{i}</option>)}
                  </Select>
                </div>

                <Textarea id="description" label="Primary business description" rows={4} charLimit={500} value={form.description} onChange={set('description')}
                  placeholder="We provide residential and small-business solar installation, maintenance and battery storage across Nigeria."
                  hint="Tell your assistant what you do, simply. This is the baseline for every customer reply." />

                <div className="grid gap-space-md md:grid-cols-2">
                  <Input id="country" label="Country & primary territory" iconLeft={<Globe2 />} value={form.country} onChange={set('country')} placeholder="e.g. Nigeria (Lagos)" maxLength={120} />
                  <Select id="timezone" label="Timezone" value={form.timezone} onChange={set('timezone')}>
                    {Array.from(new Set([form.timezone, ...TIMEZONES].filter(Boolean))).map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </Select>
                </div>

                <div className="rounded-xl bg-surface-container-low p-space-md">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 font-headline-sm text-headline-sm"><Clock className="h-5 w-5 text-primary" /> Standard operating hours</h2>
                    {form.timezone && <Badge variant="outline">Timezone: {form.timezone}</Badge>}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {([['weekdays', 'Monday – Friday'], ['saturday', 'Saturday'], ['sunday', 'Sunday']] as const).map(([k, label]) => (
                      <div key={k} className="rounded-lg bg-surface-container-lowest p-3 shadow-card">
                        <label htmlFor={`hours-${k}`} className="kicker mb-1 block">{label}</label>
                        <input id={`hours-${k}`} className="w-full bg-transparent font-label-lg text-label-lg text-on-surface outline-none"
                          value={hours[k]} onChange={e => { setSaved(false); setHours(h => ({ ...h, [k]: e.target.value })) }} placeholder="Closed" />
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-body-sm text-on-surface-variant">After-hours auto-replies are not available yet; out-of-hours messages still wait for your team.</p>
                </div>
              </fieldset>

              <div className="flex flex-col-reverse gap-3 border-t border-outline-variant/40 pt-space-md sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-body-sm text-on-surface-variant"><ShieldCheck className="h-4 w-4 text-primary" /> Stored only in this workspace.</p>
                <div className="flex gap-2">
                  <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />} href={mode === 'edit' ? '/dashboard' : undefined} disabled={mode === 'create'}>Back</Button>
                  <Button type="submit" size="lg" loading={busy} disabled={!!readOnly || !form.business_name.trim()} icon={<ArrowRight className="h-4 w-4" />} iconPosition="right">
                    {mode === 'create' ? 'Create workspace & continue' : 'Continue to Products & Services'}
                  </Button>
                </div>
              </div>
            </Card>
          </form>

          {/* Right rail */}
          <div className="space-y-space-lg lg:col-span-5">
            <Card>
              <div className="mb-space-md flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary-container to-secondary text-white"><Sparkles className="h-5 w-5" /></span>
                  <div>
                    <p className="kicker">Meet your AI employee</p>
                    <p className="font-label-lg text-label-lg font-semibold">{form.business_name ? `${form.business_name} Assistant` : 'Your assistant'}</p>
                  </div>
                </div>
                <Badge variant="draft">Draft only</Badge>
              </div>
              <div className="rounded-xl bg-surface-container-low px-space-md py-2">
                <KeyValue label="Designation" value={form.business_name ? `${form.business_name} support assistant` : '—'} />
                <KeyValue label="Industry" value={form.industry || '—'} />
                <KeyValue label="Conversational tone" value={<span className="capitalize">{tone}</span>} />
                <KeyValue label="Knowledge grounding" value={
                  docs === null ? <Badge variant="warning">Step 2 required</Badge>
                    : docs.length ? <Badge variant="ready">{docs.length} document{docs.length === 1 ? '' : 's'}</Badge>
                      : <Badge variant="warning">No documents yet</Badge>} />
                <KeyValue label="Public channels" value={<Badge variant="outline">Not connected</Badge>} />
                <KeyValue label="Model" value={ai?.model || '—'} />
              </div>

              <div className="mt-space-md">
                <div className="mb-2 flex items-center justify-between">
                  <span className="kicker">Sample reply</span>
                  {sample && <span className="font-code-sm text-code-sm text-on-surface-variant">{sample.provider} · {sample.model}</span>}
                </div>
                {mode === 'create' ? (
                  <p className="text-body-sm text-on-surface-variant">After you create the workspace you can ask your assistant sample questions here and in AI Employee.</p>
                ) : (
                  <div className="space-y-3">
                    <div className="bubble-customer max-w-[85%] text-body-sm">What do you offer, and when are you open?</div>
                    {sample && (
                      <div className="ml-auto max-w-[90%] space-y-2">
                        <div className="bubble-ai text-body-sm">{sample.reply}</div>
                        <p className="text-right text-body-sm text-on-surface-variant">Generated draft · not sent · {sample.requires_approval ? 'would need approval' : 'routine'}</p>
                      </div>
                    )}
                    {sampleError && <Notice tone="error">{sampleError}</Notice>}
                    <Button variant="secondary" size="sm" loading={sampleBusy} onClick={trySample} icon={<Sparkles className="h-4 w-4" />}>
                      {sample ? 'Ask again' : 'Generate a sample reply'}
                    </Button>
                    <p className="text-body-sm text-on-surface-variant">Uses your saved profile and knowledge. Save first to include changes made above.</p>
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <div className="mb-space-md flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm">Onboarding pipeline</h2>
                <span className="font-code-sm text-code-sm text-on-surface-variant">1/6 in progress</span>
              </div>
              <ol className="space-y-2">
                {STEPS.slice(0, 5).map(s => {
                  const current = s.n === 1
                  const body = (
                    <div className={cn('flex items-start gap-3 rounded-xl p-3', current ? 'bg-primary-fixed/40 ring-1 ring-primary/20' : 'bg-surface-container-low', mode === 'edit' && !current && 'hover:bg-surface-container')}>
                      <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-label-sm', current ? 'bg-primary text-white' : 'bg-surface-container-lowest text-on-surface-variant')}>
                        {current ? s.n : s.n}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-label-lg text-label-lg font-semibold">{s.label}{current && <Badge variant="primary" size="sm">Current</Badge>}</p>
                        <p className="text-body-sm text-on-surface-variant">{s.desc}</p>
                      </div>
                      {mode === 'edit' && !current && <ChevronRight className="mt-1 h-4 w-4 text-on-surface-variant" />}
                    </div>
                  )
                  return <li key={s.n}>{mode === 'edit' && !current ? <Link href={s.href}>{body}</Link> : body}</li>
                })}
              </ol>
            </Card>

            <Card variant="tonal">
              <div className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="font-label-lg text-label-lg font-semibold">Isolated workspace data</p>
                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    Your profile, knowledge and conversations are only visible to members of this workspace. To draft a reply,
                    the relevant text is sent to the configured AI provider{ai?.live ? ` (${ai.provider.toUpperCase()})` : ''}.
                    No reply is ever delivered to a customer from this build.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <footer className="mt-space-xl flex flex-col gap-2 border-t border-outline-variant/40 py-space-md text-body-sm text-on-surface-variant sm:flex-row sm:justify-between">
          <span className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-600" /> Tenant isolation enforced on every request</span>
          <span>Step 1 of 6 · Business identity</span>
        </footer>
      </main>
    </div>
  )
}
