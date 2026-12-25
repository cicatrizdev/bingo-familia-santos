import { formatBall, type RoundState } from "../engine";

export function History({ state }: { state: RoundState }) {
  return (
    <section
      aria-labelledby="history-title"
      className="rounded-2xl border border-line bg-linen p-3 shadow-sm"
    >
      <h2 id="history-title" className="mb-2 text-base font-bold text-indigo-deep">
        Histórico ({state.drawn.length})
      </h2>
      {state.drawn.length === 0 ? (
        <p className="text-sm text-ink-soft">Nenhuma pedra sorteada ainda.</p>
      ) : (
        <ol
          data-testid="history"
          aria-label="Histórico de pedras sorteadas, em ordem"
          className="flex flex-wrap gap-1.5"
        >
          {state.drawn.map((ball, index) => {
            const isLast = index === state.drawn.length - 1;
            const prenda = state.prendas.includes(ball);
            const order = index + 1;
            return (
              <li
                key={ball}
                data-ball={ball}
                aria-label={`${order}ª pedra: ${formatBall(state.mode, ball)}${prenda ? ", prenda" : ""}`}
                className={`flex min-h-9 items-center gap-1.5 rounded-lg border px-2 text-sm font-bold tabular-nums ${
                  isLast
                    ? "border-gold bg-gold-light text-indigo-deep"
                    : "border-line bg-linen-deep text-indigo-deep"
                } ${prenda ? "outline-2 outline-dashed outline-terra" : ""}`}
              >
                {state.mode === 90 ? (
                  // "#1 · 1" keeps the draw order distinct from the ball itself.
                  <span
                    data-testid="history-order"
                    className="rounded bg-indigo/10 px-1 text-xs font-semibold text-ink-soft"
                  >
                    #{order}
                    <span aria-hidden="true" className="mx-0.5">
                      ·
                    </span>
                  </span>
                ) : (
                  <span data-testid="history-order" className="text-xs font-semibold text-ink-soft">
                    {order}.
                  </span>
                )}
                {formatBall(state.mode, ball)}
                {prenda && (
                  <span role="img" aria-label="prenda" className="text-terra-deep">
                    ★
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
