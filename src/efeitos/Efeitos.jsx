// Modernização M3: preferências visuais do visitante — cursor da marca e animações gerais.
//  - Cursor da marca: só com mouse; o cursor do sistema nunca é escondido; campos de texto não mudam.
//  - O visitante pode desligar animações e o cursor no rodapé (fica guardado neste navegador).
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

const CHAVE_PREF = 'ast:efeitos';
const Contexto = createContext({ animacoes: true, cursor: true, definir: () => {} });
export const useEfeitos = () => useContext(Contexto);

function lerPreferencias() {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE_PREF) || '{}');
    return { animacoes: p.animacoes !== false, cursor: p.cursor !== false };
  } catch {
    return { animacoes: true, cursor: true };
  }
}

export function EfeitosProvider({ children }) {
  // Valores iguais aos da pré-renderização no primeiro render (evita diferença na hidratação).
  const [pref, setPref] = useState({ animacoes: true, cursor: true });
  // O index.html já aplicou a última escolha antes da pintura: só mexemos no <html> depois de ler tudo.
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    setPref(lerPreferencias());
    setPronto(true);
    // Limpeza: remove a chave antiga 'ast:natal', que não é mais usada.
    try {
      localStorage.removeItem('ast:natal');
    } catch {
      /* sem armazenamento */
    }
  }, []);

  useEffect(() => {
    if (!pronto) return;
    const raiz = document.documentElement;
    raiz.dataset.animacoes = pref.animacoes ? 'on' : 'off';
    raiz.dataset.cursor = pref.cursor ? 'ast' : 'sistema';
  }, [pref, pronto]);

  const valor = useMemo(
    () => ({
      animacoes: pref.animacoes,
      cursor: pref.cursor,
      definir(chave, v) {
        setPref((atual) => {
          const novo = { ...atual, [chave]: v };
          try {
            localStorage.setItem(CHAVE_PREF, JSON.stringify(novo));
          } catch {
            /* sem armazenamento */
          }
          return novo;
        });
      },
    }),
    [pref],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// --------------------------------------------------------------------------- Halo do cursor
const INTERATIVO = 'a, button, [role="button"], [role="tab"], summary, label[for], select, input[type="checkbox"], input[type="radio"]';
const TEXTO = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';

export function CursorHalo() {
  const { cursor, animacoes } = useEfeitos();
  const ref = useRef(null);
  // Só existe com mouse/touchpad: em telas de toque o halo nem é criado.
  const [mouse, setMouse] = useState(false);
  useEffect(() => setMouse(window.matchMedia('(pointer: fine)').matches), []);
  const ligado = cursor && animacoes && mouse;

  useEffect(() => {
    const el = ref.current;
    if (!ligado || !el) return undefined;
    let x = -100;
    let y = -100;
    let quadro = 0;
    const pintar = () => {
      quadro = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const mover = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return el.classList.remove('visivel');
      x = e.clientX;
      y = e.clientY;
      const alvo = e.target instanceof Element ? e.target : null;
      el.classList.add('visivel');
      el.classList.toggle('texto', Boolean(alvo?.closest(TEXTO)));
      el.classList.toggle('interativo', Boolean(alvo?.closest(INTERATIVO)) && !alvo?.closest(':disabled, [aria-disabled="true"]'));
      if (!quadro) quadro = requestAnimationFrame(pintar);
      return undefined;
    };
    const apertar = () => el.classList.add('apertado');
    const soltar = () => el.classList.remove('apertado');
    const sair = () => el.classList.remove('visivel');
    window.addEventListener('pointermove', mover, { passive: true });
    window.addEventListener('pointerdown', apertar, { passive: true });
    window.addEventListener('pointerup', soltar, { passive: true });
    document.documentElement.addEventListener('mouseleave', sair);
    window.addEventListener('blur', sair);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerdown', apertar);
      window.removeEventListener('pointerup', soltar);
      document.documentElement.removeEventListener('mouseleave', sair);
      window.removeEventListener('blur', sair);
    };
  }, [ligado]);

  if (!ligado) return null;
  return <div ref={ref} className="cursor-halo" aria-hidden="true" />;
}

// --------------------------------------------------------------------------- Preferências do visitante
export function PreferenciasVisuais() {
  const { animacoes, cursor, definir } = useEfeitos();
  return (
    <div className="pref-visuais" role="group" aria-label="Preferências visuais deste navegador">
      <label className="pref-visuais__item">
        <input type="checkbox" checked={animacoes} onChange={(e) => definir('animacoes', e.target.checked)} />
        <span>Animações</span>
      </label>
      <label className="pref-visuais__item pref-visuais__item--cursor">
        <input type="checkbox" checked={cursor} onChange={(e) => definir('cursor', e.target.checked)} />
        <span>Cursor da marca</span>
      </label>
    </div>
  );
}
