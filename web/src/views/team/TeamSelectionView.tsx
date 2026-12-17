import { LoginLayout } from '../../components/shared/LoginLayout'
import { TeamLoginCard } from '../../components/team/TeamLoginCard'
import { useTeams } from '../../hooks/useTeams'
import type { Team } from '../../services/teamsService'

type TeamSelectionViewProps = {
  onTeamChange: (teams: Team[], teamId: string) => void
}

export const TeamSelectionView = ({ onTeamChange }: TeamSelectionViewProps) => {
  const { errorMessage, isLoading, teams } = useTeams({ refreshInterval: 10_000 })

  return (
    <LoginLayout variant="team">
      <TeamLoginCard
        currentTeam={null}
        errorMessage={errorMessage}
        isLoading={isLoading}
        onTeamChange={(teamId) => onTeamChange(teams, teamId)}
        teams={teams}
      />
    </LoginLayout>
  )
}
