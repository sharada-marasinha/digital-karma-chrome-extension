const GOAL_MS = 2 * 60 * 60 * 1000; // 2h daily goal

function fmt(ms) {
    const m = Math.floor(ms / 60000); const h = Math.floor(m / 60); const rem = m % 60; if (h > 0) return `${h}h ${rem}m`; return `${rem}m`;
}

function loadDashboard() {
    chrome.storage.local.get(['karma', 'studyTimeToday', 'studyDate', 'savedResources'], data => {
        document.getElementById('karma').textContent = data.karma ?? 0;
        const today = new Date().toISOString().slice(0, 10);
        const times = (data.studyDate === today && data.studyTimeToday) ? data.studyTimeToday : {};
        const ul = document.getElementById('hoursList');
        ul.innerHTML = '';
        let total = 0; Object.entries(times).forEach(([topic, ms]) => { total += ms; const li = document.createElement('li'); li.innerHTML = `<span>${topic}</span><span>${fmt(ms)}</span>`; ul.appendChild(li); });
        if (!Object.keys(times).length) { ul.innerHTML = '<li class="empty" style="flex:1;justify-content:center;">No study yet today</li>'; }
        document.getElementById('totalStudy').textContent = total ? `Total: ${fmt(total)}` : '';
        const pct = Math.min(100, Math.round(total / GOAL_MS * 100));
        document.getElementById('progressFill').style.width = pct + '%';
        document.getElementById('progressLabel').textContent = `${fmt(total)} / ${fmt(GOAL_MS)} goal (${pct}%)`;

        const resources = data.savedResources || [];
        const container = document.getElementById('resources');
        container.innerHTML = '';
        if (!resources.length) container.innerHTML = '<div class="empty">Nothing saved yet. Use the green "Save" button on learning pages.</div>';
        resources.slice(0, 6).forEach(r => {
            const div = document.createElement('div');
            div.className = 'resource-item';
            const t = new Date(r.savedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            div.innerHTML = `<a href="${r.url}" target="_blank">${r.title}</a><div class="small">${r.rType || ''} • ${t}</div>`;
            container.appendChild(div);
        });

        buildRecommendations(times);
    });
}

function buildRecommendations(times) {
    const recsDiv = document.getElementById('recs');
    recsDiv.innerHTML = '';
    // naive heuristic: pick topic with least time (except 0?) or default list
    const entries = Object.entries(times).filter(e => e[1] > 5 * 60000); // studied >5m
    let focusTopic = 'React';
    if (entries.length) {
        entries.sort((a, b) => a[1] - b[1]);
        focusTopic = entries[0][0];
    }
    const suggestions = localSuggestionsFor(focusTopic);
    suggestions.forEach(s => {
        const el = document.createElement('div');
        el.className = 'rec-item';
        el.innerHTML = `<h4>${s.title}</h4><div class="small">${s.desc}</div><div style="margin-top:6px;"><a class="inline-link" href="${s.url}" target="_blank">Open</a></div>`;
        recsDiv.appendChild(el);
    });
}

function localSuggestionsFor(topic) {
    const base = {
        'React': [
            { title: 'React Hooks in 7 Minutes', desc: 'Core hooks quick primer', url: 'https://www.youtube.com/results?search_query=react+hooks+7+minutes' },
            { title: 'Component Patterns', desc: 'Improve composition', url: 'https://react.dev/learn' }
        ],
        'Python': [
            { title: 'Python List Comprehensions', desc: 'Concise data transforms', url: 'https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions' },
            { title: '7-min Python Tips', desc: 'Short performance tips', url: 'https://www.youtube.com/results?search_query=python+tips+7+minutes' }
        ],
        'Spring Boot': [
            { title: 'Spring Boot REST Starter', desc: 'Build a REST API fast', url: 'https://spring.io/guides' },
            { title: 'JWT Auth Basics', desc: 'Security introduction', url: 'https://www.youtube.com/results?search_query=spring+boot+jwt+8+minutes' }
        ],
        'JavaScript': [
            { title: 'MDN Promises Guide', desc: 'Async mastery', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises' },
            { title: 'Event Loop Visual', desc: 'Understand JS runtime', url: 'https://www.youtube.com/results?search_query=javascript+event+loop+visual+8+minutes' }
        ],
        'General CS': [
            { title: 'HashMap Internals', desc: 'Deep dive article', url: 'https://www.geeksforgeeks.org/internal-working-of-hashmap-java/' },
            { title: 'Big O in 10m', desc: 'Complexity refresher', url: 'https://www.youtube.com/results?search_query=big+o+notation+10+minutes' }
        ],
        'YouTube': [
            { title: 'Mindful Learning Tips', desc: 'Stay focused video', url: 'https://www.youtube.com/results?search_query=study+with+me+tips+short' },
            { title: 'Short Project Idea', desc: 'Build something quick', url: 'https://www.youtube.com/results?search_query=react+mini+project+under+10+minutes' }
        ]
    };
    return base[topic] || base['React'];
}

document.getElementById('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('share').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('src/share.html') }));

loadDashboard();
