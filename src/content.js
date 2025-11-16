// Content script injected on demand to show warning modal

if (!window.__digitalKarmaInjected) {
    window.__digitalKarmaInjected = true;

    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === 'SHOW_WARNING') {
            showWarning(msg.elapsedMs, msg.thresholdMs);
        }
    });

    function formatMinutes(ms) {
        return (ms / 60000).toFixed(1);
    }

    function showWarning(elapsedMs, thresholdMs) {
        if (document.getElementById('digital-karma-modal')) return;

        const overlay = document.createElement('div');
        overlay.id = 'digital-karma-modal';
        overlay.innerHTML = `
      <div class="dk-container">
        <h2>Digital Karma Check</h2>
        <p>You have spent <strong>${formatMinutes(elapsedMs)} min</strong> here (limit ${formatMinutes(thresholdMs)}).</p>
        <p>Do you really want to keep scrolling?</p>
        <div class="dk-actions">
          <button id="dk-leave" class="dk-primary">Leave ( +1 Karma )</button>
          <button id="dk-stay" class="dk-secondary">Stay ( -1 Karma )</button>
        </div>
      </div>`;

        document.documentElement.appendChild(overlay);

        document.getElementById('dk-leave').addEventListener('click', () => {
            chrome.runtime.sendMessage({ type: 'KARMA_UPDATE', delta: 1 }, () => {
                // close tab
                chrome.runtime.sendMessage({ type: 'CLOSE_TAB_REQUEST' });
            });
            overlay.remove();
        });

        document.getElementById('dk-stay').addEventListener('click', () => {
            chrome.runtime.sendMessage({ type: 'KARMA_UPDATE', delta: -1 });
            overlay.remove();
        });
    }
}
