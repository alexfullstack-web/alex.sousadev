# ALEX SOUSA TECH V7.0.0 — Fase 4: nova Área do Cliente + Entrar com Google

Data: 16/12/2026
Pacotes: `alex-sousa-tech-gestao-v7-f4.zip` (API + painel) e `alex.sousadev-v7-f4.zip` (site)
Passo a passo do Google Cloud: `GOOGLE-OAUTH-PASSO-A-PASSO.md` (também em `backend/docs/`)

Nada foi publicado em produção. Nenhuma variável de produção foi alterada. Nenhuma dependência nova.

## Resumo

- **Área do Cliente reorganizada:**
  - tela de entrada nova, com o Google em destaque e e-mail e senha como alternativa;
  - menu lateral com um endereço para cada seção;
  - Visão geral, Meu perfil e Configurações novos.
- **Login com Google pronto e testado** com um Google simulado local (chaves RSA, JWKS e PKCE reais).
- **Sem as credenciais**, o botão do Google aparece desativado, com aviso, e o login por e-mail continua igual.
- **O teste com o Google de verdade** depende das credenciais (passo a passo anexo). Por isso o item "Google em produção" está em PENDENTE.

## CONCLUÍDO

### Banco (migração `20261216100000_v7_customer_google`, incremental, com `down.sql`)

- **Conta do cliente:**
  - `password_hash` e `phone` passam a aceitar vazio (conta criada só com o Google);
  - novo campo `email_verified_at`;
  - nenhuma conta existente muda.
- **`customer_identities`:**
  - guarda o provedor + o identificador estável do Google (`sub`), com duas chaves únicas: uma conta Google para uma conta, e uma conta para um Google;
  - também guarda e-mail, nome e foto do Google.
- **`customer_oauth_flows`:** fluxos curtos, de uso único. Guardam só hashes dos valores secretos.
- **Testes da migração:**
  - aplicada 2× (idempotente), revertida e aplicada de novo, nos dois bancos locais;
  - a reversão **para sem apagar nada** se já existir conta criada só pelo Google (testado).

### API — Entrar com Google (OAuth 2.0 + OpenID Connect, pelo servidor)

**Rotas:**

| Rota | Função |
|---|---|
| `GET /customer/auth/providers` | diz ao site se o Google está ligado |
| `POST /customer/auth/google/start` | só da origem do site |
| `GET /customer/auth/google/callback` | retorno do Google |
| `POST /customer/auth/google/ticket` | dados da tela de conclusão |
| `POST /customer/auth/google/complete` | conta nova |
| `POST /customer/auth/google/link/code` | envia o código por e-mail |
| `POST /customer/auth/google/link` | vínculo com senha ou código |
| `POST /customer/me/google/start` | ligar o Google em Configurações |
| `POST /customer/me/google/unlink` | desligar o Google |
| `GET /customer/me/sessions` | aparelhos conectados |
| `POST /customer/me/sessions/:id/revoke` | encerrar uma sessão |
| `POST /customer/me/sessions/revoke-others` | encerrar as outras sessões |

**Segurança:**
- **Contra login CSRF:** `state` de uso único + **cookie HttpOnly** (SameSite=Lax) que liga o fluxo a este navegador. O retorno aberto em outro navegador é recusado e não derruba o login legítimo.
- **PKCE S256:** o `code_verifier` é derivado do cookie, não fica no banco.
- **ID token validado no servidor:**
  - assinatura pelas chaves públicas do Google;
  - emissor, público (client_id), validade, `nonce` e `email_verified`.
- **O segredo do Google fica só na API** e nunca vai ao navegador (testado).

**Regras de conta:**
- **Google já ligado:** entra direto.
- **E-mail de conta existente:** **não liga sozinho**. Pede a senha da conta ou um código de 6 números enviado ao e-mail, com 5 tentativas e reenvio a cada 60 s.
- **Conta nova:** só é criada depois do **aceite dos termos**, com o e-mail já verificado.
- **Nada de conta duplicada.**
- **Ligar em Configurações:** recusa um Google que já está em outra conta; permite trocar a conta Google.
- **Desligar:** só se a conta tiver senha, para não ficar sem acesso.
- **Conta bloqueada não entra pelo Google.**

