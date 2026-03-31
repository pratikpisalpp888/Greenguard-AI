// ============================================================
// GreenGuard AI — Charts & Gauges (SVG + Canvas)
// ============================================================

// ── Animated Circular SVG Gauge ──────────────────────────────
function createCircularGauge(containerId, {
    value = 78,
    size = 160,
    strokeWidth = 14,
    color = '#00E676',
    label = 'RISK SCORE',
    unit = '%',
    animated = true,
} = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const r = (size / 2) - strokeWidth;
    const cx = size / 2;
    const cy = size / 2;
    const circumference = 2 * Math.PI * r;
    const id = `gauge-${containerId}`;

    container.innerHTML = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="overflow:visible">
      <defs>
        <filter id="glow-${id}">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <linearGradient id="grad-${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color};stop-opacity:1"/>
          <stop offset="100%" style="stop-color:${color}99;stop-opacity:0.6"/>
        </linearGradient>
      </defs>
      <!-- Track -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
        stroke="#1A2E1A" stroke-width="${strokeWidth}" stroke-linecap="round"/>
      <!-- Progress -->
      <circle id="arc-${id}" cx="${cx}" cy="${cy}" r="${r}" fill="none"
        stroke="url(#grad-${id})" stroke-width="${strokeWidth}" stroke-linecap="round"
        stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}"
        transform="rotate(-90 ${cx} ${cy})"
        filter="url(#glow-${id})" style="transition: stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)"/>
      <!-- Value Text -->
      <text id="val-${id}" x="${cx}" y="${cy - 4}" text-anchor="middle" dominant-baseline="middle"
        font-family="'JetBrains Mono', 'Fira Code', monospace" font-size="${size * 0.18}"
        font-weight="700" fill="${color}">0${unit}</text>
      <!-- Label Text -->
      <text x="${cx}" y="${cy + size * 0.17}" text-anchor="middle"
        font-family="Inter, sans-serif" font-size="${size * 0.09}"
        fill="#A5D6A7" letter-spacing="1">${label}</text>
    </svg>`;

    if (animated) {
        requestAnimationFrame(() => {
            setTimeout(() => {
                const arc = document.getElementById(`arc-${id}`);
                const valEl = document.getElementById(`val-${id}`);
                if (!arc || !valEl) return;
                const offset = circumference - (value / 100) * circumference;
                arc.style.strokeDashoffset = offset;
                // Count-up
                let current = 0;
                const target = parseFloat(value);
                const duration = 1200;
                const start = performance.now();
                const tick = (now) => {
                    const elapsed = now - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);
                    current = target * eased;
                    valEl.textContent = (typeof value === 'string' && value.includes('.'))
                        ? current.toFixed(4)
                        : Math.round(current) + unit;
                    if (progress < 1) requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            }, 200);
        });
    }
}

// ── Mini Circular Gauge (compact, for analysis sidebar) ──────
function createMiniGauge(containerId, { value, label, color = '#00E676' } = {}) {
    const size = 120;
    const strokeWidth = 10;
    const r = (size / 2) - strokeWidth;
    const cx = size / 2;
    const cy = size / 2;
    const circumference = 2 * Math.PI * r;
    const offset = circumference - (Math.min(parseFloat(value), 100) / 100) * circumference;
    const id = `mini-${containerId}`;
    const container = document.getElementById(containerId);
    if (!container) return;

    const displayVal = String(value).includes('.') && String(value).length > 4
        ? parseFloat(value).toFixed(4)
        : value;

    container.innerHTML = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="overflow:visible">
      <defs>
        <filter id="mglow-${id}"><feGaussianBlur stdDeviation="2.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#1A2E1A" stroke-width="${strokeWidth}"/>
      <circle id="marc-${id}" cx="${cx}" cy="${cy}" r="${r}" fill="none"
        stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round"
        stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}"
        transform="rotate(-90 ${cx} ${cy})"
        filter="url(#mglow-${id})" style="transition: stroke-dashoffset 1s ease"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" dominant-baseline="middle"
        font-family="'JetBrains Mono','Fira Code',monospace" font-size="16"
        font-weight="700" fill="${color}">${displayVal}${String(value).includes('.') && String(value).length > 4 ? '' : '%'}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle"
        font-family="Inter,sans-serif" font-size="9" fill="#A5D6A7">${label}</text>
    </svg>`;

    setTimeout(() => {
        const arc = document.getElementById(`marc-${id}`);
        if (arc) arc.style.strokeDashoffset = offset;
    }, 300);
}

