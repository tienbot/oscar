// src/components/Ceremonies.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getCeremoniesList } from '../../data/ceremony-loader.js';

function CeremoniesDropdown({ openMenu, toggleMenu }) {
  const navigate = useNavigate();

  const ceremonies = getCeremoniesList(); // динамический список

  const handleCeremonyClick = (year) => {
    navigate(`/ceremony/${year}`);
    toggleMenu('ceremonies'); // закрываем меню
  };

  return (
    <div className="dropdown">
      <button
        onClick={() => toggleMenu('ceremonies')}
        className={openMenu === 'ceremonies' ? 'active' : ''}
      >
        Церемонии ▾
      </button>

      {openMenu === 'ceremonies' && (
        <ul className="dropdown-menu" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {ceremonies.length === 0 ? (
            <li>Нет доступных церемоний</li>
          ) : (
            ceremonies.map((ceremony) => (
              <li
                key={ceremony.slug}
                onClick={() => handleCeremonyClick(ceremony.year)}
              >
                {ceremony.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default CeremoniesDropdown;