**Conta só com Google:**
- cria a primeira senha em Configurações;
- o login por senha nunca entra nela (mesma resposta e mesmo tempo de uma senha errada).

**Sessões ativas:**
- mostra aparelho e navegador, rede mascarada, último uso e "este aparelho";
- encerra uma sessão ou as outras;
- não alcança sessões de outro cliente (devolve 404).

**Outros:**
- **"Esqueci a senha" concluído** marca o e-mail como verificado.
- **Limite próprio para o fluxo do Google:** `CUSTOMER_GOOGLE_RATE_PER_15MIN`, padrão 40 por IP.
- **Configuração errada impede a API de subir:** só o ID sem o segredo (ou o contrário), ou o provedor simulado em produção.
- **E-mails ao cliente:** "Conta Google conectada", "desconectada", "Senha criada" e o código de vínculo.

### Painel (Gestão)

- No detalhe da conta do cliente:
  - "E-mail: verificado";
  - "Acesso: e-mail e senha · Google (e-mail)";
  - telefone vazio aparece como "telefone não informado".
- 11 eventos novos na auditoria (conectou/desconectou o Google, código enviado, retorno recusado, criou senha, encerrou sessões…).

### Site — Área do Cliente

- **Tela inicial (`/conta/entrar`):**
  - logo, boas-vindas e **Entrar com Google**;
  - "Entrar com e-mail e senha";
  - "Recuperar acesso";
  - Política de Privacidade e Termos de Uso;
  - avisos da volta do Google (cancelado, expirado, erro, bloqueada).
- **Cadastro:** também tem "Criar conta com Google".
- **`/conta/google/concluir`:** foto, nome e e-mail do Google, explicação curta e aceite dos termos.
- **`/conta/google/vincular`:** senha da conta ou código por e-mail, com tentativas restantes.
- **O bilhete do Google** vem depois do `#` (não vai a servidores nem a logs) e sai da barra de endereço.
- **Menu lateral, com um endereço para cada seção:**
  1. Visão geral (`/conta`)
  2. Meu perfil (`/conta/perfil`)
  3. Minhas plataformas
  4. Minhas assinaturas
  5. Meus pagamentos
  6. Minhas mensagens
  7. Suporte
  8. Configurações
  9. Sair
- **Endereços antigos (`/conta?aba=…`)** levam para a seção nova.
- **Página pedida sem sessão:** depois de entrar, inclusive pelo Google, você volta para ela.
- **Visão geral:**
  - saudação pelo horário, foto do Google (ou iniciais) e nome;
  - selos "E-mail verificado", "Google conectado" e "Cliente desde";
  - 4 indicadores animados: plataformas, assinaturas, mensagens não lidas, chamados abertos;
  - últimas 3 conversas, que abrem direto em `/mensagens`;
  - atalhos rápidos;
  - aviso de telefone faltando e de assinatura pendente.
- **Meu perfil:**
  - dados com e-mail verificado;
  - CPF uma vez só (pede a senha apenas se a conta tiver senha);
  - "Como você entra".
- **Configurações:**
  - **Aparência:** tema e fundo da Fase 2;
  - **Segurança:** criar ou trocar senha, conectar, trocar ou desconectar o Google (com confirmação), aparelhos conectados;
  - **Comunicações:** WhatsApp, que saiu de Suporte.
- **Minhas mensagens e Suporte** são as duas partes do antigo "Atendimento", agora separadas.
- **"Continuar conversa"** agora abre a conversa do contato certo em `/mensagens`. Antes, toda conversa voltava como "geral".
- **Correção de privacidade (vinda da Fase 3):**
  - **antes:** "Sair" apagava só a conversa geral deste navegador;
  - **agora:** apaga também as conversas diretas;
  - assim, a próxima pessoa no mesmo computador não vê as conversas da conta.

