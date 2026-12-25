# Diagnostic radio et cartographie des cellules

## Objectif

La page **Réseau mobile & antennes** ajoute deux niveaux de diagnostic, sans émettre de signal et sans agir sur le réseau opérateur :

1. **Lecture locale Android** : interroger `TelephonyManager.getAllCellInfo()` pour relever les cellules que le modem expose (cellule enregistrée et cellules voisines), leur technologie, MCC/MNC, LAC/TAC, Cell ID, identifiant physique et puissance reçue.
2. **Cartographie OpenCelliD** : rechercher les positions estimées des cellules observées par leurs identifiants, ou interroger la base dans un rayon autour de la position GPS du téléphone.

## Ce que signifient les données

- `registered=true` désigne la cellule actuellement enregistrée par le modem pour la communication. Ce n'est pas une mesure de la distance à l'antenne.
- Les cellules non enregistrées retournées par Android sont des cellules détectées/exposées par le modem ; elles ne constituent pas une liste exhaustive des sites voisins.
- LTE utilise notamment ECI/Cell ID et TAC ; NR utilise NCI et TAC ; GSM/UMTS ont leurs propres identifiants. Un PCI/PSC n'est pas un identifiant mondial unique.
- Une cellule logique ou un secteur n'est pas nécessairement un pylône physique distinct. Plusieurs secteurs peuvent partager le même site.
- OpenCelliD est une base communautaire. Une coordonnée est une estimation issue de mesures ; l'absence de résultat ne prouve pas l'absence de couverture. Les coordonnées sont arrondies et les résultats de secteur sont limités à 50 en une requête.

## Autorisations et conditions Android

L'APK demande à l'utilisateur :
- `ACCESS_FINE_LOCATION` (localisation précise) ;
- `READ_PHONE_STATE` (état téléphonique).

Les services de localisation du téléphone doivent être activés pour la géolocalisation de la zone. Android, le fabricant, le modem, la version du système et l'opérateur peuvent limiter les informations disponibles. Android 10 et versions ultérieures peuvent retourner des informations de cellules mises en cache plutôt que forcer une nouvelle mesure à chaque appel.

La version Web/PWA ne peut pas lire le modem. La lecture radio nécessite l'APK Android et les autorisations explicites.

## OpenCelliD

Créer une clé personnelle depuis le compte OpenCelliD, puis la saisir dans la page. La clé est stockée localement dans le stockage du navigateur de l'application ; elle n'est pas intégrée au code source. Elle est envoyée directement à `https://opencellid.org` pour les recherches.

- Recherche par identifiants : `/cell/get`.
- Recherche dans une zone : `/cell/getInArea`, avec une boîte géographique calculée autour du GPS, le MCC observé (ou 613 pour le Burkina Faso si aucun MCC actif n'est disponible), et une limite de 50 résultats.
- Les crédits et limites de l'API sont ceux du compte OpenCelliD (la documentation annonce 1 000 crédits par jour pour un compte standard ; vérifier les conditions du compte).
- Les données affichées et redistribuées doivent porter l'attribution OpenCelliD et respecter la licence CC BY-SA 4.0.

## Vérification sur appareil

1. Installer l'APK signé 0.1.2.
2. Activer la SIM, le réseau mobile et les services de localisation.
3. Ouvrir **Réseau mobile & antennes** et accorder les autorisations.
4. Lire les cellules et vérifier qu'une cellule est marquée « Connectée » si Android expose son état.
5. Comparer MCC/MNC, technologie, TAC/LAC, Cell ID et niveau dBm avec une seconde source de diagnostic.
6. Ajouter une clé OpenCelliD valide.
7. Cartographier les cellules observées, puis lancer la recherche de secteur GPS.
8. Vérifier que les marqueurs sont des cellules logiques estimées, et non des positions certifiées de pylônes.

## Limites et sécurité

- Aucun accès au plan de contrôle de l'opérateur, à son inventaire privé de sites ou à ses interfaces de gestion.
- Aucun balayage radio actif, aucune connexion à des antennes, aucune émission, aucun SMS, aucune diffusion Cell Broadcast.
- Aucune donnée radio n'est transmise à OpenCelliD automatiquement. Les recherches cartographiques sont déclenchées par l'utilisateur.
- La position GPS du téléphone n'est envoyée à OpenCelliD que lors de l'action explicite « Cartographier les antennes du secteur ».
- Les identifiants et mesures restent dans l'écran tant que l'utilisateur ne déclenche pas un export ou un partage.
- Les données OpenCelliD ne doivent pas être présentées comme une carte exhaustive ni comme la localisation certaine des pylônes.

## Références techniques

- Android `TelephonyManager.getAllCellInfo()` : https://developer.android.com/reference/android/telephony/TelephonyManager#getAllCellInfo()
- Android `CellInfo` : https://developer.android.com/reference/android/telephony/CellInfo
- OpenCelliD API : https://docs.opencellid.org/docs/api/overview
- OpenCelliD lookup : https://docs.opencellid.org/docs/api/cell-position
- OpenCelliD area query : https://docs.opencellid.org/docs/api/cells-in-area
- OpenCelliD licence et attribution : https://docs.opencellid.org/docs/getting-started/license-and-attribution
