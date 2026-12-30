import { visits } from '../world/kowloon/ground/city/visits'

export const surveyStart = 'taiChang'
const surveyKeys = new Set(visits.map(place => place.key))

export function surveyDestination(key: string | null) {
  return key !== null && surveyKeys.has(key)
}

export function experimentalCity(params: URLSearchParams) {
  const version = params.get('city')
  if (version) return version === 'experimental'
  // Previously shared survey destinations still open directly.
  return surveyDestination(params.get('start')) || (params.get('walk') ?? '').split(',').some(surveyDestination)
}

export function bindCityVersion(experimental: boolean) {
  const select = document.querySelector<HTMLSelectElement>('#city-version')!
  select.hidden = false
  select.value = experimental ? 'experimental' : 'original'
  select.onchange = () => {
    const next = new URL(location.href)
    next.searchParams.set('city', select.value)
    next.searchParams.set('area', 'lane')
    next.searchParams.delete('walk')
    next.searchParams.delete('preview')
    if (select.value === 'experimental') next.searchParams.set('start', surveyStart)
    else next.searchParams.delete('start')
    location.assign(next)
  }
}
