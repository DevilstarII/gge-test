import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import { downloadPhotos } from '../src/features/download/downloadPhotos'

const photos = [{ id: 1, albumId: 2, title: 'Café', url: 'https://example.com/photo' }]
const payload = JSON.stringify(photos)
const encoder = new TextEncoder()
const photosUrl = 'https://jsonplaceholder.typicode.com/photos'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderDownload(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  const download = screen.getByRole('button', { name: 'Download data' })
  fireEvent.click(download)
  return download
}

function streamedResponse(headers?: HeadersInit) {
  let stream!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller } })
  return { stream, response: new Response(body, { headers }) }
}

it('downloads the sample data and measures byte progress against an uncompressed length', async () => {
  const bytes = encoder.encode(payload)
  const { stream, response } = streamedResponse({ 'Content-Length': String(bytes.length) })
  const fetchMock = vi.fn().mockResolvedValue(response)
  const download = renderDownload(fetchMock)

  expect(fetchMock).toHaveBeenCalledWith(photosUrl, { signal: expect.any(AbortSignal) })
  expect((download as HTMLButtonElement).disabled).toBe(true)
  const split = bytes.indexOf(0xc3) + 1
  await act(async () => stream.enqueue(bytes.slice(0, split)))
  expect(screen.getByRole('status').textContent).toBe(`Downloading… ${Math.floor(split / bytes.length * 100)}%`)
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInstanceOf(HTMLButtonElement)

  await act(async () => {
    stream.enqueue(bytes.slice(split))
    stream.close()
  })
  expect(screen.getByRole('status').textContent).toBe('Downloaded 1 row.')
  expect((download as HTMLButtonElement).disabled).toBe(false)
})

it.each([
  ['missing length', {}, false],
  ['invalid length', { 'Content-Length': '1024.5' }, false],
  ['compressed length', { 'Content-Length': '2048', 'Content-Encoding': 'gzip' }, false],
  ['CORS response with unknown encoding', { 'Content-Length': '2048' }, true],
] as const)('shows kilobytes for %s and permits cancellation', async (_, headers, cors) => {
  const { stream, response } = streamedResponse(headers)
  if (cors) Object.defineProperty(response, 'type', { value: 'cors' })
  const fetchMock = vi.fn().mockResolvedValue(response)
  renderDownload(fetchMock)

  await act(async () => stream.enqueue(new Uint8Array(1024)))
  expect(screen.getByRole('status').textContent).toBe('Downloading… 1.0 KB')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true)
  expect(screen.getByRole('status').textContent).toBe('Download cancelled.')
  await act(async () => stream.close())
})

it('keeps Cancel available while bytes cannot be measured and ignores late results after retry', async () => {
  let finishCancelledDownload!: (value: unknown) => void
  const cancelledDownload = new Promise((resolve) => { finishCancelledDownload = resolve })
  const json = vi.fn().mockReturnValue(cancelledDownload)
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, body: null, json })
    .mockResolvedValueOnce(new Response(payload))
  const download = renderDownload(fetchMock)

  await waitFor(() => expect(json).toHaveBeenCalledOnce())
  expect(screen.getByRole('status').textContent).toBe('Downloading…')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true)
  expect(screen.getByRole('status').textContent).toBe('Download cancelled.')

  fireEvent.click(download)
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Downloaded 1 row.'))
  await act(async () => finishCancelledDownload([...photos, ...photos]))
  expect(screen.getByRole('status').textContent).toBe('Downloaded 1 row.')
})

it.each([
  ['HTTP', () => Promise.resolve(new Response(null, { status: 503 })), 'HTTP 503'],
  ['network', () => Promise.reject(new TypeError('Network unavailable.')), 'Network unavailable.'],
  ['JSON', () => Promise.resolve(new Response('{')), 'invalid JSON'],
  ['schema', () => Promise.resolve(new Response('[{}]')), 'unexpected dataset'],
] as const)('reports a %s error and allows retry', async (_, failure, message) => {
  const fetchMock = vi.fn().mockImplementationOnce(failure).mockResolvedValueOnce(new Response(payload))
  const download = renderDownload(fetchMock)

  expect((await screen.findByRole('alert')).textContent).toContain(message)
  fireEvent.click(download)
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Downloaded 1 row.'))
  expect(screen.queryByRole('alert')).toBeNull()
})

it('returns only the typed row fields needed by the table', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(payload)))

  await expect(downloadPhotos(new AbortController().signal, vi.fn())).resolves.toEqual([
    { id: 1, albumId: 2, title: 'Café' },
  ])
})

it('cancels the body of an HTTP error response', async () => {
  const cancel = vi.fn()
  const response = new Response(new ReadableStream({ cancel }), { status: 503 })
  const fetchMock = vi.fn().mockResolvedValue(response)
  renderDownload(fetchMock)

  expect((await screen.findByRole('alert')).textContent).toContain('HTTP 503')
  expect(cancel).toHaveBeenCalledOnce()
})
