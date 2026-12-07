import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import { PhotoTable } from '../src/features/table/PhotoTable'

beforeEach(() => {
  // jsdom provides the scroll events, but leaves layout dimensions at zero.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(720)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(440)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(44)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('mounts a small subset of 1,200 rows and reaches the last row when scrolled', () => {
  const photos = Array.from({ length: 1_200 }, (_, index) => ({
    id: index + 1,
    albumId: Math.floor(index / 50) + 1,
    title: `Photo ${index + 1}`,
  }))
  render(<PhotoTable photos={photos} />)

  const table = screen.getByRole('table', { name: 'Downloaded photos' })
  expect(table.getAttribute('aria-rowcount')).toBe('1201')
  expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
    'ID', 'Album ID', 'Title',
  ])
  expect(within(table).getByRole('cell', { name: 'Photo 1' })).toBeInstanceOf(HTMLTableCellElement)
  const countMountedRows = () => within(table).getAllByRole('row').length
  expect(countMountedRows()).toBeLessThan(30)
  expect(within(table).queryByRole('cell', { name: 'Photo 1200' })).toBeNull()

  const viewport = screen.getByRole('region', { name: 'Photo data' })
  fireEvent.scroll(viewport, { target: { scrollTop: (1_201 * 44) - 440 } })
  const finalCell = within(table).getByRole('cell', { name: 'Photo 1200' })
  expect(finalCell.closest('tr')?.getAttribute('aria-rowindex')).toBe('1201')
  expect(within(table).queryByRole('cell', { name: 'Photo 1' })).toBeNull()
  expect(countMountedRows()).toBeLessThan(30)
})

it('populates the table after a successful download', async () => {
  const photos = [{ id: 8, albumId: 2, title: 'Downloaded photo' }]
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(photos))))
  render(<App />)

  expect(screen.queryByRole('table')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Download data' }))

  const table = await screen.findByRole('table', { name: 'Downloaded photos' })
  expect(within(table).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
    '8', '2', 'Downloaded photo',
  ])
})
