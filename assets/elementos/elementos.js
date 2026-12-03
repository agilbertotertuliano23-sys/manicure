/* Seção "A beleza em movimento": o palco fica preso na tela e a rolagem
   troca um vídeo por vez, com a legenda ao lado; os lados alternam e cada item
   tem a sua entrada (data-intro, no CSS). As frases da legenda
   acendem conforme o vídeo avança. Só o vídeo da vez toca. */
(function () {
  var sec = document.getElementById('elementos');
  if (!sec) return;
  var rolo = sec.querySelector('.ap__rolo');
  var itens = [].slice.call(sec.querySelectorAll('.ap__item'));
  var videos = itens.map(function (it) { return it.querySelector('video'); });
  var legs = itens.map(function (it) { return it.querySelector('.ap__leg'); });
  var ticks = [].slice.call(sec.querySelectorAll('.ap__tick'));
  var n = videos.length, ativo = -1, visivel = false;
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tocar(v) { if (v.currentSrc) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }

  /* o vídeo que o carregador preguiçoso ligar só toca se for o da vez */
  videos.forEach(function (v, i) {
    v.addEventListener('play', function () { if (i !== ativo || !visivel) v.pause(); });
  });

  function mostrar(i) {
    if (i === ativo) return;
    ativo = i;
    itens.forEach(function (it, j) {
      it.classList.toggle('on', j === i);
      it.setAttribute('aria-hidden', j === i ? 'false' : 'true');
      var v = videos[j];
      if (j === i) { if (visivel) { v.currentTime = 0; tocar(v); } } else v.pause();
    });
  }

  /* progresso da rolagem dentro do trecho preso */
  var pedido = 0;
  function atualizar() {
    pedido = 0;
    var r = rolo.getBoundingClientRect();
    var curso = r.height - innerHeight;
    var p = curso > 0 ? Math.max(0, Math.min(0.9999, -r.top / curso)) : 0;
    var i = Math.floor(p * n);
    mostrar(i);
    var dentro = p * n - i;
    ticks.forEach(function (t, j) { t.style.setProperty('--f', j < i ? 1 : j > i ? 0 : dentro.toFixed(3)); });
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(atualizar); }
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);

  /* marcadores levam ao vídeo escolhido */
  ticks.forEach(function (t, j) {
    t.addEventListener('click', function () {
      var curso = rolo.offsetHeight - innerHeight;
      var topo = rolo.getBoundingClientRect().top + scrollY;
      scrollTo({ top: topo + curso * (j + 0.15) / n, behavior: reduz ? 'auto' : 'smooth' });
    });
  });

  /* frases acendem pelo tempo do vídeo da vez */
  var laco = 0;
  function quadro() {
    laco = 0;
    if (!visivel) return;
    var v = videos[ativo], l = legs[ativo];
    if (v && l && v.duration) {
      var lis = l.querySelectorAll('.ap__frases li');
      var k = Math.min(lis.length - 1, Math.floor(v.currentTime / v.duration * lis.length));
      for (var j = 0; j < lis.length; j++) lis[j].classList.toggle('on', j <= k);
    }
    laco = requestAnimationFrame(quadro);
  }

  /* só trabalha com a seção à vista */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting;
      if (visivel) { if (videos[ativo]) tocar(videos[ativo]); if (!laco) laco = requestAnimationFrame(quadro); }
      else videos.forEach(function (v) { v.pause(); });
    }).observe(rolo);
  } else { visivel = true; laco = requestAnimationFrame(quadro); }

  atualizar();
})();
