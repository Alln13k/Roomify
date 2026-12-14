CREATE TABLE provider_sessions(
 id INTEGER PRIMARY KEY,
 conversation TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 account TEXT NOT NULL, provider TEXT, label TEXT, provider_name TEXT,
 thread TEXT NOT NULL, model TEXT, effective_mode TEXT,
 started TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, ended TEXT, reason TEXT
);
CREATE UNIQUE INDEX one_active ON provider_sessions(conversation) WHERE ended IS NULL;
ALTER TABLE messages ADD COLUMN session INTEGER REFERENCES provider_sessions(id) ON DELETE CASCADE;
CREATE INDEX session_messages ON messages(session,id);
INSERT INTO provider_sessions(conversation,account,provider,label,thread,model,started)
 SELECT c.id,c.owner,a.provider_id,a.display_name,c.thread,c.model,
 COALESCE((SELECT MIN(created) FROM messages WHERE conversation=c.id),c.updated,CURRENT_TIMESTAMP)
 FROM conversations c LEFT JOIN accounts a ON a.id=c.owner WHERE c.owner IS NOT NULL AND c.thread IS NOT NULL;
UPDATE messages SET session=(SELECT id FROM provider_sessions WHERE conversation=messages.conversation);
CREATE TABLE switch_proposals(
 conversation TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 at INTEGER NOT NULL DEFAULT (unixepoch())
);
