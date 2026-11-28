// Écrans de consultation.

import * as S from './store.js';
import { esc, MONTHS, MONTHS_LONG, CATEGORIES, daysLabel, plural, norm, euros } from './utils.js';
import { icons, avatar, empty, ideaCard, giftItem, dateItem, tabs, dupAlert, ownerHref } from './components.js';

// ---------- Proches ----------

const FILTERS = [['tous', 'Tous'], ['famille', 'Famille'], ['amis', 'Amis'], ['collegues', 'Collègues'], ['groupes', 'Couples & groupes']];

export function home(ui) {
  const next = S.upcoming(45).slice(0, 3);
  return {
    nav: 'proches',
    kicker: 'Serviette bleue',
    title: 'Mes proches',
    logo: true,
    fab: { href: ui.filter === 'groupes' ? '#/groupe/new' : '#/personne/new', label: ui.filter === 'groupes' ? 'Nouveau groupe' : 'Ajouter un proche' },
    body: `
      <section class="panel-dark" aria-labelledby="next-h">
        <div class="row-between">
          <h2 id="next-h" class="h2">Prochaines dates</h2>
          <a class="link-light" href="#/agenda">Tout l'agenda</a>
        </div>
        ${next.length
          ? `<div class="next-grid">${next
              .map(
                (u) => `<a class="next" href="${ownerHref(u.owner.id)}">
                  <span class="next__day" style="color:${esc(u.owner.color || S.person(u.owner.memberIds?.[0])?.color || '#3FC1C9')}">${String(u.date.day).padStart(2, '0')}</span>
                  <span class="next__month">${MONTHS[u.date.month - 1]} · ${daysLabel(u.days)}</span>
                  <span class="next__who">${esc(u.owner.name)}</span>
                  <span class="next__what">${esc(u.date.label)}</span>
                </a>`
              )
              .join('')}</div>`
          : '<p class="muted-light">Rien dans les 45 prochains jours. Profitez-en pour noter des idées !</p>'}
      </section>

      <label class="search">
        ${icons.search}
        <span class="sr-only">Rechercher un proche</span>
        <input type="search" data-live="home-search" value="${esc(ui.q)}" placeholder="Rechercher un proche, un groupe…" autocomplete="off">
      </label>

      <div class="chips" role="group" aria-label="Filtrer">
        ${FILTERS.map(([k, l]) => `<button class="chip ${ui.filter === k ? 'is-on' : ''}" aria-pressed="${ui.filter === k}" data-action="filter" data-value="${k}">${l}</button>`).join('')}
      </div>

      <div id="people-list">${peopleList(ui)}</div>`
  };
}

