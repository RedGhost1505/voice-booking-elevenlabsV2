import * as Primitive from "@radix-ui/react-select"
import { Check, ChevronDown } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  label?: string
  className?: string
  children: ReactNode
}

export function Select({ id, value, onChange, disabled, label, className, children }: Props) {
  return (
    <Primitive.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Primitive.Trigger
        id={id}
        aria-label={label}
        className={cn(
          "flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-leaf-muted bg-white px-4 text-base disabled:opacity-60",
          className,
        )}
      >
        <Primitive.Value />
        <ChevronDown className="size-4 shrink-0" aria-hidden />
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-leaf-line bg-white font-sans text-leaf shadow-lg"
        >
          <Primitive.Viewport className="p-1">{children}</Primitive.Viewport>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}

type ItemProps = { value: string; children: ReactNode; detail?: string }

/** `detail` se ve en la lista, pero no en el campo ya elegido. */
export function SelectItem({ value, children, detail }: ItemProps) {
  return (
    <Primitive.Item
      value={value}
      textValue={detail ?? value}
      className="relative flex cursor-default select-none items-center gap-2 rounded-lg py-2.5 pl-8 pr-3 outline-none data-[highlighted]:bg-leaf-soft"
    >
      <Primitive.ItemIndicator className="absolute left-2">
        <Check className="size-4" aria-hidden />
      </Primitive.ItemIndicator>
      <Primitive.ItemText>{children}</Primitive.ItemText>
      {detail && <span className="text-sm text-leaf-muted">{detail}</span>}
    </Primitive.Item>
  )
}
