function NominationsDropdown({ openMenu, toggleMenu, handleNominationClick }) {
  // Переносим массив номинаций сюда, так как он используется только в этом компоненте
  const nominations = [
    { label: "Лучший фильм", slug: "best-picture" },
    { label: "Лучшая мужская роль", slug: "best-actor" },
    { label: "Лучшая женская роль", slug: "best-actress" },
    { label: "Лучшая мужская роль второго плана", slug: "best-supporting-actor" },
    { label: "Лучшая женская роль второго плана", slug: "best-supporting-actress" },
    { label: "Лучший режиссер", slug: "best-director" },
    { label: "Лучший сценарий", slug: "best-original-screenplay" },
    { label: "Лучший адаптированный сценарий", slug: "best-adapted-screenplay" },
    { label: "Лучшая работа оператора", slug: "best-cinematography" },
    { label: "Лучшая работа художника-постановщика", slug: "best-production-design" },
    { label: "Лучшие костюмы", slug: "best-costume-design" },
    { label: "Лучший звук", slug: "best-sound" },
    { label: "Лучший монтаж", slug: "best-editing" },
    { label: "Лучшие визуальные эффекты", slug: "best-visual-effects" },
    { label: "Лучший грим и прически", slug: "best-makeup" },
    { label: "Лучшая песня", slug: "best-song" },
    { label: "Лучший саундтрек", slug: "best-score" },
    { label: "Лучший анимационный фильм", slug: "best-animated-feature" },
    { label: "Лучший короткометражный анимационный фильм", slug: "best-animated-short" },
    { label: "Лучший короткометражный игровой фильм", slug: "best-live-action-short" },
    { label: "Лучший короткометражный документальный фильм", slug: "best-documentary-short" },
    { label: "Лучший фильм на иностранном языке", slug: "best-international-feature" },
  ];

  return (
    <div className="dropdown">
      <button
        onClick={() => toggleMenu('nominations')}
        className={openMenu === 'nominations' ? 'active' : ''}
      >
        Номинации ▾
      </button>

      {openMenu === 'nominations' && (
        <ul className="dropdown-menu">
          {nominations.map((nom) => (
            <li key={nom.slug} onClick={() => handleNominationClick(nom.slug)}>
              {nom.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default NominationsDropdown;