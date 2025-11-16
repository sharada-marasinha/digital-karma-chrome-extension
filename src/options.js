const DEFAULT_DISTRACTING = [
    'youtube.com',
    'facebook.com',
    'twitter.com',
    'x.com',
    'instagram.com',
    'reddit.com',
    'tiktok.com'
];
const DEFAULT_THRESHOLD_MINUTES = 5;

function load() {
    chrome.storage.local.get(['distractingSites', 'thresholdMinutes'], data => {
        document.getElementById('sites').value = (data.distractingSites || DEFAULT_DISTRACTING).join('\n');
        document.getElementById('threshold').value = data.thresholdMinutes || DEFAULT_THRESHOLD_MINUTES;
    });
}

function save() {
    const sitesRaw = document.getElementById('sites').value.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const threshold = parseInt(document.getElementById('threshold').value, 10) || DEFAULT_THRESHOLD_MINUTES;
    chrome.storage.local.set({ distractingSites: sitesRaw, thresholdMinutes: threshold });
}

function resetDefaults() {
    chrome.storage.local.set({ distractingSites: DEFAULT_DISTRACTING, thresholdMinutes: DEFAULT_THRESHOLD_MINUTES });
    load();
}

document.getElementById('save').addEventListener('click', save);

document.getElementById('reset').addEventListener('click', resetDefaults);

load();
