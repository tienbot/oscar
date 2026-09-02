function GenresDropdown({ openMenu, toggleMenu, handleGenreClick }) {
  // Массив жанров (переносим сюда всю логику и данные)
  const genres = [
    { slug: 'drama', label: 'Драма' },
    { slug: 'comedy', label: 'Комедия' },
    { slug: 'melodrama', label: 'Мелодрама' },
    { slug: 'biography', label: 'Биография' },
    { slug: 'historical', label: 'Исторический' },
    { slug: 'fantasy', label: 'Фантастика' },
    { slug: 'thriller', label: 'Триллер' },
    { slug: 'crime', label: 'Криминал' },
    { slug: 'war', label: 'Военный' },
    { slug: 'animation', label: 'Анимация' },
    { slug: 'documentary', label: 'Документальный' },
    { slug: 'musical', label: 'Мюзикл' },
    { slug: 'sport', label: 'Спорт' },
    { slug: 'adventure', label: 'Приключения' },
    { slug: 'horror', label: 'Ужасы' },
    // Добавьте остальные жанры, если нужно
  ];

  return (
    <div className="dropdown">
      <button
        onClick={() => toggleMenu('genres')}
        className={openMenu === 'genres' ? 'active' : ''}
      >
        Жанры ▾
      </button>

      {openMenu === 'genres' && (
        <ul className="dropdown-menu">
          {genres.map((genre) => (
            <li key={genre.slug} onClick={() => handleGenreClick(genre.slug)}>
              {genre.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default GenresDropdown;