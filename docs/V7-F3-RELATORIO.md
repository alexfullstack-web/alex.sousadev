# ALEX SOUSA TECH V7.0.0 — Fase 3: Mensagens individuais (`/mensagens`)

Data: 15/12/2026
Pacotes: `alex-sousa-tech-gestao-v7-f3.zip` (API + painel) e `alex.sousadev-v7-f3.zip` (site)
Nada foi publicado em produção. Nenhuma variável de ambiente foi alterada.

## Resumo

O site ganhou a página **/mensagens**, um aplicativo de mensagens com uma conversa própria para cada contato:

- **Mariana** (dúvidas gerais)
- **João Pedro** (reuniões)
- **Giovana** (orçamentos)
- **Davi** (mensagens pelo WhatsApp)
- **Equipe Alex Sousa Tech** (pessoas)

O chat flutuante continua sendo o **atendimento geral** (Mariana + AST Bot), como decidido na Fase 1. A conversa geral também aparece em /mensagens, como "Atendimento geral".

## CONCLUÍDO

### Banco de dados (API)

- **Migração incremental `20261215300000_v7_direct_chat`:**
  - adiciona a coluna `contact_key` em `support_conversations`, com índice parcial;
  - tem `down.sql`;
  - está registrada em `migrate-prod.js`;
  - não é destrutiva: as conversas antigas ficam com `contact_key` nulo e continuam sendo "geral".
- **Testes da migração:** aplicada 2× (idempotente), revertida (`down`) e aplicada de novo, nos bancos de desenvolvimento e de teste.

### Rotas públicas novas (API)

- `GET /contacts`: lista os contatos. Assistentes desligados no painel não aparecem; a Equipe aparece com o status humano real.
- `POST /conversations/summaries`: recebe de 1 a 20 tokens e devolve última mensagem, não lidas, protocolo e situação. Os tokens são do próprio navegador; um token inválido devolve só `missing`, sem expor nada.
- `GET /conversations/current/details`: orçamentos, reunião e chamados ligados à conversa do token.

### Regras de cada conversa (API)

- **Assistente direto:**
  - o contato responde em nome próprio;
  - um assunto de outro contato não é desviado em silêncio: o assistente **oferece** a conversa com quem cuida daquilo, com um botão na mensagem;
  - um pedido de pessoa continua na mesma conversa (fila).
- **Equipe:**
  - a conversa entra direto na fila (`DIRECT_TEAM`), sem robô;
  - "voltar para a assistente" fica bloqueado (409).
- **Conversa geral:** nada mudou. A suíte antiga inteira passa.

### Painel

- Novo filtro **"Contato escolhido"** na Central de atendimento: Todos / Atendimento geral / cada assistente / Equipe.
- Selo "Direta: {nome}" na lista de conversas.
- Novo rótulo do motivo `DIRECT_TEAM`.

### Site — página `/mensagens`

**Desktop, 3 colunas:**

1. **Contatos:**
   - busca e filtros (Todos / Não lidas / Assistentes / Equipe);
   - para cada contato: foto, função, status, última mensagem, horário e contador de não lidas.
2. **Conversa:** o mesmo motor do chat — tempo real, digitando, imagens, entregue/lida, recado.
3. **Informações (recolhível; a preferência fica salva):**
   - perfil do contato;
   - protocolo, situação, quem atende e início;
   - orçamentos, reunião e chamados ligados à conversa;
   - seus dados;
   - outros atendimentos.

**Outros comportamentos:**

- **Telas médias:** as informações abrem por cima da conversa.
- **Celular e tablet em pé:** a página funciona em etapas (lista → conversa → informações), com botões de voltar.
- **Avisos:**
  - mensagem nova em outra conversa mostra um aviso clicável;
  - o título da aba mostra o total de não lidas.
- **Sincronização:**
  - os resumos são atualizados a cada 15 s (só com a aba visível);
  - conversas abertas no chat flutuante ou em outra aba aparecem na hora (eventos `ast:conversas` e `storage`).
- **Cliente conectado:**
  - as conversas da conta, iniciadas em outro aparelho, aparecem na lista;
  - "Continuar a conversa" abre a mesma conversa com o histórico;
  - a posse da conversa é conferida no servidor (rota já existente `/support/conversations/:id/resume`).
- **Acesso e indexação:**
  - item "Mensagens" no menu Atendimento;
  - o ícone de mensagens no cabeçalho agora leva para /mensagens;
  - a página está no sitemap e no prerender (13 páginas).
- **Chat flutuante:** novo botão **"Abrir em Mensagens"**, que continua a mesma conversa na página.
- **Layout:** em /mensagens não aparecem o rodapé nem o chat flutuante (é uma tela de aplicativo).
- **Ajuste encontrado no teste:** na conversa direta com a Equipe, fora do horário, o aviso dizia que "a assistente continua ajudando". Agora diz que a equipe responde ali quando voltar.

## Testes executados (todos nesta fase)

| Verificação | Resultado |
|---|---|
| API: suíte completa, incluindo o novo `tests/62` (13 testes da conversa individual) | **653/653** |
| Painel: vitest | **211/211** |
| Painel: build de produção | OK |
| Site: build + SSR + prerender | OK (13 páginas) |
| Navegador: /mensagens, contatos, conversa direta, oferta, Equipe, sincronização com o chat flutuante, recolher informações, temas claro e escuro em 1920 / 1440 / 1366 / 820 / 390 / 360 (sem rolagem lateral, etapas do celular), console | **46/46** |
| Navegador: cliente conectado em 2 aparelhos (cadastro, conversa com a Giovana, dados nas informações, conversa aparece no outro aparelho, continuar com histórico) | **9/9** |
| Navegador: filtro "Contato escolhido" no painel | OK (envia `contact=EQUIPE`, sem erros) |

**Dois defeitos encontrados nos testes e corrigidos:**

- o botão de recolher as informações ficava escondido no desktop;
- no celular, o nome do contato aparecia duas vezes.

**Observação:** o limite de **8 conversas novas por hora por IP** barrou as repetições do teste automático, o que mostra que a proteção está funcionando. Com 5 contatos, um visitante real fica dentro do limite.

**Banco local restaurado depois dos testes:**

- conversas, mensagens e avisos de teste removidos (de volta a 43 conversas);
- conta de cliente de teste removida;
- contadores de limite zerados.

Capturas de tela: pasta `v7f3/` (lista, conversa e informações em cada largura e tema; cliente em outro aparelho; filtro do painel).

## PARCIAL

- Nenhum item.

## PENDENTE (fases seguintes, conforme o plano)

- Fase 4: nova Área do Cliente + login com Google.
  - Depende de você criar o projeto no Google Cloud e me passar, para configurar no servidor:
    - `CUSTOMER_GOOGLE_CLIENT_ID`
    - `CUSTOMER_GOOGLE_CLIENT_SECRET`
  - Até lá, o botão fica desativado com aviso.
- Fases 5 a 8.

## Para publicar (somente com sua autorização)

1. API: rodar `node scripts/migrate-prod.js`, que inclui a migração `20261215300000_v7_direct_chat` e as anteriores ainda não aplicadas.
2. Publicar a API (Render), o painel (Vercel) e o site (Vercel).
3. Nenhuma variável nova é necessária nesta fase.
