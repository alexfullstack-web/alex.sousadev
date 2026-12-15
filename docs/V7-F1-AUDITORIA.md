# ALEX SOUSA TECH V7.0.0 — Fase 1: auditoria e plano

Data: 15/12/2026

**Base auditada:**
- site `alex.sousadev` v6.0.0, a versão mais recente, que já inclui as Fases 9 e 11 da Central 24h;
- Alex Sousa Tech Gestão, API e painel, até a Fase 11 da Central 24h.

**Escopo desta fase:** só leitura. Nenhum arquivo do sistema foi alterado.

---

## 1. Diagnóstico do que já existe

| Área | Situação atual | O que a v7 pede | Reaproveitar |
|---|---|---|---|
| **Stack do site** | React 19, Vite 8, React Router 7, JavaScript, Lucide 1.88, SSR + pré-renderização (12 páginas), Vercel com CSP e redirecionamentos | Igual | Tudo; nenhuma dependência nova no site |
| **Fundo tecnológico** | `TechBackground.jsx` (canvas com partículas, linhas, pontos de luz, pausa com a aba escondida, modo econômico, respeita "reduzir movimento") | Fundo novo com mais camadas e uma opção minimalista | O motor de partículas e as regras de economia; ganha camadas e o modo minimalista |
| **Temas** | Só escuro. As preferências do visitante (animações, cursor) ficam no navegador (`Efeitos.jsx`) | Claro, escuro, fundo tecnológico e fundo minimalista, sem recarregar e com a escolha salva | `Efeitos.jsx` vira o centro das preferências. **Trabalho grande:** o CSS tem cerca de 7.000 linhas com **529 cores fixas** que precisam virar variáveis para o tema claro funcionar |
| **Menu** | `Header.jsx`: 7 itens, botões "Área do cliente" e "Solicitar orçamento", menu de celular | Menu novo com ícones, animação, página ativa e destaque para a conta e o suporte | `NAV` em `data/empresa.js` |
| **Chat** | `ChatSuporte.jsx` (907 linhas) + `ChatFlutuante.jsx` + página `/suporte`; tempo real (SSE), digitando, imagens, tiques, reconexão (os 14 testes da C4 passaram). **Uma conversa por navegador**, e o AST Bot passa a conversa entre Mariana, João Pedro e Giovana | Página `/mensagens` em 3 colunas, uma **conversa por personagem**, escolha de com quem falar e sincronização com o flutuante, a Área do Cliente e o painel | Todo o motor do chat (mensagens, SSE, imagens, tiques, digitando). As mensagens **já ficam no servidor**; o navegador guarda só o token |
| **Área do Cliente** | `/conta` com cadastro por e-mail, senha e CPF; entrar; recuperar senha; painel com resumo, perfil, assinaturas, plataformas do catálogo, pagamentos e atendimento (conversas e chamados) | Reconstrução: tela de entrada com Google, menu lateral com 11 seções, orçamentos, plataformas exclusivas, mensagens e notificações | Toda a API do cliente (sessão com cookie HttpOnly e renovação, assinaturas, Mercado Pago, pagamentos, atendimento, autorização de WhatsApp) |
| **Login** | E-mail + senha. A conta liga ao cadastro de Clientes por pedido de vínculo via CPF, aprovado no painel (`CustomerLinkRequest`) | **Entrar com Google** (OAuth 2.0 validado no servidor), sem contas duplicadas, com vínculo e desvínculo seguros | A sessão de cliente atual (`CustomerSession`). O Google só cria a sessão do mesmo jeito |
| **Orçamentos do cliente** | **Não existe** na Área do Cliente. Os orçamentos ficam ligados ao Cliente interno; os pedidos (SOL) ficam ligados ao e-mail informado | `/conta/orcamentos` com lista, detalhe, histórico, documento e dúvidas | Orçamentos, documentos PDF do cliente (já sem dados internos), protocolos SOL, funil comercial da Giovana |
| **Plataformas** | Catálogo (`Platform`), planos e assinaturas, e liberação individual com validade, motivo e revogação (`PlatformPermission`), com telas no painel | Plataformas **exclusivas por cliente**, com logo, endereço, tipo de acesso, estados (em desenvolvimento, suspensa, expirada) e histórico | `Platform` + `PlatformPermission` cobrem quase tudo: faltam a visibilidade exclusiva, o logo, o tipo de acesso e o estado "em desenvolvimento" |
| **Notificações do cliente** | **Não existem.** As notificações atuais são só da equipe | Central de notificações do cliente no servidor, com contador e "marcar como lida" | O padrão do módulo de notificações da equipe e o tempo real (SSE) |
| **Segurança** | Sessões com rotação, bloqueio por tentativas, limites persistentes, CSP, isolamento de conversas por token, auditoria; 640 testes na API | Isolamento entre clientes, proteção contra IDOR, CSRF quando cabível, histórico de acesso | Tudo; a v7 segue o mesmo padrão |