export function peopleList(ui) {
  const q = norm(ui.q);
  const match = (name) => !q || norm(name).includes(q);
  const d = S.db();

  const groupCards = d.groups
    .filter((g) => match(g.name) || g.memberIds.some((id) => match(S.person(id)?.name)))
    .map((g) => {
      const nx = S.nextFor(g.id);
      return `<li><a class="card person" href="#/groupe/${g.id}">
        ${avatar(g)}
        <span class="grow col">
          <span class="row gap-6"><strong class="card__title">${esc(g.name)}</strong><span class="badge">${g.kind === 'couple' ? 'Couple' : 'Groupe'}</span></span>
          <span class="muted small">${S.namesOf(g.memberIds).map(esc).join(', ')}</span>
          <span class="muted small">${plural(S.ideasForGroup(g).length, 'idée commune', 'idées communes')} · ${plural(S.giftsForGroup(g).length, 'cadeau commun', 'cadeaux communs')}</span>
        </span>
        ${nx ? `<span class="days ${nx.days <= 14 ? 'days--soon' : ''}">${daysLabel(nx.days)}</span>` : ''}
      </a></li>`;
    });

  if (ui.filter === 'groupes') {
    return groupCards.length ? `<ul class="list">${groupCards.join('')}</ul>` : empty('Aucun couple ni groupe pour l’instant.', '<a class="btn" href="#/groupe/new">Créer un groupe</a>');
  }

  const people = S.peopleSorted()
    .filter((p) => ui.filter === 'tous' || p.category === ui.filter)
    .filter((p) => match(p.name) || match(p.relation))
    .map((p) => ({ p, nx: S.nextFor(p.id) }))
    .sort((a, b) => (a.nx?.days ?? 9999) - (b.nx?.days ?? 9999));

  const items = people.map(({ p, nx }) => {
    const ideas = S.ideasFor(p.id).length;
    const gifts = S.giftsFor(p.id).length;
    const groups = S.groupsOf(p.id).filter((g) => g.kind === 'couple');
    return `<li><a class="card person" href="#/personne/${p.id}">
      ${avatar(p)}
      <span class="grow col">
        <span class="row gap-6"><strong class="card__title">${esc(p.name)}</strong>${groups.length ? `<span class="badge">Couple</span>` : ''}${S.duplicateGifts(p.id).length ? `<span class="badge badge--warn">Doublon</span>` : ''}</span>
        <span class="muted small">${nx ? `${esc(nx.date.label)} · ${nx.occ.getDate()} ${MONTHS[nx.occ.getMonth()]}` : esc(p.relation || CATEGORIES[p.category] || '')}</span>
        <span class="muted small">${plural(ideas, 'idée', 'idées')} · ${plural(gifts, 'cadeau offert', 'cadeaux offerts')}</span>
      </span>
      ${nx ? `<span class="days ${nx.days <= 14 ? 'days--soon' : ''}">${daysLabel(nx.days)}</span>` : ''}
    </a></li>`;
  });

  let html = items.length ? `<ul class="list">${items.join('')}</ul>` : empty(ui.q ? 'Personne ne correspond à cette recherche.' : 'Aucun proche ici pour l’instant.', '<a class="btn" href="#/personne/new">Ajouter un proche</a>');
  if (ui.filter === 'tous' && groupCards.length) {
    html += `<h2 class="h2 section-title">Couples & groupes</h2><ul class="list">${groupCards.join('')}</ul>`;
  }
  return html;
}

// ---------- Fiche personne ----------

