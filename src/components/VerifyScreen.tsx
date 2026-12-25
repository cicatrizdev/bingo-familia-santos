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
        className="mx-3 mt-3 flex max-w-2xl flex-col gap-3 rounded-2xl border-4 border-forest bg-linen p-3 shadow-md sm:mx-auto"
      >
        <h2 id="verify-title" className="text-xl font-extrabold text-forest">
          Conferir cartela
        </h2>
        <p className="text-sm text-ink-soft">
          Toque nos números da cartela ou digite um número para ver se já foi sorteado.
        </p>

        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="flex flex-1 flex-col text-sm font-semibold text-ink">
            Número da cartela
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={state.mode}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="mt-1 h-12 w-full rounded-lg border-2 border-line-strong px-3 text-lg"
            />
          </label>
          <button type="submit" className="min-h-12 rounded-lg bg-forest px-4 font-bold text-linen">
            Conferir número
          </button>
        </form>
        {error !== null && (
          <p role="alert" className="text-sm font-semibold text-crimson">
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
            let look = "bg-linen-deep text-ink";
            if (checked) {
              look = drawn ? "bg-forest text-linen" : "bg-crimson text-linen";
            }
            return (
              <button
                key={ball}
                type="button"
                aria-label={`Conferir ${ball}`}
                aria-pressed={checked}
                onClick={() => onRecordCheck(ball)}
                className={`flex aspect-square min-h-11 items-center justify-center rounded-md border border-line text-base font-bold tabular-nums ${look}`}
              >
                {ball}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2">
            <h3 className="font-bold text-indigo-deep">Resultado da conferência</h3>
            {state.checked.length > 0 && (
              <button
                type="button"
                onClick={onClearChecks}
                className="min-h-11 shrink-0 px-2 text-sm font-semibold whitespace-nowrap text-ink-soft underline"
              >
                Limpar conferência
              </button>
            )}
          </div>
          {state.checked.length === 0 ? (
            <p className="text-sm text-ink-soft">Nenhum número conferido ainda.</p>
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
                      drawn ? "bg-forest-soft text-forest" : "bg-crimson-soft text-crimson"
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
            className="min-h-14 rounded-xl bg-indigo text-lg font-extrabold text-linen"
          >
            Retomar rodada
          </button>
          <button
            type="button"
            onClick={onFinish}
            className="min-h-14 rounded-xl bg-indigo-deep text-lg font-extrabold text-linen"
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
