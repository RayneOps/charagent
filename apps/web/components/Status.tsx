'use client'

import Link from 'next/link'
import { ReactNode } from 'react'
import { Ban, Inbox, Info, Lock, ShieldCheck } from 'lucide-react'
import type { AIStatus } from '@/lib/api'
import { cn, initials } from '@/lib/format'
import { Badge } from './Badge'

/** KPI tile (Stitch overview / billing / connections headers). Values must come from the API. */
export function StatCard({ label, value, unit, icon, footer, tone = 'primary', href }: {
  label: string
  value: ReactNode
  unit?: ReactNode
  icon?: ReactNode
  footer?: ReactNode
  tone?: 'primary' | 'warning' | 'secondary' | 'error' | 'success'
  href?: string
}) {
  const toneClass = {
    primary: 'bg-primary-fixed/60 text-primary',
    secondary: 'bg-secondary-fixed/70 text-secondary',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-50 text-red-600',
    success: 'bg-emerald-50 text-emerald-700',
  }[tone]
  const body = (
    <div className="flex h-full flex-col justify-between gap-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-card ring-1 ring-outline-variant/40 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className="kicker">{label}</span>
        {icon && <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&>svg]:h-[18px] [&>svg]:w-[18px]', toneClass)}>{icon}</span>}
      </div>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-headline-xl text-headline-xl tabular-nums text-on-surface">{value}</span>
        {unit}
      </div>
      {footer && <div className="truncate text-body-sm text-on-surface-variant">{footer}</div>}
    </div>
  )
  return href ? <Link href={href} className="block">{body}</Link> : body
}

/** Visual switch. When `locked`, it reflects a policy enforced server-side and cannot be changed here. */
export function Toggle({ checked, onChange, disabled, locked, label }: {
  checked: boolean
  onChange?: (v: boolean) => void
  disabled?: boolean
  locked?: boolean
  label: string
}) {
  const inert = disabled || locked || !onChange
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={inert}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-primary-container' : 'bg-slate-200',
        inert && 'cursor-not-allowed',
        disabled && !locked && 'opacity-50',
      )}
    >
      <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
    </button>
  )
}

/** A setting row with description and a switch (Stitch "Channel Governance & Safeguards" / "Safety Controls"). */
export function PolicyRow({ title, description, checked, locked, unavailable, onChange, note }: {
  title: string
  description: ReactNode
  checked: boolean
  locked?: boolean
  unavailable?: boolean
  onChange?: (v: boolean) => void
  note?: ReactNode
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 rounded-xl bg-surface-container-low p-space-md', unavailable && 'opacity-70')}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label-lg text-label-lg font-semibold text-on-surface">{title}</span>
          {locked && <span title="Enforced by the server" className="text-on-surface-variant"><Lock className="h-3.5 w-3.5" /></span>}
          {unavailable && <Badge variant="draft" size="sm">Not available yet</Badge>}
        </div>
        <p className="mt-1 text-body-sm text-on-surface-variant">{description}</p>
        {note && <p className="mt-1.5 text-body-sm text-primary">{note}</p>}
      </div>
      <Toggle label={title} checked={checked} locked={locked} disabled={unavailable} onChange={onChange} />
    </div>
  )
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant/80 bg-surface-container-low/50 px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest text-primary shadow-card [&>svg]:h-5 [&>svg]:w-5">{icon ?? <Inbox />}</span>
      <p className="font-headline-sm text-headline-sm text-on-surface">{title}</p>
      {description && <p className="max-w-md text-body-sm text-on-surface-variant">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Inline notice. `unavailable` is used for Stitch controls whose backend does not exist yet. */
export function Notice({ tone = 'info', title, children, className = '' }: {
  tone?: 'info' | 'warning' | 'error' | 'success' | 'unavailable'
  title?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const styles = {
    info: 'bg-primary-fixed/40 text-on-primary-fixed-variant ring-primary/15',
    warning: 'bg-amber-50 text-amber-800 ring-amber-200',
    error: 'bg-red-50 text-red-700 ring-red-200',
    success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    unavailable: 'bg-slate-50 text-slate-600 ring-slate-200',
  }[tone]
  const Icon = tone === 'unavailable' ? Ban : tone === 'success' ? ShieldCheck : Info
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={cn('flex gap-3 rounded-xl p-space-md text-body-sm ring-1 ring-inset', styles, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-0.5">
        {title && <p className="font-label-lg text-label-lg font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}

export function Avatar({ name, size = 'md', className = '' }: { name: string | null | undefined; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span className={cn(
      'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-fixed font-label-md text-label-md text-on-primary-fixed-variant',
      size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11 text-label-lg' : 'h-9 w-9',
      className,
    )}>
      {initials(name)}
    </span>
  )
}

/** Truthful AI provider state from /health: mock, live, or misconfigured. */
export function ProviderBadge({ ai, showModel = true }: { ai: AIStatus | null; showModel?: boolean }) {
  if (!ai) return <Badge variant="neutral">AI status unknown</Badge>
  if (!ai.live) return <Badge variant="mock" dot>Mock mode — no live model</Badge>
  if (!ai.configured) return <Badge variant="error" dot>{ai.provider.toUpperCase()} misconfigured</Badge>
  return <Badge variant="live" dot>{ai.provider.toUpperCase()} live{showModel && ai.model ? ` · ${ai.model}` : ''}</Badge>
}

export function OutboundBadge({ mode }: { mode: string | null }) {
  if (mode === 'mock') return <Badge variant="warning" dot>Outbound: mock log only</Badge>
  return <Badge variant="draft" icon={<Lock />}>Outbound disabled — nothing is sent</Badge>
}

/** A labelled key/value row used in summary cards. */
export function KeyValue({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-body-sm">
      <span className="text-on-surface-variant">{label}</span>
      <span className="text-right font-medium text-on-surface">{value}</span>
    </div>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return <Notice tone="error">{children}</Notice>
}
