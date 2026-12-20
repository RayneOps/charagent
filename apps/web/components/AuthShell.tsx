import { ReactNode } from 'react'
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
import { Logo } from './Logo'

/** Two-column auth layout: form on the left, brand/trust panel on the right (hidden on mobile). */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="font-headline-xl text-headline-xl text-on-surface">{title}</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-body-md text-on-surface-variant">{footer}</p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-tertiary to-secondary p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <p className="font-label-md text-label-md uppercase tracking-[0.08em] text-white/80">RayneOps Communications</p>
        <h2 className="mt-3 max-w-md font-headline-xl text-headline-xl">An AI employee that drafts. Your team decides.</h2>
        <ul className="mt-8 space-y-3 text-body-md text-white/90">
          <li className="flex items-center gap-3"><ShieldCheck className="h-5 w-5" /> Draft-only by default — sensitive replies always need approval</li>
          <li className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5" /> Grounded in the business knowledge you provide</li>
          <li className="flex items-center gap-3"><Lock className="h-5 w-5" /> Each workspace’s data is isolated</li>
        </ul>
      </div>
    </div>
  )
}
