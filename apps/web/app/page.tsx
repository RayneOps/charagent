import Link from 'next/link'
import {
  ArrowRight, BookOpen, CalendarClock, Check, CheckCircle2, ChevronDown, Database, FileCheck2, Hand, Hourglass, Inbox, KeyRound,
  ListChecks, Lock, Mail, MessageCircle, PenLine, Rocket, ScanSearch, ShieldCheck, SlidersHorizontal, Sparkles, Terminal, Upload,
} from 'lucide-react'
import { Badge, Logo } from '@/components'

const NAV = [['Features', '#features'], ['How it works', '#how-it-works'], ['Channels', '#channels'], ['Pricing', '#pricing'], ['FAQ', '#faq']]

const PILLARS = [
  { n: '01', icon: <Database />, title: 'Your business knowledge', body: 'Replies are grounded in the products, prices and policies you write down. When something is not in your knowledge, the assistant says it will check with your team.' },
  { n: '02', icon: <ShieldCheck />, title: 'Your approval rules', body: 'RayneOps works in “Draft only” by default. Pricing questions, complaints and requests for a person always wait for a human decision.' },
  { n: '03', icon: <Hand />, title: 'Your customer relationships', body: 'Keep your own tone of voice. Edit any draft before approving it, or reject it and handle the conversation yourself.' },
]

const STEPS = [
  { n: '01', title: 'Create your workspace', body: 'Enter your business details, territory, operating hours and preferred tone. Each workspace is isolated from every other.', tag: 'Hours · Tone · Roles', icon: <SlidersHorizontal /> },
  { n: '02', title: 'Train your AI safely', body: 'Describe FAQs, product sheets, prices and policies in plain English, then test replies in a sandbox before anything goes near a customer.', tag: 'Plain-text knowledge', icon: <Upload /> },
  { n: '03', title: 'Connect your channels', body: 'Official WhatsApp Business Platform and Gmail / Microsoft 365 connections are in development, built on the providers’ own APIs and OAuth.', tag: 'In development', icon: <KeyRound /> },
  { n: '04', title: 'Review and respond', body: 'Approve a draft in one click, tweak the wording, or reject it. Supervised mode can auto-approve routine questions when you are ready.', tag: 'Human-in-the-loop', icon: <ListChecks /> },
]

const CAPABILITIES = [
  { icon: <ScanSearch />, title: 'Message understanding', body: 'Classifies each message — pricing, support, complaint, product question or a request for a person — so sensitive ones are held for review.' },
  { icon: <PenLine />, title: 'Customer response', body: 'Drafts a reply from your knowledge in your chosen tone, and avoids inventing prices or commitments you have not written down.' },
  { icon: <CalendarClock />, title: 'Follow-up tracking', body: 'Record consent-based follow-ups for customers with open enquiries. Automated follow-up drafting is on the roadmap.' },
  { icon: <FileCheck2 />, title: 'Quality review', body: 'Every draft shows how it was classified and which model wrote it, so reviewers can check it quickly before approving.' },
]

const PLANS = [
  { name: 'Starter', who: 'Single operator', blurb: 'For solo founders and specialised service firms trying AI drafting.', features: ['500 grounded AI replies / month', 'Draft-only safeguard mode', 'Business knowledge grounding', 'Unified review inbox'] },
  { name: 'Growth', who: 'Growing team', blurb: 'For customer-facing teams handling continuous enquiries.', popular: true, features: ['2,500 grounded AI replies / month', 'Supervised mode for routine replies', 'Follow-up scheduling', 'Team roles & permissions'] },
  { name: 'Scale', who: 'Multi-branch operations', blurb: 'Higher volume, custom onboarding and support.', features: ['10,000 grounded AI replies / month', 'Everything in Growth', 'Custom volume contracts', 'Dedicated onboarding'] },
]

const TRUST = [
  { icon: <KeyRound />, title: 'Secure connections', body: 'Channel connections are being built on official provider APIs and OAuth, so you never share mailbox passwords with RayneOps.' },
  { icon: <CheckCircle2 />, title: 'Human approval controls', body: 'Sensitive enquiries always stay under explicit human approval, whatever autonomy level you choose.' },
  { icon: <BookOpen />, title: 'Strict grounding', body: 'The assistant is instructed to answer only from your knowledge and to say when it needs to check with your team.' },
  { icon: <Lock />, title: 'Decision history', body: 'Every approval and rejection is recorded on the message with the reviewer and the time it was made.' },
]

