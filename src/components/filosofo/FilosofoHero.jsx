import { useEffect, useRef, useState } from 'react';
import { useMovimento } from '../../hooks/useMovimento.js';
import CodigoHolografico from './CodigoHolografico.jsx';

// V4.1 Fase 7 — cena filosófica do topo do site: a mesma identidade do login do Gestão.
// Filósofo tecnológico digitando no notebook, painel holográfico de código, linhas de circuito,
// quadrados geométricos em camadas e luz azul/verde. Profundidade: cada camada se desloca um pouco
// com o mouse (só em computador, com animações ligadas).
//
// Leveza:
//   - só transform/opacity nas animações; nenhuma biblioteca; imagens WebP de 15–33 KB;
//   - o ponteiro é lido no máximo 1 vez por quadro (requestAnimationFrame) e só com a cena à vista;
//   - fora da tela, tudo pausa (animações CSS e a digitação);
//   - animações desligadas ou "reduzir movimento": cena parada, código inteiro, sem seguir o mouse.
// Decorativa: um texto alternativo descreve a cena; nada nela é clicável.

// Posições em % da imagem quadrada (as mesmas medidas do Gestão, sobre o arquivo de 1024 px).
const MAOS = [44.141, 71.289, 65.625, 83.789];
const OCULOS = [46.5, 18.4, 63, 24.2];
const LOGO_NOTEBOOK = [21, 64.5, 34, 73.5];
const FEIXE = [25, 57];
const caixa = ([l, t, r, b]) => ({ left: `${l}%`, top: `${t}%`, width: `${r - l}%`, height: `${b - t}%` });

// Quadrados: posição (%), tamanho (% da cena), profundidade (quanto segue o mouse), giro e estilo.
const QUADRADOS = [
  { x: 6, y: 62, t: 9, d: 0.35, r: 12, tipo: 'linha', atraso: 0 },
  { x: 84, y: 14, t: 7, d: 0.45, r: -8, tipo: 'verde', atraso: -2 },
  { x: 90, y: 58, t: 11, d: 0.3, r: 20, tipo: 'vidro', atraso: -4 },
  { x: 58, y: 3, t: 5, d: 0.55, r: 30, tipo: 'linha', atraso: -1, miudo: true },
  { x: 2, y: 30, t: 5, d: 0.5, r: -18, tipo: 'verde', atraso: -3, miudo: true },
  // frente: mais perto, seguem mais o mouse
  { x: 74, y: 80, t: 8, d: 1, r: 8, tipo: 'vidro', atraso: -5, frente: true },
  { x: 16, y: 88, t: 4.5, d: 0.9, r: -24, tipo: 'linha', atraso: -2.5, frente: true, miudo: true },
];

function Quadrado({ q }) {
  return (
    <span
      className={`fh__quadrado fh__quadrado--${q.tipo}${q.miudo ? ' fh__quadrado--miudo' : ''}`}
      style={{ left: `${q.x}%`, top: `${q.y}%`, width: `${q.t}%`, '--d': q.d, '--r': `${q.r}deg`, '--atraso': `${q.atraso}s` }}
    >
      <i />
    </span>
  );
}

// Aparelho modesto (economia de dados, poucos núcleos, pouca memória ou tela pequena): mesma cena,
// com menos coisas se mexendo ao mesmo tempo (fica a digitação, a luz e o painel flutuando).
function aparelhoModesto() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  return nav.connection?.saveData === true || (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4 || window.innerWidth < 760;
}

