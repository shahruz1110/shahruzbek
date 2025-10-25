/* script.js */
/* - Handles animated particle/network background
   - Theme toggle (dark / light) with localStorage persistence
   - Small helpers (year) */

   (() => {
    // THEME TOGGLE
    const body = document.body;
    const btn = document.getElementById('theme-toggle');
    const icon = document.getElementById('theme-icon');
  
    // Initialize theme from localStorage or prefers-color-scheme
    const saved = localStorage.getItem('theme');
    if (saved) {
      if (saved === 'dark') body.classList.add('dark');
    } else {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        body.classList.add('dark');
      }
    }
    updateIcon();
  
    btn.addEventListener('click', () => {
      body.classList.toggle('dark');
      localStorage.setItem('theme', body.classList.contains('dark') ? 'dark' : 'light');
      updateIcon();
    });
  
    function updateIcon(){
      const isDark = body.classList.contains('dark');
      // Change SVG content depending on theme
      icon.innerHTML = isDark ?
        // moon icon
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor"/>' :
        // sun icon
        '<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />'
      ;
    }
  
    // Insert current year
    document.getElementById('year').textContent = new Date().getFullYear();
  
    // PARTICLE / NETWORK BACKGROUND
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');
    let DPR = Math.max(1, window.devicePixelRatio || 1);
  
    let width, height;
    function resize(){
      DPR = Math.max(1, window.devicePixelRatio || 1);
      width = Math.floor(window.innerWidth);
      height = Math.floor(window.innerHeight);
      canvas.width = width * DPR;
      canvas.height = height * DPR;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(DPR,0,0,DPR,0,0);
    }
    window.addEventListener('resize', resize, {passive:true});
    resize();
  
    // Particle system params
    const params = {
      count: Math.round((width*height)/(1400*DPR)), // density
      maxSpeed: 0.6,
      maxRadius: 2.2,
      linkDistance: 120,
      colorA: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6ee7b7',
      colorB: getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim() || '#60a5fa'
    };
  
    let particles = [];
  
    // Mouse interactivity
    const mouse = {x: null, y: null, radius: 110};
    window.addEventListener('mousemove', (e)=>{
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    window.addEventListener('mouseleave', ()=>{ mouse.x = null; mouse.y = null; });
  
    // Create particles
    function initParticles(){
      particles = [];
      const targetCount = Math.max(30, Math.min(140, params.count));
      for(let i=0;i<targetCount;i++){
        particles.push({
          x: Math.random()*width,
          y: Math.random()*height,
          vx: (Math.random()-0.5)*params.maxSpeed,
          vy: (Math.random()-0.5)*params.maxSpeed,
          r: Math.random()*params.maxRadius + 0.6,
          phase: Math.random()*Math.PI*2,
          drift: (Math.random()*0.5)+0.1
        });
      }
    }
    initParticles();
  
    // Animation loop
    let last = performance.now();
    function animate(now){
      const dt = Math.min(40, now - last);
      last = now;
      ctx.clearRect(0,0,width,height);
  
      // subtle gradient overlay for tech look
      const grad = ctx.createLinearGradient(0,0,width,height);
      grad.addColorStop(0, params.colorA || '#6ee7b7');
      grad.addColorStop(1, params.colorB || '#60a5fa');
  
      // update and draw particles
      for (let p of particles){
        // movement with small sinusoidal tebranish
        p.phase += 0.002 * p.drift * dt;
        p.x += p.vx + Math.sin(p.phase)*0.15;
        p.y += p.vy + Math.cos(p.phase)*0.15;
  
        // wrap edges
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;
  
        // mouse attraction
        if (mouse.x !== null){
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < mouse.radius){
            // repel a bit
            const force = (1 - dist / mouse.radius) * 0.6;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }
  
        // draw particle
        ctx.beginPath();
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.95;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fill();
      }
  
      // draw links between close particles
      for (let i=0;i<particles.length;i++){
        for (let j=i+1;j<particles.length;j++){
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx*dx + dy*dy;
          const max = params.linkDistance;
          if (d2 < max*max){
            const dist = Math.sqrt(d2);
            const alpha = 1 - (dist / max);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = params.colorA;
            ctx.globalAlpha = Math.min(0.55, alpha*0.6);
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
  
      // subtle glow overlay
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = grad;
      ctx.fillRect(0,0,width,height);
  
      ctx.globalAlpha = 1;
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  
    // Re-init on resize / theme change (to pick up accent vars)
    let resizeTimer;
    window.addEventListener('resize', ()=>{
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(()=>{
        resize();
        params.colorA = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        params.colorB = getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim();
        initParticles();
      }, 120);
    });
  
    // Also re-init when theme toggled (colors updated)
    const observer = new MutationObserver(()=>{
      params.colorA = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      params.colorB = getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim();
    });
    observer.observe(document.documentElement, {attributes:true, attributeFilter:['class','style']});
  
  })();
  