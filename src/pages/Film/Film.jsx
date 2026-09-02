// src/pages/Film/Film.jsx
import { useState, useEffect } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { getDatabase, ref, get } from 'firebase/database'
import loadingSvg from '@/assets/loading.svg'
import './Film.css'

// Подключи Firebase (замени путь на свой)
import { app } from '../../firebase'
const db = getDatabase(app)

// Глобальный кэш — данные загружаются только один раз
let globalCache = null

function FilmPage() {
  const { kinopoiskId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()

  const [film, setFilm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Если данные уже есть через state — ничего не делаем
    if (state && String(state.kinopoiskId) === kinopoiskId) {
      setFilm(state)
      setLoading(false)
      return
    }

    async function loadFilm() {
      setLoading(true)
      setError(null)

      try {
        // Если кэш уже есть — используем его
        if (globalCache) {
          const found = globalCache.find((f) => String(f.kinopoiskId) === kinopoiskId)
          if (found) {
            setFilm(found)
            setLoading(false)
            return
          }
        }

        // Если кэша нет — загружаем весь диапазон из Firebase
        if (!globalCache) {
          console.log('Загружаем все данные из Firebase...')
          const snapshot = await get(ref(db, 'oscars'))
          if (snapshot.exists()) {
            // Преобразуем объект в массив фильмов
            const allFilms = []
            snapshot.forEach((child) => {
              const yearFilms = child.val() || []
              yearFilms.forEach((film) => {
                if (film.kinopoiskId) {
                  allFilms.push(film)
                }
              })
            })

            globalCache = allFilms
            console.log('Загружено фильмов из Firebase:', globalCache.length)

            const found = globalCache.find((f) => String(f.kinopoiskId) === kinopoiskId)
            if (found) {
              setFilm(found)
            } else {
              setError('Фильм не найден')
            }
          } else {
            setError('Данные в базе не найдены')
          }
        }
      } catch (err) {
        console.error('Ошибка загрузки фильма:', err)
        setError('Не удалось загрузить данные о фильме')
      } finally {
        setLoading(false)
      }
    }

    loadFilm()
  }, [kinopoiskId])

  if (loading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img
          src={loadingSvg}
          alt='Загрузка...'
        />
      </div>
    )
  }

  if (error || !film) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Ошибка</h1>
        <p>{error || 'Фильм не найден'}</p>
      </div>
    )
  }

  return (
    <div className='film-page'>
      {/* Здесь оставляем всю твою верстку без изменений */}
      <div className='film-container'>
        <div className='film-column-left'>
          <div className='film-poster-section'>
            <div className='poster-wrapper'>
              <img
                src={film.posterUrlPreview || film.posterUrl || '/placeholder-poster.jpg'}
                alt={film.nameRu || film.nameOriginal || 'Постер фильма'}
                className='film-poster-img'
                onError={(e) => {
                  e.target.src = '/placeholder-poster.jpg'
                }}
              />
            </div>
            <a
              href={film.webUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='kp-link'
            >
              Подробнее на Кинопоиске →
            </a>
            <a
              href={`https://www.sspoisk.ru/film/${film.kinopoiskId}/`}
              target='_blank'
              rel='noopener noreferrer'
              className='kp-link'
            >
              Смотреть →
            </a>
          </div>
        </div>

        <div className='film-column-right'>
          <div className='film-header'>
            <h1 className='film-title'>
              {film.nameRu} <span>({film.year})</span>
            </h1>
            {film.nameOriginal && film.nameOriginal !== film.nameRu && (
              <h2 className='film-original'>
                {film.nameOriginal}
                <span className='film-age'>{film.ageLimitLine}</span>
              </h2>
            )}
          </div>

          <div className='film-meta'>
            <div>{film.countries?.map((c) => c.country).join(', ')}</div>
            <div>{film.genres?.map((g) => g.genre).join(', ')}</div>
            {film.filmLength && <div>{film.filmLength}</div>}
            {film.ratingMpaa && <div>{film.ratingMpaa}</div>}
          </div>

          <div className='film-ratings'>
            {film.ratingKinopoisk && (
              <div>
                Кинопоиск <strong>{film.ratingKinopoisk}</strong>
              </div>
            )}
            {film.ratingImdb && (
              <div>
                IMDb <strong>{film.ratingImdb}</strong>
              </div>
            )}
          </div>

          {film.description && (
            <div className='film-description'>
              <h3>Описание</h3>
              <p>{film.description}</p>
            </div>
          )}

          {/* Создатели фильма */}
          <div className='film-crew'>
            <h2>Создатели фильма</h2>

            {film.director?.length > 0 && (
              <div className='crew-item'>
                <strong>Режиссёр:</strong>{' '}
                {film.director.map((d, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                  >
                    {d.nameRu || d.nameEn || '—'}
                    {i < film.director.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}

            {film.writer?.length > 0 && (
              <div className='crew-item'>
                <strong>Сценарий:</strong>{' '}
                {film.writer.map((w, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${w.kinopoiskId || w.id}`)}
                  >
                    {w.nameRu || w.nameEn || '—'}
                    {i < film.writer.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}

            {film.producer?.length > 0 && (
              <div className='crew-item'>
                <strong>Продюсер:</strong>{' '}
                {film.producer.map((p, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${p.kinopoiskId || p.id}`)}
                  >
                    {p.nameRu || p.nameEn || '—'}
                    {i < film.producer.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}

            {film.composer?.length > 0 && (
              <div className='crew-item'>
                <strong>Композитор:</strong>{' '}
                {film.composer.map((c, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${c.kinopoiskId || c.id}`)}
                  >
                    {c.nameRu || c.nameEn || '—'}
                    {i < film.composer.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}

            {film.design?.length > 0 && (
              <div className='crew-item'>
                <strong>Художник:</strong>{' '}
                {film.design.map((d, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                  >
                    {d.nameRu || d.nameEn || '—'}
                    {i < film.design.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}

            {film.editor?.length > 0 && (
              <div className='crew-item'>
                <strong>Монтаж:</strong>{' '}
                {film.editor.map((e, i) => (
                  <span
                    key={i}
                    onClick={() => navigate(`/person/${e.kinopoiskId || e.id}`)}
                  >
                    {e.nameRu || e.nameEn || '—'}
                    {i < film.editor.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* В главных ролях */}
          {film.actor?.length > 0 && (
            <div className='film-cast'>
              <h3>В главных ролях</h3>
              <div className='cast-list'>
                {film.actor.slice(0, 12).map((a, i) => (
                  <div
                    key={i}
                    className='cast-item'
                    onClick={() => navigate(`/person/${a.kinopoiskId || a.id}`)}
                  >
                    <img
                      src={a.posterUrl || a.posterUrlPreview || '/placeholder-person.jpg'}
                      alt={a.nameRu || a.nameEn || 'Актёр'}
                      className='cast-photo'
                      loading='lazy'
                    />
                    <div className='cast-name'>
                      <strong className='person-link'>{a.nameRu || a.nameEn || '—'}</strong>
                      {a.description && <span className='cast-role'> — {a.description}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Здесь можно добавить секцию номинаций Оскара, если нужно */}
          {film.oscar?.length > 0 && (
            <div className='film-awards'>
              <h3
                style={{ cursor: 'pointer', display: 'inline-block' }}
                onClick={() => {
                  const year = film.nominatedYear || film.year
                  if (year) navigate(`/ceremony/${year}`)
                }}
              >
                <span className='title'>Номинации на Оскар ({film.nominatedYear || '—'})</span> - 
                <span className={film.oscar?.filter((n) => n.win).length > 0 ? 'award-winner' : ''}>
                  {film.oscar?.filter((n) => n.win).length || 0}
                </span>
                /{film.oscar?.length || 0}
              </h3>
              <ul className='awards-list'>
                {film.oscar.map((nom, i) => (
                  <li
                    key={i}
                    className={nom.win ? 'award-winner' : ''}
                  >
                    {nom.name} {nom.win && <span className='winner-badge'>— Победитель</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FilmPage
