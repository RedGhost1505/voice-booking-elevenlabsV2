import { forwardRef, type InputHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-12 w-full rounded-xl border border-leaf-muted bg-white px-4 text-base placeholder:text-leaf-muted disabled:opacity-60",
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = "Input"
