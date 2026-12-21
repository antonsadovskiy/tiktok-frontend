import { LANE_COUNT } from '../constants/road'

export function HostLanePick({
  hostLane,
  onPick,
}: {
  hostLane: number | null
  onPick: (lane: number) => void
}) {
  const picked = hostLane !== null

  return (
    <div className="flex justify-center px-3">
      <div className="rounded-3xl bg-black/70 px-4 py-3 text-center shadow-xl">
        <p className="text-xs font-semibold tracking-wide text-white/80 uppercase">
          {picked ? `Вы на полосе ${hostLane + 1}` : 'Ваша полоса'}
        </p>
        <div className="mt-2 flex justify-center gap-1.5">
          {Array.from({ length: LANE_COUNT }, (_, lane) => {
            const selected = hostLane === lane
            return (
              <button
                key={lane}
                type="button"
                disabled={picked}
                aria-pressed={selected}
                aria-label={`Полоса ${lane + 1}`}
                onClick={() => onPick(lane)}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold shadow ${
                  selected
                    ? 'bg-amber-300 text-slate-900'
                    : 'bg-white text-slate-900 disabled:opacity-40'
                }`}
              >
                {lane + 1}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
