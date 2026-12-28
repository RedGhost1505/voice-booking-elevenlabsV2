import { useConversationStatus } from "@elevenlabs/react"
import { useTexts, type Language } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const options: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
]

/** Cambia el idioma de la página y el de la próxima llamada. */
export function LanguageSwitch({ onChange }: { onChange: (language: Language) => void }) {
  const { language, t } = useTexts()
  const { status } = useConversationStatus()
  // El idioma de la asistente se elige al iniciar la llamada.
  const inCall = status === "connected" || status === "connecting"

  return (
    <div role="group" aria-label={t.language} className="flex rounded-xl bg-white p-1">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={language === value}
          disabled={inCall}
          onClick={() => onChange(value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60",
            language === value ? "bg-leaf text-white" : "enabled:hover:bg-leaf-soft",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
