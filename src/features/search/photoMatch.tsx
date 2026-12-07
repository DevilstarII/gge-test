import type { FilterFn } from '@tanstack/react-table'
import type { PhotoRow } from '../download/downloadPhotos'

function literalPattern(query: string) {
  return query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

type Matcher = (text: string) => boolean

export const matchPhotoCell: FilterFn<PhotoRow> = (row, columnId, matches: Matcher) =>
  matches(String(row.getValue(columnId)))

matchPhotoCell.resolveFilterValue = (query: string): Matcher => {
  let pattern: RegExp | undefined
  return (text) => {
    if (query.length > text.length) return false

    pattern ??= new RegExp(literalPattern(query), 'iu')
    return pattern.test(text)
  }
}

export function HighlightedMatch({ text, query }: { text: string; query: string }) {
  if (!query || query.length > text.length) return text

  const pattern = new RegExp(literalPattern(query), 'giu')
  const parts = []
  let end = 0

  for (const match of text.matchAll(pattern)) {
    const start = match.index
    parts.push(text.slice(end, start), <mark key={start}>{match[0]}</mark>)
    end = start + match[0].length
  }

  return <>{parts}{text.slice(end)}</>
}
