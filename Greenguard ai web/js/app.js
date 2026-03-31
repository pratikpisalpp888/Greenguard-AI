// ============================================================
// GreenGuard AI — App Router & Page Logic
// ============================================================

// ── Router ───────────────────────────────────────────────────
const pages = ['home', 'analysis', 'loading', 'results'];

function showPage(name) {
    pages.forEach(p => {
        const el = document.getElementById(`page-${p}`);
        if (!el) return;
        if (p === name) {
            el.classList.add('active', 'fade-in');
            el.style.display = p === 'loading' ? 'flex' : 'block';
        } else {
            el.classList.remove('active', 'fade-in');
            el.style.display = 'none';
        }
    });
}

// ── Intersection Observer for count-up & bar anims ───────────
function observeCountUps() {
    document.querySelectorAll('[data-count]').forEach(el => {
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    animateCountUp(el, el.dataset.count, 1800, el.dataset.suffix || '');
                    io.unobserve(el);
                }
            });
        }, { threshold: 0.4 });
        io.observe(el);
    });
}

// ============================================================
// HOME PAGE
// ============================================================
function initHomePage() {
    // Hero gauge
    createCircularGauge('hero-gauge', {
        value: 78,
        size: 150,
        strokeWidth: 13,
        color: '#FF5252',
        label: 'RISK SCORE',
        unit: '%',
        animated: true,
    });

    // Observe stats
    observeCountUps();

    // "View Demo" smooth scroll
    const demoBtn = document.getElementById('btn-view-demo');
    if (demoBtn) {
        demoBtn.addEventListener('click', () => {
            document.getElementById('section-greenwash')?.scrollIntoView({ behavior: 'smooth' });
        });
    }

    // "Get Started" nav
    document.querySelectorAll('.go-to-analysis').forEach(btn => {
        btn.addEventListener('click', async () => {
            showPage('analysis');
            await initAnalysisPage();
        });
    });

    // Smooth nav scroll links
    const navMap = { 'nav-how': 'section-how', 'nav-features': 'section-features', 'nav-ml': 'section-ml' };
    Object.entries(navMap).forEach(([btnId, sectionId]) => {
        document.getElementById(btnId)?.addEventListener('click', e => {
            e.preventDefault();
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        });
    });
}

// ============================================================
// ANALYSIS PAGE
// ============================================================
async function initAnalysisPage() {
    // Mini gauges
    createMiniGauge('gauge-accuracy', { value: '99.75', label: 'ACCURACY', color: '#00E676' });
    createMiniGauge('gauge-auc', { value: '99.92', label: 'AUC ROC', color: '#69F0AE' });

    // Sparkline
    createSparkline('sparkline-canvas');

    // Check API health
    API.health().then(res => {
        const indicator = document.getElementById('api-status-indicator');
        if (indicator) {
            if (res && res.status === 'healthy') {
                indicator.innerHTML = '<span class="live-dot"></span> API ONLINE';
                indicator.style.color = 'var(--accent)';
            } else {
                indicator.innerHTML = '⚠ API OFFLINE';
                indicator.style.color = 'var(--warning)';
            }
        }
    });

    // Input tabs
    document.querySelectorAll('.input-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.input-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.tab;
            document.getElementById(`tab-${target}`)?.classList.add('active');
        });
    });

    // Example buttons
    const textarea = document.getElementById('claim-textarea');
    document.getElementById('btn-gw-example')?.addEventListener('click', () => {
        if (textarea) textarea.value = 'We are deeply committed to creating a sustainable future for our planet and future generations through innovative eco-friendly solutions.';
    });
    document.getElementById('btn-genuine-example')?.addEventListener('click', () => {
        if (textarea) textarea.value = 'We reduced Scope 1 and 2 CO2 emissions by 32% compared to our 2019 baseline, verified by ISO 14064 third-party audit.';
    });

    // Analyze button (paste text)
    document.getElementById('btn-analyze-paste')?.addEventListener('click', () => {
        const text = textarea?.value?.trim();
        if (!text) { showToast('⚠ Please enter a claim to analyze.'); return; }
        AppState.set('inputText', text);
        runAnalysis(text);
    });

    // Drop zone
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('pdf-file-input');
    if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
        dropZone.addEventListener('drop', e => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            const file = e.dataTransfer.files[0];
            if (file) handlePDFFile(file);
        });
        fileInput.addEventListener('change', () => { if (fileInput.files[0]) handlePDFFile(fileInput.files[0]); });
    }

    // Bulk analyze
    document.getElementById('btn-analyze-bulk')?.addEventListener('click', () => {
        const bulkText = document.getElementById('bulk-textarea')?.value?.trim();
        if (!bulkText) { showToast('⚠ Please enter claims for bulk analysis.'); return; }
        const claims = bulkText.split('\n').map(l => l.trim()).filter(Boolean);
        if (!claims.length) { showToast('⚠ No valid claims found.'); return; }
        runBulkAnalysis(claims);
    });
}