export default function FilosofoHero() {
  const ref = useRef(null);
  const { parado } = useMovimento();
  const [visivel, setVisivel] = useState(true);
  const [leve, setLeve] = useState(false);
  useEffect(() => setLeve(aparelhoModesto()), []);

  // Pausa tudo quando o topo sai da tela.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Profundidade com o mouse: só ponteiro fino (mouse/caneta), com animações ligadas e a cena à vista.
  useEffect(() => {
    const el = ref.current;
    if (!el || parado || !visivel) return undefined;
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;
    let quadro = 0;
    let alvo = null;
    const aplicar = () => {
      quadro = 0;
      if (!alvo) return;
      el.style.setProperty('--px', alvo.x.toFixed(3));
      el.style.setProperty('--py', alvo.y.toFixed(3));
    };
    const mover = (e) => {
      const r = el.getBoundingClientRect();
      // -1 … 1 a partir do centro da cena, limitado (o mouse longe não exagera o efeito).
      const lim = (v) => Math.max(-1, Math.min(1, v));
      alvo = { x: lim((e.clientX - (r.left + r.width / 2)) / (r.width * 0.9)), y: lim((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9)) };
      if (!quadro) quadro = requestAnimationFrame(aplicar);
    };
    const sair = () => {
      alvo = { x: 0, y: 0 };
      if (!quadro) quadro = requestAnimationFrame(aplicar);
    };
    window.addEventListener('pointermove', mover, { passive: true });
    document.documentElement.addEventListener('pointerleave', sair);
    return () => {
      window.removeEventListener('pointermove', mover);
      document.documentElement.removeEventListener('pointerleave', sair);
      cancelAnimationFrame(quadro);
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
    };
  }, [parado, visivel]);

  return (
    <figure
      ref={ref}
      className={`fh${parado ? ' fh--parado' : ''}${leve ? ' fh--leve' : ''}${visivel ? '' : ' fh--pausado'}`}
      role="img"
      aria-label="Filósofo tecnológico da Alex Sousa Tech, estátua grega de óculos escuros, sentado digitando código no notebook, com um painel holográfico de código ao lado"
    >
      <div className="fh__palco">
        <span className="fh__aura" aria-hidden="true" />

        {/* Fundo: grade e linhas de circuito com pulsos de luz */}
        <span className="fh__camada fh__camada--fundo" style={{ '--d': 0.15 }} aria-hidden="true">
          <span className="fh__grade" />
          <svg className="fh__circuito" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path className="fh__trilha" d="M0 78 H18 L26 70 H40" />
            <path className="fh__trilha fh__trilha--verde" d="M100 30 H86 L78 38 V52 H70" />
            <path className="fh__trilha" d="M62 0 V10 L70 18 H100" />
            <path className="fh__pulso" d="M0 78 H18 L26 70 H40" pathLength="100" />
            <path className="fh__pulso fh__pulso--verde" d="M100 30 H86 L78 38 V52 H70" pathLength="100" />
            <path className="fh__pulso fh__pulso--3" d="M62 0 V10 L70 18 H100" pathLength="100" />
            <circle className="fh__no" cx="40" cy="70" r="0.9" />
            <circle className="fh__no fh__no--verde" cx="70" cy="52" r="0.9" />
            <circle className="fh__no" cx="70" cy="18" r="0.9" />
          </svg>
        </span>

        <span className="fh__camada" style={{ '--d': 0.35 }} aria-hidden="true">
          {QUADRADOS.filter((q) => !q.frente).map((q) => (
            <Quadrado key={`${q.x}-${q.y}`} q={q} />
          ))}
        </span>

        {/* O personagem */}
        <span className="fh__camada fh__camada--filosofo" style={{ '--d': 0.2 }} aria-hidden="true">
          <span className="fh__corpo">
            <img
              className="fh__base"
              src="/img/filosofo/sentado-900.webp"
              srcSet="/img/filosofo/sentado-560.webp 560w, /img/filosofo/sentado-900.webp 900w"
              sizes="(max-width: 959px) 88vw, 46vw"
              width="900"
              height="900"
              alt=""
              decoding="async"
              draggable="false"
            />
            <img className="fh__maos" src="/img/filosofo/sentado-maos.webp" alt="" style={caixa(MAOS)} decoding="async" draggable="false" />
            <span className="fh__reflexo" style={caixa(OCULOS)} />
            <span className="fh__logo-brilho" style={caixa(LOGO_NOTEBOOK)} />
          </span>
          <span className="fh__contorno" />
          <span className="fh__feixe" style={{ left: `${FEIXE[0]}%`, top: `${FEIXE[1]}%` }} />
        </span>

        {/* Painel holográfico: mais perto do visitante */}
        <span className="fh__camada fh__camada--codigo" style={{ '--d': 0.6 }} aria-hidden="true">
          <CodigoHolografico className="fh__codigo" parado={parado} ativo={visivel} />
        </span>

        <span className="fh__camada" style={{ '--d': 1 }} aria-hidden="true">
          {QUADRADOS.filter((q) => q.frente).map((q) => (
            <Quadrado key={`${q.x}-${q.y}`} q={q} />
          ))}
          <span className="fh__particulas">
            {Array.from({ length: 10 }, (_, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <i key={i} style={{ '--i': i }} />
            ))}
          </span>
        </span>
      </div>
    </figure>
  );
}
