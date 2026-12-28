import {
  useConversationClientTool,
  useConversationControls,
  useConversationStatus,
} from "@elevenlabs/react"
import { Mic, PhoneOff } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectItem } from "@/components/ui/select"
import { VoiceBall } from "@/components/VoiceBall"
import { ApiError, startAgentSession } from "@/lib/api"
import { countries } from "@/lib/countries"
import { isIsoDate } from "@/lib/dates"
import { useTexts } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const MAX_PHONE_DIGITS = 10
// México y Estados Unidos usan 10 dígitos exactos; otros países, desde 8.
const minPhoneDigits = (code: string) => (code === "+52" || code === "+1" ? 10 : 8)

type ErrorKey = "phone" | "microphone" | "dropped" | "limit" | "notConfigured" | "failed"

function startError(reason: unknown): ErrorKey {
  const status = reason instanceof ApiError ? reason.status : 0
  return status === 429 ? "limit" : status === 503 ? "notConfigured" : "failed"
}

type Line = { id: number; from: "agent" | "user"; text: string }

export function VoicePanel({ onShowDate }: { onShowDate: (date: string) => void }) {
  const { startSession, endSession } = useConversationControls()
  const { status } = useConversationStatus()
  const { language, t } = useTexts()

  const [name, setName] = useState("")
  const [countryCode, setCountryCode] = useState("+52")
  const [phone, setPhone] = useState("")
  const [preparing, setPreparing] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)
  const [lines, setLines] = useState<Line[]>([])
  const transcript = useRef<HTMLOListElement>(null)

  const regionNames = new Intl.DisplayNames(language, { type: "region" })
  const connected = status === "connected"
  // Al enviar el formulario se pasa a la pantalla de voz; si algo falla o se cuelga, vuelve.
  const talking = preparing || connected || status === "connecting"

  // El agente mueve el calendario al día del que se está hablando.
  useConversationClientTool("show_date", ({ date }) => {
    if (typeof date !== "string" || !isIsoDate(date)) return "Fecha inválida. Usa AAAA-MM-DD."
    onShowDate(date)
    return "Calendario actualizado."
  })

  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight })
  }, [lines])

  async function start(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (phone.length < minPhoneDigits(countryCode)) {
      setError("phone")
      return
    }
    setPreparing(true)
    try {
      // Primero el micrófono: así no se gasta una llamada si no hay permiso.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
    } catch {
      setError("microphone")
      setPreparing(false)
      return
    }
    try {
      const session = await startAgentSession()
      setLines([])
      startSession({
        signedUrl: session.signed_url,
        connectionType: "websocket",
        overrides: { agent: { language } },
        dynamicVariables: {
          customer_name: name.trim(),
          customer_phone: `${countryCode}${phone}`,
          preferred_language: language === "en" ? "English" : "español",
          current_datetime: session.now,
        },
        onMessage: ({ message, role }) =>
          setLines((previous) => [
            ...previous,
            { id: previous.length, from: role, text: message },
          ]),
        onError: () => setError("dropped"),
      })
    } catch (reason) {
      setError(startError(reason))
    } finally {
      setPreparing(false)
    }
  }

  return (
    <section
      aria-labelledby="voice-title"
      className="flex flex-col rounded-3xl bg-white p-6 lg:min-h-0 lg:overflow-y-auto"
    >
      <h2 id="voice-title" className="text-2xl font-bold tracking-tight">
        {talking ? t.talk : t.welcome}
      </h2>

      {talking ? (
        <div className="mt-6 flex flex-col items-center gap-4">
          <VoiceBall connected={connected} />
          {connected && (
            <Button variant="danger" onClick={() => endSession()}>
              <PhoneOff aria-hidden /> {t.hangUp}
            </Button>
          )}
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={start}>
          <div>
            <label htmlFor="name" className="mb-1.5 block font-medium">
              {t.name}
            </label>
            <Input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block font-medium">
              {t.phone}
            </label>
            <div className="flex gap-2">
              <Select
                id="country"
                label={t.countryCode}
                value={countryCode}
                onChange={setCountryCode}
                className="w-32 shrink-0"
              >
                {countries.map(({ code, Flag, region }) => (
                  <SelectItem key={code} value={code} detail={regionNames.of(region)}>
                    <span className="flex items-center gap-2">
                      <Flag className="h-3 w-4" aria-hidden /> {code}
                    </span>
                  </SelectItem>
                ))}
              </Select>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, MAX_PHONE_DIGITS))
                }
                autoComplete="tel-national"
                inputMode="numeric"
                required
              />
            </div>
          </div>
          <Button type="submit" className="w-full">
            <Mic aria-hidden /> {t.start}
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-red-800">
          {error === "phone" ? t.errors.phone(minPhoneDigits(countryCode)) : t.errors[error]}
        </p>
      )}

      {lines.length > 0 && (
        <ol
          ref={transcript}
          aria-label={t.transcript}
          className="mt-6 max-h-80 space-y-3 overflow-y-auto lg:max-h-none lg:min-h-40 lg:flex-1"
        >
          {lines.map((line) => (
            <li
              key={line.id}
              className={cn(
                "w-fit max-w-[88%] rounded-2xl px-4 py-2.5",
                line.from === "user" ? "ml-auto bg-leaf text-white" : "bg-leaf-soft",
              )}
            >
              <span className="sr-only">{line.from === "user" ? t.you : t.assistant}</span>
              {line.text}
            </li>
          ))}
        </ol>
      )}

      <p className="mt-6 text-sm text-leaf-muted lg:mt-auto lg:pt-6">
        {t.notice}
      </p>
    </section>
  )
}
