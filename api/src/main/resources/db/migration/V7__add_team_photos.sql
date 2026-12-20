CREATE TABLE team_photos
(
    id           VARCHAR(36)  PRIMARY KEY,
    team_id      VARCHAR(255) NOT NULL UNIQUE,
    storage_key  VARCHAR(64)  NOT NULL UNIQUE,
    content_type VARCHAR(32)  NOT NULL,
    size_bytes   BIGINT       NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT team_photos_team_fk FOREIGN KEY (team_id) REFERENCES teams (id)
);
