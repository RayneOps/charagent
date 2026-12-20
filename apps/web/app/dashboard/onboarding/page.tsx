'use client'

import { useWorkspace } from '../workspace-context'
import { OnboardingView } from './onboarding-view'

export default function OnboardingPage() {
  const { workspace, profile, ai, refresh } = useWorkspace()
  return <OnboardingView mode="edit" workspace={workspace} profile={profile} ai={ai} onSaved={refresh} />
}
