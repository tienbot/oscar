// src/components/PersonCard/PersonCard.jsx
import { useNavigate } from 'react-router-dom';
import './PersonCard.css';

function PersonCard({
  movie,                     // фильм (контекст) — нужен только в режиме номинаций
  person: passedPerson,      // конкретная персона — приоритетный вариант (поиск)
  nominationContext = '',
  isWinner = false,
}) {
  const navigate = useNavigate();

  // Определяем, в каком режиме работаем
  const isSearchMode = !!passedPerson;

  // Персона: приоритет — переданная напрямую (поиск), иначе — из номинации
  let person = passedPerson || null;

  if (!person) {
    const relevantNom = movie?.oscar?.find(
      (nom) => nom.name?.trim() === nominationContext.trim()
    );
    person = relevantNom?.persons?.[0] || null;
  }

  const hasPerson = person && (person.nameRu || person.nameEn);

  const handlePersonClick = (e) => {
    e.stopPropagation();
    if (person?.kinopoiskId || person?.id) {
      const pid = person.kinopoiskId || person.id;
      navigate(`/person/${pid}`, { state: person }); // ← передаём объект персоны
    }
  };

  const handleFilmClick = (e) => {
    e.stopPropagation();
    if (movie?.webUrl) {
      window.open(movie.webUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Если персоны нет — карточка фильма
  if (!hasPerson) {
    return (
      <div
        className={`movie-card ${isWinner ? 'winner' : ''}`}
        onClick={handleFilmClick}
        role="button"
        tabIndex={0}
        style={{ cursor: movie?.webUrl ? 'pointer' : 'default' }}
      >
        <img
          src={movie?.posterUrlPreview || movie?.posterUrl || '/placeholder.jpg'}
          alt={movie?.nameRu || movie?.nameOriginal}
          loading="lazy"
        />
        <h3 className="title">{movie?.nameRu || movie?.nameOriginal || '—'}</h3>
        <div className="meta">
          <span>{movie?.year || '—'}</span> /{' '}
          <span>{movie?.genres?.[0]?.genre || '—'}</span> /{' '}
          <span>{movie?.countries?.[0]?.country || '—'}</span>
        </div>
      </div>
    );
  }

  // Карточка персоны
  return (
    <div
      className={`movie-card person-card ${isWinner ? 'winner' : ''}`}
      onClick={handlePersonClick}
      role="button"
      tabIndex={0}
      style={{ cursor: 'pointer' }}
    >
      {/* Фото персоны */}
      <div className="person-photo-link" onClick={handlePersonClick}>
        <img
          src={person.posterUrl || person.posterUrlPreview || '/placeholder-person.jpg'}
          alt={person.nameRu || person.nameEn || 'Персона'}
          className="person-photo"
          loading="lazy"
        />
      </div>

      {/* Информация */}
      <div className="person-info">
        {/* Имя персоны */}
        <span className="person-name">
          {person.nameRu || person.nameEn || '—'}
        </span>

        {/* В режиме номинаций показываем фильм после имени */}
        {!isSearchMode && (
          <>
            <span className="separator"> — </span>
            <span
              className="film-title"
              onClick={handleFilmClick}
            >
              {movie?.nameRu || movie?.nameOriginal || '—'}
            </span>
          </>
        )}

        {/* В режиме поиска показываем только год (если есть) */}
        {isSearchMode && movie?.year && (
          <span className="year"> ({movie.year})</span>
        )}
      </div>

      {isWinner && (
        <div className="winner-badge">Победитель</div>
      )}
    </div>
  );
}

export default PersonCard;