CREATE TABLE IF NOT EXISTS wallpapers (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_id TEXT NOT NULL,
  description_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('nature','fantasy','space','cyberpunk','abstract','architecture')),
  orientation TEXT NOT NULL CHECK(orientation IN ('desktop','mobile','ultrawide','square')),
  resolution TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  format TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  object_key TEXT NOT NULL,
  generator TEXT NOT NULL,
  prompt TEXT NOT NULL,
  license TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  downloads INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_wallpapers_public ON wallpapers(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallpapers_category ON wallpapers(category, status);
CREATE INDEX IF NOT EXISTS idx_wallpapers_slug ON wallpapers(slug);
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(ip_hash, attempted_at);
