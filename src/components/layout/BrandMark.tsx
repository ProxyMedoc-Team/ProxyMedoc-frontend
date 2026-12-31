/** Logo de la maquette : une croix claire dans un carré vert arrondi. */
export function BrandMark() {
  return (
    <span className="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" focusable="false">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </span>
  );
}
