const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const canvas = document.querySelector('#cursor-trail');
const context = canvas.getContext('2d');

if (context) {
  const dots = [];
  let pointer = null;
  let frame = 0;

  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (pointer) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    context.clearRect(0, 0, innerWidth, innerHeight);

    context.fillStyle = '#d7715f';
    for (let index = dots.length - 1; index >= 0; index--) {
      const dot = dots[index];
      const life = 1 - (now - dot.born) / 420;
      if (life <= 0) {
        dots.splice(index, 1);
        continue;
      }
      context.globalAlpha = .68 * life;
      context.beginPath();
      context.arc(dot.x, dot.y, dot.radius * life, 0, Math.PI * 2);
      context.fill();
    }

    if (pointer) {
      context.globalAlpha = 1;
      context.beginPath();
      context.arc(pointer.x, pointer.y, pointer.link ? 4 : 2.5, 0, Math.PI * 2);
      context.lineWidth = 1;
      context.strokeStyle = '#562c2a';
      context.stroke();
      context.fill();
    }
    if (dots.length) schedule();
  }

  function reset() {
    pointer = null;
    dots.length = 0;
    document.documentElement.classList.remove('has-trail');
    schedule();
  }

  window.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;

    const {clientX: x, clientY: y} = event;
    if (!pointer || Math.hypot(x - pointer.x, y - pointer.y) >= 3) {
      const born = performance.now();
      for (let count = 0; count < 2; count++) {
        dots.push({x: x + (Math.random() - .5) * 7, y: y + (Math.random() - .5) * 7, radius: .8 + Math.random() * 1.8, born});
      }
      if (dots.length > 150) dots.splice(0, dots.length - 150);
    }
    pointer = {x, y, link: Boolean(event.target.closest('a'))};
    document.documentElement.classList.add('has-trail');
    schedule();
  }, {passive: true});

  window.addEventListener('resize', resize);
  window.addEventListener('blur', reset);
  document.documentElement.addEventListener('pointerleave', reset);
  motion.addEventListener('change', reset);
  resize();
}
