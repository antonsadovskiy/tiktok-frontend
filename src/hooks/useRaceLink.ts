import { useEffect, useRef, useState } from 'react'

export type TikTokLinkState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'waiting'
  | 'error'

export type TikTokStatus = {
  state: TikTokLinkState
  username: string
  roomId: string
  error: string
}

export type RaceBoost = {
  id: number
  lane: number
  delta: number
  source: 'like' | 'gift'
  user: string
  giftName?: string
}

type RaceMessage =
  | { type: 'status'; tiktok: TikTokStatus }
  | { type: 'join'; lane: number; user: string }
  | {
      type: 'boost'
      lane: number
      delta: number
      source: 'like' | 'gift'
      user: string
      giftName?: string
    }

const IDLE_STATUS: TikTokStatus = {
  state: 'idle',
  username: '',
  roomId: '',
  error: '',
}

function raceSocketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/race`
}

export function useRaceLink() {
  const [socketState, setSocketState] = useState<'connecting' | 'open' | 'closed'>(
    'connecting',
  )
  const [tiktok, setTiktok] = useState<TikTokStatus>(IDLE_STATUS)
  const [feed, setFeed] = useState<string[]>([])
  const [lastBoost, setLastBoost] = useState<RaceBoost | null>(null)
  const boostId = useRef(0)

  useEffect(() => {
    let closed = false
    let socket: WebSocket | null = null
    let retry = 0
    let timer = 0

    const pushFeed = (line: string) => {
      setFeed((current) => [line, ...current].slice(0, 4))
    }

    const connect = () => {
      if (closed) return
      setSocketState('connecting')
      socket = new WebSocket(raceSocketUrl())
      socket.onopen = () => {
        retry = 0
        setSocketState('open')
      }
      socket.onmessage = (event) => {
        let message: RaceMessage
        try {
          message = JSON.parse(String(event.data)) as RaceMessage
        } catch {
          return
        }
        if (message.type === 'status') {
          setTiktok(message.tiktok)
          return
        }
        if (message.type === 'join') {
          pushFeed(`${message.user} → полоса ${message.lane + 1}`)
          return
        }
        if (message.type === 'boost') {
          boostId.current += 1
          setLastBoost({ ...message, id: boostId.current })
          const gift = message.giftName ? ` ${message.giftName}` : ''
          pushFeed(
            `${message.user}${gift} +${message.delta} полоса ${message.lane + 1}`,
          )
        }
      }
      socket.onclose = () => {
        if (closed) return
        setSocketState('closed')
        retry += 1
        timer = window.setTimeout(connect, Math.min(8000, 500 * retry))
      }
    }

    connect()
    return () => {
      closed = true
      window.clearTimeout(timer)
      socket?.close()
    }
  }, [])

  return { socketState, tiktok, feed, lastBoost }
}
