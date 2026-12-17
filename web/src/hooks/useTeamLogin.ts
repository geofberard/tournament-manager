import { useState } from 'react'
import type { Team } from '../services/teamsService'
import {
  clearCurrentTeam,
  getCurrentTeam,
  setCurrentTeam as persistCurrentTeam,
} from '../services/currentTeamService'

type UseTeamLoginResult = {
  currentTeam: Team | null
  clearTeamSelection: () => void
  handleTeamChange: (teams: Team[], teamId: string) => void
}

const findSelectedTeam = (teams: Team[], teamId: string) =>
  teams.find((team) => team.id === teamId) ?? null

export function useTeamLogin(): UseTeamLoginResult {
  const [currentTeam, setCurrentTeam] = useState<Team | null>(() => getCurrentTeam())

  const clearTeamSelection = () => {
    setCurrentTeam(null)
    clearCurrentTeam()
  }

  const handleTeamChange = (teams: Team[], teamId: string) => {
    const selectedTeam = findSelectedTeam(teams, teamId)

    if (!selectedTeam) {
      clearTeamSelection()
    } else if (selectedTeam.checkedIn) {
      setCurrentTeam(selectedTeam)
      persistCurrentTeam(selectedTeam)
    }
  }

  return {
    clearTeamSelection,
    currentTeam,
    handleTeamChange,
  }
}
