const API_BASE = globalThis.TRUST_CHECKER_API_BASE || "http://127.0.0.1:10000";
const MIN_VOTES_FOR_WARNING = 3;
const LOW_RATING_THRESHOLD = 0.4;
let detectedWebmasterEmail = null;

const PAYMENT_RELATED_TERMS = [
    "subscribe",
    "premium",
    "buy",
    "unlock",
    "trial",
    "credit card",
];

const ENGAGEMENT_PHRASES = [
    "infinite scroll",
    "recommended for you",
    "you might also like",
    "trending",
    "watch next",
];

function classifyPageLocally(text, url) {
    try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error("Unsupported page URL");
        }
    } catch {
        return { paymentCues: [], engagementCues: [] };
    }

    const normalizedText = String(text || "").toLowerCase();
    const paymentCues = PAYMENT_RELATED_TERMS.filter((phrase) =>
        normalizedText.includes(phrase),
    );
    const engagementCues = ENGAGEMENT_PHRASES.filter((signal) =>
        normalizedText.includes(signal),
    );

    return {
        paymentCues,
        engagementCues,
    };
}

function getSiteOrigin(value) {
    try {
        const parsed = new URL(value);
        if (!["http:", "https:"].includes(parsed.protocol)) return null;
        return parsed.origin;
    } catch {
        return null;
    }
}

function getCommunityConfidence(votes) {
    if (votes >= 15) return "high";
    if (votes >= 5) return "medium";
    return "low";
}

function updateCommunityConfidence(votes) {
    const confidenceDiv = document.getElementById("communityConfidence");
    const confidence = getCommunityConfidence(votes);
    confidenceDiv.innerText = `Community confidence: ${confidence}`;
}

function formatCommunityText(data) {
    const hasRating = data.communityRating !== null && data.communityRating !== undefined;
    const rating = hasRating ? data.communityRating : "No votes";
    const votes = Number.isFinite(data.votes) ? data.votes : 0;
    return `Community: ${rating} (${votes} votes)`;
}

async function requestJson(path, payload, method = "POST") {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
        },
    };
    if (payload !== undefined) {
        options.body = JSON.stringify(payload);
    }
    const response = await fetch(`${API_BASE}${path}`, options);

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        const message = data?.error || `Request failed (${response.status})`;
        throw new Error(message);
    }

    return data;
}

function updateServerStatus(online) {
    const serverStatusDiv = document.getElementById("serverStatus");
    serverStatusDiv.className = `server-status ${online ? "online" : "offline"}`;
    serverStatusDiv.innerText = `Server: ${online ? "online" : "offline"}`;
}

async function checkServerOnline() {
    try {
        await requestJson("/health", undefined, "GET");
        updateServerStatus(true);
        return true;
    } catch {
        updateServerStatus(false);
        return false;
    }
}

function renderSiteQuality(severity, issues) {
    const badge = document.getElementById("siteConfigBadge");
    const issueList = document.getElementById("issueList");
    const labels = {
        ok: "🟢 No obvious issue",
        medium: "🟡 Some signals",
        bad: "🔴 Several signals",
    };

    badge.className = `status-badge status-${severity}`;
    badge.innerText = labels[severity];
    issueList.replaceChildren();

    if (!issues.length) {
        const li = document.createElement("li");
        li.innerText = "No listed page signals were found in this sample.";
        issueList.appendChild(li);
        return;
    }

    for (const issue of issues) {
        const li = document.createElement("li");
        li.innerText = issue;
        issueList.appendChild(li);
    }
}

function updateWebmasterEmail(email) {
    const emailSpan = document.getElementById("webmasterEmail");
    const button = document.getElementById("notifyWebmasterBtn");
    detectedWebmasterEmail = email || null;
    emailSpan.innerText = detectedWebmasterEmail || "Not found";
    button.disabled = !detectedWebmasterEmail;
}

