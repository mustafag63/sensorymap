// Koddaki her METIN.a.b.c yolu (ve büyük harfli `const T = METIN.a.b` kısaltmaları) tr.js'te gerçekten var olmalı.
import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { METIN } from '../sabitler.js'

const dosyalar = readdirSync('src', { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !/test|metin\//.test(f))

function eksikler(kod) {
  const kisalt = new Map([['METIN', []]])
  for (const [, ad, yol] of kod.matchAll(/const ([A-Z]\w*) = METIN((?:\.\w+)+)\s*$/gm)) kisalt.set(ad, yol.slice(1).split('.'))
  const bulunan = []
  for (const [ad, kok] of kisalt)
    for (const [, yol] of kod.matchAll(new RegExp(`(?<![\\w.'"])${ad}((?:\\.\\w+)+)`, 'g'))) {
      let d = METIN
      for (const x of [...kok, ...yol.slice(1).split('.')]) {
        if (typeof d === 'string' || typeof d === 'function' || Array.isArray(d)) break
        d = d?.[x]
        if (d === undefined) {
          bulunan.push(ad + yol)
          break
        }
      }
    }
  return bulunan
}

it('denetim eksik yolu yakalar', () => {
  expect(eksikler('const K = METIN.kart\nK.yokBoyle; METIN.hatalar.kayitYok')).toEqual(['K.yokBoyle'])
})

it.each(dosyalar)('%s', (f) => {
  expect(eksikler(readFileSync(`src/${f}`, 'utf8'))).toEqual([])
})
