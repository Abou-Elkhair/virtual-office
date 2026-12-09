import type { Zone } from './types'

export const FLOOR = { w: 24, d: 18, wall: 3.2 }

export const FIXED = {
  reception: { x: -8, z: 5, w: 7, d: 6 } as Zone,
  meeting: { x: 8, z: 5, w: 7, d: 6 } as Zone,
  board: { x: 0, y: 2.05, z: -8.86, w: 6.2, h: 2.5 },
}

/** Deterministic grid for department zones inside the back half of the floor. */
export function zoneFor(index: number, count: number): Zone {
  const cols = Math.min(3, Math.max(1, count))
  const rows = Math.max(1, Math.ceil(count / cols))
  const area = { x0: -11.4, x1: 11.4, z0: -8.4, z1: 0.2 }
  const w = (area.x1 - area.x0) / cols
  const d = (area.z1 - area.z0) / rows
  const col = index % cols
  const row = Math.floor(index / cols)
  return {
    x: area.x0 + w * (col + 0.5),
    z: area.z0 + d * (row + 0.5),
    w: Math.max(3, w - 0.5),
    d: Math.max(2.4, d - 0.4),
  }
}

export function zoneCenters(count: number): Zone[] {
  return Array.from({ length: count }, (_, i) => zoneFor(i, count))
}
