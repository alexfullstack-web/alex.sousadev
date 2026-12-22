# ALEX SOUSA TECH V7.0.0 — Fase 6: notificações e sincronização final

Data: 16/12/2026 · Pacotes: `alex-sousa-tech-gestao-v7-f6.zip`, `alex.sousadev-v7-f6.zip`, `v7-f6-capturas.zip`

Nada foi publicado e nenhuma variável de produção foi alterada.

## Resumo

| Item | Situação |
|---|---|
| Notificações reais na Área do Cliente (sino, contador, aviso flutuante, página própria) | CONCLUÍDO |
| Tempo real (SSE) com reconexão automática | CONCLUÍDO |
| Orçamentos, pedidos, projetos, plataformas, assinaturas, pagamentos e mensagens geram notificação | CONCLUÍDO |
| Aviso manual da equipe pelo painel, com histórico do que o cliente recebeu | CONCLUÍDO |
| Isolamento entre clientes (IDOR, origem, sessão) | CONCLUÍDO |
| Sincronização painel → site (liberações e respostas chegam na hora) | CONCLUÍDO |
| Publicação em produção | PENDENTE (aguarda sua autorização) |
| Login com Google em produção | PENDENTE (aguarda credenciais, como na Fase 4) |

## Como funciona

- **Verificador central.** A cada `CUSTOMER_NOTIFY_INTERVAL_SECONDS` (padrão 10 s), o servidor procura o que mudou desde a última passada: orçamentos, pedidos, projetos, plataformas, assinaturas, pagamentos e mensagens. Cada notificação tem uma chave única no banco, então o mesmo evento nunca vira duas notificações, mesmo com reinícios ou várias passadas.
- **Na hora, sem esperar o verificador:**
  - avisos da equipe;
  - acesso a plataforma liberado ou removido no painel;
  - resposta de atendente no chat (texto ou imagem).
- **O cliente só vê o que é dele, no texto dele:**
  - o status aparece como o cliente o conhece ("Em negociação", "Recusado"...);
  - nunca aparecem anotações internas, motivo interno de bloqueio nem rascunho não aprovado.
- **Mensagens:**
  - uma notificação por conversa, atualizada a cada nova mensagem (não enche o sino);
  - abrir a conversa marca a notificação como lida.
- **Links:** só aceitam caminhos do próprio site. Link externo é recusado (400), inclusive no aviso da equipe.
- **Limpeza automática:**
  - lidas com mais de 180 dias são apagadas;
  - cada cliente guarda no máximo 300 notificações.

## O que mudou

### Backend (`alex-sousa-tech-gestao-v7-f6.zip`)

- **Migration** `20261216300000_v7_customer_notifications`:
  - cria as tabelas `customer_notifications` e `customer_notification_cursors`;
  - só cria, não altera nem apaga nada; tem `down.sql`;
  - registrada em `scripts/migrate-prod.js`;
  - testada em ida, volta e ida de novo.
- **Novos arquivos:**
  - `src/modules/customers/notifications.js` (criar, listar, contar, marcar como lida, aviso da equipe, limpeza);
  - `src/modules/customers/notifyScan.js` (verificador).
- **Rotas do cliente:**
  - `GET /me/notifications`
  - `GET /me/notifications/count`
  - `POST /me/notifications/:id/read`
  - `POST /me/notifications/read-all`
  - `GET /me/notifications/stream` (tempo real; no máximo 5 conexões por conta)
- **Rotas do painel:**
  - `GET /customers/:id/notifications`
  - `POST /customers/:id/notices` (registrado na auditoria como "Recebeu um aviso da equipe")
- **Avisos imediatos:** liberar ou remover acesso e responder no chat disparam o verificador na hora.
- **Nova variável:** `CUSTOMER_NOTIFY_INTERVAL_SECONDS` (opcional, padrão 10; 0 desliga), documentada no `.env.example`.
- **Testes novos:** `tests/65-v7-f6-notificacoes.test.js` (8 testes).

### Painel

