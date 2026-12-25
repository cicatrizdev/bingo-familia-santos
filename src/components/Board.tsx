import { boardCells, type RoundState } from "../engine";

const STATE_LABEL = {
  undrawn: "não sorteada",
  drawn: "sorteada",
  last: "última pedra",
} as const;

/** Star colour per cell background, chosen for crisp contrast. */
const STAR_COLOR = {
  undrawn: "text-terra-deep",
  drawn: "text-gold-light",
  last: "text-indigo-deep",
} as const;

export function Board({ state }: { state: RoundState }) {
  const cells = boardCells(state);
  const columns =
    state.mode === 75
      ? "grid-flow-col grid-cols-5 grid-rows-[repeat(15,minmax(0,1fr))]"
      : "grid-cols-10";
  return (
    <section
      aria-labelledby="board-title"
      className="rounded-2xl border border-line bg-linen p-3 shadow-sm"
    >
      <h2 id="board-title" className="mb-2 text-base font-bold text-indigo-deep">
        Quadro de pedras
      </h2>
      {state.mode === 75 && (
        <div
          aria-hidden="true"
          className="mb-1 grid grid-cols-5 gap-1 text-center font-extrabold text-indigo"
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
          // On tablet the 75-ball board (5 x 15) would make square tiles ~120 px
          // tall; cap them so the board needs less scrolling while staying >= 44 px.
          const shape =
            state.mode === 75 ? "aspect-square md:aspect-auto md:h-14" : "aspect-square";
          const base = `relative flex ${shape} min-h-7 items-center justify-center rounded-md border text-sm font-bold tabular-nums sm:text-base`;
          let look = "border-line bg-linen-deep text-ink-soft";
          if (cell.state === "drawn") look = "border-indigo-deep bg-indigo text-linen";
          if (cell.state === "last")
            look = "border-gold bg-gold-light text-indigo-deep ring-3 ring-gold";
          const prendaLook = cell.prenda
            ? "outline-3 outline-dashed outline-terra outline-offset-[-3px]"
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
                  data-testid={`star-${cell.ball}`}
                  className={`absolute top-0 right-0.5 text-[9px] leading-none sm:text-xs ${STAR_COLOR[cell.state]}`}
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
  const swatch = "inline-block h-5 w-5 shrink-0 rounded border";
  return (
    <ul
      data-testid="legend"
      aria-label="Legenda do quadro"
      className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-ink"
    >
      <li className={item}>
        <span aria-hidden="true" className={`${swatch} border-line bg-linen-deep`} />
        Não sorteada
      </li>
      <li className={item}>
        <span aria-hidden="true" className={`${swatch} border-indigo-deep bg-indigo`} />
        Sorteada
      </li>
      <li className={item}>
        <span
          aria-hidden="true"
          className={`${swatch} border-gold bg-gold-light ring-2 ring-gold`}
        />
        Última pedra
      </li>
      <li className={item}>
        <span
          aria-hidden="true"
          className={`${swatch} relative border-line bg-linen-deep outline-3 outline-dashed outline-terra outline-offset-[-3px]`}
        >
          <span className="absolute top-0 right-0 text-[8px] leading-none text-terra-deep">★</span>
        </span>
        Prenda ★
      </li>
    </ul>
  );
}
