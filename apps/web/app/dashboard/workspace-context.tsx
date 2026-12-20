'use client'

import { createContext, useContext } from 'react'
import type { AIStatus, Me, Profile, Role, Workspace } from '@/lib/api'

export type WorkspaceCtx = {
  workspace: Workspace
  ai: AIStatus | null
  outboundMode: string | null
  me: Me | null
  profile: Profile | null
  role?: Role
  pendingApprovals: number
  /** Re-fetch profile and pending-approval count (call after mutations). */
  refresh: () => void
}

export const WorkspaceContext = createContext<WorkspaceCtx | null>(null)

export function useWorkspace(): WorkspaceCtx {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used inside the dashboard layout')
  return ctx
}
