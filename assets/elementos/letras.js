/* Efeito nas letras dos títulos.
   - rolagem: as letras acendem uma a uma conforme o título sobe na tela
   - mouse passando: as letras perto do cursor sobem e ganham o tom vinho (onda)
   - títulos da seção de vídeos (.ap__leg h3) acendem em cascata quando o item entra */
(function () {
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var comMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var alvos = [].slice.call(document.querySelectorAll('main h2, .ap__leg h3')).filter(function (el) {
    return !el.closest('.h3d, .slide, .banner');
  });
  if (!alvos.length) return;

  /* quebra o texto em palavras (não partem no meio) e letras, preservando <em> etc. */
  function quebrar(el) {
    var letras = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function andar(no) {
      [].slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 1) { f.setAttribute('aria-hidden', 'true'); andar(f); return; }
        if (f.nodeType !== 3 || !f.nodeValue.trim()) return;
        var frag = document.createDocumentFragment();
        f.nodeValue.split(/(\s+)/).forEach(function (parte) {
          if (!parte) return;
          if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
          var p = document.createElement('span');
          p.className = 'lt-p';
          p.setAttribute('aria-hidden', 'true');
          Array.from(parte).forEach(function (c) {
            var a = document.createElement('span'), b = document.createElement('span');
            a.className = 'lt'; b.className = 'lh'; b.textContent = c;
            a.style.setProperty('--i', letras.length);
            a.appendChild(b); p.appendChild(a); letras.push(a);
          });
          frag.appendChild(p);
        });
        no.replaceChild(frag, f);
      });
    })(el);
    el.classList.add('lt-ok');
    return letras;
  }

  var itens = alvos.map(function (el) {
    return { el: el, letras: quebrar(el), rolagem: !el.closest('.ap__leg'), caixas: null };
  });

  /* ---- rolagem: acende letra a letra ---- */
  var visiveis = new Set(), pedido = 0;
  function rolar() {
    pedido = 0;
    var H = innerHeight;
    visiveis.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      /* começa quando o topo entra a 92% da tela, completa ao chegar a 45% */
      var p = Math.max(0, Math.min(1, (H * 0.92 - r.top) / (H * 0.47)));
      var n = it.letras.length, x = p * (n + 6);
      it.letras.forEach(function (l, i) {
        var a = Math.max(0, Math.min(1, (x - i) / 6));
        if (l._a !== a) { l._a = a; l.style.setProperty('--a', a.toFixed(3)); }
      });
    });
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(rolar); }
  var deRolagem = itens.filter(function (it) { return it.rolagem; });
  if (reduz) {
    deRolagem.forEach(function (it) { it.letras.forEach(function (l) { l.style.setProperty('--a', 1); }); });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var it = deRolagem.find(function (x) { return x.el === e.target; });
        if (e.isIntersecting) visiveis.add(it); else visiveis.delete(it);
      });
      agendar();
    }, { rootMargin: '10% 0px 10% 0px' });
    deRolagem.forEach(function (it) { it.el.classList.add('lt-rola'); io.observe(it.el); });
    addEventListener('scroll', agendar, { passive: true });
    addEventListener('resize', agendar);
  }

  /* ---- mouse passando: onda nas letras perto do cursor ---- */
  if (!comMouse) return;
  itens.forEach(function (it) {
    var mx = 0, my = 0, quadro = 0;
    function medir() {
      it.caixas = it.letras.map(function (l) {
        var r = l.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      it.raio = parseFloat(getComputedStyle(it.el).fontSize) * 1.5;
    }
    function aplicar() {
      quadro = 0;
      var R = it.raio;
      it.letras.forEach(function (l, i) {
        var c = it.caixas[i], dx = c.x - mx, dy = (c.y - my) * 1.6;
        var h = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / R);
        h = h * h * (3 - 2 * h);
        l.firstChild.style.setProperty('--h', h.toFixed(3));
      });
    }
    it.el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') medir(); });
    it.el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!it.caixas) medir();
      mx = e.clientX; my = e.clientY;
      if (!quadro) quadro = requestAnimationFrame(aplicar);
    });
    it.el.addEventListener('pointerleave', function () {
      it.caixas = null;
      it.letras.forEach(function (l) { l.firstChild.style.setProperty('--h', 0); });
    });
  });
  addEventListener('scroll', function () { itens.forEach(function (it) { it.caixas = null; }); }, { passive: true });
})();
