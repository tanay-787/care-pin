import type { Shift } from "@/lib/types"

export function isShiftActive(shift: Pick<Shift, "clockOutTime">) {
  return shift.clockOutTime === null
}
