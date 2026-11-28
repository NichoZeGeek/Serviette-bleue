// Formulaires (création / modification) et leur enregistrement.

import * as S from './store.js';
import { esc, uid, toISO, today, MONTHS_LONG, CATEGORIES, DATE_KINDS, OCCASIONS, FISH_COLORS, formatDate } from './utils.js';
import { icons, recipientPicker, toggle, avatar, ownerHref } from './components.js';

const field = (label, input, hint = '') => `<label class="field"><span class="field__label">${label}</span>${input}${hint ? `<span class="muted small">${hint}</span>` : ''}</label>`;
const text = (name, value = '', attrs = '') => `<input class="input" name="${name}" value="${esc(value)}" ${attrs}>`;
const select = (name, options, value) =>
  `<select class="input" name="${name}">${options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const delBtn = (coll, id, label, next) =>
  `<button type="button" class="btn-ghost danger" data-action="delete" data-coll="${coll}" data-id="${id}" data-next="${next}" data-label="${esc(label)}">Supprimer</button>`;
const actions = (extra = '') => `<div class="form-actions"><button class="btn" type="submit">Enregistrer</button>${extra}</div>`;
const backFor = (ids) => (ids.length === 1 ? ownerHref(ids[0]) : '#/idees');
const forIds = (q) => (q.get('for') || '').split(',').filter(Boolean);

function dayMonthYear(d = {}) {
  return `<div class="grid-3">
    ${field('Jour', `<input class="input" type="number" name="day" min="1" max="31" required value="${esc(d.day ?? '')}">`)}
    ${field('Mois', select('month', MONTHS_LONG.map((m, i) => [i + 1, m]), d.month ?? today().getMonth() + 1))}
    ${field('Année', `<input class="input" type="number" name="year" min="1900" max="2100" placeholder="facultatif" value="${esc(d.year ?? '')}">`)}
  </div>`;
}

// ---------- Personne ----------

export function personForm(id) {
  const p = id ? S.person(id) : { name: '', relation: '', category: 'amis', color: FISH_COLORS[S.db().people.length % FISH_COLORS.length], notes: '' };
  if (!p) return null;
  return {
    nav: 'proches',
    kicker: id ? 'Modifier' : 'Nouveau proche',
    title: id ? p.name : 'Ajouter un proche',
    back: id ? `#/personne/${id}` : '#/proches',
    body: `<form class="form" data-form="person" data-id="${id || ''}">
      ${field('Prénom ou surnom', text('name', p.name, 'required autocomplete="off"'))}
      ${field('Lien', text('relation', p.relation, 'placeholder="Copain d’enfance, cousine, voisin…"'))}
      ${field('Catégorie', select('category', Object.entries(CATEGORIES), p.category))}
      <fieldset class="field"><legend class="field__label">Couleur</legend>
        <div class="swatches">${FISH_COLORS.map((c) => `<label class="swatch"><input type="radio" name="color" value="${c}" ${c === p.color ? 'checked' : ''}><span style="background:${c}" aria-label="${c}"></span></label>`).join('')}</div>
      </fieldset>
      ${id ? '' : `<fieldset class="field"><legend class="field__label">Anniversaire (facultatif)</legend>${dayMonthYear({}).replace('required', '')}</fieldset>`}
      ${field('Notes', `<textarea class="input" name="notes" rows="3" placeholder="Goûts, tailles, allergies…">${esc(p.notes)}</textarea>`)}
      ${actions(id ? delBtn('people', id, p.name, '#/proches') : '')}
    </form>`
  };
}

// ---------- Groupe / couple ----------

export function groupForm(id) {
  const g = id ? S.group(id) : { name: '', kind: 'couple', memberIds: [] };
  if (!g) return null;
  return {
    nav: 'proches',
    kicker: id ? 'Modifier' : 'Nouveau',
    title: id ? g.name : 'Couple ou groupe',
    back: id ? `#/groupe/${id}` : '#/proches',
    body: `<form class="form" data-form="group" data-id="${id || ''}">
      ${field('Nom', text('name', g.name, 'required placeholder="Léa & Hugo, Les cousins…"'))}
      ${field('Type', select('kind', [['couple', 'Couple'], ['groupe', 'Groupe (famille, bande, collègues…)']], g.kind))}
      <fieldset class="field"><legend class="field__label">Membres</legend>${recipientPicker(g.memberIds, 'members')}</fieldset>
      ${actions(id ? delBtn('groups', id, g.name, '#/proches') : '')}
    </form>`
  };
}

