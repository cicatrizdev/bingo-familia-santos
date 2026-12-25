export function Header() {
  return (
    <header className="border-gold border-b-4 bg-indigo-deep px-4 py-2 text-linen shadow-sm">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-center gap-3 sm:gap-4">
        <picture className="shrink-0">
          <source srcSet="/logo-estandarte.webp" type="image/webp" />
          <img
            src="/logo-estandarte.png"
            alt=""
            width={777}
            height={1024}
            decoding="async"
            data-testid="header-logo"
            className="block h-16 w-auto sm:h-24"
          />
        </picture>
        <h1 className="text-xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">
          Bingo da Família Santos
        </h1>
      </div>
    </header>
  );
}
