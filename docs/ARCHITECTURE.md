# Architecture

Application statique sans serveur. Le navigateur est l'environnement d'exécution. Les écrans sont rendus dans `src/app.js`; les règles métier sont isolées dans `src/core`; l'accès aux données est dans `src/services`.

## Flux
Utilisateur → interface → validation → calcul métier → IndexedDB → rapport/export.

Le module `src/adapters/cbc-adapter.interface.js` est un contrat désactivé. Il ne contient aucun code réseau ou radio.

## Limites
Le stockage est propre à un navigateur et à un appareil. Effacer les données du navigateur peut effacer les campagnes. Un export régulier est recommandé.
