'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, BookOpen, Check, FlaskConical, Inbox, Mail, MailCheck, MessageCircle, Network, Plug, ShieldCheck } from 'lucide-react'
import { api, type Conversation } from '@/lib/api'
import { Badge, Button, Card, CardHeader, Modal, Notice, PageHeader, PolicyRow, StatCard } from '@/components'
import { useWorkspace } from '../workspace-context'

type Provider = {
  key: string
  name: string
  api: string
  icon: React.ReactNode
  tint: string
  description: string
  scopes: string[]
  requirements: string[]
  env: string[]
}

const PROVIDERS: Provider[] = [
  {
    key: 'whatsapp', name: 'WhatsApp Business Platform', api: 'Cloud API (Meta for Developers)', icon: <MessageCircle className="h-5 w-5" />, tint: 'bg-emerald-50 text-emerald-700',
    description: 'Connect a verified WhatsApp Business account through Meta’s official Cloud API to receive customer chats and send approved replies.',
    scopes: ['Official Cloud API', 'Webhook ingestion', 'Message templates'],
    requirements: ['Meta Business account with business verification', 'WhatsApp Business Account (WABA) and a dedicated phone number', 'System-user access token and app secret', 'Public HTTPS webhook URL'],
    env: ['META_APP_ID', 'META_APP_SECRET', 'META_VERIFY_TOKEN', 'META_ACCESS_TOKEN', 'META_PHONE_NUMBER_ID', 'META_WABA_ID'],
  },
  {
    key: 'gmail', name: 'Gmail (Google Workspace)', api: 'OAuth 2.0 mailbox sync', icon: <Mail className="h-5 w-5" />, tint: 'bg-red-50 text-red-600',
    description: 'Connect a business Gmail mailbox through Google OAuth so customer emails arrive in the unified inbox.',
    scopes: ['gmail.readonly', 'gmail.compose', 'Push notifications'],
    requirements: ['Google Cloud project with the Gmail API enabled', 'OAuth client and consent screen', 'Google verification for restricted Gmail scopes'],
    env: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  },
  {
    key: 'm365', name: 'Microsoft 365 mailbox', api: 'Microsoft Graph API', icon: <MailCheck className="h-5 w-5" />, tint: 'bg-blue-50 text-blue-700',
    description: 'Connect an Outlook / Microsoft 365 mailbox through Microsoft identity OAuth.',
    scopes: ['Mail.ReadWrite', 'Tenant isolated', 'Graph webhooks'],
    requirements: ['Microsoft Entra ID app registration', 'Admin consent for mail permissions', 'Client secret and tenant ID'],
    env: ['MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET', 'MICROSOFT_TENANT_ID'],
  },
]