**Domínio do painel:** o documento da v7 cita o painel em `https://alexsousatech.com.br`, mas no código e na configuração atual ele está em `https://gestao.alexsousatech.com.br`. Mantenho o atual, a não ser que você diga o contrário.

---

## 2. Arquitetura proposta para a v7

### 2.1 Chat individual por personagem
- Cada conversa ganha um **contato fixo**: Mariana, João Pedro, Giovana, Davi ou Equipe. É um novo campo na conversa; as antigas continuam como "Atendimento geral".
- **Conversa direta** (o cliente escolheu o personagem):
  - o AST Bot não a passa para outro personagem;
  - se o assunto for de outro, o personagem oferece abrir a conversa com ele;
  - as mensagens nunca se misturam;
  - a transferência para um humano continua na mesma conversa, com todo o histórico.
- **Navegador:** guarda um token por conversa. Com login, as conversas vêm da conta e aparecem em qualquer aparelho.
- **Página `/mensagens`:**
  - coluna 1: contatos, com foto, função, status, última mensagem e não lidas, mais busca e filtro;
  - coluna 2: a conversa, com o motor atual;
  - coluna 3: informações, que pode ser recolhida;
  - no celular, vira navegação em etapas.
- **Chat flutuante:** continua e ganha o atalho "Abrir em Mensagens".
- **Painel:** a Central de Atendimento mostra com quem é cada conversa, com filtro por contato.
- **Novos personagens:** saem do cadastro de assistentes que já existe, sem mexer no chat.

### 2.2 Login com Google (no Gestão)
- **Fluxo pelo servidor:** código de autorização com PKCE e `state`.
  1. `GET /api/v1/customer/auth/google/start` redireciona para o Google.
  2. O Google volta para `/api/v1/customer/auth/google/callback`.
  3. A API troca o código, **valida o ID token** (assinatura, emissor, público, validade e `email_verified`) e cria a sessão com o cookie HttpOnly atual.
  4. A API redireciona para `/conta`.
- O segredo fica só na API. O site não carrega script do Google, então a CSP não muda.
- **Identidade:**
  - nova tabela `customer_identities` (provedor + `sub` do Google, único);
  - Google novo com e-mail de uma conta existente: **não vincula sozinho**. Pede a senha da conta ou um código enviado ao e-mail, e só então vincula; assim não nascem contas duplicadas;
  - desvincular só se a conta tiver outro jeito de entrar.
- **Conta nova pelo Google:** precisa aceitar os termos. O telefone e o CPF continuam sendo pedidos só quando necessários (cobrança e vínculo).

### 2.3 Orçamentos do cliente
O que o cliente vê:
- os **orçamentos do Cliente interno vinculado à conta** (vínculo já aprovado no painel);
- os **pedidos SOL do mesmo e-mail**, só se o e-mail estiver verificado (Google com `email_verified` ou código enviado por e-mail).

Pedido antigo de outro e-mail: o cliente informa o protocolo e confirma por código enviado ao contato do pedido.

- O status mostrado vem do servidor, a partir do funil real (sem status inventado). O mapa de status pedido na v7 é traduzido no servidor.
- O documento é o PDF do cliente que já existe. Dúvidas e "conversar com a equipe" abrem a conversa da Giovana ligada ao orçamento.
- Toda consulta filtra pela conta da sessão. **Nunca pelo id enviado pelo navegador** (proteção contra IDOR).

### 2.4 Plataformas exclusivas
Ampliar `Platform` (sem tabela paralela):
- `visibility`: catálogo ou exclusiva;
- `logo`;
- `accessType`;
- novo estado `DEVELOPMENT`.

O acesso de cada cliente continua em `PlatformPermission`, que já tem validade, motivo, revogação e autor. A API do cliente:
- devolve só as plataformas com liberação válida para a conta da sessão;
- mostra o endereço **só quando o acesso está liberado**;
- mostra suspensa, expirada e em desenvolvimento como estão.

No painel, a tela de Plataformas ganha o tipo "Exclusiva", o logo, a vinculação ao cliente e o histórico, que vem da auditoria.

