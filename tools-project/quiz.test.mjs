import assert from 'node:assert/strict'
import test from 'node:test'
import { questions } from '../apps-project/waiting/trivia.ts'

test('each question of the loading quiz has four different answers that fit their buttons, and a fact', () => {
  for (const { ask, answers, fact } of questions) {
    assert.equal(new Set(answers).size, 4, ask)
    for (const answer of answers) assert.ok(answer.length <= 26, answer)
    assert.ok(ask.endsWith('?') && ask.length <= 70, ask)
    assert.ok(fact.length <= 100, fact)
  }
  assert.equal(new Set(questions.map(one => one.ask)).size, questions.length)
})
