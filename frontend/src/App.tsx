import { ConversationProvider } from "@elevenlabs/react"
import { useEffect, useState } from "react"
import { Calendar } from "@/components/Calendar"
import { LanguageSwitch } from "@/components/LanguageSwitch"
import { VoicePanel } from "@/components/VoicePanel"
import { LanguageContext, savedLanguage, saveLanguage, texts } from "@/lib/i18n"
import { useCalendar } from "@/lib/useCalendar"

export default function App() {
  const [date, setDate] = useState<string | null>(null)
  const [language, setLanguage] = useState(savedLanguage)
  const { data, offline } = useCalendar(date)
  const t = texts[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.title = t.pageTitle
    saveLanguage(language)
  }, [language, t])

  return (
    <LanguageContext.Provider value={language}>
      <ConversationProvider>
        <div className="mx-auto flex min-h-screen max-w-[1500px] flex-col gap-4 p-3 sm:p-5 lg:h-screen lg:min-h-[700px]">
          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2">
            <h1 className="text-3xl font-extrabold tracking-tight">RedGhost Coffee Shop</h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="text-leaf-muted">{t.hours}</p>
              <LanguageSwitch onChange={setLanguage} />
            </div>
          </header>
          <main className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[380px_minmax(0,1fr)]">
            <VoicePanel onShowDate={setDate} />
            <Calendar data={data} offline={offline} onSelect={setDate} />
          </main>
        </div>
      </ConversationProvider>
    </LanguageContext.Provider>
  )
}
