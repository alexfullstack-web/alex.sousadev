# Modernização M7 — Atualizações maiores

Data: 08/12/2026. Plataformas alteradas: **Gestão** (API e painel), **site oficial** e **Central de Demonstrações**.

## Resumo

| Item (seção 9 do documento e auditoria M0) | Antes | Depois | Status |
|---|---|---|---|
| Node.js | 22 (fim do suporte em 30/04/2027) | **24 LTS** (suporte até abril de 2028). Os 4 projetos aceitam `>=22.18 <25`, então o 22 atualizado continua funcionando durante a troca | **CONCLUÍDO** no código. **Falta você mudar o Render** (ver "Configurações") |
| Prisma (API) | 6.19.3 | **7.10.1** (última versão estável; a 8 ainda é pré-lançamento) | **CONCLUÍDO** |
| qrcode-generator (QR das assinaturas) | 1.4.4 | **2.0.4** | **CONCLUÍDO** |
| @testing-library/jest-dom (testes do painel e da Central) | 7.0.1 | **8.0.0** | **CONCLUÍDO** |
| lucide-react no site | 0.446 (linha antiga) | **1.88.0**, a mesma do painel e da Central | **CONCLUÍDO** |
| Vulnerabilidades (`npm audit`) | 0 nos quatro | **0 nos quatro** | **CONCLUÍDO** |

## O que mudou em cada item

### Node 24

- **Versão aceita:** `engines` dos 4 projetos passou a `>=22.18 <25`.
  - Na **Vercel**, essa faixa faz o build usar o Node 24 automaticamente.
  - O **mínimo 22.18** é o necessário para o Prisma 7 (veja abaixo).
- **`.nvmrc` com `24`** na raiz da Gestão, do site e da Central, para quem usa nvm.
- **`render.yaml`:** `NODE_VERSION` passou a `"24"`.
- **Documentação:** `docs/DEPLOY.md` e `README.md` atualizados para o Node 24.
- **Pacotes nativos:** `argon2` (senhas) e `sharp` (imagens) funcionaram no Node 24 sem recompilar.
- **npm 11 (vem com o Node 24):** ele avisa sobre pacotes que rodam scripts na instalação. Na próxima versão grande (npm 12), esses scripts ficam bloqueados por padrão.
  - Na API, deixei aprovados no `package.json` (`allowScripts`) os três que precisam: o Prisma, os motores do Prisma e o argon2.
  - O painel, o site e a Central não têm nenhum.

### Prisma 7 (API)

- **Gerador novo** `prisma-client`. O cliente passou a ser gerado em `backend/src/generated/prisma`, em vez de dentro do `node_modules`.
- **Sem etapa de compilação:** esse cliente é TypeScript, mas o Node (22.18 ou superior, e 24) roda arquivos `.ts` direto, removendo os tipos. Não entrou TypeScript nem compilação no projeto.
- **Pasta gerada:** é recriada a cada `npm install` / `npm ci` (postinstall) e no `npm run build` do Render. Entrou no `.gitignore` e não vai nos zips.
- **URLs do banco:**
  - saíram do `schema.prisma` e foram para o arquivo novo `backend/prisma.config.mjs`;
  - as migrations continuam usando `DIRECT_URL` (ou `DATABASE_URL`, se ela não existir);
  - a aplicação continua usando `DATABASE_URL` pelo adapter `pg`, com a mesma configuração de SSL, pool e tempo limite de antes;
  - o Prisma 7 não lê o `.env` sozinho, mas os scripts do projeto já carregam com `--env-file-if-exists=.env`.
- **Imports:** os 9 arquivos que usavam `@prisma/client` passaram a importar o cliente gerado. O código das consultas não mudou.
- **Nada do que o Prisma 7 removeu era usado:** middleware `$use`, métricas e `datasourceUrl`.
- **Banco:** nenhuma migração nova. O formato das migrations e a tabela de controle são os mesmos.

### qrcode-generator 2

A forma de usar não mudou. Gerei o QR de um mesmo link de assinatura com a versão antiga e com a nova: o SVG saiu **idêntico, byte a byte**. Os 21 testes das assinaturas digitais passam.

### jest-dom 8

Só afeta os testes. Nenhum teste precisou mudar: painel 151 de 151, Central 21 de 21.

### lucide-react 1.x no site

Dos 65 ícones usados no site, só **2 deixaram de existir**: a linha 1.x tirou os ícones de marcas (**Instagram e GitHub**).
- Instagram virou uma **câmera** e GitHub virou um **ícone de repositório**.
- O nome do serviço continua escrito ao lado (rodapé, Contato e Sobre).
- Os botões só com ícone, no rodapé, mantêm o rótulo acessível ("Instagram", "GitHub").
- Se preferir os logotipos oficiais das marcas, dá para incluir um pacote próprio de ícones de marcas numa próxima etapa.

## Testes

