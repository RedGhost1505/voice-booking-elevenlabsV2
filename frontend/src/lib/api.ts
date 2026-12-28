export type CalendarData = {
  today: string
  date: string
  opens: string
  closes: string
  week: { date: string; count: number }[]
  tables: { id: number; name: string; capacity: number }[]
  reservations: {
    id: number
    table_id: number
    party_size: number
    start: string
    end: string
  }[]
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body?.error ?? "No se pudo conectar con el servidor.")
  return body as T
}

export function getCalendar(date: string | null, signal: AbortSignal) {
  return request<CalendarData>(`/api/calendar${date ? `?date=${date}` : ""}`, { signal })
}

export const startAgentSession = () =>
  request<{ signed_url: string; now: string }>("/api/agent/session", { method: "POST" })
