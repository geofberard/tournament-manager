CREATE TABLE game_outcome_contestants
(
    id             VARCHAR(255) PRIMARY KEY,
    source_game_id VARCHAR(255) NOT NULL,
    outcome        VARCHAR(6)   NOT NULL,
    CONSTRAINT game_outcome_contestants_source_game_fk FOREIGN KEY (source_game_id) REFERENCES games (id),
    CONSTRAINT game_outcome_contestants_outcome_check CHECK (outcome IN ('WINNER', 'LOSER'))
);

CREATE INDEX game_outcome_contestants_source_game_idx ON game_outcome_contestants (source_game_id);
