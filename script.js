const canvas = document.getElementById('galaxy');
const ctx = canvas.getContext('2d');
const countEl = document.getElementById('particleCount');

let W, H, particles = [], mouse = { x: -9999, y: -9999 }, exploding = false;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

class Particle {
  constructor(x, y, fromCenter = false) {
    if (fromCenter) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.x = W / 2; this.y = H / 2;
    } else {
      this.x = x ?? Math.random() * W;
      this.y = y ?? Math.random() * H;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
    }
    this.size = Math.random() * 2.5 + 0.5;
    this.baseSize = this.size;
    this.life = 1;
    this.decay = Math.random() * 0.002 + 0.001;
    const hue = Math.random() * 60 + 200;
    this.color = `hsl(${hue}, 80%, 70%)`;
    this.trail = [];
    this.orbitSpeed = (Math.random() - 0.5) * 0.02;
    this.orbitRadius = Math.random() * 2;
    this.angle = Math.random() * Math.PI * 2;
  }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();

    const dx = mouse.x - this.x;
    const dy = mouse.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 150) {
      const force = (150 - dist) / 150;
      this.vx -= (dx / dist) * force * 0.3;
      this.vy -= (dy / dist) * force * 0.3;
    }

    // Gentle attraction toward center
    const cx = W / 2 - this.x, cy = H / 2 - this.y;
    const cdist = Math.sqrt(cx * cx + cy * cy);
    if (cdist > 50) {
      this.vx += (cx / cdist) * 0.02;
      this.vy += (cy / cdist) * 0.02;
    }

    this.angle += this.orbitSpeed;
    this.vx *= 0.98;
    this.vy *= 0.98;
    this.x += this.vx + Math.cos(this.angle) * this.orbitRadius;
    this.y += this.vy + Math.sin(this.angle) * this.orbitRadius;
    this.life -= this.decay;
    if (this.x < 0) this.x = W; if (this.x > W) this.x = 0;
    if (this.y < 0) this.y = H; if (this.y > H) this.y = 0;
  }

  draw() {
    // Trail
    for (let i = 0; i < this.trail.length; i++) {
      const alpha = (i / this.trail.length) * this.life * 0.3;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, this.size * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = this.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla');
      ctx.fill();
    }
    // Core
    ctx.save();
    ctx.globalAlpha = this.life;
    const grd = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 3);
    grd.addColorStop(0, '#fff');
    grd.addColorStop(0.3, this.color);
    grd.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.restore();
  }
}

// Init
for (let i = 0; i < 350; i++) particles.push(new Particle());

function connectParticles() {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 80) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        const alpha = (1 - dist / 80) * 0.15;
        ctx.strokeStyle = `rgba(150,150,255,${alpha})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }
}

function animate() {
  ctx.fillStyle = 'rgba(0,0,3,0.15)';
  ctx.fillRect(0, 0, W, H);

  // Nebula background pulse
  const t = Date.now() * 0.001;
  for (let i = 0; i < 3; i++) {
    const grd = ctx.createRadialGradient(
      W/2 + Math.sin(t * 0.3 + i * 2) * 100,
      H/2 + Math.cos(t * 0.2 + i * 2) * 80,
      0, W/2, H/2, Math.min(W, H) * 0.6
    );
    grd.addColorStop(0, `hsla(${220 + i * 40}, 80%, 30%, 0.03)`);
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  connectParticles();
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.update(); p.draw(); });

  while (particles.length < 350) particles.push(new Particle());
  countEl.textContent = `Particles: ${particles.length}`;
  requestAnimationFrame(animate);
}

animate();

window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });
window.addEventListener('click', e => {
  for (let i = 0; i < 30; i++) particles.push(new Particle(e.clientX + (Math.random()-0.5)*20, e.clientY + (Math.random()-0.5)*20));
});

document.getElementById('explode').addEventListener('click', () => {
  particles = [];
  for (let i = 0; i < 500; i++) particles.push(new Particle(null, null, true));
});
document.getElementById('reset').addEventListener('click', () => {
  particles = [];
  for (let i = 0; i < 350; i++) particles.push(new Particle());
});