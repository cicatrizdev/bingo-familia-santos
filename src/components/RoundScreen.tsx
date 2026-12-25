import { useState } from "react";
import { canDraw, canUndo, formatBall, isExhausted, lastDrawn, type RoundState } from "../engine";
import { Board } from "./Board";
import { ConfirmDialog } from "./ConfirmDialog";
import { CurrentBall } from "./CurrentBall";
import { History } from "./History";
import { PrendaSummary } from "./PrendaSummary";

interface Props {
  state: RoundState;
  onDraw: () => void;
  onUndo: () => void;
  onCheck: () => void;
}

export function RoundScreen({ state, onDraw, onUndo, onCheck }: Props) {
  const [confirmUndo, setConfirmUndo] = useState(false);
  const paused = state.status === "paused";
  const exhausted = isExhausted(state);
  const last = lastDrawn(state);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-3 py-4" data-testid="round">
      <div className="flex items-center justify-between gap-2">
        <p className="rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-900">
          {state.mode} bolas
        </p>
        <p
          data-testid="counter"
          className="rounded-full bg-brand-100 px-3 py-1 text-lg font-extrabold text-brand-900"
        >
          {state.drawn.length} / {state.mode}
        </p>
      </div>

      {paused && (
        <p
          role="status"
          data-testid="paused-banner"
          className="rounded-xl bg-amber-100 px-3 py-2 text-center font-bold text-amber-900"
        >
          Rodada pausada para conferência
        </p>
      )}

      <CurrentBall state={state} />

      {exhausted && !paused && (
        <p
          role="status"
          data-testid="exhausted"
          className="rounded-xl bg-slate-200 px-3 py-2 text-center font-bold text-slate-800"
        >
          Todas as {state.mode} pedras foram sorteadas.
        </p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={onDraw}
          disabled={!canDraw(state)}
          className="min-h-16 rounded-2xl bg-brand-700 text-2xl font-black text-white shadow disabled:bg-slate-300 disabled:text-slate-600"
        >
          Sortear
        </button>
        <button
          type="button"
          onClick={onCheck}
          disabled={paused}
          className="min-h-16 rounded-2xl bg-emerald-600 text-2xl font-black text-white shadow disabled:bg-slate-300 disabled:text-slate-600"
        >
          BINGO! Conferir
        </button>
      </div>

      <button
        type="button"
        onClick={() => setConfirmUndo(true)}
        disabled={!canUndo(state)}
        className="min-h-12 rounded-xl border-2 border-brand-300 bg-white font-bold text-brand-900 disabled:opacity-40"
      >
        Desfazer última pedra
      </button>

      <PrendaSummary state={state} />
      <History state={state} />
      <Board state={state} />

      {confirmUndo && last !== null && (
        <ConfirmDialog
          title="Desfazer última pedra?"
          description={`A pedra ${formatBall(state.mode, last)} voltará para o sorteio.`}
          confirmLabel="Desfazer"
          onCancel={() => setConfirmUndo(false)}
          onConfirm={() => {
            setConfirmUndo(false);
            onUndo();
          }}
        />
      )}
    </main>
  );
}
