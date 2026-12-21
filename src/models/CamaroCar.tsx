import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

type GLTFResult = GLTF & {
  nodes: {
    ['Node-Mesh']: THREE.Mesh
    ['Node-Mesh_1']: THREE.Mesh
    ['Node-Mesh_2']: THREE.Mesh
    ['Node-Mesh_3']: THREE.Mesh
    ['Node-Mesh_4']: THREE.Mesh
    ['Node-Mesh_5']: THREE.Mesh
    ['Node-Mesh_6']: THREE.Mesh
    ['Node-Mesh_7']: THREE.Mesh
  }
  materials: {
    mat8: THREE.MeshStandardMaterial
    mat17: THREE.MeshStandardMaterial
    mat23: THREE.MeshStandardMaterial
    mat21: THREE.MeshStandardMaterial
    mat13: THREE.MeshStandardMaterial
    mat12: THREE.MeshStandardMaterial
    mat22: THREE.MeshStandardMaterial
    mat5: THREE.MeshStandardMaterial
  }
}

/** В файле кузов повёрнут примерно на 26°. Крутим так, чтобы нос смотрел к финишу. */
const SCALE = 8
const YAW = 1.111911566328584
const POSITION: [number, number, number] = [-0.06681, 0.83305, 0.25963]

const PARTS = [
  ['Node-Mesh', 'mat8'],
  ['Node-Mesh_1', 'mat17'],
  ['Node-Mesh_2', 'mat23'],
  ['Node-Mesh_3', 'mat21'],
  ['Node-Mesh_4', 'mat13'],
  ['Node-Mesh_5', 'mat12'],
  ['Node-Mesh_6', 'mat22'],
  ['Node-Mesh_7', 'mat5'],
] as const

export function CamaroCar() {
  const { nodes, materials } = useGLTF('/camaro.glb') as unknown as GLTFResult
  return (
    <group dispose={null} rotation={[0, YAW, 0]} scale={SCALE} position={POSITION}>
      {PARTS.map(([node, material]) => (
        <mesh
          key={node}
          castShadow
          receiveShadow
          geometry={nodes[node].geometry}
          material={materials[material]}
        />
      ))}
    </group>
  )
}

useGLTF.preload('/camaro.glb')
