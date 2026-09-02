import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getOscarsByRange } from '../../data/oscars-loader.js';
import MovieCard from '../../components/MovieCard/MovieCard';
import PersonCard from '../../components/PersonCard/PersonCard';
import loadingSvg from '../../assets/loading.svg';

const MIN_YEAR = 1927;
const MAX_YEAR = 2026;

function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';

  const [movies, setMovies] = useState([]);
  const [people, setPeople] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!query) {
      setMovies([]);
      setPeople([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function performSearch() {
      setIsLoading(true);
      setError(null);
      setMovies([]);
      setPeople([]);

      try {
        // Загружаем все данные за всё время
        const allData = await getOscarsByRange(MIN_YEAR, MAX_YEAR);

        if (cancelled) return;

        const { foundMovies, foundPeople } = processSearch(allData, query.toLowerCase());
        setMovies(foundMovies);
        setPeople(foundPeople);
      } catch (err) {
        console.error('Ошибка поиска:', err);
        setError('Не удалось загрузить данные для поиска');
      } finally {
        setIsLoading(false);
      }
    }

    performSearch();

    return () => {
      cancelled = true;
    };
  }, [query]);

  const processSearch = (data, q) => {
    const movieMap = new Map();
    const personMap = new Map();

    data.forEach(group => {
      group.films?.forEach(film => {
        const filmKey = film.kinopoiskId || `${film.nameRu || film.nameOriginal || 'no-name'}-${film.year || 'noyear'}`;

        // ─── Поиск по фильмам ────────────────────────────────────────
        const lowerRu = (film.nameRu || '').toLowerCase();
        const lowerOrig = (film.nameOriginal || '').toLowerCase();

        if (
          lowerRu.includes(q) ||
          lowerOrig.includes(q) ||
          String(film.year || '').includes(q) ||
          film.oscar?.some(n => (n.name || '').toLowerCase().includes(q)) ||
          film.countries?.some(c => (c.country || '').toLowerCase().includes(q))
        ) {
          if (!movieMap.has(filmKey)) {
            movieMap.set(filmKey, film);
          }
        }

        // ─── Поиск по людям ──────────────────────────────────────────
        // 1. Из номинаций oscar
        film.oscar?.forEach(nom => {
          nom.persons?.forEach(p => {
            const pRu = (p.nameRu || '').toLowerCase();
            const pEn = (p.nameEn || '').toLowerCase();
            const pKey = p.id || p.kinopoiskId || `${pRu || pEn || 'noname'}`;

            if (pRu.includes(q) || pEn.includes(q)) {
              if (!personMap.has(pKey)) {
                personMap.set(pKey, {
                  ...p,
                  filmContext: film,
                  nominationContext: nom.name || 'Номинация',
                });
              }
            }
          });
        });

        // 2. Из поля actor (если есть)
        film.actor?.forEach(a => {
          const aRu = (a.nameRu || '').toLowerCase();
          const aEn = (a.nameEn || '').toLowerCase();
          const aKey = a.id || a.kinopoiskId || `${aRu || aEn || 'noname'}`;

          if (aRu.includes(q) || aEn.includes(q)) {
            if (!personMap.has(aKey)) {
              personMap.set(aKey, {
                ...a,
                filmContext: film,
                nominationContext: 'Актёр фильма',
              });
            }
          }
        });
      });
    });

    return {
      foundMovies: Array.from(movieMap.values()).sort((a, b) => (b.year || 0) - (a.year || 0)),
      foundPeople: Array.from(personMap.values()).sort((a, b) => (b.filmContext?.year || 0) - (a.filmContext?.year || 0)),
    };
  };

  if (isLoading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img src={loadingSvg} alt="Загрузка..." style={{ width: '64px' }} />
        <p style={{ marginTop: '20px', fontSize: '1.2rem' }}>
          Поиск «{query}»...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Ошибка</h1>
        <p>{error}</p>
      </div>
    );
  }

  const total = movies.length + people.length;

  if (total === 0) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center' }}>
        <h1>Ничего не найдено по запросу «{query}»</h1>
        <p style={{ color: '#888', marginTop: '16px' }}>
          Попробуйте изменить запрос или проверить написание
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1 style={{ marginBottom: '32px' }}>
        Результаты поиска по «{query}» ({total})
      </h1>

      {/* Люди */}
      {people.length > 0 && (
        <section style={{ marginBottom: '64px' }}>
          <h2 style={{ marginBottom: '20px' }}>Люди ({people.length})</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '24px',
            }}
          >
            {people.map((entry, idx) => (
              <PersonCard
                key={`person-${entry.id || entry.kinopoiskId || idx}`}
                movie={entry.filmContext}
                person={entry}                     // ← передаём персону напрямую
                nominationContext={entry.nominationContext}
              />
            ))}
          </div>
        </section>
      )}

      {/* Фильмы */}
      {movies.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '20px' }}>Фильмы ({movies.length})</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '24px',
            }}
          >
            {movies.map((movie, idx) => (
              <MovieCard
                key={`movie-${movie.kinopoiskId || idx}`}
                movie={movie}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default SearchPage;