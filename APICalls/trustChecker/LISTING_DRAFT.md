# Trust Checker — private Chrome Web Store draft

**Status:** private preparation. Submit only after the public privacy-policy URL, screenshots, release ZIP and publisher-account status are checked.

## Store fields

**Name:** Trust Checker — Page Signals

**Short description:** Inspect basic page signals locally and view domain-level community ratings.

**Category:** Productivity (confirm the closest current Chrome Web Store category in the dashboard).

**Language:** English

**Single purpose:** Show a few basic indicators about the page the user explicitly checks, alongside community ratings for that page's domain.

## Description

Trust Checker shows basic page-text cues and browser-measured page indicators for the site you choose to check. It can also show community ratings for that site's domain.

Choose **Check this site** to run the analysis. Page text, detected webmaster email addresses, and browser measurements are processed in your browser. They are not sent to the Trust Checker API. The API receives the page origin (scheme and hostname) to look up community ratings. If you choose a rating, it receives the domain and your 0/1 rating. Votes and timestamps are stored in Cloudflare D1 in the EU until removed by the operator. Cloudflare may process standard network information under its service terms.

The extension does not determine whether a site is trustworthy. It does not detect malware or phishing, verify a business, or guarantee safety. Text cues, browser indicators, and community ratings can be inaccurate or manipulated. Votes are not tied to an account or unique voter identifier in the ratings database. The hosting provider may process request metadata, and duplicate or coordinated votes are not prevented.

No account, advertising, affiliate links, or payment is required to use the extension. The extension has no paid features at this stage.

## Privacy disclosures to select

**Privacy policy URL:** https://trust-checker-api.hadirekt.workers.dev/privacy

**Limited Use statement:** User data is used only to provide, maintain, and secure the disclosed core features. It is not sold, used for advertising, or used for unrelated purposes; Cloudflare processes API requests as the service provider.

Declare the user data that is actually handled: website content processed locally and web browsing activity in the form of the site origin sent to the API. Also disclose the 0/1 rating when voluntarily submitted. The API stores normalized domains, ratings, and submission timestamps in Cloudflare D1 (EU jurisdiction) until removed by the operator. The privacy policy must explain local processing, API use, retention, service provider, and the Payhip contact form. Choose only the narrow permissions required by the submitted package.

## Missing submission assets / checks

- Link the already-published policy at https://trust-checker-api.hadirekt.workers.dev/privacy in the developer dashboard.
- One or more truthful screenshots of the working packaged extension.
- Confirm the current dashboard's required icons, screenshots, category, data-use declarations, and verification requirements.
- Confirm a paid listing is not needed; this draft is for a free listing. A one-time publisher registration fee may still apply.
- Do not add affiliate links; the extension currently has no qualifying affiliate offer or user benefit.

## Store readiness review — 2026-12-12

### What I verified in the existing private 1.1.0 package

- The packaged manifest is Manifest V3. It requests only `activeTab` and `scripting`, and its sole host permission is `https://trust-checker-api.hadirekt.workers.dev/*`.
- The release config points to that same HTTPS Worker. The package contains the 16, 48, and 128 px icons and links to the live privacy policy from the popup.
- The code processes page text, detected email, and browser measurements in the extension. The API receives the current site origin on a user-requested check, and receives origin plus the selected 0/1 rating on a voluntary vote. This matches the in-product and draft listing disclosures I inspected.
- The draft describes the feature as user-facing page signals and domain community ratings, says results are not a security scan, and discloses that votes may be inaccurate or manipulated. No paid listing, paid features, ads, or affiliate links are part of this package.

This is a source and package review, not Google's approval. Final compliance depends on accurate dashboard declarations, the complete listing, and Google's review. The Store's privacy rules require an accurate privacy policy and disclosures, and narrow permissions; the current package appears consistent with those requirements based on this review.

### Still needed before a submission

- At least one truthful product screenshot at exactly 1280 × 800 or 640 × 400 px. A private raw capture is saved at `extension-build/trust-checker-store-screenshot-01.jpg` (1920 × 1032); it shows the packaged extension over the public TTS page, but it is **not upload-ready** because the dimensions do not match Google's accepted sizes. The packaged 128 × 128 icon is present.
- Complete the publisher profile before creating the item: the dashboard explicitly requires a contact email to publish/edit items, asks for an EEA trader declaration, and asks for a valid current business address that it says will be displayed on extension listing pages. These fields are not complete. The owner must choose the correct trader status and decide which contact email and business address to publish.
- The live Settings page now shows an embedded Google Payments identity-verification checklist. It asks for a smartphone/code, an accepted government ID, and a document matching the owner's name/current address (examples include government photo ID with address, a phone/utility bill or bank statement dated within 60 days, or a rental/mortgage contract). The page says submitted information is used for verification and fraud prevention and saved in the Payments profile; **the ID/document scans are verification materials, distinct from the contact/address shown on the public listing**. Google's general help page says uploaded documents are used only to verify identity, and some cases may request additional data such as date of birth or payment-method image. The **Start confirmation** button remains visible; no confirmation/upload was started by the agent.
- Registration is now unlocked. The owner reports paying the one-time US$5 fee; the live page now shows Publisher Settings and a publisher ID. No extension listing has been created or submitted.
- The current extension has no paid features, so a free Store listing is a discovery channel rather than direct income. Do not add a generic affiliate link: Google requires a tangible, direct user benefit related to core functionality, user action, and clear disclosure in the listing and UI. Revisit only if a specific offer meets those conditions.
- Complete the Store's live privacy/data-use declarations from the actual behavior above. Do not claim that page content is sent to the API; it is processed locally. Disclose that the site origin and, if chosen, 0/1 vote are sent and stored as stated in the policy.

