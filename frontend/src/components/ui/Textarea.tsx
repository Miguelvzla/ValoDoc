import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'w-full bg-paper-elevated border border-ink-200 rounded-md px-3 py-2 text-sm text-ink-950 resize-y min-h-[84px]',
          'placeholder:text-ink-400',
          'focus:outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20',
          'transition-colors duration-150',
          className
        )}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'
