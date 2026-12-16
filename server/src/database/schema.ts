/**
 * 演示数据库结构（SQLite）。
 *
 * 只建当前前端已经用到的表：内容、问答、用户记录、香牌、好友、群聊。
 * 后续要接 PostgreSQL / MySQL 时，这一层是唯一需要换方言的地方；
 * 业务字段与小程序 src/services/types.ts 对齐。
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '',
  is_guest INTEGER NOT NULL DEFAULT 1,
  serial TEXT NOT NULL,
  city_name TEXT NOT NULL DEFAULT '',
  seal TEXT NOT NULL DEFAULT '香',
  platform TEXT,
  platform_id TEXT,
  joined_at TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_serial ON users(serial);
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_platform
  ON users(platform, platform_id)
  WHERE platform IS NOT NULL AND platform_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS city_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_city_id INTEGER,
  selection_source TEXT NOT NULL CHECK (selection_source IN ('location', 'manual', 'default')),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  intro TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  center_lat REAL NOT NULL,
  center_lng REAL NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS attractions (
  id TEXT PRIMARY KEY,
  city_id INTEGER NOT NULL REFERENCES cities(id),
  name TEXT NOT NULL,
  brief TEXT NOT NULL,
  area TEXT NOT NULL,
  suggest TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  illo TEXT NOT NULL,
  tone TEXT NOT NULL,
  intro_json TEXT NOT NULL DEFAULT '[]',
  address TEXT NOT NULL DEFAULT '',
  hours TEXT NOT NULL DEFAULT '',
  tips_json TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ix_attractions_city ON attractions(city_id);

CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  city_id INTEGER NOT NULL REFERENCES cities(id),
  title TEXT NOT NULL,
  duration TEXT NOT NULL,
  stops_json TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  tips_json TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ix_routes_city ON routes(city_id);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tag TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  city_id INTEGER,
  excerpt TEXT NOT NULL,
  body_json TEXT NOT NULL,
  quote_json TEXT,
  tips_json TEXT,
  source TEXT NOT NULL,
  reviewed_at TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  illo TEXT NOT NULL,
  tone TEXT NOT NULL,
  mark TEXT NOT NULL,
  published_at TEXT NOT NULL,
  collection_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_articles_city ON articles(city_id);
CREATE INDEX IF NOT EXISTS ix_articles_category ON articles(category_id);
CREATE INDEX IF NOT EXISTS ix_articles_published ON articles(published_at);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL,
  title TEXT NOT NULL,
  source TEXT NOT NULL,
  city_id INTEGER,
  keywords_json TEXT NOT NULL,
  content TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS off_scope_keywords (
  keyword TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  city_id INTEGER,
  city_name TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  messages_json TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS ix_conversations_updated ON conversations(user_id, updated_at);

CREATE TABLE IF NOT EXISTS ai_feedback (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_key TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('up', 'down')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, message_key)
);

CREATE TABLE IF NOT EXISTS collections (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, article_id)
);

CREATE TABLE IF NOT EXISTS view_history (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  viewed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, article_id)
);
CREATE INDEX IF NOT EXISTS ix_history_user_time ON view_history(user_id, viewed_at);

CREATE TABLE IF NOT EXISTS plaques (
  uid TEXT PRIMARY KEY,
  city_id INTEGER NOT NULL,
  city_name TEXT NOT NULL,
  name TEXT NOT NULL,
  scent TEXT NOT NULL,
  note TEXT NOT NULL,
  story TEXT,
  cover TEXT,
  narration TEXT,
  care TEXT NOT NULL,
  unlocks_json TEXT NOT NULL,
  illo TEXT NOT NULL,
  tone TEXT NOT NULL,
  batch TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plaque_bindings (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  uid TEXT NOT NULL REFERENCES plaques(uid) ON DELETE CASCADE,
  bound_at TEXT NOT NULL,
  PRIMARY KEY (user_id, uid)
);
CREATE INDEX IF NOT EXISTS ix_plaque_bindings_user ON plaque_bindings(user_id, bound_at);

CREATE TABLE IF NOT EXISTS friend_requests (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TEXT NOT NULL,
  handled_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_friend_requests_from ON friend_requests(from_id);
CREATE INDEX IF NOT EXISTS ix_friend_requests_to ON friend_requests(to_id);

CREATE TABLE IF NOT EXISTS friendships (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('single', 'group')),
  name TEXT NOT NULL DEFAULT '',
  owner_id TEXT NOT NULL DEFAULT '',
  last_seq INTEGER NOT NULL DEFAULT 0,
  last_message TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS room_members (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_seq INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (room_id, user_id)
);
CREATE INDEX IF NOT EXISTS ix_room_members_user ON room_members(user_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'ok',
  UNIQUE (room_id, seq)
);
CREATE INDEX IF NOT EXISTS ix_messages_room_seq ON messages(room_id, seq);
`
