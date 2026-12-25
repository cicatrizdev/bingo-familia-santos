import { formatBall, lastDrawn, prendaSummary, type RoundState } from "../engine";
import { History } from "./History";

export function SummaryScreen({
  state,
  onNewRound,
}: {
  state: RoundState;
  onNewRound: () => void;
}) {
  const summary = prendaSummary(state);
  const last = lastDrawn(state);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-3 py-4" data-testid="summary">
      <section className="rounded-2xl bg-indigo-deep p-5 text-center text-linen shadow">
        <h2 className="text-3xl font-black">Rodada finalizada</h2>
        <p className="mt-1 text-linen-deep">Resumo da rodada</p>
      </section>
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-line bg-linen p-3 shadow-sm">
          <dt className="text-sm font-semibold text-ink-soft">Modo</dt>
          <dd className="text-2xl font-extrabold text-indigo-deep">{state.mode} bolas</dd>
        </div>
        <div className="rounded-xl border border-line bg-linen p-3 shadow-sm">
          <dt className="text-sm font-semibold text-ink-soft">Pedras sorteadas</dt>
          <dd data-testid="summary-drawn" className="text-2xl font-extrabold text-indigo-deep">
            {state.drawn.length} / {state.mode}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-linen p-3 shadow-sm">
          <dt className="text-sm font-semibold text-ink-soft">Última pedra</dt>
          <dd className="text-2xl font-extrabold text-indigo-deep">
            {last === null ? "—" : formatBall(state.mode, last)}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-linen p-3 shadow-sm">
          <dt className="text-sm font-semibold text-ink-soft">Prendas sorteadas</dt>
          <dd className="text-2xl font-extrabold text-terra-deep">
            {summary.drawnCount} / {summary.configuredCount}
          </dd>
        </div>
      </dl>
      <History state={state} />
      <button
        type="button"
        onClick={onNewRound}
        className="min-h-14 rounded-2xl bg-indigo text-xl font-extrabold text-linen shadow"
      >
        Nova rodada
      </button>
    </main>
  );
}
