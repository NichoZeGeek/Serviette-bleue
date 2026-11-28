// Données de l'application.
// Phase 1 : chargées depuis data/seed.json puis conservées dans le navigateur (localStorage).
// Phase 2 : ces mêmes fonctions appelleront l'API PHP/MySQL (voir docs/schema.sql).

import { nextOccurrence, today, daysBetween, similar, parseISO } from './utils.js';

const KEY = 'serviette-bleue:data:v1';
let data = null;

export async function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      data = migrate(JSON.parse(raw));
      return data;
    }
  } catch (e) {
    console.warn('Données locales illisibles, rechargement des données d’exemple', e);
  }
  return reset();
}

export async function reset() {
  const res = await fetch('data/seed.json', { cache: 'no-cache' });
  data = migrate(await res.json());
  save();
  return data;
}

function migrate(d) {
  for (const k of ['people', 'groups', 'dates', 'ideas', 'gifts', 'shares']) d[k] = d[k] || [];
  d.me = d.me || { name: 'Moi' };
  return d;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Impossible d’enregistrer dans le navigateur', e);
  }
}

export const db = () => data;

export function replaceAll(json) {
  data = migrate(json);
  save();
}

// ---------- Lecture ----------

export const person = (id) => data.people.find((p) => p.id === id);
export const group = (id) => data.groups.find((g) => g.id === id);
export const owner = (id) => (String(id).startsWith('g_') ? group(id) : person(id));
export const find = (coll, id) => data[coll].find((x) => x.id === id);

export const peopleSorted = () => [...data.people].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
export const groupsOf = (pid) => data.groups.filter((g) => g.memberIds.includes(pid));
export const namesOf = (ids) => ids.map((id) => person(id)?.name).filter(Boolean);

export const ideasFor = (pid) => data.ideas.filter((i) => i.recipientIds.includes(pid));
export const giftsFor = (pid) =>
  data.gifts.filter((g) => g.recipientIds.includes(pid)).sort((a, b) => b.date.localeCompare(a.date));

/** Dates propres à la personne + celles de ses groupes. */
export function datesFor(pid) {
  const own = data.dates.filter((d) => d.ownerId === pid);
  const viaGroups = groupsOf(pid).flatMap((g) => data.dates.filter((d) => d.ownerId === g.id));
  return [...own, ...viaGroups];
}

/** Idées / cadeaux d'un groupe : ceux qui visent au moins 2 de ses membres. */
const sharedBy = (list, g) => list.filter((x) => x.recipientIds.filter((id) => g.memberIds.includes(id)).length >= 2);
export const ideasForGroup = (g) => sharedBy(data.ideas, g);
export const giftsForGroup = (g) => sharedBy(data.gifts, g).sort((a, b) => b.date.localeCompare(a.date));

/** Occurrences à venir de toutes les dates, triées. */
export function upcoming(withinDays = 366) {
  const t = today();
  return data.dates
    .map((d) => {
      const occ = nextOccurrence(d, t);
      return occ ? { date: d, occ, days: daysBetween(t, occ), owner: owner(d.ownerId) } : null;
    })
    .filter((x) => x && x.owner && x.days <= withinDays)
    .sort((a, b) => a.days - b.days);
}

export function nextFor(id) {
  const t = today();
  const list = (String(id).startsWith('g_') ? data.dates.filter((d) => d.ownerId === id) : datesFor(id))
    .map((d) => ({ date: d, occ: nextOccurrence(d, t) }))
    .filter((x) => x.occ)
    .sort((a, b) => a.occ - b.occ);
  return list[0] ? { ...list[0], days: daysBetween(t, list[0].occ) } : null;
}

/** Cadeaux offerts plusieurs fois à la même personne (le syndrome de la serviette bleue). */
export function duplicateGifts(pid) {
  const gifts = giftsFor(pid);
  const seen = [];
  for (const g of gifts) {
    const cluster = seen.find((c) => similar(c.title, g.title));
    if (cluster) cluster.items.push(g);
    else seen.push({ title: g.title, items: [g] });
  }
  return seen.filter((c) => c.items.length > 1);
}

/** Pour une idée en cours de saisie : déjà offert à l'un des destinataires ? */
export function alreadyGiven(title, recipientIds, ignoreGiftId = null) {
  if (!title || title.trim().length < 3) return [];
  return data.gifts
    .filter((g) => g.id !== ignoreGiftId && similar(g.title, title))
    .flatMap((g) => g.recipientIds.filter((id) => recipientIds.includes(id)).map((pid) => ({ gift: g, person: person(pid) })))
    .filter((x) => x.person)
    .sort((a, b) => parseISO(b.gift.date) - parseISO(a.gift.date));
}

// ---------- Écriture ----------

export function upsert(coll, obj) {
  const i = data[coll].findIndex((x) => x.id === obj.id);
  if (i >= 0) data[coll][i] = obj;
  else data[coll].push(obj);
  save();
  return obj;
}

export function remove(coll, id) {
  data[coll] = data[coll].filter((x) => x.id !== id);
  if (coll === 'people') cascadePerson(id);
  if (coll === 'groups') {
    data.dates = data.dates.filter((d) => d.ownerId !== id);
    data.shares.forEach((s) => (s.groupIds = s.groupIds.filter((g) => g !== id)));
  }
  save();
}

function cascadePerson(id) {
  data.dates = data.dates.filter((d) => d.ownerId !== id);
  for (const coll of ['ideas', 'gifts']) {
    data[coll].forEach((x) => (x.recipientIds = x.recipientIds.filter((r) => r !== id)));
    data[coll] = data[coll].filter((x) => x.recipientIds.length);
  }
  data.groups.forEach((g) => (g.memberIds = g.memberIds.filter((m) => m !== id)));
  data.shares.forEach((s) => (s.personIds = s.personIds.filter((p) => p !== id)));
}
