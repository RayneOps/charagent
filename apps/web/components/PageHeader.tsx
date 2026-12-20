'use client'

import Link from 'next/link'
import { Fragment, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

interface PageHeaderProps {
  title: string
  subtitle?: ReactNode
  eyebrow?: ReactNode
  breadcrumb?: Array<{ label: string; href?: string }>
  badges?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, eyebrow, breadcrumb, badges, actions, className = '' }: PageHeaderProps) {
  return (
    <div className={`mb-space-lg flex flex-col gap-4 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 font-label-sm text-label-sm uppercase text-on-surface-variant">
            {breadcrumb.map((item, i) => (
              <Fragment key={item.label}>
                {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden />}
                {item.href ? (
                  <Link href={item.href} className="hover:text-primary">{item.label}</Link>
                ) : (
                  <span className="text-primary">{item.label}</span>
                )}
              </Fragment>
            ))}
          </nav>
        )}
        {eyebrow && <div className="eyebrow mb-1.5 flex items-center gap-1.5">{eyebrow}</div>}
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">{title}</h1>
          {badges}
        </div>
        {subtitle && <p className="mt-1 max-w-2xl text-body-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
