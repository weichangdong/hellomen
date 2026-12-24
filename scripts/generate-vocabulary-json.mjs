import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(root, 'netlify', 'data')
const staticOutputDir = join(root, 'public', 'vocabulary')
const cacheDir = join(root, 'data', 'jsonl')
const libraries = { chuzhong: '初中', gaozhong: '高中', cet4: '四级', cet6: '六级' }
const baseUrl = 'https://raw.githubusercontent.com/KyleBing/english-vocabulary/master/full_line_jsonl/sentence/%E6%AD%A3%E5%BA%8F'

mkdirSync(outputDir, { recursive: true })
mkdirSync(staticOutputDir, { recursive: true })
mkdirSync(cacheDir, { recursive: true })

for (const [library, name] of Object.entries(libraries)) {
  const source = join(cacheDir, `${name}.jsonl`)
  if (!existsSync(source)) {
    const response = await fetch(`${baseUrl}/${encodeURIComponent(name)}.jsonl`)
    if (!response.ok) throw new Error(`下载失败 ${response.status}: ${name}`)
    writeFileSync(source, Buffer.from(await response.arrayBuffer()))
  }
  const words = readFileSync(source, 'utf8').split('\n').filter(Boolean).map(line => {
    const item = JSON.parse(line)
    return { word: item.word ?? '', us: item.us ?? null, uk: item.uk ?? null, translations: item.translations ?? [], phrases: item.phrases ?? [], sentences: item.sentences ?? [] }
  })
  writeFileSync(join(outputDir, `${library}.json`), JSON.stringify(words))
  const libraryStaticDir = join(staticOutputDir, library)
  mkdirSync(libraryStaticDir, { recursive: true })
  const chunkSize = 100
  for (let start = 0; start < words.length; start += chunkSize) {
    writeFileSync(join(libraryStaticDir, `${Math.floor(start / chunkSize)}.json`), JSON.stringify(words.slice(start, start + chunkSize)))
  }
  const index = Object.fromEntries(
    words.map((item, position) => [item.word.trim().toLowerCase(), position + 1])
  )
  writeFileSync(join(outputDir, `${library}-index.json`), JSON.stringify({ total: words.length, ids: index }))
  console.log(`生成 ${library}: ${words.length}`)
}
