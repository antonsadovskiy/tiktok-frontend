import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import type { Group, Mesh, MeshBasicMaterial, PerspectiveCamera } from 'three'
import { DrivingCar } from './components/DrivingCar'
import { FinishLine } from './components/FinishLine'
import { Road } from './components/Road'
import { HostLanePick } from './components/HostLanePick'
import { LobbyWait } from './components/LobbyWait'
import { TikTokHud } from './components/TikTokHud'
import { WinnerStage } from './components/WinnerStage'
import { useRaceLink } from './hooks/useRaceLink'
import {
  APPROACH_AT,
  DASH_GAP,
  LANE_COUNT,
  LANE_WIDTH,
  laneX,
  RACE_MS,
  ROAD_WIDTH,
  SCROLL_SPEED,
} from './constants/road'
/** Финиш у нижнего края. Пока скорости равны, машины держатся на одной линии. */
const FINISH_NDC_Y = -0.9
const HOLD_NDC_Y = 0.12
/** Выше этой линии отстающая машина не уходит — остаётся видимой */
const TOP_NDC_Y = 0.72
const SPEED_STEP = 10

/** Высокая камера: сверху, с лёгким наклоном вдоль трассы. */
const CAM_HEIGHT = 58
const CAM_Z = -12
const LOOK_Z = 14
const CAM_FOV = 32
const ROAD_FIT = 0.9
const ROAD_EDGE = ROAD_WIDTH / 2 + 2

const fitPoint = new THREE.Vector3()

function fitRoadFov(cam: PerspectiveCamera, aspect: number) {
  cam.aspect = aspect
  let fov = CAM_FOV
  for (let i = 0; i < 8; i++) {
    cam.fov = fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const finish = groundAt(cam, FINISH_NDC_Y)
    const hold = groundAt(cam, HOLD_NDC_Y)
    fitPoint.set(-ROAD_EDGE, 1.2, finish.z).project(cam)
    const finishLeft = Math.abs(fitPoint.x)
    fitPoint.set(ROAD_EDGE, 1.2, finish.z).project(cam)
    const finishRight = Math.abs(fitPoint.x)
    fitPoint.set(-ROAD_EDGE, 1.2, hold.z).project(cam)
    const holdLeft = Math.abs(fitPoint.x)
    fitPoint.set(ROAD_EDGE, 1.2, hold.z).project(cam)
    const holdRight = Math.abs(fitPoint.x)
    const half = Math.max(finishLeft, finishRight, holdLeft, holdRight)
    if (half < 0.001) break
    fov = Math.min(72, Math.max(16, fov * (half / ROAD_FIT)))
  }
  cam.fov = fov
}

const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const nearPoint = new THREE.Vector3()
const farPoint = new THREE.Vector3()
const ray = new THREE.Ray()
const fitBox = new THREE.Box3()
const badgePoint = new THREE.Vector3()
/** Ближе этого зазора машины делят одно место и не мигают номерами. */
const PLACE_TIE = 0.08
/** Совпадает с /sounds/start.mp3: гудки на 0, 1 и 2 с, старт гонки на 3 с. */
const COUNTDOWN_STEP_MS = 1000
const COUNTDOWN_FROM = 3
const START_SOUND = '/sounds/start.mp3'
const BOOST_SOUND = '/sounds/increase-speed.mp3'
const BRAKE_SOUND = '/sounds/decrease-speed.mp3'
/** Последняя секунда зачётного времени растягивается, темп падает с 1 до 0.38. */
const FINAL_STRETCH_MS = 1000
const FINAL_SLOW = 0.62

function raceClock(wallMs: number) {
  const slowStart = RACE_MS - FINAL_STRETCH_MS
  if (wallMs <= slowStart) return { raceMs: wallMs, scale: 1 }
  const into = (wallMs - slowStart) / 1000
  const covered = (1 - Math.exp(-FINAL_SLOW * into)) / FINAL_SLOW
  if (covered >= 1) return { raceMs: RACE_MS, scale: 1 - FINAL_SLOW }
  return {
    raceMs: slowStart + FINAL_STRETCH_MS * covered,
    scale: 1 - FINAL_SLOW * covered,
  }
}

