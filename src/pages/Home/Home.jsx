// src/pages/Home.jsx
import { useState, useEffect, useRef } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import MovieCard from '../../components/MovieCard/MovieCard';
import loadingSvg from '../../assets/loading.svg';
import './Home.css';
import FirebaseUploadButton from '@/components/FirebaseUploadButton';

import { app } from '../../firebase';
const db = getDatabase(app);

const ITEMS_PER_PAGE = 24;
const INITIAL_YEARS_BACK = 2;
const CHUNK_SIZE_YEARS = 2;
const MIN_YEAR = 1927;
const CURRENT_YEAR = 2026;

function Home() {
  const [bestPictureNominees, setBestPictureNominees] = useState([]);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [oldestLoadedYear, setOldestLoadedYear] = useState(CURRENT_YEAR + 1);
  const loaderRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      setIsLoading(true);
      setError(null);
      setBestPictureNominees([]);

      try {
        const start = CURRENT_YEAR - INITIAL_YEARS_BACK;
        const nominees = [];

        for (let y = CURRENT_YEAR; y >= start; y--) {
          const snapshot = await get(ref(db, `oscars/${y}`));
          if (snapshot.exists()) {
            const yearFilms = snapshot.val() || [];
            const bestPictureFilms = yearFilms.filter(film =>
              film.oscar?.some(nom => nom.name?.trim() === "Лучший фильм")
            );

            bestPictureFilms.forEach(film => {
              film.year = y;
              nominees.push(film);
            });
          }
        }

        if (cancelled) return;

        nominees.sort((a, b) => b.year - a.year);
        setBestPictureNominees(nominees);
        setOldestLoadedYear(nominees.length > 0 ? Math.min(...nominees.map(m => m.year)) : start);
      } catch (err) {
        console.error('Ошибка загрузки:', err);
        setError('Не удалось загрузить номинантов');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadInitial();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !isLoading && !isLoadingMore && oldestLoadedYear > MIN_YEAR) {
          console.log('Скролл до конца — подгружаем старые годы');
          loadOlderChunk();
        }
      },
      { threshold: 0.5, rootMargin: '400px' }
    );

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [bestPictureNominees, oldestLoadedYear, isLoading, isLoadingMore]);

  const loadOlderChunk = async () => {
    if (isLoadingMore || oldestLoadedYear <= MIN_YEAR) return;

    setIsLoadingMore(true);
    console.log('Подгрузка старых годов, текущий oldest:', oldestLoadedYear);

    try {
      const end = oldestLoadedYear - 1;
      const start = Math.max(MIN_YEAR, end - CHUNK_SIZE_YEARS + 1);

      const newNominees = [];

      for (let y = end; y >= start; y--) {
        const snapshot = await get(ref(db, `oscars/${y}`));
        if (snapshot.exists()) {
          const yearFilms = snapshot.val() || [];
          const bestPictureFilms = yearFilms.filter(film =>
            film.oscar?.some(nom => nom.name?.trim() === "Лучший фильм")
          );

          bestPictureFilms.forEach(film => {
            film.year = y;
            newNominees.push(film);
          });
        }
      }

      if (newNominees.length === 0) {
        console.log('Нет данных в диапазоне', start, '-', end);
        setOldestLoadedYear(MIN_YEAR - 1);
        return;
      }

      newNominees.sort((a, b) => b.year - a.year);

      setBestPictureNominees(prev => {
        const updated = [...prev, ...newNominees];
        const unique = updated.filter((v, i, a) => 
          a.findIndex(t => t.kinopoiskId === v.kinopoiskId) === i
        );
        return unique;
      });

      // Увеличиваем видимое количество, чтобы новые карточки сразу появились
      setVisibleCount(prev => prev + newNominees.length);

      setOldestLoadedYear(start);
      console.log('Подгружено номинантов:', newNominees.length, 'до года', start);
    } catch (err) {
      console.error('Ошибка подгрузки:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const hasMore = oldestLoadedYear > MIN_YEAR && !isLoadingMore;

  if (isLoading) {
    return (
      <div className="loading">
        <img src={loadingSvg} alt="Загрузка..." />
        <p style={{ color: '#777', fontSize: '1.1rem' }}>Загрузка номинантов...</p>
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

  return (
    <div className="home">
      <div className="movies-grid">
        {/* <FirebaseUploadButton /> */}
        {bestPictureNominees.slice(0, visibleCount).map((movie, idx) => (
          <MovieCard
            key={`${movie.kinopoiskId || 'nom'}-${idx}`}
            movie={movie}
          />
        ))}
      </div>

      {hasMore && (
        <div className="loading-more" ref={loaderRef} style={{ minHeight: '200px', padding: '40px 0' }}>
          {isLoadingMore
            ? 'Загружаем более ранние годы...'
            : `Загружено номинантов: ${bestPictureNominees.length}. Прокрутите вниз...`}
        </div>
      )}
    </div>
  );
}

export default Home;