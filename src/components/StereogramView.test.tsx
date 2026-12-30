// Offline or flaky network: the library fetch fails. That must show a retry, not leak an
// unhandled rejection (analytics saw "Failed to fetch" x2 on the landing figure + tile, Dec 2026).
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PARAMS } from '@/domain/params'
import { loadFigure } from '@/library'
import { StereogramView } from './StereogramView'

const offline = () => vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))

afterEach(() => vi.unstubAllGlobals())

describe('library load failure', () => {
  it('a failed load is not cached: the next call fetches again', async () => {
    const fetch = offline()
    vi.stubGlobal('fetch', fetch)
    const id = DEFAULT_PARAMS.scene.kind === 'figure' ? DEFAULT_PARAMS.scene.id : 'smk_discobolus'
    await expect(loadFigure(id)).rejects.toThrow('Failed to fetch')
    await expect(loadFigure(id)).rejects.toThrow('Failed to fetch')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('shows a retry instead of an unhandled rejection', async () => {
    const fetch = offline()
    vi.stubGlobal('fetch', fetch)
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      render(<StereogramView params={DEFAULT_PARAMS} label="pic" />)
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(/could not load/i)
      // the figure and the tile fail separately, then the 40 ms render debounce settles busy
      await waitFor(() => expect(screen.getByTestId('stereogram')).toHaveAttribute('data-busy', '0'))
      const calls = fetch.mock.calls.length
      await userEvent.click(screen.getByRole('button', { name: /try again/i }))
      await waitFor(() => expect(fetch.mock.calls.length).toBeGreaterThan(calls))
      await new Promise((r) => setTimeout(r, 100)) // past the 40 ms render debounce
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})
