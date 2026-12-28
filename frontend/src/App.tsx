import { ConversationProvider } from "@elevenlabs/react"
import { useState } from "react"
import { Calendar } from "@/components/Calendar"
import { VoicePanel } from "@/components/VoicePanel"
import { useCalendar } from "@/lib/useCalendar"

export default function App() {
  const [date, setDate] = useState<string | null>(null)
  const { data, offline } = useCalendar(date)

  return (
    <ConversationProvider>
      <div className="mx-auto flex min-h-screen max-w-[1500px] flex-col gap-4 p-3 sm:p-5 lg:h-screen lg:min-h-[700px]">
        <header className="flex flex-wrap items-baseline justify-between gap-x-6 px-2">
          <h1 className="text-3xl font-extrabold tracking-tight">Casa Naranjo</h1>
          <p className="text-leaf-muted">Lunes a domingo, de 8:00 a 18:00</p>
        </header>
        <main className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[380px_minmax(0,1fr)]">
          <VoicePanel onShowDate={setDate} />
          <Calendar data={data} offline={offline} onSelect={setDate} />
        </main>
      </div>
    </ConversationProvider>
  )
}
