ALTER TABLE accounts ADD COLUMN lifecycle TEXT NOT NULL DEFAULT 'active' CHECK(lifecycle IN ('pending','active','cleanup_required'));
