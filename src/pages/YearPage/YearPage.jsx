// src/pages/YearPage.jsx
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getDatabase, ref, get } from 'firebase/database';
import MovieCard from '@/components/MovieCard/MovieCard';
import PersonCard from '@/components/PersonCard/PersonCard';
import loadingSvg from '@/assets/loading.svg';

// Инициализация Firebase (предполагается, что у тебя есть файл firebase.js)
import { app } from '@/firebase'; // ← подставь свой путь к файлу инициализации
const db = getDatabase(app);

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

function YearPage() {
  const { year } = useParams();
  const yearNum = Number(year);

  const [nominationsData, setNominationsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setError(null);

      try {
        // Загружаем данные за конкретный год из Firebase
        const snapshot = await get(ref(db, `oscars/${yearNum}`));
        const films = snapshot.exists() ? snapshot.val() : [];

        if (!films || films.length === 0) {
          setError(`Данные за ${year} год не найдены`);
          return;
        }

        // Обработка данных (точно как в твоём старом коде)
        const processedData = desiredOrder
          .map(nominationName => {
            const matchingFilms = films
              .filter(movie => movie.oscar?.some(nom => nom.name === nominationName))
              .map(movie => {
                const nom = movie.oscar.find(nom => nom.name === nominationName);
                return {
                  ...movie,
                  isWinner: nom?.win || false,
                };
              })
              .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0));

            if (matchingFilms.length === 0) return null;

            return {
              nominationName,
              films: matchingFilms,
              isPersonCategory: personNominations.has(nominationName),
            };
          })
          .filter(Boolean);

        setNominationsData(processedData);
      } catch (err) {
        console.error('Ошибка загрузки из Firebase:', err);
        setError('Не удалось загрузить данные');
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [yearNum]);

  if (isLoading) {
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

  if (nominationsData.length === 0) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>За {year} год данных нет</h2>
        <p>Возможно, церемония ещё не состоялась или данные отсутствуют</p>
      </div>
    );
  }

  return (
    <div className="year-page">
      <h1>Оскар — {year} год</h1>
      {nominationsData.map(section => (
        <section key={section.nominationName} className="nomination-section">
          <h2 className="nomination-title">{section.nominationName}</h2>

          <div className={`movies-grid ${section.isPersonCategory ? 'person-mode' : ''}`}>
            {section.films.map((entry, idx) => (
              <div
                key={`${entry.kinopoiskId || 'nom'}-${idx}`}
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
  );
}

export default YearPage;