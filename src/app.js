import { circleAreaKm2, estimatePopulation, haversineDistanceMeters, simulateVoluntarySpread } from "./core/math.js";
import { validateCampaign, safeNumber } from "./core/validators.js";
import { getCampaigns, saveCampaign, deleteCampaign, addActivity, getActivity, clearAllData, getStorageMode } from "./services/database.js";
import { exportJSON, exportCSV } from "./services/export.js";

const root = document.querySelector("#app");
const titleNode = document.querySelector("#page-title");
const sidebar = document.querySelector("#sidebar");
const routeNames = { dashboard:"Vue générale", campaigns:"Campagnes", geography:"Ciblage géographique", simulator:"Simulateur", relay:"Partage volontaire", reports:"Rapports & exports", settings:"Paramètres", cellular:"Réseau mobile & antennes" };
let campaigns = [];
let toastTimer;

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
const fmt = value => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value);
const dateFmt = value => value ? new Date(value).toLocaleString("fr-FR", { dateStyle:"medium", timeStyle:"short" }) : "—";
const statusLabel = status => ({ draft:"Brouillon", active:"Active", archived:"Archivée" })[status] || "Brouillon";
const badge = status => `<span class="badge ${escapeHTML(status)}">${statusLabel(status)}</span>`;
const button = (label, action, cls="btn light", extra="") => `<button class="${cls}" type="button" data-action="${action}" ${extra}>${label}</button>`;
const heading = (eyebrow, title, desc, actions="") => `<div class="page-heading"><div><div class="eyebrow-label">${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`;
const panel = (content, cls="") => `<section class="panel ${cls}">${content}</section>`;
const stat = (label, value, hint) => `<article class="stat-card"><small>${label}</small><strong>${value}</strong><span>${hint}</span></article>`;
function notify(message) {
  const node = document.querySelector("#toast");
  node.textContent = message; node.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove("show"), 2600);
}
async function refresh() { campaigns = await getCampaigns(); }
async function log(action, detail) { await addActivity({ action, detail }); }
function currentRoute() { const route = location.hash.slice(1); return routeNames[route] ? route : "dashboard"; }
function setRoute(route) { location.hash = route; closeSidebar(); }

const menuToggle = document.querySelector("#menu-toggle");
const menuBackdrop = document.querySelector("#sidebar-backdrop");
const mobileNavigation = () => window.matchMedia("(max-width: 900px)").matches;
function closeSidebar() {
  sidebar.classList.remove("open");
  menuBackdrop?.classList.remove("visible");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Ouvrir le menu");
  document.body.classList.remove("menu-open");
  if (mobileNavigation()) sidebar.inert = true;
}
function openSidebar() {
  if (!mobileNavigation()) return;
  sidebar.inert = false;
  sidebar.classList.add("open");
  menuBackdrop?.classList.add("visible");
  menuToggle?.setAttribute("aria-expanded", "true");
  menuToggle?.setAttribute("aria-label", "Fermer le menu");
  document.body.classList.add("menu-open");
}
function toggleSidebar() {
  if (sidebar.classList.contains("open")) closeSidebar();
  else openSidebar();
}
window.__aeCloseSidebar = () => {
  const wasOpen = sidebar.classList.contains("open");
  if (wasOpen) closeSidebar();
  return wasOpen;
};
if (mobileNavigation()) sidebar.inert = true;
window.addEventListener("resize", () => {
  if (!mobileNavigation()) {
    sidebar.inert = false;
    closeSidebar();
  } else if (!sidebar.classList.contains("open")) {
    sidebar.inert = true;
  }
});
menuToggle?.addEventListener("click", toggleSidebar);
menuBackdrop?.addEventListener("click", closeSidebar);
sidebar.querySelectorAll("a").forEach(link => link.addEventListener("click", closeSidebar));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    closeSidebar();
    menuToggle?.focus();
  }
});
let touchStartX = null;
sidebar.addEventListener("touchstart", event => {
  touchStartX = event.changedTouches[0]?.clientX ?? null;
}, { passive:true });
sidebar.addEventListener("touchend", event => {
  const endX = event.changedTouches[0]?.clientX;
  if (touchStartX !== null && Number.isFinite(endX) && touchStartX - endX > 60) closeSidebar();
  touchStartX = null;
}, { passive:true });

