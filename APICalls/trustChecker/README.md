# Trust Checker — private development notes

Trust Checker has three components:

- `server/` is the legacy Node API on Render, kept as a preview/fallback.
- `cloudflare-worker/` is the durable API at `https://trust-checker-api.hadirekt.workers.dev`, backed by D1 database `trust-checker-ratings` in EU jurisdiction.
- `extension/` is the Chrome extension, packaged separately.

## API deployments

The Cloudflare Worker and D1 database were created on 2026-12-11. Observability and log persistence are disabled. Live `/health`, empty `/check`, and `/rate` write/read responses were verified. The temporary verification vote was deleted and confirmed absent; no real votes were present during setup. Free-tier quotas apply. Votes have no automatic expiry, no voter identity, and no duplicate-vote protection; unverified community scores can be manipulated.

The Render service is `APICalls` at `https://apicalls-x5h3.onrender.com`, rooted at `APICalls/trustChecker/server`. It remains available as fallback from commit `311ab0b8f594bd1d044df3c60482de2f216083af`; auto-deploy is off. Its SQLite filesystem is ephemeral, so it is not the current extension target.

## Extension behavior and packages

The popup analyzes page text locally. For community ratings, it sends only the page scheme and hostname to the API; paths, query parameters, fragments, page text, and detected email are not sent. A vote stores the normalized domain, 0/1 rating, and timestamp. The extension does not detect malware or verify whether a site is trustworthy; its keyword signals and community votes can be wrong or manipulated.

Private package builds:

- `extension-build/trust-checker-1.0.8.zip` is the first package pointing to Cloudflare.
- `extension-build/trust-checker-1.0.9.zip` includes the first Cloudflare release. Private package `1.1.0` is built with the Cloudflare API origin and a visible link to the published privacy policy.

To build a later version, use:

```powershell
.\extension\build-extension.ps1 -ApiBaseUrl "https://trust-checker-api.hadirekt.workers.dev"
```

The script writes to `extension-build/` and refuses to overwrite an existing version's directory or ZIP. Builds are private and are not Chrome Web Store submissions.

## Chrome Web Store release gates

The Cloudflare API has no account identity, duplicate-vote protection, or application-level rate limit. Community votes are not verified and can be manipulated. Free Worker/D1 quotas can temporarily block requests when daily limits are reached.

The reviewed privacy policy is live at https://trust-checker-api.hadirekt.workers.dev/privacy and was verified in a browser. Before submission, link it in the Chrome Web Store dashboard, complete accurate data-use declarations, prepare truthful screenshots, and confirm publisher-account registration state and exact fee. The listing draft is private and describes the tool as a heuristic, not a security scanner. The proposed listing is free, has no paid features, and has not been submitted.

The source candidate remains at `cloudflare-worker/site/privacy-policy-candidate.html`; the Worker serves it at `/privacy` via `cloudflare-worker/src/privacy-policy.js`. The separate `privacy-policy.html` stays a private noindex review draft.
