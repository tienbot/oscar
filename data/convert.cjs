// // convert2.cjs — версия с явным абсолютным путём и защитой от ошибок
// const fs = require('fs');
// const path = require('path');

// // Укажи абсолютный путь к папке с файлами (скопируй из pwd)
// const inputDir = '/Users/aleksandrplygun/Desktop/Остальное/Разное/Projects/oscar/src/data2';

// console.log('Текущая папка скрипта:', __dirname);
// console.log('Ищем файлы в:', inputDir);

// try {
//   const files = fs.readdirSync(inputDir).filter(f => f.startsWith('oscar_') && f.endsWith('.js'));
//   console.log('Найдено файлов:', files.length);

//   files.forEach(file => {
//     const fullPath = path.join(inputDir, file);
//     console.log('Пытаюсь загрузить:', fullPath);

//     try {
//       const module = require(fullPath);
//       const data = module.default || module;
//       const output = path.join(inputDir, file.replace('.js', '.json'));
//       fs.writeFileSync(output, JSON.stringify(data, null, 2));
//       console.log(`Успех: ${file} → ${output}`);
//     } catch (err) {
//       console.error(`Ошибка при обработке ${file}:`, err.message);
//     }
//   });
// } catch (err) {
//   console.error('Ошибка чтения директории:', err.message);
// }

// convert.cjs
const fs = require('fs');
const path = require('path');

// Укажи абсолютный путь к папке с файлами (скопируй из pwd)
const inputDir = '/Users/aleksandrplygun/Desktop/Остальное/Разное/Projects/oscar/src/data2';

console.log('Текущая папка скрипта:', __dirname);
console.log('Ищем файлы в:', inputDir);

try {
  // Для теста — обрабатываем только ceremony.js
  const file = 'ceremony.js';
  const fullPath = path.join(inputDir, file);
  
  console.log('Пытаюсь загрузить:', fullPath);

  const module = require(fullPath);
  const data = module.default || module;

  const output = path.join(inputDir, 'ceremony.json');
  fs.writeFileSync(output, JSON.stringify(data, null, 2));
  console.log(`Готово: ${output}`);
} catch (err) {
  console.error('Ошибка:', err.message);
}