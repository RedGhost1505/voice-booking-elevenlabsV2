import {
  useConversationClientTool,
  useConversationControls,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react"
import { Mic, PhoneOff } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectItem } from "@/components/ui/select"
import { startAgentSession } from "@/lib/api"
import { countries } from "@/lib/countries"
import { isIsoDate } from "@/lib/dates"
import { cn } from "@/lib/utils"

type Line = { id: number; from: "agent" | "user"; text: string }

export function VoicePanel({ onShowDate }: { onShowDate: (date: string) => void }) {
  const { startSession, endSession } = useConversationControls()
  const { status } = useConversationStatus()
  const { isSpeaking } = useConversationMode()
  const reduceMotion = useReducedMotion()

  const [name, setName] = useState("")
  const [countryCode, setCountryCode] = useState("+52")
  const [phone, setPhone] = useState("")
  const [language, setLanguage] = useState("es")
  const [preparing, setPreparing] = useState(false)
  const [error, setError] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const transcript = useRef<HTMLOListElement>(null)

  const connected = status === "connected"
  const connecting = preparing || status === "connecting"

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
    setError("")
    const digits = phone.replace(/\D/g, "")
    if (digits.length < 7) {
      setError("Escribe tu teléfono completo.")
      return
    }
    setPreparing(true)
    try {
      // Primero el micrófono: así no se gasta una llamada si no hay permiso.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
    } catch {
      setError("Necesitamos tu micrófono. Actívalo en los permisos del navegador.")
      setPreparing(false)
      return
    }
    try {
      const session = await startAgentSession()
      setLines([])
      startSession({
        signedUrl: session.signed_url,
        connectionType: "websocket",
        dynamicVariables: {
          customer_name: name.trim(),
          customer_phone: `${countryCode}${digits}`,
          preferred_language: language === "en" ? "English" : "español",
          current_datetime: session.now,
        },
        onMessage: ({ message, role }) =>
          setLines((previous) => [
            ...previous,
            { id: previous.length, from: role, text: message },
          ]),
        onError: () => setError("Se cortó la llamada. Intenta de nuevo."),
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo iniciar la llamada.")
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
        Reserva hablando
      </h2>
      <p className="mt-1 text-leaf-muted">
        Dile al agente qué día vienen, a qué hora y cuántos son.
      </p>

      {connected ? (
        <div className="mt-6 flex items-center gap-4">
          <div className="relative grid size-16 shrink-0 place-items-center">
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-orange/30"
              animate={reduceMotion || !isSpeaking ? { scale: 1 } : { scale: [1, 1.3, 1] }}
              transition={{ duration: 1, repeat: isSpeaking ? Infinity : 0 }}
            />
            <span className="relative grid size-12 place-items-center rounded-full bg-orange">
              <Mic className="size-6" aria-hidden />
            </span>
          </div>
          <p className="flex-1 font-semibold" role="status">
            {isSpeaking ? "El agente está hablando" : "Te escucho"}
          </p>
          <Button variant="danger" onClick={() => endSession()}>
            <PhoneOff aria-hidden /> Colgar
          </Button>
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={start}>
          <div>
            <label htmlFor="name" className="mb-1.5 block font-medium">
              Nombre
            </label>
            <Input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
              disabled={connecting}
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block font-medium">
              Teléfono
            </label>
            <div className="flex gap-2">
              <Select
                id="country"
                label="Código de país"
                value={countryCode}
                onChange={setCountryCode}
                disabled={connecting}
                className="w-32 shrink-0"
              >
                {countries.map(({ code, Flag, name: country }) => (
                  <SelectItem key={code} value={code} detail={country}>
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
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel-national"
                maxLength={20}
                required
                disabled={connecting}
              />
            </div>
          </div>
          <div>
            <label htmlFor="language" className="mb-1.5 block font-medium">
              Idioma
            </label>
            <Select id="language" value={language} onChange={setLanguage} disabled={connecting}>
              <SelectItem value="es">Español</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={connecting}>
            <Mic aria-hidden /> {connecting ? "Conectando…" : "Hablar con el agente"}
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-red-800">
          {error}
        </p>
      )}

      {lines.length > 0 && (
        <ol
          ref={transcript}
          aria-label="Transcripción"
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
              <span className="sr-only">{line.from === "user" ? "Tú: " : "Agente: "}</span>
              {line.text}
            </li>
          ))}
        </ol>
      )}

      <p className="mt-6 text-sm text-leaf-muted lg:mt-auto lg:pt-6">
        Es una demo de un restaurante ficticio. Usa datos inventados: se guardan con la reserva,
        pero el calendario nunca los muestra.
      </p>
    </section>
  )
}
