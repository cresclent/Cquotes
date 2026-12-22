DROP TABLE IF EXISTS settings;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES ('ceranick_quotes_sort', 'asc') ON CONFLICT DO NOTHING;
INSERT INTO settings (key, value) VALUES ('ceranick_clips_sort', 'asc') ON CONFLICT DO NOTHING;
INSERT INTO settings (key, value) VALUES ('dorkusgiganticus_quotes_sort', 'asc') ON CONFLICT DO NOTHING;
INSERT INTO settings (key, value) VALUES ('dorkusgiganticus_clips_sort', 'asc') ON CONFLICT DO NOTHING;
INSERT INTO settings (key, value) VALUES ('cresclent_quotes_sort', 'asc') ON CONFLICT DO NOTHING;
INSERT INTO settings (key, value) VALUES ('cresclent_clips_sort', 'asc') ON CONFLICT DO NOTHING;