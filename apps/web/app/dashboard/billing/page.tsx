'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bell, Bot, CheckCircle2, CreditCard, FileText, Lock, MessagesSquare, Network, Receipt, ShieldCheck, Users } from 'lucide-react'
import { api, isOwner, type Billing, type Conversation } from '@/lib/api'
import { cn, pct } from '@/lib/format'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Notice, PageHeader, PolicyRow, Progress, StatCard } from '@/components'
import { useWorkspace } from '../workspace-context'

// Allowances mirror PLAN_LIMITS in apps/api/routers/billing_router.py. Prices are not set yet.
const PLANS = [
  { key: 'starter', tier: 'Tier 01', name: 'Starter', blurb: 'For solo founders and boutique businesses starting with AI drafting.', replies: 500,
    features: ['500 grounded AI replies / month', 'Draft-only and supervised modes', 'Business knowledge grounding', 'Unified inbox with approvals'] },
  { key: 'growth', tier: 'Tier 02', name: 'Growth', blurb: 'For teams handling continuous customer enquiries.', replies: 2500, popular: true,
    features: ['2,500 grounded AI replies / month', 'Everything in Starter', 'Follow-up scheduling', 'Priority onboarding'] },
  { key: 'scale', tier: 'Tier 03', name: 'Scale', blurb: 'For multi-branch businesses with high message volume.', replies: 10000,
    features: ['10,000 grounded AI replies / month', 'Everything in Growth', 'Custom volume contracts', 'Dedicated support'] },
]

