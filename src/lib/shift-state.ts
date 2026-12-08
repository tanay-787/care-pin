import type { Shift } from "@/lib/types"

export function isShiftActive(shift: Pick<Shift, "clockOutTime">) {
  return shift.clockOutTime === null
}

export function formatShiftDuration(durationMinutes: number) {
  const hours = Math.floor(durationMinutes / 60)
  const minutes = durationMinutes % 60
  return `${hours}h ${minutes}m`
}
