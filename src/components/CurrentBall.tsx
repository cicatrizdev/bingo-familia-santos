import { isPrendaCallout, lastDrawn, letterFor, type RoundState } from "../engine";

export function CurrentBall({ state }: { state: RoundState }) {
  const last = lastDrawn(state);
  const letter = last === null ? null : letterFor(state.mode, last);
  const prenda = isPrendaCallout(state);
  return (
    <section
      aria-live="polite"
      data-testid="current-ball"
      className={`rounded-2xl p-4 text-center shadow-sm ${
        prenda ? "bg-terra text-linen ring-4 ring-gold-light" : "bg-indigo-deep text-linen"
      }`}
    >
      <p className="text-sm font-semibold tracking-wide uppercase opacity-80">
        {last === null ? "Aguardando o primeiro sorteio" : "Última pedra sorteada"}
      </p>
      <p className="flex items-baseline justify-center gap-3 leading-none font-black tabular-nums">
        {letter !== null && (
          <span
            data-testid="current-letter"
            className={`text-6xl sm:text-7xl ${prenda ? "" : "text-gold-light"}`}
          >
            {letter}
          </span>
        )}
        <span data-testid="current-number" className="text-8xl sm:text-9xl">
          {last === null ? "—" : last}
        </span>
      </p>
      {prenda && (
        <p
          data-testid="prenda-callout"
          className="mt-3 inline-block rounded-full bg-linen px-6 py-2 text-4xl font-black tracking-wider text-terra-deep sm:text-5xl"
        >
          PRENDA!
        </p>
      )}
    </section>
  );
}
