CREATE TABLE accounts (
 id TEXT PRIMARY KEY NOT NULL,
 provider_id TEXT NOT NULL,
 display_name TEXT NOT NULL CHECK(length(trim(display_name)) BETWEEN 1 AND 100),
 auth_method TEXT NOT NULL CHECK(auth_method IN ('account','api_key')),
 position INTEGER NOT NULL CHECK(position >= 0),
 enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 last_checked_at TEXT,
 last_used_at TEXT
);
CREATE INDEX accounts_order ON accounts(position, id);
