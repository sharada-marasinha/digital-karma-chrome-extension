// Digital Karma background service worker
// Tracks distracting site time + learning time + resource saves

const DEFAULT_DISTRACTING = [
    'youtube.com',
    'facebook.com',
    'twitter.com',
    'x.com',
    'instagram.com',
    'reddit.com',
    'tiktok.com'
];

const DEFAULT_THRESHOLD_MINUTES = 5; // minutes before warning

// Topic mapping by domain substring
const TOPIC_DOMAIN_MAP = [
    { domain: 'docs.python.org', topic: 'Python' },
    { domain: 'react.dev', topic: 'React' },
    { domain: 'reactjs.org', topic: 'React' },
    { domain: 'spring.io', topic: 'Spring Boot' },
    { domain: 'developer.mozilla.org', topic: 'JavaScript' },
    { domain: 'geeksforgeeks.org', topic: 'General CS' },
    { domain: 'youtube.com', topic: 'YouTube' }
];

// Study session tracking by tab (separate from distracting session)
const studySessions = new Map(); // tabId -> { topic, start }

function matchTopic(domain) {
    for (const m of TOPIC_DOMAIN_MAP) if (domain.endsWith(m.domain)) return m.topic;
    return null;
}

// In-memory session tracking (reset when service worker restarts)
const sessions = new Map(); // key: tabId, value: {domain, start, accumulatedMs, warned}

async function getSettings() {
    return new Promise(resolve => {
        chrome.storage.local.get(['distractingSites', 'thresholdMinutes', 'karma'], data => {
            resolve({
                distractingSites: data.distractingSites || DEFAULT_DISTRACTING,
                thresholdMinutes: data.thresholdMinutes || DEFAULT_THRESHOLD_MINUTES,
                karma: data.karma || 0
            });
        });
    });
}

function extractDomain(url) {
    try {
        const u = new URL(url);
        return u.hostname.replace(/^www\./, '');
    } catch (e) {
        return null;
    }
}

function now() { return Date.now(); }

function ensureSession(tabId, domain) {
    if (!sessions.has(tabId)) {
        sessions.set(tabId, { domain, start: now(), accumulatedMs: 0, warned: false });
    } else {
        const s = sessions.get(tabId);
        if (s.domain !== domain) {
            // domain change inside same tab -> reset
            sessions.set(tabId, { domain, start: now(), accumulatedMs: 0, warned: false });
        }
    }
}

async function maybeWarn(tabId, session, settings) {
    const thresholdMs = settings.thresholdMinutes * 60 * 1000;
    const elapsed = session.accumulatedMs + (now() - session.start);
    if (!session.warned && elapsed >= thresholdMs) {
        session.warned = true;
        // inject content script to show modal
        try {
            await chrome.scripting.executeScript({
                target: { tabId },
                files: ['src/content.js']
            });
            await chrome.scripting.insertCSS({
                target: { tabId },
                files: ['src/modal.css']
            });
            chrome.tabs.sendMessage(tabId, { type: 'SHOW_WARNING', elapsedMs: elapsed, thresholdMs });
        } catch (e) {
            console.error('Failed to inject warning', e);
        }
    }
}

async function updateActive(tabId) {
    if (typeof tabId !== 'number') return;
    let tab;
    try { tab = await chrome.tabs.get(tabId); } catch { return; }
    if (!tab || !tab.url) return;
    const domain = extractDomain(tab.url);
    if (!domain) return;
    const settings = await getSettings();
    const isDistracting = settings.distractingSites.some(d => domain.endsWith(d));
    if (isDistracting) {
        ensureSession(tabId, domain);
        const session = sessions.get(tabId);
        await maybeWarn(tabId, session, settings);
    } else {
        sessions.delete(tabId);
    }
    // Study tracking
    const topic = matchTopic(domain);
    if (topic) {
        if (!studySessions.has(tabId) || studySessions.get(tabId).topic !== topic) {
            studySessions.set(tabId, { topic, start: now() });
        }
    } else {
        // finalize previous study session if any
        if (studySessions.has(tabId)) finalizeStudySession(tabId);
    }
}

