/**
 * Contrat logiciel uniquement. Aucun transport radio ou accès CBC n'est implémenté.
 * Un adaptateur réel devra être fourni par un opérateur et activé après autorisations.
 */
export class CbcAdapter {
  get status() { return "DISABLED"; }
  async validateMessage(_message) {
    throw new Error("Aucun adaptateur CBC opérateur n'est configuré.");
  }
  async submit(_message) {
    throw new Error("Transmission CBC indisponible : intégration opérateur absente.");
  }
}
