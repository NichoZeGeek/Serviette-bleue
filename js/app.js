// Point d'entrée : routage par ancre (#/…), rendu et gestion des événements.

import * as S from './store.js';
import * as V from './views.js';
import * as F from './forms.js';
import { esc } from './utils.js';
import { icons } from './components.js';

const ui = { filter: 'tous', q: '', ideasQ: '' };
const $ = (sel) => document.querySelector(sel);

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/proches';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}

function resolve() {
  const { parts, q } = parseRoute();
  const [a, b, c] = parts;
  const tab = q.get('tab');
  switch (a) {
    case 'proches': return V.home(ui);
    case 'idees': return V.ideasView(ui);
    case 'agenda': return V.agendaView();
    case 'partage': return b ? F.shareForm(b === 'new' ? null : b) : V.shareView();
    case 'personne':
      if (b === 'new') return F.personForm(null);
      return c === 'modifier' ? F.personForm(b) : V.personView(b, tab);
    case 'groupe':
      if (b === 'new') return F.groupForm(null);
      return c === 'modifier' ? F.groupForm(b) : V.groupView(b, tab);
    case 'idee': return F.ideaForm(b === 'new' ? null : b, q);
    case 'cadeau': return F.giftForm(b === 'new' ? null : b, q);
    case 'date': return F.dateForm(b === 'new' ? null : b, q);
    default: return V.home(ui);
  }
}

let lastHash = null;

function render() {
  const v = resolve() || V.notFound();
  const left = v.back
    ? `<a class="icon-btn" href="${v.back}" aria-label="Retour">${icons.back}</a>`
    : `<a class="logo" href="#/proches" aria-label="Serviette bleue, accueil">${icons.logo}</a>`;
  const right = v.action
    ? `<a class="icon-btn" href="${v.action.href}" aria-label="${esc(v.action.label)}">${v.action.icon}</a>`
    : '';
  $('#topbar').innerHTML = `${left}<div class="topbar__titles"><span class="kicker">${esc(v.kicker)}</span><h1 class="title">${esc(v.title)}</h1></div>${right}`;
  $('#view').innerHTML = v.body;
  $('#fab').innerHTML = v.fab ? `<a class="fab" href="${v.fab.href}" aria-label="${esc(v.fab.label)}">${icons.plus}</a>` : '';
  document.querySelectorAll('[data-nav]').forEach((n) => {
    const on = n.dataset.nav === v.nav;
    n.classList.toggle('is-active', on);
    if (on) n.setAttribute('aria-current', 'page');
    else n.removeAttribute('aria-current');
  });
  document.title = `${v.title} · Serviette bleue`;
  const pathOnly = location.hash.split('?')[0];
  if (pathOnly !== lastHash) {
    window.scrollTo(0, 0);
    $('#view').focus({ preventScroll: true });
  }
  lastHash = pathOnly;
}

let toastTimer;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast is-on ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = 'toast'), 2600);
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

// ---------- Actions ----------

const actions = {
  filter(el) {
    ui.filter = el.dataset.value;
    render();
  },
  delete(el) {
    if (!confirm(`Supprimer « ${el.dataset.label} » ? Cette action est définitive.`)) return;
    S.remove(el.dataset.coll, el.dataset.id);
    toast('Supprimé');
    go(el.dataset.next);
  },
  export() {
    const blob = new Blob([JSON.stringify(S.db(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `serviette-bleue-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Sauvegarde téléchargée');
  },
  async reset() {
    if (!confirm('Remplacer toutes vos données par les données d’exemple ?')) return;
    await S.reset();
    toast('Données d’exemple rechargées');
    go('#/proches');
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || !actions[el.dataset.action]) return;
  e.preventDefault();
  actions[el.dataset.action](el);
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const res = F.submit[form.dataset.form](new FormData(form), form);
  if (res.error) return toast(res.error, 'is-error');
  toast(res.msg);
  go(res.to);
});

document.addEventListener('input', (e) => {
  const live = e.target.dataset.live;
  if (live === 'home-search') {
    ui.q = e.target.value;
    $('#people-list').innerHTML = V.peopleList(ui);
  } else if (live === 'ideas-search') {
    ui.ideasQ = e.target.value;
    $('#ideas-list').innerHTML = V.ideasList(ui);
  }
  const form = e.target.closest('form[data-form="idea"], form[data-form="gift"]');
  if (form) F.refreshWarnings(form);
});

document.addEventListener('change', async (e) => {
  // Formulaire de date : l'intitulé suit le type tant qu'il n'a pas été personnalisé
  if (e.target.name === 'kind' && e.target.form?.dataset.form === 'date') {
    const label = e.target.form.elements.label;
    const auto = ['', 'Anniversaire', 'Fête'];
    if (auto.includes(label.value.trim())) label.value = { anniversaire: 'Anniversaire', fete: 'Fête', custom: '' }[e.target.value];
  }
  if (e.target.dataset.actionChange === 'import' && e.target.files[0]) {
    try {
      const json = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(json.people)) throw new Error('format');
      S.replaceAll(json);
      toast('Données importées');
      go('#/proches');
    } catch {
      toast('Ce fichier n’est pas une sauvegarde Serviette bleue', 'is-error');
    }
  }
});

window.addEventListener('hashchange', render);

// ---------- Démarrage ----------

(async function start() {
  try {
    await S.load();
    render();
  } catch (err) {
    console.error(err);
    $('#view').innerHTML = `<div class="alert alert--orange">${icons.alert}<span>Impossible de charger les données. Ouvrez l’application via un serveur web (voir README), pas en double-cliquant sur index.html.</span></div>`;
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker non enregistré', e));
  }
})();