export default function BillingPage() {
  const { workspace, role, me } = useWorkspace()
  const owner = isOwner(role)
  const [billing, setBilling] = useState<Billing | null>(null)
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(() => api<Billing>(`/api/billing/${workspace.id}`).then(setBilling), [workspace.id])
  useEffect(() => {
    load().catch(e => setError(e.message))
    api<Conversation[]>(`/api/inbox/${workspace.id}/conversations`).then(setConvs).catch(() => {})
  }, [load, workspace.id])

  const change = async (plan: string) => {
    setError('')
    setBusy(plan)
    try {
      await api(`/api/billing/${workspace.id}/upgrade`, { method: 'POST', json: { plan_name: plan } })
      await load()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  const used = billing ? pct(billing.replies_used, billing.monthly_reply_limit) : 0
  const current = PLANS.find(p => p.key === billing?.plan_name)

  return (
    <div className="space-y-space-lg">
      <PageHeader
        breadcrumb={[{ label: 'Workspace', href: '/dashboard' }, { label: 'Billing & subscription' }]}
        title="Billing & Subscription"
        subtitle="Your plan and AI reply usage. Only workspace owners can change plans."
        actions={<Button variant="secondary" icon={<Receipt className="h-4 w-4" />} onClick={() => document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })}>View plans</Button>}
      />
      {error && <Notice tone="error">{error}</Notice>}

      <Card padding="lg">
        <div className="flex flex-col gap-space-md lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="kicker flex flex-wrap items-center gap-2">Your current plan <Badge variant="warning" dot>No paid subscription · evaluation</Badge></p>
            <h2 className="mt-2 font-headline-xl text-headline-xl capitalize">{billing ? `${current?.name ?? billing.plan_name} plan` : '—'}</h2>
            <p className="mt-2 text-body-md text-on-surface-variant">
              Payments are not implemented: no card is stored, nothing is charged and no checkout exists. Plan allowances apply as soon as they are switched.
            </p>
          </div>
          <Badge variant={billing?.status === 'active' ? 'ready' : 'warning'} size="lg" className="capitalize">{billing?.status ?? '—'}</Badge>
        </div>
        <div className="mt-space-lg grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="tile"><p className="kicker">Billing cycle</p><p className="mt-1 font-label-lg text-label-lg font-semibold">Not billed</p><p className="text-body-sm text-on-surface-variant">No payment provider</p></div>
          <div className="tile"><p className="kicker">Grounded AI replies</p><p className="mt-1 font-label-lg text-label-lg font-semibold text-primary">{billing ? `${billing.replies_used.toLocaleString()} / ${billing.monthly_reply_limit.toLocaleString()}` : '—'}</p><p className="text-body-sm text-on-surface-variant">{used}% of allowance used</p></div>
          <div className="tile"><p className="kicker">Connected channels</p><p className="mt-1 font-label-lg text-label-lg font-semibold">0</p><p className="text-body-sm text-on-surface-variant">Simulator only</p></div>
          <div className="tile"><p className="kicker">Your role</p><p className="mt-1 font-label-lg text-label-lg font-semibold capitalize">{role?.toLowerCase() ?? '—'}</p><p className="text-body-sm text-on-surface-variant">{owner ? 'Can change plans' : 'Read-only billing'}</p></div>
        </div>
      </Card>

      <div>
        <h2 className="mb-space-md flex items-center gap-2 font-headline-md text-headline-md"><Bot className="h-5 w-5 text-primary" /> Active cycle usage</h2>
        <div className="grid gap-gutter sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="AI replies generated" value={billing ? billing.replies_used.toLocaleString() : '—'} icon={<Bot />}
            unit={billing && <span className="text-body-sm text-on-surface-variant">/ {billing.monthly_reply_limit.toLocaleString()}</span>}
            footer={<Progress value={billing?.replies_used ?? 0} max={billing?.monthly_reply_limit ?? 1} tone={used >= 80 ? 'warning' : 'primary'} />} />
          <StatCard label="Conversations" value={convs ? convs.length : '—'} icon={<MessagesSquare />} tone="secondary" footer="All simulated inbound" />
          <StatCard label="Connected channels" value={0} icon={<Network />} tone="success" footer="Connections not available yet" />
          <StatCard label="Team members" value="—" icon={<Users />} tone="warning" footer="Team listing not available yet" />
        </div>
      </div>

      <div id="plans">
        <div className="mb-space-md flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-headline-md text-headline-md">Compare subscription plans</h2>
            <p className="text-body-sm text-on-surface-variant">Allowances are what the API enforces today. Prices have not been set.</p>
          </div>
          <Badge variant="draft">Paystack checkout: not available</Badge>
        </div>
        <div className="grid gap-gutter lg:grid-cols-3">
          {PLANS.map(p => {
            const active = billing?.plan_name === p.key
            return (
              <div key={p.key} className={cn('relative flex flex-col rounded-xl bg-surface-container-lowest p-space-lg shadow-card ring-1',
                p.popular ? 'ring-2 ring-primary/50' : 'ring-outline-variant/40')}>
                {p.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 font-label-sm text-label-sm uppercase text-white">Most popular</span>}
                <p className="kicker">{p.tier}</p>
                <div className="flex items-center justify-between"><h3 className="font-headline-md text-headline-md">{p.name}</h3>{active && <Badge variant="ready">Current</Badge>}</div>
                <p className="mt-1 text-body-sm text-on-surface-variant">{p.blurb}</p>
                <div className="my-space-md rounded-lg bg-surface-container-low p-3">
                  <p className="font-label-lg text-label-lg font-semibold">Price to be confirmed</p>
                  <p className="text-body-sm text-on-surface-variant">Billed in NGN / USD once checkout exists</p>
                </div>
                <ul className="flex-1 space-y-2">
                  {p.features.map(f => <li key={f} className="flex items-start gap-2 text-body-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {f}</li>)}
                </ul>
                <Button className="mt-space-lg w-full" variant={p.popular ? 'primary' : 'secondary'} disabled={active || !owner} loading={busy === p.key} onClick={() => change(p.key)}
                  title={!owner ? 'Only owners can change plans' : undefined}>
                  {active ? 'Current plan' : `Switch to ${p.name} (dev · no payment)`}
                </Button>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-body-sm text-on-surface-variant">Plan switching is a development convenience; the API refuses it in production until Paystack checkout is built.</p>
      </div>

      <div className="grid gap-gutter lg:grid-cols-2">
        <Card>
          <CardHeader icon={<CreditCard />} title="Payment method" actions={<Badge variant="outline">No card stored</Badge>} />
          <Notice tone="unavailable">Payments will run through Paystack’s hosted checkout so RayneOps never stores card details. This integration is not built yet.</Notice>
          <Button className="mt-space-md w-full" variant="secondary" disabled>Add payment method via Paystack</Button>
        </Card>
        <Card>
          <CardHeader icon={<ShieldCheck />} title="Billing governance & roles" actions={<Badge variant={owner ? 'ready' : 'outline'}>{owner ? 'Owner authorised' : 'Read-only'}</Badge>} />
          <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-3">
            <Avatar name={me?.full_name || me?.email} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-label-lg text-label-lg font-semibold">{me?.full_name || me?.email}</p>
              <p className="truncate text-body-sm text-on-surface-variant">{me?.email}</p>
            </div>
            <Badge variant="primary" size="sm">{role ?? '—'}</Badge>
          </div>
          <p className="mt-space-md text-body-sm text-on-surface-variant">Only workspace owners can change plans. Admins, agents and viewers can see usage.</p>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<Bell />} title="Usage alerts & threshold guards" />
        <div className="space-y-3">
          <PolicyRow title="Quota reached: stop AI drafting" description="When the monthly allowance is used up, new messages get no AI draft (HTTP 402) instead of overage charges." checked locked />
          <PolicyRow title="Approaching allowance alert (80%)" description="Email the owner when usage crosses 80%." checked={false} unavailable />
          <PolicyRow title="Payment renewal reminder" description="Notice before a recurring charge." checked={false} unavailable />
        </div>
      </Card>

      <Card>
        <CardHeader icon={<FileText />} title="Billing history & invoices" />
        <EmptyState icon={<Lock />} title="No invoices yet" description="No payments have been taken. Invoices will appear here once Paystack checkout exists." />
      </Card>
    </div>
  )
}
