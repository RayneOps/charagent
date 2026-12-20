'use client'

import { Fragment, ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/format'

interface DropdownItem {
  key: string
  label: string
  icon?: ReactNode
  disabled?: boolean
  danger?: boolean
  dividerBefore?: boolean
  dividerAfter?: boolean
}

interface DropdownProps {
  trigger: ReactNode
  items: DropdownItem[]
  onSelect: (key: string) => void
  align?: 'left' | 'right'
  className?: string
}

export function Dropdown({ trigger, items, onSelect, align = 'right', className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  return (
    <div className={cn('relative inline-block', className)} ref={ref}>
      <div onClick={() => setOpen(o => !o)}>{trigger}</div>
      {open && (
        <div role="menu" className={cn('absolute z-50 mt-2 w-56 rounded-xl bg-surface-container-lowest py-1.5 shadow-drawer ring-1 ring-outline-variant/50', align === 'right' ? 'right-0' : 'left-0')}>
          {items.map((item, i) => (
            <Fragment key={item.key}>
              {item.dividerBefore && i > 0 && <div className="my-1.5 h-px bg-outline-variant/50" role="separator" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => { onSelect(item.key); setOpen(false) }}
                className={cn('flex w-full items-center gap-3 px-4 py-2.5 text-left text-body-sm transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:h-4 [&>svg]:w-4', item.danger ? 'text-error' : 'text-on-surface')}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
              {item.dividerAfter && <div className="my-1.5 h-px bg-outline-variant/50" role="separator" />}
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
