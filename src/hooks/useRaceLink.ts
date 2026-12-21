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

export type RacePhase = 'waiting' | 'starting' | 'racing' | 'results'

export type RaceLobby = {
  phase: RacePhase
  players: number
  waitUntil: number | null
  minPlayers: number
  hostLane: number | null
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
  | ({ type: 'lobby' } & RaceLobby)
  | { type: 'start' }

const IDLE_STATUS: TikTokStatus = {
  state: 'idle',
  username: '',
  roomId: '',
  error: '',
}

const IDLE_LOBBY: RaceLobby = {
  phase: 'waiting',
  players: 0,
  waitUntil: null,
  minPlayers: 2,
  hostLane: null,
}

function raceSocketUrl() {
  const backend = import.meta.env.VITE_BACKEND_URL?.trim()
  if (backend) {
    const url = new URL(backend)
    const protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${protocol}//${url.host}/race`
  }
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
  const [lobby, setLobby] = useState<RaceLobby>(IDLE_LOBBY)
  const [startId, setStartId] = useState(0)
  const boostId = useRef(0)
  const socketRef = useRef<WebSocket | null>(null)

  const send = (
    type: 'racing' | 'finished' | 'dev-start' | 'host-join',
    extra?: { lane: number },
  ) => {
    const socket = socketRef.current
    if (!socket || socket.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify({ type, ...extra }))
  }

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
      socketRef.current = socket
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
        if (message.type === 'lobby') {
          setLobby({
            phase: message.phase,
            players: message.players,
            waitUntil: message.waitUntil,
            minPlayers: message.minPlayers,
            hostLane: message.hostLane ?? null,
          })
          if (message.phase === 'waiting' && message.players === 0) {
            setFeed([])
          }
          return
        }
        if (message.type === 'start') {
          setStartId((current) => current + 1)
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
        if (socketRef.current === socket) socketRef.current = null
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

  return {
    socketState,
    tiktok,
    feed,
    lastBoost,
    lobby,
    startId,
    sendRacing: () => send('racing'),
    sendFinished: () => send('finished'),
    sendDevStart: () => send('dev-start'),
    sendHostJoin: (lane: number) => send('host-join', { lane }),
  }
}
