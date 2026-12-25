import { useState } from "react";
import { allBalls, type BingoMode, formatBall, type RoundState } from "../engine";

interface Props {
  state: RoundState;
  onMode: (mode: BingoMode) => void;
  onTogglePrenda: (ball: number) => void;
  onRandomPrendas: (count: number) => void;
  onClearPrendas: () => void;
  onStart: () => void;
}

export function SetupScreen({
  state,
  onMode,
  onTogglePrenda,
  onRandomPrendas,
  onClearPrendas,
  onStart,
}: Props) {
  const [countText, setCountText] = useState("3");
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    const count = Number(countText);
    if (countText.trim() === "" || !Number.isInteger(count) || count < 0 || count > state.mode) {
      setError(`Escolha uma quantidade entre 0 e ${state.mode}.`);
      return;
    }
    setError(null);
    onRandomPrendas(count);
  };

  const modeButton = (mode: BingoMode, title: string, subtitle: string) => {
    const selected = state.mode === mode;
    return (
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onMode(mode)}
        className={`min-h-16 flex-1 rounded-xl border-2 px-3 py-2 text-left ${
          selected
            ? "border-brand-700 bg-brand-700 text-white"
            : "border-brand-200 bg-white text-brand-900"
        }`}
      >
        <span className="block text-lg font-extrabold">{title}</span>
        <span className="block text-sm opacity-90">{subtitle}</span>
      </button>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-3 py-4" data-testid="setup">
      <section aria-labelledby="mode-title" className="rounded-2xl bg-white p-3 shadow-sm">
        <h2 id="mode-title" className="mb-2 text-lg font-bold text-brand-900">
          1. Quantidade de pedras
        </h2>
        <div className="flex gap-2">
          {modeButton(75, "75 bolas", "B-I-N-G-O, 1 a 75")}
          {modeButton(90, "90 bolas", "1 a 90, sem letras")}
        </div>
      </section>

      <section aria-labelledby="prendas-title" className="rounded-2xl bg-white p-3 shadow-sm">
        <h2 id="prendas-title" className="mb-1 text-lg font-bold text-brand-900">
          2. Prendas (opcional)
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          Toque nos números para escolher as prendas, ou sorteie uma quantidade aleatória. Dá para
          ajustar antes de iniciar.
        </p>

        <div className="mb-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-sm font-semibold text-slate-700">
            Quantidade aleatória
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={state.mode}
              value={countText}
              onChange={(event) => setCountText(event.target.value)}
              className="mt-1 h-11 w-28 rounded-lg border-2 border-slate-300 px-3 text-lg"
            />
          </label>
          <button
            type="button"
            onClick={generate}
            className="min-h-11 rounded-lg bg-pink-600 px-4 font-bold text-white"
          >
            Sortear prendas
          </button>
          <button
            type="button"
            onClick={onClearPrendas}
            disabled={state.prendas.length === 0}
            className="min-h-11 rounded-lg border-2 border-slate-300 px-4 font-semibold text-slate-700 disabled:opacity-40"
          >
            Limpar prendas
          </button>
        </div>
        {error !== null && (
          <p role="alert" className="mb-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <p data-testid="setup-prendas" className="mb-2 text-sm font-semibold text-brand-900">
          Prendas escolhidas ({state.prendas.length}):{" "}
          {state.prendas.length === 0
            ? "nenhuma"
            : state.prendas.map((p) => formatBall(state.mode, p)).join(", ")}
        </p>

        <fieldset>
          <legend className="sr-only">Selecionar prendas manualmente</legend>
          <div
            data-testid="prenda-selector"
            className={`grid gap-1.5 ${state.mode === 75 ? "grid-cols-5 sm:grid-cols-8" : "grid-cols-6 sm:grid-cols-10"}`}
          >
            {allBalls(state.mode).map((ball) => {
              const selected = state.prendas.includes(ball);
              return (
                <button
                  key={ball}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Prenda ${ball}`}
                  onClick={() => onTogglePrenda(ball)}
                  className={`flex aspect-square min-h-8 items-center justify-center rounded-md text-sm font-semibold ${
                    selected
                      ? "bg-pink-600 text-white outline-3 outline-pink-800 outline-offset-[-3px]"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {ball}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <button
        type="button"
        onClick={onStart}
        className="min-h-14 rounded-2xl bg-brand-700 text-xl font-extrabold text-white shadow"
      >
        Iniciar rodada
      </button>
    </main>
  );
}
