import Link from 'next/link'
import { cn } from '@/lib/format'

/** RayneOps Communications wordmark as drawn in the Stitch exports (gradient "R" tile + COMM chip). */
export function Logo({ href = '/', compact = false, className = '' }: { href?: string; compact?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5', className)} aria-label="RayneOps Communications home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-container to-primary font-headline-sm text-headline-sm text-on-primary shadow-sm">
        R
      </span>
      {!compact && (
        <span className="flex items-center gap-2">
          <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface">RayneOps</span>
          <span className="rounded bg-primary-fixed/70 px-1.5 py-0.5 font-label-sm text-[10px] uppercase text-primary">Comm</span>
        </span>
      )}
    </Link>
  )
}
