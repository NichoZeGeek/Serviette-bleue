// Petits outils partagés : échappement HTML, dates, comparaison de titres.

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const MONTHS_LONG = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

export const FISH_COLORS = ['#FF9A66', '#FFD23F', '#FF8FAB', '#3FC1C9', '#9AD0F5', '#B8E986', '#C3A6FF', '#F6C445'];

export const CATEGORIES = { famille: 'Famille', amis: 'Amis', collegues: 'Collègues', autres: 'Autres' };
export const DATE_KINDS = { anniversaire: 'Anniversaire', fete: 'Fête', custom: 'Date perso' };
export const OCCASIONS = ['Anniversaire', 'Noël', 'Fête', 'Fête des mères', 'Fête des pères', 'Mariage', 'Crémaillère', 'Naissance', 'Juste comme ça', 'Autre'];

/** Aujourd'hui à minuit (heure locale). */
export function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function parseISO(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export const formatDate = (iso) => {
  if (!iso) return '';
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** Prochaine occurrence d'une date (récurrente ou non). null si passée. */
export function nextOccurrence(date, from = today()) {
  if (date.recurring) {
    let d = new Date(from.getFullYear(), date.month - 1, date.day);
    if (d < from) d = new Date(from.getFullYear() + 1, date.month - 1, date.day);
    return d;
  }
  if (!date.year) return null;
  const d = new Date(date.year, date.month - 1, date.day);
  return d >= from ? d : null;
}

export const daysBetween = (a, b) => Math.round((b - a) / 86400000);

export function daysLabel(n) {
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return 'Demain';
  return `J-${n}`;
}

/** Âge atteint à l'occurrence donnée (anniversaires avec année connue). */
export function ageAt(date, occ) {
  if (date.kind !== 'anniversaire' || !date.year || !occ) return null;
  return occ.getFullYear() - date.year;
}

export function initials(name) {
  const parts = String(name).replace('&', ' & ').split(/\s+/).filter(Boolean);
  if (parts.includes('&')) return parts.filter((p) => p !== '&').map((p) => p[0]).join('&').toUpperCase().slice(0, 3);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'en', 'pour', 'avec', 'a', 'au', 'aux', 'd', 'l']);
const words = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));

/** Deux titres de cadeau désignent-ils (probablement) la même chose ? */
export function similar(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return false;
  let common = 0;
  A.forEach((w) => { if (B.has(w)) common++; });
  return common > 0 && common / Math.min(A.size, B.size) >= 0.6;
}

export const euros = (n) => (n || n === 0) && n !== '' ? `${Number(n).toLocaleString('fr-FR')} €` : '';

export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
