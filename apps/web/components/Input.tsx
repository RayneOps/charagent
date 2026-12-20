'use client'

import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react'
import { AlertCircle, Lightbulb } from 'lucide-react'
import { cn } from '@/lib/format'

function fieldId(id: string | undefined, label: string | undefined) {
  return id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined)
}

function FieldLabel({ htmlFor, label, aside }: { htmlFor?: string; label?: string; aside?: ReactNode }) {
  if (!label && !aside) return null
  return (
    <div className="flex items-center justify-between gap-2">
      {label && <label htmlFor={htmlFor} className="label !mb-0">{label}</label>}
      {aside}
    </div>
  )
}

function FieldMessage({ id, error, hint }: { id?: string; error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <p id={id ? `${id}-error` : undefined} role="alert" className="flex items-center gap-1 text-body-sm text-error">
        <AlertCircle className="h-3.5 w-3.5" /> {error}
      </p>
    )
  }
  if (!hint) return null
  return (
    <p id={id ? `${id}-hint` : undefined} className="flex items-start gap-1 text-body-sm text-on-surface-variant">
      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> <span>{hint}</span>
    </p>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: ReactNode
  aside?: ReactNode
  iconLeft?: ReactNode
  iconRight?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, aside, iconLeft, iconRight, className = '', id, ...props }, ref) => {
    const inputId = fieldId(id, label)
    return (
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={inputId} label={label} aside={aside} />
        <div className="relative flex items-center">
          {iconLeft && <span className="pointer-events-none absolute left-3 text-on-surface-variant [&>svg]:h-4 [&>svg]:w-4">{iconLeft}</span>}
          <input
            ref={ref}
            id={inputId}
            className={cn('input', iconLeft && 'pl-10', iconRight && 'pr-10', error && '!border-error', className)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            {...props}
          />
          {iconRight && <span className="pointer-events-none absolute right-3 text-on-surface-variant [&>svg]:h-4 [&>svg]:w-4">{iconRight}</span>}
        </div>
        <FieldMessage id={inputId} error={error} hint={hint} />
      </div>
    )
  }
)
Input.displayName = 'Input'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: ReactNode
  charLimit?: number
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, charLimit, className = '', id, ...props }, ref) => {
    const textareaId = fieldId(id, label)
    const count = String(props.value ?? '').length
    return (
      <div className="flex flex-col gap-1.5">
        <FieldLabel
          htmlFor={textareaId}
          label={label}
          aside={charLimit ? (
            <span className={cn('rounded bg-surface-container px-2 py-0.5 font-code-sm text-code-sm tabular-nums', count > charLimit ? 'text-error' : 'text-on-surface-variant')}>
              {count} / {charLimit} chars
            </span>
          ) : undefined}
        />
        <textarea
          ref={ref}
          id={textareaId}
          maxLength={charLimit}
          className={cn('input resize-y leading-relaxed', error && '!border-error', className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined}
          {...props}
        />
        <FieldMessage id={textareaId} error={error} hint={hint} />
      </div>
    )
  }
)
Textarea.displayName = 'Textarea'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: ReactNode
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, className = '', id, children, ...props }, ref) => {
    const selectId = fieldId(id, label)
    return (
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={selectId} label={label} />
        <select ref={ref} id={selectId} className={cn('input cursor-pointer', className)} {...props}>{children}</select>
        <FieldMessage id={selectId} hint={hint} />
      </div>
    )
  }
)
Select.displayName = 'Select'
