const PLACEHOLDER = {
  name: "unknown",
  height: null,
  mass: null,
  birthYear: null,
  gender: null,
  homeworld: null,
  films: [],
};

const FILM_TITLES = {
  1: "A New Hope",
  2: "The Empire Strikes Back",
  3: "Return of the Jedi",
  4: "The Phantom Menace",
  5: "Attack of the Clones",
  6: "Revenge of the Sith",
};

const CF_CACHE = { cf: { cacheTtl: 86400, cacheEverything: true } };

const clean = (val) => (!val || val === "unknown" || val === "n/a" ? null : val);

function isTrustedSwapiUrl(rawUrl) {
  try {
    const { protocol, hostname } = new URL(rawUrl);
    return protocol === "https:" && (hostname === "swapi.dev" || hostname === "swapi.info");
  } catch {
    return false;
  }
}

async function fetchJsonWithFallback(id) {
  try {
    const res = await fetch(`https://swapi.dev/api/people/${id}/`, CF_CACHE);
    if (res.ok) return await res.json();
  } catch {}

  const fallbackRes = await fetch(`https://swapi.info/api/people/${id}`, CF_CACHE);
  if (!fallbackRes.ok) throw new Error("SWAPI unavailable");
  return await fallbackRes.json();
}

export async function getCharacter(id) {
  try {
    const person = await fetchJsonWithFallback(id);

    let homeworld = null;
    if (person.homeworld && isTrustedSwapiUrl(person.homeworld)) {
      try {
        const hwRes = await fetch(person.homeworld, CF_CACHE);
        if (hwRes.ok) {
          const hw = await hwRes.json();
          homeworld = {
            name: clean(hw.name),
            climate: clean(hw.climate),
            terrain: clean(hw.terrain),
            population: clean(hw.population),
          };
        }
      } catch {}
    }

    const films = (person.films || [])
      .map((url) => {
        const match = String(url).match(/\/(\d+)\/?$/);
        return match ? FILM_TITLES[match[1]] || FILM_TITLES[Number(match[1])] : null;
      })
      .filter(Boolean)
      .slice(0, 3);

    return {
      name: clean(person.name) || PLACEHOLDER.name,
      height: clean(person.height),
      mass: clean(person.mass),
      birthYear: clean(person.birth_year),
      gender: clean(person.gender),
      homeworld,
      films,
    };
  } catch {
    return PLACEHOLDER;
  }
}
