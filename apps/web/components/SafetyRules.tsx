'use client'

import { PolicyRow } from './Status'

/**
 * The guardrails the RayneOps API actually enforces (services/approval_policy.py, ai_provider.py).
 * Locked rows reflect server behaviour; "unavailable" rows are planned controls with no backend yet.
 */
export function SafetyRules({ columns = 2, includeUnavailable = true }: { columns?: 1 | 2 | 3; includeUnavailable?: boolean }) {
  const grid = columns === 3 ? 'md:grid-cols-2 xl:grid-cols-3' : columns === 2 ? 'md:grid-cols-2' : ''
  return (
    <div className={`grid gap-3 ${grid}`}>
      <PolicyRow title="Always escalate complaints" description="Messages classified as complaints always wait for human approval." checked locked />
      <PolicyRow title="Require approval for quotes" description="Pricing and quotation questions always wait for approval, whatever the autonomy mode." checked locked />
      <PolicyRow title="Escalate unclear messages" description="If the model's classification is unrecognised, the draft is held for review." checked locked />
      <PolicyRow title="Escalate human requests" description="“I want to speak to a person” always routes to your team." checked locked />
      <PolicyRow title="Never invent prices or policies" description="The model is instructed to answer only from your knowledge and to say it will check with the team otherwise." checked locked
        note="An instruction to the model, not a guarantee — review drafts before approving." />
      <PolicyRow title="No silent fallback" description="If the live model fails, the request fails visibly and no mock text is stored." checked locked />
      <PolicyRow title="Stop drafting at the plan limit" description="When the monthly AI reply allowance is used up, new messages get no AI draft." checked locked />
      {includeUnavailable && <>
        <PolicyRow title="Pause AI on human takeover" description="Stop drafting once a person takes over a thread." checked={false} unavailable />
        <PolicyRow title="Respect customer opt-outs" description="Suppress follow-ups after STOP/UNSUBSCRIBE keywords." checked={false} unavailable />
      </>}
    </div>
  )
}
