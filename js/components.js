// Morceaux d'interface réutilisables (chaînes HTML).

import { esc, initials, MONTHS, euros, formatDate, daysLabel, ageAt, DATE_KINDS } from './utils.js';
import * as S from './store.js';

const svg = (body, size = 22) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const icons = {
  back: svg('<path d="M15 18l-6-6 6-6"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 26),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>', 20),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18),
  people: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 016 4.8"/>'),
  gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9"/><path d="M12 8c-1.5-3-5-4-5.5-2S9 8 12 8zM12 8c1.5-3 5-4 5.5-2S15 8 12 8z"/>'),
  bulb: svg('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>'),
  calendar: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
  share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
  check: svg('<path d="M20 6L9 17l-5-5"/>', 18),
  alert: svg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>'),
  link: svg('<path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1"/><path d="M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>', 16),
  bell: svg('<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>', 16),
  logo: `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32"><rect x="6" y="5" width="20" height="22" rx="3" fill="#3FC1C9"/><path d="M6 11h20M6 17h20M6 23h20" stroke="#0B2545" stroke-width="1.6"/><path d="M10 27v3M16 27v3M22 27v3" stroke="#3FC1C9" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  fish: `<svg aria-hidden="true" width="64" height="40" viewBox="0 0 64 40"><path d="M4 20c8-12 26-15 40-6l14-8v28l-14-8C30 35 12 32 4 20z" fill="#FF9A66"/><path d="M22 8c2 8 2 16 0 24M32 9c1.5 7 1.5 15 0 22" stroke="#FFFFFF" stroke-width="3"/><circle cx="13" cy="18" r="2.2" fill="#0B2545"/></svg>`
};

export function avatar(entity, size = 48) {
  if (!entity) return '';
  const isGroup = String(entity.id).startsWith('g_');
  const color = isGroup ? S.person(entity.memberIds[0])?.color || '#9AD0F5' : entity.color;
  const fs = Math.round(size * 0.32);
  return `<span class="avatar ${isGroup ? 'avatar--group' : ''}" style="width:${size}px;height:${size}px;font-size:${fs}px;background:${esc(color)}">${esc(initials(entity.name))}</span>`;
}

export const ownerHref = (id) => (String(id).startsWith('g_') ? `#/groupe/${id}` : `#/personne/${id}`);

export const empty = (text, cta = '') => `<div class="empty">${icons.fish}<p>${text}</p>${cta}</div>`;

export function recipientsLine(ids, exceptId) {
  const others = ids.filter((id) => id !== exceptId);
  if (!others.length) return '';
  return S.namesOf(others).map(esc).join(', ');
}

export function ideaCard(idea, contextId) {
  const others = recipientsLine(idea.recipientIds, contextId);
  const all = S.namesOf(idea.recipientIds).map(esc).join(', ');
  const given = S.alreadyGiven(idea.title, idea.recipientIds);
  return `
  <li class="card idea">
    <a class="card__main" href="#/idee/${idea.id}">
      <span class="row-between">
        <strong class="card__title">${esc(idea.title)}</strong>
        <span class="price">${euros(idea.price)}</span>
      </span>
      ${idea.note ? `<span class="muted">${esc(idea.note)}</span>` : ''}
      ${contextId === undefined ? `<span class="tag tag--sea">Pour : ${all}</span>` : others ? `<span class="tag tag--sea">Aussi pour : ${others}</span>` : ''}
      ${given.length ? `<span class="tag tag--warn">${icons.alert} Déjà offert à ${esc(given[0].person.name)} (${formatDate(given[0].gift.date)})</span>` : ''}
    </a>
    <div class="card__actions">
      ${idea.url ? `<a class="btn-ghost" href="${esc(idea.url)}" target="_blank" rel="noopener">${icons.link} Lien</a>` : ''}
      <a class="btn-ghost btn-ghost--strong" href="#/cadeau/new?fromIdea=${idea.id}">${icons.check} C'est offert</a>
    </div>
  </li>`;
}

export function giftItem(g, contextId) {
  const others = recipientsLine(g.recipientIds, contextId);
  return `
  <li>
    <a class="card gift" href="#/cadeau/${g.id}">
      <span class="eyebrow">${formatDate(g.date)} · ${esc(g.occasion || '')}</span>
      <strong class="card__title">${esc(g.title)}</strong>
      ${others ? `<span class="muted">Cadeau commun pour ${contextId ? 'aussi ' : ''}${others}</span>` : ''}
      ${g.with ? `<span class="muted">Offert avec ${esc(g.with)}</span>` : ''}
    </a>
  </li>`;
}

export function dateItem(d, occ, days, showOwner = false) {
  const age = ageAt(d, occ);
  const o = S.owner(d.ownerId);
  const kind = DATE_KINDS[d.kind] && DATE_KINDS[d.kind] !== d.label ? DATE_KINDS[d.kind] : '';
  const title = showOwner && o ? o.name : d.label;
  const sub = [
    showOwner ? esc(d.label) : kind,
    showOwner ? (d.recurring ? '' : 'une fois') : d.recurring ? 'chaque année' : 'une fois',
    age ? `${age} ans` : ''
  ].filter(Boolean).join(' · ');
  return `
  <li>
    <a class="card date-item" href="#/date/${d.id}">
      <span class="date-chip"><span class="date-chip__day">${String(d.day).padStart(2, '0')}</span><span class="date-chip__month">${MONTHS[d.month - 1]}</span></span>
      <span class="grow col">
        <strong>${esc(title)}</strong>
        <span class="muted small">${sub}</span>
      </span>
      ${days !== null && days !== undefined ? `<span class="days ${days <= 14 ? 'days--soon' : ''}">${daysLabel(days)}</span>` : '<span class="muted small">passée</span>'}
    </a>
  </li>`;
}

export function tabs(base, current, list) {
  return `<div class="tabs" role="tablist">${list
    .map(([k, label, n]) => `<a role="tab" aria-selected="${k === current}" class="tab ${k === current ? 'is-active' : ''}" href="${base}?tab=${k}">${label}${n !== undefined ? ` <span class="tab__n">${n}</span>` : ''}</a>`)
    .join('')}</div>`;
}

export function dupAlert(pid) {
  const dups = S.duplicateGifts(pid);
  if (!dups.length) return '';
  return dups
    .map((c) => {
      const years = c.items.map((g) => g.date.slice(0, 4)).sort().join(' et ');
      return `<div class="alert alert--orange" role="alert">${icons.alert}<span><strong>${esc(c.title)}</strong> déjà offert ${c.items.length} fois (${years}). On évite la ${c.items.length + 1 === 3 ? 'troisième' : `${c.items.length + 1}e`} ?</span></div>`;
    })
    .join('');
}

/** Sélecteur de destinataires : cases à cocher présentées en pastilles. */
export function recipientPicker(selected = [], name = 'recipients') {
  return `<div class="chips-pick">${S.peopleSorted()
    .map(
      (p) => `<label class="pick">
        <input type="checkbox" name="${name}" value="${p.id}" ${selected.includes(p.id) ? 'checked' : ''}>
        <span class="pick__inner">${avatar(p, 28)}${esc(p.name)}</span>
      </label>`
    )
    .join('')}</div>`;
}

export const toggle = (name, checked, label, hint = '') => `
  <label class="toggle-row">
    <span class="grow col"><span class="strong">${label}</span>${hint ? `<span class="muted small">${hint}</span>` : ''}</span>
    <input type="checkbox" class="switch" name="${name}" ${checked ? 'checked' : ''}>
  </label>`;
