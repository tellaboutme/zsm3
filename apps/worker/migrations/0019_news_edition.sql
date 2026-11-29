ALTER TABLE news ADD COLUMN edition_json TEXT CHECK (edition_json IS NULL OR json_valid(edition_json));
