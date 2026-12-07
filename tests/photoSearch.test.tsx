import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PhotoTable } from '../src/features/table/PhotoTable'

const photos = Array.from({ length: 1_200 }, (_, index) => ({
  id: index + 1,
  albumId: index === 1_199 ? 777 : 1,
  title: index === 1_199 ? 'A.B and a.b in the same title' : `Photo ${index + 1}`,
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(720)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(440)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(44)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function renderSearch() {
  render(<PhotoTable photos={photos} />)

  const search = screen.getByRole('searchbox', { name: 'Search photos' })
  const viewport = screen.getByRole('region', { name: 'Photo data' })
  const table = within(viewport).getByRole('table')

  // Simulate the scroll event the browser delivers after a programmatic reset.
  viewport.scrollTo = (options?: ScrollToOptions | number, y?: number) => {
    const top = typeof options === 'number' ? y : options?.top
    viewport.scrollTop = top ?? viewport.scrollTop
    window.setTimeout(() => fireEvent.scroll(viewport), 0)
  }

  function type(value: string) {
    fireEvent.change(search, { target: { value } })
  }

  function advance(ms: number) {
    act(() => vi.advanceTimersByTime(ms))
  }

  return { search, viewport, table, type, advance }
}

it('waits 300 ms after the last edit and highlights all literal matches beyond the initial viewport', () => {
  const { search, table, type, advance } = renderSearch()
  expect(search).toBeInstanceOf(HTMLInputElement)
  expect(screen.queryByRole('button')).toBeNull()
  expect(table.getAttribute('aria-rowcount')).toBe('1201')
  expect(within(table).queryByRole('cell', { name: photos[1199].title })).toBeNull()

  type('no earlier match')
  advance(200)
  type('a.b')
  advance(299)
  expect(table.getAttribute('aria-rowcount')).toBe('1201')

  advance(1)
  expect(table.getAttribute('aria-rowcount')).toBe('2')
  const result = within(table).getByRole('cell', { name: photos[1199].title })
  expect(Array.from(result.querySelectorAll('mark'), (mark) => mark.textContent)).toEqual(['A.B', 'a.b'])
})

it('searches and highlights numeric columns, resets scroll, and restores every row when cleared', () => {
  const { viewport, table, type, advance } = renderSearch()
  fireEvent.scroll(viewport, { target: { scrollTop: 1_000 } })
  expect(within(table).queryByRole('cell', { name: 'Photo 1' })).toBeNull()

  type('777')
  advance(300)
  expect(viewport.scrollTop).toBe(0)
  advance(1)
  expect(table.getAttribute('aria-rowcount')).toBe('3')
  const results = within(table).getAllByRole('cell', { name: '777' })
  expect(results.map((cell) => cell.querySelector('mark')?.textContent)).toEqual(['777', '777'])

  type('')
  advance(300)
  advance(1)
  expect(table.getAttribute('aria-rowcount')).toBe('1201')
  expect(within(table).getByRole('cell', { name: 'Photo 1' })).toBeInstanceOf(HTMLTableCellElement)
  expect(table.querySelector('mark')).toBeNull()
})

it('shows an empty state for zero matches and removes it when cleared', () => {
  const { table, type, advance } = renderSearch()
  type('missing title')
  advance(300)

  expect(screen.getByRole('status').textContent).toBe('No matching photos.')
  expect(within(table).queryByRole('cell')).toBeNull()

  type('')
  advance(300)
  expect(screen.queryByRole('status')).toBeNull()
  expect(table.getAttribute('aria-rowcount')).toBe('1201')
})

it('treats a pasted query longer than any cell as a non-match', () => {
  const { table, type, advance } = renderSearch()
  type('a'.repeat(100_000))
  advance(300)

  expect(screen.getByRole('status').textContent).toBe('No matching photos.')
  expect(within(table).queryByRole('cell')).toBeNull()
})
