import type { Language } from "./i18n"

// Las fechas viajan como "AAAA-MM-DD". Se operan en UTC para que la zona
// horaria de quien visita la página no las mueva de día.
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`)

export const isIsoDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value).getTime())

export function addDays(iso: string, days: number) {
  const date = parse(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function format(iso: string, language: Language, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(language === "es" ? "es-MX" : "en-US", { ...options, timeZone: "UTC" }).format(parse(iso))
}

export function toMinutes(time: string) {
  const [hours = 0, minutes = 0] = time.split(":").map(Number)
  return hours * 60 + minutes
}
