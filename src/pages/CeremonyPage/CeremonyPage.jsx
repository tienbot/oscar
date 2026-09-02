// src/pages/Ceremony/CeremonyPage.jsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getDatabase, ref, get } from 'firebase/database'
import loadingSvg from '@/assets/loading.svg'
import MovieCard from '@/components/MovieCard/MovieCard'
import PersonCard from '@/components/PersonCard/PersonCard'

// Подключи Firebase
import { app } from '../../firebase'
const db = getDatabase(app)

// Категории, где показываем PersonCard
const PERSON_CATEGORIES = new Set([
  'Лучшая мужская роль',
  'Лучшая женская роль',
  'Лучшая мужская роль второго плана',
  'Лучшая женская роль второго плана',
  'Лучший режиссер',
])

function CeremonyPage() {
  const { year } = useParams()
  const yearNum = Number(year)
  const navigate = useNavigate();

  const [ceremony, setCeremony] = useState(null)
  const [films, setFilms] = useState([])
  const [nominationsData, setNominationsData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      setError(null)

      try {
        // 1. Загружаем массив всех церемоний (ceremonies/0)
        const ceremoniesSnap = await get(ref(db, 'ceremonies/0'))
        if (!ceremoniesSnap.exists()) {
          setError('Массив церемоний не найден')
          setLoading(false)
          return
        }

        const allCeremonies = ceremoniesSnap.val()?.films || []
        if (allCeremonies.length === 0) {
          setError('Массив церемоний пуст')
          setLoading(false)
          return
        }

        // 2. Ищем церемонию по году (yearNum)
        let selectedCeremony = allCeremonies.find((c) => Number(c.year) === yearNum)

        // Если не нашли точное совпадение — берём последний (самый новый)
        if (!selectedCeremony) {
          selectedCeremony = allCeremonies[allCeremonies.length - 1]
          console.warn(`Церемония ${yearNum} не найдена, берём последнюю`)
        }

        setCeremony(selectedCeremony)

        // 3. Загружаем номинации и фильмы за этот год
        const filmsSnap = await get(ref(db, `oscars/${yearNum}`))
        if (filmsSnap.exists()) {
          const yearFilms = filmsSnap.val() || []
          setFilms(yearFilms)

          const processed = processNominations(yearFilms)
          setNominationsData(processed)
        } else {
          setFilms([])
          setNominationsData([])
        }
      } catch (err) {
        console.error('Ошибка загрузки:', err)
        setError('Не удалось загрузить данные церемонии')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [yearNum])

  const processNominations = (yearFilms) => {
    if (!yearFilms || yearFilms.length === 0) return []

    const categoryMap = new Map()

    yearFilms.forEach((film) => {
      film.oscar?.forEach((nom) => {
        const catName = nom.name?.trim()
        if (!catName) return

        if (!categoryMap.has(catName)) {
          categoryMap.set(catName, {
            name: catName,
            entries: [],
          })
        }

        const entry = {
          ...film,
          isWinner: nom.win || false,
          nominationName: catName,
          oscar: [nom],
        }

        categoryMap.get(catName).entries.push(entry)
      })
    })

    const result = Array.from(categoryMap.values()).map((cat) => {
      cat.entries.sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0))
      return cat
    })

    return result
  }

  if (loading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img
          src={loadingSvg}
          alt='Загрузка...'
        />
        <p>Загрузка церемонии {year} года...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Ошибка</h1>
        <p>{error}</p>
      </div>
    )
  }

  if (!ceremony) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', color: '#e74c3c' }}>
        <h1>Церемония не найдена</h1>
        <p>Данные о церемонии {year} года отсутствуют</p>
      </div>
    )
  }

  return (
    <div className='ceremony-page'>
      {/* Верхняя часть — данные о церемонии */}
      <div className='film-container'>
        <div className='film-column-left'>
          <div className='film-poster-section'>
            <div className='poster-wrapper'>
              <img
                className='film-poster-img'
                src={ceremony?.posterUrl || ceremony?.posterUrlPreview}
                alt={ceremony?.nameRu}
                loading='eager'
              />
            </div>

            {ceremony?.webUrl && (
              <a
                href={ceremony.webUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='kp-link'
              >
                Подробнее на Кинопоиске →
              </a>
            )}
          </div>
        </div>

        <div className='film-column-right'>
          <div className='film-header'>
            <h1 className='film-title'>
              {ceremony?.nameRu || `Оскар ${year} — ${yearNum}-я церемония вручения премии «Оскар»`}
              <span>({ceremony?.year || year})</span>
            </h1>

            {ceremony?.nameOriginal && ceremony.nameOriginal !== ceremony.nameRu && (
              <h2 className='film-original'>
                {ceremony.nameOriginal}
                <span className='film-age'>{ceremony.ageLimitLine}</span>
              </h2>
            )}
          </div>

          <div className='film-meta'>
            <div>{ceremony?.countries?.map((c) => c.country).join(', ') || 'США'}</div>
            <div>{ceremony?.genres?.map((g) => g.genre).join(', ') || '—'}</div>
            {ceremony?.filmLength && <div>{ceremony.filmLength}</div>}
            {ceremony?.ratingMpaa && <div>{ceremony.ratingMpaa}</div>}
          </div>

          <div className='film-ratings'>
            {ceremony?.ratingKinopoisk && (
              <div>
                Кинопоиск <strong>{ceremony.ratingKinopoisk}</strong>
              </div>
            )}
            {ceremony?.ratingImdb && (
              <div>
                IMDb <strong>{ceremony.ratingImdb}</strong>
              </div>
            )}
          </div>

          {/* Создатели церемонии */}
          <div className='film-crew'>
            <h3>Создатели церемонии</h3>
            <div className='crew-list'>
              {ceremony.director?.length > 0 && (
                <div>
                  <strong>Режиссёр:</strong>{' '}
                  {ceremony.director
                    .map((d, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                      >
                        {d.nameRu || d.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.writer?.length > 0 && (
                <div>
                  <strong>Сценарий:</strong>{' '}
                  {ceremony.writer
                    .map((w, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${w.kinopoiskId || w.id}`)}
                      >
                        {w.nameRu || w.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.producer?.length > 0 && (
                <div>
                  <strong>Продюсер:</strong>{' '}
                  {ceremony.producer
                    .map((p, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${p.kinopoiskId || p.id}`)}
                      >
                        {p.nameRu || p.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.composer?.length > 0 && (
                <div>
                  <strong>Композитор:</strong>{' '}
                  {ceremony.composer
                    .map((c, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${c.kinopoiskId || c.id}`)}
                      >
                        {c.nameRu || c.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.design?.length > 0 && (
                <div>
                  <strong>Художник:</strong>{' '}
                  {ceremony.design
                    .map((d, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                      >
                        {d.nameRu || d.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.editor?.length > 0 && (
                <div>
                  <strong>Монтаж:</strong>{' '}
                  {ceremony.editor
                    .map((e, i) => (
                      <span
                        key={i}
                        className='person-link'
                        onClick={() => navigate(`/person/${e.kinopoiskId || e.id}`)}
                      >
                        {e.nameRu || e.nameEn}
                      </span>
                    ))
                    .reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}
            </div>
          </div>

          {/* Участники церемонии */}
          {ceremony?.actor?.length > 0 && (
            <div className='film-cast'>
              <h3>Участники церемонии</h3>
              <div className='cast-list'>
                {(() => {
                  // Делаем копию массива
                  const castList = [...ceremony.actor]

                  // Разделяем на ведущих и остальных
                  const hosts = []
                  const others = []

                  castList.forEach((person) => {
                    const desc = (person.description || '').toLowerCase()
                    if (desc.includes('ведущий') || desc.includes('ведущая') || desc.includes('ведущие') || desc.includes('host')) {
                      hosts.push(person)
                    } else {
                      others.push(person)
                    }
                  })

                  // Собираем итоговый массив: ведущие + остальные
                  const sortedCast = [...hosts, ...others]

                  // Берём только первые 30 человек
                  const limitedCast = sortedCast.slice(0, 12)

                  return limitedCast.map((a, i) => (
                    <div
                      key={i}
                      className='cast-item' onClick={() => navigate(`/person/${a.kinopoiskId || a.id}`)}
                    >
                      <img
                        src={a.posterUrl || a.posterUrlPreview || '/placeholder-person.jpg'}
                        alt={a.nameRu || a.nameEn || 'Участник'}
                        className='cast-photo'
                        loading='lazy'
                      />
                      <div className='cast-name'>
                        <strong className="person-link">{a.nameRu || a.nameEn || '—'}</strong>
                        {a.description && <span> — {a.description}</span>}
                      </div>
                    </div>
                  ))
                })()}
              </div>

              {/* Если актёров больше 30 — показываем сообщение */}
              {ceremony.actor.length > 12 && (
                <p style={{ textAlign: 'center', marginTop: '16px', color: '#888' }}>Показано 12 из {ceremony.actor.length} участников церемонии</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Нижняя часть — номинации */}
      <div className='ceremony-categories'>
        {(() => {
          // Порядок категорий, который ты указал
          const DESIRED_ORDER = [
            'Лучший фильм',
            'Лучшая мужская роль',
            'Лучшая женская роль',
            'Лучшая мужская роль второго плана',
            'Лучшая женская роль второго плана',
            'Лучший режиссер',
            'Лучший сценарий',
            'Лучший адаптированный сценарий',
            'Лучшая работа оператора',
            'Лучшая работа художника-постановщика',
            'Лучшие костюмы',
            'Лучший звук',
            'Лучший монтаж',
            'Лучшие визуальные эффекты',
            'Лучший грим и прически',
            'Лучшая песня',
            'Лучший саундтрек',
            'Лучший анимационный фильм',
            'Лучший короткометражный анимационный фильм',
            'Лучший короткометражный игровой фильм',
            'Лучший короткометражный документальный фильм',
            'Лучший фильм на иностранном языке',
          ]

          // Сортируем nominationsData по желаемому порядку
          const sortedNominations = [...nominationsData].sort((a, b) => {
            const aIndex = DESIRED_ORDER.indexOf(a.name)
            const bIndex = DESIRED_ORDER.indexOf(b.name)

            // Если категории нет в списке — она идёт в конец
            if (aIndex === -1 && bIndex === -1) return 0
            if (aIndex === -1) return 1
            if (bIndex === -1) return -1

            return aIndex - bIndex
          })

          return sortedNominations.length > 0 ? (
            sortedNominations.map((category, catIdx) => (
              <div
                key={catIdx}
                className='category-section'
              >
                <h2>{category.name}</h2>

                <div className='movies-grid'>
                  {category.entries.map((entry, entryIdx) => (
                    <div
                      key={`${entry.kinopoiskId || 'nom'}-${entryIdx}`}
                      className={entry.isWinner ? 'winner' : ''}
                    >
                      {PERSON_CATEGORIES.has(category.name) ? (
                        <PersonCard
                          movie={entry}
                          nominationContext={category.name}
                          isWinner={entry.isWinner}
                        />
                      ) : (
                        <MovieCard
                          movie={entry}
                          isWinner={entry.isWinner}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p style={{ textAlign: 'center', color: '#888' }}>Номинаций за {year} год не найдено</p>
          )
        })()}
      </div>
    </div>
  )
}

export default CeremonyPage
