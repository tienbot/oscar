// src/App.jsx
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import './App.css';
import Header from './components/Header/Header';
import Home from './pages/Home/Home';
import YearPage from './pages/YearPage/YearPage';
import Nominations from './pages/Nominations/Nominations';
import Country from './pages/Country/Country';
import Film from './pages/Film/Film';
import Person from './pages/Person/Person';
import GenrePage from './pages/GenrePage/GenrePage';
import SearchPage from './pages/SearchPage/SearchPage';
import CeremonyPage from './pages/CeremonyPage/CeremonyPage';

// Компонент, который сбрасывает скролл при смене маршрута
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0); // всегда прокручиваем в самый верх
  }, [pathname]); // срабатывает при каждом изменении пути

  return null;
}

function App() {
  return (
    <Router basename="/oscar">
      <Header />
      <ScrollToTop />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/year/:year" element={<YearPage />} />
          <Route path="/nominations/:slug" element={<Nominations />} />
          <Route path="/countries/:country" element={<Country />} />
          <Route path="/film/:kinopoiskId" element={<Film />} />
          <Route path="/person/:personId" element={<Person />} />
          <Route path="/genre/:slug" element={<GenrePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/ceremony/:year" element={<CeremonyPage />} />
        </Routes>
      </main>
      {/* <Footer /> */}
    </Router>
  );
}

export default App;