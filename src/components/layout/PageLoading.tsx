export function PageLoading({ label = "Chargement de la page…" }: { label?: string }) {
  return (
    <div className="loading-shell" role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      <div className="skeleton loading-shell__title" />
      <div className="skeleton loading-shell__line" />
      <div className="skeleton loading-shell__line" />
      <div className="skeleton loading-shell__card" />
    </div>
  );
}
