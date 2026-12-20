export const API_URL = ''
export class ApiError extends Error {
  status: number
  provider?: string
  constructor(status: number, message: string, provider?: string) {
    super(message)
    this.status = status
    this.provider = provider
  }
}

export async function api<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) }
  headers['X-CharAgent'] = '1'
  let body = init.body
  if (init.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(init.json)
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers, body })
  const text = await res.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const detail = data?.detail
    const message = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((d: any) => d.msg).join('; ') : `Request failed (${res.status})`
    if (res.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
    throw new ApiError(res.status, message, data?.provider)
  }
  return data as T
}

/** Error text for AI calls: names the provider so a failure is never mistaken for a mock reply. */
export function describeError(err: any): string {
  return err?.provider ? `AI provider "${err.provider}" failed: ${err.message}` : err?.message || 'Something went wrong'
}

export type Workspace = { id: string; name: string; slug: string; created_at: string }

export type Me = { id: string; email: string; full_name: string | null }

export type AIStatus = {
  provider: string
  live: boolean
  model: string | null
  configured: boolean
  problems: string[]
}

export type Health = { status: string; env: string; ai: AIStatus; outbound_mode: string }

export type Role = 'OWNER' | 'ADMIN' | 'AGENT' | 'VIEWER'

export type Profile = {
  business_name: string
  industry: string | null
  description: string | null
  country: string | null
  timezone: string | null
  operating_hours: string | null
  ai_tone: string
  autonomy_level: 'approval_required' | 'auto'
  role: Role
}

export type Conversation = {
  version:number
  live:boolean
  details:{paused?:boolean,unread?:boolean,tags?:string[],notes?:string[],assignee?:string}
  id: string
  customer_identifier: string
  customer_name: string | null
  channel: 'WHATSAPP' | 'EMAIL'
  status: 'OPEN' | 'AI_HANDLING' | 'AWAITING_APPROVAL' | 'HUMAN_HANDLING' | 'RESOLVED'
  last_message: string
  updated_at: string
}

export type Message = {
  proposal?:{evidence:Record<string,string>,missing:string[],risks:string[],escalation:string|null}
  sources?: {id:string,version:number,title:string}[]
  id: string
  conversation_id: string
  sender_type: 'customer' | 'ai' | 'human'
  content: string
  ai_classification: string | null
  requires_approval: boolean
  is_approved: boolean
  ai_provider: string | null
  ai_model: string | null
  delivery_status: string
  decided_at?: string | null
  created_at: string
  customer_identifier?: string
  channel?: string
}

export type KnowledgeDoc = { published:boolean; version:number; id: string; title: string; content: string; file_type: string; created_at: string }

export type FollowUp = { id: string; customer: string; channel: string; purpose: string; scheduled_for: string; status: string }

export type Billing = { access?:string; paid_through?:string; plan_name: string; status: string; monthly_reply_limit: number; replies_used: number; payments?: string }

export type AIPreview = {
  reply: string
  classification: string
  requires_approval: boolean
  confidence: number | null
  provider: string
  model: string
}

/** What actually happened to a reply. "Sent" is never shown: there is no live sender. */
export const DELIVERY_LABEL: Record<string, string> = {
  pending_approval: 'Awaiting approval',
  blocked_outbound_disabled: 'Approved — NOT sent (outbound disabled)',
  mock_sent: 'Approved — mock send only',
  rejected: 'Rejected',
  not_applicable: '',
}

export const CLASSIFICATION_LABEL: Record<string, string> = {
  PRICING_INQUIRY: 'Pricing inquiry',
  SUPPORT_REQUEST: 'Support request',
  COMPLAINT: 'Complaint',
  HUMAN_ASSISTANCE_REQUEST: 'Human requested',
  PRODUCT_INQUIRY: 'Product inquiry',
  UNCLASSIFIED: 'Unclassified',
}

export const CHANNEL_LABEL: Record<string, string> = { WHATSAPP: 'WhatsApp', EMAIL: 'Email' }

export const STATUS_LABEL: Record<string, string> = {
  OPEN: 'Open',
  AI_HANDLING: 'AI drafting',
  AWAITING_APPROVAL: 'Awaiting approval',
  HUMAN_HANDLING: 'Human review',
  RESOLVED: 'Resolved',
}

// Mirrors deps.py role gates on the API (the API is the enforcement point; this only hides controls).
export const canWrite = (r?: Role) => r === 'OWNER' || r === 'ADMIN' || r === 'AGENT'
export const canAdmin = (r?: Role) => r === 'OWNER' || r === 'ADMIN'
export const isOwner = (r?: Role) => r === 'OWNER'