function groundAt(camera: THREE.Camera, ndcY: number) {
  nearPoint.set(0, ndcY, -1).unproject(camera)
  farPoint.set(0, ndcY, 1).unproject(camera)
  ray.set(nearPoint, farPoint.sub(nearPoint).normalize())
  const hit = new THREE.Vector3()
  ray.intersectPlane(ground, hit)
  return hit
}

type Phase = 'idle' | 'countdown' | 'run' | 'done'

function updatePlaces(distances: number[], places: number[]) {
  const order = distances
    .map((value, lane) => ({ lane, value }))
    .sort((a, b) => b.value - a.value)
  let rank = 1
  order.forEach((item, index) => {
    if (index > 0 && order[index - 1].value - item.value > PLACE_TIE) rank += 1
    places[item.lane] = rank
  })
}

function Race({
  phaseRef,
  startedAt,
  speedsRef,
  badgesRef,
  controlsRef,
  onDone,
}: {
  phaseRef: RefObject<Phase>
  startedAt: RefObject<number>
  speedsRef: RefObject<number[]>
  badgesRef: RefObject<Array<HTMLSpanElement | null>>
  controlsRef: RefObject<Array<HTMLDivElement | null>>
  onDone: (lanes: number[]) => void
}) {
  const carRefs = useRef<Array<Group | null>>([])
  const finishRef = useRef<Group>(null)
  const dashesRef = useRef<Group>(null)
  const noses = useRef<number[]>(Array.from({ length: LANE_COUNT }, () => 3.5))
  const noseReady = useRef<boolean[]>(Array.from({ length: LANE_COUNT }, () => false))
  const scroll = useRef(0)
  /** Пройденный путь каждой машины. Впереди та, у кого он больше. */
  const distance = useRef<number[]>(Array.from({ length: LANE_COUNT }, () => 0))
  const places = useRef<number[]>(Array.from({ length: LANE_COUNT }, () => 1))
  const prevDistance = useRef<number[]>(Array.from({ length: LANE_COUNT }, () => 0))
  const overtake = useRef(Array.from({ length: 3 }, () => ({ life: 0, x: 0, z: 0 })))
  const overtakeMeshes = useRef<Array<Mesh | null>>([])
  const laneGlow = useRef<Mesh>(null)
  const finishFlash = useRef<Mesh>(null)
  const finishBurst = useRef(0)
  const finishFlashed = useRef(false)
  const shake = useRef(0)
  const shakeClock = useRef(0)
  const doneSent = useRef(false)
  const { camera, size } = useThree()

  useFrame((_, delta) => {
    const cam = camera as PerspectiveCamera
    const step = Math.min(delta, 0.05)
    shake.current = Math.max(0, shake.current - step * 2.5)
    shakeClock.current += step
    cam.position.set(
      Math.sin(shakeClock.current * 58) * shake.current * 0.32,
      CAM_HEIGHT,
      CAM_Z,
    )
    cam.up.set(0, 1, 0)
    cam.lookAt(0, 0, LOOK_Z)
    cam.near = 0.1
    cam.far = 400
    fitRoadFov(cam, size.width / Math.max(1, size.height))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()

    const finish = groundAt(cam, FINISH_NDC_Y)
    const hold = groundAt(cam, HOLD_NDC_Y)
    const top = groundAt(cam, TOP_NDC_Y)
    finishRef.current?.position.set(0, 0.08, finish.z)

    let progress = 0
    let timeScale = 1
    if (phaseRef.current === 'run') {
      const clock = raceClock(performance.now() - startedAt.current)
      progress = Math.min(1, clock.raceMs / RACE_MS)
      timeScale = clock.scale
      if (progress >= 1 && !doneSent.current) {
        doneSent.current = true
        onDone(winnerLanes(distance.current))
      }
    } else if (phaseRef.current === 'done') {
      progress = 1
    }

    const speeds = speedsRef.current
    let leaderSpeed = 0
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      if (speeds[lane] > leaderSpeed) leaderSpeed = speeds[lane]
    }

    // Дорога едет со скоростью лидера, поэтому именно он стоит на месте.
    const roadMoving = phaseRef.current === 'run' && progress < APPROACH_AT
    if (roadMoving) scroll.current += leaderSpeed * delta * timeScale
    if (dashesRef.current) {
      dashesRef.current.position.z = scroll.current % DASH_GAP
    }

    const lead = carRefs.current.find((car) => car !== null)
    if (!lead) return

    const racing = phaseRef.current === 'run' && progress < 1
    const approach =
      progress <= APPROACH_AT ? 0 : (progress - APPROACH_AT) / (1 - APPROACH_AT)
    const eased = approach * approach * (3 - 2 * approach)
    const anchor = THREE.MathUtils.lerp(hold.z, finish.z, eased)

    if (racing) {
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        distance.current[lane] += speeds[lane] * delta * timeScale
      }
    }

    let leaderDistance = 0
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      if (distance.current[lane] > leaderDistance) leaderDistance = distance.current[lane]
    }

    const maxBehind = Math.max(0, top.z - anchor)
    carRefs.current.forEach((car, lane) => {
      if (!car) return
      if (!noseReady.current[lane]) {
        car.updateWorldMatrix(true, true)
        fitBox.setFromObject(car)
        const nose = car.position.z - fitBox.min.z
        if (!fitBox.isEmpty() && nose > 0.4) {
          noses.current[lane] = nose
          noseReady.current[lane] = true
        }
      }
      let behind = leaderDistance - distance.current[lane]
      if (behind > maxBehind) {
        behind = maxBehind
        distance.current[lane] = leaderDistance - maxBehind
      }
      car.position.x = laneX(lane)
      car.position.z = anchor + behind + noses.current[lane] * eased
    })

    if (phaseRef.current === 'run' && progress < 1) {
      const passed: { gap: number; a: number; b: number }[] = []
      for (let a = 0; a < LANE_COUNT; a++) {
        for (let b = 0; b < LANE_COUNT; b++) {
          if (a === b) continue
          const beforeA = prevDistance.current[a]
          const beforeB = prevDistance.current[b]
          if (
            beforeA <= beforeB - PLACE_TIE &&
            distance.current[a] >= distance.current[b] + PLACE_TIE
          ) {
            passed.push({ gap: beforeB - beforeA, a, b })
          }
        }
      }
      passed.sort((left, right) => left.gap - right.gap)
      passed.slice(0, overtake.current.length).forEach((event, index) => {
        const ahead = carRefs.current[event.a]
        const behind = carRefs.current[event.b]
        if (!ahead || !behind) return
        const burst = overtake.current[index]
        burst.life = 1
        burst.x = (ahead.position.x + behind.position.x) / 2
        burst.z = (ahead.position.z + behind.position.z) / 2
        shake.current = 1
      })
    }
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      prevDistance.current[lane] = distance.current[lane]
    }

    overtake.current.forEach((burst, index) => {
      const mesh = overtakeMeshes.current[index]
      if (!mesh) return
      burst.life = Math.max(0, burst.life - step * 1.35)
      mesh.visible = burst.life > 0.04
      mesh.position.set(burst.x, 0.35, burst.z)
      mesh.scale.setScalar(0.7 + (1 - burst.life) * 2.2)
      const material = mesh.material as MeshBasicMaterial
      material.opacity = burst.life * 0.95
    })

    let leaderLane = 0
    let secondDistance = 0
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      if (distance.current[lane] > distance.current[leaderLane]) {
        secondDistance = distance.current[leaderLane]
        leaderLane = lane
      } else if (lane !== leaderLane && distance.current[lane] > secondDistance) {
        secondDistance = distance.current[lane]
      }
    }
    if (laneGlow.current) {
      const ahead = distance.current[leaderLane] - secondDistance > PLACE_TIE
      const show = ahead && (phaseRef.current === 'run' || phaseRef.current === 'done')
      const span = Math.max(10, top.z - finish.z)
      laneGlow.current.visible = show
      laneGlow.current.position.set(laneX(leaderLane), 0.05, (top.z + finish.z) / 2)
      laneGlow.current.scale.y = span
      const material = laneGlow.current.material as MeshBasicMaterial
      material.opacity = show ? 0.32 + shake.current * 0.4 : 0
    }

    if (progress >= 1 && !finishFlashed.current) {
      finishFlashed.current = true
      finishBurst.current = 1
    }
    finishBurst.current = Math.max(0, finishBurst.current - step * 0.55)
    if (finishFlash.current) {
      const burst = Math.sin(finishBurst.current * Math.PI)
      const flicker = 0.62 + 0.38 * Math.abs(Math.sin(shakeClock.current * 34))
      finishFlash.current.visible = burst > 0.03
      finishFlash.current.position.set(0, 0.22, finish.z)
      const material = finishFlash.current.material as MeshBasicMaterial
      material.opacity = burst * flicker
    }
    cam.position.x = Math.sin(shakeClock.current * 58) * shake.current * 0.32
    cam.updateMatrixWorld()

    updatePlaces(distance.current, places.current)
    const width = size.width
    const height = size.height
    carRefs.current.forEach((car, lane) => {
      const anchorEl = badgesRef.current[lane]
      const badge = anchorEl?.firstElementChild as HTMLElement | null
      if (!car || !anchorEl || !badge) return
      badgePoint.set(0, 3.4, 3.6)
      car.localToWorld(badgePoint)
      badgePoint.project(cam)
      const x = (badgePoint.x * 0.5 + 0.5) * width
      const y = Math.min(
        height - 36,
        Math.max(128, (-badgePoint.y * 0.5 + 0.5) * height),
      )
      anchorEl.style.visibility = 'visible'
      anchorEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      const next = String(places.current[lane])
      if (badge.dataset.place !== next) {
        const hadPlace = Boolean(badge.dataset.place)
        badge.dataset.place = next
        badge.textContent = next
        if (hadPlace) {
          badge.classList.remove('place-pop')
          void badge.offsetWidth
          badge.classList.add('place-pop')
        }
      }
    })
    controlsRef.current.forEach((control, lane) => {
      if (!control) return
      badgePoint.set(laneX(lane), 0.2, top.z)
      badgePoint.project(cam)
      const x = (badgePoint.x * 0.5 + 0.5) * width
      control.style.left = `${x}px`
    })
  })

  return (
    <>
      <Road ref={dashesRef} />
      <mesh
        ref={laneGlow}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        renderOrder={2}
      >
        <planeGeometry args={[LANE_WIDTH - 0.18, 1]} />
        <meshBasicMaterial
          color="#ffe08a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {overtake.current.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            overtakeMeshes.current[index] = mesh
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
          renderOrder={6}
        >
          <circleGeometry args={[1.15, 18]} />
          <meshBasicMaterial
            color="#fff4c4"
            transparent
            opacity={0}
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
      <FinishLine ref={finishRef} />
      <mesh
        ref={finishFlash}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        renderOrder={6}
      >
        <planeGeometry args={[ROAD_WIDTH, 4.2]} />
        <meshBasicMaterial
          color="#fff6c2"
          transparent
          opacity={0}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <Suspense fallback={null}>
        {Array.from({ length: LANE_COUNT }, (_, lane) => (
          <DrivingCar
            key={lane}
            ref={(car) => {
              carRefs.current[lane] = car
            }}
            lane={lane}
            speedsRef={speedsRef}
          />
        ))}
      </Suspense>
    </>
  )
}

