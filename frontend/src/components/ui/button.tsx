import { cva, type VariantProps } from "class-variance-authority"
import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const variants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-leaf text-white hover:bg-leaf/90",
        danger: "bg-white text-red-800 ring-1 ring-inset ring-red-300 hover:bg-red-50",
        ghost: "text-leaf hover:bg-leaf-soft",
      },
      size: { default: "h-12 px-5", icon: "size-11" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof variants>

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(variants({ variant, size }), className)}
      {...props}
    />
  ),
)
Button.displayName = "Button"