### 2.5 Notificações do cliente
- Nova tabela `customer_notifications`.
- Eventos: pedido recebido, mudança de status do orçamento, plataforma liberada ou suspensa, mensagem nova, assinatura alterada, pagamento confirmado e aviso da equipe.
- Contador, lista e "marcar como lida", com tempo real pela mesma tecnologia do chat.

### 2.6 Identidade visual
- Tokens de cor para os temas claro e escuro (as 529 cores fixas passam a variáveis).
- Fundo tecnológico com mais camadas, ou fundo minimalista.
- Menu novo, transições entre páginas e estados de carregamento.
- O CSS e as dependências atuais bastam.

### 2.7 Banco de dados
Migrations incrementais e reversíveis (com `down.sql`). Nenhuma remove dados:
1. `customer_identities` (Google);
2. verificação de e-mail da conta do cliente (`email_verified_at`);
3. contato fixo da conversa;
4. campos novos em `platforms` + estado `DEVELOPMENT`;
5. `customer_notifications`.

---

## 3. Plano por fases (uma por vez, com o seu ok entre elas)

| Fase | Entrega | Onde |
|---|---|---|
| 1 | Esta auditoria | — |
| 2 | Identidade visual: tokens, tema claro e escuro, fundo tecnológico e minimalista, menu novo, transições, responsividade | Site |
| 3 | Chat individual: `/mensagens`, contatos por personagem, conversa direta, sincronização com o flutuante e o painel | Site + API + painel |
| 4 | Nova Área do Cliente: entrada, Google, menu lateral, visão geral, perfil, configurações | Site + API |
| 5 | Orçamentos e plataformas exclusivas, com permissões no servidor e administração no painel | Site + API + painel |
| 6 | Notificações e sincronização final (mensagens, orçamentos, plataformas) | Site + API + painel |
| 7 | Testes: os 12 de segurança pedidos (dois clientes), Google, isolamento, imagens, notificações, responsividade em 1920/1440/1366/tablet/390/360, builds | Todos |
| 8 | Entrega: relatório, rotas, variáveis, OAuth, banco, passos no Render e na Vercel, ZIPs | Todos |

---

## 4. O que depende de você

1. **Credenciais do Google:**
   - um projeto no Google Cloud com a tela de consentimento OAuth configurada;
   - um "ID do cliente OAuth" do tipo Aplicativo da Web, com:
     - origem autorizada: `https://site.alexsousatech.com.br`
     - URI de redirecionamento: `https://api.alexsousatech.com.br/api/v1/customer/auth/google/callback`
   - variáveis novas na API (Render): `CUSTOMER_GOOGLE_CLIENT_ID` e `CUSTOMER_GOOGLE_CLIENT_SECRET`.

   Até elas existirem, o botão do Google aparece desativado com um aviso, e o login por e-mail continua funcionando. Localmente eu testo com um provedor simulado e **não declaro o Google como concluído sem o teste real**.
2. **Central 24h, Fase 12** (preparação da publicação) ainda não foi feita, e nada das Fases 2 a 11 foi publicado.
3. **Render gratuito:** a API dorme sem uso. O login com Google e o chat continuam funcionando, mas a primeira resposta depois de um tempo parado demora.

## 5. Riscos e cuidados
- A v7 mexe no site inteiro. Cada fase sai em um ZIP próprio, e o ponto de restauração é o ZIP da Fase 11, que você já tem.
- O tema claro exige revisar todas as telas; a Fase 2 inclui capturas de cada página nos dois temas.
- A conversa direta muda o comportamento do AST Bot só nas conversas novas com contato escolhido. O chat flutuante continua com o atendimento geral atual, a não ser que você prefira outro comportamento.

---

## 6. Decisões do Alex (15/12/2026)
1. **Ordem:** a V7 começa agora. A preparação da publicação da Central 24h (antiga Fase 12) entra na entrega final da V7 (Fase 8).
2. **Chat:** atendimento geral + conversas diretas.
   - O chat flutuante continua com o atendimento geral (Mariana e AST Bot distribuem).
   - Em `/mensagens`, o cliente também abre conversas diretas com cada personagem.
3. **Humanos:** um contato só, "Equipe Alex Sousa Tech". Quem responde aparece com nome e foto dentro da conversa.
4. **Google:** ainda não há projeto no Google Cloud. A integração fica pronta e segura; o passo a passo para criar o ID do cliente OAuth entra na entrega. Sem as variáveis, o botão aparece desativado com aviso.
