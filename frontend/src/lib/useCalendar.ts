import { useEffect, useState } from "react"
import { getCalendar, type CalendarData } from "./api"

const REFRESH_MS = 3000

/** Vuelve a pedir el calendario cada 3 segundos mientras la pestaña está visible. */
export function useCalendar(date: string | null) {
  const [data, setData] = useState<CalendarData | null>(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined

    async function load() {
      window.clearTimeout(timer)
      if (!document.hidden) {
        try {
          const next = await getCalendar(date, controller.signal)
          if (controller.signal.aborted) return
          setData(next)
          setOffline(false)
        } catch {
          if (controller.signal.aborted) return
          setOffline(true)
        }
      }
      window.clearTimeout(timer)
      timer = window.setTimeout(load, REFRESH_MS)
    }

    const onVisible = () => {
      if (!document.hidden) void load()
    }
    void load()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [date])

  return { data, offline }
}