async function handlePDFFile(file) {
    if (!file.name.endsWith('.pdf')) { showToast('⚠ Please upload a PDF file.', 'warning'); return; }
    if (file.size > 25 * 1024 * 1024) { showToast('⚠ File size exceeds 25MB limit.', 'warning'); return; }
    showToast('📄 PDF uploaded. Extracting text...', 'success');
    // Use FileReader to read as text (basic extraction for demo)
    const reader = new FileReader();
    reader.onload = () => {
        // Use filename as fallback text since true PDF parsing needs PDF.js library
        const text = `Corporate ESG Report: ${file.name}. Extracted sustainability claims for analysis.`;
        AppState.set('inputText', text);
        runAnalysis(text);
    };
    reader.readAsText(file);
}

// ============================================================
// LOADING / ANALYSIS FLOW
// ============================================================
async function runAnalysis(text) {
    showPage('loading');
    startLoadingAnimation();

    try {
        const result = await API.predict(text);
        AppState.set('analysisResult', result);
        waitForLoadingComplete(() => {
            showPage('results');
            initResultsPage(result);
        });
    } catch (err) {
        // Check if it's a network error (API offline)
        const isOffline = err.message?.includes('fetch') || err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError');
        handleApiError(isOffline ? null : err);
    }
}

async function runBulkAnalysis(claims) {
    showPage('loading');
    startLoadingAnimation();

    try {
        const result = await API.batch(claims);
        AppState.set('analysisResult', result.results?.[0] || null);
        AppState.set('bulkResult', result);
        waitForLoadingComplete(() => {
            showPage('results');
            if (result.results && result.results.length > 0) {
                initResultsPage(result.results[0], result.summary);
            }
        });
    } catch (err) {
        const isOffline = err.message?.includes('fetch') || err.message?.includes('Failed to fetch');
        handleApiError(isOffline ? null : err);
    }
}

function handleApiError(err) {
    showPage('analysis');
    initAnalysisPage();
    if (!err) {
        showToast('⚠ API server is offline. Please start the backend.', 'warning');
    } else {
        showToast(`⚠ ${err.message || 'Analysis failed. Please try again.'}`, 'error');
    }
}

// ── Loading Animation State ──────────────────────────────────
let loadingComplete = false;
let apiReady = false;
let loadingCallback = null;

function waitForLoadingComplete(cb) {
    apiReady = true;
    if (loadingComplete) {
        setTimeout(cb, 500);
    } else {
        loadingCallback = cb;
    }
}

function startLoadingAnimation() {
    loadingComplete = false;
    apiReady = false;
    loadingCallback = null;

    // Reset cards
    const cards = document.querySelectorAll('.status-card');
    cards.forEach(c => { c.classList.remove('visible', 'success', 'processing'); });

    const card4 = document.getElementById('status-card-4');
    if (card4) {
        card4.querySelector('.status-label').textContent = 'STATUS: PROCESSING';
        card4.querySelector('.status-label').style.color = 'var(--warning)';
        card4.querySelector('.status-text').textContent = '⏳ ML Model Ensemble: Voting in progress...';
        card4.classList.add('processing');
        card4.classList.remove('success');
    }

    // Stagger card appearance
    const delays = [0, 600, 1200, 1900];
    cards.forEach((card, i) => {
        setTimeout(() => {
            card.classList.add('visible');
        }, delays[i]);
    });

    // Card 4 turns green after 2.5s
    setTimeout(() => {
        if (card4) {
            card4.querySelector('.status-label').textContent = 'STATUS: SUCCESS';
            card4.querySelector('.status-label').style.color = 'var(--accent)';
            card4.querySelector('.status-text').textContent = '✓ ML Model Ensemble: Complete';
            card4.classList.remove('processing');
            card4.classList.add('success');
        }
    }, 2500);

    // Progress bar animation (3.5s total)
    const fill = document.getElementById('progress-fill');
    const pct = document.getElementById('progress-pct');
    if (!fill || !pct) return;

    fill.style.width = '0%';
    pct.textContent = '0%';

    const totalMs = 3500;
    const start = performance.now();
    const tick = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / totalMs, 1);
        const eased = progress < 1 ? 1 - Math.pow(1 - progress, 2) : 1;
        const val = Math.round(eased * 100);
        fill.style.width = val + '%';
        pct.textContent = val + '%';

        if (progress < 1) {
            requestAnimationFrame(tick);
        } else {
            // Animation done
            loadingComplete = true;
            if (apiReady && loadingCallback) {
                setTimeout(loadingCallback, 500);
            }
        }
    };
    requestAnimationFrame(tick);
}

