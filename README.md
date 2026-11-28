# Serviette bleue

> N'offrez plus jamais deux fois le même cadeau.
> (Le nom vient d'un vrai souvenir : la même serviette de plage bleue, offerte deux années de suite au même copain.)

Application web installable sur téléphone (PWA) pour gérer les cadeaux faits à ses proches :

- **Proches** avec anniversaires, fêtes et dates personnalisées (récurrentes ou uniques), et le compte à rebours.
- **Idées de cadeaux** liées à une ou plusieurs personnes (une idée peut servir à plusieurs proches).
- **Cadeaux offerts** avec la date, l'occasion, le prix et les co-offrants. Une idée devient un cadeau en un geste (« C'est offert »).
- **Alerte anti-doublon** : la fiche signale un cadeau déjà offert deux fois, et la saisie d'une idée prévient si elle a déjà été offerte à l'un des destinataires.
- **Couples et groupes** : cadeaux communs, dates communes (mariage, crémaillère…).
- **Partage** avec d'autres abonnés, en tout ou en partie : choix des proches et groupes, droits (lecture ou édition), et ce qui est visible (idées, cadeaux, dates). *Phase 1 : simulé sur l'appareil.*
- **Agenda** des 12 prochains mois, export et import JSON des données.

## Phase actuelle : prototype local

- Pas de compilation : du HTML, du CSS et du JavaScript moderne (modules ES), à déposer tels quels sur n'importe quel hébergement.
- Données d'exemple dans [`data/seed.json`](data/seed.json), chargées au premier lancement puis conservées **dans le navigateur** (`localStorage`). Le bouton « Revenir aux données d'exemple » (onglet Partage) remet tout à zéro.
- Fonctionne hors connexion grâce au service worker (`sw.js`), et s'installe sur l'écran d'accueil du téléphone.

### Lancer en local

Les modules JavaScript ne marchent pas en ouvrant `index.html` par double-clic. Il faut un petit serveur :

```bash
# avec PHP (déjà présent si vous développez pour IONOS)
php -S localhost:8000
# ou avec Python
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Pour tester sur le téléphone, utiliser l'adresse IP de l'ordinateur sur le même Wi-Fi.

### Déployer sur IONOS (hébergement mutualisé)

1. Copier tout le contenu du dépôt par FTP/SFTP (ou via le gestionnaire de fichiers IONOS) dans un dossier, par exemple `/serviette-bleue/`.
2. Faire pointer un (sous-)domaine sur ce dossier et activer le certificat SSL : la PWA et le service worker exigent **HTTPS**.
3. Le fichier `.htaccess` fourni force HTTPS, règle les types MIME et le cache, et bloque l'accès aux fichiers `.md` et `.sql`.

Après une mise à jour, l'app se recharge d'elle-même (stratégie « réseau d'abord »). Pour forcer le vidage du cache, incrémentez `CACHE` dans `sw.js`.

## Organisation du code

```
index.html              coquille de l'app (en-tête vague, navigation)
css/app.css             thème fonds marins, responsive (barre en bas sur mobile, rail à gauche dès 900 px)
js/app.js               routage (#/proches, #/personne/:id…), rendu, événements
js/store.js             données : lecture/écriture, requêtes, détection des doublons
js/views.js             écrans : proches, fiche, groupe, idées, agenda, partage
js/forms.js             formulaires et enregistrement
js/components.js        éléments réutilisables (cartes, avatars, icônes, alertes)
js/utils.js             dates, échappement HTML, comparaison de titres
data/seed.json          données d'exemple
docs/schema.sql         schéma MySQL de la phase 2
sw.js, manifest.webmanifest, icons/   PWA
```

## Feuille de route

1. **Phase 1, en cours :** finaliser l'ergonomie en local.
2. **Phase 2, serveur PHP + MySQL chez IONOS :**
   - importer `docs/schema.sql` via phpMyAdmin ;
   - écrire une API REST en PHP (`/api/…`, PDO + requêtes préparées) : comptes (`password_hash`), CRUD, invitations de partage ;
   - n'appliquer le contrôle d'accès **que dans l'API** : vérifier les droits de partage à chaque requête, et ne jamais renvoyer une idée à la personne à qui elle est destinée ;
   - remplacer le `localStorage` de `js/store.js` par des appels `fetch` (les écrans ne changent pas) ;
   - rappels par e-mail via une tâche cron, si votre offre IONOS en propose.
3. **Phase 3, application mobile :** emballer la même interface avec Capacitor (Android / iOS) et ajouter les notifications push.