function accumulateTimeForAll() {
    const t = now();
    for (const [tabId, s] of sessions) {
        // if service worker ran accumulate, just fold current slice
        const elapsedSlice = t - s.start;
        s.accumulatedMs += elapsedSlice;
        s.start = t; // reset start
    }
    // update study sessions (increment stored totals every tick by delta)
    for (const [tabId, ss] of studySessions) {
        const elapsed = t - ss.start;
        if (elapsed > 0) {
            // accumulate to storage per topic daily bucket
            addStudyTime(ss.topic, elapsed);
            ss.start = t;
        }
    }
}

function addStudyTime(topic, ms) {
    chrome.storage.local.get(['studyTimeToday', 'studyDate'], data => {
        const today = new Date().toISOString().slice(0, 10);
        let store = data.studyTimeToday || {};
        if (data.studyDate !== today) store = {}; // reset new day
        const cur = store[topic] || 0;
        store[topic] = cur + ms;
        chrome.storage.local.set({ studyTimeToday: store, studyDate: today });
    });
}

function finalizeStudySession(tabId) {
    const ss = studySessions.get(tabId);
    if (!ss) return;
    const elapsed = now() - ss.start;
    if (elapsed > 0) addStudyTime(ss.topic, elapsed);
    studySessions.delete(tabId);
}

// Listen for tab activation
chrome.tabs.onActivated.addListener(async activeInfo => {
    accumulateTimeForAll();
    updateActive(activeInfo.tabId);
});

// Listen for tab updates (URL change)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' || changeInfo.url) {
        accumulateTimeForAll();
        updateActive(tabId);
    }
});

// Periodic alarm every minute to accumulate & check
chrome.alarms.create('tick', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === 'tick') {
        accumulateTimeForAll();
        // re-check warnings
        for (const [tabId, s] of sessions) {
            getSettings().then(settings => maybeWarn(tabId, s, settings));
        }
    }
});

// Messages from content script about user choice
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'KARMA_UPDATE') {
        chrome.storage.local.get(['karma'], data => {
            const current = data.karma || 0;
            const updated = current + msg.delta;
            chrome.storage.local.set({ karma: updated });
            sendResponse({ ok: true, karma: updated });
        });
        return true; // async
    }
    if (msg.type === 'DK_SAVE_RESOURCE') {
        chrome.storage.local.get(['savedResources'], data => {
            const resources = data.savedResources || [];
            resources.unshift(msg.payload); // newest first
            // limit
            if (resources.length > 300) resources.pop();
            chrome.storage.local.set({ savedResources: resources });
        });
        // karma reward heuristics (quick): +2 for short YouTube, +3 for docs >=15m (approx not tracked here)
        if (msg.payload.rType === 'youtube-video') {
            chrome.storage.local.get(['karma'], d => chrome.storage.local.set({ karma: (d.karma || 0) + 2 }));
        } else if (msg.payload.rType.endsWith('-doc') || msg.payload.rType.endsWith('-article')) {
            chrome.storage.local.get(['karma'], d => chrome.storage.local.set({ karma: (d.karma || 0) + 1 }));
        }
        sendResponse({ ok: true });
        return true;
    }
    if (msg.type === 'CLOSE_TAB_REQUEST') {
        if (sender.tab && sender.tab.id !== undefined) {
            chrome.tabs.remove(sender.tab.id).catch(() => { });
        }
        return false;
    }
    return false;
});

// Initialize defaults once
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.get(['distractingSites', 'thresholdMinutes', 'karma', 'studyDate'], data => {
        const init = {};
        if (!data.distractingSites) init.distractingSites = DEFAULT_DISTRACTING;
        if (!data.thresholdMinutes) init.thresholdMinutes = DEFAULT_THRESHOLD_MINUTES;
        if (data.karma === undefined) init.karma = 0;
        if (!data.studyDate) init.studyDate = new Date().toISOString().slice(0, 10);
        if (Object.keys(init).length) chrome.storage.local.set(init);
    });
});
