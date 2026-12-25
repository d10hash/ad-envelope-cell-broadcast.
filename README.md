# AD ENVELOPE CELL BROADCAST

Application web progressive (PWA) de gestion de campagnes, de ciblage géographique et de simulation de diffusion volontaire.

> **Limite fondamentale :** cette application ne transmet pas de Cell Broadcast, ne commande aucune antenne et ne se connecte pas au cœur de réseau d'un opérateur. Le module CBC est une interface d'intégration inactive. Une intégration réelle exige un accord opérateur, des interfaces documentées et les autorisations réglementaires applicables.

## Démarrage

### Application Android Debug

Le projet Android natif est dans `android/`. La compilation est automatisée par GitHub Actions dans `.github/workflows/android-debug.yml`. À chaque push sur `main` (et sur lancement manuel), le workflow construit `app-debug.apk` et le publie comme artefact téléchargeable GitHub Actions pendant 30 jours. Cet APK est une version de test non signée pour distribution publique. Il embarque les ressources web localement via Android WebView Asset Loader et utilise la feuille de partage Android pour les campagnes et les exports. Aucune permission réseau ni fonction radio Cell Broadcast n'est ajoutée.

Pour le récupérer : ouvrir l'onglet **Actions**, choisir **Build Android Debug APK**, ouvrir la dernière exécution réussie et télécharger l'artefact **ad-envelope-android-debug**.

- Ouvrir `index.html` pour une consultation simple.
- Pour tester les fonctions PWA (installation, service worker), servir le dossier en HTTPS ou sur localhost. Le projet reste en développement : aucun déploiement ni publication de l'application n'est effectué dans cette phase.
- Aucun paquet npm n'est requis pour l'application.
- Pour les tests : Node.js 20 ou plus récent, puis `npm test`.

## Fonctions

- Tableau de bord et navigation mobile.
- Création, modification, suppression et archivage de campagnes.
- Ciblage par coordonnées et rayon (formule de Haversine).
- Estimation de surface et de population avec hypothèse de densité uniforme.
- Simulateur de relais volontaire, avec plafond d'audience.
- Partage explicite via la feuille de partage native ou presse-papiers.
- Export JSON et CSV.
- Stockage local IndexedDB, sans compte ni serveur.
- Journal d'activité local.
- PWA installable et cache hors ligne après première visite HTTPS.

## Standards et formats

HTML Living Standard, CSS, JavaScript ES Modules, IndexedDB, Service Worker, Web App Manifest, JSON, CSV, GeoJSON et Git.

## Modèle mathématique

Surface du cercle : `S = π × r²`, avec r en kilomètres.

Population estimée : `P = D × S`, où D est la densité en habitants/km².

Distance Haversine : distance orthodromique entre deux coordonnées GPS, avec rayon terrestre moyen de 6 371 000 mètres.

Simulation volontaire :
- `q = p × m × (1 - d)`
- `nouveaux(k+1) = min(K - cumul(k), nouveaux(k) × q)`
- `cumul(k+1) = cumul(k) + nouveaux(k+1)`

p et d sont des proportions dans [0,1], m est le nombre moyen de nouveaux contacts par partage, K est le plafond d'audience. Les résultats sont des projections, jamais une mesure de réception radio.

## Confidentialité et sécurité

Les données restent dans le navigateur de l'appareil. Il n'y a ni collecte de numéros, ni génération de numéros, ni envoi automatique à des tiers. L'utilisateur déclenche lui-même chaque partage. Ne stockez pas de données personnelles sensibles dans une campagne.

## Structure

- `src/core/math.js` : calculs géographiques et simulateur.
- `src/core/validators.js` : validation des entrées.
- `src/services/database.js` : persistance IndexedDB.
- `src/services/export.js` : exports JSON/CSV.
- `src/app.js` : navigation et écrans.
- `tests/` : tests des formules et validations.

## État de publication

L'application n'est pas publiée et aucun déploiement n'est configuré dans cette phase. Les tests locaux peuvent être réalisés sur localhost ou sur un serveur HTTPS privé. La présence du dépôt GitHub ne signifie pas que l'application est déployée.

## Licence

MIT. Voir `LICENSE`.