function Scene({
  phaseRef,
  startedAt,
  speedsRef,
  badgesRef,
  controlsRef,
  onDone,
}: {
  phaseRef: RefObject<Phase>
  startedAt: RefObject<number>
  speedsRef: RefObject<number[]>
  badgesRef: RefObject<Array<HTMLSpanElement | null>>
  controlsRef: RefObject<Array<HTMLDivElement | null>>
  onDone: (lanes: number[]) => void
}) {
  return (
    <>
      <color attach="background" args={['#7a8fa3']} />
      <ambientLight intensity={0.8} />
      <hemisphereLight intensity={0.4} groundColor="#3d4450" />
      <directionalLight
        castShadow
        position={[8, 30, -12]}
        intensity={1.7}
        shadow-mapSize={[2048, 2048]}
      />
      <Race
        phaseRef={phaseRef}
        startedAt={startedAt}
        speedsRef={speedsRef}
        badgesRef={badgesRef}
        controlsRef={controlsRef}
        onDone={onDone}
      />
    </>
  )
}

const CONFETTI = Array.from({ length: 36 }, (_, index) => ({
  left: `${(index * 47) % 100}%`,
  delay: `${(index % 9) * 0.16}s`,
  duration: `${2.6 + (index % 5) * 0.38}s`,
  drift: `${(index % 2 === 0 ? -1 : 1) * (12 + (index % 6) * 8)}px`,
  size: `${6 + (index % 4) * 3}px`,
  color: ['#f6d36b', '#fff6d6', '#7dd3fc', '#fb7185', '#c4b5fd', '#86efac'][index % 6],
}))

