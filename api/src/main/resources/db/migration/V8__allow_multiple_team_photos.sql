ALTER TABLE team_photos RENAME TO team_photos_v7;

CREATE TABLE team_photos_v8
(
    id           VARCHAR(36)  PRIMARY KEY,
    team_id      VARCHAR(255) NOT NULL,
    storage_key  VARCHAR(64)  NOT NULL UNIQUE,
    content_type VARCHAR(32)  NOT NULL,
    size_bytes   BIGINT       NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT team_photos_v8_team_fk FOREIGN KEY (team_id) REFERENCES teams (id)
);

INSERT INTO team_photos_v8 (id, team_id, storage_key, content_type, size_bytes, created_at)
SELECT id, team_id, storage_key, content_type, size_bytes, created_at
FROM team_photos_v7;

DROP TABLE team_photos_v7;
ALTER TABLE team_photos_v8 RENAME TO team_photos;

CREATE INDEX team_photos_team_created_idx ON team_photos (team_id, created_at DESC, id);
