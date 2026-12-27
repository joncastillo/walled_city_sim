import type { Plugin } from 'vite'

// One Chinese letter makes the browser keep a whole code file at two bytes a letter: 40 MB for 20 MB of code. esbuild
// writes such letters as \u codes, but not inside a search pattern. This does it for whatever is left.
export const plainLetters = (code: string) =>
  code.replace(/[^\0-\x7f]/g, letter => '\\u' + letter.charCodeAt(0).toString(16).padStart(4, '0'))

export const plainCode = (): Plugin => ({
  name: 'plain-code', apply: 'build', enforce: 'post',
  generateBundle(_, files) {
    for (const file of Object.values(files)) if (file.type === 'chunk') file.code = plainLetters(file.code)
  },
})
