# Bingo da Família Santos

App para quem canta o bingo da família. Interface em português (pt-BR), feita para celular e tablet, sem som.

## Gate 1 — Motor e fluxos principais (AC-1 a AC-5)

- Configuração da rodada: 75 bolas (B-I-N-G-O) ou 90 bolas (sem letras).
- Prendas manuais (toque nos números) ou aleatórias (escolha a quantidade), editáveis antes de iniciar.
- **Sortear** sem repetição, leitura grande da pedra atual, contador e histórico em ordem.
- Destaque **PRENDA!** e resumo de prendas (configuradas / sorteadas / faltam).
- Quadro completo com legenda e **Desfazer última pedra** com confirmação.
- **BINGO! Conferir** pausa a rodada e abre a conferência da cartela (Sorteada / Não sorteada), com **Retomar rodada** e **Finalizar rodada**.

Persistência local e PWA ficam para o Gate 2; logo e ícones, para o Gate 3.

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
