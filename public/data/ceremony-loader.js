import ceremonyData from './ceremony.js';

// Функция для поиска церемонии по году
export async function getCeremonyByYear(year) {
  const yearNum = Number(year);

  // Проверяем, что данные вообще есть
  if (!ceremonyData?.length || !ceremonyData[0]?.films?.length) {
    console.warn('ceremonyData пустая или без films');
    return null;
  }

  // Ищем внутри films[0]
  const allFilms = ceremonyData[0].films;

  const foundFilm = allFilms.find(film => {
    return film && Number(film.year) === yearNum;
  });

  return foundFilm || null;
}

// Список доступных годов (динамически из data)
export function getAvailableCeremonyYears() {
  if (!ceremonyData?.length || !ceremonyData[0]?.films?.length) return [];

  const allFilms = ceremonyData[0].films;

  const years = allFilms
    .map(film => Number(film.year))
    .filter(y => !isNaN(y))
    .sort((a, b) => b - a); // от новых к старым

  return [...new Set(years)];
}

// Список для dropdown (номер + год)
export function getCeremoniesList() {
  const years = getAvailableCeremonyYears();

  return years.map(year => {
    const number = year - 1928; // 1929 = 1-я, 1953 = 25-я и т.д.
    return {
      label: `${number}-я церемония (${year})`,
      slug: year.toString(),
      year
    };
  });
}