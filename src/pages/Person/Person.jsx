// src/pages/Person/PersonPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { getDatabase, ref, get } from 'firebase/database';
import loadingSvg from '@/assets/loading.svg';
import MovieCard from '@/components/MovieCard/MovieCard';
import './Person.css';

// Подключи Firebase
import { app } from '../../firebase';
const db = getDatabase(app);

// Глобальный кэш — все фильмы и церемонии загружаются один раз
let globalCache = null;          // фильмы из oscars/*
let globalCeremoniesCache = null; // церемонии из ceremonies/0/films

// Глобальный индекс: personId → { person, films, ceremonies }
let personIndex = null;

const INITIAL_FILMS_COUNT = 12;
const FILMS_CHUNK_SIZE = 12;

const INITIAL_CEREMONIES_COUNT = 6;
const CEREMONIES_CHUNK_SIZE = 6;

function PersonPage() {
  const { personId } = useParams();
  const { state } = useLocation();

  const [personData, setPersonData] = useState(state || null);
  const [allFilms, setAllFilms] = useState([]);
  const [visibleFilms, setVisibleFilms] = useState([]);
  const [visibleFilmsCount, setVisibleFilmsCount] = useState(INITIAL_FILMS_COUNT);

  const [allCeremonies, setAllCeremonies] = useState([]);
  const [visibleCeremonies, setVisibleCeremonies] = useState([]);
  const [visibleCeremoniesCount, setVisibleCeremoniesCount] = useState(INITIAL_CEREMONIES_COUNT);

  const [loading, setLoading] = useState(true);
  const [loadingMoreFilms, setLoadingMoreFilms] = useState(false);
  const [loadingMoreCeremonies, setLoadingMoreCeremonies] = useState(false);
  const [error, setError] = useState(null);

  const filmsLoaderRef = useRef(null);
  const ceremoniesLoaderRef = useRef(null);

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

      // Если в state есть церемонии — тоже сразу показываем
      if (state.ceremonies && Array.isArray(state.ceremonies)) {
        const sortedCer = [...state.ceremonies].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
        setAllCeremonies(sortedCer);
        setVisibleCeremonies(sortedCer.slice(0, INITIAL_CEREMONIES_COUNT));
      }
      return;
    }

    // Если state нет — загружаем из Firebase
    async function loadPerson() {
      setLoading(true);
      setError(null);

      try {
        // 1. Загружаем фильмы (oscars/*)
        if (!globalCache) {
          console.log('Загружаем фильмы из Firebase...');
          const filmsSnap = await get(ref(db, 'oscars'));
          if (filmsSnap.exists()) {
            const allFilms = [];
            filmsSnap.forEach(child => {
              const yearFilms = child.val() || [];
              yearFilms.forEach(film => {
                if (film.kinopoiskId) allFilms.push(film);
              });
            });
            globalCache = allFilms;
            console.log('Загружено фильмов:', globalCache.length);
          }
        }

        // 2. Загружаем церемонии (ceremonies/0/films)
        if (!globalCeremoniesCache) {
          console.log('Загружаем церемонии из Firebase...');
          const cerSnap = await get(ref(db, 'ceremonies/0'));
          if (cerSnap.exists()) {
            const ceremonies = cerSnap.val()?.films || [];
            globalCeremoniesCache = ceremonies.filter(c => c && c.year);
            console.log('Загружено церемоний:', globalCeremoniesCache.length);
          }
        }

        // 3. Строим индекс для персоны
        if (!personIndex) {
          personIndex = {};

          // Фильмы
          globalCache?.forEach(film => {
            const addedTo = new Set();

            // Актёры
            film.actor?.forEach(p => {
              const pid = String(p.id || p.kinopoiskId);
              if (!pid) return;
              if (!personIndex[pid]) personIndex[pid] = { person: p, films: [], ceremonies: [] };
              if (!addedTo.has(pid)) {
                personIndex[pid].films.push(film);
                addedTo.add(pid);
              }
            });

            // Режиссёры
            film.director?.forEach(p => {
              const pid = String(p.id || p.kinopoiskId);
              if (!pid) return;
              if (!personIndex[pid]) personIndex[pid] = { person: p, films: [], ceremonies: [] };
              if (!addedTo.has(pid)) {
                personIndex[pid].films.push(film);
                addedTo.add(pid);
              }
            });

            // Номинации Оскар
            film.oscar?.forEach(nom => {
              nom.persons?.forEach(p => {
                const pid = String(p.id || p.kinopoiskId);
                if (!pid) return;
                if (!personIndex[pid]) personIndex[pid] = { person: p, films: [], ceremonies: [] };
                if (!addedTo.has(pid)) {
                  personIndex[pid].films.push(film);
                  addedTo.add(pid);
                }
              });
            });
          });

          // Церемонии
          globalCeremoniesCache?.forEach(cer => {
            const addedToCer = new Set();

            // Актёры / ведущие церемонии
            cer.actor?.forEach(p => {
              const pid = String(p.id || p.kinopoiskId);
              if (!pid) return;
              if (!personIndex[pid]) personIndex[pid] = { person: p, films: [], ceremonies: [] };
              if (!addedToCer.has(pid)) {
                personIndex[pid].ceremonies.push(cer);
                addedToCer.add(pid);
              }
            });

            // Режиссёры церемонии
            cer.director?.forEach(p => {
              const pid = String(p.id || p.kinopoiskId);
              if (!pid) return;
              if (!personIndex[pid]) personIndex[pid] = { person: p, films: [], ceremonies: [] };
              if (!addedToCer.has(pid)) {
                personIndex[pid].ceremonies.push(cer);
                addedToCer.add(pid);
              }
            });

            // Можно добавить writer, producer и т.д. для церемоний
          });
        }

        const found = personIndex?.[personId];
        if (found) {
          setPersonData(found.person);

          // Сортируем фильмы и церемонии от новых к старым
          const sortedFilms = [...found.films].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
          setAllFilms(sortedFilms);
          setVisibleFilms(sortedFilms.slice(0, INITIAL_FILMS_COUNT));

          const sortedCer = [...found.ceremonies].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
          setAllCeremonies(sortedCer);
          setVisibleCeremonies(sortedCer.slice(0, INITIAL_CEREMONIES_COUNT));
        } else {
          setError('Персона не найдена');
        }
      } catch (err) {
        console.error('Ошибка загрузки персоны:', err);
        setError('Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    }

    loadPerson();
  }, [personId, state]);

  // Подгрузка фильмов
  useEffect(() => {
    if (!filmsLoaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !loading && !loadingMoreFilms && visibleFilmsCount < allFilms.length) {
          setLoadingMoreFilms(true);
          setTimeout(() => {
            const next = Math.min(visibleFilmsCount + FILMS_CHUNK_SIZE, allFilms.length);
            setVisibleFilmsCount(next);
            setVisibleFilms(allFilms.slice(0, next));
            setLoadingMoreFilms(false);
          }, 300);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(filmsLoaderRef.current);
    return () => observer.disconnect();
  }, [allFilms, visibleFilmsCount, loading, loadingMoreFilms]);

  // Подгрузка церемоний
  useEffect(() => {
    if (!ceremoniesLoaderRef.current) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !loading && !loadingMoreCeremonies && visibleCeremoniesCount < allCeremonies.length) {
          setLoadingMoreCeremonies(true);
          setTimeout(() => {
            const next = Math.min(visibleCeremoniesCount + CEREMONIES_CHUNK_SIZE, allCeremonies.length);
            setVisibleCeremoniesCount(next);
            setVisibleCeremonies(allCeremonies.slice(0, next));
            setLoadingMoreCeremonies(false);
          }, 300);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(ceremoniesLoaderRef.current);
    return () => observer.disconnect();
  }, [allCeremonies, visibleCeremoniesCount, loading, loadingMoreCeremonies]);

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

      {/* Фильмы */}
      {allFilms.length > 0 ? (
        <div className="person-films">
          <h3>Фильмы с участием ({allFilms.length})</h3>

          <div className="movies-grid">
            {visibleFilms.map((film, idx) => {
              const nomination = film.oscar?.find(n => 
                n.persons?.some(p => String(p.id || p.kinopoiskId) === personId)
              ) || { name: 'Участие', win: false };

              return (
                <div key={film.kinopoiskId || idx} className="person-film-wrapper">
                  <div className={`nomination-badge ${nomination.win ? 'winner' : ''}`}>
                    {nomination.name}
                    {nomination.win && <span className="winner-badge">Победитель</span>}
                  </div>
                  <MovieCard
                    movie={film}
                    isWinner={nomination.win}
                  />
                </div>
              );
            })}
          </div>

          {loadingMoreFilms && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <img src={loadingSvg} alt="Загрузка..." />
            </div>
          )}
        </div>
      ) : (
        <p>Фильмов с участием не найдено</p>
      )}

      {/* Церемонии */}
      {allCeremonies.length > 0 ? (
        <div className="person-ceremonies" style={{ marginTop: '48px' }}>
          <h3>Церемонии с участием ({allCeremonies.length})</h3>

          <div className="movies-grid">
            {visibleCeremonies.map((cer, idx) => {
              const isHost = cer.actor?.some(a => 
                String(a.id || a.kinopoiskId) === personId && 
                (a.description || '').toLowerCase().includes('ведущ')
              );

              const entry = {
                ...cer,
                nominationName: isHost ? 'Ведущий' : 'Участник',
                isWinner: false // можно добавить логику победы, если есть
              };

              return (
                <div key={cer.year || idx} className="ceremony-item">
                  <MovieCard
                    movie={entry}
                    isWinner={entry.isWinner}
                  />
                  <div className="ceremony-year">{cer.year || '—'}</div>
                </div>
              );
            })}
          </div>

          {loadingMoreCeremonies && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <img src={loadingSvg} alt="Загрузка..." />
            </div>
          )}
        </div>
      ) : (
        <p style={{ marginTop: '32px' }}>Церемоний с участием не найдено</p>
      )}

      {/* Лоадеры для скролла */}
      {visibleFilmsCount < allFilms.length && (
        <div ref={filmsLoaderRef} style={{ height: '100px' }} />
      )}
      {visibleCeremoniesCount < allCeremonies.length && (
        <div ref={ceremoniesLoaderRef} style={{ height: '100px' }} />
      )}
    </div>
  );
}

export default PersonPage;