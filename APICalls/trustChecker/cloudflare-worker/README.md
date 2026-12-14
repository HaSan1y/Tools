# Trust Checker API: Cloudflare deployment

The Worker is deployed at **https://trust-checker-api.hadirekt.workers.dev** and uses D1 database `trust-checker-ratings` in the EU jurisdiction. Its `/privacy` route serves the reviewed policy at https://trust-checker-api.hadirekt.workers.dev/privacy. After deployment, the privacy page and `/health` route were verified in Chrome; the D1 binding, disabled logpush, and workers.dev subdomain were confirmed through Cloudflare. The old Render preview remains available as a fallback, but its SQLite store is ephemeral.

## Google Web Store privacy review

The API receives only the normalized website hostname when a user checks or votes. A vote also sends the selected `0` or `1`. It does not receive page text, detected email addresses, or page paths. D1 stores every submitted vote with a timestamp and has no automatic expiry, so the listing disclosures and public privacy policy must say so. Cloudflare may process request metadata under its own service terms. CORS remains open for browser extension clients; it is not an authentication mechanism.

Before a Chrome Web Store submission, link the published privacy policy in the dashboard and make the dashboard data-use declarations match these facts. Do not claim the API is anonymous: Cloudflare can process network metadata. Observability and log persistence are disabled for this Worker.

## Setup after approval

1. Keep the Worker source and `migrations/0001_ratings.sql` together in version control.
2. Bind D1 as `DB` and deploy with the current Cloudflare `cf` CLI when releasing future changes.
3. Keep the extension API base and privacy policy aligned with live endpoint and data behavior.

The free tier has quotas and can reject writes after limits are reached. Do not treat it as a guaranteed or unlimited production database. This public API has no application-level vote rate limit, account identity, or duplicate-vote prevention; community scores can be manipulated. Cloudflare's free Worker and D1 quotas also apply.
