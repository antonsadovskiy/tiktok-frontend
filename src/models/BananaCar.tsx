import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

type GLTFResult = GLTF & {
  nodes: {
    chair: THREE.Mesh
    Cylinder: THREE.Mesh
    arm_1: THREE.Mesh
    arm_1_1: THREE.Mesh
    arm_1_2: THREE.Mesh
    arm_1_2_1: THREE.Mesh
    Cylinder_2: THREE.Mesh
    arm_1_3: THREE.Mesh
    arm_1_3_1: THREE.Mesh
    Torus: THREE.Mesh
    windshield: THREE.Mesh
    windshield_1: THREE.Mesh
    tire: THREE.Mesh
    axel: THREE.Mesh
    wheel_support: THREE.Mesh
    axel_2: THREE.Mesh
    tire_2: THREE.Mesh
    tire_3: THREE.Mesh
    body: THREE.Mesh
  }
  materials: {
    leather_black: THREE.MeshStandardMaterial
    DefaultMaterial: THREE.MeshStandardMaterial
    black_arm: THREE.MeshStandardMaterial
    chrome: THREE.MeshStandardMaterial
    banana_glass: THREE.MeshStandardMaterial
    windshiledrinm: THREE.MeshStandardMaterial
    tire_mat: THREE.MeshStandardMaterial
    banana_yellow: THREE.MeshStandardMaterial
  }
}

/** Модель в сотнях единиц и с днищем ниже нуля — приводим к размеру BMW. */
const SCALE = 0.008
const GROUND_Y = 204.83 * SCALE

export function BananaCar() {
  const { nodes, materials } = useGLTF('/banana-car.glb') as unknown as GLTFResult
  return (
    <group
      dispose={null}
      rotation={[0, Math.PI, 0]}
      scale={SCALE}
      position={[0, GROUND_Y, 0]}
    >
      <mesh castShadow receiveShadow geometry={nodes.chair.geometry} material={materials.leather_black} />
      <mesh castShadow receiveShadow geometry={nodes.Cylinder.geometry} material={materials.DefaultMaterial} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1.geometry} material={materials.black_arm} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1_1.geometry} material={materials.chrome} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1_2.geometry} material={materials.black_arm} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1_2_1.geometry} material={materials.chrome} />
      <mesh castShadow receiveShadow geometry={nodes.Cylinder_2.geometry} material={materials.black_arm} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1_3.geometry} material={materials.black_arm} />
      <mesh castShadow receiveShadow geometry={nodes.arm_1_3_1.geometry} material={materials.chrome} />
      <mesh castShadow receiveShadow geometry={nodes.Torus.geometry} material={materials.leather_black} />
      <mesh castShadow receiveShadow geometry={nodes.windshield.geometry} material={materials.banana_glass} />
      <mesh castShadow receiveShadow geometry={nodes.windshield_1.geometry} material={materials.windshiledrinm} />
      <mesh castShadow receiveShadow geometry={nodes.tire.geometry} material={materials.tire_mat} />
      <mesh castShadow receiveShadow geometry={nodes.axel.geometry} material={materials.DefaultMaterial} />
      <mesh castShadow receiveShadow geometry={nodes.wheel_support.geometry} material={materials.DefaultMaterial} />
      <mesh castShadow receiveShadow geometry={nodes.axel_2.geometry} material={materials.DefaultMaterial} />
      <mesh castShadow receiveShadow geometry={nodes.tire_2.geometry} material={materials.tire_mat} />
      <mesh castShadow receiveShadow geometry={nodes.tire_3.geometry} material={materials.tire_mat} />
      <mesh castShadow receiveShadow geometry={nodes.body.geometry} material={materials.banana_yellow} />
    </group>
  )
}

useGLTF.preload('/banana-car.glb')
