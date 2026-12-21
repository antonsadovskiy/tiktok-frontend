import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

type GLTFResult = GLTF & {
  nodes: {
    Lamborghini_Aventador_Body: THREE.Mesh
    Lamborghini_Aventador_Glass: THREE.Mesh
    Lamborghini_Aventador_Wheel_FL: THREE.Mesh
    Lamborghini_Aventador_Wheel_FR: THREE.Mesh
    Lamborghini_Aventador_Wheel_RL: THREE.Mesh
    Lamborghini_Aventador_Wheel_RR: THREE.Mesh
  }
  materials: {
    _Lamborghini_AventadorLamborghini_Aventador_BodySG: THREE.MeshStandardMaterial
    _Lamborghini_AventadorLamborghini_Aventador_GlassSG: THREE.MeshStandardMaterial
  }
}

/** Модель смещена от нуля и гораздо крупнее BMW — центрируем и сажаем на асфальт. */
const SCALE = 0.014
const POSITION: [number, number, number] = [-19.54 * SCALE, -0.04 * SCALE, -27.05 * SCALE]

export function LamboCar() {
  const { nodes, materials } = useGLTF('/lambo.glb') as unknown as GLTFResult
  const body = materials._Lamborghini_AventadorLamborghini_Aventador_BodySG
  return (
    <group dispose={null} rotation={[0, Math.PI, 0]} scale={SCALE} position={POSITION}>
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Lamborghini_Aventador_Body.geometry}
        material={body}
      />
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Lamborghini_Aventador_Glass.geometry}
        material={materials._Lamborghini_AventadorLamborghini_Aventador_GlassSG}
      />
      <mesh castShadow receiveShadow geometry={nodes.Lamborghini_Aventador_Wheel_FL.geometry} material={body} />
      <mesh castShadow receiveShadow geometry={nodes.Lamborghini_Aventador_Wheel_FR.geometry} material={body} />
      <mesh castShadow receiveShadow geometry={nodes.Lamborghini_Aventador_Wheel_RL.geometry} material={body} />
      <mesh castShadow receiveShadow geometry={nodes.Lamborghini_Aventador_Wheel_RR.geometry} material={body} />
    </group>
  )
}

useGLTF.preload('/lambo.glb')
