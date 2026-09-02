// src/pages/SearchPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getDatabase, ref, get } from 'firebase/database';
import MovieCard from '../../components/MovieCard/MovieCard';
import PersonCard from '../../components/PersonCard/PersonCard';
import loadingSvg from '../../assets/loading.svg';
// import './SearchPage.css';

// Подключи Firebase
import { app } from '../../firebase';
const db = getDatabase(app);

// Глобальный кэш — загружается один раз
let globalCache = null;

function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';

  const [results, setResults] = useState({ films: [], persons: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const loaderRef = useRef(null);

  useEffect(() => {
    if (!query) {
      setLoading(false);
      return;
    }

    async function performSearch() {
      setLoading(true);
      setError(null);

      try {
        // Если кэш уже есть — используем его
        if (!globalCache) {
          console.log('Загружаем все данные из Firebase для поиска...');
          const snapshot = await get(ref(db, 'oscars'));
          if (snapshot.exists()) {
            const allFilms = [];
            snapshot.forEach(child => {
              const yearFilms = child.val() || [];
              yearFilms.forEach(film => {
                if (film.kinopoiskId) allFilms.push(film);
              });
            });

            globalCache = allFilms;
            console.log('Загружено фильмов из Firebase:', globalCache.length);
          } else {
            setError('Данные в базе не найдены');
            setLoading(false);
            return;
          }
        }

        const lowerQuery = query.toLowerCase();

        // Фильтруем фильмы
        const matchingFilms = globalCache.filter(film => {
          const nameRu = (film.nameRu || '').toLowerCase();
          const nameEn = (film.nameOriginal || '').toLowerCase();
          return nameRu.includes(lowerQuery) || nameEn.includes(lowerQuery);
        });

        // Фильтруем персоны (актёры, режиссёры, сценаристы и т.д.)
        const matchingPersons = [];
        const personMap = new Map(); // чтобы не дублировать персоны

        globalCache.forEach(film => {
          // Актёры
          film.actor?.forEach(p => {
            const nameRu = (p.nameRu || '').toLowerCase();
            const nameEn = (p.nameEn || '').toLowerCase();
            if (nameRu.includes(lowerQuery) || nameEn.includes(lowerQuery)) {
              const pid = p.id || p.kinopoiskId;
              if (pid && !personMap.has(pid)) {
                personMap.set(pid, p);
                matchingPersons.push(p);
              }
            }
          });

          // Режиссёры
          film.director?.forEach(p => {
            const nameRu = (p.nameRu || '').toLowerCase();
            const nameEn = (p.nameEn || '').toLowerCase();
            if (nameRu.includes(lowerQuery) || nameEn.includes(lowerQuery)) {
              const pid = p.id || p.kinopoiskId;
              if (pid && !personMap.has(pid)) {
                personMap.set(pid, p);
                matchingPersons.push(p);
              }
            }
          });

          // Можно добавить writer, producer и т.д. по аналогии
        });

        setResults({
          films: matchingFilms,
          persons: matchingPersons,
        });
      } catch (err) {
        console.error('Ошибка поиска:', err);
        setError('Не удалось выполнить поиск');
      } finally {
        setLoading(false);
      }
    }

    performSearch();
  }, [query]);

  // Бесконечный скролл (если нужно показать больше результатов)
  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (!entries[0].isIntersecting || loading) return;
        setVisibleCount(prev => prev + 20); // подгружаем по 20
      },
      { threshold: 0.1 }
    );

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [loading]);

  const visibleFilms = results.films.slice(0, visibleCount);
  const visiblePersons = results.persons.slice(0, visibleCount);
  const hasMore = visibleCount < (results.films.length + results.persons.length);

  if (loading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img src={loadingSvg} alt="Загрузка..." />
        <p>Поиск по запросу «{query}»...</p>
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

  if (!query) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Введите запрос для поиска</h2>
      </div>
    );
  }

  if (results.films.length === 0 && results.persons.length === 0) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Ничего не найдено по запросу «{query}»</h2>
        <p>Попробуйте изменить запрос</p>
      </div>
    );
  }

  return (
    <div className="search-page">
      <h1>Результаты поиска: «{query}»</h1>

      {results.films.length > 0 && (
        <section>
          <h2>Фильмы ({results.films.length})</h2>
          <div className="movies-grid">
            {visibleFilms.map((movie, idx) => (
              <MovieCard
                key={`${movie.kinopoiskId || 's'}-${idx}`}
                movie={movie}
              />
            ))}
          </div>
        </section>
      )}

      {results.persons.length > 0 && (
        <section style={{ marginBottom: '64px' }}>
          <h2 style={{ marginBottom: '20px' }}>Персоны ({results.persons.length})</h2>
          <div className="persons-grid"
          style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '24px',
            }}>
            {visiblePersons.map((person, idx) => (
              <PersonCard
                key={`${person.id || person.kinopoiskId || 'p'}-${idx}`}
                movie={person.filmContext}
                person={person}
                nominationContext={person.nominationContext}
              />
            ))}
          </div>
        </section>
      )}

      {hasMore && (
        <div className="loading-more" ref={loaderRef}>
          {loading ? 'Загрузка...' : 'Прокрутите вниз для загрузки ещё'}
        </div>
      )}
    </div>
  );
}

export default SearchPage;