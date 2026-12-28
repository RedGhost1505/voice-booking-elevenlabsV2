import { useConversationControls, useConversationMode } from "@elevenlabs/react"
import { useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { useTexts } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Volumen del micrófono a partir del cual se considera que la persona habla. */
const TALKING = 0.08
/** Las pausas entre palabras no deben hacer parpadear el color. */
const HOLD_MS = 400

/** Bola que se mueve con la voz: negra si habla el asistente, de color si habla la persona. */
export function VoiceBall({ connected }: { connected: boolean }) {
  const { getInputVolume, getOutputVolume } = useConversationControls()
  const { isSpeaking } = useConversationMode()
  const { t } = useTexts()
  const reduceMotion = useReducedMotion()
  const ball = useRef<HTMLSpanElement>(null)
  const [heard, setHeard] = useState(false)
  const userTalking = connected && !isSpeaking && heard

  useEffect(() => {
    if (!connected) return
    let frame = 0
    let level = 0
    let lastHeard = -Infinity

    const read = () => {
      try {
        return isSpeaking ? getOutputVolume() : getInputVolume()
      } catch {
        return 0 // La llamada se está cerrando.
      }
    }
    const tick = (now: number) => {
      const volume = read()
      if (!isSpeaking && volume > TALKING) lastHeard = now
      setHeard(now - lastHeard < HOLD_MS)

      const target = isSpeaking || volume > TALKING ? Math.min(volume * 2.5, 1) : 0
      level += (target - level) * 0.25
      if (ball.current && !reduceMotion) {
        const x = Math.sin(now / 180) * 14 * level
        const y = Math.sin(now / 110) * 18 * level
        ball.current.style.transform = `translate(${x}px, ${y}px) scale(${1 + level * 0.6})`
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [connected, isSpeaking, reduceMotion, getInputVolume, getOutputVolume])

  const label = !connected
    ? t.ball.connecting
    : isSpeaking
      ? t.ball.assistant
      : userTalking
        ? t.ball.user
        : t.ball.listening

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="grid h-40 place-items-center">
        <span
          ref={ball}
          aria-hidden
          className={cn(
            "block size-16 rounded-full transition-colors duration-200",
            userTalking ? "bg-orange" : "bg-black",
            !connected && "motion-safe:animate-pulse",
          )}
        />
      </div>
      <p className="text-leaf-muted">{label}</p>
    </div>
  )
}