export function personView(id, tab) {
  const p = S.person(id);
  if (!p) return notFound();
  const ideas = S.ideasFor(id);
  const gifts = S.giftsFor(id);
  const dates = S.datesFor(id);
  const nx = S.nextFor(id);
  const dups = S.duplicateGifts(id);
  tab = tab || (dups.length ? 'offerts' : 'idees');
  const groups = S.groupsOf(id);

  let content = '';
  if (tab === 'idees') {
    content = (ideas.length ? `<ul class="list">${ideas.map((i) => ideaCard(i, id)).join('')}</ul>` : empty(`Aucune idée pour ${esc(p.name)}. Notez-la dès qu’elle vous vient !`))
      + `<a class="btn-dashed" href="#/idee/new?for=${id}">+ Ajouter une idée</a>`;
  } else if (tab === 'offerts') {
    const total = gifts.reduce((s, g) => s + (Number(g.price) || 0), 0);
    content = dupAlert(id)
      + (gifts.length ? `<ol class="timeline">${gifts.map((g) => giftItem(g, id)).join('')}</ol>${total ? `<p class="muted small center">Total offert : ${euros(total)}</p>` : ''}` : empty('Aucun cadeau enregistré pour l’instant.'))
      + `<a class="btn-dashed" href="#/cadeau/new?for=${id}">+ Noter un cadeau offert</a>`;
  } else {
    const t = S.upcoming(400);
    content = (dates.length
      ? `<ul class="list">${dates
          .map((d) => {
            const u = t.find((x) => x.date.id === d.id);
            return dateItem(d, u?.occ, u ? u.days : null, d.ownerId !== id);
          })
          .join('')}</ul>`
      : empty('Aucune date enregistrée.'))
      + `<a class="btn-dashed" href="#/date/new?for=${id}">+ Ajouter une date</a>`;
  }

  return {
    nav: 'proches',
    kicker: p.relation || CATEGORIES[p.category] || 'Proche',
    title: p.name,
    back: '#/proches',
    action: { href: `#/personne/${id}/modifier`, label: 'Modifier la fiche', icon: icons.edit },
    body: `
      <section class="card profile">
        ${avatar(p, 64)}
        <div class="grow col">
          ${nx ? `<span class="strong">${esc(nx.date.label)} · ${nx.occ.getDate()} ${MONTHS[nx.occ.getMonth()]}</span><span class="days-text">${daysLabel(nx.days)}</span>` : '<span class="muted">Aucune date à venir</span>'}
          ${groups.length ? `<span class="row wrap gap-6">${groups.map((g) => `<a class="tag tag--sea" href="#/groupe/${g.id}">${esc(g.name)}</a>`).join('')}</span>` : ''}
        </div>
      </section>
      ${p.notes ? `<p class="note">${esc(p.notes)}</p>` : ''}
      ${tabs(`#/personne/${id}`, tab, [['idees', 'Idées', ideas.length], ['offerts', 'Offerts', gifts.length], ['dates', 'Dates', dates.length]])}
      ${content}`
  };
}

// ---------- Fiche groupe / couple ----------

export function groupView(id, tab) {
  const g = S.group(id);
  if (!g) return notFound();
  tab = tab || 'idees';
  const ideas = S.ideasForGroup(g);
  const gifts = S.giftsForGroup(g);
  const dates = S.db().dates.filter((d) => d.ownerId === id);
  const members = g.memberIds.map(S.person).filter(Boolean);
  const forAll = g.memberIds.join(',');

  let content = '';
  if (tab === 'idees') {
    content = (ideas.length ? `<ul class="list">${ideas.map((i) => ideaCard(i, undefined)).join('')}</ul>` : empty('Aucune idée commune pour l’instant.'))
      + `<a class="btn-dashed" href="#/idee/new?for=${forAll}">+ Idée de cadeau commun</a>`;
  } else if (tab === 'offerts') {
    content = (gifts.length ? `<ol class="timeline">${gifts.map((x) => giftItem(x)).join('')}</ol>` : empty('Aucun cadeau commun enregistré.'))
      + `<a class="btn-dashed" href="#/cadeau/new?for=${forAll}">+ Noter un cadeau commun</a>`;
  } else {
    const t = S.upcoming(400);
    content = (dates.length ? `<ul class="list">${dates.map((d) => { const u = t.find((x) => x.date.id === d.id); return dateItem(d, u?.occ, u ? u.days : null); }).join('')}</ul>` : empty('Aucune date commune (mariage, crémaillère…).'))
      + `<a class="btn-dashed" href="#/date/new?for=${id}">+ Ajouter une date commune</a>`;
  }

  return {
    nav: 'proches',
    kicker: g.kind === 'couple' ? 'Couple' : 'Groupe',
    title: g.name,
    back: '#/proches',
    action: { href: `#/groupe/${id}/modifier`, label: 'Modifier le groupe', icon: icons.edit },
    body: `
      <section class="card col gap-10">
        <span class="eyebrow">Membres</span>
        <div class="row wrap gap-10">${members.map((m) => `<a class="member" href="#/personne/${m.id}">${avatar(m, 36)}<span>${esc(m.name)}</span></a>`).join('')}</div>
      </section>
      ${tabs(`#/groupe/${id}`, tab, [['idees', 'Idées', ideas.length], ['offerts', 'Offerts', gifts.length], ['dates', 'Dates', dates.length]])}
      ${content}`
  };
}

// ---------- Toutes les idées ----------

export function ideasView(ui) {
  return {
    nav: 'idees',
    kicker: 'Boîte à idées',
    title: 'Toutes les idées',
    logo: true,
    fab: { href: '#/idee/new', label: 'Nouvelle idée' },
    body: `
      <label class="search">
        ${icons.search}
        <span class="sr-only">Rechercher une idée</span>
        <input type="search" data-live="ideas-search" value="${esc(ui.ideasQ)}" placeholder="Rechercher une idée, un proche…" autocomplete="off">
      </label>
      <div id="ideas-list">${ideasList(ui)}</div>`
  };
}

export function ideasList(ui) {
  const q = norm(ui.ideasQ);
  const soon = (i) => Math.min(...i.recipientIds.map((id) => S.nextFor(id)?.days ?? 9999));
  const list = S.db().ideas
    .filter((i) => !q || norm(i.title + ' ' + i.note + ' ' + S.namesOf(i.recipientIds).join(' ')).includes(q))
    .sort((a, b) => soon(a) - soon(b));
  if (!list.length) return empty(q ? 'Aucune idée ne correspond.' : 'La boîte à idées est vide.', '<a class="btn" href="#/idee/new">Noter une idée</a>');
  const total = list.reduce((s, i) => s + (Number(i.price) || 0), 0);
  return `<p class="muted small">${plural(list.length, 'idée', 'idées')} · budget total estimé ${euros(total)} · triées par date la plus proche</p>
    <ul class="list">${list.map((i) => ideaCard(i, undefined)).join('')}</ul>`;
}

// ---------- Agenda ----------

export function agendaView() {
  const list = S.upcoming(366);
  let html = '';
  let month = -1;
  for (const u of list) {
    const m = u.occ.getMonth();
    if (m !== month) {
      if (month !== -1) html += '</ul>';
      html += `<h2 class="h2 section-title">${MONTHS_LONG[m]} ${u.occ.getFullYear()}</h2><ul class="list">`;
      month = m;
    }
    html += dateItem(u.date, u.occ, u.days, true);
  }
  if (html) html += '</ul>';
  return {
    nav: 'agenda',
    kicker: '12 prochains mois',
    title: 'Agenda',
    logo: true,
    body: html || empty('Aucune date. Ajoutez des anniversaires depuis la fiche de vos proches.')
  };
}

// ---------- Partage ----------

export function shareView() {
  const d = S.db();
  const scope = (s) => {
    const parts = [...s.groupIds.map((id) => S.group(id)?.name), ...s.personIds.map((id) => S.person(id)?.name)].filter(Boolean);
    return parts.length ? parts.map(esc).join(', ') : 'Rien pour l’instant';
  };
  const what = (s) => [s.include.ideas && 'idées', s.include.gifts && 'cadeaux offerts', s.include.dates && 'dates'].filter(Boolean).join(', ') || 'rien';
  return {
    nav: 'partage',
    kicker: 'Partage',
    title: 'Listes partagées',
    logo: true,
    body: `
      <div class="alert alert--sea">${icons.info}<span>Pour l’instant le partage est simulé sur cet appareil. Il deviendra réel avec le serveur PHP/MySQL (phase 2).</span></div>
      <h2 class="h2">Partagé avec</h2>
      ${d.shares.length
        ? `<ul class="list">${d.shares
            .map(
              (s) => `<li><a class="card person" href="#/partage/${s.id}">
                <span class="avatar avatar--navy" style="width:44px;height:44px;font-size:14px">${esc(s.name.slice(0, 2).toUpperCase())}</span>
                <span class="grow col">
                  <strong>${esc(s.name)}</strong>
                  <span class="muted small">${scope(s)}</span>
                  <span class="muted small">Voit : ${what(s)}</span>
                </span>
                <span class="badge">${s.role === 'edition' ? 'Édition' : 'Lecture'}</span>
              </a></li>`
            )
            .join('')}</ul>`
        : empty('Vous ne partagez encore rien.')}
      <a class="btn btn--orange" href="#/partage/new">Inviter un abonné</a>
      <p class="muted small">Règle d’or : une idée n’est jamais montrée à la personne à qui elle est destinée, même si elle utilise l’app.</p>

      <h2 class="h2 section-title">Mes données</h2>
      <section class="card col gap-10">
        <p class="muted small">Tout est enregistré dans ce navigateur. Exportez régulièrement pour garder une sauvegarde.</p>
        <div class="row wrap gap-10">
          <button class="btn-ghost btn-ghost--strong" data-action="export">Exporter (JSON)</button>
          <label class="btn-ghost btn-ghost--strong file-btn">Importer<input type="file" accept="application/json,.json" data-action-change="import" class="sr-only"></label>
          <button class="btn-ghost danger" data-action="reset">Revenir aux données d’exemple</button>
        </div>
      </section>`
  };
}

export function notFound() {
  return { nav: 'proches', kicker: 'Oups', title: 'Introuvable', back: '#/proches', body: empty('Cette fiche n’existe plus (ou pas encore).', '<a class="btn" href="#/proches">Retour aux proches</a>') };
}
