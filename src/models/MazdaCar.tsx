import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'

/** Фары в +Z, задний бампер в −Z. Разворот к финишу. */
const SCALE = 1.5
const POSITION: [number, number, number] = [-0.00206, 0.01458, -0.00788]

export function MazdaCar() {
  const { scene } = useGLTF('/mazda.glb')
  const model = useMemo(() => scene.clone(true), [scene])
  return (
    <group rotation={[0, Math.PI, 0]} scale={SCALE} position={POSITION}>
      <primitive object={model} />
    </group>
  )
}

useGLTF.preload('/mazda.glb')
