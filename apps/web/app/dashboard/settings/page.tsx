'use client'

import { useEffect, useState } from 'react'
import { Bot, Building2, Check, Lock, Minus, Save, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react'
import { api, canAdmin, type Profile } from '@/lib/api'
import { initials } from '@/lib/format'
import {
  Avatar, Badge, Button, Card, CardHeader, Input, KeyValue, Notice, OutboundBadge, PageHeader, ProviderBadge, Select, Tabs, Textarea,
} from '@/components'
import { useWorkspace } from '../workspace-context'

const ROLES = ['OWNER', 'ADMIN', 'AGENT', 'VIEWER'] as const

// Generated from the role gates in apps/api/deps.py (require_reader / require_agent / require_admin / require_owner).
const MATRIX: Array<{ capability: string; detail: string; roles: Record<(typeof ROLES)[number], boolean> }> = [
  { capability: 'View conversations, knowledge, follow-ups & usage', detail: 'Read access to all workspace data', roles: { OWNER: true, ADMIN: true, AGENT: true, VIEWER: true } },
  { capability: 'Approve, edit or reject AI drafts', detail: 'Human review of suggested replies', roles: { OWNER: true, ADMIN: true, AGENT: true, VIEWER: false } },
  { capability: 'Simulate inbound messages & schedule follow-ups', detail: 'Create conversations and follow-up records', roles: { OWNER: true, ADMIN: true, AGENT: true, VIEWER: false } },
  { capability: 'Manage knowledge & business profile', detail: 'Grounding documents, tone, autonomy', roles: { OWNER: true, ADMIN: true, AGENT: false, VIEWER: false } },
  { capability: 'Test & train the AI employee', detail: 'Preview responses and training chat', roles: { OWNER: true, ADMIN: true, AGENT: false, VIEWER: false } },
  { capability: 'Change subscription plan', detail: 'Billing changes', roles: { OWNER: true, ADMIN: false, AGENT: false, VIEWER: false } },
]

const ROLE_LABEL: Record<string, string> = { OWNER: 'Owner', ADMIN: 'Admin', AGENT: 'Support agent', VIEWER: 'Viewer' }

export default function SettingsPage() {
  const { workspace, profile, role, me, ai, outboundMode, refresh } = useWorkspace()
  const admin = canAdmin(role)
  const [tab, setTab] = useState('general')
  const [p, setP] = useState<Profile | null>(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (profile) setP(profile) }, [profile])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!p) return
    setError('')
    setMsg('')
    setBusy(true)
    try {
      const { role: _role, ...body } = p
      await api(`/api/workspaces/${workspace.id}/profile`, { method: 'PUT', json: body })
      setMsg('Business profile saved')
      refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const field = (key: keyof Profile, label: string, placeholder = '') => (
    <Input id={key} label={label} placeholder={placeholder} disabled={!admin} value={(p?.[key] as string) ?? ''} onChange={e => p && setP({ ...p, [key]: e.target.value })} />
  )

  return (
    <div className="space-y-space-lg">
      <PageHeader
        breadcrumb={[{ label: 'Workspace', href: '/dashboard' }, { label: 'Settings & team management' }]}
        title="Workspace Settings"
        subtitle="Manage your business profile, team access, role permissions and AI configuration."
        actions={<Button disabled icon={<UserPlus className="h-4 w-4" />} title="Team invitations are not available yet">Invite team member</Button>}
      />

      <Tabs activeTab={tab} onChange={setTab} tabs={[
        { key: 'general', label: 'General', icon: <Building2 /> },
        { key: 'team', label: 'Team members', icon: <Users />, badge: 1 },
        { key: 'roles', label: 'Roles & permissions', icon: <ShieldCheck /> },
        { key: 'ai', label: 'AI config', icon: <Bot /> },
      ]} />

      <Card>
        <div className="flex flex-col gap-space-md md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary-container to-primary font-headline-md text-headline-md text-white">{initials(profile?.business_name ?? workspace.name)}</span>
            <div>
              <p className="flex flex-wrap items-center gap-2 font-headline-sm text-headline-sm">{profile?.business_name ?? workspace.name} <Badge variant="ready" icon={<ShieldCheck />}>Isolated tenant</Badge></p>
              <p className="text-body-sm text-on-surface-variant">{[profile?.industry, profile?.country, profile?.timezone].filter(Boolean).join(' · ') || 'Complete your profile in General'}</p>
              <p className="font-code-sm text-code-sm text-on-surface-variant">Workspace: {workspace.slug}</p>
            </div>
          </div>
          <Button variant="secondary" href="/dashboard/onboarding">Edit in setup guide</Button>
        </div>
      </Card>

      {tab === 'general' && (
        <Card>
          <CardHeader icon={<Building2 />} title="Business profile" subtitle="Used by the AI to introduce your business and answer within your hours." />
          {!admin && <Notice tone="warning" className="mb-space-md">Only owners and admins can edit the business profile.</Notice>}
          {error && <Notice tone="error" className="mb-space-md">{error}</Notice>}
          {msg && <Notice tone="success" className="mb-space-md">{msg}</Notice>}
          {p && (
            <form onSubmit={save} className="space-y-space-md">
              <div className="grid gap-space-md md:grid-cols-2">
                {field('business_name', 'Business name')}
                {field('industry', 'Industry', 'Energy & Renewables')}
                {field('country', 'Country & territory', 'Nigeria (Lagos)')}
                {field('timezone', 'Timezone', 'Africa/Lagos')}
              </div>
              {field('operating_hours', 'Operating hours', 'Mon–Fri: 08:00 – 18:00; Sat: 09:00 – 14:00; Sun: Closed')}
              <Textarea id="description" label="Business description" rows={3} charLimit={500} disabled={!admin} value={p.description ?? ''} onChange={e => setP({ ...p, description: e.target.value })} />
              <div className="grid gap-space-md md:grid-cols-2">
                {field('ai_tone', 'AI tone', 'professional')}
                <Select id="autonomy" label="Autonomy" disabled={!admin} value={p.autonomy_level} onChange={e => setP({ ...p, autonomy_level: e.target.value as Profile['autonomy_level'] })}>
                  <option value="approval_required">Draft only — every reply needs approval</option>
                  <option value="auto">Supervised — routine replies auto-approved</option>
                </Select>
              </div>
              <Button type="submit" loading={busy} disabled={!admin || !p.business_name?.trim()} icon={<Save className="h-4 w-4" />}>Save changes</Button>
            </form>
          )}
        </Card>
      )}

      {tab === 'team' && (
        <Card>
          <CardHeader icon={<Users />} title="Workspace operators" subtitle="People who can review conversations and drafts in this workspace." />
          <div className="overflow-x-auto rounded-lg ring-1 ring-outline-variant/40">
            <table className="table min-w-[560px]">
              <thead><tr><th>Operator</th><th>Workspace role</th><th>Access</th><th>Status</th></tr></thead>
              <tbody>
                <tr>
                  <td>
                    <span className="flex items-center gap-3">
                      <Avatar name={me?.full_name || me?.email} size="sm" />
                      <span><span className="block font-semibold">{me?.full_name || me?.email} <Badge variant="primary" size="sm">You</Badge></span><span className="text-on-surface-variant">{me?.email}</span></span>
                    </span>
                  </td>
                  <td><Badge variant="secondary" size="sm">{ROLE_LABEL[role ?? ''] ?? role}</Badge></td>
                  <td className="text-on-surface-variant">All channels (simulated)</td>
                  <td><Badge variant="ready" size="sm" dot>Active</Badge></td>
                </tr>
              </tbody>
            </table>
          </div>
          <Notice tone="unavailable" className="mt-space-md" title="Inviting and listing teammates is not available yet">
            The API supports owner, admin, agent and viewer roles, but has no endpoints to invite members or list the team. Two-factor authentication is not implemented.
          </Notice>
        </Card>
      )}

      {tab === 'roles' && (
        <Card>
          <CardHeader icon={<ShieldCheck />} title="Role permissions & governance matrix" subtitle="Enforced by the API on every request; hiding a button here is never the only protection."
            actions={<Badge variant="primary">RBAC</Badge>} />
          <div className="overflow-x-auto rounded-lg ring-1 ring-outline-variant/40">
            <table className="table min-w-[640px]">
              <thead>
                <tr><th>Capability</th>{ROLES.map(r => <th key={r} className="text-center">{ROLE_LABEL[r]}</th>)}</tr>
              </thead>
              <tbody>
                {MATRIX.map(row => (
                  <tr key={row.capability}>
                    <td><span className="block font-semibold text-on-surface">{row.capability}</span><span className="text-on-surface-variant">{row.detail}</span></td>
                    {ROLES.map(r => (
                      <td key={r} className="text-center">
                        {row.roles[r] ? <Check className="mx-auto h-4 w-4 text-primary" aria-label="Allowed" /> : <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="Not allowed" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-body-sm text-on-surface-variant">Users who are not members of a workspace get “not found” for every one of its resources.</p>
        </Card>
      )}

      {tab === 'ai' && (
        <div className="grid gap-gutter lg:grid-cols-2">
          <Card>
            <CardHeader icon={<Bot />} title="AI inference & guardrails" actions={<ProviderBadge ai={ai} showModel={false} />} />
            <KeyValue label="Primary inference model" value={<span className="font-code-sm text-code-sm">{ai?.model ?? '—'}</span>} />
            <KeyValue label="Provider" value={ai?.provider ?? '—'} />
            <KeyValue label="Configuration" value={ai ? (ai.configured ? 'Complete' : `Problems: ${ai.problems.join('; ')}`) : '—'} />
            <KeyValue label="Dispatch mode" value={profile?.autonomy_level === 'auto' ? 'Supervised' : 'Draft only'} />
            <KeyValue label="Disabled providers" value="Grok, OpenRouter" />
            <p className="mt-3 text-body-sm text-on-surface-variant">The provider, model and API key are set on the server (environment), never in the browser.</p>
          </Card>
          <Card>
            <CardHeader icon={<Lock />} title="Channel compliance" actions={<OutboundBadge mode={outboundMode} />} />
            <KeyValue label="Outbound delivery" value={outboundMode === 'mock' ? 'Mock log only' : 'Disabled'} />
            <KeyValue label="Connected channels" value="None" />
            <KeyValue label="Tenant isolation" value="Enforced per request" />
            <KeyValue label="PII redaction" value="Not implemented" />
            <KeyValue label="Audit trail" value="Approval decisions recorded on each message" />
          </Card>
        </div>
      )}

      <Card className="ring-red-200">
        <CardHeader icon={<Trash2 />} title="Destructive workspace actions" subtitle="Irreversible operations on tenant data." />
        <div className="space-y-2">
          {['Transfer workspace ownership', 'Leave this workspace', 'Delete workspace & purge records'].map(a => (
            <div key={a} className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-space-md sm:flex-row sm:items-center sm:justify-between">
              <p className="font-label-lg text-label-lg font-semibold">{a}</p>
              <Button size="sm" variant="danger" disabled title="Not available yet">Not available yet</Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
