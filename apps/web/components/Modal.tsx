'use client'

import { ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/format'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  description?: ReactNode
  eyebrow?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  /** 'center' = dialog; 'right' = flyout drawer (the Stitch "Schedule follow-up" / "Connect channel" panels). */
  placement?: 'center' | 'right'
  showCloseButton?: boolean
  closeOnOverlayClick?: boolean
  closeOnEscape?: boolean
}

const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', full: 'max-w-[90vw]' }

export function Modal({
  open, onClose, title, description, eyebrow, children, footer, size = 'md', placement = 'center',
  showCloseButton = true, closeOnOverlayClick = true, closeOnEscape = true,
}: ModalProps) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && closeOnEscape) onClose() }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, closeOnEscape, onClose])

  if (!open || !mounted) return null
  const drawer = placement === 'right'

  return createPortal(
    <div className={cn('fixed inset-0 z-[60] flex', drawer ? 'justify-end' : 'items-center justify-center p-4')}>
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={closeOnOverlayClick ? onClose : undefined} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative flex w-full flex-col bg-surface-container-lowest shadow-drawer',
          drawer ? 'h-full max-w-xl' : cn('max-h-[90vh] rounded-xl', sizes[size]),
        )}
      >
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between gap-4 border-b border-outline-variant/40 px-space-lg py-space-md">
            <div className="min-w-0">
              {eyebrow && <div className="mb-1">{eyebrow}</div>}
              {title && <h2 className="font-headline-sm text-headline-sm text-on-surface">{title}</h2>}
              {description && <p className="mt-0.5 text-body-sm text-on-surface-variant">{description}</p>}
            </div>
            {showCloseButton && (
              <button type="button" onClick={onClose} className="btn-ghost !p-2" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-space-lg">{children}</div>
        {footer && <ModalFooter>{footer}</ModalFooter>}
      </div>
    </div>,
    document.body,
  )
}

export function ModalFooter({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex items-center justify-end gap-3 border-t border-outline-variant/40 px-space-lg py-space-md', className)}>{children}</div>
}
