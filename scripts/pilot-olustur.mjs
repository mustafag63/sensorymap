// supabase/pilot.sql dosyasını src/data/pilotVeri.js'ten üretir.
// Kullanım: npm run pilot
// seed.sql'den farkı: hiçbir şey SİLMEZ. Tablolarda kayıt varsa durur
// (gerçek veri girilmişse üstüne yazılmasın diye).
import { writeFileSync } from 'node:fs'
import { pilotVeri } from '../src/data/pilotVeri.js'

const deger = (v) => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return `'${String(v).replaceAll("'", "''")}'`
}

function ekle(tablo, satirlar) {
  if (satirlar.length === 0) return ''
  const sutunlar = Object.keys(satirlar[0])
  const degerler = satirlar.map((s) => `  (${sutunlar.map((c) => deger(s[c])).join(', ')})`).join(',\n')
  return `insert into public.${tablo} (${sutunlar.join(', ')}) overriding system value values\n${degerler};\n\n`
}

const TABLOLAR = ['binalar', 'girisler', 'mekanlar', 'alanlar']
const TRIGGERLI = ['girisler', 'mekanlar']
const { binalar, girisler, mekanlar, alanlar } = pilotVeri

let sql = `-- OTOMATİK ÜRETİLDİ: elle düzenlemeyin. Kaynak: src/data/pilotVeri.js → npm run pilot
-- Pilot verisi: ${binalar.length} bina, ${girisler.length} giriş, ${mekanlar.length} mekân, ${alanlar.length} alan.
-- Konumlar TAHMİNİDİR; panelden düzeltin.
-- Boş veritabanında bir kez çalıştırılır (Supabase SQL Editor). Kayıt varsa hata verip durur.

begin;

do $$
begin
  if exists (select 1 from public.binalar) or exists (select 1 from public.alanlar) then
    raise exception 'Veritabanında kayıt var; pilot.sql yalnızca boş veritabanına yüklenir.';
  end if;
end;
$$;

${TRIGGERLI.map((t) => `alter table public.${t} disable trigger user;`).join('\n')}

`
for (const t of TABLOLAR) sql += ekle(t, pilotVeri[t])

sql += TRIGGERLI.map((t) => `alter table public.${t} enable trigger user;`).join('\n') + '\n\n'
sql += TABLOLAR.map(
  (t) => `select setval(pg_get_serial_sequence('public.${t}', 'id'), coalesce((select max(id) from public.${t}), 0) + 1, false);`,
).join('\n')
sql += `

-- Kontrol: 9 / 14 / 15 beklenir.
select (select count(*) from public.binalar) as bina, (select count(*) from public.girisler) as giris,
       (select count(*) from public.mekanlar) as mekan, (select count(*) from public.alanlar) as alan;

commit;
`

writeFileSync(new URL('../supabase/pilot.sql', import.meta.url), sql)
console.log(`supabase/pilot.sql üretildi: ${binalar.length} bina, ${girisler.length} giriş, ${mekanlar.length} mekân, ${alanlar.length} alan.`)
