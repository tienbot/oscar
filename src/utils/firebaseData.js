// src/utils/firebaseData.js
import { database } from '../firebase';
import { ref, get } from 'firebase/database';

export async function loadOscarsForYear(year) {
  try {
    const snapshot = await get(ref(database, `oscars/${year}`));
    if (snapshot.exists()) {
      return snapshot.val() || [];
    }
    return [];
  } catch (err) {
    console.error('Ошибка загрузки года', year, err);
    return [];
  }
}

export async function loadAllCeremonies() {
  try {
    const snapshot = await get(ref(database, 'ceremonies'));
    if (snapshot.exists()) {
      return snapshot.val() || [];
    }
    return [];
  } catch (err) {
    console.error('Ошибка загрузки церемоний', err);
    return [];
  }
}