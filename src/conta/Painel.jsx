import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Headset,
  House,
  IdCard,
  KeyRound,
  LayoutDashboard,
  Link2,
  Link2Off,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessagesSquare,
  Monitor,
  Palette,
  Phone,
  Receipt,
  Repeat,
  Save,
  Settings,
  ShieldCheck,
  Smartphone,
  UserRound,
  X,
  FileText,
  FolderKanban,
  Bell,
} from "lucide-react";
import { BotaoAparencia, PainelAparencia } from "../components/Aparencia.jsx";
import Logo from "../components/Logo.jsx";
import Aviso from "../components/ui/Aviso.jsx";
import Cartao from "../components/ui/Cartao.jsx";
import { CarregandoTexto } from "../components/ui/Carregando.jsx";
import { useSeo } from "../hooks/useSeo.js";
import { GERAL, salvarToken } from "../lib/suporte.js";
import * as api from "./api.js";
import {
  MeusPagamentos,
  MinhasAssinaturas,
  useCarregar,
} from "./Assinaturas.jsx";
import { MensagensWhatsapp, MinhasMensagens, Suporte } from "./Atendimento.jsx";
import { useConta } from "./ContaContext.jsx";
import {
  DocumentoCliente,
  MeusOrcamentos,
  MeusProjetos,
  MinhasPlataformas,
  OrcamentoDetalhe,
} from "./Orcamentos.jsx";
import {
  AvisoNotificacao,
  NotificacoesProvider,
  NotificacoesRecentes,
  SinoNotificacoes,
  TodasNotificacoes,
} from "./Notificacoes.jsx";
import {
  AVISOS_GOOGLE,
  BotaoGoogle,
  MarcaGoogle,
  useGoogleDisponivel,
} from "./Google.jsx";
import {
  Campo,
  Carregando,
  ContaIndisponivel,
  DESTINO,
  destinoDepoisDeEntrar,
  mascaraCPF,
  mascaraTelefone,
  REGRAS_SENHA,
  RegrasSenha,
} from "./ui.jsx";
import AvisoLegal from "./AvisoLegal.jsx";
import "../styles/conta.css";

// =============================================================================
// V7.0.0 — Fase 4: Área do Cliente com menu lateral e endereço próprio para cada seção.
// /conta (visão geral), /conta/perfil, /conta/plataformas, /conta/assinaturas, /conta/pagamentos,
// /conta/mensagens, /conta/suporte, /conta/configuracoes. Tudo o que aparece vem do servidor e é só da conta.
// Fase 5: Meus orçamentos (/conta/orcamentos e /conta/orcamentos/:tipo/:id), Meus projetos e os
// documentos do cliente (/conta/documentos/:id).
// =============================================================================

const SECOES = [
  { id: "", rotulo: "Visão geral", icone: LayoutDashboard },
  { id: "perfil", rotulo: "Meu perfil", icone: UserRound },
  { id: "orcamentos", rotulo: "Meus orçamentos", icone: ClipboardList },
  { id: "projetos", rotulo: "Meus projetos", icone: FolderKanban },
  { id: "plataformas", rotulo: "Minhas plataformas", icone: Boxes },
  { id: "assinaturas", rotulo: "Minhas assinaturas", icone: Repeat },
  { id: "pagamentos", rotulo: "Meus pagamentos", icone: Receipt },
  { id: "mensagens", rotulo: "Minhas mensagens", icone: MessagesSquare },
  { id: "suporte", rotulo: "Suporte", icone: Headset },
  { id: "configuracoes", rotulo: "Configurações", icone: Settings },
  // Fora do menu: documento do cliente (aberto a partir de um orçamento ou projeto).
  { id: "documentos", rotulo: "Documento", icone: FileText, oculta: true },
  { id: "notificacoes", rotulo: "Notificações", icone: Bell, oculta: true },
];
// Endereços antigos (/conta?aba=…) continuam funcionando.
const ABAS_ANTIGAS = {
  painel: "",
  perfil: "perfil",
  dados: "perfil",
  senha: "configuracoes",
  contato: "suporte",
  atendimento: "mensagens",
  assinaturas: "assinaturas",
  plataformas: "plataformas",
  pagamentos: "pagamentos",
};
const FINAIS = ["CANCELED", "ENDED"];

const primeiroNome = (nome = "") => nome.trim().split(/\s+/)[0] || "cliente";
const fmtData = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";
const fmtQuando = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
};
const saudacao = () => {
  const h = new Date().getHours();
  return h < 5
    ? "Boa noite"
    : h < 12
      ? "Bom dia"
      : h < 18
        ? "Boa tarde"
        : "Boa noite";
};
const iniciais = (nome = "") =>
  nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "?";

