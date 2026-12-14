ALTER TABLE messages ADD COLUMN activity TEXT CHECK(activity IS NULL OR length(CAST(activity AS BLOB)) <= 98304);
ALTER TABLE messages ADD COLUMN effective_mode TEXT;
ALTER TABLE messages ADD COLUMN actual_model TEXT;
