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
  const chunkSize = 100
  const chunkId = Math.floor((id - 1) / chunkSize)
  const offset = (id - 1) % chunkSize
  const words = await request<Vocabulary[]>(`/vocabulary/${library}/${chunkId}.json`)
  return words?.[offset] ?? null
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
