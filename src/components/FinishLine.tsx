import { forwardRef } from 'react'
import type { Group } from 'three'
import { ROAD_WIDTH } from '../constants/road'

const COLS = 18
const CELL = ROAD_WIDTH / COLS
const ROW_DEPTH = 1.15

export const FinishLine = forwardRef<Group>(function FinishLine(_, ref) {
  return (
    <group ref={ref} position={[0, 0.08, 0]}>
      {[0, 1].map((row) =>
        Array.from({ length: COLS }, (_, col) => (
          <mesh
            key={`${row}-${col}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[
              -ROAD_WIDTH / 2 + CELL * (col + 0.5),
              0,
              (row - 0.5) * ROW_DEPTH,
            ]}
          >
            <planeGeometry args={[CELL, ROW_DEPTH]} />
            <meshBasicMaterial
              color={(row + col) % 2 === 0 ? '#f4f4f4' : '#141414'}
            />
          </mesh>
        )),
      )}
    </group>
  )
})