// ---------- Idée ----------

export function ideaForm(id, q) {
  const i = id ? S.find('ideas', id) : { title: '', price: '', note: '', url: '', recipientIds: forIds(q) };
  if (!i) return null;
  return {
    nav: 'idees',
    kicker: id ? 'Modifier l’idée' : 'Nouvelle idée',
    title: id ? i.title : 'Une idée de cadeau',
    back: backFor(i.recipientIds),
    body: `<form class="form" data-form="idea" data-id="${id || ''}">
      ${field('Idée de cadeau', text('title', i.title, 'required autocomplete="off" placeholder="Masque & tuba, place de concert…"'))}
      <div class="grid-2">
        ${field('Budget estimé (€)', `<input class="input" type="number" min="0" step="1" name="price" value="${esc(i.price)}">`)}
        ${field('Lien (facultatif)', text('url', i.url, 'type="url" placeholder="https://…"'))}
      </div>
      ${field('Note', `<textarea class="input" name="note" rows="2" placeholder="Taille, couleur, où l’acheter…">${esc(i.note)}</textarea>`)}
      <fieldset class="field"><legend class="field__label">Pour qui ? (une ou plusieurs personnes)</legend>${recipientPicker(i.recipientIds)}</fieldset>
      <div id="warn-zone" aria-live="polite">${warnings(i.title, i.recipientIds)}</div>
      ${actions(id ? delBtn('ideas', id, i.title, backFor(i.recipientIds)) + `<a class="btn-ghost btn-ghost--strong" href="#/cadeau/new?fromIdea=${id}">${icons.check} C'est offert</a>` : '')}
    </form>`
  };
}

// ---------- Cadeau offert ----------

export function giftForm(id, q) {
  const idea = q.get('fromIdea') ? S.find('ideas', q.get('fromIdea')) : null;
  const g = id
    ? S.find('gifts', id)
    : { title: idea?.title || '', date: toISO(today()), occasion: 'Anniversaire', recipientIds: idea?.recipientIds || forIds(q), with: '', price: idea?.price ?? '' };
  if (!g) return null;
  return {
    nav: 'proches',
    kicker: id ? 'Modifier' : 'Cadeau offert',
    title: id ? g.title : idea ? 'C’est offert !' : 'Noter un cadeau',
    back: idea ? `#/idee/${idea.id}` : backFor(g.recipientIds),
    body: `<form class="form" data-form="gift" data-id="${id || ''}">
      ${idea ? `<input type="hidden" name="fromIdea" value="${idea.id}">` : ''}
      ${field('Cadeau', text('title', g.title, 'required autocomplete="off"'))}
      <div class="grid-2">
        ${field('Date', `<input class="input" type="date" name="date" required value="${esc(g.date)}">`)}
        ${field('Occasion', select('occasion', OCCASIONS.map((o) => [o, o]), g.occasion))}
      </div>
      <div class="grid-2">
        ${field('Prix (€)', `<input class="input" type="number" min="0" step="1" name="price" value="${esc(g.price)}">`)}
        ${field('Offert avec', text('with', g.with, 'placeholder="Julie, les collègues…"'))}
      </div>
      <fieldset class="field"><legend class="field__label">Pour qui ? (plusieurs = cadeau commun)</legend>${recipientPicker(g.recipientIds)}</fieldset>
      <div id="warn-zone" aria-live="polite">${warnings(g.title, g.recipientIds, id)}</div>
      ${idea ? toggle('removeIdea', true, 'Retirer l’idée de la boîte à idées', 'Elle est devenue un cadeau offert') : ''}
      ${actions(id ? delBtn('gifts', id, g.title, backFor(g.recipientIds)) : '')}
    </form>`
  };
}

// ---------- Date ----------