function renderCommunityWarning(data, communityWarningDiv) {
    const votes = Number.isFinite(data.votes) ? data.votes : 0;
    const communityRating = data.communityRating !== null && data.communityRating !== undefined
        ? Number(data.communityRating)
        : null;
    const lowCommunityScore = communityRating !== null && communityRating <= LOW_RATING_THRESHOLD;
    const badByCommunity = votes >= MIN_VOTES_FOR_WARNING && lowCommunityScore;

    if (!badByCommunity) {
        communityWarningDiv.replaceChildren();
        return;
    }

    communityWarningDiv.replaceChildren();
    communityWarningDiv.textContent = `Community caution: ${votes} user-submitted votes average ${communityRating.toFixed(2)}. This can be inaccurate.`;
}

document.getElementById("notifyWebmasterBtn").addEventListener("click", async () => {
    if (!detectedWebmasterEmail) return;

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const pageUrl = tab?.url || "your website";
    const subject = encodeURIComponent("Website performance/configuration issue report");
    const body = encodeURIComponent(
        `Hello,\n\nI noticed potential site configuration/performance issues on ${pageUrl}.\nCould you please review and optimize it?\n\nThanks.`,
    );
    const mailto = `mailto:${detectedWebmasterEmail}?subject=${subject}&body=${body}`;
    chrome.tabs.create({ url: mailto });
});

document.getElementById("thumbUp").addEventListener("click", async () => {
    await window.rate(1);
});

document.getElementById("thumbDwn").addEventListener("click", async () => {
    await window.rate(0);
});

document.getElementById("checkBtn").addEventListener("click", async () => {
    const resultDiv = document.getElementById("result");
    const ratingDiv = document.getElementById("rating");
    const communityWarningDiv = document.getElementById("communityWarning");
    communityWarningDiv.replaceChildren();
    ratingDiv.innerText = "";
    updateCommunityConfidence(0);
    resultDiv.innerText = "Checking...";
    renderSiteQuality("medium", ["Running analysis..."]);
    updateWebmasterEmail(null);

    const isServerOnline = await checkServerOnline();
    if (!isServerOnline) {
        resultDiv.innerText = `API is offline. Check ${API_BASE}.`;
        return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab?.url) {
        resultDiv.innerText = "No active tab available";
        return;
    }
    const siteOrigin = getSiteOrigin(tab.url);
    if (!siteOrigin) {
        resultDiv.innerText = "This page type is not supported.";
        return;
    }

    chrome.scripting.executeScript(
        {
            target: { tabId: tab.id },
            func: () => {
                const text = document.body?.innerText || "";
                const emails = new Set();
                const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig;
                const bodyMatches = text.match(emailRegex) || [];
                bodyMatches.forEach((e) => emails.add(e.toLowerCase()));
                document.querySelectorAll("a[href^='mailto:']").forEach((a) => {
                    const href = a.getAttribute("href") || "";
                    const value = href.replace(/^mailto:/i, "").split("?")[0].trim();
                    if (value) emails.add(value.toLowerCase());
                });

                const totalElements = document.getElementsByTagName("*").length;
                const heavyScriptBytes = performance
                    .getEntriesByType("resource")
                    .filter((entry) => entry.initiatorType === "script")
                    .reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
                const inlineScripts = Array.from(document.scripts || []);
                const timerLikeScripts = inlineScripts.filter((s) =>
                    /setInterval|setTimeout/.test(s.textContent || ""),
                ).length;
                const imageCandidates = Array.from(document.images || []).filter((img) => {
                    const isLarge = img.naturalWidth * img.naturalHeight > 2_000_000;
                    const isNotLazy = (img.loading || "").toLowerCase() !== "lazy";
                    return isLarge && isNotLazy;
                }).length;
                const videoCandidates = Array.from(document.querySelectorAll("video")).filter((v) =>
                    v.getAttribute("preload") === "auto" || !v.getAttribute("preload"),
                ).length;

                let longTaskCount = 0;
                try {
                    longTaskCount = performance.getEntriesByType("longtask").length;
                } catch {
                    longTaskCount = 0;
                }

                return {
                    text: text.slice(0, 50000),
                    email: Array.from(emails)[0] || null,
                    metrics: {
                        totalElements,
                        heavyScriptBytes,
                        timerLikeScripts,
                        imageCandidates,
                        videoCandidates,
                        longTaskCount,
                    },
                };
            },
        },
        async (results) => {
            if (chrome.runtime.lastError) {
                resultDiv.innerText = `Cannot read page content: ${chrome.runtime.lastError.message}`;
                return;
            }
            if (!results?.[0]?.result?.text) {
                resultDiv.innerText = "Could not read page text";
                return;
            }

            const pageData = results[0].result;
            const pageText = pageData.text;
            const issues = [];
            const metrics = pageData.metrics || {};

            if ((metrics.imageCandidates || 0) + (metrics.videoCandidates || 0) > 2) {
                issues.push("Several large images or videos may load eagerly");
            }
            if ((metrics.longTaskCount || 0) > 0) {
                issues.push("Long-running main-thread tasks were reported");
            }
            if ((metrics.totalElements || 0) > 3000) {
                issues.push("Very large document (over 3,000 elements)");
            }
            if ((metrics.timerLikeScripts || 0) > 3) {
                issues.push("Multiple inline scripts mention timer APIs");
            }
            if ((metrics.heavyScriptBytes || 0) > 1_500_000) {
                issues.push("Downloaded scripts exceed 1.5 MB");
            }

            const severity = issues.length >= 3 ? "bad" : issues.length > 0 ? "medium" : "ok";
            renderSiteQuality(severity, issues);
            updateWebmasterEmail(pageData.email);

            const localResult = classifyPageLocally(pageText, tab.url);

            try {
                const communityData = await requestJson("/check", { url: siteOrigin });
                const data = { ...localResult, ...communityData };

                const paymentSummary = data.paymentCues.length
                    ? `Payment-related terms spotted: ${data.paymentCues.join(", ")}.`
                    : "No listed payment-related terms spotted.";
                const engagementSummary = data.engagementCues.length
                    ? ` Engagement phrases spotted: ${data.engagementCues.join(", ")}.`
                    : "";
                resultDiv.innerText = paymentSummary + engagementSummary;
                ratingDiv.innerText = formatCommunityText(data);
                updateCommunityConfidence(Number.isFinite(data.votes) ? data.votes : 0);
                renderCommunityWarning(data, communityWarningDiv);
                if ((data.votes || 0) >= MIN_VOTES_FOR_WARNING && Number(data.communityRating) <= LOW_RATING_THRESHOLD) {
                    resultDiv.innerText = `${resultDiv.innerText} Community caution: multiple user votes were negative.`;
                }
            } catch (err) {
                resultDiv.innerText = `Check failed: ${err.message}`;
            }
        },
    );
});

