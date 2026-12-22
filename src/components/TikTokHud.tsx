import type { TikTokStatus } from '../hooks/useRaceLink'

const STATE_LABEL: Record<TikTokStatus['state'], string> = {
  idle: 'TikTok не подключён',
  connecting: 'Подключаемся к TikTok',
  connected: 'TikTok в эфире',
  waiting: 'Ждём эфир',
  error: 'Ошибка TikTok',
}

export function TikTokHud({
  socketState,
  tiktok,
  feed,
}: {
  socketState: 'connecting' | 'open' | 'closed'
  tiktok: TikTokStatus
  feed: string[]
}) {
  const live = socketState === 'open' && tiktok.state === 'connected'
  const label =
    socketState !== 'open'
      ? 'Нет связи с сервером гонки'
      : STATE_LABEL[tiktok.state]

  return (
    <div className="pointer-events-none flex flex-col items-center gap-2 px-3">
      <div className="rounded-2xl bg-black/70 px-4 py-2 text-center shadow">
        <div className="text-xs font-semibold text-white">
          <span
            className={`mr-2 inline-block h-2 w-2 rounded-full ${
              live ? 'bg-emerald-400' : 'bg-amber-300'
            }`}
          />
          {label}
          {tiktok.username ? ` · @${tiktok.username}` : ''}
        </div>
        <p className="mt-1 text-[11px] font-medium text-white/90">
          В чате напишите 1–7, чтобы выбрать полосу. Автор стрима выбирает
          полосу кнопками на экране. Поменять выбор уже нельзя. Роза запускает
          15 секунд до старта. Лайки и подарки ускоряют выбранную полосу.
        </p>
        {tiktok.error && socketState === 'open' ? (
          <p className="mt-1 text-[11px] text-amber-100">{tiktok.error}</p>
        ) : null}
        {feed.length > 0 ? (
          <ul className="mt-1 w-full max-w-md space-y-1 text-[11px] text-white/90">
            {feed.map((line, index) => (
              <li key={`${line}-${index}`} className="truncate">
                {line}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
