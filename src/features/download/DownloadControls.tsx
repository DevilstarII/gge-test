import type { DownloadState } from './usePhotoDownload'

type Props = {
  state: DownloadState
  rowCount: number
  onDownload: () => void
  onCancel: () => void
}

function getStatus(state: DownloadState, rowCount: number) {
  switch (state.kind) {
    case 'idle':
    case 'error':
      return ''
    case 'cancelled':
      return 'Download cancelled.'
    case 'complete':
      return rowCount === 1 ? 'Downloaded 1 row.' : `Downloaded ${rowCount.toLocaleString()} rows.`
    case 'active':
      switch (state.progress.kind) {
        case 'loading':
          return 'Downloading…'
        case 'percent':
          return `Downloading… ${state.progress.value}%`
        case 'kilobytes':
          return `Downloading… ${state.progress.value.toFixed(1)} KB`
      }
  }
}

export function DownloadControls({ state, rowCount, onDownload, onCancel }: Props) {
  const active = state.kind === 'active'

  return (
    <div className="download">
      <div className="download-actions">
        <button type="button" onClick={onDownload} disabled={active}>Download data</button>
        {active && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <div role="status">{getStatus(state, rowCount)}</div>
      {state.kind === 'error' && <div role="alert">Download failed. {state.message}</div>}
    </div>
  )
}
