import type { CohortMaterial } from '../types';

/**
 * Extracts real exercise numbers/labels from a material's text content if present
 * (supports French "Exercice 1", "Exo 2", "Ex 3" and Arabic "التمرين 1", "تمرين 2").
 * Falls back cleanly to Ex 1..Ex 6 so students can always pick specific exercises.
 */
export function detectExercisesInMaterial(material?: CohortMaterial | null): string[] {
  const defaultList = ['Ex 1', 'Ex 2', 'Ex 3', 'Ex 4', 'Ex 5', 'Ex 6'];
  if (!material?.content) return defaultList;

  const found = new Set<number>();
  const regex = /(?:exercice|exo|ex\.?|التمرين|تمرين)\s*(?:n°\s*|numéro\s*)?(\d{1,2})\b/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(material.content)) !== null) {
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num >= 1 && num <= 20) {
      found.add(num);
    }
  }

  if (found.size === 0) return defaultList;
  const maxNum = Math.min(12, Math.max(...Array.from(found)));
  const count = Math.max(maxNum, found.size);
  if (count <= 12) {
    return Array.from({ length: count }, (_, idx) => `Ex ${idx + 1}`);
  }
  return Array.from(found)
    .sort((a, b) => a - b)
    .slice(0, 12)
    .map((n) => `Ex ${n}`);
}

export function formatIsoDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTaskDateHuman(dateIso: string, uiLang: 'ar' | 'fr'): string {
  const todayIso = formatIsoDateOffset(0);
  const tomorrowIso = formatIsoDateOffset(1);
  if (dateIso === todayIso) return uiLang === 'ar' ? 'اليوم' : "Aujourd'hui";
  if (dateIso === tomorrowIso) return uiLang === 'ar' ? 'غداً' : 'Demain';
  return dateIso;
}
