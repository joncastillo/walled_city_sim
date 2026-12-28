import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizePath } from 'vite'

const repository = fileURLToPath(new URL('../../', import.meta.url))
export const sharedAliases = {
  '/engine': resolve(repository, 'engine'),
  '/kowloon-engine': resolve(repository, 'project/engine'),
}
const sharedUrl = /^(?:\/engine\/|\/package\.json(?:\?|$))/
const filePrefix = '/@fs/' + normalizePath(repository)
const projectPrefix = '/@fs/' + normalizePath(fileURLToPath(new URL('../', import.meta.url)))

// Keep the old browser module URLs available to tools that start their own Vite server.
export function sharedSource() {
  return {
    name: 'shared-source',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url?.startsWith('/kowloon-engine/')) {
          request.url = projectPrefix + 'engine/' + request.url.slice('/kowloon-engine/'.length)
        } else if (request.url && sharedUrl.test(request.url)) request.url = filePrefix + request.url.slice(1)
        next()
      })
    },
  }
}

export function sourcePath(url) {
  const pathname = decodeURIComponent(url.pathname)
  if (pathname.startsWith(projectPrefix)) return pathname.slice(projectPrefix.length)
  return pathname.startsWith(filePrefix) ? pathname.slice(filePrefix.length) : pathname.slice(1)
}
