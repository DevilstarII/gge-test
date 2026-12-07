import { useEffect, useId, useState } from 'react'
import './photoSearch.css'

export function PhotoSearchInput({ onQueryChange }: { onQueryChange: (query: string) => void }) {
  const [value, setValue] = useState('')
  const id = useId()

  useEffect(() => {
    const timer = window.setTimeout(() => onQueryChange(value), 300)
    return () => window.clearTimeout(timer)
  }, [value, onQueryChange])

  return (
    <div className="photo-search">
      <label htmlFor={id}>Search photos</label>
      <input id={id} type="search" value={value} onChange={(event) => setValue(event.target.value)} />
    </div>
  )
}
