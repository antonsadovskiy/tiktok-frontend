import { useEffect, useState } from 'react'
import type { RaceLobby } from '../hooks/useRaceLink'

function secondsLeft(waitUntil: number | null, now: number) {
  if (waitUntil === null) return null
  return Math.max(0, Math.ceil((waitUntil - now) / 1000))
}

export function LobbyWait({ lobby }: { lobby: RaceLobby }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (lobby.waitUntil === null) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [lobby.waitUntil])

  const left = secondsLeft(lobby.waitUntil, now)
  const title = left !== null ? 'Гонка скоро начнётся' : 'Ждём розу'

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-3xl bg-black/70 px-8 py-6 text-center shadow-xl">
        <p className="text-sm font-semibold tracking-wide text-white/80 uppercase">
          {title}
        </p>
        {left !== null ? (
          <p key={left} className="lobby-wait-num mt-2">
            {left}
          </p>
        ) : (
          <p className="mt-3 text-lg font-semibold text-white">
            Подарите розу, чтобы запустить отсчёт
          </p>
        )}
        <p className="mt-2 text-sm font-medium text-white/85">
          Игроков: {lobby.players}
        </p>
      </div>
    </div>
  )
}
