import { visits } from '../world/kowloon/ground/city/visits'

export const surveyStart = 'yiHokRoof'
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
  const button = document.querySelector<HTMLButtonElement>('#city-version')!
  button.hidden = false
  button.textContent = experimental ? 'Return to Original City' : 'Enter Experimental City'
  button.onclick = () => {
    const next = new URL(location.href)
    next.searchParams.set('city', experimental ? 'original' : 'experimental')
    next.searchParams.set('area', 'lane')
    next.searchParams.delete('walk')
    next.searchParams.delete('preview')
    if (experimental) {
      next.searchParams.delete('start')
      next.searchParams.delete('corridor')
    } else {
      next.searchParams.set('start', surveyStart)
    }
    location.assign(next)
  }
}