export function dateForm(id, q) {
  const d = id ? S.find('dates', id) : { ownerId: forIds(q)[0] || '', label: 'Anniversaire', kind: 'anniversaire', day: '', month: today().getMonth() + 1, year: '', recurring: true, remindDays: 14 };
  if (!d) return null;
  const owners = [...S.peopleSorted().map((p) => [p.id, p.name]), ...S.db().groups.map((g) => [g.id, `${g.name} (${g.kind})`])];
  const o = S.owner(d.ownerId);
  return {
    nav: 'agenda',
    kicker: id ? 'Modifier la date' : 'Nouvelle date',
    title: o ? o.name : 'Une date à retenir',
    back: o ? ownerHref(o.id) : '#/agenda',
    body: `<form class="form" data-form="date" data-id="${id || ''}">
      ${field('Pour', select('ownerId', owners, d.ownerId))}
      <div class="grid-2">
        ${field('Type', select('kind', Object.entries(DATE_KINDS), d.kind))}
        ${field('Intitulé', text('label', d.label, 'required placeholder="Anniversaire, Saint-…, rencontre…"'))}
      </div>
      ${dayMonthYear(d)}
      ${toggle('recurring', d.recurring, 'Chaque année', 'Décochez pour un événement unique (crémaillère, naissance…)')}
      ${field('Me rappeler', select('remindDays', [[0, 'Pas de rappel'], [3, '3 jours avant'], [7, '1 semaine avant'], [14, '2 semaines avant'], [21, '3 semaines avant'], [30, '1 mois avant']], d.remindDays), 'Les rappels par e-mail arriveront avec le serveur (phase 2).')}
      ${actions(id ? delBtn('dates', id, d.label, o ? ownerHref(o.id) : '#/agenda') : '')}
    </form>`
  };
}

// ---------- Partage ----------

export function shareForm(id) {
  const s = id ? S.find('shares', id) : { name: '', email: '', role: 'lecture', personIds: [], groupIds: [], include: { ideas: true, gifts: false, dates: true } };
  if (!s) return null;
  return {
    nav: 'partage',
    kicker: id ? 'Modifier le partage' : 'Inviter un abonné',
    title: id ? s.name : 'Nouveau partage',
    back: '#/partage',
    body: `<form class="form" data-form="share" data-id="${id || ''}">
      <div class="grid-2">
        ${field('Nom', text('name', s.name, 'required'))}
        ${field('E-mail', text('email', s.email, 'type="email" required'))}
      </div>
      ${field('Droits', select('role', [['lecture', 'Lecture seule'], ['edition', 'Peut ajouter et modifier']], s.role))}
      <fieldset class="field"><legend class="field__label">Groupes partagés</legend>
        <div class="chips-pick">${S.db().groups.map((g) => `<label class="pick"><input type="checkbox" name="groupIds" value="${g.id}" ${s.groupIds.includes(g.id) ? 'checked' : ''}><span class="pick__inner">${avatar(g, 28)}${esc(g.name)}</span></label>`).join('')}</div>
      </fieldset>
      <fieldset class="field"><legend class="field__label">Proches partagés</legend>${recipientPicker(s.personIds, 'personIds')}</fieldset>
      <fieldset class="card col">
        <legend class="sr-only">Ce qui est visible</legend>
        ${toggle('inc_ideas', s.include.ideas, 'Idées de cadeaux', 'Pour éviter d’offrir la même chose')}
        ${toggle('inc_gifts', s.include.gifts, 'Cadeaux déjà offerts', 'Historique avec les dates')}
        ${toggle('inc_dates', s.include.dates, 'Dates & rappels', 'Anniversaires, fêtes, dates perso')}
      </fieldset>
      ${actions(id ? delBtn('shares', id, s.name, '#/partage') : '')}
    </form>`
  };
}

// ---------- Avertissement « déjà offert » ----------

export function warnings(title, recipientIds, ignoreGiftId = null) {
  const hits = S.alreadyGiven(title, recipientIds, ignoreGiftId);
  if (!hits.length) return '';
  const byPerson = {};
  hits.forEach((h) => (byPerson[h.person.name] = byPerson[h.person.name] || []).push(h.gift));
  const lines = Object.entries(byPerson)
    .map(([name, gifts]) => `<strong>${esc(name)}</strong> : « ${esc(gifts[0].title)} » ${gifts.length > 1 ? `déjà ${gifts.length} fois (${gifts.map((g) => g.date.slice(0, 4)).join(', ')})` : `le ${formatDate(gifts[0].date)}`}`)
    .join('<br>');
  return `<div class="alert alert--yellow" role="alert">${icons.alert}<span>Attention, déjà offert !<br>${lines}</span></div>`;
}

