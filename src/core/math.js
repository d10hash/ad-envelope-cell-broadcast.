export const EARTH_RADIUS_M = 6371000;
const toRad = degrees => degrees * Math.PI / 180;

export function circleAreaKm2(radiusKm) {
  if (!Number.isFinite(radiusKm) || radiusKm < 0) throw new RangeError("Le rayon doit être positif ou nul.");
  return Math.PI * radiusKm ** 2;
}

export function estimatePopulation(radiusKm, densityPerKm2) {
  if (!Number.isFinite(densityPerKm2) || densityPerKm2 < 0) throw new RangeError("La densité doit être positive ou nulle.");
  return circleAreaKm2(radiusKm) * densityPerKm2;
}

export function haversineDistanceMeters(a, b) {
  for (const point of [a, b]) {
    if (!point || !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) throw new TypeError("Coordonnées invalides.");
    if (Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) throw new RangeError("Coordonnées hors limites.");
  }
  const lat1 = toRad(a.latitude), lat2 = toRad(b.latitude);
  const dLat = toRad(b.latitude - a.latitude), dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const bounded = Math.min(1, Math.max(0, h));
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(bounded), Math.sqrt(1 - bounded));
}

export function simulateVoluntarySpread({ initial = 1, probability = 0.2, contacts = 3, duplicateRate = 0.25, audienceCap = 1000, generations = 5 }) {
  const finite = [initial, probability, contacts, duplicateRate, audienceCap, generations].every(Number.isFinite);
  if (!finite) throw new TypeError("Tous les paramètres doivent être numériques.");
  if (initial < 0 || probability < 0 || probability > 1 || contacts < 0 || duplicateRate < 0 || duplicateRate > 1 || audienceCap < 0 || generations < 0) throw new RangeError("Paramètres hors limites.");
  if (!Number.isInteger(initial) || !Number.isInteger(generations) || !Number.isInteger(audienceCap)) throw new RangeError("Population initiale, générations et plafond doivent être des entiers.");
  const cap = Math.floor(audienceCap);
  let current = Math.min(initial, cap);
  let reached = current;
  const rows = [{ generation: 0, newPeople: current, cumulative: reached }];
  const factor = probability * contacts * (1 - duplicateRate);
  for (let generation = 1; generation <= generations && reached < cap && current > 0; generation++) {
    const next = Math.min(cap - reached, Math.floor(current * factor));
    current = next;
    reached += next;
    rows.push({ generation, newPeople: next, cumulative: reached });
    if (next === 0) break;
  }
  return { factor, reached, audienceCap: cap, rows, percentage: cap === 0 ? 0 : (reached / cap) * 100 };
}
