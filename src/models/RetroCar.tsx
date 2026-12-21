import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'

/** Фары уже в −Z, к финишу. Днище ниже нуля — поднимаем на асфальт. */
const SCALE = 4.15
const POSITION: [number, number, number] = [-0.03664, 0.86768, 0.47842]

export function RetroCar() {
  const { scene } = useGLTF('/retro-car.glb')
  const model = useMemo(() => scene.clone(true), [scene])
  return (
    <group scale={SCALE} position={POSITION}>
      <primitive object={model} />
    </group>
  )
}

useGLTF.preload('/retro-car.glb')
