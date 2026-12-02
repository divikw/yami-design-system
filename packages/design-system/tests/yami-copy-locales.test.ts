import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import library from '../copy/copy-library.meta.json'

type CopyGroup = { [key: string]: string | CopyGroup }
const directory = resolve(import.meta.dirname, '../copy/ui')
const catalogs = readdirSync(directory).filter((file) => file.endsWith('.i18n.json'))

function placeholders(text: string) {
  return (text.match(/%\{\w+\}/g) ?? []).sort()
}

function checkGroup(group: CopyGroup, path: string) {
  const entries = Object.entries(group).filter(([key]) => !key.startsWith('$'))
  expect(entries.length, path).toBeGreaterThan(0)
  if (typeof group.en === 'string') {
    expect(entries.map(([locale]) => locale).sort(), path).toEqual([...library.locales].sort())
    for (const [locale, text] of entries) {
      if (typeof text !== 'string') throw new Error(`Expected a string at ${path}.${locale}`)
      expect(text.trim(), `${path}.${locale}`).not.toBe('')
      expect(placeholders(text), `${path}.${locale}`).toEqual(placeholders(group.en))
    }
    return
  }
  for (const [key, child] of entries) {
    if (typeof child === 'string') throw new Error(`Missing English reference at ${path}`)
    checkGroup(child, `${path}.${key}`)
  }
}

it('declares the five UX writing locales', () => {
  expect(library.locales).toEqual(expect.arrayContaining(['en', 'zh-CN', 'zh-Hant', 'ja', 'ko']))
})

it.each(catalogs)('provides every locale and preserves placeholders in %s', (file) => {
  checkGroup(JSON.parse(readFileSync(resolve(directory, file), 'utf8')), file)
})
