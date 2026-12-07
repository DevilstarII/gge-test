import { DownloadControls } from './features/download/DownloadControls'
import { usePhotoDownload } from './features/download/usePhotoDownload'

export default function App() {
  const { rows, state, start, cancel } = usePhotoDownload()

  return (
    <main>
      <h1>JSON Data Explorer</h1>
      <DownloadControls state={state} rowCount={rows.length} onDownload={start} onCancel={cancel} />
    </main>
  )
}
