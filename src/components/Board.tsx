import { boardCells, type RoundState } from "../engine";

const STATE_LABEL = {
  undrawn: "não sorteada",
  drawn: "sorteada",
  last: "última pedra",
} as const;

export function Board({ state }: { state: RoundState }) {
  const cells = boardCells(state);
  const columns =
    state.mode === 75
      ? "grid-flow-col grid-cols-5 grid-rows-[repeat(15,minmax(0,1fr))]"
      : "grid-cols-10";
  return (
    <section aria-labelledby="board-title" className="rounded-2xl bg-white p-3 shadow-sm">
      <h2 id="board-title" className="mb-2 text-base font-bold text-brand-900">
        Quadro de pedras
      </h2>
      {state.mode === 75 && (
        <div
          aria-hidden="true"
          className="mb-1 grid grid-cols-5 gap-1 text-center font-extrabold text-brand-700"
        >
          {["B", "I", "N", "G", "O"].map((letter) => (
            <span key={letter}>{letter}</span>
          ))}
        </div>
      )}
      <ol
        data-testid="board"
        className={`grid ${columns} gap-1`}
        aria-label={`Quadro com ${state.mode} pedras`}
      >
        {cells.map((cell) => {
          const base =
            "relative flex aspect-square min-h-7 items-center justify-center rounded-md text-sm font-semibold sm:text-base";
          let look = "bg-slate-100 text-slate-600";
          if (cell.state === "drawn") look = "bg-brand-700 text-white";
          if (cell.state === "last") look = "bg-amber-400 text-brand-900 ring-4 ring-amber-600";
          const prendaLook = cell.prenda
            ? "outline-3 outline-dashed outline-pink-600 outline-offset-[-3px]"
            : "";
          return (
            <li
              key={cell.ball}
              data-testid={`cell-${cell.ball}`}
              data-state={cell.state}
              data-prenda={cell.prenda ? "true" : "false"}
              aria-label={`Pedra ${cell.ball}: ${STATE_LABEL[cell.state]}${cell.prenda ? ", prenda" : ""}`}
              className={`${base} ${look} ${prendaLook}`}
            >
              {cell.ball}
              {cell.prenda && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0.5 text-[9px] leading-none text-pink-600 sm:text-xs"
                >
                  ★
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <Legend />
    </section>
  );
}

function Legend() {
  const item = "flex items-center gap-2";
  const swatch = "inline-block h-5 w-5 shrink-0 rounded";
  return (
    <ul
      data-testid="legend"
      aria-label="Legenda do quadro"
      className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-slate-700"
    >
      <li className={item}>
        <span aria-hidden="true" className={`${swatch} bg-slate-100 ring-1 ring-slate-300`} />
        Não sorteada
      </li>
      <li className={item}>
        <span aria-hidden="true" className={`${swatch} bg-brand-700`} />
        Sorteada
      </li>
      <li className={item}>
        <span aria-hidden="true" className={`${swatch} bg-amber-400 ring-2 ring-amber-600`} />
        Última pedra
      </li>
      <li className={item}>
        <span
          aria-hidden="true"
          className={`${swatch} bg-white outline-3 outline-dashed outline-pink-600 outline-offset-[-3px]`}
        />
        Prenda ★
      </li>
    </ul>
  );
}
