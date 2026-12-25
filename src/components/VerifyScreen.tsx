import { useState } from "react";
import { allBalls, checkNumber, formatBall, type RoundState } from "../engine";
import { RoundScreen } from "./RoundScreen";

interface Props {
  state: RoundState;
  onRecordCheck: (value: number) => void;
  onClearChecks: () => void;
  onResume: () => void;
  onFinish: () => void;
}

export function VerifyScreen({ state, onRecordCheck, onClearChecks, onResume, onFinish }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const value = Number(text);
    if (text.trim() === "" || checkNumber(state, value) === "invalid") {
      setError(`Digite um número entre 1 e ${state.mode}.`);
      return;
    }
    setError(null);
    onRecordCheck(value);
    setText("");
  };

  return (
    <div data-testid="verify">
      <section
        aria-labelledby="verify-title"
        className="mx-3 mt-3 flex max-w-2xl flex-col gap-3 rounded-2xl border-4 sm:mx-auto border-emerald-500 bg-white p-3 shadow-md"
      >
        <h2 id="verify-title" className="text-xl font-extrabold text-emerald-800">
          Conferir cartela
        </h2>
        <p className="text-sm text-slate-600">
          Toque nos números da cartela ou digite um número para ver se já foi sorteado.
        </p>

        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="flex flex-1 flex-col text-sm font-semibold text-slate-700">
            Número da cartela
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={state.mode}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="mt-1 h-12 w-full rounded-lg border-2 border-slate-300 px-3 text-lg"
            />
          </label>
          <button
            type="submit"
            className="min-h-12 rounded-lg bg-emerald-600 px-4 font-bold text-white"
          >
            Conferir número
          </button>
        </form>
        {error !== null && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <div
          data-testid="verify-grid"
          className={`grid gap-1.5 ${state.mode === 75 ? "grid-cols-5 sm:grid-cols-8" : "grid-cols-6 sm:grid-cols-10"}`}
        >
          {allBalls(state.mode).map((ball) => {
            const checked = state.checked.includes(ball);
            const drawn = state.drawn.includes(ball);
            let look = "bg-slate-100 text-slate-700";
            if (checked) {
              look = drawn ? "bg-emerald-600 text-white" : "bg-red-600 text-white";
            }
            return (
              <button
                key={ball}
                type="button"
                aria-label={`Conferir ${ball}`}
                aria-pressed={checked}
                onClick={() => onRecordCheck(ball)}
                className={`flex aspect-square min-h-8 items-center justify-center rounded-md text-sm font-semibold ${look}`}
              >
                {ball}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2">
            <h3 className="font-bold text-brand-900">Resultado da conferência</h3>
            {state.checked.length > 0 && (
              <button
                type="button"
                onClick={onClearChecks}
                className="min-h-11 shrink-0 px-2 text-sm font-semibold whitespace-nowrap text-slate-600 underline"
              >
                Limpar conferência
              </button>
            )}
          </div>
          {state.checked.length === 0 ? (
            <p className="text-sm text-slate-600">Nenhum número conferido ainda.</p>
          ) : (
            <ul data-testid="check-results" className="flex flex-col gap-1.5">
              {state.checked.map((ball) => {
                const drawn = checkNumber(state, ball) === "drawn";
                return (
                  <li
                    key={ball}
                    data-ball={ball}
                    data-result={drawn ? "drawn" : "not-drawn"}
                    className={`flex min-h-11 items-center justify-between rounded-lg px-3 font-bold ${
                      drawn ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"
                    }`}
                  >
                    <span className="text-lg">{formatBall(state.mode, ball)}</span>
                    <span>{drawn ? "✓ Sorteada" : "✗ Não sorteada"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onResume}
            className="min-h-14 rounded-xl bg-brand-700 text-lg font-extrabold text-white"
          >
            Retomar rodada
          </button>
          <button
            type="button"
            onClick={onFinish}
            className="min-h-14 rounded-xl bg-slate-800 text-lg font-extrabold text-white"
          >
            Finalizar rodada
          </button>
        </div>
      </section>

      <RoundScreen
        state={state}
        onDraw={() => undefined}
        onUndo={() => undefined}
        onCheck={() => undefined}
      />
    </div>
  );
}
