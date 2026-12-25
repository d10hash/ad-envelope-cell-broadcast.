# Modèle mathématique

- Surface : S = πr², r en km, S en km².
- Population : P = D × S, D en habitants/km². Hypothèse simplificatrice de densité uniforme.
- Distance : formule de Haversine, rayon moyen terrestre R = 6 371 000 m.
- Partage volontaire : q = p × m × (1-d).
- Génération suivante : N(k+1) = min(K-A(k), floor(N(k)q)).
- Cumul : A(k+1) = A(k) + N(k+1).

Contraintes : p,d ∈ [0,1], m ≥ 0, K entier ≥ 0, nombre de générations entier ≥ 0. Le simulateur arrondit à l'entier inférieur les nouveaux participants estimés. Les valeurs ne constituent pas des mesures de réception.
