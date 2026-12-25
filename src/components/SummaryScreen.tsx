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
      <section className="rounded-2xl bg-brand-900 p-5 text-center text-white shadow">
        <h2 className="text-3xl font-black">Rodada finalizada</h2>
        <p className="mt-1 text-brand-100">Resumo da rodada</p>
      </section>
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <dt className="text-sm font-semibold text-slate-600">Modo</dt>
          <dd className="text-2xl font-extrabold text-brand-900">{state.mode} bolas</dd>
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <dt className="text-sm font-semibold text-slate-600">Pedras sorteadas</dt>
          <dd data-testid="summary-drawn" className="text-2xl font-extrabold text-brand-900">
            {state.drawn.length} / {state.mode}
          </dd>
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <dt className="text-sm font-semibold text-slate-600">Última pedra</dt>
          <dd className="text-2xl font-extrabold text-brand-900">
            {last === null ? "—" : formatBall(state.mode, last)}
          </dd>
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <dt className="text-sm font-semibold text-slate-600">Prendas sorteadas</dt>
          <dd className="text-2xl font-extrabold text-pink-700">
            {summary.drawnCount} / {summary.configuredCount}
          </dd>
        </div>
      </dl>
      <History state={state} />
      <button
        type="button"
        onClick={onNewRound}
        className="min-h-14 rounded-2xl bg-brand-700 text-xl font-extrabold text-white shadow"
      >
        Nova rodada
      </button>
    </main>
  );
}
