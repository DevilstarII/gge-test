import { DownloadControls } from './features/download/DownloadControls'
import { usePhotoDownload } from './features/download/usePhotoDownload'
import { PhotoTable } from './features/table/PhotoTable'

export default function App() {
  const { rows, state, start, cancel } = usePhotoDownload()

  return (
    <main>
      <h1>JSON Data Explorer</h1>
      <DownloadControls state={state} rowCount={rows.length} onDownload={start} onCancel={cancel} />
      {rows.length > 0 && <PhotoTable photos={rows} />}
    </main>
  )
}