/** Победители — все, кто прошёл не меньше лидера. Одинаковая скорость даёт ничью. */
function winnerLanes(distances: number[]) {
  let best = 0
  for (const value of distances) {
    if (value > best) best = value
  }
  const lanes = distances
    .map((value, lane) => (best - value < 0.5 ? lane : -1))
    .filter((lane) => lane >= 0)
  return lanes.length > 0 ? lanes : [0]
}

function WinnerOverlay({ lanes }: { lanes: number[] }) {
  const everyone = lanes.length === LANE_COUNT
  const name = everyone
    ? 'Финишировали вместе'
    : lanes.map((lane) => `Полоса ${lane + 1}`).join('  ·  ')

  return (
    <div
      className={
        everyone
          ? 'pointer-events-none absolute inset-0 z-20 flex items-center justify-center'
          : 'pointer-events-none absolute inset-0 z-20'
      }
      role="status"
      aria-live="polite"
    >
      {everyone && <div className="winner-backdrop absolute inset-0" />}
      {CONFETTI.map((piece, index) => (
        <span
          key={index}
          className="winner-confetti"
          style={{
            left: piece.left,
            ['--delay' as string]: piece.delay,
            ['--duration' as string]: piece.duration,
            ['--drift' as string]: piece.drift,
            ['--size' as string]: piece.size,
            ['--color' as string]: piece.color,
          }}
        />
      ))}
      <div
        className={
          everyone
            ? 'winner-card relative z-10 px-8 py-7 text-center'
            : 'winner-card winner-card-hero absolute inset-x-0 top-[5%] z-10 px-6 py-3 text-center'
        }
      >
        <div className="winner-glow" aria-hidden />
        <p className="winner-kicker">{everyone ? 'Ничья' : 'Winner'}</p>
        <p className="winner-name">{name}</p>
      </div>
    </div>
  )
}

