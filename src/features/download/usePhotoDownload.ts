import { useEffect, useRef, useState } from 'react'
import { downloadPhotos } from './downloadPhotos'
import type { DownloadProgress, PhotoRow } from './downloadPhotos'

export type DownloadState =
  | { kind: 'idle' }
  | { kind: 'active'; progress: DownloadProgress }
  | { kind: 'cancelled' }
  | { kind: 'complete' }
  | { kind: 'error'; message: string }

export function usePhotoDownload() {
  const [state, setState] = useState<DownloadState>({ kind: 'idle' })
  const [rows, setRows] = useState<PhotoRow[]>([])
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => {
    const active = request.current
    request.current = null
    active?.abort()
  }, [])

  async function start() {
    if (request.current) return

    const controller = new AbortController()
    request.current = controller
    setState({ kind: 'active', progress: { kind: 'loading' } })

    try {
      const result = await downloadPhotos(controller.signal, (progress) => {
        if (request.current === controller) setState({ kind: 'active', progress })
      })
      if (request.current !== controller) return
      setRows(result)
      setState({ kind: 'complete' })
    } catch (error) {
      if (request.current !== controller) return
      const message = error instanceof SyntaxError
        ? 'The server returned invalid JSON.'
        : error instanceof Error ? error.message : 'Try again.'
      setState({ kind: 'error', message })
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  function cancel() {
    const active = request.current
    if (!active) return

    request.current = null
    active.abort()
    setState({ kind: 'cancelled' })
  }

  return { rows, state, start, cancel }
}