window.rate = async (value) => {
    const ratingDiv = document.getElementById("rating");
    const resultDiv = document.getElementById("result");
    const communityWarningDiv = document.getElementById("communityWarning");
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) {
        resultDiv.innerText = "No active tab available";
        return;
    }
    const siteOrigin = getSiteOrigin(tab.url);
    if (!siteOrigin) {
        resultDiv.innerText = "This page type is not supported.";
        return;
    }

    try {
        const isServerOnline = await checkServerOnline();
        if (!isServerOnline) {
            ratingDiv.innerText = "Vote failed: server offline";
            return;
        }
        const rateData = await requestJson("/rate", {
            url: siteOrigin,
            rating: value,
        });

        ratingDiv.innerText = "Vote saved ✅";
        const data = {
            communityRating: rateData.communityRating,
            votes: rateData.votes,
            result: "FREE",
            verdict: "FREE",
        };

        ratingDiv.innerText = formatCommunityText(data);
        updateCommunityConfidence(Number.isFinite(data.votes) ? data.votes : 0);
        renderCommunityWarning(data, communityWarningDiv);
        if ((data.votes || 0) >= MIN_VOTES_FOR_WARNING && Number(data.communityRating) <= LOW_RATING_THRESHOLD) {
            resultDiv.innerText = "Community caution: multiple user votes were negative.";
        } else {
            resultDiv.innerText = "Vote recorded successfully.";
        }
        
        const debugVoteInfo = document.getElementById("debugVoteInfo");
        if (debugVoteInfo && rateData.domain) {
            debugVoteInfo.textContent = `Last community vote: ${rateData.domain} / ${rateData.votes} / ${rateData.communityRating}`;
        }
    } catch (err) {
        ratingDiv.innerText = `Vote failed: ${err.message}`;
    }

};

checkServerOnline();
