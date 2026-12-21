import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Mesh, PerspectiveCamera } from 'three'
import { carKind } from './DrivingCar'
import { BananaCar } from '../models/BananaCar'
import { CamaroCar } from '../models/CamaroCar'
import { Car } from '../models/Car'
import { LamboCar } from '../models/LamboCar'
import { MazdaCar } from '../models/MazdaCar'
import { RangeRover } from '../models/RangeRover'
import { RetroCar } from '../models/RetroCar'

const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function WinnerModel({ lane }: { lane: number }) {
  const kind = carKind(lane)
  if (kind === 'banana') return <BananaCar />
  if (kind === 'lambo') return <LamboCar />
  if (kind === 'camaro') return <CamaroCar />
  if (kind === 'rover') return <RangeRover />
  if (kind === 'mazda') return <MazdaCar />
  if (kind === 'retro') return <RetroCar />
  return <Car scale={0.7} rotation={[0, Math.PI, 0]} />
}

export function WinnerStage({ lane }: { lane: number }) {
  const car = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const spin = useRef(REDUCE_MOTION ? 0.6 : 0)
  const started = useRef<number | null>(null)

  useFrame((state, delta) => {
    if (started.current === null) started.current = state.clock.elapsedTime
    const elapsed = state.clock.elapsedTime - started.current
    const intro = Math.min(1, elapsed / 1.15)
    const eased = intro * intro * (3 - 2 * intro)
    if (!REDUCE_MOTION) spin.current += delta * (0.18 + eased * 0.72)

    const cam = state.camera as PerspectiveCamera
    const aspect = state.size.width / Math.max(1, state.size.height)
    const fov = 32
    const distance = 12.5
    cam.fov = fov
    cam.position.set(0, 1.7, distance)
    cam.lookAt(0, 0.85, 0)
    cam.updateProjectionMatrix()

    const visibleHeight = 2 * Math.tan((fov * Math.PI) / 360) * distance
    const visibleWidth = visibleHeight * aspect
    // Длинная сторона кузова должна влезать и в фас, и в профиль.
    const fit = Math.min((visibleWidth * 0.88) / 7, (visibleHeight * 0.62) / 7)
    const scale = fit * (0.42 + eased * 0.58)

    if (car.current) {
      car.current.rotation.y = spin.current
      car.current.scale.setScalar(scale)
    }
    if (shadow.current) shadow.current.scale.setScalar(scale)
  })

  return (
    <>
      <ambientLight intensity={0.7} />
      <hemisphereLight intensity={0.45} groundColor="#1a1e27" />
      <directionalLight position={[6, 10, 8]} intensity={2.2} />
      <directionalLight position={[-6, 4, -3]} intensity={0.6} color="#9ecbff" />
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[3.4, 48]} />
        <meshBasicMaterial color="#232833" />
      </mesh>
      <group ref={car}>
        <WinnerModel lane={lane} />
      </group>
    </>
  )
}
