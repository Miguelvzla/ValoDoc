import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode
  rightAdornment?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, leftIcon, rightAdornment, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-ink-400 pointer-events-none flex">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            'h-9 w-full bg-paper-elevated border border-ink-200 rounded-md px-3 text-sm text-ink-950',
            'placeholder:text-ink-400',
            'focus:outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20',
            'transition-colors duration-150',
            leftIcon && 'pl-9',
            rightAdornment && 'pr-16',
            className
          )}
          {...props}
        />
        {rightAdornment && (
          <span className="absolute right-3 text-xs text-ink-400 font-medium font-mono">
            {rightAdornment}
          </span>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'
