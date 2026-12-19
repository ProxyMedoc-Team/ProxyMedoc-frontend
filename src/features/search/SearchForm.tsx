export function SearchForm({ q = "", city = "" }: { q?: string; city?: string }) {
  return (
    <form className="search-bar" action="/rechercher" method="get" role="search">
      <label className="visually-hidden" htmlFor="q">
        Médicament ou molécule
      </label>
      <input
        id="q"
        name="q"
        type="search"
        placeholder="Paracétamol, amoxicilline…"
        defaultValue={q}
        autoComplete="off"
        required
      />
      <label className="visually-hidden" htmlFor="city">
        Ville
      </label>
      <select id="city" name="city" defaultValue={city}>
        <option value="">Toutes les villes</option>
        <option value="Douala">Douala</option>
        <option value="Yaoundé">Yaoundé</option>
      </select>
      <button className="button button--primary" type="submit">
        Rechercher
      </button>
    </form>
  );
}
