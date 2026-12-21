import { forwardRef } from 'react'
import type { Group } from 'three'
import {
  DASH_COUNT,
  DASH_GAP,
  LANE_COUNT,
  LANE_WIDTH,
  ROAD_LENGTH,
  ROAD_WIDTH,
  laneX,
} from '../constants/road'

const DASH_LENGTH = 2

export const Road = forwardRef<Group>(function Road(_, dashesRef) {
  const dividerXs = Array.from({ length: LANE_COUNT - 1 }, (_, i) => {
    const leftEdge = -ROAD_WIDTH / 2
    return leftEdge + (i + 1) * LANE_WIDTH
  })

  return (
    <group>
      {/* 7 полос асфальта (лёгкий контраст через одну) */}
      {Array.from({ length: LANE_COUNT }, (_, i) => (
        <mesh
          key={`lane-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[laneX(i), 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[LANE_WIDTH - 0.04, ROAD_LENGTH]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#2c313a' : '#262b33'}
            roughness={0.95}
            metalness={0.04}
          />
        </mesh>
      ))}

      {/* Обочины */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-ROAD_WIDTH / 2 - 0.9, 0.005, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.8, ROAD_LENGTH]} />
        <meshStandardMaterial color="#4a5560" roughness={1} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[ROAD_WIDTH / 2 + 0.9, 0.005, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.8, ROAD_LENGTH]} />
        <meshStandardMaterial color="#4a5560" roughness={1} />
      </mesh>

      {/* Жёлтые крайние линии */}
      {([-ROAD_WIDTH / 2 + 0.14, ROAD_WIDTH / 2 - 0.14] as const).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 0]}>
          <planeGeometry args={[0.2, ROAD_LENGTH * 0.98]} />
          <meshStandardMaterial color="#e8c547" roughness={0.7} />
        </mesh>
      ))}

      {/* Белый пунктир: группа сдвигается и зацикливается на один шаг */}
      <group ref={dashesRef}>
        {dividerXs.map((x) =>
          Array.from({ length: DASH_COUNT }, (_, i) => {
            const z = -ROAD_LENGTH / 2 + DASH_GAP * (i + 0.5)
            return (
              <mesh
                key={`${x}-${i}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[x, 0.04, z]}
                renderOrder={1}
              >
                <planeGeometry args={[0.15, DASH_LENGTH]} />
                <meshStandardMaterial
                  color="#f2f4f7"
                  roughness={0.55}
                  depthWrite={false}
                  polygonOffset
                  polygonOffsetFactor={-1}
                />
              </mesh>
            )
          }),
        )}
      </group>
    </group>
  )
})
