// Jours fériés par pays/langue pour une année donnée
export function getHolidays(year, langue = 'fr') {
  const holidays = {};

  const add = (month, day, label) => {
    const key = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    holidays[key] = label;
  };

  // Easter calculation (Meeus/Jones/Butcher)
  const getEaster = (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  };

  const easter = getEaster(year);
  const easterMs = easter.getTime();
  const addFromEaster = (offset, label) => {
    const d = new Date(easterMs + offset * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    holidays[key] = label;
  };

  if (langue === 'fr') {
    add(1, 1, "Jour de l'An");
    addFromEaster(1, 'Lundi de Pâques');
    add(5, 1, 'Fête du Travail');
    add(5, 8, 'Victoire 1945');
    addFromEaster(39, 'Ascension');
    addFromEaster(50, 'Lundi de Pentecôte');
    add(7, 14, 'Fête Nationale');
    add(8, 15, 'Assomption');
    add(11, 1, 'Toussaint');
    add(11, 11, 'Armistice');
    add(12, 25, 'Noël');
  } else if (langue === 'en') {
    add(1, 1, "New Year's Day");
    addFromEaster(0, 'Easter Sunday');
    addFromEaster(1, 'Easter Monday');
    add(5, 1, 'May Day');
    add(12, 25, 'Christmas Day');
    add(12, 26, 'Boxing Day');
  } else if (langue === 'es') {
    add(1, 1, 'Año Nuevo');
    addFromEaster(-3, 'Jueves Santo');
    addFromEaster(-2, 'Viernes Santo');
    add(5, 1, 'Día del Trabajo');
    add(10, 12, 'Fiesta Nacional');
    add(11, 1, 'Todos los Santos');
    add(12, 6, 'Día de la Constitución');
    add(12, 8, 'Inmaculada Concepción');
    add(12, 25, 'Navidad');
  } else if (langue === 'de') {
    add(1, 1, 'Neujahr');
    addFromEaster(-2, 'Karfreitag');
    addFromEaster(1, 'Ostermontag');
    add(5, 1, 'Tag der Arbeit');
    addFromEaster(39, 'Christi Himmelfahrt');
    addFromEaster(50, 'Pfingstmontag');
    add(10, 3, 'Tag der Deutschen Einheit');
    add(12, 25, '1. Weihnachtstag');
    add(12, 26, '2. Weihnachtstag');
  } else if (langue === 'it') {
    add(1, 1, 'Capodanno');
    add(1, 6, 'Epifania');
    addFromEaster(1, 'Lunedì dell\'Angelo');
    add(4, 25, 'Festa della Liberazione');
    add(5, 1, 'Festa del Lavoro');
    add(6, 2, 'Festa della Repubblica');
    add(8, 15, 'Ferragosto');
    add(11, 1, 'Ognissanti');
    add(12, 8, 'Immacolata Concezione');
    add(12, 25, 'Natale');
    add(12, 26, 'Santo Stefano');
  } else if (langue === 'pt') {
    add(1, 1, 'Ano Novo');
    addFromEaster(-2, 'Sexta-feira Santa');
    addFromEaster(0, 'Páscoa');
    add(4, 25, 'Dia da Liberdade');
    add(5, 1, 'Dia do Trabalhador');
    add(6, 10, 'Dia de Portugal');
    add(8, 15, 'Assunção de Nossa Senhora');
    add(10, 5, 'Implantação da República');
    add(11, 1, 'Dia de Todos os Santos');
    add(12, 1, 'Restauração da Independência');
    add(12, 8, 'Imaculada Conceição');
    add(12, 25, 'Natal');
  }

  return holidays;
}

export function getHolidayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}