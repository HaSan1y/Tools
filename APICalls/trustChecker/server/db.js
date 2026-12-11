const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const databasePath = process.env.DATABASE_PATH || path.join(__dirname, "data.db");
if (databasePath !== ":memory:") {
   fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}
const db = new sqlite3.Database(databasePath);

function normalizeStoredUrl(value) {
   if (!value || typeof value !== "string") return value;

   try {
      return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
   } catch {
      try {
         return new URL(`https://${value}`).hostname.toLowerCase().replace(/^www\./, "");
      } catch {
         return value.toLowerCase().replace(/^www\./, "");
      }
   }
}

db.serialize(() => {
   db.run(`
    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT,
      rating INTEGER
    )
  `);

   db.run("CREATE INDEX IF NOT EXISTS idx_ratings_url ON ratings(url)");

   // Migrate historical entries to domain format so voting is aggregated per site.
   db.all("SELECT id, url FROM ratings", (selectErr, rows) => {
      if (selectErr || !rows?.length) return;

      const stmt = db.prepare("UPDATE ratings SET url = ? WHERE id = ?");
      rows.forEach((row) => {
         const normalized = normalizeStoredUrl(row.url);
         if (normalized && normalized !== row.url) {
            stmt.run([normalized, row.id]);
         }
      });
      stmt.finalize();
   });
});

module.exports = db;
