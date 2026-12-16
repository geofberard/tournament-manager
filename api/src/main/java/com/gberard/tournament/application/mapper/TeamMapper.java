package com.gberard.tournament.application.mapper;

import com.gberard.tournament.generated.model.CreateTeamRequest;
import com.gberard.tournament.generated.model.UpdateTeamRequest;

public final class TeamMapper {

    public static com.gberard.tournament.generated.model.Team toApi(com.gberard.tournament.domain.model.Team team) {
        return new com.gberard.tournament.generated.model.Team()
                .id(team.id())
                .name(team.name())
                .checkedIn(team.checkedIn());
    }

    public static com.gberard.tournament.domain.model.Team toDomain(CreateTeamRequest request) {
        return new com.gberard.tournament.domain.model.Team(null, request.getName());
    }

    public static com.gberard.tournament.domain.model.Team toDomain(
            com.gberard.tournament.domain.model.Team current, UpdateTeamRequest request) {
        boolean checkedIn = request.getCheckedIn() == null ? current.checkedIn() : request.getCheckedIn();
        return new com.gberard.tournament.domain.model.Team(current.id(), request.getName(), checkedIn);
    }
}
