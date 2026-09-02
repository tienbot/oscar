// oscars-loader.js

const PERIODS = [
  '1929-1931', '1932-1934', '1935-1936', '1937-1938', '1939-1940',
  '1941-1942', '1943-1944', '1945-1946', '1947-1948', '1949-1950',
  '1951-1952', '1953-1954', '1955-1956', '1957-1958', '1959-1960',
  '1961-1962', '1963-1964', '1965-1966', '1967-1968', '1969-1970',
  '1971-1972', '1973-1974', '1975-1976', '1977-1978', '1979-1980',
  '1981-1982', '1983-1984', '1985-1986', '1987-1988', '1989-1990',
  '1991-1992', '1993-1994', '1995-1996', '1997-1998', '1999-2000',
  '2001-2002', '2003-2004', '2005-2006', '2007-2008', '2009-2010',
  '2011-2012', '2013-2014', '2015-2016', '2017-2018', '2019-2020',
  '2021-2022', '2023-2024', '2025-2026'
];

// Кэш отдельных периодов (маленький, только по запросу)
const cache = new Map();

function getPeriodKey(year) {
  for (const p of PERIODS) {
    const [s, e = s] = p.split('-').map(Number);
    if (year >= s && year <= e) return p;
  }
  return null;
}

async function loadPeriod(key) {
  if (cache.has(key)) return cache.get(key);

  try {
    const module = await import(`./oscar_${key}.js`);
    const data = module.default || [];
    cache.set(key, data);
    return data;
  } catch (err) {
    console.error(`Ошибка загрузки периода ${key}:`, err);
    return [];
  }
}

// Полная загрузка всех данных (без постоянного кэша)
export async function loadAllData() {
  const all = [];
  for (const period of PERIODS) {
    const data = await loadPeriod(period);
    all.push(...data);
  }
  return all;
}

// Диапазон (тоже без глобального кэша)
export async function getOscarsByRange(startYear, endYear) {
  const periods = new Set();
  for (let y = startYear; y <= endYear; y++) {
    const key = getPeriodKey(y);
    if (key) periods.add(key);
  }

  const result = [];
  for (const key of periods) {
    const data = await loadPeriod(key);
    result.push(...data.filter(g => g.year >= startYear && g.year <= endYear));
  }
  return result;
}

// Статический список годов (0 памяти, без загрузки)
export function getAvailableYears() {
  const years = [];
  PERIODS.forEach(p => {
    const [s, e = s] = p.split('-').map(Number);
    for (let y = s; y <= e; y++) years.push(y);
  });
  return [...new Set(years)].sort((a, b) => b - a);
}

// Статический список жанров (твой)
export function getAvailableGenres() {
  const genreMap = {
    drama: "драма",
    comedy: "комедия",
    melodrama: "мелодрама",
    biography: "биография",
    historical: "исторический",
    fantasy: "фантастика",
    thriller: "триллер",
    crime: "криминал",
    war: "военный",
    animation: "анимация",
    documentary: "документальный",
    musical: "мюзикл",
    adventure: "приключения",
    horror: "ужасы",
  };

  return Object.entries(genreMap)
    .map(([slug, label]) => ({ slug, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

// Очистка кэша по необходимости
export function clearCache() {
  cache.clear();
}