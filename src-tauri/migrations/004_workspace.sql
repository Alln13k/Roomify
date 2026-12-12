CREATE TABLE projects(
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, folder TEXT NOT NULL UNIQUE COLLATE NOCASE,
 instructions TEXT NOT NULL DEFAULT '', account TEXT REFERENCES accounts(id) ON DELETE SET NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP, opened TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE conversations(
 id TEXT PRIMARY KEY NOT NULL, project TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL, pinned INTEGER DEFAULT 0, updated TEXT DEFAULT CURRENT_TIMESTAMP,
 context TEXT DEFAULT '[]', thread TEXT, owner TEXT
);
CREATE INDEX by_project ON conversations(project,pinned,updated);
CREATE TABLE messages(
 id INTEGER PRIMARY KEY, conversation TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('user','assistant')), body TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX by_conversation ON messages(conversation,id);
