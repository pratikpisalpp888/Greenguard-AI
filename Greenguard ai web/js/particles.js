// ============================================================
// GreenGuard AI — Floating Particle Animation (Canvas)
// ============================================================

class ParticleSystem {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.count = options.count || 60;
    this.minSize = options.minSize || 1.5;
    this.maxSize = options.maxSize || 4;
    this.minSpeed = options.minSpeed || 0.3;
    this.maxSpeed = options.maxSpeed || 0.9;
    this.colors = options.colors || ['#00E676', '#69F0AE', '#B9F6CA', '#00C853'];
    this.animId = null;
    this.resize();
    this.init();
    this.animate();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createParticle() {
    const size = this.minSize + Math.random() * (this.maxSize - this.minSize);
    return {
      x: Math.random() * this.canvas.width,
      y: this.canvas.height + Math.random() * 100,
      size,
      speed: this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed),
      opacity: 0.1 + Math.random() * 0.7,
      color: this.colors[Math.floor(Math.random() * this.colors.length)],
      drift: (Math.random() - 0.5) * 0.4,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.02 + Math.random() * 0.03,
    };
  }

  init() {
    this.particles = [];
    for (let i = 0; i < this.count; i++) {
      const p = this.createParticle();
      p.y = Math.random() * this.canvas.height; // spread vertically on init
      this.particles.push(p);
    }
  }

  animate() {
    if (!this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.particles.forEach((p, i) => {
      p.y -= p.speed;
      p.x += p.drift;
      p.pulse += p.pulseSpeed;
      const pulseFactor = 0.8 + 0.2 * Math.sin(p.pulse);
      const alpha = p.opacity * pulseFactor * (p.y / this.canvas.height);

      // Draw glowing dot
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      this.ctx.shadowBlur = p.size * 4;
      this.ctx.shadowColor = p.color;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * pulseFactor, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      // Reset when out of view
      if (p.y < -20 || p.x < -50 || p.x > this.canvas.width + 50) {
        this.particles[i] = this.createParticle();
      }
    });

    this.animId = requestAnimationFrame(() => this.animate());
  }

  destroy() {
    if (this.animId) cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.resize);
  }
}

// Global particle system instance
let globalParticles = null;

function initParticles(canvasId = 'particles-canvas', intense = false) {
  if (globalParticles) globalParticles.destroy();
  globalParticles = new ParticleSystem(canvasId, {
    count: intense ? 120 : 65,
    minSize: 1,
    maxSize: intense ? 5 : 3.5,
    minSpeed: 0.3,
    maxSpeed: intense ? 1.2 : 0.8,
  });
}
