// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database'; // если используешь Realtime Database

// Твоя конфигурация Firebase (замени на свои значения)
const firebaseConfig = {
  apiKey: "AIzaSyAtzRAfbrTDRvf1dkfSSluTErk3Bof0SOA",
  authDomain: "oscar-fbd39.firebaseapp.com",
  databaseURL: "https://oscar-fbd39-default-rtdb.firebaseio.com",
  projectId: "oscar-fbd39",
  storageBucket: "oscar-fbd39.firebasestorage.app",
  messagingSenderId: "949990385529",
  appId: "1:949990385529:web:716d908ac5476cbe49b1a8",
  measurementId: "G-LG25TV0R0D"
};

// Инициализация приложения
const app = initializeApp(firebaseConfig);

// Экспортируем всё, что нужно
export const database = getDatabase(app); // для Realtime Database
export { app }; // основной экземпляр приложения

// Если позже добавишь Authentication, Analytics и т.д. — экспортируй их тоже
// export const auth = getAuth(app);
// export const analytics = getAnalytics(app);