/**
 * Which golden-set rows may be run freely, and which need care.
 *
 * Only the dev split is for tuning. Every other split (sealed, holdout,
 * held-out-dec, ...) is held out, whatever it is called in the CSV, and must
 * not be run before the agreed sealed run date.
 *
 * Stories from the Dalpiaz data set are for tuning only (README, Credits). A
 * Dalpiaz story outside the dev split is flagged, so its result is never
 * reported as a held-out number by mistake.
 */
export const TUNING_SPLITS = new Set(['dev']);

export function isHeldOut(row) {
  return !TUNING_SPLITS.has(String(row.split || '').trim().toLowerCase());
}

export function isDalpiaz(row) {
  return /dalpiaz/i.test(`${row.source || ''} ${row.source_type || ''}`);
}

/** Dalpiaz stories outside the dev split: tuning-only stories sitting in a held-out set. */
export function dalpiazHeldOut(rows) {
  return rows.filter((r) => isHeldOut(r) && isDalpiaz(r));
}

/** Count held-out rows by split name, e.g. { holdout: 12 }. */
export function heldOutBySplit(rows) {
  const counts = {};
  for (const r of rows.filter(isHeldOut)) counts[r.split || '(empty)'] = (counts[r.split || '(empty)'] || 0) + 1;
  return counts;
}
