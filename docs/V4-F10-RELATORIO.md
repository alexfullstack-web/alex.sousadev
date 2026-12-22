# Alex Sousa Tech Gestão V4.0 — Fase 10: testes e entrega

Data: 22/12/2026. Inclui as fases que faltavam da V7.0.0: F7 (testes) e F8 (entrega).

Nada foi publicado. Nenhuma variável de produção foi alterada. Não há migration nova nesta fase.

## Situação

| Item | Situação |
|---|---|
| Testes automatizados (API e painel) | **CONCLUÍDO**: API 763/763, painel 270/270 |
| Builds (painel e site com pré-renderização) | **CONCLUÍDO** |
| Verificação de migrations (do zero, desfazer/refazer, esquema, dados preservados) | **CONCLUÍDO** |
| Regressão no navegador de todas as fases da V4 (F3–F9) e da V7 (F2–F6) | **CONCLUÍDO**: todas passando (veja a tabela) |
| Responsividade: 49 telas do painel e 13 páginas do site em 6 larguras | **CONCLUÍDO**: sem rolagem lateral |
| V7 F7: os 12 testes de segurança com dois clientes | **CONCLUÍDO**: novo `tests/74`, 10/10 cenários |
| Defeito encontrado: cliente deslogado ao atingir o limite de acessos | **CONCLUÍDO** (corrigido e testado) |
| Versão V4.0 (painel e API 4.0.0, site 7.0.0) | **CONCLUÍDO** |
| V7 F8 + V4: documento técnico de entrega | **CONCLUÍDO**: `docs/V4-ENTREGA.md` |
| Publicação em produção | **PENDENTE**: aguarda sua autorização |
| Teste do login com Google real e da Mariana com o Gemini real | **PENDENTE**: dependem das credenciais e da publicação (simulados aqui) |

## 1. Defeito encontrado e corrigido: cliente deslogado ao atingir o limite de acessos

**Como apareceu:** na regressão da V7 F4, a cliente era mandada para "Entrar" no meio do teste, com a sessão ainda válida no banco.

**Causa:**
- A Área do Cliente tinha limite de **300 requisições por IP** a cada 15 min.
- A renovação de sessão tinha limite de **120 por IP**, contando também as renovações bem-sucedidas.
- Desde a V4 F8 (status dos Termos) e a V7 F6 (notificações e tempo real), cada página aberta faz cerca de 8 chamadas e uma renovação. O limite chegava em cerca de 37 páginas.
- O site tratava o 429 ("muitas requisições") como "não está logado" e mandava para a tela de entrar.
- Em produção, isso atingiria quem navega rápido e, principalmente, vários clientes atrás do mesmo IP (escritório, operadora móvel).

**Correção:**
- **API, Área do Cliente:** o limite passou a contar **por conta** quando o token é válido (padrão 600 a cada 15 min, variável opcional `CUSTOMER_ACCOUNT_RATE_PER_15MIN`). Sem token válido, conta por IP. Um token forjado não escapa do limite.
- **API, renovação e saída da sessão:** contam só as **tentativas que falham** (120 por IP). Renovações legítimas não gastam o limite; cookies inválidos continuam barrados.
- **Site:** só um 401 de verdade leva para "Entrar". Com 429, sem internet ou servidor fora, aparece "Muitos acessos em pouco tempo…" ou "Sem conexão…", com o botão **Tentar de novo**, e a sessão é mantida.
- O limite geral por IP da API (`API_RATE_LIMIT_PER_15MIN`) continua valendo para tudo. Não alterei; deixei uma recomendação para conferir o valor no Render (veja `V4-ENTREGA.md`).

**Testes:**
- novo `tests/75-v4-f10-limite-por-conta.test.js`, com 3 cenários:
  - duas contas no mesmo IP;
  - token forjado;
  - 130 renovações certas e 120 falhas;
- no navegador (`check/v4f10.mjs`): 429 e falta de conexão mantêm a pessoa em `/conta` com "Tentar de novo"; uma sessão encerrada (401) ainda leva para "Entrar".

## 2. Os 12 testes de segurança da V7 (seção 16), com dois clientes

Arquivo novo `tests/74-v7-seguranca-dois-clientes.test.js`, um teste por item:

| # | Verificação | Resultado |
|---|---|---|
| 1–2 | cada cliente acessa a própria conta | OK |
| 3 | A não acessa orçamento de B (404, igual a inexistente) | OK |
| 4 | A não vê as plataformas de B, nem com acesso liberado para B | OK |
| 5 | A não vê nem retoma conversa de B, nem com o token do chat de B | OK |
| 6 | sem liberação, nem o dono recebe o endereço privado da plataforma | OK |
| 7 | login Google inválido (state forjado, sem o cookie do fluxo) é recusado e nada é criado | OK (a matriz completa de token adulterado continua no teste 63) |
| 8 | token vencido e sessão encerrada exigem novo login | OK |
| 9 | mensagens continuam disponíveis depois de sair e entrar | OK |
| 10 | pedido antigo de outro e-mail só é ligado depois do código; código errado e bilhete de outra conta recusados | OK |
| 11 | painel administrativo funcionando, sem aceitar token de cliente | OK |
| 12 | reaplicar todas as migrations idempotentes não muda nenhuma contagem e a conta continua entrando | OK |

## 3. Seção 21 da V4: onde cada item foi testado

