const API_BASE = "http://localhost:3000";
const MIN_VOTES_FOR_WARNING = 3;
const LOW_RATING_THRESHOLD = 0.4;
let detectedWebmasterEmail = null;

const AFFILIATE_PROGRAMS = {
  vpn: {
    name: "NordVPN",
    url: "https://go.nordvpn.net/aff_c?offer_id=15&aff_id=YOUR_NORDVPN_AFF_ID&url_id=YOUR_URL_ID",
    description: "Browse safely with a premium VPN",
    commission: "Up to 100% + 30% recurring",
    signup: "https://nordvpn.com/affiliate/",
  },
  hosting1: {
    name: "SiteGround",
    url: "https://www.siteground.com/affiliates/YOUR_SITEGROUND_AFF_ID",
    description: "Reliable hosting for your next project",
    commission: "$50-$100/sale, paid weekly",
    signup: "https://www.siteground.com/affiliate/signup.htm",
  },
  hosting2: {
    name: "Hostinger",
    url: "https://www.hostinger.com/YOUR_HOSTINGER_REF",
    description: "Affordable hosting to build your own site",
    commission: "60% per sale",
    signup: "https://www.hostinger.com/affiliate",
  },
  hosting3: {
    name: "GreenGeeks",
    url: "https://greengeeks.com/YOUR_GREENGEEKS_REF",
    description: "Eco-friendly web hosting alternative",
    commission: "Up to $100/sale",
    signup: "https://greengeeks.com/affiliates",
  },
  security: {
    name: "ExpressVPN",
    url: "https://www.expressvpn.com/refer-a-friend/YOUR_REF_CODE",
    description: "Stay private and secure online",
    commission: "Flat rate per sale",
    signup: "https://www.expressvpn.com/affiliate",
  },
  builder: {
    name: "Squarespace",
    url: "https://www.squarespace.com/YOUR_SQUARESPACE_REF",
    description: "Build a professional website easily",
    commission: "$100-$200/sale",
    signup: "https://www.squarespace.com/affiliate-program",
  },
};

