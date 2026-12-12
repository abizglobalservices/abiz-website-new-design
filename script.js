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

  // arrow band content
  const band = document.getElementById('bandTrack');
  if(band){
    const seq = '<span>START YOUR PROJECT</span><span class="bigarr">→</span><span>FREE QUOTATION</span><span class="bigarr">→</span><span>FIXED PRICE</span><span class="bigarr">→</span><span>LAUNCH IN 7 TO 14 DAYS</span><span class="bigarr">→</span>';
    band.innerHTML = seq + seq;
  }

  // compass ticks
  const ticks = document.getElementById('ticks');
  if(ticks){
    let h = '';
    for(let deg=0; deg<=180; deg+=5){
      const a = deg*Math.PI/180, big = deg%30===0, r1 = big?124:136, r2 = 148;
      h += '<line data-a="'+deg+'" x1="'+(160+r1*Math.sin(a))+'" y1="'+(160-r1*Math.cos(a))+'" x2="'+(160+r2*Math.sin(a))+'" y2="'+(160-r2*Math.cos(a))+'" stroke="'+(big?'#087bd0':'rgba(16,20,24,.3)')+'" stroke-width="'+(big?2.6:1)+'"/>';
    }
    ticks.innerHTML = h;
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

  // services compass: smooth scroll-scrubbed needle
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
      targetRot = 12 + p * 156;
      const idx = Math.min(rows.length - 1, Math.floor(p * rows.length));
      setActive(idx);
    }
    const tickEls = ticks ? [...ticks.querySelectorAll('line')] : [];
    (function loop(){
      curRot += (targetRot - curRot) * 0.08;
      needle.style.transform = 'rotate(' + curRot.toFixed(2) + 'deg)';
      let bestT = null, bestD = 1e9;
      tickEls.forEach(t=>{ const dd = Math.abs(+t.dataset.a - curRot); if(dd < bestD){ bestD = dd; bestT = t; } });
      tickEls.forEach(t=>{
        if(t === bestT){ t.setAttribute('stroke', '#46ecff'); t.setAttribute('stroke-width', '4'); }
        else { const big = +t.dataset.a % 30 === 0; t.setAttribute('stroke', big ? '#087bd0' : 'rgba(16,20,24,.3)'); t.setAttribute('stroke-width', big ? '2.6' : '1'); }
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
      const cx = br.left + br.width/2, cy = br.top + br.height/2;
      offsets = workCards.map(c=>{
        const r = c.getBoundingClientRect();
        return { dx: (cx - (r.left + r.width/2)) * 0.62, dy: (cy - (r.top + r.height/2)) * 0.62 };
      });
    }
    function spread(){
      const br = worksBox.getBoundingClientRect();
      const vh = innerHeight;
      let p = (vh * 0.95 - br.top) / (vh * 0.75);
      p = Math.max(0, Math.min(1, p));
      workCards.forEach((c,i)=>{
        if(c.dataset.tilting) return;
        const o = offsets[i] || {dx:0, dy:0};
        const rot = parseFloat(c.dataset.rot || 0);
        c.style.transform = 'translate(' + ((1-p)*o.dx).toFixed(1) + 'px,' + ((1-p)*o.dy).toFixed(1) + 'px) rotate(' + (rot + (1-p)*rot*2.2).toFixed(2) + 'deg)';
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
