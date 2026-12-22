INSERT INTO settings (key, value) VALUES
  ('josh__mr_quotes_sort', 'asc'),
  ('josh__mr_clips_sort',  'asc')
ON CONFLICT (key) DO NOTHING;