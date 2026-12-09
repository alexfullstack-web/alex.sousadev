# Chat 3.0 — C2: Chat novo no site

Data: 09/12/2026. Plataforma alterada: **site oficial** (alex.sousadev). Gestão e Central não mudaram nesta fase. O servidor já estava pronto desde a C1.

O mesmo chat aparece na página **/suporte**, no **botão flutuante** de todas as páginas e na **Área do Cliente** ("Continuar conversa" abre nele).

## Resumo

| Pedido do documento | Como ficou | Status |
|---|---|---|
| Janela moderna, balões | Visual de app de mensagens nas cores da marca: cliente à direita (degradê azul → verde), Mariana e equipe à esquerda | **CONCLUÍDO** |
| Avatar ao lado das mensagens | Foto na primeira mensagem de cada sequência. Mensagens da mesma pessoa em até 5 min ficam agrupadas | **CONCLUÍDO** |
| Horário de cada mensagem | Hora no balão; a data completa aparece ao passar o mouse | **CONCLUÍDO** |
| Enviada / entregue / lida | ✓ enviada, ✓✓ entregue, ✓✓ azul lida, só com confirmação real do servidor. Com a janela fechada, a mensagem da equipe conta como **entregue**, não como lida. Ela só vira lida quando o cliente abre o chat | **CONCLUÍDO** |
| Separação por data | "Hoje", "Ontem" e a data | **CONCLUÍDO** |
| Rolagem automática | Rola até a mensagem nova e até o indicador de digitação | **CONCLUÍDO** |
| Histórico | Fica salvo neste navegador. Ao recarregar a página, a conversa volta inteira (testado: 10 mensagens antes e 10 depois) | **CONCLUÍDO** |
| Campo de digitação moderno | Cresce com o texto (até cerca de 6 linhas). Botão de imagem e botão de enviar redondos | **CONCLUÍDO** |
| Enter envia, Shift + Enter quebra linha | Funciona. A quebra de linha aparece no balão | **CONCLUÍDO** |
| Animações suaves | Entrada dos balões e pontos pulsando. Respeitam "Animações" desligado no rodapé e o "reduzir movimento" do aparelho | **CONCLUÍDO** |
| Celular e computador | Testado em 1440 px e 390 px, sem rolagem lateral. No celular o campo usa fonte de 16 px, para o iPhone não dar zoom | **CONCLUÍDO** |
| Perfil da Mariana | Foto (ou o avatar padrão), nome, "Assistente oficial" com selo e status com ponto (online, pausada, indisponível). Aparece no cabeçalho, nas mensagens dela, na tela de boas-vindas e no cartão da página /suporte | **CONCLUÍDO** |
| Troca de foto atualiza todos os chats | A foto muda na hora em todos os chats abertos, inclusive nas mensagens antigas | **CONCLUÍDO** |
| "Mariana está pensando… / preparando sua resposta…" | Três pontos pulsando com a foto dela. Mostra só estados reais e some quando a resposta chega, em caso de erro ou depois de um tempo máximo | **CONCLUÍDO** |
| Perfil do atendente | Foto (ou as iniciais), nome, função, selo "Atendimento humano" / "Equipe". Cabeçalho: "Alex Sousa · Suporte técnico · Alex Sousa Tech" | **CONCLUÍDO** |
| "Você está conversando com …, da equipe Alex Sousa Tech." | Aparece em destaque, com a foto do atendente | **CONCLUÍDO** |
| Mariana e humano não se confundem | Selo, cor do balão (azul × verde) e nome diferentes | **CONCLUÍDO** |
| Indicador do atendente | "Alex Sousa está digitando…" com a foto dele. Some quando a mensagem chega | **CONCLUÍDO** |
| Transferência | "Falar com uma pessoa" (ou "Deixar recado", com a equipe fora). O cabeçalho mostra "Aguardando a equipe · 2º na fila" e depois o atendente. A Mariana continua disponível na fila | **CONCLUÍDO** |
| Envio de imagens | Ver detalhe abaixo | **CONCLUÍDO** |
| Visualizar imagem | Clique abre a imagem ampliada. Esc, o ✕ ou um clique fora fecham | **CONCLUÍDO** |
| Copiar mensagem | Botão no balão (aparece ao passar o mouse; no celular fica sempre visível, discreto) | **CONCLUÍDO** |
| Estado da conexão | Ver detalhe abaixo | **CONCLUÍDO** |
| Notificação de mensagens novas | Com a janela fechada: contador no botão flutuante, prévia da mensagem (some em 8 s) e "(1)" no título da aba. Tudo some ao abrir | **CONCLUÍDO** |
| Encerrar conversa | "Encerrar conversa" pede confirmação. Escrever de novo reabre | **CONCLUÍDO** |
| Solicitar atendimento humano | Botão "Falar com uma pessoa" | **CONCLUÍDO** |
| Não copiar a identidade do WhatsApp | Só a experiência de conversa. Cores, ícones e selos são da Alex Sousa Tech, e o link "Prefere WhatsApp?" continua | **CONCLUÍDO** |

