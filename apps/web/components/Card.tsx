'use client'

import { HTMLAttributes, ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/format'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outlined' | 'tonal'
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const variants = {
  default: 'bg-surface-container-lowest shadow-card ring-1 ring-outline-variant/40',
  elevated: 'bg-surface-container-lowest shadow-card ring-1 ring-outline-variant/40 transition-shadow hover:shadow-md',
  outlined: 'bg-surface-container-lowest ring-1 ring-outline-variant',
  tonal: 'bg-surface-container-low',
}

const paddings = { none: '', sm: 'p-space-md', md: 'p-space-lg', lg: 'p-8' }

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ children, variant = 'default', padding = 'md', className = '', ...props }, ref) => (
    <div ref={ref} className={cn('rounded-xl', variants[variant], paddings[padding], className)} {...props}>
      {children}
    </div>
  )
)
Card.displayName = 'Card'

interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode
  subtitle?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
}

/** Section header used across the Stitch screens: optional icon tile, title, subtitle, right-aligned actions. */
export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ children, title, subtitle, icon, actions, className = '', ...props }, ref) => (
    <div ref={ref} className={cn('mb-space-md', className)} {...props}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-fixed/60 text-primary [&>svg]:h-[18px] [&>svg]:w-[18px]">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="font-headline-sm text-headline-sm text-on-surface">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-body-sm text-on-surface-variant">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
)
CardHeader.displayName = 'CardHeader'

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className = '', ...props }, ref) => (
    <div ref={ref} className={className} {...props}>{children}</div>
  )
)
CardContent.displayName = 'CardContent'

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className = '', ...props }, ref) => (
    <div ref={ref} className={cn('mt-space-md border-t border-outline-variant/40 pt-space-md', className)} {...props}>{children}</div>
  )
)
CardFooter.displayName = 'CardFooter'
