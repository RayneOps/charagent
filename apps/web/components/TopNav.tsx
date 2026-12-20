'use client'

import Link from 'next/link'
import { Fragment } from 'react'
import { ChevronRight, CircleHelp, Menu } from 'lucide-react'
import type { AIStatus } from '@/lib/api'
import { Avatar, OutboundBadge, ProviderBadge } from './Status'

interface TopNavProps {
  breadcrumb?: Array<{ label: string; href?: string }>
  ai?: AIStatus | null
  outboundMode?: string | null
  user?: { name: string; email: string }
  onMenu?: () => void
}

/** Pinned glass top bar of the authenticated app (Stitch header). Shows the real AI and outbound state. */
export function TopNav({ breadcrumb = [], ai, outboundMode, user, onMenu }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/[0.82] px-4 backdrop-blur-xl sm:px-space-lg">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onMenu} className="btn-ghost !p-2 lg:hidden" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 font-label-md text-label-md text-on-surface-variant sm:flex">
          {breadcrumb.map((item, i) => (
            <Fragment key={`${item.label}-${i}`}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />}
              {item.href ? (
                <Link href={item.href} className="truncate hover:text-primary">{item.label}</Link>
              ) : (
                <span className="truncate font-semibold text-on-surface">{item.label}</span>
              )}
            </Fragment>
          ))}
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-2 md:flex" data-testid="ai-mode">
          <ProviderBadge ai={ai ?? null} />
          <span className="hidden xl:inline-flex"><OutboundBadge mode={outboundMode ?? null} /></span>
        </div>
        <Link href="/dashboard/onboarding" className="btn-ghost !p-2" aria-label="Setup guide" title="Setup guide">
          <CircleHelp className="h-5 w-5" />
        </Link>
        {user && <Avatar name={user.name || user.email} size="sm" />}
      </div>
    </header>
  )
}