| O quê | Resultado |
|---|---|
| API, suíte completa no **Node 24** com Prisma 7 | **493 de 493** |
| API, suíte completa no **Node 22** com Prisma 7 | **493 de 493** |
| API: instalação do zero (`npm ci`) no Node 24 | Gera o cliente sozinho. Testes de aplicação e lixeira passando |
| Painel (Vitest, Node 24) | **151 de 151**, build ok |
| Central (Vitest, Node 24) | **21 de 21**, build ok |
| Site (Node 24) | Build ok, **11 páginas** pré-renderizadas |
| `npm audit` nos quatro | 0 vulnerabilidades |

**Conferência no Chrome**, com os três projetos e a API rodando no Node 24:
- **Painel:** login e dashboard funcionando. Abriram sem erro:
  - Clientes, Orçamentos, Financeiro, Projetos, Mensalidades, Relatórios;
  - Central de Atendimento, Mariana, Notificações;
  - Manutenção (banco e lixeira) e Assinaturas Digitais.
- **PDF do orçamento** ORC-0001 baixado (377 KB) e conferido visualmente: logotipo, cliente, valores, parcelas e rodapé corretos.
- **Site:** Início, Contato, Sobre e Serviços carregaram com os ícones. O rodapé foi conferido em imagem.
- **Central de Demonstrações:** a página inicial carregou.
- Console sem erros de JavaScript. O único 401 é a tentativa normal de renovar a sessão antes do login.

## O que não deu para testar aqui

O comando `prisma migrate deploy`, que roda no início de cada deploy do Render, usa um programa do Prisma baixado da internet. Este ambiente bloqueia esse download, e com o Prisma 6 era igual. No Render ele baixa normalmente.

O que eu conferi:
- o `prisma.config.mjs` é lido e o `schema` é válido (`prisma validate`);
- as migrations e a tabela de controle não mudaram.

O que você confere: **no primeiro deploy, veja no log do Render** a linha `Loaded Prisma config from prisma.config.mjs` e depois `No pending migrations to apply` (ou a lista de migrations aplicadas).

Se algo falhar, a versão anterior continua no Render: é só fazer **"Rollback"** para o deploy anterior. O banco não muda com esta fase.

## Configurações necessárias (você faz, quando for publicar)

1. **Render → serviço da API → Environment:** mudar `NODE_VERSION` de `22` para `24`. Não mudei nada em produção.
   - Se você usa o `render.yaml` como Blueprint, a mudança já está nele.
   - Se ficar no 22, a API continua funcionando, desde que o Render use um 22 recente (22.18 ou superior). O "22" do Render já pega o mais recente.
2. **Vercel (painel, site e Central):** nada a fazer. O build passa a usar o Node 24 pela faixa do `package.json`. Se o projeto tiver uma versão do Node fixada em Settings → General, o `package.json` tem prioridade.
3. **Variáveis novas:** nenhuma.
4. **No seu computador:** instale o Node 24 LTS. O 22 também funciona, se for 22.18 ou mais novo. Depois de baixar o zip, rode `npm install` em `backend` para gerar o cliente do Prisma.

## Arquivos

**Gestão: API**
- `package.json` e `package-lock.json`: Prisma 7.10.1, qrcode-generator 2.0.4, engines e `allowScripts`. Saiu o bloco `"prisma"` do `package.json`, que foi substituído pelo arquivo de configuração.
- `prisma.config.mjs` (novo).
- `prisma/schema.prisma`: gerador e datasource. Os modelos não mudaram.
- Trocaram o import do cliente:
  - `src/config/database.js`, `src/middlewares/errorHandler.js`, `src/utils/money.js`
  - `src/modules/{clients,dashboard,finance,portfolio,projects,subscriptions}/service.js`
- `.gitignore`: `src/generated/`.

**Gestão: painel**
- `frontend/package.json` e `package-lock.json`: jest-dom 8 e engines.

**Gestão: geral**
- `render.yaml`: `NODE_VERSION` 24.
- `.nvmrc`.
- `README.md`, `docs/DEPLOY.md` e `docs/BANCO-DE-DADOS.md`.
- Este relatório.

**Site**
- `package.json` e `package-lock.json`: lucide-react 1.88.0 e engines.
- `src/components/Footer.jsx`, `src/pages/Contato.jsx` e `src/pages/SobreAlexSousa.jsx`: ícones de Instagram e GitHub.
- `.nvmrc`.
- Cópia deste relatório em `docs/`.

**Central**
- `package.json` e `package-lock.json`: jest-dom 8 e engines.
- `.nvmrc`.
- Cópia deste relatório em `docs/`.

## Observação técnica (já existia antes)

Na suíte da API aparece às vezes um aviso do driver `pg`: "chamar client.query() com outra consulta em andamento será removido no pg 9".
- Ele vem de dentro do Prisma, durante algumas transações.
- Aparecia igual com o Prisma 6.
- Hoje não afeta nada. Vale acompanhar quando o `pg` 9 sair.

## Pendências

- **Mudar `NODE_VERSION` no Render** e acompanhar o primeiro deploy (acima).
- **Fase 10 — testes finais, segurança e publicação:** aguarda autorização.