const FAQ = [
  ['Can I train the AI on my business specifically?', 'Yes. You add your products, prices, hours, policies and FAQs as knowledge documents in plain text, and every draft is grounded in them. PDF upload and website import are planned.'],
  ['Will the AI send messages without my approval?', 'No. The default posture is “Draft only”: every proposed reply waits in your inbox for an authorised team member. Even in supervised mode, pricing, complaints and requests for a person always wait for you.'],
  ['Can I connect my existing WhatsApp number?', 'WhatsApp connection is in development, using Meta’s official WhatsApp Business Platform (Cloud API). It will require a verified Meta Business account. Until then, the product can be explored with a built-in message simulator.'],
  ['Does it work with Gmail or Microsoft 365?', 'Email connections for Google Workspace / Gmail and Microsoft 365 are in development and will use each provider’s OAuth, with access limited to the mailboxes you choose.'],
  ['Can I take over a conversation?', 'Yes. You can reject any AI draft and handle the conversation yourself; messages the AI cannot handle are flagged for human review.'],
  ['How will subscription tiers be priced?', 'Plans are sized by monthly AI reply allowance and team needs. Prices will be announced before paid plans launch; there is no charge during early access.'],
]

function SectionHeading({ eyebrow, title, body, icon }: { eyebrow: string; title: string; body?: string; icon?: React.ReactNode }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="eyebrow mb-3 inline-flex items-center gap-1.5 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}{eyebrow}</p>
      <h2 className="font-headline-xl text-headline-xl text-on-surface">{title}</h2>
      {body && <p className="mt-3 text-body-lg text-on-surface-variant">{body}</p>}
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/[0.82] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-margin">
          <Logo />
          <nav className="hidden items-center gap-7 font-label-lg text-label-lg text-on-surface-variant md:flex">
            {NAV.map(([label, href]) => <a key={href} href={href} className="transition-colors hover:text-on-surface">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost">Log in</Link>
            <Link href="/signup" className="btn">Get started <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-margin md:pt-24">
        <div className="pointer-events-none absolute -top-32 right-0 h-[600px] w-[600px] rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute left-0 top-1/2 h-[450px] w-[450px] rounded-full bg-secondary/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-4 py-1.5 font-label-md text-label-md uppercase text-secondary">
              <ShieldCheck className="h-4 w-4" /> Your AI business communications assistant
            </span>
            <h1 className="mt-6 font-headline-xl text-[40px] font-bold leading-[48px] tracking-[-0.03em] text-on-surface sm:text-[48px] sm:leading-[56px]">
              Your business has conversations. <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Give them the attention they deserve.</span>
            </h1>
            <p className="mt-6 max-w-xl text-body-lg text-on-surface-variant">
              Train an AI assistant on your business, prepare accurate customer replies, and manage WhatsApp and email conversations from one governed workspace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn !px-6 !py-3">Create your AI employee <ArrowRight className="h-4 w-4" /></Link>
              <a href="#how-it-works" className="btn-secondary !px-6 !py-3"><Terminal className="h-4 w-4" /> Explore the workspace</a>
            </div>
            <p className="mt-4 flex items-center gap-2 text-body-sm text-on-surface-variant">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> In active development · sandbox testing with a built-in message simulator
            </p>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-outline-variant/50 pt-6">
              {[['Draft only', 'Default posture'], ['Grounded', 'In your knowledge'], ['Human', 'Approves sensitive replies']].map(([v, l]) => (
                <div key={l}><dt className="font-headline-sm text-headline-sm text-on-surface">{v}</dt><dd className="text-body-sm text-on-surface-variant">{l}</dd></div>
              ))}
            </dl>
          </div>

          {/* Illustrative product preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-drawer ring-1 ring-outline-variant/40">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-outline-variant/40 pb-3">
                <span className="flex items-center gap-2 font-label-lg text-label-lg font-semibold"><Inbox className="h-4 w-4 text-primary" /> Unified desk</span>
                <Badge variant="warning" dot>Awaiting approval (2)</Badge>
              </div>
              <div className="rounded-xl bg-surface-container-low p-space-md">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed font-label-md text-label-md text-on-primary-fixed-variant">DM</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-label-lg text-label-lg font-semibold">David M. <span className="font-normal text-on-surface-variant">· Solar prospect</span></p>
                    <p className="text-body-sm text-on-surface-variant">via WhatsApp · 4 mins ago</p>
                  </div>
                  <Badge variant="warning" size="sm" icon={<Hourglass />}>Needs approval</Badge>
                </div>
                <div className="bubble-customer mt-3 text-body-sm">“Can you send the pricing for the 5kVA inverter system with backup battery? We have frequent outages.”</div>
                <div className="bubble-ai ml-auto mt-3 max-w-[92%] text-body-sm">
                  <p className="mb-1 flex items-center gap-1.5 font-label-md text-label-md text-secondary"><Sparkles className="h-3.5 w-3.5" /> RayneOps draft · pricing inquiry</p>
                  “Hello David, our 5kVA hybrid systems are sized to your power needs and backup hours. Could you share your location and essential appliances so we can prepare an accurate quote?”
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-body-sm text-on-surface-variant"><BookOpen className="h-3.5 w-3.5" /> Grounded in: Products & Services · Pricing rules</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="btn !px-3 !py-1.5 !text-label-md"><Check className="h-3.5 w-3.5" /> Approve draft</span>
                  <span className="btn-secondary !px-3 !py-1.5 !text-label-md"><PenLine className="h-3.5 w-3.5" /> Edit reply</span>
                  <span className="btn-secondary !px-3 !py-1.5 !text-label-md"><Hand className="h-3.5 w-3.5" /> Handle myself</span>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-3 rounded-xl bg-surface-container-low p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary-fixed font-label-md text-label-md text-secondary">SJ</span>
                <div className="min-w-0 flex-1"><p className="truncate font-label-lg text-label-lg font-semibold">Sarah J. · warranty question</p><p className="truncate text-body-sm text-on-surface-variant">Email draft ready for review</p></div>
                <Badge variant="draft" size="sm">Supervised</Badge>
              </div>
              <p className="mt-3 text-center text-body-sm italic text-on-surface-variant">Illustrative preview with example data. Channel integrations are in development.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="bg-surface-container-low/60 px-4 py-16 sm:px-margin">
        <div className="mx-auto grid max-w-7xl gap-gutter md:grid-cols-3">
          {PILLARS.map(p => (
            <div key={p.n} className="card">
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed/70 text-primary [&>svg]:h-5 [&>svg]:w-5">{p.icon}</span>
                <span className="font-headline-md text-headline-md text-outline-variant">{p.n}</span>
              </div>
              <h3 className="font-headline-sm text-headline-sm">{p.title}</h3>
              <p className="mt-2 text-body-md text-on-surface-variant">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Deterministic workflow" title="Teach it once. Guide every conversation." body="A structured four-step setup designed for business owners and support leads — not machine-learning engineers." icon={<ListChecks />} />
        <div className="mx-auto grid max-w-7xl gap-gutter md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(s => (
            <div key={s.n} className="card flex flex-col">
              <span className="font-headline-lg text-headline-lg text-primary/30">{s.n}</span>
              <h3 className="mt-2 font-headline-sm text-headline-sm">{s.title}</h3>
              <p className="mt-2 flex-1 text-body-sm text-on-surface-variant">{s.body}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 self-start rounded-md bg-surface-container-low px-2.5 py-1 font-label-md text-label-md text-on-surface-variant [&>svg]:h-3.5 [&>svg]:w-3.5">{s.icon}{s.tag}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-surface-container-low/60 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Engineered for governance" title="Enterprise power. Small business clarity." body="Built to prevent unapproved discounts, invented answers and embarrassing replies." icon={<ShieldCheck />} />
        <div className="mx-auto grid max-w-7xl gap-gutter lg:grid-cols-2">
          <div className="card">
            <p className="eyebrow">Feature A · Grounding</p>
            <h3 className="mt-2 font-headline-md text-headline-md">An AI that learns your business</h3>
            <p className="mt-2 text-body-md text-on-surface-variant">Write down your pricing rules, warranty terms and service tiers, then choose a professional, friendly or casual tone.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[['Knowledge', 'Plain-text documents'], ['Tone', 'Professional · Friendly · Casual'], ['Classification', '5 message types'], ['Safety', 'Locked approval rules']].map(([k, v]) => (
                <div key={k} className="tile"><p className="kicker">{k}</p><p className="font-label-lg text-label-lg font-semibold">{v}</p></div>
              ))}
            </div>
          </div>
          <div className="card">
            <p className="eyebrow">Feature B · One inbox</p>
            <h3 className="mt-2 font-headline-md text-headline-md">WhatsApp and email, one organised inbox</h3>
            <p className="mt-2 text-body-md text-on-surface-variant">Review every conversation and draft in one place instead of switching between WhatsApp Web and your mail client. <span className="text-primary">Channel connections in development.</span></p>
            <div className="mt-5 space-y-2">
              {[['WA', 'Apex Distribution', 'Draft ready', 'primary'], ['Mail', 'GreenTech Partners', 'Needs attention', 'warning'], ['WA', 'Dr. R. Vance', 'Approved', 'ready']].map(([c, n, s, v]) => (
                <div key={n} className="flex items-center justify-between rounded-lg bg-surface-container-low p-3 text-body-sm">
                  <span className="flex items-center gap-2"><span className="rounded bg-surface-container-lowest px-1.5 py-0.5 font-code-sm text-code-sm">{c}</span>{n}</span>
                  <Badge variant={v as 'primary'} size="sm">{s}</Badge>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <p className="eyebrow">Feature C · Human control</p>
            <h3 className="mt-2 font-headline-md text-headline-md">Human control whenever it matters</h3>
            <p className="mt-2 text-body-md text-on-surface-variant">High-stakes conversations stay with your team. Every approval or rejection is recorded with who made it and when.</p>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-surface-container-low p-space-md">
              <span className="flex items-center gap-2 font-label-lg text-label-lg"><span className="relative inline-flex h-5 w-9 items-center rounded-full bg-primary-container"><span className="inline-block h-4 w-4 translate-x-[18px] rounded-full bg-white shadow" /></span> Mandatory human review</span>
              <Badge variant="success" icon={<Lock />}>Enforced</Badge>
            </div>
          </div>
          <div className="card">
            <p className="eyebrow">Feature D · Follow-ups</p>
            <h3 className="mt-2 font-headline-md text-headline-md">Follow-ups without losing context</h3>
            <p className="mt-2 text-body-md text-on-surface-variant">Keep track of open quotes and promised check-ins, scheduled with consent and never sent without approval.</p>
            <div className="mt-5 rounded-xl bg-surface-container-low p-space-md">
              <div className="flex items-center justify-between"><p className="font-label-lg text-label-lg font-semibold">Commercial quote #409</p><Badge variant="primary" size="sm">Check-in scheduled</Badge></div>
              <p className="mt-1 text-body-sm text-on-surface-variant">Quote sent 4 days ago · no reply yet</p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Engine architecture" title="What your RayneOps employee actually does" body="Engineered for operational rigour: accurate, reviewable, and always under your control." icon={<Sparkles />} />
        <div className="mx-auto grid max-w-7xl gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(c => (
            <div key={c.title} className="card">
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-fixed/70 text-secondary [&>svg]:h-5 [&>svg]:w-5">{c.icon}</span>
              <h3 className="font-headline-sm text-headline-sm">{c.title}</h3>
              <p className="mt-2 text-body-sm text-on-surface-variant">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Channels */}
      <section id="channels" className="scroll-mt-20 bg-surface-container-low/60 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Integrations" title="Connected to where your customers reach you" body="Built on official platform APIs. Both connections are in development." icon={<MessageCircle />} />
        <div className="mx-auto grid max-w-5xl gap-gutter md:grid-cols-2">
          {[
            { icon: <MessageCircle className="h-5 w-5" />, tint: 'bg-emerald-50 text-emerald-700', name: 'WhatsApp Business Platform', tag: 'Cloud API', body: 'Communicate through your verified business identity with inbound message intake and reviewed response drafting.',
              points: ['Official Meta Cloud API', 'Pre-approved message templates', '24-hour customer service window respected'], note: 'Requires WhatsApp Business account verification through Meta Business Manager.' },
            { icon: <Mail className="h-5 w-5" />, tint: 'bg-blue-50 text-blue-700', name: 'Corporate email', tag: 'OAuth 2.0', body: 'Bring Google Workspace (Gmail) and Microsoft 365 Outlook conversations into the same review desk.',
              points: ['Provider OAuth — no mailbox passwords', 'Thread history preserved', 'Access limited to chosen mailboxes'], note: 'Requires administrator consent for the selected mailboxes.' },
          ].map(ch => (
            <div key={ch.name} className="card">
              <div className="mb-4 flex items-center justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${ch.tint}`}>{ch.icon}</span>
                <Badge variant="draft">In development</Badge>
              </div>
              <h3 className="font-headline-sm text-headline-sm">{ch.name} <span className="ml-1 font-label-md text-label-md text-primary">{ch.tag}</span></h3>
              <p className="mt-2 text-body-md text-on-surface-variant">{ch.body}</p>
              <ul className="mt-4 space-y-2">
                {ch.points.map(p => <li key={p} className="flex items-center gap-2 text-body-sm"><Check className="h-4 w-4 text-primary" /> {p}</li>)}
              </ul>
              <p className="mt-4 text-body-sm italic text-on-surface-variant">{ch.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Simple economics" title="Start with the support your business needs." body="Plans scale with your monthly AI reply allowance. Prices will be announced before paid plans launch." icon={<Rocket />} />
        <div className="mx-auto grid max-w-6xl gap-gutter lg:grid-cols-3">
          {PLANS.map(p => (
            <div key={p.name} className={`relative flex flex-col rounded-xl bg-surface-container-lowest p-space-lg shadow-card ${p.popular ? 'ring-2 ring-primary/50' : 'ring-1 ring-outline-variant/40'}`}>
              {p.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 font-label-sm text-label-sm uppercase text-white">Most popular</span>}
              <p className="kicker">{p.name}</p>
              <h3 className="font-headline-md text-headline-md">{p.who}</h3>
              <p className="mt-1 text-body-sm text-on-surface-variant">{p.blurb}</p>
              <p className="my-5 font-headline-sm text-headline-sm text-primary">Pricing to be announced</p>
              <ul className="flex-1 space-y-2">
                {p.features.map(f => <li key={f} className="flex items-start gap-2 text-body-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {f}</li>)}
              </ul>
              <Link href="/signup" className={`${p.popular ? 'btn' : 'btn-secondary'} mt-6 w-full`}>Join early access</Link>
            </div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="bg-surface-container-low/60 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Careful by design" title="Your customers deserve careful communication." body="Safety controls built in from day one, so drafts never reach a customer without the right review." icon={<Lock />} />
        <div className="mx-auto grid max-w-7xl gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(t => (
            <div key={t.title} className="card">
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed/70 text-primary [&>svg]:h-5 [&>svg]:w-5">{t.icon}</span>
              <h3 className="font-headline-sm text-headline-sm">{t.title}</h3>
              <p className="mt-2 text-body-sm text-on-surface-variant">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 px-4 py-20 sm:px-margin">
        <SectionHeading eyebrow="Got questions?" title="Frequently asked questions" body="Everything you need to know about setting up your AI communications employee." />
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group card !p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-space-md font-label-lg text-label-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}<ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-space-md pb-space-md text-body-md text-on-surface-variant">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-margin">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-tertiary to-secondary px-6 py-16 text-center text-white sm:px-12">
          <p className="font-label-md text-label-md uppercase tracking-[0.08em] text-white/80">Transform your operational response</p>
          <h2 className="mx-auto mt-3 max-w-2xl font-headline-xl text-headline-xl">Make every business conversation easier to manage.</h2>
          <p className="mx-auto mt-3 max-w-xl text-body-lg text-white/85">An AI assistant that respects your rules, speaks your language, and keeps you in control at every step.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-label-lg text-label-lg font-semibold text-primary shadow-sm transition-shadow hover:shadow-md">Get started now <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/login" className="inline-flex items-center gap-2 rounded-lg border border-white/40 px-6 py-3 font-label-lg text-label-lg text-white hover:bg-white/10">Log in</Link>
          </div>
          <p className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-body-sm text-white/80">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> No credit card required</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Zero unreviewed dispatches</span>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-outline-variant/40 bg-surface-container-lowest px-4 py-12 sm:px-margin">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-body-sm text-on-surface-variant">An AI communications assistant by RayneOps that drafts grounded replies and keeps your team in control of every customer conversation.</p>
          </div>
          <div>
            <p className="kicker mb-3">Product</p>
            <ul className="space-y-2 text-body-sm">
              {NAV.slice(0, 4).map(([l, h]) => <li key={h}><a href={h} className="text-on-surface-variant hover:text-primary">{l}</a></li>)}
            </ul>
          </div>
          <div>
            <p className="kicker mb-3">Account</p>
            <ul className="space-y-2 text-body-sm">
              <li><Link href="/signup" className="text-on-surface-variant hover:text-primary">Create account</Link></li>
              <li><Link href="/login" className="text-on-surface-variant hover:text-primary">Log in</Link></li>
              <li><a href="#faq" className="text-on-surface-variant hover:text-primary">FAQ</a></li>
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-7xl border-t border-outline-variant/40 pt-6 text-body-sm text-on-surface-variant">© {new Date().getFullYear()} RayneOps. All rights reserved.</p>
      </footer>
    </div>
  )
}