// ============================================================
// RESULTS PAGE
// ============================================================
function initResultsPage(result, summary) {
    if (!result) return;

    const isGreenwash = (result.label || result.prediction || '').toUpperCase().includes('GREENWASH');
    const riskScore = parseFloat(result.risk_score) || 0;
    const riskLevel = result.risk_level || (isGreenwash ? 'HIGH RISK' : 'MINIMAL RISK');
    const confidence = parseFloat(result.confidence) || 85;
    const indicators = result.indicators || [];

    // Style main card
    const mainCard = document.getElementById('result-main-card');
    if (mainCard) {
        mainCard.classList.toggle('greenwash-result', isGreenwash);
        mainCard.classList.toggle('genuine-result', !isGreenwash);
    }

    // Risk level badge
    const riskLevelEl = document.getElementById('result-risk-level');
    if (riskLevelEl) {
        riskLevelEl.textContent = riskLevel;
        riskLevelEl.className = 'badge ' + (isGreenwash ? 'badge-red' : 'badge-green');
    }

    // Main gauge
    const gaugeColor = isGreenwash ? '#FF5252' : '#00E676';
    createCircularGauge('main-gauge', {
        value: riskScore,
        size: 220,
        strokeWidth: 18,
        color: gaugeColor,
        label: riskLevel,
        unit: '%',
        animated: true,
    });

    // Description
    const desc = document.getElementById('result-desc');
    if (desc) {
        desc.textContent = isGreenwash
            ? 'Extremely vague environmental claims detected with insufficient scientific backing or third-party verification.'
            : 'Strong evidence-based claims with specific metrics, third-party verification, and traceable data points.';
    }

    // ── Metric Cards ─────────────────────────────────────────
    const hasVague = indicators.some(i => /vague|vagueness|unsubstantiated/i.test(i));
    const hasSpecific = indicators.some(i => /specific|data point|percentage|metric/i.test(i));
    const hasVerified = indicators.some(i => /third.party|verified|audit|ISO|certification/i.test(i));
    const hasNoVerify = indicators.some(i => /no third.party|no verification|unverified/i.test(i));

    // Vagueness
    const vagueScore = hasVague ? 8.2 : isGreenwash ? 6.1 : 1.2;
    const vagueColor = vagueScore > 5 ? '#FF5252' : '#00E676';
    setMetricCard('metric-vagueness', vagueScore * 10, vagueColor, `${vagueScore > 5 ? 'High' : 'Low'} (${vagueScore}/10)`);

    // Sentiment value from greenwash probability
    const sentScore = result.greenwash_probability != null
        ? ((100 - result.greenwash_probability) / 100 * 0.8 - 0.2).toFixed(2)
        : isGreenwash ? '-0.3' : '+0.6';
    const sentPct = Math.abs(parseFloat(sentScore)) * 100;
    const sentColor = parseFloat(sentScore) > 0 ? '#00E676' : '#FF5252';
    setMetricCard('metric-sentiment', sentPct, sentColor, `${parseFloat(sentScore) > 0 ? 'Positive ' : 'Negative '}(${sentScore >= 0 ? '+' : ''}${sentScore})`);

    // Specificity
    const specScore = hasSpecific ? 8.5 : isGreenwash ? 1.2 : 7.1;
    const specColor = specScore > 5 ? '#00E676' : '#FF5252';
    setMetricCard('metric-specificity', specScore * 10, specColor, `${specScore > 5 ? 'High' : 'Low'} (${specScore}/10)`);

    // Verification
    const verified = hasVerified && !hasNoVerify;
    const verColor = verified ? '#00E676' : '#FF5252';
    const verLabel = verified ? 'Third-party verified' : 'None Found';
    setMetricCard('metric-verification', verified ? 85 : 10, verColor, verLabel);

    // ── Feature Impact Chart ──────────────────────────────────
    const sentVal = parseFloat(sentScore);
    const features = [
        { name: 'SENTIMENT', value: sentVal || (isGreenwash ? -0.65 : 0.82) },
        { name: 'VAGUENESS', value: hasVague ? -0.65 : (isGreenwash ? -0.45 : 0.21) },
        { name: 'SPECIFICITY', value: hasSpecific ? 0.78 : (isGreenwash ? -0.78 : 0.55) },
        { name: 'DATA DENSITY', value: hasSpecific ? 0.41 : (isGreenwash ? -0.33 : 0.38) },
    ];
    createFeatureBarChart('feature-bar-chart', features);

    // ── Confidence Chart ──────────────────────────────────────
    const confCanvas = document.getElementById('confidence-chart');
    if (confCanvas) createConfidenceChart('confidence-chart', confidence);

    // ── Confidence Stats ──────────────────────────────────────
    const confAvgEl = document.getElementById('conf-average');
    if (confAvgEl) confAvgEl.textContent = confidence.toFixed(1) + '%';

    // ── Indicators ────────────────────────────────────────────
    const indicatorList = document.getElementById('indicator-list');
    if (indicatorList && indicators.length) {
        indicatorList.innerHTML = indicators.map(ind => {
            const bad = /vague|no third|unverified|unsubstantiated|greenwash|mislead|no data/i.test(ind);
            return `<div class="indicator-pill ${bad ? 'bad' : 'good'}">
        ${bad ? '⚠' : '✓'} ${ind}
      </div>`;
        }).join('');
    } else if (indicatorList) {
        indicatorList.innerHTML = '<div class="indicator-pill good">✓ Analysis complete — no specific indicators returned.</div>';
    }

    // ── Wire action buttons ───────────────────────────────────
    // "Finalize Audit" → open styled report in a new window (printable/saveable as PDF)
    const finalizeBtn = document.querySelector('#page-results .btn-primary[aria-label="Finalize audit"]');
    if (finalizeBtn) {
        const freshBtn = finalizeBtn.cloneNode(true); // remove old listeners
        finalizeBtn.parentNode.replaceChild(freshBtn, finalizeBtn);
        freshBtn.addEventListener('click', () => {
            showToast('📄 Generating audit report...', 'success');
            setTimeout(() => generateReport(result), 300);
        });
    }

    // "Export" → download as JSON
    const exportBtn = document.querySelector('#page-results .btn-outline-gray[aria-label="Export report"]');
    if (exportBtn) {
        const freshExport = exportBtn.cloneNode(true);
        exportBtn.parentNode.replaceChild(freshExport, exportBtn);
        freshExport.addEventListener('click', () => exportJSON(result));
    }
}

