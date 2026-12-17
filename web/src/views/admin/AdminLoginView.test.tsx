import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminLoginView } from './AdminLoginView'

describe('AdminLoginView', () => {
  afterEach(cleanup)

  it('toggles password visibility without submitting the form', () => {
    const onLogin = vi.fn()
    render(<AdminLoginView onLogin={onLogin} />)
    const password = screen.getByLabelText(/^Mot de passe/)
    fireEvent.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }))
    expect(password).toHaveAttribute('type', 'text')
    fireEvent.click(screen.getByRole('button', { name: 'Masquer le mot de passe' }))
    expect(password).toHaveAttribute('type', 'password')
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('should call the login handler with credentials', async () => {
    // GIVEN
    const onLogin = vi.fn().mockResolvedValue(undefined)

    render(
      <ThemeProvider theme={createTheme()}>
        <AdminLoginView onLogin={onLogin} />
      </ThemeProvider>,
    )

    fireEvent.change(screen.getByRole('textbox', { name: /nom d'utilisateur/i }), { target: { value: 'admin' } })
    const passwordInput = document.querySelector('input[type="password"]')

    expect(passwordInput).not.toBeNull()

    fireEvent.change(passwordInput!, { target: { value: 'admin123' } })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    // THEN
    expect(onLogin).toHaveBeenCalledWith('admin', 'admin123')
  })
})
