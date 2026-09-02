// src/pages/Person/PersonPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { getDatabase, ref, get } from 'firebase/database';
import loadingSvg from '@/assets/loading.svg';
import MovieCard from '@/components/MovieCard/MovieCard';
import './Person.css';

// Подключи Firebase (замени путь на свой)
import { app } from '../../firebase';
const db = getDatabase(app);

// Глобальный кэш — все фильмы загружаются один раз
let globalCache = null;

// Глобальный индекс: personId → { person, films }
let personIndex = null;

// Сколько фильмов показывать сразу и подгружать за раз
const INITIAL_FILMS_COUNT = 12;
const FILMS_CHUNK_SIZE = 12;

function PersonPage() {
  const { personId } = useParams();
  const { state } = useLocation(); // данные из карточки PersonCard

  const [personData, setPersonData] = useState(state || null);
  const [allFilms, setAllFilms] = useState([]);          // полный список фильмов персоны
  const [visibleFilms, setVisibleFilms] = useState([]);  // видимые на экране
  const [visibleCount, setVisibleCount] = useState(INITIAL_FILMS_COUNT);
  const [loading, setLoading] = useState(!state);        // если state есть — сразу не грузим
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const loaderRef = useRef(null);

  useEffect(() => {
    // Если данные уже пришли через state — используем их мгновенно
    if (state && (state.id || state.kinopoiskId) === personId) {
      setPersonData(state);
      setLoading(false);

      if (state.films && Array.isArray(state.films)) {
        const sorted = [...state.films].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
        setAllFilms(sorted);
        setVisibleFilms(sorted.slice(0, INITIAL_FILMS_COUNT));
      }
      return;
    }

    // Если state нет или ID не совпадает — ищем в базе
    async function loadPerson() {
      setLoading(true);
      setError(null);

      try {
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
            console.log('Загружено фильмов:', globalCache.length);

            // Строим индекс персон (актёры + режиссёры + номинации)
            personIndex = {};
            globalCache.forEach(film => {
              const addedTo = new Set();

              // Актёры
              film.actor?.forEach(p => {
                const pid = String(p.id || p.kinopoiskId);
                if (!pid) return;
                if (!personIndex[pid]) {
                  personIndex[pid] = { person: p, films: [] };
                }
                if (!addedTo.has(pid)) {
                  personIndex[pid].films.push(film);
                  addedTo.add(pid);
                }
              });

              // Режиссёры (можно добавить writer, producer и т.д.)
              film.director?.forEach(p => {
                const pid = String(p.id || p.kinopoiskId);
                if (!pid) return;
                if (!personIndex[pid]) {
                  personIndex[pid] = { person: p, films: [] };
                }
                if (!addedTo.has(pid)) {
                  personIndex[pid].films.push(film);
                  addedTo.add(pid);
                }
              });

              // Номинации Оскар (на всякий случай)
              film.oscar?.forEach(nom => {
                nom.persons?.forEach(p => {
                  const pid = String(p.id || p.kinopoiskId);
                  if (!pid) return;
                  if (!personIndex[pid]) {
                    personIndex[pid] = { person: p, films: [] };
                  }
                  if (!addedTo.has(pid)) {
                    personIndex[pid].films.push(film);
                    addedTo.add(pid);
                  }
                });
              });
            });

            console.log('Построен индекс персон:', Object.keys(personIndex).length);
          } else {
            setError('Данные в базе не найдены');
            setLoading(false);
            return;
          }
        }

        const found = personIndex?.[personId];
        if (found) {
          setPersonData(found.person);

          // Сортируем все фильмы от новых к старым
          const sortedFilms = [...found.films].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
          setAllFilms(sortedFilms);
          setVisibleFilms(sortedFilms.slice(0, INITIAL_FILMS_COUNT));
        } else {
          setError('Персона не найдена');
        }
      } catch (err) {
        console.error('Ошибка загрузки персоны:', err);
        setError('Не удалось загрузить данные о персоне');
      } finally {
        setLoading(false);
      }
    }

    loadPerson();
  }, [personId, state]);

  // Подгрузка при скролле
  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !loading && !loadingMore && visibleCount < allFilms.length) {
          setLoadingMore(true);
          setTimeout(() => {
            const nextCount = Math.min(visibleCount + FILMS_CHUNK_SIZE, allFilms.length);
            setVisibleCount(nextCount);
            setVisibleFilms(allFilms.slice(0, nextCount));
            setLoadingMore(false);
          }, 300); // небольшая задержка для плавности
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [allFilms, visibleCount, loading, loadingMore]);

  if (loading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img src={loadingSvg} alt="Загрузка..." />
      </div>
    );
  }

  if (error || !personData) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Ошибка</h1>
        <p>{error || 'Персона не найдена'}</p>
      </div>
    );
  }

  return (
    <div className="person-page">
      <div className="person-header">
        <div className="person-column-left">
          <div className="person-poster-section">
            <div className="poster-wrapper">
              <img
                src={personData.posterUrl || personData.posterUrlPreview || '/placeholder-person.jpg'}
                alt={personData.nameRu || personData.nameEn}
                className="person-poster-img"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <div className="person-column-right">
          <h1 className="person-title">{personData.nameRu || personData.nameEn}</h1>
          <h2 className='person-original'>{personData.nameEn}</h2>
          <div className="person-meta">
            {personData.profession && <p><strong>Профессия:</strong> {personData.profession}</p>}
            {personData.birthday && <p><strong>Дата рождения:</strong> {personData.birthday}</p>}
            {personData.deathday && <p><strong>Дата смерти:</strong> {personData.deathday}</p>}
            {personData.nationality && <p><strong>Национальность:</strong> {personData.nationality}</p>}
          </div>
        </div>
      </div>

      {/* Фильмы с участием */}
      {allFilms.length > 0 ? (
        <div className="person-films">
          <h3>Фильмы с участием ({allFilms.length})</h3>

          <div className="movies-grid">
            {visibleFilms.map((film, idx) => {
              // Ищем номинацию, связанную именно с этой персоной
              const nomination = film.oscar?.find(n => 
                n.persons?.some(p => String(p.id || p.kinopoiskId) === personId)
              ) || { name: 'Участие', win: false };

              return (
                <div key={film.kinopoiskId || idx} className="person-film-wrapper">
                  <div className={`nomination-badge ${nomination.win ? 'winner' : ''}`}>
                      {nomination.name}
                      {nomination.win}
                    </div>
                  <MovieCard
                    movie={film}
                    isWinner={nomination.win}
                  />
                </div>
              );
            })}
          </div>

          {loadingMore && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <img src={loadingSvg} alt="Загрузка..." />
            </div>
          )}
        </div>
      ) : (
        <p>Фильмов с участием не найдено</p>
      )}

      {/* Невидимый элемент внизу для скролла */}
      {visibleCount < allFilms.length && (
        <div 
          ref={loaderRef} 
          style={{ height: '100px', textAlign: 'center', padding: '20px' }}
        />
      )}
    </div>
  );
}

export default PersonPage;