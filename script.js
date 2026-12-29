(function(){
  var d = document.documentElement, intro = document.getElementById('intro');
  if (!intro || !d.classList.contains('intro-on')) return;
  var left = false;
  function leave(){
    if (left) return; left = true;
    d.classList.add('intro-leave');
    setTimeout(function(){ d.classList.add('intro-done'); }, 300);
    setTimeout(function(){
      d.classList.remove('intro-on', 'intro-lock', 'intro-leave');
      if (intro.parentNode) intro.parentNode.removeChild(intro);
    }, 1400);
  }
  function play(){ d.classList.add('intro-play'); setTimeout(leave, 2700); }
  var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function(r){ setTimeout(r, 1200); })]).then(play);
  intro.addEventListener('click', leave);
  window.addEventListener('keydown', function(e){ if (e.key === 'Escape') leave(); });
  setTimeout(leave, 7000); // safety net
})();

var hdr = document.getElementById('hdr');
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');

  function onScroll(){ hdr.classList.toggle('scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  burger.addEventListener('click', function(){
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    if (open) hdr.classList.add('scrolled'); else onScroll();
  });
  menu.addEventListener('click', function(e){
    if (e.target.tagName === 'A') { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); onScroll(); }
  });

  // Booking form opens WhatsApp. Replace the number (country code first, no + or spaces).
  var WHATSAPP_NUMBER = '2347079165072';
  document.getElementById('bookForm').addEventListener('submit', function(e){
    e.preventDefault();
    var v = function(id){ return document.getElementById(id).value.trim(); };
    var msg = 'Hello DaStudio, I would like to book a shoot.\n' +
      'Name: ' + v('name') + '\n' +
      'Contact: ' + v('contact') + '\n' +
      'Service: ' + v('service') + '\n' +
      'Date: ' + (v('date') || 'Not decided') + '\n' +
      (document.getElementById('placeWrap').hidden ? '' : 'Location: ' + (v('place') || 'Not decided') + '\n') +
      'Details: ' + (v('details') || 'None');
    window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg), '_blank');
  });

  // Galleries: card photos reuse the gallery images, and clicking a card opens its full gallery.
  document.querySelectorAll('.card img[data-key]').forEach(function(img){
    var src = document.querySelector('.g-grid img[data-key="' + img.dataset.key + '"]');
    if (src) img.src = src.src;
  });
  [['openGallery','gallery'], ['openConcerts','galleryConcerts']].forEach(function(pair){
    var btn = document.getElementById(pair[0]), dlg = document.getElementById(pair[1]);
    btn.addEventListener('click', function(){ dlg.showModal(); document.body.style.overflow = 'hidden'; });
    dlg.querySelector('.g-close').addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function(){ document.body.style.overflow = ''; });
  });

  // Location is only asked for Event photography and Videography.
  function updateLocation(){
    var v = document.getElementById('service').value;
    var show = (v === 'Event photography' || v === 'Videography');
    document.getElementById('placeWrap').hidden = !show;
    document.getElementById('dateRow').classList.toggle('single', !show);
    if (!show) document.getElementById('place').value = '';
  }
  document.getElementById('service').addEventListener('change', updateLocation);
  updateLocation();

  // Service click: show only the logo animation while it "loads", then open the details panel.
  var loader = document.getElementById('loader'), sd = document.getElementById('serviceDialog'), busy = false;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function openService(row){
    if (busy) return; busy = true;
    document.getElementById('sdTitle').textContent = row.querySelector('h3').textContent;
    document.getElementById('sdText').textContent = row.querySelector('p').textContent;
    var note = row.querySelector('small');
    document.getElementById('sdNote').textContent = note ? note.textContent : '';
    function reveal(){ sd.showModal(); document.body.style.overflow = 'hidden'; busy = false; }
    if (reduceMotion) { reveal(); return; }
    loader.classList.remove('run', 'show'); void loader.offsetWidth;
    loader.classList.add('run', 'show');
    setTimeout(function(){
      loader.classList.remove('show');
      setTimeout(function(){ loader.classList.remove('run'); }, 350);
      reveal();
    }, 1400);
  }
  document.querySelectorAll('.row[role="button"]').forEach(function(row){
    row.addEventListener('click', function(){ openService(row); });
    row.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openService(row); }
    });
  });
  sd.querySelector('.g-close').addEventListener('click', function(){ sd.close(); });
  sd.addEventListener('click', function(e){ if (e.target === sd) sd.close(); });
  sd.addEventListener('close', function(){ document.body.style.overflow = ''; });
  document.getElementById('sdBook').addEventListener('click', function(){
    document.getElementById('service').value = document.getElementById('sdTitle').textContent;
    updateLocation();
    sd.close();
    document.getElementById('book').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  document.getElementById('yr').textContent = new Date().getFullYear();

// Hero gallery: a curved strip of your photos that glides left to right. Drag to explore.
(function(){
  var hero = document.querySelector('.hero'), box = hero && hero.querySelector('.corridor');
  if (!box) return;
  var a = document.querySelectorAll('#galleryConcerts .g-grid img'),
      b = document.querySelectorAll('#gallery .g-grid img'), pics = [];
  for (var i = 0; i < Math.max(a.length, b.length); i++) {
    [a[i], b[i]].forEach(function(src){
      if (!src) return;
      var img = new Image(); img.onload = draw; img.src = src.src; pics.push(img);
    });
  }
  if (!pics.length) return;
  var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  box.appendChild(canvas);
  var W = 0, H = 0, T = 6, K = 0.3, pos = 0, last = 0, visible = true, dragX = null, boost = 0, lastY = window.scrollY;
  window.addEventListener('scroll', function(){ boost = Math.min(0.006, boost + Math.abs(window.scrollY - lastY) * 0.00003); lastY = window.scrollY; }, {passive:true});
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function size(){
    var r = Math.min(window.devicePixelRatio || 1, 1.5);
    W = box.clientWidth; H = box.clientHeight;
    canvas.width = W * r; canvas.height = H * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    T = W < 820 ? 4 : 6; K = W < 820 ? 0.36 : 0.3;
    draw();
  }
  // Track position to screen: panels are narrow in the middle, wide at the edges.
  function screenX(t){ return W / 2 * (1 + Math.sinh(K * t) / Math.sinh(K * T)); }
  function height(x){ var u = x / W * 2 - 1; return H * (0.44 + 0.54 * u * u); }

  function draw(){
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var base = Math.floor(pos), frac = pos - base, n = pics.length;
    for (var j = -T - 2; j <= T + 1; j++) {
      var img = pics[(((j - base) % n) + n) % n];
      if (!img.complete || !img.naturalWidth) continue;
      var x0 = screenX(j + frac + 0.04), x1 = screenX(j + frac + 0.96);
      if (x1 < 0 || x0 > W) continue;
      var iw = img.naturalWidth, ih = img.naturalHeight,
          sw = Math.min(iw, ih * 0.8), sh = sw / 0.8, sx = (iw - sw) / 2, sy = (ih - sh) / 2;
      for (var x = Math.max(x0, 0); x < Math.min(x1, W); x += 2) {
        var p = (x - x0) / (x1 - x0), w = Math.min(2, x1 - x), h = height(x + w / 2);
        ctx.drawImage(img, sx + p * sw, sy, Math.max(1, sw * w / (x1 - x0)), sh, x, (H - h) / 2, w + 0.4, h);
      }
    }
  }
  function tick(now){
    var dt = Math.min(now - last, 50); last = now;
    if (visible && dragX === null) { pos += dt * (0.0008 + boost); boost *= 0.94; draw(); }
    requestAnimationFrame(tick);
  }
  box.addEventListener('pointerdown', function(e){ dragX = e.clientX; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', function(e){
    if (dragX === null) return;
    pos += (e.clientX - dragX) / (W / 10); dragX = e.clientX; draw();
  });
  ['pointerup','pointercancel'].forEach(function(n){ box.addEventListener(n, function(){ dragX = null; }); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function(e){ visible = e[0].isIntersecting; }).observe(hero);
  }
  window.addEventListener('resize', size);
  size();
  if (!still) requestAnimationFrame(tick);
})();


// Site-wide motion. Skipped for visitors who ask for reduced motion.
(function(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var all = function(q){ return Array.prototype.slice.call(document.querySelectorAll(q)); };

  // Scroll progress line.
  var bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  function progress(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
  }
  window.addEventListener('scroll', progress, {passive:true}); progress();

  // Entrances as sections scroll into view.
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  var waiting = new Map();
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      waiting.get(e.target).play(); io.unobserve(e.target);
    });
  }, {threshold:0.12});
  function reveal(q, from, step){
    all(q).forEach(function(el, i){
      var anim = el.animate([Object.assign({opacity:0}, from), {opacity:1, translate:'0 0', scale:'1'}],
        {duration:900, delay:(i % 5) * step, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'});
      anim.pause(); waiting.set(el, anim); io.observe(el);
    });
  }
  reveal('#services h2, #about h2, #book h2, .cta h2', {translate:'0 60px'}, 0);
  reveal('#services .lead, #book .lead, #about p, .contact li', {translate:'0 30px'}, 90);
  reveal('.row', {translate:'-70px 0'}, 120);
  reveal('.portrait', {scale:'.85'}, 0);
  reveal('#bookForm > *', {translate:'70px 0'}, 80);
  reveal('.cta .btn, footer .foot > *', {translate:'0 30px'}, 100);
})();