// Foto do Google (quando conectado) ou as iniciais. Foto que não carrega volta para as iniciais.
function Avatar({ cliente, grande = false }) {
  const [falhou, setFalhou] = useState(false);
  if (cliente.avatarUrl && !falhou)
    return (
      <img
        className={`avatar avatar--foto${grande ? " avatar--g" : ""}`}
        src={cliente.avatarUrl}
        alt=""
        width={grande ? 72 : 40}
        height={grande ? 72 : 40}
        referrerPolicy="no-referrer"
        onError={() => setFalhou(true)}
      />
    );
  return (
    <span className={`avatar${grande ? " avatar--g" : ""}`} aria-hidden="true">
      {iniciais(cliente.name)}
    </span>
  );
}

function Selos({ cliente }) {
  const google = cliente.identities?.some((i) => i.provider === "GOOGLE");
  return (
    <div className="perfil-topo__selos">
      {cliente.emailVerified ? (
        <span className="selo selo--ok">
          <BadgeCheck size={13} aria-hidden="true" /> E-mail verificado
        </span>
      ) : (
        <span className="selo selo--neutro">E-mail não verificado</span>
      )}
      {google && <span className="selo selo--info">Google conectado</span>}
      <span className="selo selo--neutro">
        Cliente desde {fmtData(cliente.createdAt)}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Moldura do painel: menu lateral, topo e a seção do endereço
// ---------------------------------------------------------------------------
export function Painel() {
  const { estado, cliente, sair, novaConta } = useConta();
  const { secao = "", tipo, id: idParam } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const atual = SECOES.find((s) => s.id === secao);
  useSeo({
    titulo: atual ? `${atual.rotulo} · Área do cliente` : "Área do cliente",
    caminho: "/conta",
    noindex: true,
    descricao: "Área do cliente da Alex Sousa Tech.",
  });

  // Destino guardado antes de entrar (inclusive depois do Google, que recarrega o site).
  useEffect(() => {
    if (estado !== "logado") return;
    const destino = destinoDepoisDeEntrar();
    if (destino !== "/conta" && destino !== location.pathname + location.search)
      navigate(destino, { replace: true });
  }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setMenuAberto(false);
  }, [secao]);
  // Menu do celular: Esc fecha e a página não rola por trás.
  useEffect(() => {
    if (!menuAberto) return undefined;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e) => e.key === "Escape" && setMenuAberto(false);
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", tecla);
    };
  }, [menuAberto]);

  if (estado === "carregando") return <Carregando />;
  if (estado === "indisponivel") return <ContaIndisponivel />;
  if (estado !== "logado") {
    try {
      // Guarda a página pedida para depois do login; quem clicou em "Sair" volta para a visão geral.
      if (!saindo)
        sessionStorage.setItem(DESTINO, location.pathname + location.search);
    } catch {
      /* sem armazenamento */
    }
    return <Navigate to="/conta/entrar" replace />;
  }
  const abaAntiga = new URLSearchParams(location.search).get("aba");
  if (abaAntiga && abaAntiga in ABAS_ANTIGAS)
    return (
      <Navigate
        to={`/conta${ABAS_ANTIGAS[abaAntiga] ? `/${ABAS_ANTIGAS[abaAntiga]}` : ""}`}
        replace
      />
    );
  if (!atual || (idParam && !["orcamentos", "documentos"].includes(secao)))
    return <Navigate to="/conta" replace />;

  async function encerrar() {
    setSaindo(true);
    await sair();
  }

  return (
    <NotificacoesProvider>
      <div className={`painel${menuAberto ? " painel--menu" : ""}`}>
        <aside
          className="painel__lateral"
          id="menu-conta"
          aria-label="Menu da área do cliente"
        >
          <div className="painel__lateral-topo">
            <Logo compacto />
            <button
              type="button"
              className="painel__fechar"
              onClick={() => setMenuAberto(false)}
              aria-label="Fechar menu"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <Link to="/conta/perfil" className="painel__usuario">
            <Avatar cliente={cliente} />
            <div>
              <p className="painel__usuario-nome">{cliente.name}</p>
              <p className="painel__usuario-email">{cliente.email}</p>
            </div>
          </Link>

          <nav className="painel__nav" aria-label="Seções da conta">
            {SECOES.filter((x) => !x.oculta).map(
              ({ id, rotulo, icone: Icone }) => (
                <NavLink
                  key={id || "visao"}
                  to={id ? `/conta/${id}` : "/conta"}
                  end={!id}
                  className={({ isActive }) =>
                    `painel__item${isActive ? " painel__item--ativo" : ""}`
                  }
                >
                  <Icone size={18} strokeWidth={1.8} aria-hidden="true" />{" "}
                  {rotulo}
                </NavLink>
              ),
            )}
          </nav>

          <div className="painel__lateral-base">
            <Link to="/" className="painel__item">
              <House size={18} strokeWidth={1.8} aria-hidden="true" /> Voltar ao
              site
            </Link>
            <button
              type="button"
              className="painel__item painel__item--sair"
              onClick={encerrar}
              disabled={saindo}
            >
              {saindo ? (
                <span className="btn__carregando" aria-hidden="true" />
              ) : (
                <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
              )}{" "}
              {saindo ? "Saindo…" : "Sair"}
            </button>
          </div>
        </aside>
        <button
          type="button"
          className="painel__veu"
          aria-label="Fechar menu"
          tabIndex={-1}
          onClick={() => setMenuAberto(false)}
        />

        <div className="painel__principal">
          <header className="painel__topo">
            <button
              type="button"
              className="painel__abrir"
              onClick={() => setMenuAberto(true)}
              aria-label="Abrir menu da conta"
              aria-expanded={menuAberto}
              aria-controls="menu-conta"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className="painel__saudacao">
              <p className="painel__trilha">
                Área do cliente <ChevronRight size={13} aria-hidden="true" />{" "}
                <span>{atual.rotulo}</span>
              </p>
              <h1 id="conta-titulo">
                {atual.id
                  ? atual.rotulo
                  : `${saudacao()}, ${primeiroNome(cliente.name)}`}
              </h1>
            </div>
            <div className="painel__topo-acoes">
              <SinoNotificacoes />
              <BotaoAparencia />
              <Link to="/" className="btn btn--fantasma btn--p painel__site">
                <House size={16} aria-hidden="true" /> <span>Site</span>
              </Link>
              <Link
                to="/conta/perfil"
                className="painel__perfil"
                aria-label="Abrir meu perfil"
              >
                <Avatar cliente={cliente} />
              </Link>
            </div>
          </header>

          {novaConta && (
            <Aviso tipo="ok" className="painel__boas-vindas">
              Sua conta foi criada. Enviamos um e-mail de boas-vindas.
            </Aviso>
          )}

          <AvisoLegal />

          <div key={`${secao}/${idParam ?? ""}`} className="painel__conteudo">
            {secao === "" && <VisaoGeral />}
            {secao === "perfil" && <Perfil />}
            {secao === "orcamentos" &&
              (idParam ? (
                <OrcamentoDetalhe tipo={tipo} id={idParam} />
              ) : (
                <MeusOrcamentos />
              ))}
            {secao === "projetos" && <MeusProjetos />}
            {secao === "documentos" && idParam && (
              <DocumentoCliente id={idParam} />
            )}
            {secao === "notificacoes" && <TodasNotificacoes />}
            {secao === "plataformas" && <MinhasPlataformas />}
            {secao === "assinaturas" && (
              <MinhasAssinaturas
                irParaDados={() => navigate("/conta/perfil")}
              />
            )}
            {secao === "pagamentos" && <MeusPagamentos />}
            {secao === "mensagens" && <MinhasMensagens />}
            {secao === "suporte" && <Suporte />}
            {secao === "configuracoes" && <Configuracoes />}
          </div>
        </div>
        <AvisoNotificacao />
      </div>
    </NotificacoesProvider>
  );
}

