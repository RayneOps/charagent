'use client'

import { ReactNode } from 'react'
import { cn } from '@/lib/format'

interface TabItem {
  key: string
  label: string
  icon?: ReactNode
  badge?: string | number
  disabled?: boolean
}

interface TabsProps {
  tabs: TabItem[]
  activeTab: string
  onChange: (key: string) => void
  /** default = segmented control (Stitch "Segmented Controls"), underline = page-level tabs */
  variant?: 'default' | 'pills' | 'underline'
  className?: string
}

export function Tabs({ tabs, activeTab, onChange, variant = 'default', className = '' }: TabsProps) {
  const underline = variant === 'underline'
  return (
    <div
      role="tablist"
      className={cn(
        'flex max-w-full items-center gap-1 overflow-x-auto',
        underline ? 'border-b border-outline-variant/50' : 'segmented',
        className,
      )}
    >
      {tabs.map(tab => {
        const active = activeTab === tab.key
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={tab.disabled}
            onClick={() => onChange(tab.key)}
            className={cn(
              'flex items-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:h-4 [&>svg]:w-4',
              underline
                ? cn('-mb-px border-b-2 px-3.5 pb-2.5 pt-1 font-label-lg text-label-lg transition-colors',
                    active ? 'border-primary font-semibold text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface')
                : cn('segment', active && 'segment-active'),
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== '' && (
              <span className={cn('rounded-full px-1.5 font-code-sm text-code-sm', active ? 'bg-primary/15 text-primary' : 'bg-surface-container-high text-on-surface-variant')}>
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ active, children, className = '' }: { active: boolean; children: ReactNode; className?: string }) {
  if (!active) return null
  return <div role="tabpanel" className={className}>{children}</div>
}
