// src/pages/Ceremony/CeremonyPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCeremonyByYear } from '../../data/ceremony-loader.js';
import { getOscarsByRange } from '../../data/oscars-loader.js';
import loadingSvg from '@/assets/loading.svg';
import MovieCard from '../../components/MovieCard/MovieCard';
import PersonCard from '../../components/PersonCard/PersonCard';

function CeremonyPage() {
  const { year } = useParams();
  const yearNum = Number(year);
  const navigate = useNavigate();

  const [ceremony, setCeremony] = useState(null);
  const [nominationsData, setNominationsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Желаемый порядок номинаций
  const desiredOrder = [
    "Лучший фильм",
    "Лучшая мужская роль",
    "Лучшая женская роль",
    "Лучшая мужская роль второго плана",
    "Лучшая женская роль второго плана",
    "Лучший режиссер",
    "Лучший сценарий",
    "Лучший адаптированный сценарий",
    "Лучшая работа оператора",
    "Лучшая работа художника-постановщика",
    "Лучшие костюмы",
    "Лучший звук",
    "Лучший монтаж",
    "Лучшие визуальные эффекты",
    "Лучший грим и прически",
    "Лучшая песня",
    "Лучший саундтрек",
    "Лучший анимационный фильм",
    "Лучший короткометражный анимационный фильм",
    "Лучший короткометражный игровой фильм",
    "Лучший короткометражный документальный фильм",
    "Лучший фильм на иностранном языке",
  ];

  const personNominations = new Set([
    "Лучшая мужская роль",
    "Лучшая женская роль",
    "Лучшая мужская роль второго плана",
    "Лучшая женская роль второго плана",
    "Лучший режиссер",
  ]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const ceremonyData = await getCeremonyByYear(yearNum);
        console.log('Данные церемонии:', ceremonyData);
        setCeremony(ceremonyData || {});

        const data = await getOscarsByRange(yearNum, yearNum);
        const groups = data?.[0]?.films || [];

        const processedData = desiredOrder
          .map(nominationName => {
            const films = groups
              .filter(movie => movie.oscar?.some(nom => nom.name === nominationName))
              .map(movie => {
                const nom = movie.oscar.find(nom => nom.name === nominationName);
                return {
                  ...movie,
                  isWinner: nom?.win || false,
                };
              })
              .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0));

            if (films.length === 0) return null;

            return {
              nominationName,
              films,
              isPersonCategory: personNominations.has(nominationName),
            };
          })
          .filter(Boolean);

        setNominationsData(processedData);
      } catch (err) {
        console.error('Ошибка загрузки', err);
        setError('Не удалось загрузить данные о церемонии');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [yearNum]);

  if (loading) {
    return (
      <div style={{ padding: '120px 20px', textAlign: 'center' }}>
        <img src={loadingSvg} alt="Загрузка..." />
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
    <div className="ceremony-page">
      {/* Верхний блок — информация о церемонии */}
      <div className="film-container">

        <div className="film-column-left">
          <div className="film-poster-section">
            <div className="poster-wrapper">
              <img
                className="film-poster-img"
                src={ceremony?.posterUrl || ceremony?.posterUrlPreview}
                alt={ceremony?.nameRu}
                loading="eager"
              />
            </div>
            <a href={ceremony?.webUrl} target="_blank" rel="noopener noreferrer" className="kp-link">
              Подробнее на Кинопоиске →
            </a>
            <a href={`https://www.sspoisk.ru/film/${ceremony?.kinopoiskId}/`} target="_blank" rel="noopener noreferrer" className="kp-link">
              Смотреть →
            </a>
          </div>
        </div>

        <div className="film-column-right">
          <div className="film-header">
            <h1 className="film-title">{ceremony?.nameRu || `Оскар ${year} — ${yearNum}-я церемония вручения премии «Оскар»`} <span>({ceremony?.year || year})</span></h1>
            {ceremony?.nameOriginal && ceremony.nameOriginal !== ceremony.nameRu && (
              <h2 className="film-original">
                {ceremony.nameOriginal}  
                <span className="film-age">{ceremony.ageLimitLine}</span>
              </h2>
            )}
          </div>

          <div className="film-meta">
            <div>{ceremony.countries?.map(c => c.country).join(', ')}</div>
            <div>{ceremony.genres?.map(g => g.genre).join(', ')}</div>
            {ceremony.filmLength && <div>{ceremony.filmLength}</div>}
            {ceremony.ratingMpaa && <div>{ceremony.ratingMpaa}</div>}
          </div>

          <div className="film-ratings">
            {ceremony.ratingKinopoisk && (
              <div>Кинопоиск <strong>{ceremony.ratingKinopoisk}</strong></div>
            )}
            {ceremony.ratingImdb && (
              <div>IMDb <strong>{ceremony.ratingImdb}</strong></div>
            )}
          </div>

           <div className="film-crew">
            <h3>Создатели</h3>
            <div className="crew-list">
              {ceremony.director?.length > 0 && (
                <div>
                  <strong>Режиссёр:</strong>{' '}
                  {ceremony.director.map((d, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                    >
                      {d.nameRu || d.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.writer?.length > 0 && (
                <div>
                  <strong>Сценарий:</strong>{' '}
                  {ceremony.writer.map((w, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${w.kinopoiskId || w.id}`)}
                    >
                      {w.nameRu || w.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.producer?.length > 0 && (
                <div>
                  <strong>Продюсер:</strong>{' '}
                  {ceremony.producer.map((p, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${p.kinopoiskId || p.id}`)}
                    >
                      {p.nameRu || p.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.composer?.length > 0 && (
                <div>
                  <strong>Композитор:</strong>{' '}
                  {ceremony.composer.map((c, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${c.kinopoiskId || c.id}`)}
                    >
                      {c.nameRu || c.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.design?.length > 0 && (
                <div>
                  <strong>Художник:</strong>{' '}
                  {ceremony.design.map((d, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${d.kinopoiskId || d.id}`)}
                    >
                      {d.nameRu || d.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}

              {ceremony.editor?.length > 0 && (
                <div>
                  <strong>Монтаж:</strong>{' '}
                  {ceremony.editor.map((e, i) => (
                    <span
                      key={i}
                      className="person-link"
                      onClick={() => navigate(`/person/${e.kinopoiskId || e.id}`)}
                    >
                      {e.nameRu || e.nameEn}
                    </span>
                  )).reduce((prev, curr) => [prev, ', ', curr])}
                </div>
              )}
            </div>
          </div>

          {/* Актёры (лениво) */}
          {ceremony.actor?.length > 0 && <LazyCast actor={ceremony.actor} />}

        </div>
      </div>
      

      {/* Номинации */}
      <div className="nominations-sections">
        {nominationsData.map((section, secIdx) => (
          <section key={secIdx} className="nomination-section">
            <h2 className="nomination-title">{section.nominationName}</h2>

            <div className={`movies-grid ${section.isPersonCategory ? 'person-mode' : ''}`}>
              {section.films.map((entry, idx) => (
                <div
                  key={`${entry.kinopoiskId || entry.id || 'nom'}-${idx}`}
                  className={`card-wrapper ${entry.isWinner ? 'winner' : ''}`}
                >
                  {section.isPersonCategory ? (
                    <PersonCard
                      movie={entry}
                      nominationContext={section.nominationName}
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
          </section>
        ))}
      </div>
    </div>
  );
}

function LazyCast({ actor }) {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 300);
    return () => clearTimeout(timer);
  }, []);

  if (!show) {
    return (
      <div className="film-cast">
        <h3>В главных ролях</h3>
        <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img src={loadingSvg} alt="Загрузка актёров..." style={{ width: '48px' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="film-cast">
      <h3>В главных ролях</h3>
      <div className="cast-list">
        {actor.slice(0, 12).map((a, i) => (
          <div key={i} className="cast-item" onClick={() => navigate(`/person/${a.kinopoiskId || a.id}`)}>
            <img
              src={a.posterUrl || a.posterUrlPreview || '/placeholder-person.jpg'}
              alt={a.nameRu || a.nameEn || 'Актёр'}
              className="cast-photo"
              loading="lazy"
            />
            <div className="cast-name">
              <strong 
                className="person-link"
              >
                {a.nameRu || a.nameEn || '—'}
              </strong>
              {a.description && (
                <span className="cast-role"> — {a.description}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CeremonyPage;