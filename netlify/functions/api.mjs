import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Netlify 会把函数打包成 CommonJS，不能依赖 import.meta.url 定位数据文件。
// 优先使用部署包中的路径，同时保留本地运行时的兼容路径。
const DATA_DIR_CANDIDATES = [
  join(process.cwd(), 'netlify', 'data'),
  join(process.cwd(), 'data'),
  join('/var', 'task', 'netlify', 'data')
]
const DATA_DIR = DATA_DIR_CANDIDATES.find(path => existsSync(path)) || DATA_DIR_CANDIDATES[0]
const LIBRARIES = ['chuzhong', 'gaozhong', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat']
const libraryCache = new Map()
const indexCache = new Map()

function getLibrary(name) {
  if (!LIBRARIES.includes(name)) return null
  if (!libraryCache.has(name)) {
    const data = JSON.parse(readFileSync(join(DATA_DIR, `${name}.json`), 'utf8'))
    libraryCache.set(name, data)
  }
  return libraryCache.get(name)
}

function getIndex(name) {
  if (!LIBRARIES.includes(name)) return null
  if (!indexCache.has(name)) {
    const data = JSON.parse(readFileSync(join(DATA_DIR, `${name}-index.json`), 'utf8'))
    indexCache.set(name, data)
  }
  return indexCache.get(name)
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' },
    body: JSON.stringify(body)
  }
}

export async function handler(event) {
  const rawUrl = event.rawUrl || `https://netlify.local${event.path || '/'}${event.rawQuery ? `?${event.rawQuery}` : ''}`
  const url = new URL(rawUrl, 'https://netlify.local')
  const path = (event.path || url.pathname).split('?')[0]
    .replace(/^\/.netlify\/functions\/api/, '')
    .replace(/^\/api/, '')
  if (path === '/health') return json(200, { ok: true })

  const library = url.searchParams.get('library')
  if (!LIBRARIES.includes(library)) return json(400, { error: 'invalid library' })

  if (path === '/total') {
    const index = getIndex(library)
    return json(200, { total: index.total })
  }
  const words = getLibrary(library)
  if (path === '/word') {
    const id = Number(url.searchParams.get('id'))
    if (!Number.isInteger(id) || id < 1) return json(400, { error: 'invalid library or id' })
    const word = words[id - 1]
    return word ? json(200, word) : json(404, { error: 'word not found' })
  }
  if (path === '/lookup') {
    const query = (url.searchParams.get('word') || '').trim().toLowerCase()
    if (!query) return json(400, { error: 'invalid library or word' })
    const index = getIndex(library).ids[query]
    return index === undefined ? json(200, { found: false }) : json(200, { found: true, id: index, word: query })
  }
  return json(404, { error: 'not found' })
}
