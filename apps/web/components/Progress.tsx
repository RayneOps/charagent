'use client'

import { HTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/format'

interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  tone?: 'primary' | 'warning' | 'error' | 'success'
}

const tones = { primary: 'bg-gradient-to-r from-primary to-secondary', warning: 'bg-amber-500', error: 'bg-red-500', success: 'bg-emerald-500' }

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ value, max = 100, size = 'md', showLabel = false, tone = 'primary', className = '', ...props }, ref) => {
    const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0
    return (
      <div ref={ref} className={className} {...props}>
        <div
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
          className={cn('w-full overflow-hidden rounded-full bg-surface-container', size === 'sm' ? 'h-1' : size === 'lg' ? 'h-2.5' : 'h-1.5')}
        >
          <div className={cn('h-full rounded-full transition-all duration-500', tones[tone])} style={{ width: `${percentage}%` }} />
        </div>
        {showLabel && (
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-label-sm text-on-surface-variant">Progress</span>
            <span className="text-label-sm text-primary">{Math.round(percentage)}%</span>
          </div>
        )}
      </div>
    )
  }
)
Progress.displayName = 'Progress'

interface CircularProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  showLabel?: boolean
}

export function CircularProgress({ value, max = 100, size = 48, strokeWidth = 4, showLabel = true, className = '', ...props }: CircularProgressProps) {
  const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }} {...props}>
      <svg className="-rotate-90" width={size} height={size} aria-hidden>
        <circle className="text-surface-container" strokeWidth={strokeWidth} stroke="currentColor" fill="transparent" r={radius} cx={size / 2} cy={size / 2} />
        <circle className="text-primary transition-all duration-500" strokeWidth={strokeWidth} strokeDasharray={circumference}
          strokeDashoffset={circumference - (percentage / 100) * circumference} strokeLinecap="round" stroke="currentColor" fill="transparent"
          r={radius} cx={size / 2} cy={size / 2} />
      </svg>
      {showLabel && <span className="absolute text-label-md text-on-surface">{Math.round(percentage)}%</span>}
    </div>
  )
}
