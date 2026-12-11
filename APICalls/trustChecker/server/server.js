const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();

app.set('trust proxy', 1);
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "16kb" }));

app.use((req, res, next) => {
   console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
   next();
});

const limiter = rateLimit({
   windowMs: 15 * 60 * 1000,
   max: 100,
   message: { error: "Too many requests from this IP, please try again later." },
   standardHeaders: true,
   legacyHeaders: false,
});
app.use(limiter);

const db = require("./db");

function normalizeDomain(url) {
   try {
      const u = new URL(url);
      if (!["http:", "https:"].includes(u.protocol)) return null;
      return u.hostname.toLowerCase().replace(/^www\./, "");
   } catch {
      try {
         const u = new URL(`https://${url}`);
         return u.hostname.toLowerCase().replace(/^www\./, "");
      } catch {
         return null;
      }
   }
}

function badRequest(res, message) {
   return res.status(400).json({ error: message });
}

function getCommunityStats(domain, callback) {
   db.get(
      "SELECT AVG(rating) AS communityRating, COUNT(*) AS votes FROM ratings WHERE url = ?",
      [domain],
      (err, row) => {
      if (err) {
         console.error("DB Error:", err);
         return callback(err);
      }

      if (!row || row.votes === 0) {
         return callback(null, { communityRating: null, votes: 0 });
      }

      return callback(null, {
         communityRating: Number(row.communityRating).toFixed(2),
         votes: row.votes,
      });
   });
}

app.get("/health", (_req, res) => {
   res.json({ ok: true });
});

app.post("/check", (req, res) => {
   const { url } = req.body;
   if (typeof url !== "string") return badRequest(res, "Invalid url");
   if (url.length > 2048) {
      return badRequest(res, "URL too long");
   }

   const domain = normalizeDomain(url);
   if (!domain) {
      return badRequest(res, "Invalid url");
   }

   getCommunityStats(domain, (err, stats) => {
      if (err) {
         return res.status(500).json({ error: "Database read error" });
      }

      res.json({
         communityRating: stats.communityRating,
         votes: stats.votes,
      });
   });
});

app.post("/rate", (req, res) => {
   const { url, rating } = req.body;
   if (typeof url !== "string") {
      return badRequest(res, "Invalid url");
   }
   if (typeof rating !== "number") {
      return badRequest(res, "Invalid rating");
   }
   if (!Number.isInteger(rating)) {
      return badRequest(res, "Rating must be 0 or 1");
   }
   if (rating < 0 || rating > 1) {
      return badRequest(res, "Invalid rating");
   }

   if (url.length > 2048) {
      return badRequest(res, "URL too long");
   }
   const domain = normalizeDomain(url);
   if (!domain) {
      return badRequest(res, "Invalid url");
   }

   db.run(
      "INSERT INTO ratings (url, rating) VALUES (?, ?)",
      [domain, rating], (err) => {
         if (err) return res.status(500).json({ error: "Database write error" });

         getCommunityStats(domain, (statsErr, stats) => {
            if (statsErr) return res.status(500).json({ error: "Database read error" });

            res.json({
               ok: true,
               communityRating: stats.communityRating,
               votes: stats.votes,
               domain,
            });
         });
      });
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, "0.0.0.0", () => {
   console.log(`API running on port ${PORT}`);
});
