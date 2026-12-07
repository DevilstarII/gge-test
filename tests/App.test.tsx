import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from '../src/App'

afterEach(cleanup)

it('renders the starter page heading', () => {
  render(<App />)

  const main = screen.getByRole('main')

  expect(
    screen.getByRole('heading', { level: 1, name: 'JSON Data Explorer' }),
  ).toBeInstanceOf(HTMLHeadingElement)
  expect(main.textContent).toContain('JSON Data Explorer')
})
