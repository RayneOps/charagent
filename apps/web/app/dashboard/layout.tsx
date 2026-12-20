'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { api, type Health, type Me, type Message, type Profile, type Workspace } from '@/lib/api'
import { Notice, Sidebar, TopNav } from '@/components'
import { WorkspaceContext } from './workspace-context'
import { OnboardingView } from './onboarding/onboarding-view'

const TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/deals': 'Deals',
  '/dashboard/inbox': 'Inbox',
  '/dashboard/ai': 'AI Employee',
  '/dashboard/knowledge': 'Business Knowledge',
  '/dashboard/integrations': 'Channel Connections',
  '/dashboard/followups': 'Automation & Follow-ups',
  '/dashboard/billing': 'Billing & Subscription',
  '/dashboard/settings': 'Settings & Team',
  '/dashboard/onboarding': 'Setup guide',
}

async function signOut() {
  await api('/api/auth/logout', {method:'POST'})
  localStorage.removeItem('token')
  localStorage.removeItem('workspaceId')
  window.location.href = '/login'
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null)
  const [current, setCurrent] = useState<Workspace | null>(null)
  const [health, setHealth] = useState<Health | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [pending, setPending] = useState(0)
  const [error, setError] = useState('')
  const [navOpen, setNavOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const [list, user] = await Promise.all([api<Workspace[]>('/api/workspaces'), api<Me>('/api/auth/me')])
      setMe(user)
      setWorkspaces(list)
      const saved = localStorage.getItem('workspaceId')
      setCurrent(list.find(w => w.id === saved) ?? list[0] ?? null)
    } catch (err: any) {
      if (err.status === 401) router.replace('/login')
      else setError(err.message)
    }
    api<Health>('/health').then(setHealth).catch(() => setHealth(null))
  }, [router])

  useEffect(() => {
    load()
  }, [load, router])

  const refresh = useCallback(() => {
    if (!current) return
    api<Profile>(`/api/workspaces/${current.id}/profile`).then(setProfile).catch(() => setProfile(null))
    api<Message[]>(`/api/inbox/${current.id}/approvals`).then(p => setPending(p.length)).catch(() => {})
  }, [current])

  useEffect(() => {
    if (!current) return
    localStorage.setItem('workspaceId', current.id)
    refresh()
  }, [current, refresh])

  // Keep the inbox badge current as the user moves around.
  useEffect(() => {
    if (current) api<Message[]>(`/api/inbox/${current.id}/approvals`).then(p => setPending(p.length)).catch(() => {})
  }, [pathname, current])

  const ctx = useMemo(() => current && ({
    workspace: current,
    ai: health?.ai ?? null,
    outboundMode: health?.outbound_mode ?? null,
    me,
    profile,
    role: profile?.role,
    pendingApprovals: pending,
    refresh,
  }), [current, health, me, profile, pending, refresh])

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <Notice tone="error" title="Could not reach the RayneOps API">{error}. Check that the API is running on {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}.</Notice>
      </div>
    )
  }
  if (workspaces === null) {
    return <div className="flex min-h-screen items-center justify-center gap-2 text-on-surface-variant"><Loader2 className="h-5 w-5 animate-spin" /> Loading workspace…</div>
  }
  if (!current || !ctx) {
    return (
      <OnboardingView
        mode="create"
        ai={health?.ai ?? null}
        onCreated={ws => {
          setWorkspaces(list => [...(list ?? []), ws])
          setCurrent(ws)
          router.push('/dashboard/knowledge')
        }}
      />
    )
  }

  const user = me ? { name: me.full_name || me.email.split('@')[0], email: me.email, role: profile?.role } : undefined

  // The onboarding screen has its own full-width chrome (Stitch "Business Onboarding").
  if (pathname.startsWith('/dashboard/onboarding')) {
    return <WorkspaceContext.Provider value={ctx}>{children}</WorkspaceContext.Provider>
  }

  return (
    <WorkspaceContext.Provider value={ctx}>
      <div className="min-h-screen bg-surface">
        <Sidebar
          workspaces={workspaces}
          currentWorkspaceId={current.id}
          onWorkspaceChange={id => setCurrent(workspaces.find(w => w.id === id) ?? current)}
          pendingApprovals={pending}
          aiLive={health ? health.ai.live && health.ai.configured : undefined}
          user={user}
          onSignOut={signOut}
          open={navOpen}
          onClose={() => setNavOpen(false)}
        />
        <div className="lg:pl-72">
          <TopNav
            breadcrumb={[{ label: current.name, href: '/dashboard' }, { label: TITLES[pathname] ?? 'Workspace' }]}
            ai={health?.ai}
            outboundMode={health?.outbound_mode}
            user={user}
            onMenu={() => setNavOpen(true)}
          />
          <main className="mx-auto w-full max-w-[1400px] px-4 py-space-lg sm:px-margin">{children}</main>
        </div>
      </div>
    </WorkspaceContext.Provider>
  )
}