### Detalhe dos itens

**Envio de imagens**
- Botão de imagem com prévia antes de enviar e legenda opcional.
- O próprio navegador já recusa formato errado ou arquivo acima de 5 MB. O servidor confere de novo.

**Estado da conexão**
- O cabeçalho mostra "Ao vivo", "Conectando…", "Reconectando…" ou "Sem internet".
- Quando a conexão cai, o chat tenta reconectar sozinho (em 2 s, 5 s, 10 s e depois a cada 30 s) e, enquanto isso, consulta o servidor a cada 6 s.
- Quando a internet volta, ele reconecta na hora e busca o que chegou.

## Arquivos

- `src/suporte/ChatSuporte.jsx`: o chat novo. Os formulários de início e de contato foram mantidos.
- `src/suporte/Perfil.jsx` (novo): foto, iniciais e selos.
- `src/suporte/ChatFlutuante.jsx`: contador, prévia e título da aba. O chat sabe se está à vista.
- `src/suporte/Suporte.jsx`: cartão da Mariana com a foto e o selo.
- `src/lib/suporte.js`: chamadas novas (digitando, entregue, imagem, encerrar) e endereço das fotos.
- `src/styles/conversa.css` (novo): visual da conversa.
- `src/styles/suporte.css`: saíram as regras do chat antigo que não são mais usadas.
- `src/styles/layout.css`: contador e prévia do botão flutuante.

## Testes (Chrome, com a API e a IA de teste rodando de verdade)

| # | O quê | Resultado |
|---|---|---|
| 1 | Tela inicial: foto da Mariana na boas-vindas e no cartão da página | ✅ |
| 2 | Pergunta que usa a IA (resposta em 3 s): "Mariana está pensando…" e depois "…está preparando sua resposta…", no balão e no cabeçalho | ✅ |
| 3 | O indicador some quando a resposta chega | ✅ |
| 4 | Selo "Oficial" nas mensagens dela; separador "Hoje" | ✅ |
| 5 | Shift + Enter: a mensagem chegou com as duas linhas | ✅ |
| 6 | "Falar com uma pessoa": cabeçalho "Aguardando a equipe" | ✅ |
| 7 | Atendente digitando: "Alex Sousa está digitando…"; some ao chegar a mensagem | ✅ |
| 8 | Apresentação "Você está conversando com Alex Sousa (Suporte técnico)…", balão verde com selo "Equipe" e função | ✅ |
| 9 | Enviada → Entregue → Lida, conforme a equipe recebe e abre | ✅ |
| 10 | Mensagem da equipe: entregue e lida confirmadas no painel | ✅ |
| 11 | Imagem: prévia, envio, carregada da API, ampliada (900 px) e fechada com Esc | ✅ |
| 12 | Copiar mensagem (conferido na área de transferência) | ✅ |
| 13 | Recarregar a página: histórico inteiro (10 → 10) e "Ao vivo" | ✅ |
| 14 | Internet desligada: "Sem internet". A equipe mandou uma mensagem nesse meio-tempo; ao voltar, "Ao vivo" e a mensagem apareceu | ✅ |
| 15 | Troca da foto da Mariana pelo painel: a foto mudou no chat aberto, sem recarregar | ✅ |
| 16 | Encerrar conversa com confirmação: "Conversa encerrada" | ✅ |
| 17 | Botão flutuante fechado: contador "1", prévia e título "(1)". A mensagem ficou **entregue, não lida**; ao abrir o chat, virou lida e o contador sumiu | ✅ |
| 18 | Celular (390 px), página /suporte e janela flutuante: sem rolagem lateral | ✅ |
| 19 | Build do site: 11 páginas pré-renderizadas | ✅ |

No console aparece um 401 de `/customer/auth/refresh`. É o site verificando se há cliente logado na Área do Cliente, e já existia antes desta fase. Não há erros de JavaScript.

Ficam para a C4, junto com os 14 testes obrigatórios: duas conversas ao mesmo tempo, continuação pela Área do Cliente com cliente logado e o lado do painel (que muda na C3).

## Configurações para publicar

Nenhuma variável nova no site. O servidor precisa estar com a C1 publicada, porque o chat novo usa as rotas dela. Publique a Gestão (C1) **antes** ou junto com o site.

Nada foi publicado.

## Pendências

- **C3:** painel (atendimento em 3 colunas, Perfil e Aparência, Equipe e Atendentes).
- **C4:** os 14 testes obrigatórios e a entrega.