function pickAffiliate(warningType) {
  const pool = {
    PAID: ["vpn", "security", "builder"],
    TIME_WASTER: ["hosting1", "hosting2", "hosting3"],
    COMMUNITY: ["hosting1", "hosting2", "hosting3", "vpn"],
  };
  const keys = pool[warningType] || pool.COMMUNITY;
  const key = keys[Math.floor(Math.random() * keys.length)];
  return AFFILIATE_PROGRAMS[key];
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
        ok: "🟢 Grün = OK",
        medium: "🟡 Mittel",
        bad: "🔴 Problematisch",
    };

    badge.className = `status-badge status-${severity}`;
    badge.innerText = labels[severity];
    issueList.replaceChildren();

    if (!issues.length) {
        const li = document.createElement("li");
        li.innerText = "No obvious performance/configuration issues found.";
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

function renderAffiliateWarning(data, alternativesDiv) {
    const votes = Number.isFinite(data.votes) ? data.votes : 0;
    const communityRating = data.communityRating !== null && data.communityRating !== undefined
        ? Number(data.communityRating)
        : null;
    const lowCommunityScore = communityRating !== null && communityRating <= LOW_RATING_THRESHOLD;
    const badByCommunity = votes >= MIN_VOTES_FOR_WARNING && lowCommunityScore;
    const badByClassifier = data.result === "PAID" || data.verdict === "TIME_WASTER";

    if (!(badByCommunity || badByClassifier)) {
        alternativesDiv.replaceChildren();
        return;
    }

    let warningType = "COMMUNITY";
    if (data.result === "PAID") warningType = "PAID";
    if (data.verdict === "TIME_WASTER") warningType = "TIME_WASTER";

    const aff = pickAffiliate(warningType);

    const reason = badByCommunity
        ? `Community warning (${votes} votes, rating ${communityRating.toFixed(2)}).`
        : `Automated warning (${data.verdict || data.result}).`;

    alternativesDiv.replaceChildren();

    const warningText = document.createTextNode(`⚠️ ${reason}`);
    const br1 = document.createElement("br");
    const tryText = document.createTextNode(`👉 ${aff.description}: `);
    const link = document.createElement("a");
    link.href = aff.url;
    link.target = "_blank";
    link.textContent = aff.name;
    const br2 = document.createElement("br");
    const commissionNote = document.createTextNode(`(We may earn from partners)`);

    alternativesDiv.appendChild(warningText);
    alternativesDiv.appendChild(br1);
    alternativesDiv.appendChild(tryText);
    alternativesDiv.appendChild(link);
    alternativesDiv.appendChild(br2);
    alternativesDiv.appendChild(commissionNote);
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
    const alternativesDiv = document.getElementById("alternatives");
    alternativesDiv.replaceChildren();
    ratingDiv.innerText = "";
    updateCommunityConfidence(0);
    resultDiv.innerText = "Checking...";
    renderSiteQuality("medium", ["Running analysis..."]);
    updateWebmasterEmail(null);

    const isServerOnline = await checkServerOnline();
    if (!isServerOnline) {
        resultDiv.innerText = "Server is offline. Start backend on localhost:3000.";
        return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab?.url) {
        resultDiv.innerText = "No active tab available";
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
            const html = pageData.text;
            const issues = [];
            const metrics = pageData.metrics || {};

            if ((metrics.imageCandidates || 0) + (metrics.videoCandidates || 0) > 2) {
                issues.push("Unoptimized pictures/videos");
            }
            if ((metrics.longTaskCount || 0) > 0) {
                issues.push("Long Tasks detected");
            }
            if ((metrics.totalElements || 0) > 3000) {
                issues.push("Too many DOM queries");
            }
            if ((metrics.timerLikeScripts || 0) > 3) {
                issues.push("Too many timers");
            }
            if ((metrics.heavyScriptBytes || 0) > 1_500_000) {
                issues.push("Heavy scripts");
            }

            const severity = issues.length >= 3 ? "bad" : issues.length > 0 ? "medium" : "ok";
            renderSiteQuality(severity, issues);
            updateWebmasterEmail(pageData.email);

            try {
                const data = await requestJson("/check", { text: html, url: tab.url });

                resultDiv.innerText = `Result: ${data.result}`;
                ratingDiv.innerText = formatCommunityText(data);
                updateCommunityConfidence(Number.isFinite(data.votes) ? data.votes : 0);
                renderAffiliateWarning(data, alternativesDiv);
                if ((data.votes || 0) >= MIN_VOTES_FOR_WARNING && Number(data.communityRating) <= LOW_RATING_THRESHOLD) {
                    resultDiv.innerText = "⚠️🚨 Users warn about this site.";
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
    const alternativesDiv = document.getElementById("alternatives");
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) {
        resultDiv.innerText = "No active tab available";
        return;
    }

    try {
        const isServerOnline = await checkServerOnline();
        if (!isServerOnline) {
            ratingDiv.innerText = "Vote failed: server offline";
            return;
        }
        const rateData = await requestJson("/rate", {
            url: tab.url,
            rating: value,
        });

        ratingDiv.innerText = "Vote saved ✅";
        let data = {
            communityRating: rateData.communityRating,
            votes: rateData.votes,
            result: "FREE",
            verdict: "FREE",
        };

        try {
            const checkData = await requestJson("/check", { text: "manual-check", url: tab.url });
            data = checkData;
        } catch {
            // Keep showing community rating from /rate even if /check fails.
        }

        ratingDiv.innerText = formatCommunityText(data);
        updateCommunityConfidence(Number.isFinite(data.votes) ? data.votes : 0);
        renderAffiliateWarning(data, alternativesDiv);
        if ((data.votes || 0) >= MIN_VOTES_FOR_WARNING && Number(data.communityRating) <= LOW_RATING_THRESHOLD) {
            resultDiv.innerText = "⚠️🚨 Users warn about this site.";
        } else {
            resultDiv.innerText = "Vote recorded successfully.";
        }
        
        const debugVoteInfo = document.getElementById("debugVoteInfo");
        if (debugVoteInfo && rateData.domain) {
            debugVoteInfo.textContent = `Last vote response: ${rateData.domain} / ${rateData.votes} / ${rateData.communityRating}`;
        }
    } catch (err) {
        ratingDiv.innerText = `Vote failed: ${err.message}`;
    }

};

function renderAffiliateSignupList() {
    const list = document.getElementById("affiliateSignupList");
    if (!list) return;
    for (const key in AFFILIATE_PROGRAMS) {
        const prog = AFFILIATE_PROGRAMS[key];
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = prog.signup;
        link.target = "_blank";
        link.textContent = `${prog.name} - ${prog.commission}`;
        li.appendChild(link);
        list.appendChild(li);
    }
}

document.getElementById("privacyLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: "https://github.com/HaSan1y" });
});

renderAffiliateSignupList();
checkServerOnline();
