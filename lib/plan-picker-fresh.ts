/** Plan picker freshness (wave 4). Kept apart from the data file so the article widget frame can check
 *  expiry without bundling every page's prices (lib/plan-picker-data.ts loads only with the picker). */
export const PLAN_PICKER_MAX_AGE_DAYS = 30

export function planPickerAgeDays(checkedAt: string, now: number): number {
  return (now - Date.parse(`${checkedAt}T00:00:00Z`)) / 86_400_000
}

export function planPickerFreshDate(checkedAt: string | undefined, now: number): boolean {
  if (!checkedAt) return false
  const age = planPickerAgeDays(checkedAt, now)
  return Number.isFinite(age) && age >= 0 && age <= PLAN_PICKER_MAX_AGE_DAYS
}
