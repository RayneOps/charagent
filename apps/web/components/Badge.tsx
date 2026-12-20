'use client'

import { HTMLAttributes, ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/format'

// Status palette from the Stitch DESIGN.md ("Operational Status Badges").
export type BadgeVariant =
  | 'primary' | 'secondary' | 'tertiary' | 'success' | 'warning' | 'error' | 'outline' | 'neutral'
  | 'mock' | 'draft' | 'training' | 'ready' | 'live'

const variants: Record<BadgeVariant, string> = {
  primary: 'bg-primary-fixed/70 text-on-primary-fixed-variant ring-primary/15',
  secondary: 'bg-secondary-fixed/70 text-secondary ring-secondary/15',
  tertiary: 'bg-primary-fixed/50 text-tertiary ring-tertiary/15',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-300',
  mock: 'bg-amber-100 text-amber-700 ring-amber-300',
  error: 'bg-red-50 text-red-600 ring-red-200',
  outline: 'bg-surface-container-lowest text-on-surface-variant ring-outline-variant',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-300',
  draft: 'bg-slate-100 text-slate-600 ring-slate-300',
  training: 'bg-violet-100 text-violet-700 ring-violet-200',
  live: 'bg-blue-50 text-blue-700 ring-blue-200',
}

const dotColor: Partial<Record<BadgeVariant, string>> = {
  mock: 'bg-amber-500', warning: 'bg-amber-500', success: 'bg-emerald-500', ready: 'bg-emerald-500',
  error: 'bg-red-500', live: 'bg-blue-500', training: 'bg-violet-500', primary: 'bg-primary', neutral: 'bg-slate-400', draft: 'bg-slate-400',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  dot?: boolean
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'neutral', size = 'md', icon, dot, className = '', ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-label-sm text-label-sm ring-1 ring-inset [&>svg]:h-3 [&>svg]:w-3',
        size === 'lg' ? 'px-3 py-1' : size === 'sm' ? 'px-2 py-0.5' : 'px-2.5 py-[3px]',
        variants[variant],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotColor[variant] ?? 'bg-current', variant === 'training' && 'animate-soft-pulse')} />}
      {icon}
      {children}
    </span>
  )
)
Badge.displayName = 'Badge'