- Nova seção **"Notificações do cliente"** na ficha da conta do cliente:
  - lista o que ele recebeu, com lida/não lida e quem enviou;
  - botão **"Enviar aviso"** (título, mensagem e destino dentro do site).

### Site (`alex.sousadev-v7-f6.zip`)

- **Sino no topo da Área do Cliente:**
  - contador animado e lista das recentes;
  - "Marcar todas como lidas" e "Ver todas";
  - a aba do navegador mostra o número de não lidas, por exemplo "(2) Visão geral".
- **Aviso flutuante** quando chega algo novo: fica 7 s, abre o destino ao clicar e aparece acima do botão do chat.
- **Página `/conta/notificacoes`:** filtro Todas/Não lidas e botão "carregar mais".
- **Visão geral:** coluna com as notificações recentes.
- **Reconexão:** se a conexão cair, o site reconecta sozinho, esperando de 5 s até 60 s entre tentativas. Enquanto estiver desconectado, atualiza o contador a cada 60 s.

## Testes executados (todos nesta fase, nesta máquina)

| Teste | Resultado |
|---|---|
| API completa (`npm test`) | **680/680** (inclui os 8 novos da Fase 6) |
| Painel: vitest | **211/211** |
| Painel: build | OK |
| Site: build + prerender | OK (13 páginas) |
| Navegador real, ponta a ponta (`v7f6.mjs`) | **29/29** |
| Lint backend | limpo |

Cenários de navegador verificados com duas contas (Ana e Bruno):

1. Aviso da equipe chega em tempo real (88–457 ms), com contador e título da aba.
2. Orçamento novo notificado pelo verificador (cerca de 3 s com intervalo de 3 s).
3. Plataforma exclusiva liberada no painel aparece no cliente em menos de 1 s.
4. Clicar na notificação abre o destino e marca como lida. "Marcar todas" zera o contador.
5. Filtro Não lidas e página completa funcionam.
6. Mensagem nova da Giovana notificada.
7. Bruno não recebe nada da Ana: sino vazio, nenhum aviso.
8. A API foi derrubada e reiniciada; o site reconectou sozinho e recebeu o aviso seguinte.
9. Aviso enviado pela tela do painel chegou ao cliente, e o painel mostra o autor.
10. Em 390, 360 e 1366 px, tema escuro e claro, o sino fica dentro da tela e não há rolagem lateral.
11. O aviso flutuante fica inteiro na tela e acima do botão do chat, no computador e no celular.
12. Console sem erros.

### Problemas encontrados e corrigidos nesta fase

- **O aviso flutuante não aparecia.** Ele ficava preso ao painel (um elemento acima dele usa efeito de vidro), abaixo da área visível. Agora é desenhado direto na página e foi conferido dentro da tela.
- **Aviso e botão do chat no mesmo canto.** O aviso subiu para ficar acima do botão.
- **Fundo do sino transparente demais** sobre os cartões. Agora é quase opaco nos dois temas.
- **Erros repetidos no log do banco** em notificações duplicadas. A gravação passou a ignorar duplicatas sem gerar erro.

## Observações para a publicação

- **Render (plano gratuito):**
  - quando o servidor dorme, o verificador para junto;
  - ao acordar, ele recupera o que mudou no intervalo (usa o ponto salvo no banco), então nada se perde, só atrasa;
  - o tempo real só funciona com o servidor acordado.
- **Ordem da publicação:**
  1. rodar `migrate-prod.js` (aplica a migration nova);
  2. publicar a API;
  3. publicar o site e o painel.
- **Primeira execução:** o verificador só grava o ponto de partida. Eventos antigos **não** viram notificação em massa para os clientes.
- **Banco de desenvolvimento:** limpo após os testes (sem contas, plataformas, notificações ou auditoria da Fase 6; 43 conversas, como antes).

## Próxima fase

**Fase 7 — testes:**
- os 12 testes de segurança com dois clientes;
- responsividade em 1920/1440/1366/tablet/390/360;
- builds finais.
