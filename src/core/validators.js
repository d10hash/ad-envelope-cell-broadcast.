export function validateCampaign(input) {
  const errors = {};
  const title = String(input.title ?? "").trim();
  if (title.length < 3 || title.length > 90) errors.title = "Le titre doit contenir entre 3 et 90 caractères.";
  const message = String(input.message ?? "").trim();
  if (message.length < 1 || message.length > 500) errors.message = "Le message doit contenir entre 1 et 500 caractères.";
  const hasLatitude = input.latitude !== "" && input.latitude != null;
  const hasLongitude = input.longitude !== "" && input.longitude != null;
  if (hasLatitude !== hasLongitude) errors.coordinates = "La latitude et la longitude doivent être renseignées ensemble.";
  if (hasLatitude) {
    const n = Number(input.latitude);
    if (!Number.isFinite(n) || n < -90 || n > 90) errors.latitude = "Latitude invalide.";
  }
  if (hasLongitude) {
    const n = Number(input.longitude);
    if (!Number.isFinite(n) || n < -180 || n > 180) errors.longitude = "Longitude invalide.";
  }
  if (input.radiusKm !== "" && input.radiusKm != null) {
    const n = Number(input.radiusKm);
    if (!Number.isFinite(n) || n < 0 || n > 500) errors.radiusKm = "Rayon attendu entre 0 et 500 km.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function safeNumber(value, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  if (value == null || (typeof value === "string" && value.trim() === "")) throw new RangeError("Valeur numérique invalide.");
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) throw new RangeError("Valeur numérique invalide.");
  return n;
}
