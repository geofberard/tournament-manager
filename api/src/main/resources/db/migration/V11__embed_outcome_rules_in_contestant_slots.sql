DROP TABLE game_contestant_slots;
DROP TABLE game_outcome_contestants;
DROP TABLE game_dependency_lock;

CREATE TABLE game_contestant_slots
(
    game_id        VARCHAR(255) NOT NULL REFERENCES games (id) ON DELETE CASCADE,
    slot           INTEGER      NOT NULL,
    team_id        VARCHAR(255) REFERENCES teams (id),
    source_game_id VARCHAR(255) REFERENCES games (id),
    outcome        VARCHAR(6) CHECK (outcome IN ('WINNER', 'LOSER')),
    PRIMARY KEY (game_id, slot),
    CHECK (team_id IS NOT NULL OR source_game_id IS NOT NULL),
    CHECK ((source_game_id IS NULL) = (outcome IS NULL))
);

CREATE INDEX game_contestant_slots_team_idx ON game_contestant_slots (team_id);
CREATE INDEX game_contestant_slots_source_idx ON game_contestant_slots (source_game_id);
