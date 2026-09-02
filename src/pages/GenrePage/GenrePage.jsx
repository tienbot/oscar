// src/pages/GenrePage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { getDatabase, ref, get } from 'firebase/database';
import MovieCard from '../../components/MovieCard/MovieCard';
import loadingSvg from '../../assets/loading.svg';

// Подключи Firebase
import { app } from '../../firebase';
const db = getDatabase(app);

const ITEMS_PER_PAGE = 24;

// Глобальный кэш — загружается один раз
let globalCache = null;

function GenrePage() {
  const { slug } = useParams();

  const [films, setFilms] = useState([]);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const loaderRef = useRef(null);

  // Карта slug → реальное название жанра
  const genreMap = {
    drama: "драма",
    comedy: "комедия",
    melodrama: "мелодрама",
    biography: "биография",
    historical: "история",
    fantasy: "фантастика",
    thriller: "триллер",
    crime: "криминал",
    war: "военный",
    animation: "мультфильм",
    documentary: "документальный",
    musical: "мюзикл",
    sport: "спорт",
    adventure: "приключения",
    horror: "ужасы",
  };

  const genreName = genreMap[slug] || slug;

  useEffect(() => {
    document.title = `Оскар — жанр «${genreName}»`;
    return () => {
      document.title = 'Oscar Films';
    };
  }, [genreName]);

  useEffect(() => {
    let cancelled = false;

    async function loadGenreFilms() {
      setIsLoading(true);
      setError(null);

      try {
        // Если кэш уже есть — используем его
        if (!globalCache) {
          console.log('Загружаем все данные из Firebase...');
          const snapshot = await get(ref(db, 'oscars'));

          if (snapshot.exists()) {
            const allFilms = [];
            snapshot.forEach(child => {
              const yearFilms = child.val() || [];
              yearFilms.forEach(film => {
                if (film.kinopoiskId) {
                  allFilms.push(film);
                }
              });
            });

            globalCache = allFilms;
            console.log('Загружено фильмов из Firebase:', globalCache.length);
          }
        }

        if (cancelled) return;

        // Фильтруем по жанру
        const matchingFilms = globalCache.filter(film =>
          film.genres?.some(g =>
            g.genre.toLowerCase() === genreName.toLowerCase()
          )
        );

        // Сортируем от новых к старым
        matchingFilms.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));

        setFilms(matchingFilms);
      } catch (err) {
        console.error('Ошибка загрузки фильмов по жанру:', err);
        setError('Не удалось загрузить фильмы по жанру');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadGenreFilms();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Бесконечная прокрутка
  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (!entries[0].isIntersecting || isLoading || isLoadingMore) return;

        setIsLoadingMore(true);

        setTimeout(() => {
          setVisibleCount(prev => Math.min(prev + ITEMS_PER_PAGE, films.length));
          setIsLoadingMore(false);
        }, 300);
      },
      { threshold: 0.1 }
    );

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [films.length, visibleCount, isLoading, isLoadingMore]);

  const visibleFilms = films.slice(0, visibleCount);
  const hasMore = visibleCount < films.length;

  if (isLoading && films.length === 0) {
    return (
      <div className="loading">
        <img src={loadingSvg} alt="Загрузка..." />
        <p>Загрузка фильмов жанра «{genreName}»...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Ошибка</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (films.length === 0) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Фильмов в жанре «{genreName}» не найдено</h2>
        <p>Возможно, в номинациях Оскара таких фильмов нет</p>
      </div>
    );
  }

  return (
    <div className="genre-page">
      <h1>Оскар — жанр «{genreName}»</h1>
      <p className="total-count">Найдено фильмов: {films.length}</p>

      <div className="movies-grid">
        {visibleFilms.map((movie, idx) => (
          <MovieCard
            key={`${movie.kinopoiskId || 'g'}-${idx}`}
            movie={movie}
          />
        ))}
      </div>

      {hasMore && (
        <div className="loading-more" ref={loaderRef}>
          {isLoadingMore ? 'Загружаем...' : `Показано ${visibleCount} из ${films.length}`}
        </div>
      )}

      {!hasMore && visibleFilms.length > 0 && (
        <div className="end-message">
          Показаны все фильмы жанра «{genreName}»
        </div>
      )}
    </div>
  );
}

export default GenrePage;