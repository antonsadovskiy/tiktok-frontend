import { useFrame } from '@react-three/fiber'
import { forwardRef, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { SCROLL_SPEED, laneX } from '../constants/road'
import { BananaCar } from '../models/BananaCar'
import { Car } from '../models/Car'
import { CamaroCar } from '../models/CamaroCar'
import { LamboCar } from '../models/LamboCar'
import { MazdaCar } from '../models/MazdaCar'
import { RangeRover } from '../models/RangeRover'
import { RetroCar } from '../models/RetroCar'

export type CarKind = 'bmw' | 'banana' | 'lambo' | 'camaro' | 'rover' | 'mazda' | 'retro'

/** Слева направо: BMW, Camaro, банан, ламбо, Rover, Mazda, ретро. */
const LANE_CARS: CarKind[] = ['retro', 'mazda', 'rover', 'lambo', 'banana', 'camaro', 'bmw']

export function carKind(lane: number): CarKind {
  return LANE_CARS[lane] ?? 'bmw'
}

const TRAIL: Record<CarKind, { color: string; width: number }> = {
  bmw: { color: '#9fd4ff', width: 0.78 },
  banana: { color: '#ffe14a', width: 1.05 },
  lambo: { color: '#ff5a36', width: 0.92 },
  camaro: { color: '#ff3b3b', width: 0.9 },
  rover: { color: '#e6c27a', width: 1.05 },
  mazda: { color: '#f7f7f7', width: 0.82 },
  retro: { color: '#c084fc', width: 0.9 },
}

type DrivingCarProps = {
  /** Полоса 0–6 — машина не съезжает с неё */
  lane: number
  speedsRef: RefObject<number[]>
}

export const DrivingCar = forwardRef<Group, DrivingCarProps>(function DrivingCar(
  { lane, speedsRef },
  ref,
) {
  const body = useRef<Group>(null)
  const trail = useRef<Mesh>(null)
  const flameOuter = useRef<Mesh>(null)
  const flameCore = useRef<Mesh>(null)
  const clock = useRef(lane * 1.37)
  const boost = useRef(0)
  const blaze = useRef(0)
  const brake = useRef(0)
  const smoke = useRef(0)
  const smokeL = useRef<Mesh>(null)
  const smokeR = useRef<Mesh>(null)
  const smokeC = useRef<Mesh>(null)
  const prevSpeed = useRef(speedsRef.current[lane] ?? SCROLL_SPEED)
  const kind = carKind(lane)
  const trailStyle = TRAIL[kind]

  useFrame((_, delta) => {
    const speed = speedsRef.current[lane] ?? 0
    const previous = prevSpeed.current
    if (speed > previous) {
      boost.current = 1
      blaze.current = 1
    } else if (speed < previous) {
      brake.current = 1
      smoke.current = 1
    }
    prevSpeed.current = speed

    const step = Math.min(delta, 0.05)
    clock.current += step
    boost.current = Math.max(0, boost.current - step * 1.65)
    blaze.current = Math.max(0, blaze.current - step * 1.05)
    brake.current = Math.max(0, brake.current - step * 2.4)
    smoke.current = Math.max(0, smoke.current - step * 0.7)

    const pace = speed / SCROLL_SPEED
    const bounce =
      Math.sin(clock.current * (7.2 + pace * 4.5)) * (0.02 + Math.min(pace, 2.2) * 0.038)
    const hop = Math.sin(boost.current * Math.PI)
    const fire = Math.sin(blaze.current * Math.PI)
    const squat = Math.sin(brake.current * Math.PI)

    if (body.current) {
      body.current.position.y = Math.max(0, bounce + hop * 0.38 - squat * 0.1)
      body.current.position.z = -hop * 0.9 + squat * 0.28
      body.current.rotation.x = pace * -0.03 + hop * 0.32 - squat * 0.38
      body.current.rotation.z = Math.sin(clock.current * 5.2) * 0.02 * Math.min(pace, 1.8)
    }

    const length = 2.4 + Math.min(pace, 2.5) * 4.2 + hop * 4.5
    if (trail.current) {
      trail.current.scale.z = length
      trail.current.position.z = 2.1 + length / 2
      const material = trail.current.material as MeshBasicMaterial
      material.opacity = Math.min(0.95, 0.42 + Math.min(pace, 2) * 0.22 + hop * 0.4)
    }
    const lit = fire > 0.04
    const flicker = 0.84 + Math.sin(clock.current * 48) * 0.16
    const flameLength = (1.6 + fire * 5.2) * flicker
    if (flameOuter.current) {
      flameOuter.current.visible = lit
      flameOuter.current.scale.z = flameLength
      flameOuter.current.scale.x = 0.9 + fire * 0.55
      flameOuter.current.position.z = 3.2 + flameLength / 2
      flameOuter.current.position.x = Math.sin(clock.current * 36) * 0.06 * fire
      const material = flameOuter.current.material as MeshBasicMaterial
      material.opacity = Math.min(0.95, 0.35 + fire * 0.6)
    }
    if (flameCore.current) {
      const coreLength = flameLength * 0.62
      flameCore.current.visible = lit
      flameCore.current.scale.z = coreLength
      flameCore.current.scale.x = 0.45 + fire * 0.3
      flameCore.current.position.z = 3.2 + coreLength / 2
      flameCore.current.position.x = Math.sin(clock.current * 36) * 0.06 * fire
      const material = flameCore.current.material as MeshBasicMaterial
      material.opacity = Math.min(1, 0.15 + fire * 0.85)
    }
    const smoky = smoke.current > 0.04
    const age = 1 - smoke.current
    ;[smokeL, smokeR, smokeC].forEach((puffRef, index) => {
      const mesh = puffRef.current
      if (!mesh) return
      mesh.visible = smoky
      if (!smoky) return
      mesh.scale.setScalar(0.85 + age * (1.5 + index * 0.35))
      mesh.position.z = 3.7 + age * (1.8 + index * 0.4)
      const material = mesh.material as MeshBasicMaterial
      material.opacity = smoke.current * (index === 2 ? 0.72 : 0.55)
    })
  })

  return (
    <group ref={ref} position={[laneX(lane), 0, 0]}>
      <mesh ref={trail} position={[0, 0.07, 2]} renderOrder={1}>
        <boxGeometry args={[trailStyle.width, 0.08, 1]} />
        <meshBasicMaterial
          color={trailStyle.color}
          transparent
          opacity={0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={flameOuter} position={[0, 0.18, 4]} visible={false} renderOrder={3}>
        <boxGeometry args={[1.7, 0.1, 1]} />
        <meshBasicMaterial
          color="#ff5a00"
          transparent
          opacity={0.9}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={flameCore} position={[0, 0.24, 3.8]} visible={false} renderOrder={4}>
        <boxGeometry args={[1.7, 0.1, 1]} />
        <meshBasicMaterial
          color="#fff3a1"
          transparent
          opacity={1}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh
        ref={smokeL}
        position={[-1.25, 0.3, 3.7]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        renderOrder={3}
      >
        <circleGeometry args={[0.95, 16]} />
        <meshBasicMaterial color="#f4f7fb" transparent opacity={0.7} depthWrite={false} depthTest={false} />
      </mesh>
      <mesh
        ref={smokeR}
        position={[1.25, 0.3, 3.7]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        renderOrder={3}
      >
        <circleGeometry args={[0.95, 16]} />
        <meshBasicMaterial color="#e7edf3" transparent opacity={0.7} depthWrite={false} depthTest={false} />
      </mesh>
      <mesh
        ref={smokeC}
        position={[0, 0.36, 4.1]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        renderOrder={3}
      >
        <circleGeometry args={[1.15, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.75} depthWrite={false} depthTest={false} />
      </mesh>
      <group ref={body}>
        {kind === 'banana' && <BananaCar />}
        {kind === 'lambo' && <LamboCar />}
        {kind === 'camaro' && <CamaroCar />}
        {kind === 'rover' && <RangeRover />}
        {kind === 'mazda' && <MazdaCar />}
        {kind === 'retro' && <RetroCar />}
        {kind === 'bmw' && <Car scale={0.7} rotation={[0, Math.PI, 0]} />}
      </group>
    </group>
  )
})
