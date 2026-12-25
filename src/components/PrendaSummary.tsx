import { formatBall, prendaSummary, type RoundState } from "../engine";

export function PrendaSummary({ state }: { state: RoundState }) {
  const summary = prendaSummary(state);
  const list = (items: number[]) =>
    items.length === 0 ? "—" : items.map((p) => formatBall(state.mode, p)).join(", ");
  return (
    <section
      aria-labelledby="prenda-summary-title"
      data-testid="prenda-summary"
      className="rounded-2xl bg-white p-3 shadow-sm"
    >
      <h2 id="prenda-summary-title" className="mb-2 text-base font-bold text-brand-900">
        Prendas
      </h2>
      {summary.configuredCount === 0 ? (
        <p className="text-sm text-slate-600">Nenhuma prenda nesta rodada.</p>
      ) : (
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-pink-50 p-2">
            <dt className="text-xs font-semibold text-pink-800">Configuradas</dt>
            <dd data-testid="prendas-configured" className="text-2xl font-extrabold text-pink-700">
              {summary.configuredCount}
            </dd>
            <dd className="text-xs break-words text-slate-600">{list(summary.configured)}</dd>
          </div>
          <div className="rounded-lg bg-pink-50 p-2">
            <dt className="text-xs font-semibold text-pink-800">Sorteadas</dt>
            <dd data-testid="prendas-drawn" className="text-2xl font-extrabold text-pink-700">
              {summary.drawnCount}
            </dd>
            <dd className="text-xs break-words text-slate-600">{list(summary.drawn)}</dd>
          </div>
          <div className="rounded-lg bg-pink-50 p-2">
            <dt className="text-xs font-semibold text-pink-800">Faltam</dt>
            <dd data-testid="prendas-remaining" className="text-2xl font-extrabold text-pink-700">
              {summary.remainingCount}
            </dd>
            <dd className="text-xs break-words text-slate-600">{list(summary.remaining)}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
