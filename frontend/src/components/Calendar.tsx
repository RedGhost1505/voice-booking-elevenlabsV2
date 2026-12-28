import { ChevronLeft, ChevronRight, Users } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Button } from "@/components/ui/button"
import type { CalendarData } from "@/lib/api"
import { addDays, format, toMinutes } from "@/lib/dates"
import { cn } from "@/lib/utils"

type Props = {
  data: CalendarData | null
  offline: boolean
  onSelect: (date: string) => void
}

export function Calendar({ data, offline, onSelect }: Props) {
  const reduceMotion = useReducedMotion()

  if (!data) {
    return (
      <section className="grid min-h-96 place-items-center rounded-3xl bg-white p-6">
        <p role="status" className="text-center text-leaf-muted">
          {offline
            ? "No se pudo cargar el calendario. Reintentando…"
            : "Cargando el calendario…"}
        </p>
      </section>
    )
  }

  const opens = toMinutes(data.opens)
  const span = toMinutes(data.closes) - opens
  const hours = Array.from({ length: span / 60 }, (_, n) => opens / 60 + n)
  const total = data.reservations.length

  return (
    <section
      aria-labelledby="calendar-title"
      className="flex min-w-0 flex-col rounded-3xl bg-white p-4 sm:p-6 lg:min-h-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <h2
            id="calendar-title"
            className="text-2xl font-bold tracking-tight first-letter:uppercase"
          >
            {format(data.date, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <p className="text-leaf-muted">
            {total === 0 ? "Sin reservas" : total === 1 ? "1 reserva" : `${total} reservas`}
          </p>
        </div>
        <p role="status" className={cn("text-sm", offline ? "text-red-800" : "text-leaf-muted")}>
          {offline ? "Sin conexión. Reintentando…" : "Se actualiza solo"}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Semana anterior"
          onClick={() => onSelect(addDays(data.date, -7))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {data.week.map(({ date, count }) => {
            const selected = date === data.date
            return (
              <button
                key={date}
                type="button"
                aria-pressed={selected}
                aria-label={`${format(date, { weekday: "long", day: "numeric", month: "long" })}, reservas: ${count}`}
                onClick={() => onSelect(date)}
                className={cn(
                  "flex flex-col items-center rounded-xl py-2 transition-colors",
                  selected ? "bg-leaf text-white" : "hover:bg-leaf-soft",
                )}
              >
                <span className="text-xs sm:text-sm">{format(date, { weekday: "short" })}</span>
                <span
                  className={cn(
                    "text-lg font-bold leading-tight",
                    date === data.today && "underline decoration-orange decoration-2 underline-offset-4",
                  )}
                >
                  {format(date, { day: "numeric" })}
                </span>
                <span
                  className={cn(
                    "mt-1 min-w-5 rounded-full px-1.5 text-xs font-semibold tabular-nums",
                    count > 0 ? "bg-orange text-[#2b1500]" : "invisible",
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Semana siguiente"
          onClick={() => onSelect(addDays(data.date, 7))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      <div
        className="mt-4 overflow-auto lg:min-h-0 lg:flex-1"
        tabIndex={0}
        role="region"
        aria-label="Mesas y horarios"
      >
        <div className="flex min-h-full min-w-[720px] flex-col">
          <div className="sticky top-0 z-20 flex bg-white pb-1 text-sm text-leaf-muted">
            <div className="sticky left-0 z-10 w-24 shrink-0 bg-white" />
            <div className="flex flex-1">
              {hours.map((hour) => (
                <span key={hour} className="flex-1 tabular-nums">
                  {hour}:00
                </span>
              ))}
            </div>
          </div>
          <ul className="flex flex-1 flex-col">
            {data.tables.map((table) => (
              <li key={table.id} className="flex min-h-12 flex-1 border-t border-leaf-line">
                <div className="sticky left-0 z-10 flex w-24 shrink-0 flex-col justify-center bg-white leading-tight">
                  <span className="font-semibold">{table.name}</span>
                  <span className="text-xs text-leaf-muted">{table.capacity} lugares</span>
                </div>
                <div className="relative flex flex-1">
                  {hours.map((hour) => (
                    <span key={hour} aria-hidden className="flex-1 border-l border-leaf-line" />
                  ))}
                  <AnimatePresence>
                    {data.reservations
                      .filter((reservation) => reservation.table_id === table.id)
                      .map((reservation) => {
                        const start = toMinutes(reservation.start)
                        const end = toMinutes(reservation.end)
                        return (
                          <motion.div
                            key={reservation.id}
                            initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ type: "spring", bounce: 0.35, duration: 0.6 }}
                            className="absolute inset-y-1 flex items-center justify-between gap-1 overflow-hidden rounded-lg bg-orange px-2 text-sm font-semibold text-[#2b1500]"
                            style={{
                              left: `${((start - opens) / span) * 100}%`,
                              width: `calc(${((end - start) / span) * 100}% - 2px)`,
                            }}
                          >
                            <span className="tabular-nums">
                              {reservation.start}
                              <span className="sr-only"> a {reservation.end}</span>
                            </span>
                            <span className="flex items-center gap-0.5 tabular-nums">
                              <Users className="size-3.5" aria-hidden />
                              {reservation.party_size}
                              <span className="sr-only"> personas</span>
                            </span>
                          </motion.div>
                        )
                      })}
                  </AnimatePresence>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
