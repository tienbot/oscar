// src/components/YearsDropdown.jsx
import React from 'react';

function YearsDropdown({ openMenu, toggleMenu, handleYearClick }) {
  // Массив лет (от 2026 до 1929) — перенесён сюда, так как используется только в этом компоненте
  const years = Array.from({ length: 98 }, (_, i) => 2026 - i);

  return (
    <div className="dropdown">
      <button
        onClick={() => toggleMenu('years')}
        className={openMenu === 'years' ? 'active' : ''}
      >
        Года ▾
      </button>

      {openMenu === 'years' && (
        <ul className="dropdown-menu" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {years.map((year) => (
            <li key={year} onClick={() => handleYearClick(year)}>
              {year}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default YearsDropdown;