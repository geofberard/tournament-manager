import { Alert, Button, IconButton, InputAdornment, Stack, TextField } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import { LoginLayout } from '../../components/shared/LoginLayout'
import { useState, type FormEvent } from 'react'

type AdminLoginViewProps = {
  isLoading?: boolean
  onLogin: (username: string, password: string) => Promise<void>
}

export const AdminLoginView = ({ isLoading = false, onLogin }: AdminLoginViewProps) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    try {
      await onLogin(username, password)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'La connexion a échoué.')
    }
  }

  return (
    <LoginLayout variant="admin">
      <Stack
        component="form"
        spacing={2.5}
        onSubmit={handleSubmit}
        sx={{
          '& .MuiInputLabel-root, & .MuiOutlinedInput-root': { fontFamily: 'inherit' },
          '& .MuiOutlinedInput-root': { borderRadius: 3 },
        }}
      >
        {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
        <TextField
          label="Nom d'utilisateur"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          disabled={isLoading}
          required
        />
        <TextField
          label="Mot de passe"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          disabled={isLoading}
          required
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button
          variant="contained"
          type="submit"
          disabled={isLoading}
          disableElevation
          className="login-action"
          endIcon={<ArrowForwardIcon />}
        >
          {isLoading ? 'Connexion en cours…' : 'Se connecter'}
        </Button>
      </Stack>
    </LoginLayout>
  )
}
