// An anonymous visit stays local to this game URL. Never sign an account out in another tab.
export const anonymous = new URLSearchParams(location.search).get('guest') === '1'
export const credentials: RequestCredentials = anonymous ? 'omit' : 'same-origin'
