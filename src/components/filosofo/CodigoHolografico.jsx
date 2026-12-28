import { useEffect, useMemo, useRef, useState } from 'react';

// V4.1 Fase 7 — painel holográfico de código do site (o mesmo do login do Gestão, adaptado ao site).
// - Digitação a ~40 caracteres/s, com pausa curta no fim das linhas; depois "compila" e troca de arquivo.
// - Pausa com a aba escondida ou com o topo fora da tela ("ativo" = false).
// - Animações desligadas/movimento reduzido ("parado"): o código aparece inteiro e parado.
// Os trechos são decorativos: exemplos dos tipos de projeto da marca, sem dados reais.

// Cada linha: lista de [tipo, texto]. k palavra-chave, f função, s texto, n número, c comentário,
// p propriedade, t tag/componente, x texto comum.
export const TRECHOS = [
  {
    arquivo: 'site/Inicio.jsx',
    linhas: [
      [['c', '// Site responsivo · Alex Sousa Tech']],
      [['k', 'export default function'], ['f', ' Inicio'], ['x', '() {']],
      [['k', '  return'], ['x', ' (']],
      [['t', '    <Hero'], ['p', ' titulo'], ['x', '='], ['s', '"Sua ideia no ar"'], ['t', ' />']],
      [['t', '    <Servicos'], ['p', ' lista'], ['x', '={servicos} '], ['t', '/>']],
      [['t', '    <Contato'], ['p', ' whatsapp'], ['t', ' />']],
      [['x', '  );']],
      [['x', '}']],
    ],
  },
  {
    arquivo: 'api/pedidos.js',
    linhas: [
      [['c', '// Sistema web · pedidos do cardápio digital']],
      [['k', 'export async function'], ['f', ' criarPedido'], ['x', '(req, res) {']],
      [['k', '  const'], ['x', ' itens = '], ['f', 'validar'], ['x', '(req.body.itens);']],
      [['k', '  const'], ['x', ' total = itens.'], ['f', 'reduce'], ['x', '((s, i) => s + i.preco, '], ['n', '0'], ['x', ');']],
      [['k', '  const'], ['x', ' pedido = '], ['k', 'await'], ['x', ' db.pedido.'], ['f', 'create'], ['x', '({']],
      [['p', '    data'], ['x', ': { itens, total, '], ['p', 'status'], ['x', ': '], ['s', "'novo'"], ['x', ' },']],
      [['x', '  });']],
      [['x', '  res.'], ['f', 'status'], ['x', '('], ['n', '201'], ['x', ').'], ['f', 'json'], ['x', '(pedido);']],
      [['x', '}']],
    ],
  },
  {
    arquivo: 'automacao/lembrete.js',
    linhas: [
      [['c', '// Automação · lembrete antes da reunião']],
      [['k', 'export function'], ['f', ' agendarLembrete'], ['x', '(reuniao) {']],
      [['k', '  const'], ['x', ' quando = reuniao.inicio - '], ['n', '60'], ['x', ' * '], ['n', '60_000'], ['x', ';']],
      [['k', '  return'], ['f', ' fila'], ['x', '.'], ['f', 'adicionar'], ['x', '('], ['s', "'lembrete'"], ['x', ', {']],
      [['p', '    para'], ['x', ': reuniao.contato,']],
      [['p', '    em'], ['x', ': quando,']],
      [['x', '  });']],
      [['x', '}']],
    ],
  },
];

const POR_SEGUNDO = 40;
const tamanho = (linha) => linha.reduce((n, [, t]) => n + t.length, 0);

function pedaco(linha, ate) {
  const out = [];
  let resta = ate;
  for (let i = 0; i < linha.length && resta > 0; i += 1) {
    const [tipo, texto] = linha[i];
    const parte = texto.slice(0, resta);
    resta -= parte.length;
    out.push(
      <span key={i} className={`holo__tk holo__tk--${tipo}`}>
        {parte}
      </span>,
    );
  }
  return out;
}

export default function CodigoHolografico({ className = '', parado = false, ativo = true, compacto = false }) {
  const [indice, setIndice] = useState(0);
  const [digitado, setDigitado] = useState(0);
  const [fase, setFase] = useState('digitando'); // digitando | compilando | pronto
  const trecho = TRECHOS[indice % TRECHOS.length];
  const linhas = compacto ? trecho.linhas.slice(0, 6) : trecho.linhas;
  const total = useMemo(() => linhas.reduce((n, l) => n + tamanho(l) + 1, 0), [linhas]);
  const timer = useRef(null);

  useEffect(() => {
    if (parado || !ativo) return undefined;
    let cancelado = false;
    const agendar = (fn, ms) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => !cancelado && fn(), ms);
    };
    if (fase === 'digitando') {
      if (digitado >= total) agendar(() => setFase('compilando'), 450);
      else {
        let soma = 0;
        let fimDeLinha = false;
        for (const l of linhas) {
          soma += tamanho(l) + 1;
          if (soma === digitado + 1) fimDeLinha = true;
          if (soma > digitado) break;
        }
        const passo = () => {
          if (document.hidden) return agendar(passo, 500);
          setDigitado((t) => Math.min(total, t + 1));
        };
        agendar(passo, fimDeLinha ? 180 : 1000 / POR_SEGUNDO + Math.random() * 18);
      }
    } else if (fase === 'compilando') agendar(() => setFase('pronto'), 1400);
    else {
      agendar(() => {
        setIndice((i) => i + 1);
        setDigitado(0);
        setFase('digitando');
      }, 2600);
    }
    return () => {
      cancelado = true;
      clearTimeout(timer.current);
    };
  }, [parado, ativo, fase, digitado, total, linhas]);

  let resta = parado ? Infinity : digitado;
  let linhaCursor = -1;
  const visiveis = linhas.map((linha, i) => {
    const len = tamanho(linha);
    const mostra = Math.max(0, Math.min(len, resta));
    const aparece = resta > 0 || i === 0;
    if (resta >= 0 && resta <= len && linhaCursor < 0) linhaCursor = i;
    resta -= len + 1;
    return { linha, mostra, aparece, len };
  });
  if (parado || fase !== 'digitando') linhaCursor = linhas.length - 1;
  const estado = parado ? 'pronto' : fase;

  return (
    <div className={`holo${compacto ? ' holo--compacto' : ''} ${className}`} aria-hidden="true">
      <div className="holo__barra">
        <span className="holo__pontos">
          <i />
          <i />
          <i />
        </span>
        <span className="holo__arquivo">{trecho.arquivo}</span>
        <span className="holo__lang">JS</span>
      </div>
      <pre className="holo__codigo">
        {visiveis.map(({ linha, mostra, aparece, len }, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <span key={`${indice}-${i}`} className={`holo__linha${aparece ? '' : ' is-oculta'}`}>
            <span className="holo__num">{String(i + 1).padStart(2, '0')}</span>
            <span className="holo__texto">
              {pedaco(linha, mostra)}
              {i === linhaCursor && <span className={`holo__cursor${mostra < len ? ' is-digitando' : ''}`} />}
            </span>
          </span>
        ))}
      </pre>
      <div className={`holo__status holo__status--${estado}`}>
        <span className="holo__led" />
        <span className="holo__status-texto">{estado === 'digitando' ? 'digitando…' : estado === 'compilando' ? 'compilando…' : 'build ok · publicado'}</span>
        <span className="holo__varredura" />
      </div>
    </div>
  );
}
