export default function PlataformaLoading() {
  return (
    <main aria-busy="true" aria-label="Carregando perfis" className="min-h-screen bg-[#09090b] px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 h-10 w-full animate-pulse rounded-xl bg-white/10" />
        <div className="mb-3 h-9 w-40 animate-pulse rounded bg-white/10" />
        <div className="mb-8 h-5 w-72 max-w-full animate-pulse rounded bg-white/10" />
        <div className="mb-6 h-11 w-full max-w-md animate-pulse rounded-lg bg-white/10" />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <li key={index} className="overflow-hidden rounded-xl bg-white/5">
              <div className="aspect-[3/4] animate-pulse bg-white/10" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
