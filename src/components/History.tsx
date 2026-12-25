import { formatBall, type RoundState } from "../engine";

export function History({ state }: { state: RoundState }) {
  return (
    <section aria-labelledby="history-title" className="rounded-2xl bg-white p-3 shadow-sm">
      <h2 id="history-title" className="mb-2 text-base font-bold text-brand-900">
        Histórico ({state.drawn.length})
      </h2>
      {state.drawn.length === 0 ? (
        <p className="text-sm text-slate-600">Nenhuma pedra sorteada ainda.</p>
      ) : (
        <ol
          data-testid="history"
          aria-label="Histórico de pedras sorteadas, em ordem"
          className="flex flex-wrap gap-1.5"
        >
          {state.drawn.map((ball, index) => {
            const isLast = index === state.drawn.length - 1;
            const prenda = state.prendas.includes(ball);
            return (
              <li
                key={ball}
                data-ball={ball}
                className={`flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-bold ${
                  isLast ? "bg-amber-400 text-brand-900" : "bg-brand-100 text-brand-900"
                } ${prenda ? "outline-2 outline-dashed outline-pink-600" : ""}`}
              >
                <span className="text-xs font-semibold opacity-70">{index + 1}.</span>
                {formatBall(state.mode, ball)}
                {prenda && (
                  <span role="img" aria-label="prenda">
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
