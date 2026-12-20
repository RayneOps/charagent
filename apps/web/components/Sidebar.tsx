'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ReactNode } from 'react'
import { BookOpen, Bot, CalendarClock, CreditCard, Inbox, LayoutGrid, LogOut, Plug, Rocket, Settings, X } from 'lucide-react'
import { cn } from '@/lib/format'
import { Avatar } from './Status'
import { Logo } from './Logo'

interface NavItem { name: string; href: string; icon: ReactNode; badge?: ReactNode }

interface SidebarProps {
  workspaces?: Array<{ id: string; name: string }>
  currentWorkspaceId?: string
  onWorkspaceChange?: (id: string) => void
  pendingApprovals?: number
  aiLive?: boolean
  user?: { name: string; email: string; role?: string }
  onSignOut: () => void
  /** Mobile drawer state; on lg+ the sidebar is always visible. */
  open?: boolean
  onClose?: () => void
}

export function Sidebar({ workspaces = [], currentWorkspaceId, onWorkspaceChange, pendingApprovals, aiLive, user, onSignOut, open = false, onClose }: SidebarProps) {
  const pathname = usePathname()

  const sections: Array<{ heading?: string; items: NavItem[] }> = [
    {
      items: [
        { name: 'Overview', href: '/dashboard', icon: <LayoutGrid /> },
        { name: 'Deals', href: '/dashboard/deals', icon: <LayoutGrid /> },
        { name: 'Inbox', href: '/dashboard/inbox', icon: <Inbox />, badge: pendingApprovals ? pendingApprovals : undefined },
        { name: 'AI Employee', href: '/dashboard/ai', icon: <Bot />, badge: aiLive === undefined ? undefined : aiLive ? 'Live' : 'Mock' },
        { name: 'Business Knowledge', href: '/dashboard/knowledge', icon: <BookOpen /> },
      ],
    },
    { heading: 'Channels', items: [{ name: 'Connections', href: '/dashboard/integrations', icon: <Plug /> }] },
    {
      heading: 'Operations',
      items: [
        { name: 'Follow-ups', href: '/dashboard/followups', icon: <CalendarClock /> },
        { name: 'Billing', href: '/dashboard/billing', icon: <CreditCard /> },
        { name: 'Settings', href: '/dashboard/settings', icon: <Settings /> },
        { name: 'Setup guide', href: '/dashboard/onboarding', icon: <Rocket /> },
      ],
    },
  ]

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full w-72 flex-col bg-surface-container-lowest shadow-rail transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <Logo href="/dashboard" />
          <button type="button" onClick={onClose} className="btn-ghost !p-1.5 lg:hidden" aria-label="Close navigation"><X className="h-5 w-5" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Main navigation">
          {sections.map((section, i) => (
            <div key={i} className={cn(i > 0 && 'mt-5')}>
              {section.heading && <p className="mb-1.5 px-4 font-label-sm text-label-sm uppercase text-on-surface-variant/80">{section.heading}</p>}
              <div className="flex flex-col gap-1">
                {section.items.map(item => {
                  const active = item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-4 py-2.5 font-label-lg text-label-lg transition-colors [&_svg]:h-[18px] [&_svg]:w-[18px]',
                        active ? 'bg-primary-container font-semibold text-on-primary-container shadow-sm' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                      )}
                    >
                      <span className="flex items-center gap-3">{item.icon}{item.name}</span>
                      {item.badge !== undefined && (
                        <span className={cn('rounded-full px-2 py-0.5 font-label-sm text-label-sm', active ? 'bg-white/20 text-white' : typeof item.badge === 'number' ? 'bg-secondary text-on-secondary' : 'bg-surface-container text-primary')}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-2 p-3">
          {workspaces.length > 0 && (
            <div className="rounded-xl bg-surface-container-low p-3">
              <label htmlFor="workspace-select" className="kicker mb-1 block">Workspace</label>
              <select
                id="workspace-select"
                className="w-full cursor-pointer truncate bg-transparent font-label-lg text-label-lg font-semibold text-on-surface outline-none"
                value={currentWorkspaceId || ''}
                onChange={e => onWorkspaceChange?.(e.target.value)}
              >
                {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          )}
          {user && (
            <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-3">
              <Avatar name={user.name || user.email} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-label-lg text-label-lg text-on-surface">{user.name || user.email}</p>
                <p className="truncate text-body-sm text-on-surface-variant">{user.role ? `${user.role.charAt(0)}${user.role.slice(1).toLowerCase()} · ` : ''}{user.email}</p>
              </div>
              <button type="button" onClick={onSignOut} className="btn-ghost !p-1.5 text-error hover:!text-error" aria-label="Sign out" title="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
