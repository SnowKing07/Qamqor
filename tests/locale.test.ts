import test from 'node:test'
import assert from 'node:assert/strict'
import { russian, localize } from '../client/locale.js'
import strings from '../client/locale-ru.js'
import { readFileSync, existsSync } from 'node:fs'

test('language selection defaults to Kazakh and translates complete phrases before individual words', () => {
  assert.equal(localize('Дәрі қобдишасы'), 'Дәрі қобдишасы')
  assert.equal(russian('Дәрі қобдишасы'), 'Аптечка')
  assert.equal(russian('14 желтоқсан, дүйсенбі'), '14 декабря, понедельник')
  assert.equal(russian('01　Күн тәртібі'), '01　Распорядок дня')
  assert.equal(russian('Дана · Шығу'), 'Дана · Выйти')
  assert.equal(russian('Ашу'), 'Злость')
  assert.equal(russian('Ашу ↗'), 'Открыть ↗')
  assert.equal(russian('Қан қысымы · мм сын. бағ.'), 'Давление · мм рт. ст.')
  assert.equal(russian('Сақтаушы'), 'Сақтаушы')
  for (const [source, target] of Object.entries(strings)) {
    assert.ok(source && target && target !== '=', source)
  }
})

test('offline lessons include the language module and its dictionary', () => {
  const worker = readFileSync('client/lessons-worker.js', 'utf8')
  const lessons = readFileSync('client/learn.js', 'utf8')
  for (const file of ['locale.js', 'locale-ru.js']) {
    assert.ok(worker.includes("'/" + file + "'") && existsSync('client/' + file))
  }
  const key = worker.match(/const key = '([^']+)'/)![1]
  assert.ok(lessons.includes("caches.has('" + key + "')"))
})
