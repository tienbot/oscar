// src/components/Header/Header.jsx
import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Header.css';
import logo from '../../../public/oscars.svg';
import NominationsDropdown from '../HeaderDropdowns/Nominations';
import YearsDropdown from '../HeaderDropdowns/Years';
import GenresDropdown from '../HeaderDropdowns/Genres';
import CountriesDropdown from '../HeaderDropdowns/Countries';
import CeremoniesDropdown from '../HeaderDropdowns/Ceremonies';
import Search from '../Search/Search';

function Header() {
  const [openMenu, setOpenMenu] = useState(null);
  const navigate = useNavigate();
  const headerRef = useRef(null); // ref на весь хедер для проверки клика

  // Закрытие меню при клике вне
  useEffect(() => {
    if (!openMenu) return;

    const handleClickOutside = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };

    document.addEventListener('click', handleClickOutside, true);

    return () => {
      document.removeEventListener('click', handleClickOutside, true);
    };
  }, [openMenu]);

  const toggleMenu = (menu) => {
    setOpenMenu(prev => prev === menu ? null : menu);
  };

  const handleYearClick = (year) => {
    navigate(`/year/${year}`);
    setOpenMenu(null);
  };

  const handleNominationClick = (slug) => {
    navigate(`/nominations/${slug}`);
    setOpenMenu(null);
  };

  const handleGenreClick = (slug) => {
    navigate(`/genre/${slug}`);
    setOpenMenu(null);
  };

  const handleCountryClick = (countryName) => {
    const slug = countryName
      .replace(/[^a-zа-яё0-9\s-]/gi, '')
    navigate(`/countries/${slug}`);
    setOpenMenu(null);
  };

  return (
    <header className="header" ref={headerRef}>
      <Link to="/" style={{ color: 'white', textDecoration: 'none', flexShrink: 0 }}>
        <div className="logo">
          <img src={logo} alt="Oscar Films Logo" /> Oscar Films
        </div>
      </Link>

       {/* Поиск */}
       <Search />

      <nav>
        {/* Номинации */}
        <NominationsDropdown 
          openMenu={openMenu}
          toggleMenu={toggleMenu}
          handleNominationClick={handleNominationClick}
        />

        {/* Года */}
        <YearsDropdown
          openMenu={openMenu}
          toggleMenu={toggleMenu}
          handleYearClick={handleYearClick}
        />

        {/* Жанры */}
        <GenresDropdown
          openMenu={openMenu}
          toggleMenu={toggleMenu}
          handleGenreClick={handleGenreClick}
        />

        {/* Страны */}
        <CountriesDropdown
          openMenu={openMenu}
          toggleMenu={toggleMenu}
          handleCountryClick={handleCountryClick}
        />

        {/* Церемонии */}
        <CeremoniesDropdown
          openMenu={openMenu}
          toggleMenu={toggleMenu}
        />
      </nav>
    </header>
  );
}

export default Header;