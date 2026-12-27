// Normalize a recorded score without changing the review evidence or its scale.
export function wholeRating(score, max = 100) {
  if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max) return null
  return Math.round(score / max * 100)
}
