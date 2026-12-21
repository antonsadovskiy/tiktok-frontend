export const LANE_COUNT = 7
export const LANE_WIDTH = 4.5
export const ROAD_LENGTH = 220
export const ROAD_HALF = ROAD_LENGTH / 2
export const RACE_MS = 30_000
/** Пунктир: шаг, чтобы прокрутка зацикливалась без шва */
export const DASH_COUNT = 50
export const DASH_GAP = ROAD_LENGTH / DASH_COUNT
/** Скорость разметки, пока машина стоит на месте */
export const SCROLL_SPEED = 58
/** Доля заезда, после которой дорога встаёт и машина едет к финишу */
export const APPROACH_AT = 0.84
export const ROAD_WIDTH = LANE_COUNT * LANE_WIDTH
/** Запас по краям, чтобы жёлтые линии не резались кадром */
export const ROAD_VIEW_PADDING = 3

/** X-центры полос: 0 … 6. На экране слева положительный X — камера смотрит вдоль +Z. */
export function laneX(laneIndex: number): number {
  const clamped = Math.max(0, Math.min(LANE_COUNT - 1, laneIndex))
  const centerOffset = (LANE_COUNT - 1) / 2
  return (clamped - centerOffset) * LANE_WIDTH
}
