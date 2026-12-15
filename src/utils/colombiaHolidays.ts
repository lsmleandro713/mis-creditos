// Cálculo automático de festivos y días hábiles en Colombia (Ley Emiliani)

const getEasterSunday = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
};

const nextMonday = (date: Date): Date => {
  const day = date.getDay();
  if (day === 1) return date;
  const diff = day === 0 ? 1 : 8 - day;
  const res = new Date(date);
  res.setDate(date.getDate() + diff);
  return res;
};

const addDays = (date: Date, days: number): Date => {
  const res = new Date(date);
  res.setDate(date.getDate() + days);
  return res;
};

const formatYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getColombiaHolidays = (year: number): Set<string> => {
  const holidays: Date[] = [
    // Fijos inamovibles
    new Date(year, 0, 1),   // Año Nuevo
    new Date(year, 4, 1),   // Día del Trabajo
    new Date(year, 6, 20),  // Independencia
    new Date(year, 7, 7),   // Batalla de Boyacá
    new Date(year, 11, 8),  // Inmaculada Concepción
    new Date(year, 11, 25), // Navidad
    // Trasladables a lunes (Ley Emiliani)
    nextMonday(new Date(year, 0, 6)),   // Reyes Magos
    nextMonday(new Date(year, 2, 19)),  // San José
    nextMonday(new Date(year, 5, 29)),  // San Pedro y San Pablo
    nextMonday(new Date(year, 7, 15)),  // Asunción de la Virgen
    nextMonday(new Date(year, 9, 12)),  // Día de la Raza
    nextMonday(new Date(year, 10, 1)),  // Todos los Santos
    nextMonday(new Date(year, 10, 11)), // Independencia de Cartagena
  ];

  // Basados en Pascua
  const easter = getEasterSunday(year);
  holidays.push(
    addDays(easter, -3),             // Jueves Santo
    addDays(easter, -2),             // Viernes Santo
    nextMonday(addDays(easter, 43)), // Ascensión del Señor
    nextMonday(addDays(easter, 64)), // Corpus Christi
    nextMonday(addDays(easter, 71))  // Sagrado Corazón
  );

  return new Set(holidays.map(formatYMD));
};

export const getBusinessDaysInfo = (yearMonth: string) => {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  const holidays = getColombiaHolidays(year);

  const todayStr = formatYMD(new Date());
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let totalHabiles = 0;
  let habilesRestantes = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const current = new Date(year, month, d);
    const dayOfWeek = current.getDay();
    const ymd = formatYMD(current);

    // Lunes (1) a Sabado (5) y que no sea festivo
    if (dayOfWeek >= 1 && dayOfWeek <= 6 && !holidays.has(ymd)) {
      totalHabiles++;
      if (ymd >= todayStr) {
        habilesRestantes++;
      }
    }
  }

  return { totalHabiles, habilesRestantes };
};

export const getElapsedBusinessDays = (yearMonth: string, maxDays: number): number => {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  const holidays = getColombiaHolidays(year);

  const today = new Date();
  const todayStr = formatYMD(today);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let elapsed = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const current = new Date(year, month, d);
    const dayOfWeek = current.getDay();
    const ymd = formatYMD(current);

    if (ymd > todayStr) break;

    // Lunes (1) a Sábado (6) y que no sea festivo
    if (dayOfWeek >= 1 && dayOfWeek <= 6 && !holidays.has(ymd)) {
      elapsed++;
    }
  }

  return Math.min(elapsed, maxDays);
};