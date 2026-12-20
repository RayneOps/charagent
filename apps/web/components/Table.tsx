'use client'

import { HTMLAttributes, ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/format'

interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  className?: string
}

interface TableProps<T> extends HTMLAttributes<HTMLDivElement> {
  columns: Column<T>[]
  data: T[]
  keyExtractor: (row: T) => string
  emptyMessage?: ReactNode
}

/** Horizontally scrollable on small screens, by design (tables are the one place overflow is allowed). */
export function Table<T>({ columns, data, keyExtractor, emptyMessage = 'No data available', className = '', ...props }: TableProps<T>) {
  return (
    <div className={cn('overflow-x-auto rounded-lg ring-1 ring-outline-variant/40', className)} {...props}>
      <table className="table min-w-[640px]">
        <thead>
          <tr>
            {columns.map(col => <th key={col.key} scope="col" className={col.className}>{col.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-10 text-center text-on-surface-variant">{emptyMessage}</td>
            </tr>
          ) : (
            data.map(row => (
              <tr key={keyExtractor(row)} className="transition-colors hover:bg-surface-container-low/40">
                {columns.map(col => (
                  <td key={col.key} className={col.className}>{col.render ? col.render(row) : (row as any)[col.key]}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export const TableHeader = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(
  ({ children, ...props }, ref) => <thead ref={ref} {...props}>{children}</thead>
)
TableHeader.displayName = 'TableHeader'

export const TableBody = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(
  ({ children, ...props }, ref) => <tbody ref={ref} {...props}>{children}</tbody>
)
TableBody.displayName = 'TableBody'

export const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(
  ({ children, className = '', ...props }, ref) => (
    <tr ref={ref} className={cn('transition-colors hover:bg-surface-container-low/40', className)} {...props}>{children}</tr>
  )
)
TableRow.displayName = 'TableRow'

export const TableCell = forwardRef<HTMLTableCellElement, HTMLAttributes<HTMLTableCellElement>>(
  ({ children, ...props }, ref) => <td ref={ref} {...props}>{children}</td>
)
TableCell.displayName = 'TableCell'

export const TableHeaderCell = forwardRef<HTMLTableCellElement, HTMLAttributes<HTMLTableCellElement>>(
  ({ children, ...props }, ref) => <th ref={ref} scope="col" {...props}>{children}</th>
)
TableHeaderCell.displayName = 'TableHeaderCell'
