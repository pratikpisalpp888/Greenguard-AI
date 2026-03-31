// ============================================================
// GreenGuard AI — API Module
// ============================================================

const API_BASE = 'https://greenguard-ai-xl2b.onrender.com';


const API = {
    async health() {
        try {
            const res = await fetch(`${API_BASE}/health`, { method: 'GET' });
            if (!res.ok) throw new Error('API unhealthy');
            return await res.json();
        } catch (e) {
            return null;
        }
    },

    async predict(text) {
        const res = await fetch(`${API_BASE}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Server error' }));
            throw new Error(err.error || 'Prediction failed');
        }
        return res.json();
    },

    async batch(claims) {
        const res = await fetch(`${API_BASE}/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ claims }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Server error' }));
            throw new Error(err.error || 'Batch prediction failed');
        }
        return res.json();
    },
};

// ── Toast Notification ──────────────────────────────────────
function showToast(message, type = 'warning') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// ── State Store ─────────────────────────────────────────────
const AppState = {
    analysisResult: null,
    inputText: '',
    set(key, val) { this[key] = val; },
    get(key) { return this[key]; },
};
