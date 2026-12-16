# ALEX SOUSA TECH V7.0.0 — Fase 5: orçamentos, projetos e plataformas exclusivas

Data: 16/12/2026
Pacotes: `alex-sousa-tech-gestao-v7-f5.zip` (API + painel) e `alex.sousadev-v7-f5.zip` (site)
Nada foi publicado. Nenhuma variável de produção foi alterada. Nenhuma dependência nova. Esta fase não precisa de variável nova.

## Resumo

A Área do Cliente ganhou **Meus orçamentos**, **Meus projetos** e a nova **Minhas plataformas** (catálogo + exclusivas).

Tudo vem da API e é calculado a partir da **sessão**, nunca de um id enviado pelo site. Os status são traduzidos no servidor a partir do funil real, e o site não inventa valor, status ou link.

O menu do cliente agora tem as **11 seções** do documento V7:
1. Visão geral
2. Meu perfil
3. Meus orçamentos
4. Meus projetos
5. Minhas plataformas
6. Minhas assinaturas
7. Meus pagamentos
8. Minhas mensagens
9. Suporte
10. Configurações
11. Sair

## CONCLUÍDO

### Banco (migração `20261216200000_v7_quotes_platforms`, incremental, com `down.sql`)

- **`platforms` ganha:**
  - `visibility` (CATALOG/EXCLUSIVE);
  - `owner_customer_id` (cliente dono);
  - `logo_file_id` (logo guardado no banco);
  - `access_type`, `kind`, `available_at`;
  - estado `DEVELOPMENT`.
- **As plataformas atuais continuam no catálogo, sem mudança.**
- **Tabelas novas:**
  - `customer_request_links`: um pedido pertence a uma conta só;
  - `customer_request_claims`: código de vínculo, de uso único e com tentativas limitadas.
- **Testes da migração:** aplicada 2× (idempotente), revertida e aplicada de novo nos dois bancos locais.
- **Limite da reversão:** o PostgreSQL não remove valor de enum. Por isso a reversão passa as plataformas "em desenvolvimento" para "desativada" e mantém o valor sem uso, o que é inofensivo e está documentado no `down.sql`.

### API — orçamentos e projetos do cliente

**O que cada conta vê:**
- orçamentos e projetos do **cadastro de cliente vinculado à conta** (vínculo aprovado no painel);
- pedidos (SOL) com o e-mail da conta, **só com o e-mail verificado** (Google, código ou "esqueci a senha");
- pedidos antigos ligados por **código enviado ao e-mail informado no pedido**.

**O que não aparece:**
- **Rascunhos da Giovana ainda não aprovados por você.**
- **Pedido ligado a outra conta.**

**Rotas:**

| Rota | Função |
|---|---|
| `GET /customer/me/quotes` | lista + resumo |
| `GET /customer/me/quotes/:tipo/:id` | detalhe |
| `POST /customer/me/quotes/claim` e `/claim/confirm` | ligar um pedido antigo |
| `GET /customer/me/projects` | projetos da conta |
| `GET /customer/me/documents/:id` | documento do cliente |

**Status (traduzido no servidor):** Recebido, Em análise, Aguardando informações, Em negociação, Aprovado, Recusado, Em desenvolvimento (orçamento aprovado com projeto em andamento), Concluído, Vencido e Cancelado.

**Histórico:** só os momentos e as mudanças de status. **O texto das anotações internas nunca sai** (testado com uma anotação "interna" no evento).

**Detalhe do orçamento:**
- valor dos serviços, desconto, total, forma de pagamento e parcelas;
- validade e entrega prevista;
- observações (as mesmas que já saem no documento do cliente);
- projeto com andamento;
- último documento **do cliente**. O "relatório da empresa" nunca aparece.

**Projetos:** nome, serviço, situação, início, entrega, andamento (etapas concluídas, sem os títulos internos) e relatório do cliente. As notas internas e o valor de contrato não saem.

**Ligar pedido antigo:**
- a resposta é **igual exista ou não o protocolo**, então ninguém descobre pedidos de outras pessoas;
- o código vai ao e-mail **do pedido** e vale 15 minutos;
- 5 tentativas;
- até 5 pedidos de vínculo por hora por conta;
- o bilhete de uma conta não serve para outra;
- um pedido já ligado a outra conta não recebe código.

### API — plataformas exclusivas

- **A regra central de acesso (`resolveAccess`) continua sendo a única fonte da verdade.**
  - Ela agora considera as exclusivas: a plataforma de outro cliente **nem aparece** (nome, endereço e logo).
  - Estados reais: Liberada, Em desenvolvimento, Suspensa, Expirada e Aguardando liberação.
- **O endereço só sai quando o servidor confirma o acesso.**
  - **Correção:** antes, a API enviava o endereço de **todas** as plataformas a qualquer cliente logado.
- **O motivo interno de uma suspensão não sai.**
- **Exclusivas ficam de fora de:**
  - planos (recusado pela API);
  - catálogo público do site;
  - respostas da Mariana.
- **Logo:**
  - JPG, PNG ou WebP, regravado sem metadados (WebP 256×256);
  - servido por `/api/v1/public/platform-logos/:id` **só se o arquivo for logo de plataforma**. Outro arquivo do banco dá 404 (testado).

### Painel

- **Assinaturas → Plataformas:**
  - colunas: Tipo (Catálogo / Exclusiva + cliente), logo, situação "Em desenvolvimento" e liberações em vigor;
  - formulário com tipo, cliente (busca por nome ou e-mail), categoria, tipo de acesso, data de disponibilização e situação.
