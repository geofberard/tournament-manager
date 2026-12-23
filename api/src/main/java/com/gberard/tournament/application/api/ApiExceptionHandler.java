package com.gberard.tournament.application.api;

import com.gberard.tournament.application.photo.TeamHasPhotosException;
import com.gberard.tournament.domain.exception.GameWriteException;
import com.gberard.tournament.domain.exception.PhaseHierarchyCycleException;
import com.gberard.tournament.domain.exception.PhaseHasChildrenException;
import com.gberard.tournament.domain.exception.PhaseInUseException;
import com.gberard.tournament.domain.exception.TeamInUseException;
import com.gberard.tournament.generated.model.ErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(GameWriteException.class)
    public ResponseEntity<ErrorResponse> handleGameWrite(GameWriteException exception) {
        HttpStatus status = switch (exception.reason()) {
            case TEAM_NOT_FOUND, PHASE_NOT_FOUND, GAME_NOT_FOUND, SOURCE_GAME_NOT_FOUND -> HttpStatus.NOT_FOUND;
            case GAME_IN_USE, GAME_CONTESTANTS_PENDING -> HttpStatus.CONFLICT;
            default -> HttpStatus.BAD_REQUEST;
        };
        return ResponseEntity.status(status)
                .body(new ErrorResponse(exception.reason().name(), exception.getMessage()));
    }

    @ExceptionHandler(PhaseHasChildrenException.class)
    public ResponseEntity<ErrorResponse> handlePhaseHasChildren(PhaseHasChildrenException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("PHASE_HAS_CHILDREN", exception.getMessage()));
    }

    @ExceptionHandler(PhaseHierarchyCycleException.class)
    public ResponseEntity<ErrorResponse> handlePhaseHierarchyCycle(PhaseHierarchyCycleException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("PHASE_HIERARCHY_CYCLE", exception.getMessage()));
    }

    @ExceptionHandler(TeamInUseException.class)
    public ResponseEntity<ErrorResponse> handleTeamInUse(TeamInUseException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("TEAM_IN_USE", exception.getMessage()));
    }

    @ExceptionHandler(TeamHasPhotosException.class)
    public ResponseEntity<ErrorResponse> handleTeamHasPhotos(TeamHasPhotosException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("TEAM_HAS_PHOTOS", exception.getMessage()));
    }

    @ExceptionHandler(PhaseInUseException.class)
    public ResponseEntity<ErrorResponse> handlePhaseInUse(PhaseInUseException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("PHASE_IN_USE", exception.getMessage()));
    }
}
