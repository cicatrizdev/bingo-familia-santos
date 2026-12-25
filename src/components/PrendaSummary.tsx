import { formatBall, prendaSummary, type RoundState } from "../engine";

export function PrendaSummary({ state }: { state: RoundState }) {
  const summary = prendaSummary(state);
  const list = (items: number[]) =>
    items.length === 0 ? "—" : items.map((p) => formatBall(state.mode, p)).join(", ");
  return (
    <section
      aria-labelledby="prenda-summary-title"
      data-testid="prenda-summary"
      className="rounded-2xl border border-line bg-linen p-3 shadow-sm"
    >
      <h2 id="prenda-summary-title" className="mb-2 text-base font-bold text-indigo-deep">
        Prendas
      </h2>
      {summary.configuredCount === 0 ? (
        <p className="text-sm text-ink-soft">Nenhuma prenda nesta rodada.</p>
      ) : (
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-gold-soft p-2">
            <dt className="text-xs font-semibold text-terra-deep">Configuradas</dt>
            <dd
              data-testid="prendas-configured"
              className="text-2xl font-extrabold tabular-nums text-terra-deep"
            >
              {summary.configuredCount}
            </dd>
            <dd className="text-xs break-words text-ink-soft">{list(summary.configured)}</dd>
          </div>
          <div className="rounded-lg bg-gold-soft p-2">
            <dt className="text-xs font-semibold text-terra-deep">Sorteadas</dt>
            <dd
              data-testid="prendas-drawn"
              className="text-2xl font-extrabold tabular-nums text-terra-deep"
            >
              {summary.drawnCount}
            </dd>
            <dd className="text-xs break-words text-ink-soft">{list(summary.drawn)}</dd>
          </div>
          <div className="rounded-lg bg-gold-soft p-2">
            <dt className="text-xs font-semibold text-terra-deep">Faltam</dt>
            <dd
              data-testid="prendas-remaining"
              className="text-2xl font-extrabold tabular-nums text-terra-deep"
            >
              {summary.remainingCount}
            </dd>
            <dd className="text-xs break-words text-ink-soft">{list(summary.remaining)}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