function cellular() {
  const native = !!window.AndroidBridge?.getCellSnapshot;
  const key = localStorage.getItem("ae.opencellid.key") || "";
  return heading("DIAGNOSTIC RADIO","Réseau mobile & antennes","Lecture des cellules exposées par le modem Android et cartographie des positions connues.",button("Lire les cellules du téléphone","scan-cells","btn primary")) +
    `<div class="grid two-col">
      ${panel('<h2>Accès au modem</h2><div class="notice info">Le téléphone lit les informations radio que son modem et Android autorisent à exposer. Android peut ne fournir que la cellule enregistrée ou une liste partielle de voisines.</div><div class="metric-row"><span>Source</span><strong>${native ? "Android TelephonyManager" : "Non disponible en mode Web"}</strong></div><div class="metric-row"><span>Technologies</span><strong>GSM · UMTS · LTE · NR</strong></div><div class="metric-row"><span>Cellule active</span><strong id="serving-cell-status">En attente de lecture</strong></div><p class="help">Autorisations : localisation précise et état du téléphone. Aucune émission ni modification du réseau.</p>') }
      ${panel('<h2>Base cartographique OpenCelliD</h2><p>Une clé API OpenCelliD est nécessaire pour rechercher les coordonnées estimées des cellules observées.</p><div class="field"><label for="opencellid-key">Clé API personnelle</label><input id="opencellid-key" type="password" autocomplete="off" value="${escapeHTML(key)}" placeholder="Votre clé OpenCelliD"></div><div class="actions" style="margin-top:10px">'+button("Enregistrer la clé","save-cell-key","btn light")+' '+button("Cartographier les cellules observées","map-cells","btn primary") + button("Cartographier les antennes du secteur","map-area-cells","btn light")+'</div><p class="help">La clé est conservée uniquement dans le stockage local de cette application et envoyée à OpenCelliD lors des recherches. Attribution : OpenCelliD, licence CC BY-SA 4.0.</p>') }
    </div>
    ${panel('<div class="row-head"><h2>Cellules détectées</h2><span class="muted" id="cell-count">Aucune lecture</span></div><div id="cell-results" class="empty">Appuyez sur « Lire les cellules du téléphone » pour commencer.</div>')}
    ${panel('<div class="row-head"><h2>Carte des cellules</h2><span class="muted" id="map-status">Coordonnées non chargées</span></div><div id="cell-map" class="cell-map"></div><p class="help">Les points sont des positions estimées de cellules logiques issues d’OpenCelliD, pas une preuve de l’emplacement exact d’un pylône. Plusieurs cellules peuvent partager un même site physique.</p>')}`;
}
async function scanCellRadio() {
  if (!window.AndroidBridge?.getCellSnapshot) { notify("La lecture du modem exige l’APK Android."); return; }
  if (!window.__aeCellSnapshot) {
    try { window.__aeCellSnapshot = JSON.parse(window.AndroidBridge.getCellSnapshot()); }
    catch (error) { notify("Réponse du modem illisible."); return; }
  }
  const data = window.__aeCellSnapshot;
  if (!data.ok && data.error === "PERMISSION_REQUIRED") {
    window.AndroidBridge.requestCellPermissions();
    document.querySelector("#serving-cell-status").textContent = "Autorisation demandée";
    return;
  }
  if (!data.ok) { notify(data.message || "Lecture radio impossible."); return; }
  const cells = data.cells || [];
  const serving = cells.find(cell => cell.registered);
  document.querySelector("#serving-cell-status").textContent = serving ? serving.radio + " · " + serving.cellId : "Non exposée par Android";
  document.querySelector("#cell-count").textContent = cells.length + " cellule(s) · " + dateFmt(data.capturedAt);
  const rows = cells.map((cell,index) => `<tr><td>${cell.registered ? '<span class="badge active">Connectée</span>' : '<span class="badge">Voisine</span>'}</td><td>${escapeHTML(cell.radio)}</td><td>${escapeHTML(cell.mcc)} / ${escapeHTML(cell.mnc)}</td><td>${escapeHTML(cell.area)}</td><td>${escapeHTML(cell.cellId)}</td><td>${escapeHTML(cell.physicalId)}</td><td>${escapeHTML(cell.dbm)} dBm</td></tr>`).join("");
  document.querySelector("#cell-results").innerHTML = cells.length ? '<div class="table-wrap"><table><thead><tr><th>Rôle</th><th>Radio</th><th>MCC/MNC</th><th>LAC/TAC</th><th>Cell ID</th><th>PCI/PSC</th><th>Signal</th></tr></thead><tbody>'+rows+'</tbody></table></div>' : '<div class="empty">Android n’a fourni aucune cellule. Vérifiez la SIM, le réseau mobile, la localisation et réessayez.</div>';
}
async function mapCellRadio() {
  const data = window.__aeCellSnapshot;
  const key = localStorage.getItem("ae.opencellid.key") || "";
  if (!data?.ok) { notify("Lisez d’abord les cellules du téléphone."); return; }
  if (!key) { notify("Ajoutez votre clé API OpenCelliD."); return; }
  const eligible = (data.cells || []).filter(c => c.mcc && c.mnc && Number(c.area) >= 0 && Number(c.cellId) >= 0 && c.radio !== "UNKNOWN");
  const status = document.querySelector("#map-status");
  status.textContent = "Recherche de " + eligible.length + " cellule(s)…";
  const found = [];
  for (const cell of eligible) {
    try {
      const raw = window.AndroidBridge.lookupCell(key, cell.radio, String(cell.mcc), String(cell.mnc), String(cell.area), String(cell.cellId));
      const result = JSON.parse(raw);
      if (result.ok && Number.isFinite(Number(result.lat)) && Number.isFinite(Number(result.lon))) found.push({ ...cell, lat:Number(result.lat), lon:Number(result.lon), range:Number(result.range || 0), samples:Number(result.samples || 0) });
    } catch (error) { /* Une cellule inconnue n’interrompt pas les autres recherches. */ }
  }
  if (!window.L) { status.textContent = "Bibliothèque cartographique indisponible"; notify("Connexion Internet requise pour afficher la carte."); return; }
  const mapNode = document.querySelector("#cell-map");
  if (window.__aeLeafletMap) { window.__aeLeafletMap.remove(); window.__aeLeafletMap = null; }
  const map = window.L.map(mapNode).setView([12.3714, -1.5197], 11);
  window.__aeLeafletMap = map;
  window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, attribution:"© OpenStreetMap" }).addTo(map);
  for (const cell of found) {
    const marker = window.L.marker([cell.lat,cell.lon]).addTo(map);
    marker.bindPopup("<strong>"+(cell.registered?"Cellule enregistrée":"Cellule voisine")+"</strong><br>"+escapeHTML(cell.radio)+" · CID "+escapeHTML(cell.cellId)+"<br>"+escapeHTML(cell.mcc)+"/"+escapeHTML(cell.mnc)+" · LAC/TAC "+escapeHTML(cell.area)+"<br>Signal observé : "+escapeHTML(cell.dbm)+" dBm<br>Précision/rayon déclaré : "+escapeHTML(cell.range)+" m");
  }
  if (found.length) {
    const bounds = window.L.latLngBounds(found.map(c => [c.lat,c.lon]));
    map.fitBounds(bounds.pad(0.2), { maxZoom:14 });
  }
  status.textContent = found.length + " position(s) trouvée(s) sur " + eligible.length + " cellule(s) recherchée(s).";
  if (!found.length) notify("Aucune position connue pour ces identifiants dans OpenCelliD.");
}
async function mapAreaCellRadio() {
  const key = localStorage.getItem("ae.opencellid.key") || "";
  if (window.AndroidBridge?.getCellSnapshot) {
    try { const snapshot = JSON.parse(window.AndroidBridge.getCellSnapshot()); if (snapshot.error === "PERMISSION_REQUIRED") { window.AndroidBridge.requestCellPermissions(); notify("Accordez les autorisations puis relancez la cartographie."); return; } if (snapshot.ok) window.__aeCellSnapshot = snapshot; }
    catch (error) { notify("Lecture des informations radio impossible."); return; }
  }
  if (!key) { notify("Ajoutez votre clé API OpenCelliD."); return; }
  if (!window.AndroidBridge?.lookupArea) { notify("La cartographie de secteur exige l’APK Android."); return; }
  const status = document.querySelector("#map-status");
  status.textContent = "Obtention de la position GPS…";
  if (!navigator.geolocation) { status.textContent = "GPS indisponible"; notify("La géolocalisation n’est pas disponible dans ce WebView."); return; }
  navigator.geolocation.getCurrentPosition(position => {
    try {
      const lat = position.coords.latitude, lon = position.coords.longitude;
      const serving = (window.__aeCellSnapshot?.cells || []).find(cell => cell.registered);
      const mcc = serving?.mcc || "613";
      const radius = 5;
      status.textContent = "Recherche OpenCelliD autour de votre position…";
      const raw = window.AndroidBridge.lookupArea(key, lat, lon, radius, mcc);
      const result = JSON.parse(raw);
      if (!result.ok) { status.textContent = "Recherche impossible"; notify(result.error || "Erreur OpenCelliD."); return; }
      const cells = result.cells || [];
      if (!window.L) { status.textContent = "Bibliothèque cartographique indisponible"; return; }
      const mapNode = document.querySelector("#cell-map");
      if (window.__aeLeafletMap) window.__aeLeafletMap.remove();
      const map = window.L.map(mapNode).setView([lat,lon], 13);
      window.__aeLeafletMap = map;
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, attribution:"© OpenStreetMap" }).addTo(map);
      window.L.circle([lat,lon], { radius:position.coords.accuracy || 30, color:"#315f9d", fillOpacity:0.08 }).addTo(map).bindPopup("Position du téléphone (précision GPS déclarée : "+Math.round(position.coords.accuracy||0)+" m)");
      for (const cell of cells) {
        const marker = window.L.circleMarker([Number(cell.lat),Number(cell.lon)], { radius:7, color:"#168765", fillOpacity:0.75 }).addTo(map);
        marker.bindPopup("<strong>Cellule répertoriée</strong><br>"+escapeHTML(cell.radio||"Radio inconnue")+" · CID "+escapeHTML(cell.cellid)+"<br>MCC/MNC "+escapeHTML(cell.mcc)+"/"+escapeHTML(cell.mnc)+" · LAC/TAC "+escapeHTML(cell.lac)+"<br>Rayon estimé : "+escapeHTML(cell.range||"—")+" m · Observations : "+escapeHTML(cell.samples||"—"));
      }
      status.textContent = cells.length+" cellule(s) dans la base sur un rayon de "+radius+" km · limite API 50 résultats.";
      if (!cells.length) notify("Aucune cellule répertoriée dans cette zone. Cela ne prouve pas l’absence d’antennes.");
    } catch (error) { status.textContent = "Erreur de lecture"; notify("La réponse cartographique est invalide."); }
  }, error => {
    status.textContent = "Position GPS non obtenue";
    notify(error.code === 1 ? "Autorisez la localisation précise puis réessayez." : "Position GPS indisponible. Activez la localisation du téléphone.");
  }, { enableHighAccuracy:true, timeout:20000, maximumAge:60000 });
}

