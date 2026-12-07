import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { PhotoRow } from '../download/downloadPhotos'
import { HighlightedMatch, matchPhotoCell } from '../search/photoMatch'
import { PhotoSearchInput } from '../search/PhotoSearchInput'
import './photoTable.css'

const column = createColumnHelper<PhotoRow>()
const columns = [
  column.accessor('id', { header: 'ID' }),
  column.accessor('albumId', { header: 'Album ID' }),
  column.accessor('title', { header: 'Title' }),
]
const getRowId = (row: PhotoRow) => String(row.id)
const minimumHeaderHeight = 44

export function PhotoTable({ photos }: { photos: PhotoRow[] }) {
  const viewport = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLTableSectionElement>(null)
  const [headerHeight, setHeaderHeight] = useState(minimumHeaderHeight)
  const [query, setQuery] = useState('')
  const previousQuery = useRef(query)

  useLayoutEffect(() => {
    const element = header.current
    if (!element) return

    const measure = () => setHeaderHeight(element.offsetHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const table = useReactTable({
    data: photos,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: matchPhotoCell,
    state: { globalFilter: query },
  })
  const { rows } = table.getRowModel()
  const getItemKey = useCallback((index: number) => rows[index].id, [rows])
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => viewport.current,
    getItemKey,
    estimateSize: () => 44,
    scrollMargin: headerHeight,
    overscan: 5,
    anchorTo: 'end',
  })
  const virtualRows = virtualizer.getVirtualItems()
  const first = virtualRows[0]
  const last = virtualRows.at(-1)
  const paddingBefore = first ? first.start - headerHeight : 0
  const paddingAfter = last ? virtualizer.getTotalSize() - (last.end - headerHeight) : 0

  useLayoutEffect(() => {
    if (previousQuery.current === query) return

    previousQuery.current = query
    virtualizer.scrollToOffset(0)
  }, [query, virtualizer])

  return (
    <>
      <PhotoSearchInput onQueryChange={setQuery} />
      {rows.length === 0 && <p className="photo-search-empty" role="status">No matching photos.</p>}
      <div
          className="photo-table-viewport"
          ref={viewport}
          role="region"
          aria-label="Photo data"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'End' && event.target === event.currentTarget) {
              event.preventDefault()
              virtualizer.scrollToEnd()
            }
          }}
        >
          <table className="photo-table" aria-label="Downloaded photos" aria-rowcount={rows.length + 1}>
            <colgroup>
              <col className="photo-id-column" />
              <col className="photo-album-column" />
              <col />
            </colgroup>
            <thead ref={header}>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id} aria-rowindex={1} style={{ height: minimumHeaderHeight }}>
                  {group.headers.map((header) => (
                    <th key={header.id} scope="col">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {paddingBefore > 0 && <SpacerRow height={paddingBefore} />}
              {virtualRows.map((item) => {
                const row = rows[item.index]
                return (
                  <tr
                    key={row.id}
                    data-index={item.index}
                    aria-rowindex={item.index + 2}
                    ref={virtualizer.measureElement}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        <HighlightedMatch text={String(cell.getValue())} query={query} />
                      </td>
                    ))}
                  </tr>
                )
              })}
              {paddingAfter > 0 && <SpacerRow height={paddingAfter} />}
            </tbody>
          </table>
      </div>
    </>
  )
}

function SpacerRow({ height }: { height: number }) {
  return <tr aria-hidden="true"><td colSpan={columns.length} style={{ height }} /></tr>
}
