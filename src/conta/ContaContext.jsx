import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from './api.js';
import { salvarToken, tokensSalvos } from '../lib/suporte.js';
import { esquecerIdentificacao } from '../suporte/useClienteSite.js';

// Estado da sessão do cliente no site. Ao abrir, tenta recuperar a sessão pelo cookie.
const Ctx = createContext(null);
// Guardados fora do componente: o site remonta a página a cada troca de endereço.
let ultimoCliente = null;
let boasVindasPendente = false;

export function ContaProvider({ children }) {
  const [cliente, setClienteState] = useState(() => (api.temToken() ? ultimoCliente : null));
  const [estado, setEstado] = useState(() => (api.temToken() && ultimoCliente ? 'logado' : 'carregando')); // carregando | anonimo | logado | indisponivel
  const [novaConta] = useState(() => boasVindasPendente); // acabou de se cadastrar (mensagem de boas-vindas)
  const setCliente = useCallback((c) => {
    ultimoCliente = c;
    setClienteState(c);
  }, []);

  useEffect(() => {
    boasVindasPendente = false;
  }, []);

  // V4 F10: só um 401 (sem sessão, sessão vencida ou encerrada) leva para "não logado". Limite de requisições (429),
  // falta de internet ou erro do servidor NÃO derrubam a sessão: mostram "não foi possível carregar" com "Tentar de
  // novo" (antes, mandavam a pessoa para a tela de entrar com a sessão ainda válida).
  const [tentativa, setTentativa] = useState(0);
  const [falha, setFalha] = useState('');
  useEffect(() => {
    if (api.temToken() && ultimoCliente) return undefined; // sessão já carregada nesta aba
    let vivo = true;
    api
      .renovar()
      .then(() => api.meusDados())
      .then((c) => vivo && (setCliente(c), setEstado('logado')))
      .catch((e) => {
        if (!vivo) return;
        if (e?.status === 401 || e?.status === 403) return setEstado('anonimo');
        setFalha(e?.status === 429 ? 'Muitos acessos em pouco tempo. Aguarde um instante e tente de novo.' : e?.message || 'Não foi possível carregar sua conta agora.');
        setEstado('indisponivel');
      });
    return () => {
      vivo = false;
    };
  }, [tentativa]);
  const tentarDeNovo = useCallback(() => {
    setFalha('');
    setEstado('carregando');
    setTentativa((n) => n + 1);
  }, []);

  const entrar = useCallback(async (dados) => {
    const c = await api.entrar(dados);
    esquecerIdentificacao();
    setCliente(c);
    setEstado('logado');
  }, [setCliente]);
  const cadastrar = useCallback(async (dados) => {
    const c = await api.cadastrar(dados);
    esquecerIdentificacao();
    boasVindasPendente = true;
    setCliente(c);
    setEstado('logado');
  }, [setCliente]);
  const sair = useCallback(async () => {
    await api.sair().catch(() => {});
    // Computador compartilhado: nenhuma conversa (geral ou direta, V7) fica aberta neste navegador.
    for (const contato of Object.keys(tokensSalvos())) salvarToken(null, contato);
    salvarToken(null);
    esquecerIdentificacao();
    setCliente(null);
    setEstado('anonimo');
  }, [setCliente]);
  // V7: sessão criada fora do formulário (Google): o token já está na API; só guarda o cliente.
  const entrarComSessao = useCallback(
    (c, { novo = false } = {}) => {
      esquecerIdentificacao();
      if (novo) boasVindasPendente = true;
      setCliente(c);
      setEstado('logado');
    },
    [setCliente],
  );
  // Dados atualizados do servidor (depois de ligar o Google, criar senha…).
  const recarregar = useCallback(() => api.meusDados().then((c) => (setCliente(c), c)), [setCliente]);
  // Sessão perdida (bloqueio, senha trocada em outro aparelho): volta para o login.
  const perdeuSessao = useCallback(() => {
    api.limparToken();
    setCliente(null);
    setEstado('anonimo');
  }, [setCliente]);

  const valor = useMemo(
    () => ({ cliente, setCliente, estado, falha, tentarDeNovo, novaConta, entrar, cadastrar, sair, perdeuSessao, entrarComSessao, recarregar }),
    [cliente, setCliente, estado, falha, tentarDeNovo, novaConta, entrar, cadastrar, sair, perdeuSessao, entrarComSessao, recarregar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useConta = () => useContext(Ctx);
