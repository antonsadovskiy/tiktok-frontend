import { useGLTF } from '@react-three/drei'
import { type JSX } from 'react'
import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

type GLTFResult = GLTF & {
  nodes: {
    Convertible_mesh: THREE.Mesh
  }
  materials: {
    Convertible_mat1: THREE.MeshStandardMaterial
  }
}

export function Car(props: JSX.IntrinsicElements['group']) {
  const { nodes, materials } = useGLTF('/car-bwm.glb') as unknown as GLTFResult
  return (
    <group {...props} dispose={null}>
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Convertible_mesh.geometry}
        material={materials.Convertible_mat1}
      />
    </group>
  )
}

useGLTF.preload('/car-bwm.glb')
