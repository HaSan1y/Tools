const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.use((req, res, next) => {
   console.log(`[${new Date().toISOString()}] ${req.ip} - ${req.method} ${req.originalUrl}`);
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

const suspiciousWords = ["subscribe", "premium", "buy", "unlock", "trial", "payment", "credit card"];

const trustedFreeSites = ["google.com", "amazon.com", "twitter.com", "facebook.com", "instagram.com", "tiktok.com", "linkedin.com", "pinterest.com", "snapchat.com", "twitch.tv", "x.com", "youtube.com", "reddit.com", "wikipedia.org"];

const weights = {
   subscribe: 2,
   premium: 2,
   buy: 1,
   unlock: 2,
   trial: 1,
   "credit card": 3,
};

const timeWastingSignals = [
   "infinite scroll",
   "recommended for you",
   "you might also like",
   "trending",
   "watch next"
];

function normalizeDomain(url) {
   try {
      const u = new URL(url);
      return u.hostname.replace("www.", "");
   } catch {
      try {
         const u = new URL(`https://${url}`);
         return u.hostname.replace("www.", "");
      } catch {
         return null;
      }
   }
}

function badRequest(res, message) {
   return res.status(400).json({ error: message });
}

function getCommunityStats(domain, callback) {
   db.all("SELECT rating FROM ratings WHERE url = ?", [domain], (err, rows) => {
      if (err) {
         console.error("DB Error:", err);
         return callback(err);
      }

      if (rows.length === 0) {
         return callback(null, { communityRating: null, votes: 0 });
      }

      const sum = rows.reduce((a, b) => a + b.rating, 0);
      return callback(null, {
         communityRating: (sum / rows.length).toFixed(2),
         votes: rows.length,
      });
   });
}

app.get("/health", (_req, res) => {
   res.json({ ok: true });
});

app.post("/check", (req, res) => {
   const { text, url } = req.body;
   if (!text || !url) {
      return badRequest(res, "Missing text or url");
   }
   if (typeof text !== "string" || typeof url !== "string") {
      return badRequest(res, "Invalid text or url");
   }
   if (text.length > 50000) {
      return badRequest(res, "Text too long");
   }
   if (url.length > 100) {
      return badRequest(res, "URL too long");
   }

   const domain = normalizeDomain(url);
   if (!domain) {
      return badRequest(res, "Invalid url");
   }

   const isTrustedSite = trustedFreeSites.includes(domain);
   let wasteScore = 0;

   timeWastingSignals.forEach(word => {
      if (text.toLowerCase().includes(word)) {
         wasteScore++;
      }
   });
   let score = 0;

   for (let word in weights) {
      if (text.toLowerCase().includes(word)) {
         score += weights[word];
      }
   }

   let result = "FREE";
   if (!isTrustedSite) {
      if (score >= 3) result = "PAID";
      else if (score > 0) result = "SUSPICIOUS";
   }

   let verdict = result;

   if (wasteScore >= 2) {
      verdict = "TIME_WASTER";
   }

   getCommunityStats(domain, (err, stats) => {
      if (err) {
         return res.status(500).json({ error: "Database read error" });
      }

      res.json({
         result,
         verdict,
         score,
         communityRating: stats.communityRating,
         votes: stats.votes,
         note: isTrustedSite ? "Trusted site" : undefined,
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
