// V4.1 Fase 7 — Robô AST, mascote oficial da Alex Sousa Tech, no atendimento e no chat do site.
// A imagem é a mesma do Gestão (a referência enviada pelo Alex, só sem o fundo preto): nada de outro robô
// nem mudança no desenho. Três tamanhos WebP (12–77 KB); o navegador baixa só o necessário.
// Animação leve (transform/opacity), parada quando o visitante desliga as animações ou pede menos movimento.
//
// humor: 'boas-vindas' (entra e flutua), 'carregando' (flutua contínuo), 'calmo' (flutua devagar).
// É decorativo quando há texto ao lado dizendo a mesma coisa (alt vazio).

const SRCSET = '/img/mascote/robo-ast-160.webp 160w, /img/mascote/robo-ast-320.webp 320w, /img/mascote/robo-ast-640.webp 640w';

export default function Robo({ tamanho = 120, humor = 'calmo', className = '', decorativo = true, carregar = 'lazy' }) {
  return (
    <span className={`robo robo--${humor} ${className}`} style={{ '--robo-tam': `${tamanho}px` }}>
      <span className="robo__halo" aria-hidden="true" />
      <img
        className="robo__img"
        src="/img/mascote/robo-ast-320.webp"
        srcSet={SRCSET}
        sizes={`${tamanho}px`}
        width={tamanho}
        height={tamanho}
        alt={decorativo ? '' : 'Robô AST, mascote da Alex Sousa Tech'}
        loading={carregar}
        decoding="async"
        draggable="false"
      />
    </span>
  );
}

// Robô com balão de fala (topo das páginas de atendimento, esperas do chat).
export function RoboBalao({ titulo, children, humor = 'boas-vindas', tamanho = 96, className = '', carregar = 'lazy' }) {
  return (
    <div className={`robo-balao ${className}`}>
      <Robo tamanho={tamanho} humor={humor} carregar={carregar} />
      <div className="robo-balao__fala">
        {titulo && <p className="robo-balao__titulo">{titulo}</p>}
        {children && <div className="robo-balao__texto">{children}</div>}
      </div>
    </div>
  );
}
