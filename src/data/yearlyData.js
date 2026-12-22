    // Year-by-year values for the Compare page.
// SAMPLE DATA: replace getYearData() with your real satellite / backend values.
import { hash, rng } from '../utils/terrain3d';

export const CURRENT_YEAR = new Date().getFullYear();
export const PAST_YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR - 2, CURRENT_YEAR - 3];

/**
 * levelStep : water level in depth layers (0 = FRL, -1 = one layer lower)
 * ndci      : mean algae index, drives how much algae is drawn
 */
export function getYearData(lake, year) {
  const baseNdci = parseFloat(lake.ndci);
  if (year === CURRENT_YEAR) return { levelStep: 0, ndci: baseNdci };

  const rand = rng(hash(`${lake.id}:${year}`));
  const levelStep = Math.round((-3 + rand() * 2.5) * 2) / 2; // -3 to -0.5
  const ndci = Math.max(0.03, baseNdci + (rand() - 0.6) * 0.18);
  return { levelStep, ndci: Number(ndci.toFixed(2)) };
}