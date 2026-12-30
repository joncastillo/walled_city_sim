const repository = 'joncastillo/walled_city_sim'
const tag = 'unreal-preview'
const downloads = `https://github.com/${repository}/releases/download/${tag}`
const legacy = { version: '', windows: 'Kowloon-Windows-x64.zip', linux: 'Kowloon-Linux-x64.tar.gz' }
const windowsName = /^Kowloon-Windows-x64-([a-f0-9]{9,40})\.zip$/

export function selectUnrealPreview(assets) {
  const uploaded = assets.filter(asset => asset.state === 'uploaded' && asset.size > 0)
  const names = new Map(uploaded.map(asset => [asset.name, asset]))
  let preview = legacy
  let completedAt = -Infinity
  for (const windows of uploaded) {
    const version = windowsName.exec(windows.name)?.[1]
    if (!version) continue
    const linux = names.get(`Kowloon-Linux-x64-${version}.tar.gz`)
    if (!linux) continue
    const uploadedAt = Math.max(Date.parse(windows.created_at), Date.parse(linux.created_at))
    if (uploadedAt > completedAt) {
      preview = { version, windows: windows.name, linux: linux.name }
      completedAt = uploadedAt
    }
  }
  return preview
}

export function unrealPreview() {
  let preview = legacy
  return {
    name: 'unreal-preview',
    async configResolved(config) {
      if (config.command !== 'build') return
      const endpoint = `https://api.github.com/repos/${repository}/releases/tags/${tag}`
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw Error(`Could not read the public Unreal release (GitHub HTTP ${response.status}).`)
      preview = selectUnrealPreview((await response.json()).assets)
    },
    transformIndexHtml(html, { path }) {
      if (!path.endsWith('/welcome.html') || !preview.version) return html
      return html
        .replace('id="unreal-note">Download required', `id="unreal-note">Version ${preview.version} &middot; Download required`)
        .replace('>Unreal preview</h2>', `>Unreal preview &middot; ${preview.version}</h2>`)
        .replace(`${downloads}/${legacy.windows}`, `${downloads}/${preview.windows}`)
        .replace(`${downloads}/${legacy.linux}`, `${downloads}/${preview.linux}`)
    },
  }
}