window.onCellPermissionsResult = granted => {
  window.__aeCellSnapshot = null;
  if (granted) { scanCellRadio(); } else notify("Autorisations refusées : lecture radio indisponible.");
};

function campaignRows(items) {
  if (!items.length) return '<div class="empty">Aucune campagne pour le moment. Créez votre première campagne.</div>';
  return `<div class="table-wrap"><table><thead><tr><th>Campagne</th><th>Statut</th><th>Dernière modification</th><th>Zone</th><th>Actions</th></tr></thead><tbody>${items.map(c => `<tr><td><strong>${escapeHTML(c.title)}</strong><br><span class="muted">${escapeHTML(c.message.slice(0,58))}${c.message.length>58?"…":""}</span></td><td>${badge(c.status)}</td><td>${dateFmt(c.updatedAt)}</td><td>${c.radiusKm != null && c.radiusKm !== "" ? fmt(c.radiusKm)+" km" : "Non définie"}</td><td><div class="actions">${button("Modifier","edit","btn small light",`data-id="${escapeHTML(c.id)}"`)}${button(c.status==="archived"?"Réactiver":"Archiver","archive","btn small light",`data-id="${escapeHTML(c.id)}"`)}${button("Supprimer","delete","btn small danger",`data-id="${escapeHTML(c.id)}"`)}</div></td></tr>`).join("")}</tbody></table></div>`;
}
function dashboard() {
  const active = campaigns.filter(c=>c.status==="active").length;
  const drafts = campaigns.filter(c=>c.status==="draft").length;
  const archived = campaigns.filter(c=>c.status==="archived").length;
  const recent = [...campaigns].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,5);
  return heading("ESPACE DE PILOTAGE","Vue générale","Suivez vos campagnes, vos zones de ciblage et vos simulations.",button("＋ Nouvelle campagne","new","btn primary"))+
    `<div class="grid stats-grid">${stat("Campagnes au total",campaigns.length,"Enregistrées sur cet appareil")}${stat("Actives",active,"Statut de gestion")}${stat("Brouillons",drafts,"À préparer")}${stat("Archivées",archived,"Historique conservé")}</div>`+
    `<div class="grid two-col">${panel("<h2>Campagnes récentes</h2>"+campaignRows(recent))}${panel('<h2>État du système</h2><div class="notice info">Mode local actif. Les données restent dans le navigateur de cet appareil.</div><div class="metric-row"><span>Stockage</span><strong>Local — voir Paramètres</strong></div><div class="metric-row"><span>Diffusion radio CBC</span><strong>Non connectée</strong></div><div class="metric-row"><span>Envoi automatique</span><strong>Désactivé</strong></div><div class="divider"></div><h3>Prochaine étape</h3><p>Créez une campagne, définissez sa zone puis lancez une simulation volontaire. Aucun signal radio ne sera émis.</p>'+button("Ouvrir le simulateur","go-simulator","btn primary"))}</div>`;
}
function campaignForm(c={}) {
  const editing=!!c.id;
  return heading("GESTION DE CAMPAGNE",editing?"Modifier la campagne":"Nouvelle campagne","Définissez un message et des paramètres de ciblage.")+
  panel(`<form id="campaign-form" class="form-grid">
    <input type="hidden" name="id" value="${escapeHTML(c.id||"")}">
    <div class="field full"><label for="c-title">Nom de la campagne *</label><input id="c-title" name="title" required minlength="3" maxlength="90" value="${escapeHTML(c.title||"")}" placeholder="Ex. Information communautaire"></div>
    <div class="field full"><label for="c-message">Message *</label><textarea id="c-message" name="message" required maxlength="500" placeholder="Rédigez le message à partager volontairement…">${escapeHTML(c.message||"")}</textarea><span class="help">500 caractères maximum. Le message n'est pas transmis automatiquement.</span></div>
    <div class="field"><label for="c-status">Statut</label><select id="c-status" name="status"><option value="draft" ${(c.status||"draft")==="draft"?"selected":""}>Brouillon</option><option value="active" ${c.status==="active"?"selected":""}>Active (gestion uniquement)</option><option value="archived" ${c.status==="archived"?"selected":""}>Archivée</option></select></div>
    <div class="field"><label for="c-radius">Rayon (km)</label><input id="c-radius" name="radiusKm" type="number" min="0" max="500" step="0.1" value="${escapeHTML(c.radiusKm??"")}" placeholder="Ex. 5"></div>
    <div class="field"><label for="c-lat">Latitude du centre</label><input id="c-lat" name="latitude" type="number" min="-90" max="90" step="any" value="${escapeHTML(c.latitude??"")}" placeholder="12.3714"></div>
    <div class="field"><label for="c-lon">Longitude du centre</label><input id="c-lon" name="longitude" type="number" min="-180" max="180" step="any" value="${escapeHTML(c.longitude??"")}" placeholder="-1.5197"></div>
    <div class="field full"><div class="notice info">Une campagne active est un état de gestion interne. Elle ne déclenche aucun SMS, notification distante ou Cell Broadcast.</div></div>
    <div class="field full actions"><button class="btn primary" type="submit">${editing?"Enregistrer les modifications":"Créer la campagne"}</button><button class="btn light" type="button" data-action="go-campaigns">Annuler</button></div>
  </form>`);
}
function campaignsPage() {
  return heading("VOTRE ESPACE","Campagnes","Créez, modifiez et archivez vos messages.",button("＋ Nouvelle campagne","new","btn primary"))+
    panel(campaignRows(campaigns));
}
function geography() {
  return heading("ANALYSE SPATIALE","Ciblage géographique","Estimez la surface couverte et la population théorique d'une zone.")+
  `<div class="grid two-col">${panel(`<h2>Paramètres de la zone</h2><form id="geo-form" class="form-grid">
  <div class="field"><label for="geo-lat">Latitude (°)</label><input id="geo-lat" name="latitude" type="number" min="-90" max="90" step="any" value="12.3714" required></div>
  <div class="field"><label for="geo-lon">Longitude (°)</label><input id="geo-lon" name="longitude" type="number" min="-180" max="180" step="any" value="-1.5197" required></div>
  <div class="field"><label for="geo-radius">Rayon (km)</label><input id="geo-radius" name="radius" type="number" min="0" max="500" step="any" value="5" required></div>
  <div class="field"><label for="geo-density">Densité (hab./km²)</label><input id="geo-density" name="density" type="number" min="0" max="1000000" step="any" value="500" required></div>
  <div class="field full"><button class="btn primary" type="submit">Calculer la zone</button></div></form>`)}${panel('<h2>Résultats estimatifs</h2><div id="geo-results"><div class="empty">Saisissez les paramètres puis calculez.</div></div>')}</div>
  <div class="notice info" style="margin-top:16px">La surface est celle d'un cercle idéal. La population est une estimation fondée sur une densité uniforme, pas un décompte de personnes, de téléphones ou de destinataires joignables.</div>`;
}
function simulator() {
  return heading("MODÈLE DE PROPAGATION","Simulateur volontaire","Explorez un scénario hypothétique de partage de proche en proche.")+
  `<div class="grid two-col">${panel(`<h2>Hypothèses</h2><form id="sim-form" class="form-grid">
  <div class="field"><label>Personnes initiales</label><input name="initial" type="number" min="0" step="1" value="10" required></div>
  <div class="field"><label>Probabilité de partage (0–1)</label><input name="probability" type="number" min="0" max="1" step="0.01" value="0.2" required></div>
  <div class="field"><label>Contacts moyens par partage</label><input name="contacts" type="number" min="0" step="0.1" value="3" required></div>
  <div class="field"><label>Taux de doublons (0–1)</label><input name="duplicateRate" type="number" min="0" max="1" step="0.01" value="0.25" required></div>
  <div class="field"><label>Plafond d'audience</label><input name="audienceCap" type="number" min="0" step="1" value="1000" required></div>
  <div class="field"><label>Générations</label><input name="generations" type="number" min="0" max="30" step="1" value="8" required></div>
  <div class="field full"><button class="btn primary" type="submit">Lancer la simulation</button></div></form>`)}${panel('<h2>Résultats</h2><div id="sim-results"><div class="empty">Lancez une simulation pour afficher les résultats.</div></div>')}</div>
  <div class="notice info" style="margin-top:16px">Simulation mathématique uniquement. Les paramètres sont des hypothèses, pas des statistiques mesurées. Ce modèle ne représente ni une propagation radio ni une diffusion opérateur.</div>`;
}
function relay() {
  const c=campaigns.filter(x=>x.status!=="archived");
  return heading("DIFFUSION CONSENTIE","Partage volontaire","Chaque partage est déclenché manuellement par une personne.")+
  panel(`<h2>Préparer un partage</h2><form id="share-form" class="form-grid"><div class="field full"><label>Choisir une campagne</label><select name="campaignId" required>${c.map(x=>`<option value="${escapeHTML(x.id)}">${escapeHTML(x.title)}</option>`).join("")}</select></div><div class="field full"><button class="btn primary" type="submit" ${c.length?"":"disabled"}>Ouvrir les options de partage</button></div></form>${c.length?"":'<div class="empty">Créez une campagne avant de préparer un partage.</div>'}`);
}
async function reports() {
  const activity=await getActivity();
  return heading("SUIVI & DONNÉES","Rapports et exports","Téléchargez vos données locales et consultez l'historique.")+
  `<div class="grid two-col">${panel('<h2>Exporter les campagnes</h2><p>Les fichiers sont générés dans votre navigateur.</p><div class="actions">'+button("Exporter JSON","export-json","btn primary")+button("Exporter CSV","export-csv","btn light")+'</div>')}${panel('<h2>Résumé</h2><div class="metric-row"><span>Campagnes</span><strong>'+campaigns.length+'</strong></div><div class="metric-row"><span>Actives</span><strong>'+campaigns.filter(x=>x.status==="active").length+'</strong></div><div class="metric-row"><span>Événements enregistrés</span><strong>'+activity.length+'</strong></div>')}</div>`+
  panel('<h2>Historique local</h2>'+(activity.length?`<div class="table-wrap"><table><thead><tr><th>Date</th><th>Action</th><th>Détail</th></tr></thead><tbody>${activity.slice(0,30).map(a=>`<tr><td>${dateFmt(a.createdAt)}</td><td>${escapeHTML(a.action)}</td><td>${escapeHTML(a.detail)}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">Aucune activité enregistrée.</div>'));
}
async function settings() {
  const storageMode = await getStorageMode();
  const signingFingerprint = window.AndroidBridge?.getSigningCertificateSha256?.() || "Non disponible (version web)";
  return heading("CONFIGURATION","Paramètres","État de l'application et gestion de vos données locales.")+
  `<div class="grid two-col">${panel('<h2>État des services</h2><div class="metric-row"><span>Application</span><strong>' + (window.AndroidBridge ? "Application Android embarquée" : "Prototype PWA") + '</strong></div><div class="metric-row"><span>Base locale</span><strong>' + (storageMode === "indexeddb" ? "IndexedDB persistant" : "Mémoire temporaire (non persistante)") + '</strong></div><div class="metric-row"><span>Service Worker</span><strong id="sw-state">Vérification…</strong></div><div class="metric-row"><span>Certificat APK — SHA-256</span><strong style="font-size:10px;overflow-wrap:anywhere">${escapeHTML(signingFingerprint)}</strong></div><p class="help">Empreinte publique du certificat de signature embarqué dans cet APK. Ce n’est pas la clé privée.</p><div class="metric-row"><span>Adaptateur Cell Broadcast</span><strong>DÉSACTIVÉ</strong></div>')}${panel('<h2>Gestion des données</h2><p>La suppression est définitive pour les données stockées localement dans ce navigateur.</p>'+button("Effacer toutes les données locales","clear-data","btn danger")+'<div class="divider"></div><div class="notice">Aucune donnée n&#39;est envoyée vers un serveur par cette version.</div>')}</div>`;
}
async function render() {
  await refresh();
  const route=currentRoute(); titleNode.textContent=routeNames[route];
  document.querySelectorAll("[data-route]").forEach(a=>a.classList.toggle("active",a.dataset.route===route));
  const views={dashboard,campaigns:campaignsPage,geography,simulator,relay,reports,settings,cellular};
  root.innerHTML=await views[route]();
  if(route==="settings") document.querySelector("#sw-state").textContent=("serviceWorker" in navigator)?"Disponible si HTTPS":"Non pris en charge";
  if(route==="cellular") { window.__aeCellSnapshot = null; }
}
function formValues(form) { return Object.fromEntries(new FormData(form).entries()); }
async function onSubmit(event) {
  const form=event.target;
  if(form.id==="campaign-form") {
    event.preventDefault(); const v=formValues(form); const check=validateCampaign(v);
    if(!check.valid){notify(Object.values(check.errors)[0]);return;}
    const now=new Date().toISOString(); const old=campaigns.find(c=>c.id===v.id);
    const campaign={id:v.id||crypto.randomUUID(),title:v.title.trim(),message:v.message.trim(),status:v.status||"draft",latitude:v.latitude===""?null:Number(v.latitude),longitude:v.longitude===""?null:Number(v.longitude),radiusKm:v.radiusKm===""?null:Number(v.radiusKm),createdAt:old?.createdAt||now,updatedAt:now};
    await saveCampaign(campaign); await log(old?"Campagne modifiée":"Campagne créée",campaign.title); notify("Campagne enregistrée."); setRoute("campaigns"); return;
  }
  if(form.id==="geo-form") {
    event.preventDefault(); const v=formValues(form);
    try {
      const lat=safeNumber(v.latitude,{min:-90,max:90}),lon=safeNumber(v.longitude,{min:-180,max:180}),r=safeNumber(v.radius,{min:0,max:500}),density=safeNumber(v.density,{min:0,max:1000000});
      const area=circleAreaKm2(r),population=estimatePopulation(r,density);
      document.querySelector("#geo-results").innerHTML=`<div class="metric-row"><span>Centre</span><strong>${fmt(lat)}°, ${fmt(lon)}°</strong></div><div class="metric-row"><span>Surface du cercle</span><strong>${fmt(area)} km²</strong></div><div class="metric-row"><span>Population estimée</span><strong>${fmt(population)} habitants</strong></div><div class="metric-row"><span>Rayon</span><strong>${fmt(r)} km</strong></div>`;
    }catch(error){notify(error.message);} return;
  }
  if(form.id==="sim-form") {
    event.preventDefault(); const v=formValues(form);
    try {
      const result=simulateVoluntarySpread({initial:safeNumber(v.initial,{min:0,integer:true}),probability:safeNumber(v.probability,{min:0,max:1}),contacts:safeNumber(v.contacts,{min:0}),duplicateRate:safeNumber(v.duplicateRate,{min:0,max:1}),audienceCap:safeNumber(v.audienceCap,{min:0,integer:true}),generations:safeNumber(v.generations,{min:0,max:30,integer:true})});
      document.querySelector("#sim-results").innerHTML=`<div class="metric-row"><span>Facteur moyen théorique q</span><strong>${fmt(result.factor)}</strong></div><div class="metric-row"><span>Audience cumulée simulée</span><strong>${fmt(result.reached)}</strong></div><div class="metric-row"><span>Part du plafond</span><strong>${fmt(result.percentage)} %</strong></div><div class="progress"><span style="width:${Math.max(0,Math.min(100,result.percentage))}%"></span></div><div class="table-wrap"><table><thead><tr><th>Génération</th><th>Nouveaux</th><th>Cumul</th></tr></thead><tbody>${result.rows.map(r=>`<tr><td>${r.generation}</td><td>${fmt(r.newPeople)}</td><td>${fmt(r.cumulative)}</td></tr>`).join("")}</tbody></table></div>`;
    }catch(error){notify(error.message);} return;
  }
  if(form.id==="share-form") {
    event.preventDefault(); const c=campaigns.find(x=>x.id===formValues(form).campaignId); if(!c)return;
    const text=`${c.title}\n\n${c.message}\n\n— Partagé volontairement via AD ENVELOPE`;
    try { if(navigator.share) await navigator.share({title:c.title,text}); else if(window.AndroidBridge?.shareText) window.AndroidBridge.shareText(c.title,text,"text/plain"); else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);notify("Texte copié. Vous pouvez le partager.");} else {notify("Partage non disponible sur ce navigateur.");return;} await log("Partage initié",c.title); }
    catch(error){if(error.name!=="AbortError")notify("Le partage n'a pas pu être ouvert.");}
  }
}
async function onClick(event) {
  const target=event.target.closest("[data-action]"); if(!target)return;
  const {action,id}=target.dataset;
  if(action==="scan-cells"){window.__aeCellSnapshot=null;await scanCellRadio();return;}
  if(action==="save-cell-key"){const value=document.querySelector("#opencellid-key")?.value.trim()||"";if(value)localStorage.setItem("ae.opencellid.key",value);else localStorage.removeItem("ae.opencellid.key");notify("Clé OpenCelliD enregistrée sur cet appareil.");return;}
  if(action==="map-cells"){await mapCellRadio();return;}
  if(action==="map-area-cells"){await mapAreaCellRadio();return;}
  if(action==="new"){root.innerHTML=campaignForm();titleNode.textContent="Nouvelle campagne";return;}
  if(action==="go-campaigns"){setRoute("campaigns");return;}
  if(action==="go-simulator"){setRoute("simulator");return;}
  if(action==="edit"){const c=campaigns.find(x=>x.id===id);if(c){root.innerHTML=campaignForm(c);titleNode.textContent="Modifier la campagne";}return;}
  if(action==="archive"){const c=campaigns.find(x=>x.id===id);if(c){c.status=c.status==="archived"?"draft":"archived";c.updatedAt=new Date().toISOString();await saveCampaign(c);await log("Statut modifié",c.title+" : "+statusLabel(c.status));notify("Statut mis à jour.");await render();}return;}
  if(action==="delete"){const c=campaigns.find(x=>x.id===id);if(c&&confirm("Supprimer définitivement cette campagne ?")){await deleteCampaign(id);await log("Campagne supprimée",c.title);await render();notify("Campagne supprimée.");}return;}
  if(action==="export-json"){exportJSON({campaigns,activity:await getActivity()});return;}
  if(action==="export-csv"){exportCSV(campaigns);return;}
  if(action==="clear-data"){if(confirm("Effacer toutes les campagnes et tout l'historique de cet appareil ?")){await clearAllData();await render();notify("Données locales effacées.");}return;}
}
root.addEventListener("submit",onSubmit);
root.addEventListener("click",onClick);
window.addEventListener("hashchange",()=>{closeSidebar();render();});
if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost")) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
render().catch(error=>{root.innerHTML=panel("<h2>Erreur d'initialisation</h2><p>"+escapeHTML(error.message)+"</p>");});
