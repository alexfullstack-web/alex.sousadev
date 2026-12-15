# ALEX SOUSA TECH V7.0.0 — Fase 2: Identidade visual

Data: 15/12/2026 · Base: site v6.0.0 com as Fases 9 e 11 da Central 24h · Entrega: **só o site** (a API e o painel não mudam).

Não há migration nem variável nova, e nenhuma dependência nova. Tudo foi feito com React, CSS e Lucide, que o projeto já usa.

## Resultado dos testes

| Verificação | Resultado |
|---|---|
| Build de produção (SSR + 12 páginas pré-renderizadas) | OK |
| 15 páginas × 6 larguras (1920, 1440, 1366, tablet 768, 390, 360) × 2 temas = **180 capturas** | **0 rolagem horizontal**, **0 erros no console** |
| Menu: submenu pelo mouse, pelo clique e pelo teclado; Esc fecha e devolve o foco | OK |
| Troca de tema sem recarregar a página | OK (nenhuma navegação durante a troca) |
| Preferência salva depois de recarregar | OK (`tema` e `fundo` no navegador) |
| Tema "Sistema" acompanha o aparelho (escuro ↔ claro na hora) | OK |
| Fundo minimalista sem animação contínua | OK (o canvas nem é criado) |
| "Reduzir movimento" do aparelho | OK (pulsos e formas geométricas escondidos, partículas paradas) |
| Menu do celular com a escolha de aparência | OK |

## CONCLUÍDO

### Temas claro e escuro
- O CSS do site tinha **529 cores fixas**. Elas viraram variáveis de tema:
  - realces e transparências usam `--tinta`, `--fundo-rgb` e `--linha-rgb`;
  - textos de destaque usam `--texto-forte`;
  - textos coloridos usam `--t-azul`, `--t-verde`, `--t-erro` e `--t-alerta`.
- O tema claro só troca as variáveis (`html[data-tema='claro']`). Os componentes não foram duplicados.
- Algumas peças tinham fundo azul-marinho fixo e ganharam versão clara:
  - a ilustração do topo da página inicial;
  - os quadros de ícone;
  - a chamada final ("Vamos tirar sua ideia do papel?");
  - os balões do chat;
  - o título da página Sobre;
  - os ícones das telas de conta.
- A escolha é aplicada **antes da primeira pintura**, por script no `index.html`, para a página nunca piscar no tema errado. A cor da barra do navegador do celular (`theme-color`) acompanha o tema.
- **Opções de tema:** Escuro (padrão), Claro e Sistema (segue o aparelho e muda junto com ele).

### Fundo tecnológico novo
Camadas:
1. degradês com luzes azul e verde que se movem devagar;
2. grade técnica;
3. **linhas digitais**: trilhas de circuito com pulsos de luz e nós luminosos;
4. **formas geométricas** em profundidade, girando devagar;
5. rede de partículas com conexões, pontos luminosos e reação ao cursor (o motor da v6, que já economiza em aparelhos simples e pausa com a aba escondida);
6. vinheta.

No tema claro, as partículas e as linhas ficam mais fortes para continuarem visíveis.

### Fundo minimalista
Só o degradê da marca e a grade, sem nada se mexendo. É bom para quem prefere menos distração ou tem um aparelho mais simples.

### Botão "Aparência" (ícone de paleta, no cabeçalho)
- Tema, fundo, animações e cursor da marca.
- Muda na hora e fica salvo no navegador.
- No celular, as mesmas opções ficam dentro do menu.

### Menu reformulado
- **Grupos:**
  - Início;
  - Empresa (A empresa, Sobre Alex Sousa);
  - Serviços;
  - Planos;
  - Atendimento (Central de atendimento, Suporte 24 horas, Solicitar orçamento, Contato).
- Os submenus abrem com animação e têm ícone e descrição em cada item.
- O indicador da página ativa também marca o grupo (ex.: em `/contato`, "Atendimento" fica ativo).
- Atalhos novos no cabeçalho: **Suporte 24 horas**, **Aparência** e **Área do cliente**, em destaque.
- **Acessibilidade:** botões com `aria-expanded`, Esc fecha, o foco volta e clicar fora fecha.
- **Celular:** menu por grupos com ícones, opções de aparência, Área do Cliente e orçamento. O botão do chat se esconde enquanto o menu está aberto.
- Ícones Lucide em todo o menu, sem emoji.

### O que continua igual
- O conteúdo, as rotas, o SEO e a pré-renderização.
- A política de privacidade, os termos e o `vercel.json` (CSP, redirecionamentos, cabeçalhos).
- O chat, a Área do Cliente e os formulários: só ganharam o tema claro. A Área do Cliente será reconstruída na Fase 4 e o chat ganha `/mensagens` na Fase 3.

## PARCIAL
- **Transições entre páginas e carregamentos:** reaproveitei as que a v6 já tem (transição a cada troca de página, tela de abertura, esqueleto de carregamento). As telas novas das Fases 3 a 5 ganham os carregamentos e estados vazios próprios.

## PENDENTE (próximas fases)
- Fase 3: chat individual (`/mensagens`).
- Fase 4: nova Área do Cliente e login com Google.
- Fase 5: orçamentos e plataformas.
- Fase 6: notificações e sincronização.
- Fase 7: testes.
- Fase 8: entrega e publicação (inclui a da Central 24h).

## Arquivos alterados
- **Novos:**
  - `src/components/Aparencia.jsx`;
  - `docs/V7-F1-AUDITORIA.md` e `docs/V7-F2-RELATORIO.md`.
- **Alterados:**
  - `index.html`: tema antes da pintura, `color-scheme`, abertura no tema claro;
  - `src/efeitos/Efeitos.jsx`: tema e fundo nas preferências;
  - `src/components/Header.jsx`: menu novo;
  - `src/components/TechBackground.jsx`: camadas novas, tema claro e modo minimalista;
  - `src/data/empresa.js`: `MENU` agrupado (o `NAV` do rodapé continua);
  - `src/styles/*.css`: cores em variáveis, tema claro, menu, submenu, aparência e fundo.

## Ponto de restauração
O ZIP da Fase 11 (`alex.sousadev-central24h-f11.zip`) é a versão anterior completa.