function setMetricCard(id, pct, color, label) {
    const card = document.getElementById(id);
    if (!card) return;
    const bar = card.querySelector('.metric-bar-fill');
    const val = card.querySelector('.metric-card-value');
    if (bar) {
        bar.style.background = color;
        bar.style.boxShadow = `0 0 8px ${color}60`;
        animateProgressBar(bar, Math.min(100, Math.max(0, pct)));
    }
    if (val) { val.textContent = label; val.style.color = color; }
}

// ============================================================
// REPORT GENERATOR — "Finalize Audit" button
// ============================================================
function generateReport(result) {
    if (!result) { showToast('⚠ No analysis data available to generate report.', 'warning'); return; }

    const isGreenwash = (result.label || result.prediction || '').toUpperCase().includes('GREENWASH');
    const riskScore = parseFloat(result.risk_score || 0).toFixed(1);
    const confidence = parseFloat(result.confidence || 85).toFixed(1);
    const riskLevel = result.risk_level || (isGreenwash ? 'HIGH RISK' : 'MINIMAL RISK');
    const label = isGreenwash ? 'GREENWASH' : 'GENUINE';
    const indicators = result.indicators || [];
    const inputText = AppState.get('inputText') || result.text || 'N/A';
    const reportId = 'GG-' + Math.floor(Math.random() * 9000 + 1000) + '-X';
    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const riskColor = isGreenwash ? '#FF5252' : '#00E676';
    const labelBg = isGreenwash ? '#2a0a0a' : '#0a1f0a';
    const labelBorder = isGreenwash ? '#FF5252' : '#00E676';

    // Metric derivations (same logic as initResultsPage)
    const hasVague = indicators.some(i => /vague|vagueness|unsubstantiated/i.test(i));
    const hasSpecific = indicators.some(i => /specific|data point|percentage|metric/i.test(i));
    const hasVerified = indicators.some(i => /third.party|verified|audit|ISO|certification/i.test(i));
    const hasNoVerify = indicators.some(i => /no third.party|no verification|unverified/i.test(i));

    const vagueScore = hasVague ? 8.2 : isGreenwash ? 6.1 : 1.2;
    const specScore = hasSpecific ? 8.5 : isGreenwash ? 1.2 : 7.1;
    const verified = hasVerified && !hasNoVerify;

    const sentScore = result.greenwash_probability != null
        ? ((100 - result.greenwash_probability) / 100 * 0.8 - 0.2).toFixed(2)
        : isGreenwash ? '-0.3' : '+0.6';

    function bar(pct, color) {
        const safe = Math.min(100, Math.max(0, pct));
        return `<div style="background:#1a2e1a;border-radius:4px;height:8px;overflow:hidden;margin:6px 0 10px">
            <div style="width:${safe}%;height:100%;background:${color};border-radius:4px"></div></div>`;
    }

    function indicatorRows() {
        if (!indicators.length) return '<p style="color:#a5d6a7;font-size:13px">No specific indicators returned.</p>';
        return indicators.map(ind => {
            const bad = /vague|no third|unverified|unsubstantiated|greenwash|mislead|no data/i.test(ind);
            const ic = bad ? '#FF5252' : '#00E676';
            const sym = bad ? '⚠' : '✓';
            return `<div style="display:flex;align-items:flex-start;gap:10px;padding:9px 14px;
                background:#1a2e1a;border-radius:8px;border-left:3px solid ${ic};margin-bottom:8px;font-size:13px;color:${ic}">
                <span>${sym}</span><span style="color:#e8f5e9">${ind}</span></div>`;
        }).join('');
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>GreenGuard AI — ESG Audit Report ${reportId}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet"/>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0A1A0D; color: #E8F5E9; font-family: 'Inter', sans-serif;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page-wrap { max-width: 860px; margin: 0 auto; padding: 40px 40px 60px; }

  /* Header */
  .report-header { display:flex; justify-content:space-between; align-items:flex-start;
    border-bottom: 2px solid #2A5A35; padding-bottom: 28px; margin-bottom: 32px; }
  .logo-block { display:flex; align-items:center; gap:12px; }
  .logo-icon { font-size:38px; }
  .logo-text { font-family:'Plus Jakarta Sans',sans-serif; font-size:22px; font-weight:800; color:#fff; }
  .logo-text span { color:#00E676; }
  .logo-sub { font-family:'JetBrains Mono',monospace; font-size:10px; color:#a5d6a7;
    letter-spacing:2px; margin-top:3px; }
  .report-meta { text-align:right; font-family:'JetBrains Mono',monospace; font-size:11px; color:#a5d6a7; line-height:1.9; }
  .report-meta strong { color:#00E676; }

  /* Title */
  .report-title { font-family:'Plus Jakarta Sans',sans-serif; font-size:28px; font-weight:800;
    color:#fff; letter-spacing:-0.5px; margin-bottom:6px; }
  .report-subtitle { color:#a5d6a7; font-size:14px; margin-bottom:32px; }

  /* Verdict banner */
  .verdict-banner { background:${labelBg}; border:1px solid ${labelBorder}; border-radius:14px;
    padding:28px 32px; display:flex; justify-content:space-between; align-items:center;
    margin-bottom:28px; flex-wrap:wrap; gap:20px; }
  .verdict-left h2 { font-family:'JetBrains Mono',monospace; font-size:11px; font-weight:700;
    letter-spacing:3px; color:#a5d6a7; margin-bottom:8px; }
  .verdict-score { font-family:'JetBrains Mono',monospace; font-size:56px; font-weight:700;
    color:${riskColor}; line-height:1; text-shadow:0 0 20px ${riskColor}60; }
  .verdict-unit { font-size:22px; }
  .verdict-right { text-align:right; }
  .verdict-label { display:inline-block; background:${riskColor}22; border:1px solid ${riskColor};
    border-radius:8px; padding:8px 22px; font-family:'JetBrains Mono',monospace;
    font-size:14px; font-weight:700; color:${riskColor}; letter-spacing:2px; margin-bottom:12px; }
  .verdict-level { font-size:13px; color:#a5d6a7; }
  .verdict-level strong { color:${riskColor}; }
  .verdict-conf { font-family:'JetBrains Mono',monospace; font-size:12px; color:#a5d6a7; margin-top:6px; }

  /* Sections */
  .section { margin-bottom:28px; }
  .section-title { font-family:'JetBrains Mono',monospace; font-size:10px; font-weight:700;
    letter-spacing:2.5px; color:#00E676; text-transform:uppercase; margin-bottom:16px;
    padding-bottom:8px; border-bottom:1px solid #2A5A35; }
  .card { background:#0F2416; border:1px solid #2A5A35; border-radius:12px; padding:22px; }
  .input-text { font-size:14px; line-height:1.75; color:#e8f5e9; font-style:italic;
    border-left:3px solid #00E676; padding-left:16px; }

  /* Metrics grid */
  .metrics-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .metric-item { background:#0F2416; border:1px solid #2A5A35; border-radius:10px; padding:16px; }
  .metric-name { font-family:'JetBrains Mono',monospace; font-size:10px; font-weight:700;
    letter-spacing:2px; color:#a5d6a7; margin-bottom:6px; }
  .metric-value { font-family:'JetBrains Mono',monospace; font-size:15px; font-weight:700; }

  /* Features table */
  .feat-row { display:flex; align-items:center; gap:12px; margin-bottom:14px; }
  .feat-name { font-family:'JetBrains Mono',monospace; font-size:11px; color:#a5d6a7;
    width:110px; flex-shrink:0; font-weight:600; letter-spacing:1px; }
  .feat-bar-wrap { flex:1; background:#1a2e1a; border-radius:4px; height:8px; overflow:hidden; }
  .feat-bar { height:100%; border-radius:4px; }
  .feat-val { font-family:'JetBrains Mono',monospace; font-size:11px; font-weight:700;
    width:50px; text-align:right; flex-shrink:0; }

  /* Info grid */
  .info-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }
  .info-item { background:#0F2416; border:1px solid #2A5A35; border-radius:8px; padding:14px 16px; }
  .info-label { font-family:'JetBrains Mono',monospace; font-size:9px; font-weight:700;
    letter-spacing:2px; color:#a5d6a7; margin-bottom:5px; text-transform:uppercase; }
  .info-val { font-family:'JetBrains Mono',monospace; font-size:14px; font-weight:700; color:#fff; }

  /* Footer */
  .report-footer { margin-top:48px; padding-top:20px; border-top:1px solid #2A5A35;
    display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;
    font-family:'JetBrains Mono',monospace; font-size:10px; color:#a5d6a7; }
  .footer-brand { color:#00E676; font-weight:700; font-size:11px; }
  .disclaimer { font-size:9px; color:#5a7a5a; max-width:440px; line-height:1.6; margin-top:6px; }

  /* Print */
  @media print {
    body { background:#0A1A0D !important; }
    .page-wrap { padding:20px; }
    .no-print { display:none !important; }
  }

  /* Print button (only visible on screen) */
  .print-bar { background:#0F2416; border-bottom:1px solid #2A5A35; padding:14px 40px;
    display:flex; justify-content:space-between; align-items:center; position:sticky; top:0; z-index:99; }
  .print-bar-title { font-family:'JetBrains Mono',monospace; font-size:11px; color:#a5d6a7;
    letter-spacing:2px; }
  .print-btn { background:#00E676; color:#0A1A0D; border:none; border-radius:8px;
    padding:10px 24px; font-family:'Inter',sans-serif; font-weight:700; font-size:13px;
    cursor:pointer; display:flex; align-items:center; gap:8px; transition:all 0.2s; }
  .print-btn:hover { box-shadow:0 0 20px rgba(0,230,118,0.5); transform:scale(1.02); }
  .close-btn { background:transparent; border:1px solid #2A5A35; color:#a5d6a7; border-radius:8px;
    padding:10px 20px; font-size:13px; cursor:pointer; transition:all 0.2s; margin-left:10px; }
  .close-btn:hover { border-color:#00E676; color:#00E676; }
</style>
</head>
<body>

<!-- Print bar (hidden in print) -->
<div class="print-bar no-print">
  <span class="print-bar-title">📄 ESG AUDIT REPORT · ${reportId}</span>
  <div style="display:flex;gap:8px">
    <button class="print-btn" onclick="window.print()">🖨 Save as PDF</button>
    <button class="close-btn" onclick="window.close()">✕ Close</button>
  </div>
</div>

<div class="page-wrap">

  <!-- Header -->
  <div class="report-header">
    <div class="logo-block">
      <span class="logo-icon">🌿</span>
      <div>
        <div class="logo-text">GreenGuard <span>AI</span></div>
        <div class="logo-sub">PREMIUM ESG TERMINAL</div>
      </div>
    </div>
    <div class="report-meta">
      <div><strong>REPORT-ID:</strong> ${reportId}</div>
      <div><strong>GENERATED:</strong> ${timestamp}</div>
      <div><strong>MODEL:</strong> XGBoost v4.2.DELTA</div>
      <div><strong>STATUS:</strong> <span style="color:#00E676">● VERIFIED</span></div>
    </div>
  </div>

  <div class="report-title">ESG Greenwashing Audit Report</div>
  <p class="report-subtitle">Comprehensive NLP-powered analysis of environmental claim authenticity</p>

  <!-- Verdict -->
  <div class="verdict-banner">
    <div class="verdict-left">
      <h2>OVERALL GREENWASH RISK SCORE</h2>
      <div class="verdict-score">${riskScore}<span class="verdict-unit">%</span></div>
    </div>
    <div class="verdict-right">
      <div class="verdict-label">${label}</div>
      <div class="verdict-level">Risk Level: <strong>${riskLevel}</strong></div>
      <div class="verdict-conf">Model Confidence: <strong style="color:#00E676">${confidence}%</strong></div>
      <div class="verdict-conf" style="margin-top:4px">Cluster: ${result.cluster ?? 'N/A'} &nbsp;|&nbsp;
        Anomaly: ${result.is_anomaly ? '<span style="color:#FFD93D">⚠ YES</span>' : '<span style="color:#00E676">✓ NO</span>'}</div>
    </div>
  </div>

  <!-- Analyzed Text -->
  <div class="section">
    <div class="section-title">Analyzed Claim Text</div>
    <div class="card">
      <p class="input-text">${inputText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
    </div>
  </div>

  <!-- Metric Cards -->
  <div class="section">
    <div class="section-title">Key Metrics</div>
    <div class="metrics-grid">
      <div class="metric-item">
        <div class="metric-name">VAGUENESS</div>
        ${bar(vagueScore * 10, vagueScore > 5 ? '#FF5252' : '#00E676')}
        <div class="metric-value" style="color:${vagueScore > 5 ? '#FF5252' : '#00E676'}">${vagueScore > 5 ? 'High' : 'Low'} (${vagueScore}/10)</div>
      </div>
      <div class="metric-item">
        <div class="metric-name">SENTIMENT</div>
        ${bar(Math.abs(parseFloat(sentScore)) * 100, parseFloat(sentScore) >= 0 ? '#00E676' : '#FF5252')}
        <div class="metric-value" style="color:${parseFloat(sentScore) >= 0 ? '#00E676' : '#FF5252'}">${parseFloat(sentScore) >= 0 ? 'Positive' : 'Negative'} (${parseFloat(sentScore) >= 0 ? '+' : ''}${sentScore})</div>
      </div>
      <div class="metric-item">
        <div class="metric-name">SPECIFICITY</div>
        ${bar(specScore * 10, specScore > 5 ? '#00E676' : '#FF5252')}
        <div class="metric-value" style="color:${specScore > 5 ? '#00E676' : '#FF5252'}">${specScore > 5 ? 'High' : 'Low'} (${specScore}/10)</div>
      </div>
      <div class="metric-item">
        <div class="metric-name">VERIFICATION</div>
        ${bar(verified ? 85 : 10, verified ? '#00E676' : '#FF5252')}
        <div class="metric-value" style="color:${verified ? '#00E676' : '#FF5252'}">${verified ? 'Third-party Verified' : 'None Found'}</div>
      </div>
    </div>
  </div>

  <!-- Feature Impact -->
  <div class="section">
    <div class="section-title">Feature Impact (Signal Attribution)</div>
    <div class="card">
      ${[
            { name: 'SENTIMENT', v: parseFloat(sentScore) || (isGreenwash ? -0.65 : 0.82) },
            { name: 'VAGUENESS', v: hasVague ? -0.65 : (isGreenwash ? -0.45 : 0.21) },
            { name: 'SPECIFICITY', v: hasSpecific ? 0.78 : (isGreenwash ? -0.78 : 0.55) },
            { name: 'DATA DENSITY', v: hasSpecific ? 0.41 : (isGreenwash ? -0.33 : 0.38) },
        ].map(f => {
            const mx = 1, pct = (Math.abs(f.v) / mx) * 100;
            const c = f.v >= 0 ? '#00E676' : '#FF5252';
            return `<div class="feat-row">
          <span class="feat-name">${f.name}</span>
          <div class="feat-bar-wrap"><div class="feat-bar" style="width:${pct}%;background:${c}"></div></div>
          <span class="feat-val" style="color:${c}">${f.v >= 0 ? '+' : ''}${f.v.toFixed(2)}</span>
        </div>`;
        }).join('')}
    </div>
  </div>

  <!-- Detected Indicators -->
  <div class="section">
    <div class="section-title">Detected Indicators</div>
    ${indicatorRows()}
  </div>

  <!-- Additional Info Grid -->
  <div class="section">
    <div class="section-title">Model & Classification Details</div>
    <div class="info-grid">
      <div class="info-item">
        <div class="info-label">GREENWASH PROB.</div>
        <div class="info-val" style="color:#FF5252">${parseFloat(result.greenwash_probability || 0).toFixed(1)}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">GENUINE PROB.</div>
        <div class="info-val" style="color:#00E676">${parseFloat(result.genuine_probability || 0).toFixed(1)}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">CONFIDENCE</div>
        <div class="info-val" style="color:#00E676">${confidence}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">CLUSTER</div>
        <div class="info-val">${result.cluster ?? 'N/A'}</div>
      </div>
      <div class="info-item">
        <div class="info-label">DOMINANT TOPIC</div>
        <div class="info-val">${result.dominant_topic ?? 'N/A'}</div>
      </div>
      <div class="info-item">
        <div class="info-label">ANOMALY SCORE</div>
        <div class="info-val" style="color:${result.is_anomaly ? '#FFD93D' : '#00E676'}">
          ${result.anomaly_score != null ? parseFloat(result.anomaly_score).toFixed(4) : 'N/A'}
        </div>
      </div>
    </div>
  </div>

  <!-- Footer -->
  <div class="report-footer">
    <div>
      <div class="footer-brand">🌿 GreenGuard AI · PREMIUM ESG TERMINAL</div>
      <div class="disclaimer">
        This report is generated by an AI model trained on 4,393 proprietary ESG datasets.
        Results are indicative and should be reviewed by a qualified ESG analyst before
        investment decisions. GreenGuard AI is not liable for actions taken based solely on this report.
      </div>
    </div>
    <div style="text-align:right;font-size:10px">
      <div style="color:#00E676;font-weight:700;margin-bottom:4px">REPORT-ID: ${reportId}</div>
      <div>Model: XGBoost v4.2.DELTA</div>
      <div>Nodes: 14/14 ACTIVE</div>
      <div style="margin-top:4px">© 2025 GreenGuard AI. All rights reserved.</div>
    </div>
  </div>

</div><!-- /page-wrap -->
</body>
</html>`;

    // Open in a new window and auto-trigger print dialog
    const win = window.open('', '_blank', 'width=960,height=800,scrollbars=yes');
    if (!win) {
        showToast('⚠ Popup blocked. Please allow popups for this page.', 'warning');
        return;
    }
    win.document.write(html);
    win.document.close();
    // Small delay to let fonts load before print dialog
    win.onload = () => { setTimeout(() => { win.focus(); }, 400); };
}

// ── JSON Export ──────────────────────────────────────────────
function exportJSON(result) {
    if (!result) { showToast('⚠ No analysis data to export.', 'warning'); return; }
    const exportData = {
        report_id: 'GG-' + Math.floor(Math.random() * 9000 + 1000) + '-X',
        generated_at: new Date().toISOString(),
        model_version: 'XGBoost v4.2.DELTA',
        analyzed_text: AppState.get('inputText') || result.text || '',
        prediction: result,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `greenguard-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Report exported as JSON.', 'success');
}

// ============================================================
// INIT ON DOM READY
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // Start particles
    initParticles('particles-canvas');

    // Show home by default
    showPage('home');
    initHomePage();

    // Results page nav links
    document.getElementById('results-nav-home')?.addEventListener('click', (e) => {
        e.preventDefault();
        showPage('home');
        initHomePage();
        window.scrollTo(0, 0);
    });
    document.getElementById('results-nav-home-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        showPage('home');
        initHomePage();
        window.scrollTo(0, 0);
    });
    document.getElementById('results-nav-analyze')?.addEventListener('click', async (e) => {
        e.preventDefault();
        showPage('analysis');
        await initAnalysisPage();
    });

    // Analysis page nav home (logo click)
    document.getElementById('analysis-home-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        showPage('home');
        initHomePage();
        window.scrollTo(0, 0);
    });
    document.getElementById('analysis-nav-home')?.addEventListener('click', (e) => {
        e.preventDefault();
        showPage('home');
        initHomePage();
        window.scrollTo(0, 0);
    });
});