export function refreshWarnings(form) {
  const zone = form.querySelector('#warn-zone');
  if (!zone) return;
  const fd = new FormData(form);
  zone.innerHTML = warnings(fd.get('title'), fd.getAll('recipients'), form.dataset.id || null);
}

// ---------- Enregistrement ----------

const num = (v) => (v === '' || v === null ? '' : Number(v));

export const submit = {
  person(fd, form) {
    const id = form.dataset.id || uid('p');
    const prev = S.person(id) || {};
    S.upsert('people', { ...prev, id, name: fd.get('name').trim(), relation: fd.get('relation').trim(), category: fd.get('category'), color: fd.get('color') || prev.color || FISH_COLORS[0], notes: fd.get('notes').trim() });
    if (!form.dataset.id && fd.get('day')) {
      S.upsert('dates', { id: uid('d'), ownerId: id, label: 'Anniversaire', kind: 'anniversaire', day: Number(fd.get('day')), month: Number(fd.get('month')), year: fd.get('year') ? Number(fd.get('year')) : null, recurring: true, remindDays: 14 });
    }
    return { to: `#/personne/${id}`, msg: 'Fiche enregistrée' };
  },
  group(fd, form) {
    const members = fd.getAll('members');
    if (members.length < 2) return { error: 'Choisissez au moins deux membres.' };
    const id = form.dataset.id || uid('g');
    S.upsert('groups', { id, name: fd.get('name').trim(), kind: fd.get('kind'), memberIds: members });
    return { to: `#/groupe/${id}`, msg: 'Groupe enregistré' };
  },
  idea(fd, form) {
    const recipients = fd.getAll('recipients');
    if (!recipients.length) return { error: 'Pour qui est cette idée ? Choisissez au moins une personne.' };
    const id = form.dataset.id || uid('i');
    const prev = S.find('ideas', id) || { createdAt: toISO(today()) };
    S.upsert('ideas', { ...prev, id, title: fd.get('title').trim(), price: num(fd.get('price')), url: fd.get('url').trim(), note: fd.get('note').trim(), recipientIds: recipients });
    return { to: recipients.length === 1 ? `#/personne/${recipients[0]}?tab=idees` : '#/idees', msg: 'Idée enregistrée' };
  },
  gift(fd, form) {
    const recipients = fd.getAll('recipients');
    if (!recipients.length) return { error: 'À qui a-t-il été offert ? Choisissez au moins une personne.' };
    const id = form.dataset.id || uid('c');
    S.upsert('gifts', { id, title: fd.get('title').trim(), date: fd.get('date'), occasion: fd.get('occasion'), price: num(fd.get('price')), with: fd.get('with').trim(), recipientIds: recipients });
    if (fd.get('fromIdea') && fd.get('removeIdea')) S.remove('ideas', fd.get('fromIdea'));
    return { to: recipients.length === 1 ? `#/personne/${recipients[0]}?tab=offerts` : '#/proches', msg: 'Cadeau noté' };
  },
  date(fd, form) {
    const id = form.dataset.id || uid('d');
    const recurring = !!fd.get('recurring');
    const year = fd.get('year') ? Number(fd.get('year')) : null;
    if (!recurring && !year) return { error: 'Pour une date unique, indiquez l’année.' };
    S.upsert('dates', { id, ownerId: fd.get('ownerId'), label: fd.get('label').trim(), kind: fd.get('kind'), day: Number(fd.get('day')), month: Number(fd.get('month')), year, recurring, remindDays: Number(fd.get('remindDays')) });
    return { to: `${ownerHref(fd.get('ownerId'))}?tab=dates`, msg: 'Date enregistrée' };
  },
  share(fd, form) {
    const id = form.dataset.id || uid('s');
    S.upsert('shares', {
      id, name: fd.get('name').trim(), email: fd.get('email').trim(), role: fd.get('role'),
      groupIds: fd.getAll('groupIds'), personIds: fd.getAll('personIds'),
      include: { ideas: !!fd.get('inc_ideas'), gifts: !!fd.get('inc_gifts'), dates: !!fd.get('inc_dates') }
    });
    return { to: '#/partage', msg: form.dataset.id ? 'Partage mis à jour' : 'Invitation prête (simulée)' };
  }
};
