import { createContext, useContext } from "react"

export type Language = "en" | "es"

const en = {
  pageTitle: "RedGhost Coffee Shop · Voice reservations",
  hours: "Monday to Sunday, 8:00 AM to 6:00 PM",
  language: "Language",
  welcome: "Welcome, please fill the next form so we can talk about your reservation",
  talk: "Please talk to our assistant to make your reservation",
  name: "Name",
  phone: "Phone",
  countryCode: "Country code",
  start: "Talk to the assistant",
  hangUp: "Hang up",
  transcript: "Transcript",
  you: "You: ",
  assistant: "Assistant: ",
  notice:
    "This is a demo of a fictional café. Use made-up details: your first name and party size appear on the calendar, which is public. Your phone number is never shown.",
  ball: {
    connecting: "Connecting…",
    assistant: "The assistant is speaking",
    user: "You are speaking",
    listening: "I'm listening",
  },
  errors: {
    phone: (min: number) => `Enter your full phone number (at least ${min} digits).`,
    microphone: "We need your microphone. Allow it in your browser permissions.",
    dropped: "The call was interrupted. Please try again.",
    limit: "The demo has reached its call limit. Please try again later.",
    notConfigured: "The voice assistant is not set up yet.",
    failed: "The call could not be started. Please try again.",
  },
  calendar: {
    loading: "Loading the calendar…",
    loadFailed: "The calendar could not be loaded. Retrying…",
    offline: "Offline. Retrying…",
    live: "Updates automatically",
    previousWeek: "Previous week",
    nextWeek: "Next week",
    grid: "Tables and times",
    table: (id: number) => `Table ${id}`,
    seats: (count: number) => `${count} seats`,
    reservations: (count: number) =>
      count === 0 ? "No reservations" : count === 1 ? "1 reservation" : `${count} reservations`,
    people: (count: number) => (count === 1 ? "1 person" : `${count} people`),
    between: (start: string, end: string) => `from ${start} to ${end}`,
  },
}

const es: typeof en = {
  pageTitle: "RedGhost Coffee Shop · Reservas por voz",
  hours: "Lunes a domingo, de 8:00 a 18:00",
  language: "Idioma",
  welcome: "Bienvenido, llena el siguiente formulario para hablar sobre tu reserva",
  talk: "Habla con nuestra asistente para hacer tu reserva",
  name: "Nombre",
  phone: "Teléfono",
  countryCode: "Código de país",
  start: "Hablar con la asistente",
  hangUp: "Colgar",
  transcript: "Transcripción",
  you: "Tú: ",
  assistant: "Asistente: ",
  notice:
    "Es una demo de un café ficticio. Usa datos inventados: tu primer nombre y el número de personas se ven en el calendario, que es público. Tu teléfono nunca se muestra.",
  ball: {
    connecting: "Conectando…",
    assistant: "La asistente está hablando",
    user: "Estás hablando",
    listening: "Te escucho",
  },
  errors: {
    phone: (min) => `Escribe tu teléfono completo (mínimo ${min} dígitos).`,
    microphone: "Necesitamos tu micrófono. Actívalo en los permisos del navegador.",
    dropped: "Se cortó la llamada. Intenta de nuevo.",
    limit: "Se alcanzó el límite de llamadas de la demo. Intenta más tarde.",
    notConfigured: "La asistente de voz todavía no está configurada.",
    failed: "No se pudo iniciar la llamada. Intenta de nuevo.",
  },
  calendar: {
    loading: "Cargando el calendario…",
    loadFailed: "No se pudo cargar el calendario. Reintentando…",
    offline: "Sin conexión. Reintentando…",
    live: "Se actualiza solo",
    previousWeek: "Semana anterior",
    nextWeek: "Semana siguiente",
    grid: "Mesas y horarios",
    table: (id) => `Mesa ${id}`,
    seats: (count) => `${count} lugares`,
    reservations: (count) =>
      count === 0 ? "Sin reservas" : count === 1 ? "1 reserva" : `${count} reservas`,
    people: (count) => (count === 1 ? "1 persona" : `${count} personas`),
    between: (start, end) => `de ${start} a ${end}`,
  },
}

export const texts = { en, es }

const STORAGE_KEY = "language"

export function savedLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === "es" ? "es" : "en"
  } catch {
    return "en" // Navegador sin almacenamiento local.
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Sin almacenamiento, el idioma dura lo que la visita.
  }
}

export const LanguageContext = createContext<Language>("en")

export function useTexts() {
  const language = useContext(LanguageContext)
  return { language, t: texts[language] }
}
