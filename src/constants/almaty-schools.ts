/** Школы, участвующие в «топе Алматы» (можно расширять). */
export const ALMATY_SCHOOL_NAMES = [
  "РФМШ Алматы",
  "НИШ ФМН Алматы",
  "НИШ ХБН Алматы",
  "НИШ ШУ Алматы",
  "Школа №1",
  "Школа №2",
  "Школа №3",
  "Лицей для одарённых детей",
] as const;

export function isAlmatySchoolName(school: string): boolean {
  const s = school.trim().toLowerCase();
  if (s.includes("алматы") || s.includes("almaty")) return true;
  return ALMATY_SCHOOL_NAMES.some(
    (name) => name.toLowerCase() === school.trim().toLowerCase(),
  );
}
