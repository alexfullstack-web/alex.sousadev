import { useEffect, useState } from 'react';
import { useEfeitos } from '../efeitos/Efeitos.jsx';

// V4.1 Fase 7 — "pode animar?" num lugar só.
// Parado quando: o visitante desligou as animações no rodapé OU o aparelho pede menos movimento.
// No build (pré-renderização) e no primeiro quadro do navegador devolve "parado = false", igual ao HTML
// gerado; depois confere o aparelho (sem diferença de hidratação).
export function useMovimento() {
  const { animacoes } = useEfeitos();
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const atualizar = () => setReduzido(mq.matches);
    atualizar();
    mq.addEventListener?.('change', atualizar);
    return () => mq.removeEventListener?.('change', atualizar);
  }, []);
  return { parado: !animacoes || reduzido };
}