// ---------------------------------------------------------------------------
// Visão geral
// ---------------------------------------------------------------------------
function Indicador({
  icone: Icone,
  rotulo,
  valor,
  detalhe,
  carregando,
  erro,
  verde,
  para,
}) {
  return (
    <Cartao as="li" interativo className="indicador">
      <div className="indicador__topo">
        <span
          className={`icone-caixa icone-caixa--p${verde ? " icone-caixa--verde" : ""}`}
        >
          <Icone size={18} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="indicador__rotulo">{rotulo}</span>
      </div>
      {carregando ? (
        <span
          className="esqueleto esqueleto--linha indicador__esqueleto"
          aria-label="Carregando"
        />
      ) : erro ? (
        <p className="indicador__erro">Não foi possível carregar.</p>
      ) : (
        <p className="indicador__valor num">{valor}</p>
      )}
      {detalhe && <p className="indicador__detalhe">{detalhe}</p>}
      <Link to={para} className="cartao__link">
        <span className="sr-only">Ver {rotulo.toLowerCase()}</span>
      </Link>
    </Cartao>
  );
}

// Continuar uma conversa da conta neste aparelho, na página de mensagens.
function useAbrirConversa() {
  const navigate = useNavigate();
  const [abrindo, setAbrindo] = useState(null);
  return [
    abrindo,
    async (c) => {
      setAbrindo(c.id);
      try {
        const r = await api.continuarConversa(c.id);
        const contato = r.conversation?.contact ?? c.contact ?? GERAL;
        salvarToken(r.token, contato);
        navigate(`/mensagens?contato=${contato}`);
      } catch {
        navigate("/conta/mensagens");
      }
    },
  ];
}

const ATALHOS = [
  {
    para: "/mensagens",
    icone: MessagesSquare,
    titulo: "Nova mensagem",
    texto: "Fale com a Mariana, o João Pedro, a Giovana, o Davi ou a equipe.",
  },
  {
    para: "/orcamento",
    icone: ClipboardList,
    titulo: "Solicitar orçamento",
    texto: "Conte o que você precisa e receba uma proposta.",
  },
  {
    para: "/atendimento#agendar",
    icone: CalendarClock,
    titulo: "Agendar reunião",
    texto: "Escolha um horário livre com a equipe.",
  },
  {
    para: "/conta/configuracoes",
    icone: Settings,
    titulo: "Configurações",
    texto: "Aparência, senha, Google e aparelhos conectados.",
  },
];

