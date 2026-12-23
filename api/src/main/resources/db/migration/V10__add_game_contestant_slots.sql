CREATE TABLE game_contestant_slots
(
    game_id         VARCHAR(255) NOT NULL REFERENCES games (id) ON DELETE CASCADE,
    slot            INTEGER      NOT NULL,
    team_id         VARCHAR(255) REFERENCES teams (id),
    game_outcome_id VARCHAR(255) REFERENCES game_outcome_contestants (id),
    PRIMARY KEY (game_id, slot),
    CHECK (team_id IS NOT NULL OR game_outcome_id IS NOT NULL)
);

CREATE INDEX game_contestant_slots_team_idx ON game_contestant_slots (team_id);
CREATE INDEX game_contestant_slots_outcome_idx ON game_contestant_slots (game_outcome_id);

CREATE TABLE game_dependency_lock (id INTEGER PRIMARY KEY);
INSERT INTO game_dependency_lock (id) VALUES (1);

DROP TABLE game_teams;
