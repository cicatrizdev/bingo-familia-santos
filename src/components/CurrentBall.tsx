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
        prenda ? "bg-pink-600 text-white ring-4 ring-pink-300" : "bg-brand-900 text-white"
      }`}
    >
      <p className="text-sm font-semibold tracking-wide uppercase opacity-80">
        {last === null ? "Aguardando o primeiro sorteio" : "Última pedra sorteada"}
      </p>
      <p className="flex items-baseline justify-center gap-3 leading-none font-black">
        {letter !== null && (
          <span data-testid="current-letter" className="text-6xl sm:text-7xl">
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
          className="mt-3 inline-block rounded-full bg-white px-6 py-2 text-4xl font-black tracking-wider text-pink-700 sm:text-5xl"
        >
          PRENDA!
        </p>
      )}
    </section>
  );
}
