import { LANE_COUNT } from '../constants/road'

export function HostLanePick({ onPick }: { onPick: (lane: number) => void }) {
  return (
    <div className="flex justify-center px-3">
      <div className="rounded-3xl bg-black/70 px-4 py-3 text-center shadow-xl">
        <p className="text-xs font-semibold tracking-wide text-white/80 uppercase">
          Ваша полоса
        </p>
        <div className="mt-2 flex justify-center gap-1.5">
          {Array.from({ length: LANE_COUNT }, (_, lane) => (
            <button
              key={lane}
              type="button"
              aria-label={`Полоса ${lane + 1}`}
              onClick={() => onPick(lane)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-900 shadow"
            >
              {lane + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