**Por que um ícone neutro no botão do Google:** usei um ícone neutro ("G" no gradiente da marca) em vez de redesenhar o logo do Google. Se quiser o selo oficial, o arquivo está no material de marca do próprio Google ("Sign in with Google branding") e entra no lugar de `MarcaGoogle` em `src/conta/Google.jsx`.

## Testes executados (todos nesta fase)

| Verificação | Resultado |
|---|---|
| API: suíte completa, com o novo `tests/63` (10 testes do Google com o provedor simulado) | **663/663** |
| `tests/63` cobre: | |
| • início só da origem do site; PKCE, state, nonce e cookie HttpOnly; segredo nunca no navegador | OK |
| • conta nova com aceite dos termos e sem duplicar | OK |
| • retorno sem o cookie / repetido / de outro fluxo / cancelado | OK |
| • ID token com público, emissor, nonce, assinatura ou validade errados, ou e-mail não verificado: nada é criado | OK |
| • vínculo com senha (tentativas) e com código por e-mail (reenvio, 5 erros invalidam) | OK |
| • conta só com Google: criar senha, só então desligar | OK |
| • ligar em Configurações: Google de outra conta é recusado | OK |
| • conta bloqueada; sessões de outro cliente não são alcançadas | OK |
| Painel: vitest | **211/211** |
| Painel: build | OK |
| Site: build + SSR + prerender | OK (13 páginas) |
| **Navegador** (Google simulado de ponta a ponta): tela inicial, cancelar, conta nova, termos, visão geral, as 8 seções do menu, endereço antigo, perfil, criar senha, sessões, desconectar e reconectar o Google, sair limpa as conversas, voltar para a página pedida, vínculo com senha errada e certa, Google entra direto na próxima vez, 1920/1366/820/390/360 nos dois temas (sem rolagem lateral, menu do celular) | **59/59** |
| Navegador sem credenciais do Google: botão desativado com aviso; início recusado (503); retorno leva a um aviso | OK |

**Três defeitos encontrados nos testes e corrigidos antes da entrega:**

1. O bilhete do Google sumia antes de ser lido quando a página recarregava a renderização.
2. "Sair" guardava a página atual como destino do próximo login.
3. O aviso "Conta Google conectada" se perdia num redirecionamento.

**Ajustes em testes e código antigos:**
- O teste antigo que confere a lista exata de campos do perfil do cliente foi atualizado com os campos novos. Ele agora também confere que nada interno aparece (hash da senha, identificador do Google, vínculo interno).
- Corrigi uma propriedade sem uso que tinha ficado na página `/mensagens` da Fase 3.

**Banco local restaurado depois dos testes:** contas, fluxos e avisos de teste removidos (43 conversas, 0 contas Google).

**Capturas de tela:** pasta `v7f4/`.

## PARCIAL

- **Google em produção:** pronto e testado com o Google simulado. **Não declaro concluído com o Google real** antes do teste com as suas credenciais (passo 4 do guia).

## PENDENTE

- **Você:** criar o ID do cliente OAuth no Google Cloud (guia anexo) e me passar quando quiser ligar. As variáveis entram no Render só com a sua autorização.
- **Fase 5:** Meus orçamentos e Meus projetos (o menu já avisa que chegam na próxima atualização) e plataformas exclusivas.
- **Fases 6 a 8.**

## Para publicar (somente com sua autorização)

1. API: `node scripts/migrate-prod.js`, que inclui `20261215300000_v7_direct_chat` e `20261216100000_v7_customer_google`, além das anteriores ainda não aplicadas.
2. Publicar a API (Render), o painel (Vercel) e o site (Vercel).
3. Variáveis novas: **opcionais** (`CUSTOMER_GOOGLE_CLIENT_ID`, `CUSTOMER_GOOGLE_CLIENT_SECRET`). Sem elas, tudo funciona com e-mail e senha.