The official listing guide says the store icon and at least one 1280 × 800 screenshot are required. The published policy requires an accurate privacy policy when user data is handled and the narrowest necessary permissions. Sources: https://developer.chrome.com/docs/webstore/cws-dashboard-listing/ ; https://developer.chrome.com/docs/webstore/program-policies/policies ; https://developer.chrome.com/docs/webstore/register/ ; https://blog.chromium.org/2020/03/new-developer-dashboard-and.html

## Registration-fee clarification — 2026-12-12

- Owner approved publishing the proposed free listing on 2026-12-12. That is approval to proceed with the listing, not confirmation that the developer account is registered or that a payment is authorized above the previously stated US$5 limit.
- Google's current registration page says a one-time Chrome Web Store developer registration fee is required before publishing. The Developer Agreement says that requirement applies whether products are distributed free or paid, and says Google sets the fee. Google's official 2020 Chromium announcement states US$5. The current official documents do not mention an exemption for Google Workspace or other Google subscriptions.
- The user confirmed paying the displayed US$5 fee. The live dashboard now shows the publisher Settings page and publisher ID `06835130-c0ea-4e0c-8d11-731c6a988f88`, which confirms registration unlocked. No listing was created/submitted.
- The latest live view is a pre-confirmation modal. It lists sensitive identity documents and payment-profile selection as prerequisites, with a **Start confirmation** button. No confirmation flow was started and no identity information was submitted.
- The current view is the Google Payments verification checklist inside Settings. It says identity details appear on public Chrome Web Store listings while separately explaining that uploaded documents are for identity verification. Keep these distinct: the publisher contact email and current business address are the public listing fields; ID scans and proof documents are verification materials. The owner requested deferring this verification and returning to it later; do not resume until the owner asks. No identity data was submitted by the agent.
- Do not infer an exemption from a Google plan. The fee was paid by the owner; the remaining account setup asks for a public contact email, trader status, and current business address. A truthful screenshot in an accepted size is still required before submission.

Sources: https://developer.chrome.com/docs/webstore/register/ ; https://developer.chrome.com/docs/webstore/program-policies/terms ; https://blog.chromium.org/2020/03/new-developer-dashboard-and.html


## Live recheck — 2026-12-12, 20:10 Europe/Zurich

- Public Worker `/health` returned HTTP 200 with `{"ok":true}`.
- Read-only `POST /check` for `example.com` returned HTTP 200 with `{"communityRating":null,"votes":0}`. No vote/write endpoint was called.
- The existing private package archive `extension-build/trust-checker-1.1.0.zip` still uses Manifest V3, points at the deployed Cloudflare Worker, and requests only `activeTab`, `scripting`, and that API host.
- The current screenshot candidate is a genuine Chrome capture but measures 1920 × 1032 JPEG; it does not meet the documented 1280 × 800 or 640 × 400 listing screenshot size. It needs a fresh capture at an accepted size before upload. Google says at least one screenshot is required: https://developer.chrome.com/docs/webstore/cws-dashboard-listing
- The listing remains a free discovery channel, not direct revenue. No dashboard declarations, publisher profile, screenshots, listing, or API data were changed in this recheck.


## Private screenshot review — 2026-12-13

- The release source defaults to localhost for development. `build-extension.ps1` replaces both the packaged `config.js` API origin and `manifest.json` host permission from the supplied release origin. I inspected the existing private 1.1.0 build: both point to `https://trust-checker-api.hadirekt.workers.dev`, with no localhost host permission. The existing 1.1.0 archive remains the candidate package.
- The only screenshot candidate is `extension-build/trust-checker-store-screenshot-01.jpg` at 1920 × 1032. It is a real capture of the extension, but it overlays the unrelated LM Studio TTS storefront, leaves the popup small in a wide desktop image, and includes the full browser toolbar. Do not submit it as-is.
- Before resuming Store submission, make a fresh truthful capture at exactly 1280 × 800 (or 640 × 400) with the real packaged extension open on a neutral public page. Keep the extension popup large enough to read, avoid private or unrelated site/account content, and show only real results. Do not fabricate community votes or imply the heuristic is a safety verdict.
- This is still private preparation. The user has deferred Google Payments identity verification; no publisher settings, data declarations, screenshots, or listing were changed in this review.

## Current private readiness check — 2026-12-14

- Confirmed the relevant Chrome Web Store candidate is **Trust Checker**, not the separate Favicon Generator extension. Its private release archive is `extension-build/trust-checker-1.1.0.zip` (50,246 bytes); the original source manifest intentionally defaults to localhost, while the built archive is documented to point to the deployed HTTPS Cloudflare API and request only that API host plus `activeTab` and `scripting`.
- Trust Checker remains a free discovery channel with no built-in paid feature; it can support distribution but does not itself satisfy the CHF 100/month goal.
- No listing was submitted. The exact prior blocker remains: a compliant real screenshot at an accepted Chrome Web Store size is missing, and the owner had deferred Google Payments identity verification and publisher-profile choices. I did not reopen those account screens or change any account or public settings.
- Best next step when the owner resumes Store work: create a truthful 1280 × 800 screenshot from the actual packaged extension on a neutral page, then review the live publisher requirements with the owner. The existing 1920 × 1032 capture remains unsuitable for upload.
