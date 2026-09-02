// src/components/FirebaseUploadButton.jsx
import { useState } from 'react';
import { getDatabase, ref, set } from 'firebase/database';
import { app } from './../firebase'; // ← твой файл инициализации

const db = getDatabase(app);

const YEARS = [
  '1929-1931',
  '1932-1934',
  '1935-1936',
  '1937-1938',
  '1939-1940',
  '1941-1942',
  '1943-1944',
  '1945-1946',
  '1947-1948',
  '1949-1950',
  '1951-1952',
  '1953-1954',
  '1955-1956',
  '1957-1958',
  '1959-1960',
  '1961-1962',
  '1963-1964',
  '1965-1966',
  '1967-1968',
  '1969-1970',
  '1971-1972',
  '1973-1974',
  '1975-1976',
  '1977-1978',
  '1979-1980',
  '1981-1982',
  '1983-1984',
  '1985-1986',
  '1987-1988',
  '1989-1990',
  '1991-1992',
  '1993-1994',
  '1995-1996',
  '1997-1998',
  '1999-2000',
  '2001-2002',
  '2003-2004',
  '2005-2006',
  '2007-2008',
  '2009-2010',
  '2011-2012',
  '2013-2014',
  '2015-2016',
  '2017-2018',
  '2019-2020',
  '2021-2022',
  '2023-2024',
  '2025-2026',
];

export default function FirebaseUploadButton() {
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const uploadAll = async () => {
    if (isUploading) return;
    setIsUploading(true);
    setStatus('Начинаем загрузку...');
    setProgress(0);

    const total = YEARS.length + 1; // + ceremony.json
    let current = 0;

    try {
      // 1. Загружаем все oscar_*.json и разбиваем по годам
      for (const range of YEARS) {
        current++;
        const fileName = `oscar_${range}.json`;
        setStatus(`Загружаю и разбиваю ${fileName} (${current}/${total})...`);

        const response = await fetch(`/oscar/data/${fileName}`);
        if (!response.ok) throw new Error(`Не найден файл ${fileName}`);

        const chunks = await response.json(); // массив [{year: 1939, films: [...]}, {year: 1940, films: [...]}]

        // Разбиваем на отдельные годы
        for (const chunk of chunks) {
          const yearKey = chunk.year;
          if (yearKey) {
            await set(ref(db, `oscars/${yearKey}`), chunk.films || []);
            console.log(`Сохранён год ${yearKey}`);
          }
        }

        setProgress((current / total) * 100);
      }

      // 2. Загружаем ceremony.json
      current++;
      setStatus(`Загружаю ceremony.json (${current}/${total})...`);
      const ceremonyResponse = await fetch('/oscar/data/ceremony.json');
      if (!ceremonyResponse.ok) throw new Error('Не найден ceremony.json');

      const ceremonyData = await ceremonyResponse.json();
      await set(ref(db, 'ceremonies'), ceremonyData);

      setProgress(100);
      setStatus('Все данные успешно загружены в Firebase! Каждый год отдельно.');
      alert('Загрузка завершена! Годы теперь отдельные: 1940, 1941, 1942 и т.д.');
    } catch (err) {
      console.error(err);
      setStatus(`Ошибка: ${err.message}`);
      alert('Произошла ошибка при загрузке');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <button
        onClick={uploadAll}
        disabled={isUploading}
        style={{
          padding: '12px 24px',
          fontSize: '18px',
          backgroundColor: isUploading ? '#ccc' : '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: isUploading ? 'not-allowed' : 'pointer',
        }}
      >
        {isUploading ? 'Загрузка...' : 'Загрузить все данные в Firebase (по годам)'}
      </button>

      {status && <p style={{ marginTop: '16px', fontWeight: 'bold' }}>{status}</p>}

      {progress > 0 && (
        <div style={{ marginTop: '16px' }}>
          <progress value={progress} max="100" style={{ width: '300px' }} />
          <span> {Math.round(progress)}%</span>
        </div>
      )}
    </div>
  );
}