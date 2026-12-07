export type PhotoRow = {
  id: number
  albumId: number
  title: string
}

export type DownloadProgress =
  | { kind: 'loading' }
  | { kind: 'percent'; value: number }
  | { kind: 'kilobytes'; value: number }

const photosUrl = 'https://jsonplaceholder.typicode.com/photos'

function comparableLength(response: Response) {
  const length = response.headers.get('Content-Length')?.trim()
  const encoding = response.headers.get('Content-Encoding')?.trim().toLowerCase()

  // CORS can hide Content-Encoding while still exposing Content-Length.
  if (encoding !== 'identity' && (encoding || response.type === 'cors')) {
    return undefined
  }

  const total = length && /^\d+$/.test(length) ? Number(length) : 0
  return Number.isSafeInteger(total) && total > 0 ? total : undefined
}

function isPhotoRow(value: unknown): value is PhotoRow {
  if (typeof value !== 'object' || value === null) return false

  const row = value as Partial<PhotoRow>
  return Number.isSafeInteger(row.id) &&
    Number.isSafeInteger(row.albumId) &&
    typeof row.title === 'string'
}

async function readJson(
  response: Response,
  onProgress: (progress: DownloadProgress) => void,
): Promise<unknown> {
  if (!response.body) return response.json()

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const chunks: string[] = []
  const total = comparableLength(response)
  let received = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(decoder.decode(value, { stream: true }))
      if (value.byteLength === 0) continue

      received += value.byteLength
      onProgress(total !== undefined && received <= total
        ? { kind: 'percent', value: Math.floor(received / total * 100) }
        : { kind: 'kilobytes', value: received / 1024 })
    }

    chunks.push(decoder.decode())
    return JSON.parse(chunks.join(''))
  } finally {
    reader.releaseLock()
  }
}

export async function downloadPhotos(
  signal: AbortSignal,
  onProgress: (progress: DownloadProgress) => void,
): Promise<PhotoRow[]> {
  const response = await fetch(photosUrl, { signal })
  if (!response.ok) {
    void response.body?.cancel().catch(() => {})
    throw new Error(`The server returned HTTP ${response.status}.`)
  }

  const rows = await readJson(response, onProgress)
  if (!Array.isArray(rows) || !rows.every(isPhotoRow)) {
    throw new Error('The server returned an unexpected dataset.')
  }

  return rows.map(({ id, albumId, title }) => ({ id, albumId, title }))
}