| Item | Onde |
|---|---|
| Login | API (`03-login`, `22`), navegador V4 F3 (32/32) e F10 |
| Duas etapas | API `22-identity` (14 cenários com `AUTH_2FA=email`). Continua **desligada no login**, como você pediu |
| Recuperação de senha | API `66`, navegador V4 F3 |
| Navegação e menu lateral | navegador V4 F4 (30/30) e F9 (18/18); 49 telas × 6 larguras na F10 |
| Rolagem da Central 24h | navegador V4 F4 |
| Dashboard e gráficos | API `67`, navegador V4 F5 (29/29, com dados de teste) |
| Planejamento e documentação | API `68`, navegador V4 F6 (53/53) |
| Geração de PDF | API (`10`, `13`, `20`, `68`), navegador V4 F6 e F7 |
| Assinatura digital, idade, representante legal | API `69`, navegador V4 F7 (44/44) |
| Termos de uso e política de privacidade | API `70`, navegador V4 F8 (48/48) |
| Permissões | API (36 arquivos com verificações de acesso), `74` |
| Responsividade | F10: painel 49 telas e site 13 páginas × 1920/1440/1366/768/390/360, sem rolagem lateral |
| APIs e banco de dados | suíte completa 763/763; migrations verificadas (seção 5) |

## 4. Regressão no navegador (servidor local, e-mail, Gemini e Google simulados)

| Roteiro | Resultado | Observação |
|---|---|---|
| V4 F3 login e recuperação | 32/32 | |
| V4 F4 estrutura e Central | 30/30 | |
| V4 F5 dashboard | 29/29 | Os dados da F5 tinham sido apagados; criei outros marcados "[TESTE V4F10]" e ajustei as datas esperadas para hoje |
| V4 F6 planejamento e documentação | 53/53 | O roteiro contava linhas de "carregando" (esqueleto da F9) como linhas da tabela; agora espera o conteúdo |
| V4 F7 assinatura | 44/44 | |
| V4 F8 termos | 48/48 | Rodado de novo depois das mudanças no site |
| V4 F9 redesign | 18/18 | |
| V7 F2 site (13 páginas × 6 larguras × 2 temas) | sem rolagem lateral, sem erros | |
| V7 F3 mensagens individuais | 46/46 | |
| V7 F4 Área do Cliente + Google | 59/59 | Atualizado: 5 indicadores desde a V7 F5 (eram 4) |
| V7 F5 orçamentos e plataformas | 68/68 | |
| V7 F6 notificações | 29/29 | |
| **V4 F10** (versão, 49 telas × 6 larguras, sessão com 429) | **21/21** | |

## 5. Migrations

- Banco novo: as 42 migrations aplicadas do zero, sem erro.
- As 9 migrations da V7 e da V4 desfeitas na ordem inversa e aplicadas duas vezes, sem erro.
- O esquema final é idêntico ao do banco de testes e ao do banco de desenvolvimento.
- Reaplicar as migrations idempotentes num banco com dados mantém todas as contagens (teste 74, item 12).

## 6. Arquivos alterados nesta fase

**Gestão:**
- `frontend/src/config/appInfo.js`: V4.0.
- `frontend/package.json`, `backend/package.json` e os lockfiles: 4.0.0.
- `frontend/src/test/c1-versao-fundo.test.jsx` e `backend/tests/50-chat3.test.js`: versão nova.
- `backend/src/modules/customers/routes.js`: limite por conta e renovação que só conta falhas.
- `backend/src/config/env.js` e `backend/.env.example`: `CUSTOMER_ACCOUNT_RATE_PER_15MIN`.
- Testes novos: `backend/tests/74-v7-seguranca-dois-clientes.test.js`, `75-v4-f10-limite-por-conta.test.js`.
- Docs: `V4-ENTREGA.md` (novo), `V4-F10-RELATORIO.md` (este), relatórios `V7-F1` a `V7-F6` copiados para `docs/`, `README.md` atualizado.

**Site:**
- `package.json` e o lockfile: 7.0.0.
- `src/conta/ContaContext.jsx`: só o 401 desloga; estado "indisponível" com tentar de novo.
- `src/conta/ui.jsx`: tela "Tentar de novo".
- `src/conta/Painel.jsx`: usa essa tela.
- `src/styles/conta.css`: animação da 5ª caixa de indicador.
- `docs/V4-ENTREGA.md` e `docs/V7-F6-RELATORIO.md`.

## 7. Banco de desenvolvimento

- Os roteiros de navegador criam dados de teste no banco local, como nas fases anteriores.
- No fim, tudo o que foi criado nesta rodada foi apagado: 2 orçamentos com data retroativa dos dados da V7 F5 foram removidos à parte, e as versões dos Termos publicadas pelo roteiro também.
- Os contadores (números de orçamento, conversa etc.) voltaram aos valores anteriores.
- Conferi as 180 chaves estrangeiras: nenhum registro órfão.
- Estado final: 43 conversas, 2 contas de cliente e 3 orçamentos, como antes.

## 8. Publicação (quando você autorizar)

Passo a passo em `docs/V4-ENTREGA.md`, seção 6: backup → API no Render (aplica as 9 migrations sozinha) → painel → site → publicar os Termos depois da revisão jurídica → teste da Mariana com o Gemini real.

## 9. Decisões e pendências suas

- Autorizar a publicação.
- Revisão jurídica dos Termos e da Política.
- Credenciais do Google, se quiser o "Entrar com Google".
- Provedor de verificação de identidade, opcional.
- Logotipo oficial e posição do personagem no site.
- Conferir no painel o horário humano (08:30–16:30) e, no Render, o valor de `API_RATE_LIMIT_PER_15MIN`.
