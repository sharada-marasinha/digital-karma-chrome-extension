// Learning content script: inject save buttons and detect study vs distraction time markers
// Lightweight: communicates with background via messages.

(function () {
    if (window.__dkLearningInjected) return; window.__dkLearningInjected = true;

    const STUDY_SELECTORS = [
        { match: /youtube\.com\/watch/, type: 'youtube-video' },
        { match: /docs\.python\.org/, type: 'python-doc' },
        { match: /react\.dev|reactjs\.org/, type: 'react-doc' },
        { match: /spring\.io/, type: 'spring-doc' },
        { match: /developer\.mozilla\.org/, type: 'mdn-doc' },
        { match: /geeksforgeeks\.org/, type: 'gfg-article' }
    ];

    function currentType() {
        const url = location.href;
        for (const s of STUDY_SELECTORS) if (s.match.test(url)) return s.type;
        return null;
    }

    function injectSaveButton() {
        if (document.getElementById('dk-save-resource-btn')) return;
        const type = currentType();
        if (!type) return;
        const btn = document.createElement('button');
        btn.id = 'dk-save-resource-btn';
        btn.textContent = 'Save to Digital Karma';
        Object.assign(btn.style, { position: 'fixed', bottom: '12px', right: '12px', zIndex: 999999, background: '#1e9e6f', color: '#fff', border: 'none', padding: '10px 14px', borderRadius: '8px', fontFamily: 'system-ui,Arial', fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,.3)' });
        btn.addEventListener('click', () => {
            const title = document.title.slice(0, 140);
            chrome.runtime.sendMessage({ type: 'DK_SAVE_RESOURCE', payload: { url: location.href, title, savedAt: Date.now(), rType: type } }, (resp) => {
                btn.textContent = 'Saved!';
                setTimeout(() => btn.textContent = 'Saved ✔', 800);
            });
        });
        document.documentElement.appendChild(btn);
    }

    const obs = new MutationObserver(() => injectSaveButton());
    obs.observe(document.documentElement, { childList: true, subtree: true });
    injectSaveButton();
})();