// ── Animated Count-Up ────────────────────────────────────────
function animateCountUp(el, target, duration = 1800, suffix = '') {
    if (!el) return;
    const isFloat = String(target).includes('.');
    const numTarget = parseFloat(target);
    const start = performance.now();
    const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = numTarget * eased;
        el.textContent = isFloat
            ? current.toFixed(2) + suffix
            : Math.round(current).toLocaleString() + suffix;
        if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

// ── Horizontal Bar Chart (Feature Impact) ───────────────────
function createFeatureBarChart(containerId, features) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const maxVal = Math.max(...features.map(f => Math.abs(f.value)));
    container.innerHTML = features.map(f => {
        const pct = (Math.abs(f.value) / (maxVal || 1)) * 100;
        const color = f.value >= 0 ? '#00E676' : '#FF5252';
        const glowColor = f.value >= 0 ? 'rgba(0,230,118,0.4)' : 'rgba(255,82,82,0.4)';
        const sign = f.value >= 0 ? '+' : '';
        return `
      <div class="bar-row">
        <span class="bar-label">${f.name}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:0%;background:${color};box-shadow:0 0 8px ${glowColor};
            transition:width 1s cubic-bezier(.4,0,.2,1)" data-target="${pct}"></div>
        </div>
        <span class="bar-value" style="color:${color}">${sign}${f.value.toFixed(2)}</span>
      </div>`;
    }).join('');

    // Animate bars after render
    setTimeout(() => {
        container.querySelectorAll('.bar-fill').forEach(bar => {
            bar.style.width = bar.dataset.target + '%';
        });
    }, 100);
}

// ── Mini Sparkline Chart (Live Feed) ────────────────────────
function createSparkline(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    let points = Array.from({ length: 20 }, () => 30 + Math.random() * 40);

    function draw() {
        ctx.clearRect(0, 0, w, h);
        const step = w / (points.length - 1);
        ctx.beginPath();
        ctx.moveTo(0, h - points[0] * (h / 100));
        points.forEach((p, i) => {
            ctx.lineTo(i * step, h - p * (h / 100));
        });
        ctx.strokeStyle = '#00E676';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 6;
        ctx.shadowColor = '#00E676';
        ctx.stroke();

        // Gradient fill
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(0,230,118,0.3)');
        grad.addColorStop(1, 'rgba(0,230,118,0)');
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
    }

    draw();
    setInterval(() => {
        points.shift();
        points.push(20 + Math.random() * 60);
        draw();
    }, 800);
}

// ── Confidence Line Chart ────────────────────────────────────
function createConfidenceChart(canvasId, confidence) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Generate wavy confidence data around the confidence value
    const base = parseFloat(confidence) || 85;
    const pts = Array.from({ length: 30 }, (_, i) => {
        const noise = (Math.random() - 0.5) * 6;
        const trend = base - 30 + (i / 29) * 30;
        return Math.min(100, Math.max(10, trend + noise));
    });

    const step = w / (pts.length - 1);
    ctx.clearRect(0, 0, w, h);

    // Draw grid lines
    ctx.strokeStyle = 'rgba(42,90,53,0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Draw line
    ctx.beginPath();
    pts.forEach((p, i) => {
        const x = i * step;
        const y = h - (p / 100) * h;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00E676';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00E676';
    ctx.stroke();

    // Fill
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0,230,118,0.25)');
    grad.addColorStop(1, 'rgba(0,230,118,0)');
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
}

// ── Progress Bar ─────────────────────────────────────────────
function animateProgressBar(barEl, targetPct) {
    if (!barEl) return;
    barEl.style.width = '0%';
    setTimeout(() => {
        barEl.style.width = targetPct + '%';
    }, 150);
}
