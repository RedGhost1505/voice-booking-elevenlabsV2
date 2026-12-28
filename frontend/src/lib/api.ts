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
    name: string
    party_size: number
    start: string
    end: string
  }[]
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`)
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new ApiError(response.status)
  return (await response.json()) as T
}

export function getCalendar(date: string | null, signal: AbortSignal) {
  return request<CalendarData>(`/api/calendar${date ? `?date=${date}` : ""}`, { signal })
}

export const startAgentSession = () =>
  request<{ signed_url: string; now: string }>("/api/agent/session", { method: "POST" })
