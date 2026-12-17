import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminGamesTableToolbar } from './AdminGamesTableToolbar'

vi.mock('@mui/x-data-grid', () => ({
  ColumnsPanelTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Toolbar: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ToolbarButton: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>,
  useGridRootProps: () => ({
    disableColumnSelector: false,
    slots: { columnSelectorIcon: () => null },
  }),
}))

describe('AdminGamesTableToolbar', () => {
  afterEach(cleanup)

  it('should hide bulk actions without selected games', () => {
    // GIVEN / WHEN
    render(
      <AdminGamesTableToolbar
        onBulkDelete={vi.fn()}
        onBulkEdit={vi.fn()}
        onClearSelection={vi.fn()}
        selectedGameCount={0}
      />,
    )

    // THEN
    expect(
      screen.queryByRole('button', { name: 'Modifier les matchs sélectionnés' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument()
  })

  it('should display selected games and trigger bulk edition', () => {
    // GIVEN
    const onBulkEdit = vi.fn()
    render(
      <AdminGamesTableToolbar
        onBulkDelete={vi.fn()}
        onBulkEdit={onBulkEdit}
        onClearSelection={vi.fn()}
        selectedGameCount={2}
      />,
    )

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Modifier les matchs sélectionnés' }))

    // THEN
    expect(screen.getByText('2 matchs sélectionnés')).toBeInTheDocument()
    expect(onBulkEdit).toHaveBeenCalledOnce()
  })
})
