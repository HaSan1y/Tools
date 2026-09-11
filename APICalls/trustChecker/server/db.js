const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./data.db");

function normalizeStoredUrl(value) {
   if (!value || typeof value !== "string") return value;

   try {
      return new URL(value).hostname.replace("www.", "");
   } catch {
      return value.replace(/^www\./, "");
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