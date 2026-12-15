import { useEffect, useId, useRef, useState } from 'react';
import { Monitor, Moon, MousePointer2, Palette, Sparkles, Square, Sun, Waypoints } from 'lucide-react';
import { useEfeitos } from '../efeitos/Efeitos.jsx';

// V7 — Aparência do site: tema (escuro, claro ou do sistema), fundo (tecnológico ou minimalista),
// animações e cursor da marca. Muda na hora, sem recarregar, e fica salvo neste navegador.

const TEMAS = [
  { valor: 'escuro', rotulo: 'Escuro', icone: Moon },
  { valor: 'claro', rotulo: 'Claro', icone: Sun },
  { valor: 'auto', rotulo: 'Sistema', icone: Monitor },
];
const FUNDOS = [
  { valor: 'tecnologico', rotulo: 'Tecnológico', icone: Waypoints },
  { valor: 'minimalista', rotulo: 'Minimalista', icone: Square },
];

function Segmentos({ rotulo, opcoes, valor, aoEscolher }) {
  return (
    <fieldset className="aparencia__grupo">
      <legend>{rotulo}</legend>
      <div className="aparencia__segmentos">
        {opcoes.map(({ valor: v, rotulo: r, icone: Icone }) => (
          <button key={v} type="button" className={`aparencia__opcao${valor === v ? ' is-ativo' : ''}`} aria-pressed={valor === v} onClick={() => aoEscolher(v)}>
            <Icone size={16} aria-hidden="true" />
            <span>{r}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PainelAparencia({ compacto = false }) {
  const { tema, fundo, animacoes, cursor, definir } = useEfeitos();
  return (
    <div className={`aparencia${compacto ? ' aparencia--compacta' : ''}`}>
      <Segmentos rotulo="Tema" opcoes={TEMAS} valor={tema} aoEscolher={(v) => definir('tema', v)} />
      <Segmentos rotulo="Fundo" opcoes={FUNDOS} valor={fundo} aoEscolher={(v) => definir('fundo', v)} />
      <div className="aparencia__chaves">
        <label className="aparencia__chave">
          <input type="checkbox" checked={animacoes} onChange={(e) => definir('animacoes', e.target.checked)} />
          <Sparkles size={15} aria-hidden="true" /> Animações
        </label>
        <label className="aparencia__chave aparencia__chave--cursor">
          <input type="checkbox" checked={cursor} onChange={(e) => definir('cursor', e.target.checked)} />
          <MousePointer2 size={15} aria-hidden="true" /> Cursor da marca
        </label>
      </div>
      <p className="aparencia__nota">Fica salvo neste navegador. Se o aparelho pedir menos movimento, as animações já ficam reduzidas.</p>
    </div>
  );
}

// Botão do cabeçalho que abre o painel em um balão (Esc e clique fora fecham).
export function BotaoAparencia({ className = '' }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef(null);
  const botao = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!aberto) return undefined;
    const tecla = (e) => {
      if (e.key === 'Escape') {
        setAberto(false);
        botao.current?.focus();
      }
    };
    const fora = (e) => {
      if (!raiz.current?.contains(e.target)) setAberto(false);
    };
    document.addEventListener('keydown', tecla);
    document.addEventListener('pointerdown', fora);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.removeEventListener('pointerdown', fora);
    };
  }, [aberto]);
  return (
    <div ref={raiz} className="aparencia-balao__ancora">
      <button
        ref={botao}
        type="button"
        className={className}
        aria-label="Aparência do site"
        title="Aparência"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto((a) => !a)}
      >
        <Palette size={18} strokeWidth={1.9} aria-hidden="true" />
      </button>
      <div id={id} className={`aparencia-balao${aberto ? ' aparencia-balao--aberto' : ''}`} role="dialog" aria-label="Aparência do site" hidden={!aberto}>
        <PainelAparencia />
      </div>
    </div>
  );
}
