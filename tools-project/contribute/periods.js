// Leaderboard periods in UTC. Weeks follow ISO 8601 and start on Monday.
const midnight = at => { const d = new Date(at); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) }

export function periods(at) {
  const day = midnight(at).toISOString().slice(0, 10)
  const t = midnight(at)
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  const year = t.getUTCFullYear()
  const week = Math.ceil(((t - Date.UTC(year, 0, 1)) / 864e5 + 1) / 7)
  return ['day:' + day, 'week:' + year + '-W' + String(week).padStart(2, '0'), 'month:' + day.slice(0, 7), 'year:' + day.slice(0, 4), 'all']
}

export function weekStart(at) {
  const t = midnight(at)
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() || 7) - 1))
  return t.toISOString()
}

export const periodOf = (kind, at) => periods(at)[['day', 'week', 'month', 'year', 'all'].indexOf(kind)]
