'use client'

import Link from 'next/link'
import { ButtonHTMLAttributes, ReactNode, forwardRef } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  /** Renders a Next.js link styled as a button. */
  href?: string
}

const variantClass: Record<Variant, string> = {
  primary: 'btn',
  secondary: 'btn-secondary',
  outline: 'btn-secondary !border-primary/40 !text-primary hover:!bg-primary-fixed/40',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
}

const sizeClass: Record<Size, string> = {
  sm: '!px-3 !py-1.5 !text-label-md',
  md: '',
  lg: '!px-5 !py-2.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', size = 'md', loading = false, icon, iconPosition = 'left', href, className = '', disabled, type, ...props }, ref) => {
    const classes = cn(variantClass[variant], sizeClass[size], className)
    const content = (
      <>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : iconPosition === 'left' && icon}
        {children}
        {!loading && iconPosition === 'right' && icon}
      </>
    )
    if (href && !disabled) {
      return <Link href={href} className={classes}>{content}</Link>
    }
    return (
      <button ref={ref} type={type ?? 'button'} className={classes} disabled={disabled || loading} {...props}>
        {content}
      </button>
    )
  }
)

Button.displayName = 'Button'
