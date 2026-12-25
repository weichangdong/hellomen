/**
 * 本地词库数据访问层。
 * 通过相对路径访问 Netlify Function 提供的词库 API。
 */

export interface Vocabulary {
  id: number
  word: string
  us: string | null
  uk: string | null
  translations: unknown[]
  phrases: unknown[]
  sentences: unknown[]
}

const VALID_LIBRARIES = ['chuzhong', 'gaozhong', 'cet4', 'cet6']
const CHUNK_SIZE = 100
const chunkCache = new Map<string, Vocabulary[]>()
const chunkRequests = new Map<string, Promise<Vocabulary[] | null>>()

async function request<T>(path: string): Promise<T | null> {
  const res = await fetch(path)
  if (!res.ok) {
    return null
  }
  return (await res.json()) as T
}

export async function getTotalWords(library: string): Promise<number | null> {
  if (!VALID_LIBRARIES.includes(library)) return null
  const data = await request<{ total: number }>(`/api/total?library=${library}`)
  return data?.total ?? null
}

export async function getWordById(library: string, id: number): Promise<Vocabulary | null> {
  if (!VALID_LIBRARIES.includes(library)) return null
  if (!Number.isInteger(id) || id < 1) return null
  const chunkId = Math.floor((id - 1) / CHUNK_SIZE)
  const offset = (id - 1) % CHUNK_SIZE
  const words = await getChunk(library, chunkId)
  return words?.[offset] ?? null
}

async function getChunk(library: string, chunkId: number): Promise<Vocabulary[] | null> {
  const key = `${library}:${chunkId}`
  const cached = chunkCache.get(key)
  if (cached) return cached
  const pending = chunkRequests.get(key)
  if (pending) return pending
  const requestPromise = request<Vocabulary[]>(`/vocabulary/${library}/${chunkId}.json`)
    .then(words => {
      if (words) chunkCache.set(key, words)
      return words
    })
    .finally(() => chunkRequests.delete(key))
  chunkRequests.set(key, requestPromise)
  return requestPromise
}

export function preloadWordChunk(library: string, id: number) {
  if (!VALID_LIBRARIES.includes(library) || !Number.isInteger(id) || id < 1) return
  void getChunk(library, Math.floor((id - 1) / CHUNK_SIZE))
}

export async function lookupWordId(
  library: string,
  word: string
): Promise<{ id: number } | 'not-found' | null> {
  if (!VALID_LIBRARIES.includes(library) || !word) return null
  const data = await request<{ found: boolean; id?: number }>(
    `/api/lookup?library=${library}&word=${encodeURIComponent(word)}`
  )
  if (data === null) return null // 请求失败
  if (!data.found) return 'not-found'
  return { id: data.id! }
}
