// ABIZ Global Services shared script
(function(){
  // header hide on scroll down, show on scroll up
  const header = document.getElementById('header');
  let lastY = 0;
  addEventListener('scroll', ()=>{
    const y = scrollY;
    header.classList.toggle('scrolled', y > 30);
    if(y > 140 && y > lastY + 4) header.classList.add('hidden');
    else if(y < lastY - 4 || y <= 140) header.classList.remove('hidden');
    lastY = y;
  }, {passive:true});
  const menu = document.getElementById('menu');
  const burger = document.getElementById('burger');
  if(burger) burger.addEventListener('click', ()=> menu.classList.toggle('open'));
  if(menu) menu.querySelectorAll('a').forEach(a=> a.addEventListener('click', ()=> menu.classList.remove('open')));


  // compass ticks
  const ticks = document.getElementById('ticks');
  if(ticks){
    const bearings = [50, 68, 85, 123, 32, 142];
    let h = '';
    bearings.forEach(deg=>{
      const a = deg*Math.PI/180, r1 = 124, r2 = 148;
      h += '<line data-a="'+deg+'" x1="'+(160+r1*Math.sin(a))+'" y1="'+(160-r1*Math.cos(a))+'" x2="'+(160+r2*Math.sin(a))+'" y2="'+(160-r2*Math.cos(a))+'" stroke="#087bd0" stroke-width="2.6"/>';
    });
    ticks.innerHTML = '<line x1="14" y1="160" x2="306" y2="160" stroke="rgba(16,20,24,.25)" stroke-width="1"/>' + h;
  }

  // reveal on scroll (also triggers masked lines and from-to rows)
  const io = new IntersectionObserver(es=> es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }), {threshold:.12});
  document.querySelectorAll('.reveal,.ft,.mask-wrap').forEach(el=> io.observe(el));
  // hero masks rise on load
  requestAnimationFrame(()=> document.querySelectorAll('.hero .mask, .page-hero .mask').forEach(m=> m.classList.add('in')));

  // team line draw
  const tw = document.getElementById('teamWrap');
  if(tw){
    const tio = new IntersectionObserver(es=> es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); tio.unobserve(e.target);} }), {threshold:.25});
    tio.observe(tw);
  }

  // from-to rows: scroll-driven, row by row
  const ftRows = [...document.querySelectorAll('.ft')];
  if(ftRows.length){
    const clamp01 = v => Math.max(0, Math.min(1, v));
    function ftScrub(){
      const vh = innerHeight;
      ftRows.forEach(row=>{
        const r = row.getBoundingClientRect();
        const p = clamp01((vh * 0.82 - r.top) / (vh * 0.42));
        row.style.setProperty('--strike', clamp01(p / 0.5).toFixed(3));
        row.style.setProperty('--head', clamp01(p / 0.25).toFixed(3));
        row.style.setProperty('--shaft', clamp01((p - 0.08) / 0.5).toFixed(3));
        row.style.setProperty('--to', clamp01((p - 0.6) / 0.4).toFixed(3));
      });
    }
    addEventListener('scroll', ftScrub, {passive:true});
    addEventListener('resize', ftScrub);
    ftScrub();
  }
  // pinned stage progress helper
  function pinP(id){
    const w = document.getElementById(id);
    if(!w) return 0;
    const r = w.getBoundingClientRect();
    const total = w.offsetHeight - innerHeight;
    return total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
  }
  // service glyphs mirror compass bearings
  (function(){
    const bFromH = [40, 22, 5, -33, 58, -52];
    document.querySelectorAll('.svc .glyph').forEach((g,i)=>{
      g.style.transform = 'rotate(' + (45 - bFromH[i % bFromH.length]) + 'deg)';
    });
  })();
  // services compass: stepped bearings, eased rotation
  const rows = [...document.querySelectorAll('.svc')];
  const needle = document.getElementById('needle');
  if(rows.length && needle){
    const cCount = document.getElementById('compassCount');
    const cName = document.getElementById('compassName');
    let activeIdx = -1, targetRot = 0, curRot = 0;
    function setActive(i){
      if(i === activeIdx) return;
      activeIdx = i;
      rows.forEach((r,j)=> r.classList.toggle('active', j===i));
      if(cCount) cCount.textContent = '0' + (i+1) + ' / 0' + rows.length;
      if(cName) cName.textContent = rows[i].dataset.name;
    }
    function onScroll(){
      const list = document.getElementById('svcList');
      const rect = list.getBoundingClientRect();
      const vh = innerHeight;
      // progress 0..1 as the list travels through the viewport centre band
      const start = vh * 0.75, end = vh * 0.25;
      const total = rect.height + (start - end);
      let p = (start - rect.top) / total;
      p = Math.max(0, Math.min(1, p));
      const bearings = [50, 68, 85, 123, 32, 142];
      let idx = 0;
      rows.forEach((row,i)=>{ if(row.getBoundingClientRect().top <= innerHeight * 0.55) idx = i; });
      targetRot = bearings[idx];
      setActive(idx);
    }
    const tickEls = ticks ? [...ticks.querySelectorAll('line[data-a]')] : [];
    (function loop(){
      curRot += (targetRot - curRot) * 0.14;
      needle.style.transform = 'rotate(' + curRot.toFixed(2) + 'deg)';
      let bestT = null, bestD = 1e9;
      tickEls.forEach(t=>{ const dd = Math.abs(+t.dataset.a - curRot); if(dd < bestD){ bestD = dd; bestT = t; } });
      tickEls.forEach(t=>{
        const a = +t.dataset.a * Math.PI/180;
        if(t === bestT){
          t.setAttribute('stroke', '#46ecff'); t.setAttribute('stroke-width', '4.5');
          t.setAttribute('x1', 160 + 110*Math.sin(a)); t.setAttribute('y1', 160 - 110*Math.cos(a));
        } else {
          t.setAttribute('stroke', '#087bd0'); t.setAttribute('stroke-width', '2.6');
          t.setAttribute('x1', 160 + 124*Math.sin(a)); t.setAttribute('y1', 160 - 124*Math.cos(a));
        }
      });
      requestAnimationFrame(loop);
    })();
    addEventListener('scroll', onScroll, {passive:true});
    addEventListener('resize', onScroll);
    onScroll();
  }

  // collage spread: cards start piled toward centre, spread to place on scroll
  const worksBox = document.querySelector('.works');
  const workCards = [...document.querySelectorAll('.work')];
  if(worksBox && workCards.length){
    let offsets = [];
    function measure(){
      const br = worksBox.getBoundingClientRect();
      const q = worksBox.querySelector('.quote-card');
      let cx = br.left + br.width/2, cy = br.top + 300;
      if(q){ const qr = q.getBoundingClientRect(); cx = qr.left + qr.width/2; cy = qr.top + qr.height/2; }
      const sc = br.width / worksBox.offsetWidth || 1;
      offsets = workCards.map(c=>{
        if(c.classList.contains('quote-card') && c.querySelector('.qtext') && c.textContent.includes('Excellent work')) return { dx: 0, dy: 0 };
        const r = c.getBoundingClientRect();
        return { dx: (cx - (r.left + r.width/2)) * 0.9 / sc, dy: (cy - (r.top + r.height/2)) * 0.9 / sc };
      });
    }
    function spread(){
      const br = worksBox.getBoundingClientRect();
      const vh = innerHeight;
      let p = pinP('collagePin');
      p = Math.max(0, Math.min(1, (p - 0.28) / 0.42));
      const e = 1 - Math.pow(1 - p, 3);
      p = e + Math.sin(p * Math.PI) * 0.04 * p;
      workCards.forEach((c,i)=>{
        if(c.dataset.tilting) return;
        const o = offsets[i] || {dx:0, dy:0};
        const rot = parseFloat(c.dataset.rot || 0);
        c.style.transform = 'translate(' + ((1-p)*o.dx).toFixed(1) + 'px,' + ((1-p)*o.dy).toFixed(1) + 'px) rotate(' + (rot + (1-p)*(rot*2.2 + (i-4)*3.5)).toFixed(2) + 'deg)';
      });
    }
    measure();
    addEventListener('resize', ()=>{ measure(); spread(); });
    addEventListener('scroll', spread, {passive:true});
    spread();
  }
  // 3D tilt on portfolio cards + hero arrow parallax
  document.querySelectorAll('.work').forEach(card=>{
    card.addEventListener('mousemove', e=>{
      card.dataset.tilting = '1';
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = 'rotate(var(--rot,0deg)) rotateY(' + (x*10).toFixed(2) + 'deg) rotateX(' + (-y*10).toFixed(2) + 'deg) translateY(-6px)';
    });
    card.addEventListener('mouseleave', ()=>{ delete card.dataset.tilting; });
  });
  const heroArr = document.querySelector('.hero-arrow .arr-wrap');
  if(heroArr){
    addEventListener('scroll', ()=>{
      const y = Math.min(scrollY, 700);
      heroArr.style.translate = '0 ' + (y * 0.12) + 'px';
    }, {passive:true});
  }

  // pricing strips: gentle entrance settle into static reference pose
  const planEls = [...document.querySelectorAll('.plan')];
  if(planEls.length){
    const finals = [{x:0,r:.4},{x:0,r:.8},{x:0,r:-.9}];
    function planScrub(){
      const vh = innerHeight;
      const mobile = innerWidth <= 1000;
      planEls.forEach((pl,i)=>{
        const r = pl.getBoundingClientRect();
        let p = Math.max(0, Math.min(1, (vh * 0.95 - r.top) / (vh * 0.32)));
        p = 1 - Math.pow(1 - p, 3);
        const f = finals[i % finals.length];
        const rot = mobile ? 0 : f.r + (1 - p) * 1.4;
        pl.style.transform = 'translateY(' + ((1 - p) * 26).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg)';
        pl.style.opacity = (0.75 + p * 0.25).toFixed(3);
      });
    }
    addEventListener('scroll', planScrub, {passive:true});
    addEventListener('resize', planScrub);
    planScrub();
  }
  // team: whole row translates left, scroll-scrubbed (reference behavior)
  const teamRow = document.getElementById('teamRow');
  const teamWrapEl = document.getElementById('teamWrap');
  if(teamRow && teamWrapEl){
    function teamScrub(){
      const vh = innerHeight;
      const r = teamWrapEl.getBoundingClientRect();
      const travel = Math.max(0, teamRow.scrollWidth - teamWrapEl.clientWidth);
      let p = Math.max(0, Math.min(1, (pinP('teamPin') - 0.04) / 0.9));
      p = p * p * (3 - 2 * p);
      teamRow.style.transform = 'translateX(' + (-p * travel).toFixed(1) + 'px)';
    }
    addEventListener('scroll', teamScrub, {passive:true});
    addEventListener('resize', teamScrub);
    teamScrub();
  }
  // how we work arrow: broken fragments join with scroll
  const frags = [...document.querySelectorAll('.frag')];
  if(frags.length){
    const cover = document.querySelector('.diag') || document.querySelector('.cover');
    function fragScrub(){
      const vh = innerHeight;
      const r = cover.getBoundingClientRect();
      let p = Math.max(0, Math.min(1, (pinP('processPin') - 0.12) / 0.6));
      p = 1 - Math.pow(1 - p, 3);
      frags.forEach(f=>{
        const dx = +f.dataset.dx, dy = +f.dataset.dy, rot = +f.dataset.r;
        f.setAttribute('transform', 'translate(' + (dx * (1-p)).toFixed(1) + ' ' + (dy * (1-p)).toFixed(1) + ') rotate(' + (rot * (1-p)).toFixed(2) + ' 100 100)');
      });
    }
    addEventListener('scroll', fragScrub, {passive:true});
    addEventListener('resize', fragScrub);
    fragScrub();
  }
  // contact arrow band: scroll-scrubbed draw
  const band = document.getElementById('arrowBand');
  if(band){
    const shaft = document.getElementById('bandShaft');
    const head = document.getElementById('bandHead');
    function bandScrub(){
      const vh = innerHeight;
      const r = band.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (pinP('bandPin') - 0.1) / 0.65));
      const w = band.clientWidth;
      const drawn = Math.max(46, p * (w - 14));
      shaft.style.width = drawn.toFixed(1) + 'px';
      head.style.left = (drawn - 30).toFixed(1) + 'px';
    }
    addEventListener('scroll', bandScrub, {passive:true});
    addEventListener('resize', bandScrub);
    bandScrub();
  }
  // faq accordion
  document.querySelectorAll('.faq button').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const faq = btn.parentElement, ans = faq.querySelector('.ans'), open = faq.classList.contains('open');
      if(open){ faq.classList.remove('open'); ans.style.maxHeight = '0px'; }
      else { faq.classList.add('open'); ans.style.maxHeight = ans.scrollHeight + 'px'; }
    });
  });

  // contact form to WhatsApp
  const form = document.getElementById('quoteForm');
  if(form){
    form.addEventListener('submit', e=>{
      e.preventDefault();
      const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
      const name = val('fName'), email = val('fEmail'), service = val('fService'), msg = val('fMsg') || val('fBuild');
      let text = 'Assalamualaikum bhai, mera naam ' + name + ' hai.';
      if(service) text += ' Mujhe ' + service + ' ke liye free quote chahiye.';
      else text += ' Mujhe website ke liye free quote chahiye.';
      if(email) text += '\nEmail: ' + email;
      if(msg) text += '\n\nProject details: ' + msg;
      window.open('https://wa.me/923185802098?text=' + encodeURIComponent(text), '_blank');
    });
  }
  // process lead form to WhatsApp
  const lead = document.getElementById('leadForm');
  if(lead){
    lead.addEventListener('submit', e=>{
      e.preventDefault();
      const email = document.getElementById('leadEmail').value.trim();
      const need = document.getElementById('leadNeed').value;
      const text = 'Assalamualaikum bhai, mujhe ' + need + ' ke liye free quote chahiye.\nMera email: ' + email;
      window.open('https://wa.me/923185802098?text=' + encodeURIComponent(text), '_blank');
    });
  }
})();
