// Simple share: create a data URL that encodes karma in query param (not secure, just fun)

function loadKarma() {
    chrome.storage.local.get(['karma'], data => {
        const karma = data.karma || 0;
        document.getElementById('karmaVal').textContent = karma;
        const link = `${location.origin + location.pathname}?k=${karma}`;
        document.getElementById('shareLink').value = link;
    });
}

async function generateImage() {
    const card = document.getElementById('card');
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="600" height="315">\n  <defs>\n    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">\n      <stop offset="0%" stop-color="#1e2738"/>\n      <stop offset="100%" stop-color="#10151f"/>\n    </linearGradient>\n  </defs>\n  <rect width="600" height="315" fill="url(#g)"/>\n  <text x="40" y="90" font-family="Arial, sans-serif" font-size="48" fill="#fff" font-weight="700">Digital Karma</text>\n  <text x="40" y="170" font-family="Arial, sans-serif" font-size="92" fill="#1e9e6f" font-weight="700">${document.getElementById('karmaVal').textContent}</text>\n  <text x="40" y="225" font-family="Arial, sans-serif" font-size="22" fill="#fff" opacity="0.8">Mindful Browsing Score</text>\n  <text x="40" y="265" font-family="Arial, sans-serif" font-size="16" fill="#fff" opacity="0.5">#DigitalKarma</text>\n</svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}

async function copyImage() {
    const dataUrl = await generateImage();
    const blob = await (await fetch(dataUrl)).blob();
    try {
        await navigator.clipboard.write([
            new ClipboardItem({ [blob.type]: blob })
        ]);
        alert('Image copied!');
    } catch (e) {
        alert('Copy failed: ' + e.message);
    }
}

async function downloadImage() {
    const dataUrl = await generateImage();
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'digital_karma.png';
    a.click();
}

document.getElementById('copyImg').addEventListener('click', copyImage);

document.getElementById('downloadImg').addEventListener('click', downloadImage);

document.getElementById('copyLink').addEventListener('click', () => {
    const val = document.getElementById('shareLink').value;
    navigator.clipboard.writeText(val).then(() => alert('Link copied'));
});

// If a k param exists (shared link) show that score
(function initFromQuery() {
    const p = new URLSearchParams(location.search);
    if (p.has('k')) {
        document.getElementById('karmaVal').textContent = p.get('k');
    }
})();

loadKarma();