function VisaoGeral() {
  const { cliente } = useConta();
  const google =
    AVISOS_GOOGLE[new URLSearchParams(useLocation().search).get("google")];
  const [assinaturas] = useCarregar(api.minhasAssinaturas);
  const [plataformas] = useCarregar(api.minhasPlataformas);
  const [atendimento] = useCarregar(api.meuAtendimento);
  const [orcamentos] = useCarregar(api.meusOrcamentos);
  const [projetos] = useCarregar(api.meusProjetos);
  const [abrindo, abrirConversa] = useAbrirConversa();
  const projetosAtivos = (projetos.dados?.projects ?? []).filter((p) =>
    ["PLANNING", "IN_DEVELOPMENT", "IN_REVIEW"].includes(p.status),
  );
  const emAndamento = (assinaturas.dados ?? []).filter(
    (s) => !FINAIS.includes(s.status),
  );
  const liberadas = (plataformas.dados ?? []).filter((p) => p.access);
  const pendentes = emAndamento.filter(
    (s) =>
      ["AWAITING_PAYMENT", "OVERDUE", "SUSPENDED"].includes(s.status) ||
      (s.status === "ACTIVE" && !s.access?.granted),
  );
  const conversas = atendimento.dados?.conversations ?? [];
  const naoLidas = conversas.reduce((n, c) => n + (c.unread || 0), 0);
  const ultimas = [...conversas]
    .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
    .slice(0, 3);

  return (
    <>
      {google && <Aviso tipo={google.tipo}>{google.texto}</Aviso>}
      <Cartao destaque className="perfil-topo visao-topo">
        <Avatar cliente={cliente} grande />
        <div className="perfil-topo__texto">
          <h2>{cliente.name}</h2>
          <p>{cliente.email}</p>
          <Selos cliente={cliente} />
        </div>
      </Cartao>

      {!cliente.phone && (
        <Aviso tipo="info">
          <p>
            Adicione um telefone com DDD para receber retornos do atendimento e
            para as cobranças.
          </p>
          <div>
            <Link to="/conta/perfil" className="btn btn--contorno btn--p">
              Completar perfil <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </Aviso>
      )}

      <section className="painel__secao" aria-labelledby="resumo-titulo">
        <h2 id="resumo-titulo" className="painel__titulo">
          Resumo
        </h2>
        <ul className="indicadores indicadores--4">
          <Indicador
            icone={ClipboardList}
            rotulo="Orçamentos em andamento"
            valor={orcamentos.dados?.summary.open ?? 0}
            detalhe={
              orcamentos.dados
                ? `${orcamentos.dados.summary.total} no total`
                : null
            }
            carregando={orcamentos.carregando && !orcamentos.dados}
            erro={Boolean(orcamentos.erro)}
            para="/conta/orcamentos"
          />
          <Indicador
            icone={FolderKanban}
            rotulo="Projetos ativos"
            valor={projetosAtivos.length}
            detalhe={projetosAtivos[0] ? projetosAtivos[0].name : null}
            carregando={projetos.carregando && !projetos.dados}
            erro={Boolean(projetos.erro)}
            verde
            para="/conta/projetos"
          />
          <Indicador
            icone={Boxes}
            rotulo="Plataformas liberadas"
            valor={liberadas.length}
            detalhe={
              plataformas.dados
                ? `de ${plataformas.dados.length} disponíve${plataformas.dados.length === 1 ? "l" : "is"}`
                : null
            }
            carregando={plataformas.carregando && !plataformas.dados}
            erro={Boolean(plataformas.erro)}
            para="/conta/plataformas"
          />
          <Indicador
            icone={Repeat}
            rotulo="Assinaturas em andamento"
            valor={emAndamento.length}
            detalhe={
              pendentes.length
                ? `${pendentes.length} precisa${pendentes.length > 1 ? "m" : ""} de atenção`
                : null
            }
            carregando={assinaturas.carregando && !assinaturas.dados}
            erro={Boolean(assinaturas.erro)}
            verde
            para="/conta/assinaturas"
          />
          <Indicador
            icone={MessagesSquare}
            rotulo="Mensagens não lidas"
            valor={naoLidas}
            detalhe={
              conversas.length
                ? `${conversas.length} conversa${conversas.length > 1 ? "s" : ""}`
                : "Nenhuma conversa ainda"
            }
            carregando={atendimento.carregando && !atendimento.dados}
            erro={Boolean(atendimento.erro)}
            para="/conta/mensagens"
          />
        </ul>
        {pendentes.length > 0 && (
          <Aviso tipo="alerta">
            <p>
              Há assinatura aguardando pagamento ou com pagamento em atraso.
            </p>
            <div>
              <Link
                to="/conta/assinaturas"
                className="btn btn--contorno btn--p"
              >
                Ver assinaturas <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Aviso>
        )}
      </section>

      <div className="visao-grade">
        <section className="painel__secao" aria-labelledby="ultimas-titulo">
          <div className="painel__titulo-linha">
            <h2 id="ultimas-titulo" className="painel__titulo">
              Últimas mensagens
            </h2>
            <Link to="/conta/mensagens" className="link-botao">
              Ver todas
            </Link>
          </div>
          {atendimento.carregando && !atendimento.dados ? (
            <CarregandoTexto>Carregando…</CarregandoTexto>
          ) : ultimas.length === 0 ? (
            <Cartao className="visao-vazio">
              <p>Nenhuma conversa ainda.</p>
              <Link to="/mensagens" className="btn btn--primario btn--p">
                <MessagesSquare size={16} aria-hidden="true" /> Começar uma
                conversa
              </Link>
            </Cartao>
          ) : (
            <ul className="ultimas">
              {ultimas.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`ultimas__item${c.unread ? " tem-nova" : ""}`}
                    onClick={() => abrirConversa(c)}
                    disabled={abrindo === c.id}
                  >
                    <span className="ultimas__icone" aria-hidden="true">
                      {c.contact === "EQUIPE" ? (
                        <UserRound size={18} />
                      ) : (
                        <MessagesSquare size={18} />
                      )}
                    </span>
                    <span className="ultimas__corpo">
                      <span className="ultimas__linha">
                        <strong>{c.contactName ?? "Atendimento geral"}</strong>
                        <time dateTime={c.lastMessageAt}>
                          {fmtQuando(c.lastMessageAt)}
                        </time>
                      </span>
                      <span className="ultimas__previa">
                        {c.lastMessagePreview}
                      </span>
                    </span>
                    {c.unread > 0 && (
                      <span className="ultimas__nao-lidas">{c.unread}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="visao-coluna">
          <NotificacoesRecentes />
          <section className="painel__secao" aria-labelledby="atalhos-titulo">
            <h2 id="atalhos-titulo" className="painel__titulo">
              Atalhos rápidos
            </h2>
            <ul className="atalhos atalhos--lista">
              {ATALHOS.map(({ para, icone: I, titulo, texto }, i) => (
                <li key={para}>
                  <Cartao interativo className="atalho">
                    <span
                      className={`icone-caixa icone-caixa--p${i % 2 ? " icone-caixa--verde" : ""}`}
                    >
                      <I size={18} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>{titulo}</h3>
                      <p>{texto}</p>
                    </div>
                    <ChevronRight
                      size={18}
                      className="atalho__seta"
                      aria-hidden="true"
                    />
                    <Link to={para} className="cartao__link">
                      <span className="sr-only">{titulo}</span>
                    </Link>
                  </Cartao>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Meu perfil: dados e edição
// ---------------------------------------------------------------------------
function Perfil() {
  const { cliente, setCliente, perdeuSessao } = useConta();
  const [v, setV] = useState({
    name: cliente.name,
    phone: mascaraTelefone(cliente.phone ?? ""),
    cpf: "",
    currentPassword: "",
  });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    const corpo = { name: v.name.trim() };
    if (v.phone || cliente.phone) corpo.phone = v.phone;
    if (!cliente.cpf && v.cpf)
      Object.assign(
        corpo,
        { cpf: v.cpf },
        cliente.hasPassword ? { currentPassword: v.currentPassword } : {},
      );
    setEnviando(true);
    try {
      const c = await api.atualizarDados(corpo);
      setCliente(c);
      setErros({});
      setV((x) => ({ ...x, cpf: "", currentPassword: "" }));
      setOk("Dados atualizados.");
    } catch (err) {
      if (err.status === 401 || err.status === 403) return perdeuSessao();
      if (Object.keys(err.campos ?? {}).length) setErros(err.campos);
      else setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Cartao destaque className="perfil-topo">
        <Avatar cliente={cliente} grande />
        <div className="perfil-topo__texto">
          <h2>{cliente.name}</h2>
          <p>{cliente.email}</p>
          <Selos cliente={cliente} />
        </div>
        <Link
          to="/conta/configuracoes"
          className="btn btn--contorno btn--p perfil-topo__editar"
        >
          <ShieldCheck size={16} aria-hidden="true" /> Segurança da conta
        </Link>
      </Cartao>

      <section className="painel__secao" aria-labelledby="dados-titulo">
        <h2 id="dados-titulo" className="painel__titulo">
          Meus dados
        </h2>
        <Cartao className="painel__formulario">
          <form className="form" onSubmit={enviar} noValidate>
            <fieldset disabled={enviando} className="form-grade">
              <Campo
                id="dados-nome"
                rotulo="Nome completo"
                icone={UserRound}
                largo
                autoComplete="name"
                maxLength={120}
                value={v.name}
                erro={erros.name}
                onChange={(e) => setV({ ...v, name: e.target.value })}
              />
              <Campo
                id="dados-telefone"
                rotulo="Telefone (WhatsApp)"
                icone={Phone}
                type="tel"
                autoComplete="tel"
                placeholder="(00) 00000-0000"
                value={v.phone}
                erro={erros.phone}
                onChange={(e) =>
                  setV({ ...v, phone: mascaraTelefone(e.target.value) })
                }
              />
              <div className="campo">
                <span className="campo__rotulo">E-mail</span>
                <p className="campo__fixo">
                  <Mail size={15} aria-hidden="true" /> {cliente.email}{" "}
                  {cliente.emailVerified && (
                    <BadgeCheck
                      size={15}
                      className="campo__verificado"
                      aria-label="verificado"
                    />
                  )}
                </p>
                <p className="campo__dica">
                  Para trocar o e-mail, fale com a gente.
                </p>
              </div>
              {cliente.cpf ? (
                <div className="campo">
                  <span className="campo__rotulo">CPF</span>
                  <p className="campo__fixo num">{mascaraCPF(cliente.cpf)}</p>
                  <p className="campo__dica">
                    Para corrigir o CPF, fale com a gente.
                  </p>
                </div>
              ) : (
                <>
                  <Campo
                    id="dados-cpf"
                    rotulo="CPF"
                    icone={IdCard}
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={v.cpf}
                    erro={erros.cpf}
                    dica="Necessário para cobranças. Só pode ser informado uma vez."
                    onChange={(e) =>
                      setV({ ...v, cpf: mascaraCPF(e.target.value) })
                    }
                  />
                  {v.cpf && cliente.hasPassword && (
                    <Campo
                      id="dados-senha"
                      rotulo="Senha atual (para confirmar o CPF)"
                      icone={Lock}
                      type="password"
                      autoComplete="current-password"
                      value={v.currentPassword}
                      erro={erros.currentPassword}
                      onChange={(e) =>
                        setV({ ...v, currentPassword: e.target.value })
                      }
                    />
                  )}
                </>
              )}
            </fieldset>
            <Aviso>{erro}</Aviso>
            <Aviso tipo="ok">{ok}</Aviso>
            <div className="painel__acoes-form">
              <button
                type="submit"
                className="btn btn--primario"
                disabled={enviando}
              >
                {enviando ? (
                  <span className="btn__carregando" aria-hidden="true" />
                ) : (
                  <Save size={18} aria-hidden="true" />
                )}
                {enviando ? "Salvando…" : "Salvar dados"}
              </button>
            </div>
          </form>
        </Cartao>
      </section>

      <section className="painel__secao" aria-labelledby="acesso-titulo">
        <h2 id="acesso-titulo" className="painel__titulo">
          Como você entra
        </h2>
        <Cartao>
          <dl className="dados">
            <div>
              <dt>
                <Lock size={15} aria-hidden="true" /> E-mail e senha
              </dt>
              <dd>
                {cliente.hasPassword ? (
                  <span className="selo selo--ok">Ativo</span>
                ) : (
                  <span className="selo selo--neutro">Sem senha</span>
                )}
              </dd>
            </div>
            <div>
              <dt>
                <MarcaGoogle /> Google
              </dt>
              <dd>
                {cliente.identities?.some((i) => i.provider === "GOOGLE") ? (
                  <span className="selo selo--info">Conectado</span>
                ) : (
                  <span className="selo selo--neutro">Não conectado</span>
                )}
              </dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={15} aria-hidden="true" /> Último acesso
              </dt>
              <dd>
                {cliente.lastLoginAt
                  ? new Date(cliente.lastLoginAt).toLocaleString("pt-BR")
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="painel__dica">
            Gerencie senha, Google e aparelhos conectados em{" "}
            <Link to="/conta/configuracoes">Configurações</Link>.
          </p>
        </Cartao>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Configurações: aparência, segurança (senha, Google, sessões) e comunicações
// ---------------------------------------------------------------------------
function Configuracoes() {
  const google =
    AVISOS_GOOGLE[new URLSearchParams(useLocation().search).get("google")];
  const { recarregar } = useConta();
  // Volta do Google com a conta ligada: atualiza os dados (foto, "Google conectado").
  useEffect(() => {
    if (google) recarregar().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {google && <Aviso tipo={google.tipo}>{google.texto}</Aviso>}
      <section className="painel__secao" aria-labelledby="aparencia-titulo">
        <h2 id="aparencia-titulo" className="painel__titulo">
          <Palette size={18} aria-hidden="true" /> Aparência
        </h2>
        <Cartao>
          <p className="painel__dica">
            Tema e fundo valem para todo o site, neste navegador. Mudam na hora,
            sem recarregar.
          </p>
          <PainelAparencia />
        </Cartao>
      </section>
      <section className="painel__secao" aria-labelledby="seguranca-titulo">
        <h2 id="seguranca-titulo" className="painel__titulo">
          <ShieldCheck size={18} aria-hidden="true" /> Segurança
        </h2>
        <div className="config-grade">
          <Senha />
          <ContaGoogle />
        </div>
        <Sessoes />
      </section>
      <section className="painel__secao" aria-labelledby="comunicacoes-titulo">
        <h2 id="comunicacoes-titulo" className="painel__titulo">
          <MessagesSquare size={18} aria-hidden="true" /> Comunicações
        </h2>
        <MensagensWhatsapp />
      </section>
    </>
  );
}

function Senha() {
  const { cliente, recarregar, perdeuSessao } = useConta();
  const criando = !cliente.hasPassword;
  const vazio = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [v, setV] = useState(vazio);
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const f = {};
    if (!criando && !v.currentPassword)
      f.currentPassword = "Informe a senha atual.";
    if (!REGRAS_SENHA.every((r) => r.teste(v.newPassword)))
      f.newPassword = "A nova senha não atende aos requisitos.";
    if (v.newPassword !== v.confirmPassword)
      f.confirmPassword = "A confirmação não confere com a nova senha.";
    setErros(f);
    setErro("");
    setOk("");
    if (Object.keys(f).length) return;
    setEnviando(true);
    try {
      await api.trocarSenha(
        criando
          ? { newPassword: v.newPassword, confirmPassword: v.confirmPassword }
          : v,
      );
      setV(vazio);
      setOk(
        criando
          ? "Senha criada. Agora você também pode entrar com e-mail e senha."
          : "Senha alterada. As sessões em outros aparelhos foram encerradas.",
      );
      await recarregar();
    } catch (err) {
      if (err.status === 401 || err.status === 403) return perdeuSessao();
      if (Object.keys(err.campos ?? {}).length) setErros(err.campos);
      else setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Cartao className="painel__formulario">
      <h3 className="painel__subtitulo">
        <KeyRound size={18} aria-hidden="true" />{" "}
        {criando ? "Criar senha" : "Trocar senha"}
      </h3>
      {criando && (
        <p className="painel__dica">
          Sua conta usa o Google para entrar. Crie uma senha para também entrar
          com e-mail e senha (e poder desconectar o Google, se quiser).
        </p>
      )}
      <form className="form" onSubmit={enviar} noValidate>
        <fieldset disabled={enviando} className="form">
          {!criando && (
            <Campo
              id="senha-atual"
              rotulo="Senha atual"
              icone={Lock}
              type="password"
              autoComplete="current-password"
              value={v.currentPassword}
              erro={erros.currentPassword}
              onChange={(e) => setV({ ...v, currentPassword: e.target.value })}
            />
          )}
          <Campo
            id="senha-nova"
            rotulo={criando ? "Senha" : "Nova senha"}
            icone={Lock}
            type="password"
            autoComplete="new-password"
            value={v.newPassword}
            erro={erros.newPassword}
            onChange={(e) => setV({ ...v, newPassword: e.target.value })}
          />
          <Campo
            id="senha-confirmar"
            rotulo="Confirme a senha"
            icone={Lock}
            type="password"
            autoComplete="new-password"
            value={v.confirmPassword}
            erro={erros.confirmPassword}
            onChange={(e) => setV({ ...v, confirmPassword: e.target.value })}
          />
          <RegrasSenha senha={v.newPassword} />
        </fieldset>
        <Aviso>{erro}</Aviso>
        <Aviso tipo="ok">{ok}</Aviso>
        <div className="painel__acoes-form">
          <button
            type="submit"
            className="btn btn--primario"
            disabled={enviando}
          >
            {enviando ? (
              <span className="btn__carregando" aria-hidden="true" />
            ) : (
              <KeyRound size={18} aria-hidden="true" />
            )}
            {enviando ? "Salvando…" : criando ? "Criar senha" : "Trocar senha"}
          </button>
        </div>
      </form>
    </Cartao>
  );
}

function ContaGoogle() {
  const { cliente, setCliente, perdeuSessao } = useConta();
  const disponivel = useGoogleDisponivel();
  const id = cliente.identities?.find((i) => i.provider === "GOOGLE");
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  async function desconectar() {
    setEnviando(true);
    setErro("");
    try {
      setCliente(await api.desconectarGoogle());
      setConfirmando(false);
    } catch (e) {
      if (e.status === 401) return perdeuSessao();
      setErro(e.campos?.google ?? e.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Cartao className="config-google">
      <h3 className="painel__subtitulo">
        <MarcaGoogle /> Conta Google
      </h3>
      {id ? (
        <>
          <div className="config-google__conta">
            {id.pictureUrl ? (
              <img
                src={id.pictureUrl}
                alt=""
                width="40"
                height="40"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="avatar">G</span>
            )}
            <div>
              <strong>{id.name ?? "Conta Google"}</strong>
              <span>{id.email}</span>
            </div>
            <span className="selo selo--ok">Conectada</span>
          </div>
          <p className="painel__dica">
            Conectada em {fmtData(id.createdAt)}. Você entra com um clique, sem
            senha, e o Google confirma o seu e-mail.
          </p>
          <Aviso>{erro}</Aviso>
          {!cliente.hasPassword ? (
            <p className="painel__dica">
              Para desconectar o Google, crie uma senha antes (ao lado). Assim a
              conta não fica sem acesso.
            </p>
          ) : confirmando ? (
            <div
              className="config-confirmar"
              role="alertdialog"
              aria-label="Confirmar desconexão do Google"
            >
              <p>Desconectar o Google? Você vai entrar com e-mail e senha.</p>
              <div>
                <button
                  type="button"
                  className="btn btn--perigo btn--p"
                  onClick={desconectar}
                  disabled={enviando}
                >
                  {enviando ? (
                    <span className="btn__carregando" aria-hidden="true" />
                  ) : (
                    <Link2Off size={16} aria-hidden="true" />
                  )}{" "}
                  Desconectar
                </button>
                <button
                  type="button"
                  className="btn btn--fantasma btn--p"
                  onClick={() => setConfirmando(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="config-acoes">
              <button
                type="button"
                className="btn btn--contorno btn--p"
                onClick={() => setConfirmando(true)}
              >
                <Link2Off size={16} aria-hidden="true" /> Desconectar
              </button>
              {disponivel === "sim" && <BotaoTrocarGoogle aoErro={setErro} />}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="painel__dica">
            Conecte sua conta Google para entrar com um clique. A Alex Sousa
            Tech recebe só seu nome, e-mail e foto; nunca a sua senha do Google.
          </p>
          <Aviso>{erro}</Aviso>
          <BotaoGoogle acao="conectar" aoErro={setErro} />
        </>
      )}
    </Cartao>
  );
}

function BotaoTrocarGoogle({ aoErro }) {
  const [indo, setIndo] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--fantasma btn--p"
      disabled={indo}
      onClick={async () => {
        setIndo(true);
        try {
          await api.conectarGoogle();
        } catch (e) {
          setIndo(false);
          aoErro(e.message);
        }
      }}
    >
      <Link2 size={16} aria-hidden="true" /> Trocar conta Google
    </button>
  );
}

function Sessoes() {
  const { perdeuSessao } = useConta();
  const [{ carregando, erro, dados }, recarregar] = useCarregar(
    api.minhasSessoes,
  );
  const [agindo, setAgindo] = useState(null);
  const [falha, setFalha] = useState("");
  async function encerrar(id) {
    setAgindo(id ?? "todas");
    setFalha("");
    try {
      await (id ? api.encerrarSessao(id) : api.encerrarOutrasSessoes());
      await recarregar();
    } catch (e) {
      if (e.status === 401) return perdeuSessao();
      setFalha(e.message);
    } finally {
      setAgindo(null);
    }
  }
  const outras = (dados ?? []).filter((s) => !s.current);
  return (
    <Cartao className="sessoes">
      <div className="painel__titulo-linha">
        <h3 className="painel__subtitulo">
          <Monitor size={18} aria-hidden="true" /> Aparelhos conectados
        </h3>
        {outras.length > 0 && (
          <button
            type="button"
            className="btn btn--contorno btn--p"
            onClick={() => encerrar(null)}
            disabled={Boolean(agindo)}
          >
            {agindo === "todas" && (
              <span className="btn__carregando" aria-hidden="true" />
            )}{" "}
            Sair dos outros aparelhos
          </button>
        )}
      </div>
      {carregando && !dados ? (
        <CarregandoTexto>Carregando…</CarregandoTexto>
      ) : erro ? (
        <Aviso>{erro}</Aviso>
      ) : (
        <ul className="sessoes__lista">
          {dados.map((s) => (
            <li key={s.id}>
              <span className="icone-caixa icone-caixa--p" aria-hidden="true">
                {s.device.mobile ? (
                  <Smartphone size={17} />
                ) : (
                  <Monitor size={17} />
                )}
              </span>
              <span className="sessoes__corpo">
                <strong>
                  {s.device.browser} no {s.device.os}{" "}
                  {s.current && (
                    <span className="selo selo--ok">Este aparelho</span>
                  )}
                </strong>
                <small>
                  Último uso{" "}
                  {new Date(s.lastUsedAt).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {s.ip ? ` · rede ${s.ip}` : ""} · desde{" "}
                  {new Date(s.createdAt).toLocaleDateString("pt-BR")}
                </small>
              </span>
              {!s.current && (
                <button
                  type="button"
                  className="btn btn--fantasma btn--p"
                  onClick={() => encerrar(s.id)}
                  disabled={Boolean(agindo)}
                  aria-label={`Encerrar sessão: ${s.device.browser} no ${s.device.os}`}
                >
                  {agindo === s.id ? (
                    <span className="btn__carregando" aria-hidden="true" />
                  ) : (
                    <LogOut size={15} aria-hidden="true" />
                  )}{" "}
                  Encerrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Aviso>{falha}</Aviso>
      <p className="painel__dica">
        Não reconhece um aparelho? Encerre a sessão e troque a senha.
      </p>
    </Cartao>
  );
}
