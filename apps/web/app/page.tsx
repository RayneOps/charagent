import Link from 'next/link'
import { Logo } from '@/components/Logo'

export default function Home(){
  return <main className="mx-auto max-w-6xl px-5 pb-16 text-on-surface">
    <nav className="flex items-center justify-between py-6"><Logo/><Link href="/login">Sign in</Link></nav>
    <section className="grid items-center gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:py-24">
      <div>
        <p className="mb-5 text-sm font-bold uppercase tracking-widest text-primary">For event planners &amp; caterers</p>
        <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">Know which WhatsApp enquiries need a quote today.</h1>
        <p className="my-7 max-w-lg text-lg">Turn WhatsApp enquiries into bookings. CharAgent collects the details you need to quote, drafts replies from your business information and reminds your team who needs a follow-up. You control prices and promises.</p>
        <div className="flex flex-wrap gap-3"><Link className="ca-action" href="/sample">Try a sample enquiry</Link><Link className="rounded-xl border px-5 py-3 font-semibold" href="/signup">Create workspace</Link></div>
      </div>
      <aside className="rounded-3xl bg-indigo-100 p-5 md:p-9">
        <p className="mb-5 text-sm font-semibold text-indigo-900">Synthetic example · Nothing is sent</p>
        <blockquote className="rounded-2xl rounded-bl-none bg-white p-5 text-xl">How much for small chops for 150 people in Gwarinpa next Saturday?</blockquote>
        <div className="mt-4 rounded-2xl bg-indigo-950 p-6 text-white">
          <h2 className="text-xl font-semibold">Gathering details</h2>
          <p className="my-3 text-indigo-100">Catering · 150 guests · Gwarinpa</p>
          <p className="border-t border-indigo-700 pt-4">Confirm the exact date and preferred package before quoting.</p>
        </div>
      </aside>
    </section>
    <section className="grid gap-6 border-t py-8 md:grid-cols-2">
      <div><h2 className="mb-3 text-2xl font-bold">Business · ₦25,000 per month</h2>Pilot price for one workspace, one WhatsApp number, three active seats including the owner, one assistant and 1,500 AI-generated replies. Guided onboarding for the first five businesses. The sample is free.</div>
      <div><h2 className="mb-3 text-2xl font-bold">Before connecting</h2>Live onboarding and checkout are closed. You will need an eligible WhatsApp Business number and your own Meta billing arrangement. Meta charges are separate. The sample needs no account or API key.</div>
    </section>
    <footer className="flex gap-5"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
  </main>
}