function changeSpeed(speeds: number[], lane: number, delta: number) {
  const next = speeds.slice()
  next[lane] = Math.max(0, speeds[lane] + delta)
  return next
}

function App() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [count, setCount] = useState<number | null>(null)
  const [winners, setWinners] = useState<number[]>([])
  const [speeds, setSpeeds] = useState(() =>
    Array.from({ length: LANE_COUNT }, () => SCROLL_SPEED),
  )
  const [round, setRound] = useState(0)
  const phaseRef = useRef<Phase>('idle')
  const startedAt = useRef(0)
  const speedsRef = useRef(speeds)
  const badgesRef = useRef<Array<HTMLSpanElement | null>>([])
  const controlsRef = useRef<Array<HTMLDivElement | null>>([])
  const countdownAt = useRef(0)
  const startAudio = useRef<HTMLAudioElement | null>(null)
  const boostAudio = useRef<HTMLAudioElement[]>([])
  const brakeAudio = useRef<HTMLAudioElement[]>([])
  const startedId = useRef(0)
  const raceLink = useRaceLink()
  const linkRef = useRef(raceLink)
  phaseRef.current = phase
  speedsRef.current = speeds

  useEffect(() => {
    linkRef.current = raceLink
  }, [raceLink])

  useEffect(() => {
    const audio = new Audio(START_SOUND)
    audio.preload = 'auto'
    startAudio.current = audio
    const boosts = Array.from({ length: LANE_COUNT }, () => {
      const clip = new Audio(BOOST_SOUND)
      clip.preload = 'auto'
      return clip
    })
    const brakes = Array.from({ length: LANE_COUNT }, () => {
      const clip = new Audio(BRAKE_SOUND)
      clip.preload = 'auto'
      return clip
    })
    boostAudio.current = boosts
    brakeAudio.current = brakes
    return () => {
      audio.pause()
      startAudio.current = null
      boosts.forEach((clip) => clip.pause())
      brakes.forEach((clip) => clip.pause())
      boostAudio.current = []
      brakeAudio.current = []
    }
  }, [])

  useEffect(() => {
    if (phase !== 'countdown') return
    let frame = 0
    const raceAt = COUNTDOWN_FROM * COUNTDOWN_STEP_MS
    const tick = () => {
      const audio = startAudio.current
      const elapsed =
        audio && !audio.paused ? audio.currentTime * 1000 : performance.now() - countdownAt.current
      if (elapsed < raceAt) {
        const next = COUNTDOWN_FROM - Math.floor(elapsed / COUNTDOWN_STEP_MS)
        if (next >= 1) setCount((current) => (current === next ? current : next))
        frame = requestAnimationFrame(tick)
        return
      }
      startedAt.current = performance.now() - (elapsed - raceAt)
      setCount(null)
      setPhase('run')
      linkRef.current.sendRacing()
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  function playLaneClip(clips: HTMLAudioElement[], lane: number) {
    const clip = clips[lane]
    if (!clip) return
    clip.currentTime = 0
    void clip.play()
  }

  function boostLane(lane: number, delta = SPEED_STEP) {
    playLaneClip(boostAudio.current, lane)
    setSpeeds((current) => changeSpeed(current, lane, delta))
  }

  useEffect(() => {
    const boost = raceLink.lastBoost
    if (!boost || phaseRef.current !== 'run') return
    const clip = boostAudio.current[boost.lane]
    if (clip) {
      clip.currentTime = 0
      void clip.play()
    }
    setSpeeds((current) => changeSpeed(current, boost.lane, boost.delta))
  }, [raceLink.lastBoost])

  function brakeLane(lane: number) {
    if (speedsRef.current[lane] <= 0) return
    const next = changeSpeed(speedsRef.current, lane, -SPEED_STEP)
    speedsRef.current = next
    playLaneClip(brakeAudio.current, lane)
    setSpeeds(next)
  }

  function beginCountdown() {
    const audio = startAudio.current ?? new Audio(START_SOUND)
    startAudio.current = audio
    audio.currentTime = 0
    void audio.play()
    countdownAt.current = performance.now()
    setCount(COUNTDOWN_FROM)
    setPhase('countdown')
  }

  function resetRace() {
    const next = Array.from({ length: LANE_COUNT }, () => SCROLL_SPEED)
    speedsRef.current = next
    setSpeeds(next)
    setWinners([])
    setCount(null)
    setPhase('idle')
    setRound((current) => current + 1)
  }

  useEffect(() => {
    if (!raceLink.startId || startedId.current === raceLink.startId) return
    startedId.current = raceLink.startId
    beginCountdown()
  }, [raceLink.startId])

  useEffect(() => {
    if (raceLink.lobby.phase !== 'waiting') return
    if (phaseRef.current === 'idle') return
    resetRace()
  }, [raceLink.lobby.phase])

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-800">
      <Canvas
        className="h-full w-full touch-none"
        shadows
        camera={{
          position: [0, CAM_HEIGHT, CAM_Z],
          fov: 32,
          near: 0.1,
          far: 400,
        }}
      >
        <Scene
          key={round}
          phaseRef={phaseRef}
          startedAt={startedAt}
          speedsRef={speedsRef}
          badgesRef={badgesRef}
          controlsRef={controlsRef}
          onDone={(lanes) => {
            setWinners(lanes)
            setPhase('done')
            linkRef.current.sendFinished()
          }}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 z-[9]" aria-hidden>
        {Array.from({ length: LANE_COUNT }, (_, lane) => (
          <span
            key={lane}
            ref={(el) => {
              badgesRef.current[lane] = el
            }}
            className="absolute top-0 left-0"
            style={{ visibility: 'hidden' }}
          >
            <span className="place-badge" />
          </span>
        ))}
      </div>
      {import.meta.env.DEV_MODE === 'true' && (
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 h-28">
        {speeds.map((speed, lane) => (
          <div
            key={lane}
            ref={(el) => {
              controlsRef.current[lane] = el
            }}
            className="pointer-events-auto absolute flex -translate-x-1/2 flex-col items-center gap-1"
            style={{ left: `${((LANE_COUNT - 1 - lane + 0.5) / LANE_COUNT) * 100}%` }}
          >
            <button
              type="button"
              aria-label={`Полоса ${lane + 1}: быстрее`}
              onClick={() => boostLane(lane)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-semibold text-slate-900 shadow"
            >
              +
            </button>
            <span className="text-xs font-semibold text-white tabular-nums drop-shadow">
              {speed}
            </span>
            <button
              type="button"
              aria-label={`Полоса ${lane + 1}: медленнее`}
              onClick={() => brakeLane(lane)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-semibold text-slate-900 shadow"
            >
              −
            </button>
          </div>
        ))}
      </div>
      )}
      {phase === 'done' && winners.length > 0 && winners.length < LANE_COUNT && (
        <Canvas
          className="pointer-events-none absolute inset-0 z-[15] h-full w-full"
          style={{ position: 'absolute', inset: 0, zIndex: 15, pointerEvents: 'none' }}
          camera={{ position: [0, 3.1, 12.5], fov: 32, near: 0.1, far: 80 }}
          gl={{ alpha: false, antialias: true }}
        >
          <color attach="background" args={['#12151c']} />
          <Suspense fallback={null}>
            <WinnerStage lane={winners[0]} />
          </Suspense>
        </Canvas>
      )}
      {phase === 'done' && <WinnerOverlay lanes={winners} />}
      {phase === 'countdown' && count !== null && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          role="status"
          aria-live="polite"
        >
          <p key={count} className="countdown-num">
            {count}
          </p>
        </div>
      )}
      {phase === 'idle' && <LobbyWait lobby={raceLink.lobby} />}
      {import.meta.env.DEV_MODE === 'true' && phase === 'idle' && (
        <button
          type="button"
          onClick={() => linkRef.current.sendDevStart()}
          className="absolute top-[68%] left-1/2 z-20 -translate-x-1/2 rounded-full bg-white px-10 py-3 text-xl font-semibold text-slate-900 shadow-xl"
        >
          Старт
        </button>
      )}
      <div className="absolute inset-x-0 bottom-16 z-20 flex flex-col items-center gap-2">
        {phase === 'idle' && raceLink.lobby.phase === 'waiting' && (
          <HostLanePick
            hostLane={raceLink.lobby.hostLane}
            onPick={(lane) => linkRef.current.sendHostJoin(lane)}
          />
        )}
        <TikTokHud
          socketState={raceLink.socketState}
          tiktok={raceLink.tiktok}
          feed={raceLink.feed}
        />
      </div>
    </div>
  )
}

export default App
