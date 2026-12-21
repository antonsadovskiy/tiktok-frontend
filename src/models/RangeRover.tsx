import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'

/** Запаска сзади, нос в +Z. Разворот к финишу и посадка колёс на асфальт. */
const SCALE = 1.08
const POSITION: [number, number, number] = [-0.00423, 1.43516, -1.06797]

export function RangeRover() {
  const { scene } = useGLTF('/range-rover.glb')
  const model = useMemo(() => scene.clone(true), [scene])
  return (
    <group rotation={[0, Math.PI, 0]} scale={SCALE} position={POSITION}>
      <primitive object={model} />
    </group>
  )
}

useGLTF.preload('/range-rover.glb')
