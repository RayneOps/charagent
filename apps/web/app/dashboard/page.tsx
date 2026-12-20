'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowRight, Bot, CalendarClock, CheckCircle2, Circle, FileClock, GraduationCap, Hand, Inbox, Mail,
  MessageCircle, MessagesSquare, Plug, ShieldAlert, Sparkles,
} from 'lucide-react'
import {
  api, CHANNEL_LABEL, STATUS_LABEL, type Billing, type Conversation, type FollowUp, type KnowledgeDoc, type Message,
} from '@/lib/api'
import { cn, parseDate, pct, timeAgo } from '@/lib/format'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, KeyValue, Notice, PageHeader, Progress, ProviderBadge, StatCard } from '@/components'
import { useWorkspace } from './workspace-context'

type Data = { convs: Conversation[]; pending: Message[]; billing: Billing; followups: FollowUp[]; docs: KnowledgeDoc[] }

const STATUS_VARIANT: Record<string, 'warning' | 'primary' | 'success' | 'neutral' | 'secondary'> = {
  AWAITING_APPROVAL: 'warning', HUMAN_HANDLING: 'secondary', AI_HANDLING: 'primary', RESOLVED: 'success', OPEN: 'neutral',
}

function dayKey(d: Date) { return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` }

export default function DashboardOverview() {
  const { workspace, ai, profile, outboundMode } = useWorkspace()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [range, setRange] = useState<7 | 30>(7)

  useEffect(() => {
    const id = workspace.id
    setData(null)
    Promise.all([
      api<Conversation[]>(`/api/inbox/${id}/conversations`),
      api<Message[]>(`/api/inbox/${id}/approvals`),
      api<Billing>(`/api/billing/${id}`),
      api<FollowUp[]>(`/api/followups/${id}`),
      api<KnowledgeDoc[]>(`/api/knowledge/${id}`),
    ]).then(([convs, pending, billing, followups, docs]) => setData({ convs, pending, billing, followups, docs }))
      .catch(err => setError(err.message))
  }, [workspace.id])

  const chart = useMemo(() => {
    if (!data) return null
    const today = new Date()
    const days = Array.from({ length: range }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (range - 1 - i))
      return { key: dayKey(d), label: range === 7 ? d.toLocaleDateString(undefined, { weekday: 'short' }) : String(d.getDate()), date: d, wa: 0, email: 0 }
    })
    const index = new Map(days.map(d => [d.key, d]))
    for (const c of data.convs) {
      const d = parseDate(c.updated_at)
      const bucket = d && index.get(dayKey(d))
      if (bucket) c.channel === 'EMAIL' ? bucket.email++ : bucket.wa++
    }
    const total = days.reduce((s, d) => s + d.wa + d.email, 0)
    const wa = days.reduce((s, d) => s + d.wa, 0)
    const max = Math.max(1, ...days.map(d => d.wa + d.email))
    const busiest = days.reduce((a, b) => (b.wa + b.email > a.wa + a.email ? b : a), days[0])
    return { days, total, wa, max, busiest }
  }, [data, range])

  if (error) return <Notice tone="error" title="Could not load the overview">{error}</Notice>

  const convs = data?.convs ?? []
  const escalations = convs.filter(c => c.status === 'HUMAN_HANDLING')
  const pendingFollowups = (data?.followups ?? []).filter(f => f.status === 'PENDING')
  const live = !!ai?.live && !!ai?.configured

  const attention = data ? [
    data.pending.length > 0 && {
      tone: 'bg-amber-500', title: `AI replies awaiting approval (${data.pending.length})`, tag: <Badge variant="warning" size="sm">Pending review</Badge>,
      detail: data.pending.slice(0, 3).map(p => p.customer_identifier).join(', '), action: <Button size="sm" href="/dashboard/inbox" icon={<ArrowRight className="h-4 w-4" />} iconPosition="right">Review drafts</Button>,
    },
    escalations.length > 0 && {
      tone: 'bg-secondary', title: `Conversations needing a human (${escalations.length})`, tag: <Badge variant="secondary" size="sm">Human review</Badge>,
      detail: escalations.slice(0, 3).map(c => c.customer_name || c.customer_identifier).join(', '), action: <Button size="sm" variant="secondary" href="/dashboard/inbox">Take over thread</Button>,
    },
    {
      tone: 'bg-slate-400', title: 'No customer channel connected', tag: <Badge variant="draft" size="sm">Simulator only</Badge>,
      detail: 'WhatsApp and email connections are not available yet. Inbound messages come from the inbox simulator.', action: <Button size="sm" variant="secondary" href="/dashboard/integrations">View connections</Button>,
    },
    pendingFollowups.length > 0 && {
      tone: 'bg-primary', title: `Scheduled follow-ups (${pendingFollowups.length})`, tag: <Badge variant="draft" size="sm">Not executed</Badge>,
      detail: 'Follow-ups are recorded only; nothing is sent automatically.', action: <Button size="sm" variant="secondary" href="/dashboard/followups">View schedule</Button>,
    },
  ].filter(Boolean) as Array<{ tone: string; title: string; tag: React.ReactNode; detail: string; action: React.ReactNode }> : []

  const readiness = data ? [
    { label: 'Business profile completed', done: !!(profile?.description && profile?.industry), href: '/dashboard/onboarding' },
    { label: 'Knowledge base grounded', done: data.docs.length > 0, href: '/dashboard/knowledge', meta: `${data.docs.length} document${data.docs.length === 1 ? '' : 's'}` },
    { label: 'Live AI model configured', done: live, href: '/dashboard/ai', meta: ai?.model ?? undefined },
    { label: 'First conversation handled', done: convs.length > 0, href: '/dashboard/inbox' },
    { label: 'Customer channel connected', done: false, href: '/dashboard/integrations', meta: 'Not available yet' },
  ] : []
  const readyCount = readiness.filter(r => r.done).length

  return (
    <div className="space-y-space-lg">
      <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low px-space-md py-3 text-body-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <ProviderBadge ai={ai} />
          <span className="text-on-surface-variant">
            {live ? 'Replies are drafted by a live model.' : 'Replies are drafted by the local mock engine.'} Every number on this page comes from your workspace data.
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-on-surface-variant"><ShieldAlert className="h-4 w-4" /> Outbound delivery: {outboundMode === 'mock' ? 'mock log only' : 'disabled'}</span>
      </div>

      <PageHeader
        eyebrow={<><MessagesSquare className="h-3.5 w-3.5" /> Communications overview</>}
        title="Your business, at a glance."
        subtitle="Stay on top of conversations, approvals and your AI employee's activity across channels."
        actions={<>
          <Button variant="secondary" href="/dashboard/ai" icon={<GraduationCap className="h-4 w-4" />}>Train AI</Button>
          <Button href="/dashboard/inbox" icon={<Inbox className="h-4 w-4" />}>
            Open Inbox {data && data.pending.length > 0 && <span className="rounded-full bg-white/25 px-1.5 text-label-sm">{data.pending.length}</span>}
          </Button>
        </>}
      />

      <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Conversations" value={data ? convs.length : '—'} icon={<MessageCircle />} href="/dashboard/inbox"
          footer={data ? `${convs.filter(c => c.status !== 'RESOLVED').length} active threads` : 'Loading…'} />
        <StatCard label="Awaiting approval" value={data ? data.pending.length : '—'} icon={<FileClock />} tone="warning" href="/dashboard/inbox"
          footer={data?.pending.length ? 'Drafts need your review' : 'Nothing waiting'} />
        <StatCard label="AI drafts prepared" value={data ? data.billing.replies_used : '—'} icon={<Sparkles />} tone="secondary" href="/dashboard/billing"
          footer={data ? `This period · limit ${data.billing.monthly_reply_limit.toLocaleString()}` : 'Loading…'} />
        <StatCard label="Human escalations" value={data ? escalations.length : '—'} icon={<Hand />} tone="error" href="/dashboard/inbox"
          footer="Threads handed to your team" />
      </div>

      <div className="grid gap-gutter xl:grid-cols-12">
        <div className="space-y-gutter xl:col-span-8">
          <Card>
            <CardHeader icon={<AlertTriangle />} title="Needs your attention" subtitle="Items that need a human decision."
              actions={attention.length > 0 ? <Badge variant="error">{attention.length} item{attention.length === 1 ? '' : 's'}</Badge> : undefined} />
            {!data ? <p className="text-body-sm text-on-surface-variant">Loading…</p> : (
              <div className="space-y-2">
                {attention.map(a => (
                  <div key={a.title} className="flex flex-col gap-3 rounded-xl bg-surface-container-low p-space-md transition-colors hover:bg-surface-container sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', a.tone)} />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-label-lg text-label-lg font-semibold">{a.title} {a.tag}</p>
                        <p className="truncate text-body-sm text-on-surface-variant">{a.detail}</p>
                      </div>
                    </div>
                    <div className="shrink-0">{a.action}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Conversation activity" subtitle="Conversations by day of last activity, split by channel."
              actions={
                <div className="segmented" role="tablist">
                  {([7, 30] as const).map(r => (
                    <button key={r} type="button" role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={cn('segment', range === r && 'segment-active')}>{r} Days</button>
                  ))}
                </div>
              } />
            <div className="mb-3 flex gap-4 text-body-sm text-on-surface-variant">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-secondary" /> WhatsApp</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary-container" /> Email</span>
            </div>
            {chart && chart.total === 0 ? (
              <EmptyState icon={<MessagesSquare />} title="No activity in this period" description="Simulate an inbound message from the inbox to see activity here."
                action={<Button size="sm" href="/dashboard/inbox">Go to inbox</Button>} />
            ) : (
              <div className="rounded-xl bg-surface-container-low p-space-md">
                <div className="flex h-48 items-end gap-1.5 sm:gap-3" aria-label="Conversation activity chart">
                  {chart?.days.map(d => {
                    const t = d.wa + d.email
                    return (
                      <div key={d.key} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                        {t > 0 && <span className="text-label-sm text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100">{t}</span>}
                        <div className="flex w-full max-w-[44px] flex-col overflow-hidden rounded-t-md" style={{ height: `${(t / (chart?.max || 1)) * 80}%` }}
                          title={`${d.date.toLocaleDateString()}: ${d.wa} WhatsApp, ${d.email} email`}>
                          <div className="bg-primary-container" style={{ flex: d.email }} />
                          <div className="bg-secondary" style={{ flex: d.wa }} />
                        </div>
                        <span className={cn('text-label-sm', range === 30 && 'hidden sm:block')}>{d.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            {chart && chart.total > 0 && (
              <div className="mt-space-md grid gap-2 sm:grid-cols-3">
                <div className="tile"><p className="kicker">Channel mix</p><p className="font-label-lg text-label-lg font-semibold">{pct(chart.wa, chart.total)}% WhatsApp</p></div>
                <div className="tile"><p className="kicker">Busiest day</p><p className="font-label-lg text-label-lg font-semibold">{chart.busiest.date.toLocaleDateString(undefined, { weekday: 'long' })}</p></div>
                <div className="tile"><p className="kicker">In period</p><p className="font-label-lg text-label-lg font-semibold">{chart.total} conversation{chart.total === 1 ? '' : 's'}</p></div>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader icon={<MessagesSquare />} title="Recent conversations"
              actions={<Link href="/dashboard/inbox" className="flex items-center gap-1 font-label-md text-label-md text-primary">View all ({convs.length}) <ArrowRight className="h-3.5 w-3.5" /></Link>} />
            {data && convs.length === 0 ? (
              <EmptyState title="No conversations yet" description="Inbound WhatsApp and email messages will appear here. For now, use the inbox simulator." />
            ) : (
              <div className="space-y-2">
                {convs.slice(0, 5).map(c => (
                  <Link key={c.id} href={`/dashboard/inbox?c=${c.id}`} className="flex items-center gap-3 rounded-xl bg-surface-container-low p-space-md transition-colors hover:bg-surface-container">
                    <Avatar name={c.customer_name || c.customer_identifier} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-label-lg text-label-lg font-semibold">
                        {c.customer_name || c.customer_identifier}
                        <Badge variant={c.channel === 'EMAIL' ? 'primary' : 'success'} size="sm" icon={c.channel === 'EMAIL' ? <Mail /> : <MessageCircle />}>{CHANNEL_LABEL[c.channel]}</Badge>
                        <span className="text-body-sm font-normal text-on-surface-variant">{timeAgo(c.updated_at)}</span>
                      </p>
                      <p className="truncate text-body-sm text-on-surface-variant">{c.last_message}</p>
                    </div>
                    <Badge variant={STATUS_VARIANT[c.status] ?? 'neutral'} dot>{STATUS_LABEL[c.status] ?? c.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-gutter xl:col-span-4">
          <Card>
            <CardHeader title="AI Employee" actions={<Badge variant={live ? 'live' : 'mock'} dot>{live ? 'Live drafts' : 'Mock mode'}</Badge>} />
            <div className="mb-space-md flex items-center gap-3 rounded-xl bg-surface-container-low p-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary-container to-secondary text-white"><Bot className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate font-label-lg text-label-lg font-semibold">{profile?.business_name ?? workspace.name} Assistant</p>
                <p className="truncate font-code-sm text-code-sm text-on-surface-variant">{ai?.model ?? '—'}</p>
              </div>
            </div>
            <KeyValue label="Automation mode" value={profile?.autonomy_level === 'auto' ? 'Supervised (routine auto-approved)' : 'Draft only'} />
            <KeyValue label="Delivery" value="Never sent (outbound disabled)" />
            <KeyValue label="Grounding" value={data ? `${data.docs.length} knowledge document${data.docs.length === 1 ? '' : 's'}` : '—'} />
            <KeyValue label="Tone" value={<span className="capitalize">{profile?.ai_tone ?? '—'}</span>} />
            <div className="mt-space-md flex gap-2">
              <Button size="sm" href="/dashboard/ai" icon={<Sparkles className="h-4 w-4" />}>Test assistant</Button>
              <Button size="sm" variant="secondary" href="/dashboard/followups">Manage rules</Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Channel health" actions={<span className="text-body-sm text-on-surface-variant">0 connected</span>} />
            {[{ name: 'WhatsApp Cloud API', icon: <MessageCircle className="h-4 w-4" /> }, { name: 'Business email', icon: <Mail className="h-4 w-4" /> }].map(ch => (
              <div key={ch.name} className="mb-2 rounded-xl bg-surface-container-low p-3 last:mb-0">
                <p className="flex items-center justify-between gap-2 font-label-lg text-label-lg font-semibold">
                  <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-slate-400" /> {ch.name}</span>
                  <Badge variant="outline" size="sm">Not connected</Badge>
                </p>
                <p className="mt-1 text-body-sm text-on-surface-variant">Connection not available yet. Simulated messages only.</p>
              </div>
            ))}
            <Link href="/dashboard/integrations" className="mt-2 flex items-center gap-1 font-label-md text-label-md text-primary"><Plug className="h-3.5 w-3.5" /> Channel connections</Link>
          </Card>

          <Card>
            <CardHeader title="Upcoming follow-ups" actions={<Link href="/dashboard/followups" className="font-label-md text-label-md text-primary">Manage →</Link>} />
            <div className="mb-space-md grid grid-cols-2 gap-2 text-center">
              <div className="tile"><p className="font-headline-md text-headline-md">{pendingFollowups.length}</p><p className="text-body-sm text-on-surface-variant">Scheduled</p></div>
              <div className="tile"><p className="font-headline-md text-headline-md text-slate-400">0</p><p className="text-body-sm text-on-surface-variant">Dispatched</p></div>
            </div>
            {pendingFollowups.slice(0, 2).map(f => (
              <div key={f.id} className="mb-2 flex items-start justify-between gap-2 rounded-lg bg-surface-container-low p-3 text-body-sm">
                <div className="min-w-0"><p className="truncate font-semibold">{f.customer}</p><p className="truncate text-on-surface-variant">{f.purpose}</p></div>
                <span className="flex shrink-0 items-center gap-1 text-on-surface-variant"><CalendarClock className="h-3.5 w-3.5" />{timeAgo(f.scheduled_for)}</span>
              </div>
            ))}
            <p className="text-body-sm text-on-surface-variant">No worker executes follow-ups yet.</p>
          </Card>

          <Card>
            <CardHeader title="Monthly usage" actions={data && <Badge variant="outline" className="capitalize">{data.billing.plan_name} plan</Badge>} />
            {data && (
              <>
                <div className="mb-1.5 flex justify-between text-body-sm">
                  <span className="font-semibold">AI replies</span>
                  <span className="tabular-nums">{data.billing.replies_used.toLocaleString()} / {data.billing.monthly_reply_limit.toLocaleString()} ({pct(data.billing.replies_used, data.billing.monthly_reply_limit)}%)</span>
                </div>
                <Progress value={data.billing.replies_used} max={data.billing.monthly_reply_limit} tone={pct(data.billing.replies_used, data.billing.monthly_reply_limit) >= 80 ? 'warning' : 'primary'} />
                <p className="mt-2 text-body-sm text-on-surface-variant">{Math.max(0, data.billing.monthly_reply_limit - data.billing.replies_used).toLocaleString()} replies left. AI drafting stops when the limit is reached.</p>
              </>
            )}
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader icon={<CheckCircle2 />} title="Workspace readiness checklist" actions={<Badge variant="primary">{readyCount} of {readiness.length} complete</Badge>} />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {readiness.map(r => (
            <Link key={r.label} href={r.href} className="flex items-start gap-2 rounded-xl bg-surface-container-low p-3 transition-colors hover:bg-surface-container">
              {r.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
              <div className="min-w-0">
                <p className="font-label-lg text-label-lg font-semibold">{r.label}</p>
                {r.meta && <p className="truncate text-body-sm text-on-surface-variant">{r.meta}</p>}
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}
