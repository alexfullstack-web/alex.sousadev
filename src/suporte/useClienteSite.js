import { useEffect, useState } from 'react';

// Cliente logado na área do cliente, visto de qualquer página do site (chat e /suporte).
// Carrega o módulo da conta só quando o chat é usado e tenta recuperar a sessão pelo cookie uma vez
// por carregamento da página. Sem sessão: segue como visitante.
let promessa = null;

export function identificarCliente() {
  promessa ??= import('../conta/api.js').then(async (api) => {
    try {
      if (!api.temToken()) await api.renovar();
      return { api, cliente: await api.meusDados() };
    } catch {
      return { api, cliente: null };
    }
  });
  return promessa;
}

// Depois de entrar/sair na área do cliente, a próxima consulta refaz a identificação.
export function esquecerIdentificacao() {
  promessa = null;
}

export function useClienteSite(ativo = true) {
  const [estado, setEstado] = useState({ carregando: ativo, cliente: null, api: null });
  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    identificarCliente().then((r) => vivo && setEstado({ carregando: false, ...r }));
    return () => {
      vivo = false;
    };
  }, [ativo]);
  return estado;
}
