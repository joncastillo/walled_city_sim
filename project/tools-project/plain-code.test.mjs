import assert from 'node:assert/strict'
import test from 'node:test'
import { plainLetters } from '../../tools/plain-code.ts'

test('code keeps its meaning in plain letters only', () => {
  const letters = (_, code) => String.fromCodePoint(parseInt(code, 16))
  const code = String.raw`({ text: '\u4e5d\u9f8d \u{1f3ee}', find: /[\u3400-\u9fff\u0905-\u0939]/, lamp: /^\u{1f3ee}$/u })`
    .replace(/\\u\{?([0-9a-f]+)\}?/g, letters)
  const plain = plainLetters(code)
  assert.ok(/^[\0-\x7f]*$/.test(plain))
  const { text, find, lamp } = (0, eval)(plain)
  assert.equal(text, '\u4e5d\u9f8d \u{1f3ee}')
  assert.ok(find.test('\u57ce') && find.test('\u0915') && !find.test('a') && lamp.test('\u{1f3ee}'))
})