export default function IntegrationsPage() {
  const { workspace, outboundMode } = useWorkspace()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [details, setDetails] = useState<Provider | null>(null)

  useEffect(() => { api<Conversation[]>(`/api/inbox/${workspace.id}/conversations`).then(setConvs).catch(() => setConvs(null)) }, [workspace.id])

  return (
    <div className="space-y-space-lg">
      <PageHeader
        breadcrumb={[{ label: 'Workspace', href: '/dashboard' }, { label: 'Settings & channels', href: '/dashboard/settings' }, { label: 'Channel connections' }]}
        title="Connect your channels"
        subtitle="Bring customer conversations into one secure, governed workspace."
        actions={<>
          <Button variant="secondary" icon={<BookOpen className="h-4 w-4" />} onClick={() => setDetails(PROVIDERS[0])}>Connection guide</Button>
          <Button disabled icon={<Plug className="h-4 w-4" />} title="Channel connections are not available yet">Connect new service</Button>
        </>}
      />

      <Card variant="tonal" className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-lowest text-primary shadow-card"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <p className="flex flex-wrap items-center gap-2 font-label-lg text-label-lg font-semibold">Safety enforcement protocol <Badge variant="primary" size="sm">Draft mode default</Badge></p>
            <p className="mt-0.5 text-body-sm text-on-surface-variant">External messaging is disabled. No channel can be connected yet, and approved replies are recorded but never delivered.</p>
          </div>
        </div>
        <Badge variant="warning" dot size="lg">Outbound quarantine: {outboundMode === 'mock' ? 'mock log only' : 'enforced'}</Badge>
      </Card>

      <div className="grid gap-gutter md:grid-cols-3">
        <StatCard label="Connected channels" value={0} icon={<Network />} unit={<Badge variant="outline">None</Badge>} footer="WhatsApp 0/1 · Email 0/2" />
        <StatCard label="Channels requiring setup" value={PROVIDERS.length} icon={<AlertTriangle />} tone="error" unit={<Badge variant="error">Not available</Badge>} footer="Integration code not built yet" />
        <StatCard label="Messages ingested" value={convs ? convs.length : '—'} icon={<Inbox />} tone="secondary" unit={<span className="text-body-sm text-on-surface-variant">conversations</span>} footer="All from the inbox simulator" />
      </div>

      <div>
        <div className="mb-space-md flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline-md text-headline-md">Available integrations</h2>
          <p className="text-body-sm text-on-surface-variant">Official provider APIs only. None are connectable in this build.</p>
        </div>
        <div className="grid gap-gutter lg:grid-cols-3">
          {PROVIDERS.map(p => (
            <Card key={p.key} className="flex flex-col">
              <div className="mb-space-md flex items-start justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${p.tint}`}>{p.icon}</span>
                <Badge variant="outline" dot>Not connected</Badge>
              </div>
              <h3 className="font-headline-sm text-headline-sm">{p.name}</h3>
              <p className="font-label-md text-label-md text-primary">{p.api}</p>
              <p className="mt-2 flex-1 text-body-sm text-on-surface-variant">{p.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.scopes.map(s => <span key={s} className="rounded-md bg-surface-container-low px-2 py-1 font-code-sm text-code-sm text-on-surface-variant">{s}</span>)}
              </div>
              <Button className="mt-space-md w-full" variant="secondary" disabled title="Not available yet">Connect — not available yet</Button>
              <button type="button" className="mt-2 text-center font-label-md text-label-md text-primary hover:underline" onClick={() => setDetails(p)}>Setup requirements</button>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader icon={<FlaskConical />} title="Inbox simulator" subtitle="The only message source available today."
          actions={<Badge variant="mock" dot>Sandbox</Badge>} />
        <p className="text-body-sm text-on-surface-variant">
          Create inbound WhatsApp or email messages by hand to exercise classification, drafting and approvals end to end. Simulated messages are labelled as such everywhere.
        </p>
        <Button className="mt-space-md" size="sm" href="/dashboard/inbox" icon={<Inbox className="h-4 w-4" />}>Open inbox simulator</Button>
      </Card>

      <Card>
        <CardHeader icon={<ShieldCheck />} title="Channel governance & safeguards" subtitle="How RayneOps treats inbound streams once channels exist."
          actions={<Badge variant="primary">Workspace policy active</Badge>} />
        <div className="grid gap-3 md:grid-cols-2">
          <PolicyRow title="AI draft generation" description="The AI employee prepares suggested replies for every inbound message." checked locked />
          <PolicyRow title="Mandatory human review" description="Sensitive drafts always need a human signature; nothing leaves the platform unapproved." checked locked />
          <PolicyRow title="Outbound delivery" description="Approved replies are recorded but not sent. Live delivery is not implemented." checked={false} locked />
          <PolicyRow title="Real-time webhook ingestion" description="Stream new customer messages into the inbox as they arrive." checked={false} unavailable />
        </div>
      </Card>

      <Modal open={!!details} onClose={() => setDetails(null)} placement="right" title={details ? `Connect ${details.name}` : ''}
        description="What is needed before this connection can be built and enabled.">
        {details && (
          <div className="space-y-space-md">
            <Notice tone="unavailable" title="Connection flow not available yet">
              RayneOps does not have a {details.name} integration in this build. The list below is what you will need to obtain when it is built.
            </Notice>
            <div className="rounded-xl bg-surface-container-low p-space-md">
              <p className="kicker mb-2">Requirements</p>
              <ul className="space-y-2">
                {details.requirements.map(r => <li key={r} className="flex items-start gap-2 text-body-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {r}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-surface-container-low p-space-md">
              <p className="kicker mb-2">Server configuration (set in the API environment, never in the browser)</p>
              <div className="flex flex-wrap gap-1.5">{details.env.map(e => <code key={e} className="rounded bg-surface-container-lowest px-2 py-1 font-code-sm text-code-sm">{e}</code>)}</div>
            </div>
            {details.key === 'whatsapp' && (
              <Notice tone="warning" title="Meta policy">
                WhatsApp business messaging is subject to Meta’s 24-hour customer service window, pre-approved templates and opt-in rules. Cold or bulk marketing is not supported.
              </Notice>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
