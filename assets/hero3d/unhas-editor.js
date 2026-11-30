/* Editor de arte por unha (etapa 2 da hero).
   A arte chega pronta de fora (Biblioteca de modelos, Copiar de foto ou Modelo IA) por aplicarFoto;
   o cartão só escolhe a unha (Todas ou uma) e tira a decoração. Arrastar na unha escolhida move a arte.
   As 5 artes ficam lado a lado num atlas (5 × ARTE_LARG × ARTE_ALT) que vira uma única textura;
   o shader da mão lê a faixa da unha certa.
   criarEditor(cartao, { aoMudar(atlas, ativos[5]), aoSelecionar(indice | -1) })
   devolve { atlas, selecionar(i), aplicarFoto(canvas, i), posicionar(dx, dy), sel, resumo(), temArte(i) } */
import { ARTE_LARG, ARTE_ALT, montarArte } from './arte-unha.js';
import { UNHAS } from './unhas.js';

const ROTULOS = ['Polegar', 'Indicador', 'Médio', 'Anelar', 'Mínimo'];
const novo = () => ({ acab: 'cor', fonte: null, tamanho: 1, dx: 0, dy: 0, rot: 0, semFundo: false });

export function criarEditor(cartao, { aoMudar, aoSelecionar }) {
  const $ = (s) => cartao.querySelector(s);
  const atlas = document.createElement('canvas');
  atlas.width = ARTE_LARG * UNHAS.length;
  atlas.height = ARTE_ALT;
  const ga = atlas.getContext('2d');
  const slots = UNHAS.map(() => {
    const c = document.createElement('canvas');
    c.width = ARTE_LARG; c.height = ARTE_ALT;
    return c;
  });

  const estados = UNHAS.map(novo);
  let sel = -1; // -1 = todas as unhas

  const listaUnhas = $('[data-unhas]');
  const alvoEl = $('[data-alvo]');
  const btnLimpar = $('[data-limpar]');

  const botoesUnha = [-1, ...UNHAS.map((_, i) => i)].map((i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.textContent = i < 0 ? 'Todas' : ROTULOS[i];
    b.dataset.i = i;
    b.addEventListener('click', () => selecionar(i));
    listaUnhas.appendChild(b);
    return b;
  });

  const alvos = () => (sel < 0 ? estados.map((_, i) => i) : [sel]);
  const temArte = (i) => estados[i].acab !== 'cor' && !!estados[i].fonte;

  /* ---------- desenho ---------- */
  function desenhar(i) {
    const e = estados[i];
    const arte = temArte(i);
    montarArte(slots[i], arte ? e.fonte : null, {
      modo: e.acab, tamanho: e.tamanho, semFundo: e.semFundo, dx: e.dx, dy: e.dy, rot: e.rot
    });
    ga.clearRect(i * ARTE_LARG, 0, ARTE_LARG, ARTE_ALT);
    if (arte) ga.drawImage(slots[i], i * ARTE_LARG, 0);
  }

  let pendente = new Set(), agendado = 0;
  function redesenhar(quais) {
    quais.forEach((i) => pendente.add(i));
    if (agendado) return;
    agendado = requestAnimationFrame(() => {
      agendado = 0;
      pendente.forEach(desenhar);
      pendente = new Set();
      /* 0 = sem arte, 1 = arte desenhada/modelo, 2 = arte vinda de foto (foto-unha.js marca o canvas com data-foto) */
      aoMudar(atlas, estados.map((e, i) => (temArte(i) ? (e.fonte.dataset && e.fonte.dataset.foto ? 2 : 1) : 0)));
      mostrar();
    });
  }

  function mostrar() {
    botoesUnha.forEach((b) => {
      const i = +b.dataset.i;
      b.setAttribute('aria-checked', String(i === sel));
      b.classList.toggle('tem-arte', i >= 0 && temArte(i));
    });
    alvoEl.textContent = sel < 0 ? '· todas as unhas' : '· ' + ROTULOS[sel].toLowerCase();
    btnLimpar.hidden = !alvos().some(temArte);
  }

  btnLimpar.addEventListener('click', () => {
    alvos().forEach((i) => Object.assign(estados[i], novo()));
    redesenhar(alvos());
  });

  /* arte pronta (biblioteca, foto ou IA): textura que cobre a unha inteira.
     indice -1 = todas as unhas; 0..4 = só aquela unha */
  function aplicarFoto(canvas, indice) {
    if (!Number.isInteger(indice) || indice < -1 || indice >= estados.length) return;
    const campos = { acab: 'desenho', fonte: canvas, tamanho: 1, semFundo: false, dx: 0, dy: 0, rot: 0 };
    const quais = indice < 0 ? estados.map((_, i) => i) : [indice];
    quais.forEach((i) => Object.assign(estados[i], campos));
    redesenhar(quais);
  }

  function selecionar(i) {
    if (!Number.isInteger(i) || i < -1 || i >= estados.length) return;
    sel = i;
    mostrar();
    aoSelecionar(i);
  }

  /* arrastar na unha (vem da cena): dx/dy em fração do canvas */
  function posicionar(dx, dy) {
    if (sel < 0) return;
    const lim = (v) => Math.max(-0.7, Math.min(0.7, v));
    Object.assign(estados[sel], { dx: lim(dx), dy: lim(dy) });
    redesenhar([sel]);
  }

  mostrar();
  return {
    atlas,
    selecionar,
    aplicarFoto,
    posicionar,
    get sel() { return sel; },
    /* o que cada unha tem, para a mensagem do agendamento */
    resumo() {
      return estados.map((e, i) => ({
        unha: ROTULOS[i],
        acab: e.acab,
        arte: temArte(i)
          ? ((e.fonte.dataset && e.fonte.dataset.nome) || (e.fonte.dataset && e.fonte.dataset.foto ? 'copiada de foto' : 'imagem enviada'))
          : ''
      }));
    },
    temArte
  };
}
