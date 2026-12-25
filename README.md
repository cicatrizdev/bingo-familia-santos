# Bingo da Família Santos

App para quem canta o bingo da família. Interface em português (pt-BR), feita para celular e tablet, sem som.

## Gate 1 — Motor e fluxos principais (AC-1 a AC-5)

- Configuração da rodada: 75 bolas (B-I-N-G-O) ou 90 bolas (sem letras).
- Prendas manuais (toque nos números) ou aleatórias (escolha a quantidade), editáveis antes de iniciar.
- **Sortear** sem repetição, leitura grande da pedra atual, contador e histórico em ordem.
- Destaque **PRENDA!** e resumo de prendas (configuradas / sorteadas / faltam).
- Quadro completo com legenda e **Desfazer última pedra** com confirmação.
- **BINGO! Conferir** pausa a rodada e abre a conferência da cartela (Sorteada / Não sorteada), com **Retomar rodada** e **Finalizar rodada**.

## Gate 2 — PWA offline e ergonomia (AC-6 e AC-7)

- Estado da rodada salvo em `localStorage` na chave versionada `bingo-familia-santos:v1` a cada mudança, com validação e volta segura para a configuração inicial se o conteúdo estiver corrompido ou inválido.
- Recarregar ou reabrir o app restaura a rodada exatamente, inclusive pausada na conferência.
- PWA instalável com `vite-plugin-pwa` (Workbox `generateSW`), com todos os arquivos estáticos em cache para uso offline depois do primeiro acesso.
- Ergonomia para celular (375×812) e tablet (768×1024): sem rolagem horizontal, alvos de toque de pelo menos 44 px e nenhum som.
- Visual inspirado no estandarte da família: linho creme, índigo do céu estrelado, dourado das estrelas e terracota das franjas.
- Ajustes da revisão do Gate 1: estrela da prenda sorteada em dourado claro, ordem do histórico no modo 90 como `#1 · 1`, diálogo de desfazer fecha com `Esc` e prende o foco, botões da conferência com pelo menos 44 px.

## Gate 3 — Logo e ícones do estandarte (AC-8)

- O estandarte limpo da família aparece no cabeçalho, ao lado de "Bingo da Família Santos", em todas as telas (`<picture>` com `logo-estandarte.webp` e `logo-estandarte.png` de reserva).
- Ícones definitivos do estandarte: `icon-192.png`, `icon-512.png` e `icon-maskable-512.png` no manifest, `apple-touch-icon.png`, `favicon-32.png` e `favicon.ico` no `index.html`. Os ícones provisórios foram removidos.
- O service worker pré-carrega o logo e todos os ícones, então eles aparecem também offline.
- Ajustes do Gate 2: o manifest não trava mais a orientação (o tablet pode girar) e as pedras do quadro de 75 bolas têm altura limitada a 56 px no tablet, com menos rolagem e ainda pelo menos 44 px.

## Desenvolvimento

```bash
pnpm install
pnpm dev
```

## Verificações

```bash
pnpm exec biome check .
pnpm exec tsc --noEmit
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Para salvar as capturas de prova do Playwright em uma pasta específica, defina `PROOF_DIR`.
