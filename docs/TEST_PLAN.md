# Plan de tests

## Tests automatisés

Exécuter `npm test` avec Node.js 20+. Les tests couvrent les formules de surface, population, Haversine, simulateur, validation des campagnes et neutralisation des formules CSV.

## Vérifications manuelles navigateur

1. Ouvrir l'application sur HTTPS.
2. Vérifier chaque route et la navigation mobile.
3. Créer une campagne, la modifier, l'archiver, la réactiver et la supprimer.
4. Vérifier les valeurs géographiques avec un rayon nul, un rayon positif et des coordonnées limites.
5. Simuler avec un plafond nul et avec un facteur de croissance supérieur à 1 ; le cumul ne doit jamais dépasser le plafond.
6. Exporter JSON et CSV et vérifier l'encodage des accents et des virgules.
7. Recharger la page et vérifier la persistance IndexedDB.
8. Passer hors ligne après la première visite et vérifier le shell mis en cache.
9. Vérifier que l'adaptateur CBC reste désactivé et qu'aucune requête radio ou opérateur n'est effectuée.

Les vérifications manuelles ne sont pas réputées réussies tant qu'elles n'ont pas été exécutées sur un appareil réel.