- **Página nova da plataforma (`/assinaturas/plataformas/:id`):**
  - dados e logo (enviar, trocar, remover);
  - **Acessos:** liberar com validade, suspender, remover, com autor e datas;
  - **Histórico de alterações** (auditoria): cadastro, dados alterados (quais campos), logo, liberação, suspensão e remoção.
- **Rótulos novos dos eventos de vínculo de pedido** no histórico da conta do cliente.

### Site — Área do Cliente

- **Meus orçamentos (`/conta/orcamentos`):**
  - cartões com código, status, serviço, data e valor ("Valor a definir" quando ainda não há);
  - busca e filtros (Em andamento / Aprovados / Encerrados);
  - "Solicitar orçamento";
  - bloco **Ligar um pedido antigo** (protocolo → código).
- **Detalhe (`/conta/orcamentos/orcamento/:id` ou `/pedido/:id`):**
  - valores, parcelas, linha do tempo e projeto;
  - **Tirar dúvida com a Giovana** e **Falar com a equipe**: abrem `/mensagens` com o assunto já escrito ("Tenho uma dúvida sobre o orçamento ORC-…");
  - **Ver documento.**
- **Documento (`/conta/documentos/:id`):** o relatório do cliente numa folha clara, com **Imprimir ou salvar PDF**. Na impressão saem só a folha, sem menu, fundo ou chat (testado).
- **Meus projetos:** cartão com barra de andamento animada, datas, relatório e "Falar com a equipe".
- **Minhas plataformas:**
  - dividida em "Desenvolvidas para você" e "Por assinatura";
  - cada cartão tem logo, categoria, situação, data de disponibilização, tipo de acesso, validade e endereço, e **Acessar plataforma** só quando liberada.
- **Visão geral:** indicadores de orçamentos em andamento, projetos ativos, plataformas, assinaturas e mensagens não lidas.

## Testes executados (todos nesta fase)

| Verificação | Resultado |
|---|---|
| API: suíte completa, com o novo `tests/64` (9 testes, dois clientes) | **672/672** |
| `tests/64` cobre: | |
| • cada cliente vê só os seus orçamentos; rascunho não aprovado e pedido de e-mail não verificado ficam fora | OK |
| • IDOR: orçamento, pedido e documento de outro cliente → 404, igual a um id inexistente | OK |
| • histórico sem anotação interna; documento da empresa nunca | OK |
| • projetos só do próprio cadastro, sem notas internas | OK |
| • vínculo de pedido antigo: mesma resposta, código no e-mail do pedido, bilhete de outra conta recusado, uso único, pedido já ligado não recebe código | OK |
| • exclusivas: outro cliente não vê; endereço só liberado; vencida, suspensa (sem motivo interno) e em desenvolvimento; fora de planos e do catálogo público | OK |
| • logo servido só se for logo de plataforma; histórico e acessos no detalhe do painel | OK |
| Painel: vitest | **211/211** |
| Painel: build | OK |
| Site: build + SSR + prerender | OK (13 páginas) |
| **Navegador** (dois clientes + painel), com dados reais no banco local e e-mail simulado: 11 seções do menu, indicadores, lista, filtros, busca, detalhe, documento e impressão, dúvida com a Giovana com o assunto escrito, ligar pedido antigo (código errado recusado, certo liga), projetos, plataformas (liberada com logo, em desenvolvimento sem endereço), Bruno não vê nada da Ana (orçamento, documento e plataforma por endereço direto), painel (lista, detalhe, suspender → o cliente vê "Suspensa" na hora, sem endereço), 1920/1366/820/390/360 nos dois temas sem rolagem lateral, console limpo | **68/68** |

**Ajustes feitos durante os testes:**
- **Corrigido (código):** uma função auxiliar mudou de arquivo e uma importação ficou faltando, o que dava erro 500 na lista de plataformas. O teste pegou e corrigi.
- **Ajustes visuais:** nome da plataforma espremido ao lado do selo e motivo do acesso grudado no autor, no painel.
- **Expectativas de teste corrigidas (o código estava certo):**
  - o pedido de um e-mail não verificado não aparece, como deve ser;
  - o leitor do código do e-mail no teste pegava o número do protocolo.

**Banco local restaurado depois dos testes:** contas, cadastros, orçamentos, projetos, pedidos, documentos, plataformas, logos, vínculos e registros de teste removidos (43 conversas, como antes).

**Capturas de tela:** pasta `v7f5/`.

## PARCIAL

- **Google em produção** (da Fase 4): continua aguardando as suas credenciais.

## PENDENTE

- **Fase 6:** notificações do cliente (orçamento mudou, plataforma liberada ou suspensa, mensagem nova, assinatura, pagamento, aviso da equipe) e sincronização final.
- **Fases 7 e 8:** a bateria dos 12 testes de segurança, responsividade completa e a entrega.

## Para publicar (somente com sua autorização)

1. API: `node scripts/migrate-prod.js`, que inclui as três migrações V7 (`v7_direct_chat`, `v7_customer_google`, `v7_quotes_platforms`) e as anteriores ainda não aplicadas.
2. Publicar a API (Render), o painel (Vercel) e o site (Vercel).
3. **Depois de publicar, cadastre no painel:**
   - as plataformas exclusivas de cada cliente (tipo "Exclusiva", cliente, logo, endereço);
   - a liberação de cada uma.

   Até lá, nenhuma plataforma exclusiva aparece para os clientes.
