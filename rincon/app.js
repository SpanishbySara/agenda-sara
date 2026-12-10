// Mi rincón de profe · interfaz
export const VERSION = "2026-12-10g";
import { calcular, factura, eventosValidos, academiaDeEvento, participantes, aliasId, esPasada, duracion, dayKey, mins, ESTADOS_CLASE } from "./calculo.js?v=2026-12-10g";
import { proponer, puntuarPareja, puntuarGrupo, claveGrupo, textoHuecos } from "./matching.js?v=2026-12-10g";
import { crearMaterial } from "./material.js?v=2026-12-10g";
import { crearReuniones } from "./reuniones.js?v=2026-12-10g";

const DEMO = new URLSearchParams(location.search).has("demo");
let D = null;   // módulo de datos (Firebase); no se carga en modo demostración

/* ================= estado ================= */
const S = {
  sesion: DEMO ? "demo" : "cargando",   // cargando | fuera | dentro | demo
  agenda: null, agendaError: "",
  rincon: {}, rinconDenegado: false
};

/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MN = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DN = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const parse = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const fechaCorta = k => { const d = parse(k); return d.getDate() + " " + MN[d.getMonth()].slice(0, 3); };
const mesKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
const mesNombre = k => { const [y, m] = k.split("-").map(Number); return MN[m - 1] + " " + y; };
const sumarMes = (k, n) => { const [y, m] = k.split("-").map(Number); return mesKey(new Date(y, m - 1 + n, 1)); };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const horas = m => (Math.round(m / 6) / 10).toString().replace(".", ",") + " h";
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);

/* ================= academias ================= */
const ACAD_BASE = [
  { id: "spanish-with-irene", nombre: "Spanish with Irene", corto: "Irene", css: "irene", patron: /\(\s*irene\s*\)/i, enMiEspacio: true, coordinada: true, packsHabituales: [24, 36] },
  { id: "lsi-karmele", nombre: "LSI Karmele", corto: "LSI", css: "lsi", patron: /\(\s*lsi\b[^)]*\)/i, enMiEspacio: true, coordinada: false, packsHabituales: [10] }
];
function tiposAgenda(){
  const s = (S.agenda || []).find(i => i.id === "settings-tipos");
  return s && Array.isArray(s.types) ? s.types : [];
}
/** Las academias guardadas en Mi rincón de profe o, si aún no hay, las detectadas por el nombre del tipo. */
function academias(){
  const guardadas = S.rincon.academias || [];
  return ACAD_BASE.map(base => {
    const g = guardadas.find(x => x.id === base.id);
    if (g) return { ...base, ...g, detectado: false };
    return { ...base, tiposAgenda: tiposAgenda().filter(t => base.patron.test(t.label || "")).map(t => t.id), detectado: true };
  });
}
const acad = id => academias().find(a => a.id === id) || { corto: "?", nombre: "?", css: "" };
const chip = id => { const a = acad(id); return `<span class="chip ${a.css}">${esc(a.corto)}</span>`; };

/* ================= cálculo ================= */
let cache = null;
function modelo(){
  if (cache) return cache;
  const ahora = new Date();
  const datos = {
    items: S.agenda || [], academias: academias(),
    alumnos: S.rincon.alumnos || [], packs: S.rincon.packs || [], ajustesPack: S.rincon.ajustesPack || [],
    tarifas: (S.rincon.tarifas || []).length ? S.rincon.tarifas : TARIFAS_BASE.map(t => ({ ...t.datos, id: t.id })),
    config: (S.rincon.config || []).find(c => c.id === "general"),
    alias: new Map((S.rincon.alias || []).map(a => [a.id, a])),
    grupos: new Map((S.rincon.grupos || []).map(g => [g.id, g])),
    registros: new Map((S.rincon.registrosClase || []).map(r => [r.id, r]))
  };
  const r = calcular(datos, ahora);
  const ctx = { academias: datos.academias, alias: datos.alias, grupos: datos.grupos, registros: datos.registros };
  r.sesiones = r.eventos.map(ev => ({ ev, academiaId: academiaDeEvento(ev, datos.academias), pasada: esPasada(ev, ahora), p: participantes(ev, ctx) }))
    .sort((a, b) => a.ev.date < b.ev.date ? -1 : a.ev.date > b.ev.date ? 1 : mins(a.ev.start) - mins(b.ev.start));
  r.datos = datos;
  return (cache = r);
}
const invalidar = () => { cache = null; };

/* ================= iconos ================= */
const I = {
  home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><circle cx="17" cy="8" r="2.4"/><path d="M16 13.2c2.2.1 3.8 1.4 4.5 3.8"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  layers: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  hist: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 2"/>',
  sprout: '<path d="M12 20v-8"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  compass: '<circle cx="9" cy="12" r="4.5"/><circle cx="15" cy="12" r="4.5"/>',
  brief: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M9 7V5h6v2M4 12h16"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  eye: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  school: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5"/>',
  tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  steps: '<path d="M4 18h5v-4h5v-4h6"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16c.6-1.6 1.9-2.4 3.5-2.4s2.9.8 3.5 2.4M14 10h4M14 13h3"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  toggle: '<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3"/>',
  sliders: '<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l4-4-4-4M14 12H4"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10M9 8h5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ================= navegación ================= */
function nav(){
  const m = modelo();
  return [
    { title: "General", items: [["inicio", "Dashboard", "home"], ["calendario", "Calendario", "cal"]] },
    { title: "Mi espacio de profe", space: "profe", items: [
      ["profe-resumen", "Resumen docente", "sun"], REU.item, ["profe-alumnos", "Mis alumnos", "users"], ["profe-perfiles", "Perfiles", "card"], ["profe-vincular", "Nombres sin vincular", "link", m.sinVincular.filter(x => pasaFiltroPriv(x.academiaId)).length],
      ["profe-packs", "Packs y renovaciones", "layers"], ["profe-diario", "Diario", "book"], ["profe-historial", "Historial de clases", "hist"], ["profe-horario", "Mi horario", "clock"],
      ["profe-actividad", "Mi actividad docente", "chart"], ["profe-factura", "Factura del mes", "receipt"]] },
    { title: "Jefa de estudios", space: "coord", items: [
      ["coord-resumen", "Resumen de coordinación", "sun"], ["coord-alumnado", "Alumnado", "users"], ["coord-matching", "Matching y agrupaciones", "compass"],
      ["coord-grupos", "Parejas y grupos", "users"], ["coord-horarios", "Horarios", "clock"], ["coord-profesorado", "Profesorado", "brief"], ["coord-incidencias", "Incidencias", "flag"], ["coord-informes", "Informes", "file"]] },
    MAT.grupo(),
    { title: "Configuración", items: [
      ["conf-academias", "Academias", "school"], ["conf-tipos", "Tipos de clase", "tag"], ["conf-niveles", "Niveles", "steps"],
      ["conf-modalidades", "Modalidades", "grid"], ["conf-estados", "Estados", "toggle"], ["conf-preferencias", "Preferencias", "sliders"]] }
  ];
}
function renderNav(cur){
  $("#nav").innerHTML = (modoPrivado ? "" : `<a class="nav agenda-link" href="./" target="_blank" rel="noopener">${ic("cal")}<span>Mi agenda</span><span class="ext" aria-hidden="true">↗</span></a>`) + nav().map(g => `<div class="navgrp"${g.space ? ` data-space="${g.space}"` : ""}>
    <span class="eyebrow">${esc(g.title)}</span>
    ${g.items.map(([id, label, icon, badge]) => id.startsWith("http")
      ? `<a class="nav" href="${esc(id)}" target="_blank" rel="noopener" style="--accent:var(--terracota)">${ic(icon)}<span>${esc(label)}</span><span class="ext" aria-hidden="true">↗</span></a>`
      : `<a class="nav" href="#${id}" style="--accent:var(${g.space === "coord" ? "--oliva" : g.space === "mat" ? "--terracota" : "--burdeos"})"${id === cur ? ' aria-current="page"' : ""}>${ic(icon)}<span>${esc(label)}</span>${badge ? `<span class="badge">${badge}</span>` : ""}</a>`).join("")}
  </div>`).join("") + `<span class="version">Versión ${VERSION}</span>` + (S.sesion === "dentro" ? `<button class="nav" type="button" id="logout">${ic("out")}<span>Cerrar sesión</span></button>` : "");
  const lo = $("#logout");
  if (lo) lo.onclick = async () => { lo.disabled = true; await D.salir(); };
}

/* ================= filtro de academia ================= */
let acFilter = "todas";
try { acFilter = localStorage.getItem("rincon-ac") || "todas"; } catch (e) {}
/** Modo compartir pantalla: oculta todo lo que no sea Spanish with Irene. */
let modoPrivado = false;
try { modoPrivado = localStorage.getItem("rincon-privado") === "1"; } catch (e) {}
const acEf = () => modoPrivado ? "spanish-with-irene" : acFilter;
/** Horas de Reino Unido: se muestran una hora menos que las de España (los datos se guardan siempre en hora de España). */
let horaUK = false;
try { horaUK = localStorage.getItem("rincon-hora") === "uk"; } catch (e) {}
const pasarHoras = html => !horaUK ? html : html.replace(/(^|[^\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g, (t, pre, h, mi) => pre + String((Number(h) + 23) % 24).padStart(2, "0") + ":" + mi);
const acSeg = () => modoPrivado ? "" : `<div class="seg" role="group" aria-label="Filtrar por academia">
  ${[["todas", "Todas"], ["lsi-karmele", "LSI Karmele"], ["spanish-with-irene", "Spanish with Irene"]].map(([v, l]) => `<button type="button" data-ac="${v}" aria-pressed="${acFilter === v}">${l}</button>`).join("")}</div>`;
const pasaFiltro = academiaId => acEf() === "todas" || academiaId === acEf();
/** Solo oculta en modo compartir (para el Dashboard y el Calendario, que no usan el filtro de academia). */
const pasaFiltroPriv = academiaId => !modoPrivado || academiaId === "spanish-with-irene";

/* ================= piezas comunes ================= */
const head = (eyebrow, title, intro, side = "", color = "") => `<div class="head"><div><span class="eyebrow"${color ? ` style="color:${color}"` : ""}>${esc(eyebrow)}</span><h1>${esc(title)}</h1>${intro ? `<p>${intro}</p>` : ""}</div>${side}</div>`;
/** «Avisó: vacaciones» si algún alumno de la clase tiene una ausencia ese día. */
const avisoAusencia = s => { const au = s.p.alumnos.map(id => ausenteEn(id, s.ev.date)).filter(Boolean); return au.length ? `<small class="aus-cl">Avisó: ${esc([...new Set(au.map(x => (TIPOS_AUS[x.tipo] || "ausencia").toLowerCase()))].join(", "))}</small>` : ""; };
const nombresSesion = s => {
  const al = new Map((S.rincon.alumnos || []).map(a => [a.id, a]));
  return [...s.p.alumnos.map(id => esc(al.get(id)?.nombre || "?")), ...s.p.sinVincular.map(n => `<span class="sv" title="Sin vincular">${esc(n)}</span>`)].join(", ");
};
function aviso(){
  const f = flashMsg ? `<div class="banner ok-b" role="status">${esc(flashMsg)}</div>` : "";
  return f + avisoBase();
}
function avisoBase(){
  if (S.sesion === "demo") return `<div class="banner demo-b"><b>Modo demostración.</b> Agenda inventada: no se conecta a Firebase ni a tu agenda real. Lo que guardes aquí se pierde al recargar.</div>`;
  if (S.agendaError) return `<div class="banner error-b"><b>No se pudo leer la agenda.</b> ${esc(S.agendaError)}</div>`;
  if (S.rinconDenegado) return `<div class="banner"><b>Solo lectura por ahora.</b> Mi rincón de profe ya lee tu agenda. Para guardar fichas y packs falta publicar las reglas nuevas en Firebase; te avisaré en el siguiente paso.</div>`;
  return "";
}

function chartMeses(fin = mesKey(new Date()), n = 6){
  const m = modelo(), hoyMes = fin;
  const meses = Array.from({ length: n }, (_, i) => sumarMes(hoyMes, i - (n - 1)));
  const cuenta = (mes, ac) => m.sesiones.filter(s => s.pasada && s.academiaId === ac && s.ev.date.slice(0, 7) === mes).length;
  const lsi = meses.map(x => acEf() === "spanish-with-irene" ? 0 : cuenta(x, "lsi-karmele"));
  const ire = meses.map(x => acEf() === "lsi-karmele" ? 0 : cuenta(x, "spanish-with-irene"));
  const max = Math.max(10, ...meses.map((_, i) => lsi[i] + ire[i]));
  const paso = max <= 20 ? 5 : max <= 60 ? 20 : 50, top = Math.ceil(max / paso) * paso;
  const W = 560, H = 210, L = 34, B = 26, T = 18, step = (W - L - 10) / meses.length, bw = Math.min(46, step * 0.7);
  const y = v => H - B - (v / top) * (H - B - T);
  let g = "";
  for (let v = 0; v <= top; v += paso) g += `<line x1="${L}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line-soft)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  meses.forEach((mes, i) => {
    const x = L + step * i + (step - bw) / 2, l = lsi[i], r = ire[i];
    if (l) g += `<rect x="${x}" y="${y(l)}" width="${bw}" height="${y(0) - y(l)}" fill="var(--oliva)" rx="2"/>`;
    if (r) g += `<rect x="${x}" y="${y(l + r)}" width="${bw}" height="${y(l) - y(l + r)}" fill="var(--burdeos)" rx="2"/>`;
    g += `<text x="${x + bw / 2}" y="${y(l + r) - 6}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${l + r}</text>`;
    g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle"${i === n - 1 ? ' style="fill:var(--ink);font-weight:600"' : ""}>${MN[Number(mes.slice(5)) - 1].slice(0, 3)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Clases impartidas por mes en los últimos seis meses">${g}</svg>`;
}

/* ================= vistas ================= */
const hoy0 = () => dayKey(new Date());
function vInicio(){
  const m = modelo(), hoy = dayKey(new Date()), mes = mesKey(new Date());
  const deHoy = m.sesiones.filter(s => s.ev.date === hoy && pasaFiltroPriv(s.academiaId));
  const delMes = m.sesiones.filter(s => s.pasada && s.ev.date.slice(0, 7) === mes);
  const fichas = (S.rincon.alumnos || []).length;
  const avisos = [];
  const svP = m.sinVincular.filter(x => pasaFiltroPriv(x.academiaId));
  if (svP.length) avisos.push({ cls: "info", t: `${plural(svP.length, "nombre", "nombres")} de la agenda sin vincular`, s: "No descuentan de ningún pack hasta que los vincules a una ficha.", go: "profe-vincular" });
  for (const [id, st] of m.porAlumno) {
    const a = st.alumno;
    if (!pasaFiltroPriv(a.academiaId)) continue;
    if (st.sinPack.length && a.modoPago !== "por_clase") avisos.push({ cls: "urgent", t: a.nombre, s: plural(st.sinPack.length, "clase dada sin pack", "clases dadas sin pack"), go: "profe-packs" });
    if (st.pendienteRenovar) avisos.push({ cls: "urgent", t: a.nombre, s: "Pack terminado. ¿Renueva?", go: "profe-packs" });
    else if (st.actual && ["urgente", "renovar"].includes(st.actual.estado)) avisos.push({ cls: st.actual.estado === "urgente" ? "urgent" : "", t: a.nombre, s: `${st.actual.restantes === 1 ? "Queda 1 clase" : "Quedan " + st.actual.restantes + " clases"} del ${st.actual.pack.nombre || "pack"}` });
    void id;
  }
  { const hoy = hoy0(), en14 = dayKey(new Date(Date.now() + 14 * 864e5)), mios = new Map(misAlumnos().filter(x => pasaFiltroPriv(x.academiaId)).map(x => [x.id, x]));
    for (const x of (S.rincon.ausencias || []).filter(x => mios.has(x.alumnoId) && finAus(x) >= hoy && x.desde <= en14).sort((a, b) => a.desde < b.desde ? -1 : 1))
      avisos.push({ cls: "info", t: `${nombreCompleto(mios.get(x.alumnoId))}: ${x.desde <= hoy ? "ausente ahora" : "ausencia próxima"}`, s: textoAus(x) + (x.nota ? " · " + x.nota : ""), go: "profe-alumnos" }); }
  const evAc = new Map(m.sesiones.map(x => [x.ev.id, x.academiaId]));
  const motor = m.avisos.filter(a => ["recuperacion", "duplicado", "huerfano"].includes(a.tipo) && (!modoPrivado || evAc.get(a.eventId) === "spanish-with-irene"));
  if (motor.length) avisos.push({ cls: "", t: plural(motor.length, "aviso en el historial", "avisos en el historial"), s: [...new Set(motor.map(a => a.texto))].slice(0, 2).join(" · "), go: "profe-historial" });
  const tipos = academias();
  if (tipos.some(a => !a.tiposAgenda.length)) avisos.push({ cls: "urgent", t: "Falta un tipo de clase", s: `No encuentro en tu agenda el tipo de ${tipos.filter(a => !a.tiposAgenda.length).map(a => a.nombre).join(" ni de ")}.`, go: "conf-tipos" });
  const h = new Date().getHours(), d = new Date();
  return `${aviso()}
  ${head(`${cap(DN[d.getDay()])}, ${d.getDate()} de ${MN[d.getMonth()]} de ${d.getFullYear()}`, `${h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches"}, Sara`,
    avisos.length ? `Tienes ${plural(avisos.length, "aviso", "avisos")} que conviene revisar.` : "Todo en orden.")}
  <div class="spaces">
    <div class="space profe">
      <div class="t"><div><span class="eyebrow">Mis alumnos · ${acEf() === "todas" ? "LSI e Irene" : esc(acad(acEf()).nombre)}</span><h2>Mi espacio de profe</h2></div></div>
      ${modoPrivado ? "" : `<div class="seg sm" role="group" aria-label="Academia">${[["todas", "Todas"], ["spanish-with-irene", "Spanish with Irene"], ["lsi-karmele", "LSI"]].map(([v, l]) => `<button type="button" data-ac="${v}" aria-pressed="${acFilter === v}">${l}</button>`).join("")}</div>`}
      <div class="figs"><div><b>${delMes.filter(s => pasaFiltro(s.academiaId)).length}</b><span>clases dadas en ${MN[d.getMonth()]}</span></div><div><b>${misAlumnos().filter(a => pasaFiltro(a.academiaId)).length}</b><span>fichas de alumnos</span></div><div><b>${m.sinVincular.filter(x => pasaFiltro(x.academiaId)).length}</b><span>nombres sin vincular</span></div></div>
      <button class="go" type="button" data-go="profe-resumen">Entrar</button>
      <svg class="art" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="var(--burdeos)" stroke-width="1.4"><path d="M18 72c11-6 21-6 32 0 11-6 21-6 32 0V34c-11-6-21-6-32 0-11-6-21-6-32 0z"/><path d="M50 34v38M26 44h16M26 52h16M58 44h16M58 52h12"/></svg>
    </div>
    <div class="space coord">
      <div class="t"><div><span class="eyebrow">Spanish with Irene · toda la academia</span><h2>Jefa de estudios</h2></div></div>
      <div class="figs"><div><b>${alumnadoCoord().length}</b><span>alumnos de las profesoras</span></div><div><b>${profesoras().length}</b><span>profesoras</span></div><div><b>${(S.rincon.incidencias || []).filter(i => i.estado !== "resuelta").length}</b><span>incidencias abiertas</span></div></div>
      <button class="go" type="button" data-go="coord-resumen">Entrar</button>
      <svg class="art" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="var(--oliva)" stroke-width="1.4"><circle cx="38" cy="40" r="10"/><circle cx="64" cy="40" r="10"/><path d="M20 76c3-11 10-17 18-17s15 6 18 17M46 76c3-11 10-17 18-17s15 6 18 17"/></svg>
    </div>
  </div>
  <div class="cols">
    <section class="section"><header><h2>Necesita tu atención</h2><span class="muted" style="font-size:.8rem">${plural(avisos.length, "aviso", "avisos")}</span></header>
      ${avisos.length ? `<ul class="alerts">${avisos.map(a => `<li><span class="dot ${a.cls}"></span><div><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div>${a.go ? `<button class="link" type="button" data-go="${a.go}">Revisar</button>` : "<span></span>"}</li>`).join("")}</ul>` : `<p class="empty">Todo en orden.</p>`}
    </section>
    <section class="section"><header><h2>Clases de hoy</h2><button class="link" type="button" data-go="profe-historial">Historial</button></header>
      ${deHoy.length ? `<ul class="today">${deHoy.map(s => `<li><time>${esc(s.ev.start)}</time><div><b>${esc(s.ev.title)}</b><small>${duracion(s.ev)} min · ${s.p.modalidad}</small>${avisoAusencia(s)}</div>${chip(s.academiaId)}</li>`).join("")}</ul>` : `<p class="empty">Hoy no tienes clases de LSI ni de Irene.</p>`}
      <p class="note">Estas clases salen de tu agenda. Mi rincón de profe solo las lee.</p>
    </section>
  </div>`;
}

function vProfeResumen(){
  const m = modelo(), mes = mesKey(new Date());
  const ses = m.sesiones.filter(s => pasaFiltro(s.academiaId));
  const delMes = ses.filter(s => s.pasada && s.ev.date.slice(0, 7) === mes);
  const al = (S.rincon.alumnos || []).filter(a => pasaFiltro(a.academiaId));
  const st = [...m.porAlumno.values()].filter(x => pasaFiltro(x.alumno.academiaId));
  const porRenovar = st.filter(x => x.actual && ["urgente", "renovar"].includes(x.actual.estado));
  const terminados = st.filter(x => x.pendienteRenovar);
  const restantes = st.reduce((s, x) => s + x.packs.filter(p => ["activo", "renovar", "urgente", "pendiente"].includes(p.estado)).reduce((t, p) => t + p.restantes, 0), 0);
  const sv = m.sinVincular.filter(x => pasaFiltro(x.academiaId));
  return `${aviso()}
  ${head("Mi espacio de profe", "Resumen docente", "Solo tus clases de LSI Karmele y Spanish with Irene. Las clases particulares no aparecen aquí.", acSeg(), "var(--burdeos)")}
  <div class="ledger">
    <div><span class="v">${al.filter(a => a.estado === "activo").length}</span><span class="l">Alumnos activos</span></div>
    <div><span class="v">${al.filter(a => a.estado === "pausa").length}</span><span class="l">En pausa</span></div>
    <div><span class="v">${delMes.length}</span><span class="l">Clases dadas en ${MN[new Date().getMonth()]}</span></div>
    <div><span class="v">${horas(delMes.reduce((s, x) => s + duracion(x.ev), 0))}</span><span class="l">Horas de clase este mes</span></div>
    <div class="warn"><span class="v">${porRenovar.length}</span><span class="l">Packs a punto de terminar</span></div>
    <div class="urg"><span class="v">${terminados.length}</span><span class="l">Packs terminados</span></div>
    <div><span class="v">${restantes}</span><span class="l">Clases restantes en total</span></div>
  </div>
  <div class="cols">
    <section class="section chart"><header><h2>Clases impartidas por mes</h2><div class="legend">${acEf() !== "spanish-with-irene" ? '<span><i style="background:var(--oliva)"></i>LSI</span>' : ""}${acEf() !== "lsi-karmele" ? '<span><i style="background:var(--burdeos)"></i>Irene</span>' : ""}</div></header>${chartMeses()}</section>
    <section class="section"><header><h2>Próximas renovaciones</h2><button class="link" type="button" data-go="profe-packs">Ver packs</button></header>
      ${porRenovar.length + terminados.length ? `<ul class="alerts">${[...porRenovar, ...terminados].map(x => `<li><span class="dot ${x.actual && x.actual.estado === "renovar" ? "" : "urgent"}"></span><div><b>${esc(x.alumno.nombre)}</b><small>${x.pendienteRenovar ? "Terminado" : plural(x.actual.restantes, "clase restante", "clases restantes")}</small></div>${chip(x.alumno.academiaId)}</li>`).join("")}</ul>`
        : `<p class="empty">${al.length ? "Ningún pack está a punto de terminar." : `Cuando crees las fichas y sus packs, aquí verás quién tiene que renovar. Ahora mismo hay ${plural(sv.length, "nombre", "nombres")} de la agenda esperando ficha.`}</p>`}
    </section>
  </div>`;
}

let fAl = { q: "", nivel: "", estado: "", pago: "" };
function vProfeAlumnos(){
  const m = modelo();
  const todos = misAlumnos().filter(a => pasaFiltro(a.academiaId));
  const al = todos.filter(a => (!fAl.q || nombreCompleto(a).toLowerCase().includes(fAl.q.toLowerCase())) && (!fAl.nivel || nivelActual(a) === fAl.nivel)
    && (!fAl.estado || a.estado === fAl.estado) && (!fAl.pago || a.modoPago === fAl.pago))
    .sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const modalidad = st => { const ult = st && [...st.consumos].reverse().find(c => !c.prevista); return ult ? cap(ult.modalidad) : "—"; };
  const opt = (k, list) => list.map(([v, l]) => `<option value="${v}"${fAl[k] === v ? " selected" : ""}>${l}</option>`).join("");
  const boton = puedeEscribir() ? `<button class="btn" type="button" id="nuevaAusG">+ Apuntar ausencia</button><button class="btn primary" type="button" id="nuevoAl">+ Nuevo alumno</button>` : "";
  return `${aviso()}
  ${head("Mi espacio de profe", "Mis alumnos", "Pulsa un alumno para abrir su ficha. Las clases salen de tu agenda.", `<div class="headside">${acSeg()}${boton}</div>`, "var(--burdeos)")}
  ${todos.length ? `
  <div class="tools">
    <input id="fq" type="search" placeholder="Buscar por nombre" value="${esc(fAl.q)}" aria-label="Buscar alumno por nombre">
    <select id="fnivel" aria-label="Nivel">${opt("nivel", [["", "Todos los niveles"], ...NIVELES.map(n => [n, n])])}</select>
    <select id="festado" aria-label="Estado">${opt("estado", [["", "Todos los estados"], ["activo", "Activo"], ["pausa", "En pausa"], ["finalizado", "Finalizado"], ["temporal", "Temporal"]])}</select>
    <select id="fpago" aria-label="Forma de pago">${opt("pago", [["", "Pack y clase a clase"], ["pack", "Con pack"], ["por_clase", "Clase a clase"]])}</select>
  </div>
  <div class="twrap"><table><thead><tr><th>Alumno</th><th>Academia</th><th>Nivel</th><th>Modalidad</th><th>Profesora</th><th>Pack actual</th><th class="n">Realizadas</th><th class="n">Restantes</th><th>Estado</th></tr></thead>
    <tbody>${al.map(a => { const st = m.porAlumno.get(a.id), pk = st && st.actual, prev = st ? st.previasTarifa : 0, dadas = (st ? st.consumos.filter(c => c.cuenta).length : 0) + prev;
      return `<tr data-ficha="${a.id}" tabindex="0"><td><span class="name${resaltado(a.id)}">${esc(nombreCompleto(a))}</span>${etiquetaAus(a.id)}<small>${esc(aliasDe(a.id).map(z => "«" + z.texto + "»").join(", ") || "Sin nombre de agenda vinculado")}</small></td>
      <td>${chip(a.academiaId)}</td><td>${esc(nivelActual(a) || "—")}</td><td>${modalidad(st)}</td><td>${(() => { const x = asignacionActual(a.id); return x ? esc(nombreProf(x.profesorId)) : "—"; })()}</td>
      <td>${a.modoPago === "por_clase" ? '<span class="muted">Clase a clase</span>' : pk ? esc(pk.pack.nombre || "Pack") : '<span class="muted">Sin pack</span>'}</td>
      <td class="n">${pk ? pk.realizadas : dadas}</td><td class="n">${pk ? pk.restantes : "—"}</td>
      <td><span class="state st-${a.estado === "activo" ? "activo" : "pausa"}">${esc(ESTADOS_ALUMNO[a.estado] || a.estado)}</span></td></tr>`; }).join("")}</tbody></table>
    ${al.length ? "" : `<p class="empty">Ningún alumno coincide con estos filtros.</p>`}</div>`
    : `<div class="emptybox"><h2>Todavía no hay fichas</h2><p>Tu agenda tiene ${plural(m.sinVincular.length, "nombre", "nombres")} de alumnos de LSI e Irene. Crea sus fichas desde <b>Nombres sin vincular</b>: el nombre, la academia y la fecha de la primera clase se rellenan solos.</p><button class="go" type="button" data-go="profe-vincular">Ver nombres de la agenda</button></div>`}
  ${(() => { const pas = pasadosAOtra().filter(a => pasaFiltro(a.academiaId)); return pas.length ? `<section class="section"><header><h2>Alumnos que has pasado a otra profe</h2><span class="muted" style="font-size:.8rem">${pas.length}</span></header>
    <ul class="hist">${pas.map(a => { const x = asignacionActual(a.id); return `<li class="clic" data-ficha="${a.id}" tabindex="0"><span><b>${esc(nombreCompleto(a))}</b></span><span>${etiquetaProf(x.profesorId)} ${chip(a.academiaId)}</span><span class="muted">desde ${x.desde ? fechaCorta(x.desde) : "—"}</span></li>`; }).join("")}</ul>
    <p class="muted" style="font-size:.8rem;margin:0">Sus clases contigo siguen en tu historial y en tu factura. Para que vuelvan, abre su ficha y cambia la profesora a «Sara (yo)».</p></section>` : ""; })()}`;
}
/** Alumnos que fueron míos y ahora tienen otra profesora. */
const pasadosAOtra = () => { const mios = new Set(misAlumnos().map(a => a.id));
  return (S.rincon.alumnos || []).filter(a => { if (mios.has(a.id)) return false; const x = asignacionActual(a.id); return x && x.profesorId && x.profesorId !== YO && asignacionesDe(a.id).some(y => y.profesorId === YO); })
    .sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es")); };

/* ================= diario de clases =================
   Lo escribe Claude cada noche (tarea programada) a partir de las clases de Zoom.
   Como el repositorio es público, se guarda CIFRADO en rincon/diario/AAAA-MM.json.
   La clave está solo en Firebase (config/diario), que solo puede leer Sara. */
let DZ = { estado: "inicial", entradas: [], clave: "", error: "" }, dzModo = "semana", dzFecha = null, dzSel = "", dzBusca = "", dzResQ = "", dzResHechas = false, dzResAbiertos = new Set();
try { dzModo = localStorage.getItem("rincon-dzmodo") === "mes" ? "mes" : "semana"; } catch (e) {}
const DZ_DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const dzIso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dzSumar = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dzIso(d); };
const dzLunes = k => { const d = parse(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dzIso(d); };
const dzMesIni = (k, n = 0) => { const d = parse(k); return dzIso(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const dzMesFin = k => { const d = parse(k); return dzIso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const dzMesNombre = k => { const d = parse(k); return cap(MN[d.getMonth()]) + " " + d.getFullYear(); };
const dzLargo = k => { const d = parse(k); return DZ_DIAS[d.getDay()] + ", " + d.getDate() + " de " + MN[d.getMonth()] + " de " + d.getFullYear(); };
const dzLista = v => Array.isArray(v) ? v.filter(x => x != null && String(x).trim()) : (v ? [v] : []);
const dzUl = v => dzLista(v).length ? `<ul>${dzLista(v).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
const claveDiario = () => { const c = (S.rincon.config || []).find(x => x.id === "diario"); return (c && c.clave) || ""; };
/* Tareas del diario marcadas como hechas: config/diarioTareas { hechas: { "<entrada>#<n>": fecha } } */
let dzHechasLocal = {};
const dzHechas = () => { const c = (S.rincon.config || []).find(x => x.id === "diarioTareas"); return Object.assign({}, (c && c.hechas) || {}, dzHechasLocal); };
/** Academia de una anotación: la de la ficha del alumno que coincide por nombre completo, por nombre de la agenda o por nombre de pila (si solo hay una). */
const dzNorm = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
function dzAcademia(e){
  if (e.academiaId) return e.academiaId;
  const al = S.rincon.alumnos || [], claves = [e.usuarioZoom, e.alumno].map(dzNorm).filter(Boolean);
  /* Workshop («Alex - Joe», «Inés y Danielle»): se busca cada alumno por separado. */
  const partes = [...dzLista(e.alumnos), ...String(e.alumno || "").split(/\s+(?:-|y|&)\s+/)].map(dzNorm).filter(Boolean);
  if (partes.length > 1) {
    const acs = [...new Set(al.filter(a => partes.includes(dzNorm(a.nombre)) || partes.includes(dzNorm(nombreCompleto(a)))).map(a => a.academiaId))];
    if (acs.length === 1) return acs[0];
  }
  let m = al.filter(a => claves.includes(dzNorm(nombreCompleto(a))));
  if (!m.length) m = al.filter(a => aliasDe(a.id).some(z => claves.includes(dzNorm(z.texto))));
  if (!m.length) { const pila = claves.map(c => c.split(" ")[0]); m = al.filter(a => pila.includes(dzNorm(a.nombre))); }
  const acs = [...new Set(m.map(a => a.academiaId))];
  return acs.length === 1 ? acs[0] : "";
}
const dzIdEntrada = e => e.id || (e.fecha + "_" + (e.usuarioZoom || e.alumno || ""));
const dzTareas = e => dzLista(e.tareasProfe).map((t, i) => ({ t, e, k: dzIdEntrada(e) + "#" + i }));
const dzTareaLi = (x, conAlumno) => { const hecha = !!dzHechas()[x.k];
  return `<li class="dz-tarea${hecha ? " hecha" : ""}"><label><input type="checkbox" data-dztarea="${esc(x.k)}"${hecha ? " checked" : ""}${puedeEscribir() ? "" : " disabled"}><span>${conAlumno ? `<b>${esc(x.e.alumno)}</b> <span class="muted">(${fechaCorta(x.e.fecha)})</span>: ` : ""}${esc(x.t)}</span></label></li>`; };
async function marcarTarea(k, hecha){
  dzHechasLocal = Object.assign({}, dzHechasLocal, { [k]: hecha ? Date.now() : 0 });
  const todas = dzHechas(), limpias = {}; for (const [x, v] of Object.entries(todas)) if (v) limpias[x] = v;
  const cfg = (S.rincon.config || []).find(x => x.id === "diarioTareas");
  render();
  await guardar([...baseInicial(), { coleccion: "config", id: "diarioTareas", nuevo: !cfg, datos: { hechas: limpias } }], hecha ? "Tarea del diario hecha" : "Tarea del diario pendiente");
}
const b64bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function descifrarMes(mes, clave){
  const r = await fetch(`rincon/diario/${mes}.json?t=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) throw new Error("No se encuentra el mes " + mes);
  const env = await r.json();
  const key = await crypto.subtle.importKey("raw", b64bytes(clave), "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64bytes(env.iv) }, key, b64bytes(env.ct));
  return JSON.parse(new TextDecoder().decode(pt)).entradas || [];
}
async function cargarDiario(clave){
  const r = await fetch(`rincon/diario/meses.json?t=${Date.now()}`, { cache: "no-store" });
  const meses = r.ok ? await r.json() : [];
  const todas = [];
  for (const m of meses) todas.push(...await descifrarMes(m, clave));
  return todas;
}
function pedirDiario(){
  const clave = claveDiario();
  if (!clave) { DZ = { estado: "sinclave", entradas: [], clave: "", error: "" }; return; }
  if (DZ.clave === clave && DZ.estado !== "inicial") return;
  DZ = { estado: "cargando", entradas: [], clave, error: "" };
  cargarDiario(clave).then(e => { if (DZ.clave !== clave) return; DZ.estado = "ok"; DZ.entradas = e; render(); })
    .catch(err => { console.error("Diario:", err); if (DZ.clave !== clave) return; DZ.estado = "error"; DZ.error = err && err.name === "OperationError" ? "clave" : "red"; render(); });
}
/** Contenido de una anotación: avisos, qué hicimos, deberes, próxima clase y progreso. */
function dzCuerpo(e){
  const av = dzLista(e.avisos);
  const sec = (t, body, cls, icono) => body ? `<div class="dz-card ${cls}"><h4>${ic(icono)}${t}</h4>${body}</div>` : "";
  const prog = [dzLista(e.domina).length ? `<div><h4>Ya domina</h4>${dzUl(e.domina)}</div>` : "", dzLista(e.errores).length ? `<div><h4>Errores que repite</h4>${dzUl(e.errores)}</div>` : "",
    e.evolucion ? `<div><h4>Evolución</h4><p>${esc(e.evolucion)}</p></div>` : "", dzLista(e.sugerencias).length ? `<div><h4>Para la próxima clase</h4>${dzUl(e.sugerencias)}</div>` : ""].join("");
  return `${av.length ? `<div class="dz-aviso">${dzUl(av)}</div>` : ""}
      ${e.sinNotas ? `<p class="muted">${esc(e.nota || "Esta clase no tenía Mis notas activado, así que no hay transcripción.")}</p>` : ""}
      <div class="dz-cols">${sec("Qué hicimos", dzUl(e.hecho), "hicimos", "book")}${sec("Deberes", dzUl(e.deberes), "deberes", "file")}${sec("Próxima clase", (e.proxima ? `<p>${esc(e.proxima)}</p>` : "") + (dzTareas(e).length ? `<ul class="dz-tareas" style="margin-top:8px">${dzTareas(e).map(x => dzTareaLi(x, false)).join("")}</ul>` : ""), "proxima", "cal")}</div>
      ${prog ? `<details class="dz-mas"><summary>Progreso y sugerencias</summary><div class="dz-cols dz-prog">${prog}</div></details>` : ""}`;
}
const dzPend = e => { const h = dzHechas(); return dzTareas(e).filter(x => !h[x.k]).length; };
const dzSub = e => e.sinNotas ? "Sin transcripción" : (dzLista(e.hecho).slice(0, 2).join(" · ") || "");
/** Anotación plegable (lista del buscador). */
function dzEntrada(e){
  const av = dzLista(e.avisos), pend = dzPend(e);
  return `<details class="dz-entry"><summary><time>${esc(e.hora || "—")}</time><b>${esc(e.alumno || "Alumno")}</b><small>${esc(dzSub(e))}</small><span class="dz-badges">${dzAcademia(e) ? chip(dzAcademia(e)) : ""}${av.length ? `<span class="badge urgent">⚠ ${av.length}</span>` : ""}${pend ? `<span class="badge">☐ ${pend}</span>` : ""}</span></summary>
    <div class="dz-body">${dzCuerpo(e)}</div></details>`;
}
/** Clase dentro de la semana o del mes: un botón que despliega el detalle. */
function dzClase(e, corto){
  const id = dzIdEntrada(e), sel = id === dzSel, av = dzLista(e.avisos).length, pend = dzPend(e);
  return `<button type="button" class="dz-clase${sel ? " sel" : ""}" data-dzsel="${esc(id)}" aria-expanded="${sel}" title="${esc((e.hora ? e.hora + " · " : "") + (e.alumno || "") + (dzSub(e) ? " · " + dzSub(e) : ""))}">
    <span class="dz-clase-l"><time>${esc(e.hora || "—")}</time><b>${esc(e.alumno || "Alumno")}</b>${av ? `<span class="dz-av" aria-label="${plural(av, "aviso", "avisos")}">⚠</span>` : ""}${pend ? `<span class="dz-pd" aria-label="${plural(pend, "tarea pendiente", "tareas pendientes")}">☐</span>` : ""}</span>
    ${corto ? "" : `<small>${esc(dzSub(e))}</small>`}</button>`;
}
/** Detalle desplegado de la clase elegida, a lo ancho de la semana. */
function dzDetalle(e){
  const ac = dzAcademia(e);
  return `<div class="dz-detalle" id="dzDetalle"><header><div><small>${esc(cap(dzLargo(e.fecha)))}${e.hora ? " · " + esc(e.hora) : ""}</small><h3>${esc(e.alumno || "Alumno")} ${ac ? chip(ac) : ""}</h3></div>
    <button class="btn sm" type="button" data-dzcerrar aria-label="Cerrar el detalle">Cerrar ✕</button></header><div class="dz-body">${dzCuerpo(e)}</div></div>`;
}
/** Semana de lunes a viernes (más sábado y domingo solo si hubo clase). */
function dzSemana(ini, rango, hoy){
  const dias = [0, 1, 2, 3, 4, 5, 6].map(i => dzSumar(ini, i)).filter((k, i) => i < 5 || rango.some(e => e.fecha === k));
  const sel = rango.find(e => dzIdEntrada(e) === dzSel);
  const cols = dias.map(k => { const l = rango.filter(e => e.fecha === k), d = parse(k);
    return `<div class="dz-col${k === hoy ? " hoy" : ""}"><h3><span>${cap(DZ_DIAS[d.getDay()])}</span><b>${d.getDate()} ${MN[d.getMonth()].slice(0, 3)}</b></h3>
      <div class="dz-col-l">${l.length ? l.map(e => dzClase(e, false)).join("") : `<p class="dz-vacio">Sin clases</p>`}</div></div>`; }).join("");
  return `<div class="dz-semana" style="--n:${dias.length}">${cols}${sel ? dzDetalle(sel) : ""}</div>`;
}
/** Calendario del mes: una fila por semana; el detalle se abre debajo de la semana de la clase. */
function dzMes(ini, rango, hoy){
  const fin = dzMesFin(ini), finde = rango.some(e => [0, 6].includes(parse(e.fecha).getDay()));
  const n = finde ? 7 : 5, sel = rango.find(e => dzIdEntrada(e) === dzSel);
  let html = DZ_DIAS.slice(1).concat("domingo").slice(0, n).map(d => `<div class="dz-mes-cab">${cap(d).slice(0, 3)}</div>`).join("");
  for (let lun = dzLunes(ini); lun <= fin; lun = dzSumar(lun, 7)) {
    for (let i = 0; i < n; i++) { const k = dzSumar(lun, i), fuera = k < ini || k > fin, l = fuera ? [] : rango.filter(e => e.fecha === k);
      html += `<div class="dz-celda${fuera ? " fuera" : ""}${k === hoy ? " hoy" : ""}"><span class="dz-num">${parse(k).getDate()}</span>${l.map(e => dzClase(e, true)).join("")}</div>`; }
    if (sel && sel.fecha >= lun && sel.fecha <= dzSumar(lun, 6)) html += dzDetalle(sel);
  }
  return `<div class="dz-mes" style="--n:${n}">${html}</div>`;
}
/** Buscador: las clases del alumno, por meses y días (lo más reciente primero). */
function dzBuscar(L){
  const q = dzNorm(dzBusca), res = L.filter(e => [e.alumno, e.usuarioZoom].some(x => dzNorm(x).includes(q))).sort((a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || "")));
  if (!res.length) return `<p class="empty">No hay clases en el diario de nadie que se llame «${esc(dzBusca)}».</p>`;
  const nombres = [...new Set(res.map(e => e.alumno || "Alumno"))].sort((a, b) => a.localeCompare(b, "es"));
  const meses = [...new Set(res.map(e => e.fecha.slice(0, 7)))];
  return `<p class="dz-stats">${plural(res.length, "clase", "clases")} de <b>${nombres.map(esc).join(", ")}</b> · ${plural(meses.length, "mes", "meses")}<button class="link" type="button" id="dzAbrir">Abrir todas</button></p>
    <section class="section dz-lista">${meses.map(m => { const lm = res.filter(e => e.fecha.startsWith(m)), dias = [...new Set(lm.map(e => e.fecha))];
      return `<div class="dz-buscames"><h2>${dzMesNombre(m + "-01")}<span>${plural(lm.length, "clase", "clases")}</span></h2>${dias.map(k => { const l = lm.filter(e => e.fecha === k).reverse();
        return `<div class="dz-dia"><h3>${cap(DZ_DIAS[parse(k).getDay()])} ${fechaCorta(k)}<span>${plural(l.length, "clase", "clases")}</span></h3>${l.map(e => dzEntrada(e)).join("")}</div>`; }).join("")}</div>`; }).join("")}</section>`;
}
/** Resumen agrupado por alumno: una tarjeta plegable con contadores; dentro, avisos y tareas, lo más reciente primero. */
function dzResumen(titulo, avisos, tareas){
  const hechas = dzHechas(), grupos = new Map();
  const g = n => { if (!grupos.has(n)) grupos.set(n, { n, av: [], ta: [], ult: "" }); return grupos.get(n); };
  avisos.forEach(x => g(x.e.alumno || "Alumno").av.push(x));
  tareas.forEach(x => g(x.e.alumno || "Alumno").ta.push(x));
  const desc = (a, b) => (b.e.fecha + (b.e.hora || "")).localeCompare(a.e.fecha + (a.e.hora || ""));
  let lista = [...grupos.values()].map(x => { x.av.sort(desc); x.ta.sort(desc); x.pend = x.ta.filter(t => !hechas[t.k]).length;
    x.ult = [...x.av, ...x.ta].map(t => t.e.fecha).sort().pop() || ""; return x; })
    .filter(x => x.av.length || x.pend || x.ta.length)
    .sort((a, b) => b.ult.localeCompare(a.ult) || a.n.localeCompare(b.n, "es"));
  const total = lista.length, q = dzNorm(dzResQ);
  if (q) lista = lista.filter(x => dzNorm(x.n).includes(q));
  const nAv = avisos.length, nPend = tareas.filter(t => !hechas[t.k]).length;
  const fila = (x, tarea) => tarea ? dzTareaLi(x, false).replace("<span>", `<span><time class="dz-r-f">${fechaCorta(x.e.fecha)}</time> `)
    : `<li><time class="dz-r-f">${fechaCorta(x.e.fecha)}</time> ${esc(x.t)}</li>`;
  const tarjeta = x => { const abierta = dzResAbiertos.has(x.n) || (q && lista.length === 1);
    return `<details class="dz-r-al" data-dzral="${esc(x.n)}"${abierta ? " open" : ""}><summary><b>${esc(x.n)}</b><span class="dz-r-ult">${x.ult ? "último: " + fechaCorta(x.ult) : ""}</span><span class="dz-badges">${x.av.length ? `<span class="badge urgent">⚠ ${plural(x.av.length, "aviso", "avisos")}</span>` : ""}${x.pend ? `<span class="badge">☐ ${plural(x.pend, "tarea", "tareas")}</span>` : ""}${!x.pend && x.ta.length ? `<span class="badge ok">✓ hechas</span>` : ""}</span></summary>
    <div class="dz-r-body">${x.av.length ? `<div class="dz-r-col"><h4 style="color:var(--urgent)">Avisos</h4><ul class="dz-r-avisos">${x.av.map(a => fila(a, false)).join("")}</ul></div>` : ""}${x.ta.length ? `<div class="dz-r-col"><h4 style="color:var(--burdeos)">Tareas</h4><ul class="dz-tareas">${x.ta.map(t => fila(t, true)).join("")}</ul></div>` : ""}</div></details>`; };
  const barra = `<div class="dz-r-barra"><label class="search dz-busca">${ic("search")}<input id="dzResQ" type="search" placeholder="Filtrar por alumno" value="${esc(dzResQ)}" aria-label="Filtrar el resumen por alumno"></label>
    <label class="dz-r-chk"><input type="checkbox" id="dzResHechas"${dzResHechas ? " checked" : ""}> Ver tareas hechas</label><button class="link" type="button" id="dzResAbrir">${lista.length && lista.every(x => dzResAbiertos.has(x.n)) ? "Cerrar todos" : "Abrir todos"}</button></div>`;
  return `<section class="section dz-resumen"><header><h2>${titulo}</h2><p class="dz-stats"><span>${plural(total, "alumno", "alumnos")}</span> · <span style="color:var(--urgent)">${plural(nAv, "aviso", "avisos")}</span> · <span style="color:var(--terracota)">${plural(nPend, "tarea pendiente", "tareas pendientes")}</span></p></header>
    ${total ? barra + (lista.length ? `<div class="dz-r-lista">${lista.map(tarjeta).join("")}</div>` : `<p class="empty">Nadie se llama «${esc(dzResQ)}» en este resumen.</p>`) : `<p class="muted">Ni avisos ni tareas pendientes. ¡Todo al día!</p>`}
    <p class="muted" style="font-size:.78rem;margin-top:8px">Los avisos son de este periodo; las tareas pendientes, de cualquier día. Márcalas cuando las hagas.</p></section>`;
}
function vDiario(){
  pedirDiario();
  const intro = "Lo que Claude anota cada noche a las 21:40 a partir de tus clases en Zoom con Mis notas activado: qué hicisteis, deberes, próxima clase, avisos importantes y progreso de cada alumno.";
  const seg = `<div class="seg dz-seg" role="group" aria-label="Ver el diario por semana o por mes">${[["semana", "Semana"], ["mes", "Mes"]].map(([v, l]) => `<button type="button" data-dzmodo="${v}" aria-pressed="${!dzBusca && dzModo === v}">${l}</button>`).join("")}</div>`;
  const cab = head("Mi espacio de profe", "Diario", intro, `<div class="headside">${acSeg()}</div>`, "var(--burdeos)");
  const formClave = (txt) => `<div class="emptybox"><h2>Activa tu diario</h2><p>${txt}</p>
    <form id="dzClaveForm" class="dz-clave"><input id="dzClave" type="password" autocomplete="off" placeholder="Pega aquí la clave del diario" aria-label="Clave del diario"><button class="btn primary" type="submit">Guardar clave</button></form><p class="err" id="dzErr" hidden></p></div>`;
  if (DZ.estado === "sinclave") return cab + (puedeEscribir() ? formClave("Las notas de tus alumnos se guardan cifradas, porque GitHub es público. Pega la clave del diario que te dio Claude: se guarda en tu cuenta y solo hace falta hacerlo una vez.") : `<p class="empty">El diario no está disponible en esta vista.</p>`);
  if (DZ.estado === "error") return cab + (DZ.error === "clave" ? formClave("La clave guardada no abre el diario. Pega la clave correcta.") : `<p class="empty">No se ha podido cargar el diario. Revisa tu conexión y recarga la página.</p>`);
  if (DZ.estado !== "ok") return cab + `<p class="empty">Cargando el diario…</p>`;
  const hoy = dzIso(new Date());
  /* El diario sale solo del calendario de Irene: lo que no se asocia a ninguna ficha cuenta como Irene. */
  const todasDZ = DZ.entradas, L = todasDZ.filter(e => pasaFiltro(dzAcademia(e) || "spanish-with-irene")).sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || "")));
  const sinAc = 0;
  if (!dzFecha) { const pas = L.filter(e => e.fecha <= hoy); dzFecha = pas.length ? pas[pas.length - 1].fecha : hoy; }
  const sem = dzModo === "semana", ini = sem ? dzLunes(dzFecha) : dzMesIni(dzFecha), fin = sem ? dzSumar(ini, 6) : dzMesFin(ini);
  const etiqueta = sem ? `Semana del ${fechaCorta(ini)} al ${fechaCorta(dzSumar(ini, 4))}` : dzMesNombre(ini);
  const buscador = `<label class="search dz-busca">${ic("search")}<input id="dzq" type="search" placeholder="Buscar un alumno" value="${esc(dzBusca)}" aria-label="Buscar las clases de un alumno"></label>`;
  const nav = `<div class="dz-nav">${seg}${buscador}${dzBusca ? `<button class="btn sm" type="button" data-dzlimpiar>Volver al calendario</button>` : `<span class="dz-nav-fecha"><button class="btn sm" type="button" data-dzpaso="-1" aria-label="${sem ? "Semana anterior" : "Mes anterior"}">‹</button><span class="dz-etq"><small>${sem ? "Lunes a viernes" : "Vista mensual"}</small><b>${esc(etiqueta)}</b></span><button class="btn sm" type="button" data-dzpaso="1" aria-label="${sem ? "Semana siguiente" : "Mes siguiente"}">›</button><button class="btn sm" type="button" data-dzhoy>${sem ? "Esta semana" : "Este mes"}</button></span>`}</div>`;
  if (!L.length) return cab + nav + `<p class="empty">${todasDZ.length ? "No hay anotaciones de alumnos de esta academia." : "Todavía no hay anotaciones. La primera llegará esta noche a las 21:40, después de tus clases."}</p>`;
  if (dzBusca.trim()) return cab + nav + dzBuscar(L);
  const rango = L.filter(e => e.fecha >= ini && e.fecha <= fin);
  const avisos = rango.flatMap(e => dzLista(e.avisos).map(t => ({ t, e }))), hechas = dzHechas(), pendientes = L.flatMap(dzTareas).filter(x => !hechas[x.k]);
  const ledger = `<p class="dz-stats">${plural(rango.length, "clase", "clases")} · ${plural(new Set(rango.map(e => e.alumno)).size, "alumno", "alumnos")} · <span style="color:var(--urgent)">${plural(avisos.length, "aviso", "avisos")}</span> · <span style="color:var(--terracota)">${plural(pendientes.length, "tarea pendiente", "tareas pendientes")}</span><span class="muted" style="margin-left:auto">Pulsa una clase para ver el detalle.</span></p>${sinAc ? `<p class="muted" style="font-size:.78rem;margin:0">${plural(sinAc, "anotación no se ha podido asociar", "anotaciones no se han podido asociar")} a ninguna ficha de alumno, así que solo salen en «Todas».</p>` : ""}`;
  const todasT = L.flatMap(dzTareas);
  const resumen = dzResumen(sem ? "Resumen de la semana" : "Resumen del mes", avisos, dzResHechas ? todasT : pendientes);
  return cab + nav + ledger + `<section class="section dz-cal">${sem ? dzSemana(ini, rango, hoy) : dzMes(ini, rango, hoy)}</section>` + resumen;
}
function conectarDiario(v){
  v.querySelectorAll("[data-dzmodo]").forEach(b => b.onclick = () => { dzModo = b.dataset.dzmodo; dzBusca = ""; try { localStorage.setItem("rincon-dzmodo", dzModo); } catch (e) {} render(); });
  v.querySelectorAll("[data-dzpaso]").forEach(b => b.onclick = () => { const n = Number(b.dataset.dzpaso); dzFecha = dzModo === "semana" ? dzSumar(dzFecha, 7 * n) : dzMesIni(dzFecha, n); dzSel = ""; render(); });
  const h = v.querySelector("[data-dzhoy]"); if (h) h.onclick = () => { dzFecha = dzIso(new Date()); dzSel = ""; render(); };
  v.querySelectorAll("[data-dzsel]").forEach(b => b.onclick = () => {
    dzSel = dzSel === b.dataset.dzsel ? "" : b.dataset.dzsel; render();
    const d = $("#dzDetalle"); if (d) d.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  const ce = v.querySelector("[data-dzcerrar]"); if (ce) ce.onclick = () => { dzSel = ""; render(); };
  const q = v.querySelector("#dzq");
  if (q) {
    q.oninput = () => { dzBusca = q.value; const p = q.selectionStart; render(); const n = $("#dzq"); if (n) { n.focus(); n.setSelectionRange(p, p); } };
    q.onkeydown = e => { if (e.key === "Escape" && dzBusca) { dzBusca = ""; render(); const n = $("#dzq"); if (n) n.focus(); } };
  }
  const lim = v.querySelector("[data-dzlimpiar]"); if (lim) lim.onclick = () => { dzBusca = ""; render(); };
  const ab = v.querySelector("#dzAbrir"); if (ab) ab.onclick = () => { const ds = [...v.querySelectorAll(".dz-entry")], abrir = ds.some(d => !d.open); ds.forEach(d => d.open = abrir); ab.textContent = abrir ? "Cerrar todas" : "Abrir todas"; };
  v.querySelectorAll("[data-dztarea]").forEach(c => c.onchange = () => marcarTarea(c.dataset.dztarea, c.checked));
  v.querySelectorAll("[data-dzral]").forEach(d => d.ontoggle = () => { d.open ? dzResAbiertos.add(d.dataset.dzral) : dzResAbiertos.delete(d.dataset.dzral); });
  const rq = v.querySelector("#dzResQ");
  if (rq) rq.oninput = () => { dzResQ = rq.value; const p = rq.selectionStart; render(); const n = $("#dzResQ"); if (n) { n.focus(); n.setSelectionRange(p, p); } };
  const rh = v.querySelector("#dzResHechas"); if (rh) rh.onchange = () => { dzResHechas = rh.checked; render(); };
  const ra = v.querySelector("#dzResAbrir"); if (ra) ra.onclick = () => { const ds = [...v.querySelectorAll(".dz-r-al")], abrir = ds.some(d => !d.open); ds.forEach(d => { d.open = abrir; abrir ? dzResAbiertos.add(d.dataset.dzral) : dzResAbiertos.delete(d.dataset.dzral); }); ra.textContent = abrir ? "Cerrar todos" : "Abrir todos"; };
  const f = v.querySelector("#dzClaveForm");
  if (f) f.onsubmit = async ev => {
    ev.preventDefault();
    const clave = v.querySelector("#dzClave").value.trim(), err = v.querySelector("#dzErr"), fail = t => { err.textContent = t; err.hidden = false; };
    if (!clave) return fail("Pega la clave.");
    try { await cargarDiario(clave); } catch (e) { return fail(e && e.name === "OperationError" ? "Esa clave no abre el diario. Revisa que la has copiado entera." : "No se ha podido comprobar la clave. Revisa tu conexión."); }
    const cfg = (S.rincon.config || []).find(x => x.id === "diario");
    DZ = { estado: "inicial", entradas: [], clave: "", error: "" };
    guardar([...baseInicial(), { coleccion: "config", id: "diario", nuevo: !cfg, datos: { clave } }], "Clave del diario", "Diario activado.");
  };
}

function vVincular(){
  const m = modelo();
  const lista = m.sinVincular.filter(x => pasaFiltro(x.academiaId)).map(x => {
    const evs = x.eventos.map(id => m.eventos.find(e => e.id === id)).filter(Boolean).sort((a, b) => a.date < b.date ? -1 : 1);
    const hoy = dayKey(new Date());
    return { ...x, total: evs.length, dadas: evs.filter(e => e.date <= hoy).length, primera: evs[0]?.date, ultima: [...evs].reverse().find(e => e.date <= hoy)?.date, proxima: evs.find(e => e.date > hoy)?.date };
  }).sort((a, b) => (b.ultima || "") < (a.ultima || "") ? -1 : 1);
  return `${aviso()}
  ${head("Mi espacio de profe", "Nombres sin vincular", "Nombres que aparecen en los títulos de tus clases de LSI e Irene y que todavía no corresponden a ninguna ficha. Mientras estén aquí no descuentan de ningún pack.", acSeg(), "var(--burdeos)")}
  ${lista.length ? `<div class="twrap"><table><thead><tr><th>Nombre en la agenda</th><th>Academia</th><th class="n">Clases</th><th>Primera</th><th>Última</th><th>Próxima</th><th></th></tr></thead>
    <tbody>${lista.map(x => `<tr class="static"><td><span class="name">${esc(x.texto)}</span></td><td>${chip(x.academiaId)}</td><td class="n">${x.dadas}${x.total > x.dadas ? `<small>+${x.total - x.dadas} previstas</small>` : ""}</td>
      <td>${x.primera ? fechaCorta(x.primera) : "—"}</td><td>${x.ultima ? fechaCorta(x.ultima) : "—"}</td><td>${x.proxima ? fechaCorta(x.proxima) : "—"}</td>
      <td style="white-space:nowrap">${puedeEscribir() ? (sugerirNombres(x.texto).length >= 2
        ? `<button class="btn sm" type="button" data-separar="${esc(x.aliasId)}">Separar en ${sugerirNombres(x.texto).length} alumnos</button> <button class="btn sm ghost" type="button" data-crear="${esc(x.aliasId)}">Es una sola persona</button>`
        : `<button class="btn sm" type="button" data-crear="${esc(x.aliasId)}">Crear ficha</button> <button class="btn sm ghost" type="button" data-vincular="${esc(x.aliasId)}">Vincular</button>`) : `<span class="muted" style="font-size:.8rem">Falta publicar las reglas</span>`}</td></tr>`).join("")}</tbody></table></div>
    <p class="note"><b>Crear ficha</b> si es un alumno nuevo. <b>Vincular</b> si es otra forma de escribir a alguien que ya tiene ficha, por ejemplo «Ana G.» y «Ana García». <b>Separar</b> cuando el título lleva a dos personas, como «Alex- Joe»: cada una tiene su ficha individual.</p>`
    : `<p class="empty">Todos los nombres de la agenda están vinculados a una ficha.</p>`}`;
}

let mesHist = mesKey(new Date());
function vHistorial(){
  const m = modelo();
  const ses = m.sesiones.filter(s => s.ev.date.slice(0, 7) === mesHist && pasaFiltro(s.academiaId)).reverse();
  return `${aviso()}
  ${head("Mi espacio de profe", "Historial de clases", "Tus clases de LSI e Irene leídas de la agenda, de la más reciente a la más antigua.", acSeg(), "var(--burdeos)")}
  <div class="tools"><div class="monthnav"><button class="iconbtn" type="button" data-mes="-1" aria-label="Mes anterior">${ic("left")}</button><b>${cap(mesNombre(mesHist))}</b><button class="iconbtn" type="button" data-mes="1" aria-label="Mes siguiente">${ic("right")}</button></div>
    <span class="muted" style="font-size:.85rem">${plural(ses.filter(s => s.pasada).length, "clase dada", "clases dadas")}${ses.some(s => !s.pasada) ? ` · ${ses.filter(s => !s.pasada).length} previstas` : ""}</span></div>
  ${ses.length ? `<div class="twrap"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Academia</th><th>Alumnos</th><th>Modalidad</th><th class="n">Duración</th><th>Estado</th></tr></thead>
    <tbody>${ses.map(s => { const reg = m.datos.registros.get(s.ev.id);
      return `<tr data-clase="${esc(s.ev.id)}" tabindex="0"><td>${fechaCorta(s.ev.date)}</td><td class="num">${esc(s.ev.start)}–${esc(s.ev.end)}</td><td>${chip(s.academiaId)}</td><td>${nombresSesion(s)}${reg && reg.contenido ? `<small>${esc(reg.contenido)}</small>` : ""}${avisoAusencia(s)}</td>
      <td>${cap(s.p.modalidad)}</td><td class="n">${duracion(s.ev)} min</td><td>${estadoSesion(s)}</td></tr>`; }).join("")}</tbody></table></div>
    <p class="note">Pulsa una clase para marcar cancelaciones o recuperaciones y apuntar el contenido trabajado. Si no marcas nada, una clase pasada cuenta como impartida.</p>`
    : `<p class="empty">No hay clases de LSI ni de Irene en ${mesNombre(mesHist)}.</p>`}`;
}

function vCalendario(){
  const m = modelo(), hoy = dayKey(new Date());
  const prox = m.sesiones.filter(s => s.ev.date >= hoy && pasaFiltroPriv(s.academiaId)).slice(0, 8);
  const ignorados = tiposAgenda().filter(t => !academias().some(a => a.tiposAgenda.includes(t.id)));
  return `${aviso()}
  ${head("General", "Calendario", "Tu agenda sigue siendo el único sitio donde apuntas las clases. Mi rincón de profe las lee en tiempo real y no crea un calendario nuevo.")}
  <div class="cols">
    <section class="section"><header><h2>Próximas clases</h2></header>
      ${prox.length ? `<ul class="today">${prox.map(s => `<li><time>${s.ev.date === hoy ? esc(s.ev.start) : fechaCorta(s.ev.date)}</time><div><b>${esc(s.ev.title)}</b><small>${s.ev.date === hoy ? "Hoy" : esc(s.ev.start)} · ${duracion(s.ev)} min</small></div>${chip(s.academiaId)}</li>`).join("")}</ul>` : `<p class="empty">No hay clases próximas de LSI ni de Irene.</p>`}</section>
    <section class="section"><header><h2>Qué se lee de la agenda</h2></header>
      <ul class="alerts">
        ${academias().filter(a => pasaFiltroPriv(a.id)).map(a => `<li><span class="dot info"></span><div><b>${esc(a.tiposAgenda.map(id => tiposAgenda().find(t => t.id === id)?.label || id).join(", ") || "Sin tipo")}</b><small>${esc(a.nombre)} · fecha, hora, duración y título</small></div><span></span></li>`).join("")}
        <li><span class="dot"></span><div><b>${esc(ignorados.map(t => t.label).join(", ") || "Ningún otro tipo")}</b><small>Se ignoran por completo</small></div><span></span></li>
        <li><span class="dot coord"></span><div><b>Nada se escribe en la agenda</b><small>Asistencias y cancelaciones se guardarán aparte</small></div><span></span></li>
      </ul></section>
  </div>`;
}

function vTipos(){
  const ac = academias(), tipos = tiposAgenda(), m = modelo();
  const usoTipo = id => (S.agenda || []).filter(i => i.kind === "event" && i.type === id && !i.example).length;
  return `${aviso()}
  ${head("Configuración", "Tipos de clase", "Qué tipos de tu agenda corresponden a cada academia. Todos los demás se ignoran.")}
  <div class="twrap"><table><thead><tr><th>Tipo en tu agenda</th><th class="n">Clases</th><th>Se usa en Mi rincón de profe como</th></tr></thead>
    <tbody>${tipos.filter(t => { const a = ac.find(x => x.tiposAgenda.includes(t.id)); return !modoPrivado || (a && a.id === "spanish-with-irene"); }).map(t => { const a = ac.find(x => x.tiposAgenda.includes(t.id));
      return `<tr class="static"><td><span class="swatch" style="background:${/^#[0-9a-f]{6}$/i.test(t.color || "") ? t.color : "#6b7392"}"></span>${esc(t.label)}</td><td class="n">${usoTipo(t.id)}</td><td>${a ? chip(a.id) + " " + esc(a.nombre) : '<span class="muted">Se ignora</span>'}</td></tr>`; }).join("")}</tbody></table></div>
  ${ac.some(a => a.detectado) ? `<p class="note">${ac.every(a => a.tiposAgenda.length) ? "Detectado automáticamente por el nombre del tipo. Al confirmarlo queda guardado por su identificador, así que renombrar el tipo en la agenda no romperá nada. También se guardan las tarifas y los avisos de 3 y 1 clases." : "No encuentro alguno de los tipos. Revisa que en tu agenda se llamen «Clases (LSI)» y «Clases (Irene)»."}</p>
    ${puedeEscribir() && ac.every(a => a.tiposAgenda.length) ? `<button class="btn primary" type="button" id="confirmarTipos" style="align-self:flex-start">Confirmar y guardar la configuración</button>` : ""}`
    : `<p class="note">Configuración guardada. Renombrar estos tipos en la agenda no rompe nada; borrarlos sí, porque la agenda pasaría sus clases a otro tipo.</p>`}
  <p class="muted" style="font-size:.85rem">${plural(m.eventos.filter(e => pasaFiltroPriv(academiaDeEvento(e, academias()))).length, "clase", "clases")} de ${modoPrivado ? "Spanish with Irene" : "LSI e Irene"} leídas de la agenda en total.</p>`;
}

function vAcademias(){
  return `${aviso()}
  ${head("Configuración", "Academias", "Lo que acordamos en la arquitectura. Las tarifas se guardarán en el siguiente paso.")}
  <div class="acad">
    <article><h2 style="color:var(--burdeos)">Spanish with Irene</h2>
      <dl><dt>Tipo en la agenda</dt><dd>Clases (Irene)</dd><dt>Espacios</dt><dd>Mi espacio de profe y Jefa de estudios</dd><dt>Packs habituales</dt><dd>24 y 36 clases</dd><dt>Facturación</dt><dd>A principio de mes, por clase dada</dd></dl>
      <table class="rate"><thead><tr><th>Lo que cobro</th><th class="n">Clases 1–12</th><th class="n">Desde la 13</th></tr></thead>
        <tbody><tr><td>Individual</td><td class="n">17 €</td><td class="n">19 €</td></tr><tr><td>Pareja (clase entera)</td><td class="n">21 €</td><td class="n">23 €</td></tr></tbody></table>
      <p class="muted" style="font-size:.82rem">El contador de tarifa es acumulado por alumno. En pareja, si uno ya pasó de 12, se cobran 23 €.</p></article>
    ${modoPrivado ? "" : `<article class="lsi"><h2 style="color:var(--oliva)">LSI Karmele</h2>
      <dl><dt>Tipo en la agenda</dt><dd>Clases (LSI)</dd><dt>Espacios</dt><dd>Mi espacio de profe</dd><dt>Packs habituales</dt><dd>10 clases</dd><dt>Facturación</dt><dd>A principio de mes</dd></dl>
      <table class="rate"><thead><tr><th>Lo que cobro</th><th class="n">Importe</th><th>Cuándo</th></tr></thead>
        <tbody><tr><td>Pack adultos (10)</td><td class="n">180 €</td><td>Mes de compra</td></tr><tr><td>Pack apoyo (10)</td><td class="n">190 €</td><td>Mes de compra</td></tr><tr><td>Clase suelta 60 min</td><td class="n">19 €</td><td>Mes de la clase</td></tr><tr><td>Clase suelta 45 min</td><td class="n">15 €</td><td>Mes de la clase</td></tr></tbody></table></article>`}
  </div>`;
}

function vPacks(){
  const m = modelo(), mios = new Set(misAlumnos().map(a => a.id));
  const st = [...m.porAlumno.values()].filter(x => mios.has(x.alumno.id) && pasaFiltro(x.alumno.academiaId) && x.alumno.estado !== "finalizado");
  const conPack = st.filter(x => x.alumno.modoPago !== "por_clase");
  const atencion = conPack.filter(x => x.pendienteRenovar || (x.actual && ["renovar", "urgente"].includes(x.actual.estado)))
    .sort((a, b) => (a.pendienteRenovar ? 0 : a.actual.restantes) - (b.pendienteRenovar ? 0 : b.actual.restantes));
  const enCurso = conPack.filter(x => !atencion.includes(x) && x.actual && x.actual.estado === "activo").sort((a, b) => a.actual.restantes - b.actual.restantes);
  const pendientes = conPack.flatMap(x => x.packs.filter(e => e.estado === "pendiente").map(e => ({ x, e })));
  const sinPack = conPack.filter(x => !x.packs.some(e => !e.anulado) || x.sinPack.length);
  const fila = (x, e) => `<button class="packrow" type="button" data-fichapk="${x.alumno.id}">
      <span><b class="name${resaltado(x.alumno.id)}">${esc(nombreCompleto(x.alumno))}</b><br><small class="muted">${esc(e.pack.nombre || "Pack")} · ${chip(x.alumno.academiaId)}</small></span>
      ${ticksPack(e, x.alumno.academiaId)}
      <span class="when muted" style="font-size:.8rem">Compra<br>${e.pack.fechaCompraDesconocida ? "—" : fechaCorta(e.pack.fechaCompra)}</span>
      <span class="rest"${e.estado === "renovar" ? ' style="color:var(--terracota)"' : ["urgente", "terminado"].includes(e.estado) ? ' style="color:var(--urgent)"' : ""}>${e.restantes}<small>${e.estado === "terminado" ? "terminado" : e.estado === "pendiente" ? "sin empezar" : e.restantes === 1 ? "clase restante" : "restantes"}</small></span></button>`;
  const grupo = (t, html, n, vacio) => `<section class="section"><header><h2>${t}</h2><span class="muted" style="font-size:.8rem">${n}</span></header>${n ? `<div class="packrows">${html}</div>` : `<p class="empty">${vacio}</p>`}</section>`;
  const u = (m.datos.config && m.datos.config.umbrales) || m.umbral;
  return `${aviso()}
  ${head("Mi espacio de profe", "Packs y renovaciones", `Cada marca es una clase. Aviso de renovación con ${u.renovacion} clases restantes y urgente con ${u.urgente}; se cambia en <a href="#conf-preferencias">Preferencias</a>.`, acSeg(), "var(--burdeos)")}
  ${grupo("Necesitan atención", atencion.map(x => fila(x, x.pendienteRenovar ? x.packs.filter(e => !e.anulado).slice(-1)[0] : x.actual)).join(""), atencion.length, "Ningún pack está a punto de terminar.")}
  ${grupo("En curso", enCurso.map(x => fila(x, x.actual)).join(""), enCurso.length, conPack.length ? "No hay packs en curso." : "Todavía no hay packs. Créalos desde la ficha de cada alumno, en la pestaña Packs.")}
  ${pendientes.length ? grupo("Renovaciones pendientes de empezar", pendientes.map(({ x, e }) => fila(x, e)).join(""), pendientes.length, "") : ""}
  ${sinPack.length ? `<section class="section"><header><h2>Sin pack</h2><span class="muted" style="font-size:.8rem">${sinPack.length}</span></header><ul class="alerts">${sinPack.map(x => `<li><span class="dot urgent"></span><div><b>${esc(nombreCompleto(x.alumno))}</b><small>${x.sinPack.length ? plural(x.sinPack.length, "clase dada sin pack", "clases dadas sin pack") : "Paga con pack pero no tiene ninguno"}</small></div><button class="link" type="button" data-fichapk="${x.alumno.id}">Crear pack</button></li>`).join("")}</ul></section>` : ""}`;
}

function vPreferencias(){
  const cfg = (S.rincon.config || []).find(c => c.id === "general"), u = Object.assign({ renovacion: 3, urgente: 1 }, cfg && cfg.umbrales);
  return `${aviso()}
  ${head("Configuración", "Preferencias", "Cuándo avisar de que un pack se termina.")}
  <form id="prefs" class="fgrid" style="max-width:520px" novalidate>
    <label class="field">Aviso de renovación con<input id="u_ren" type="number" min="1" step="1" value="${u.renovacion}"><span class="muted">clases restantes o menos</span></label>
    <label class="field">Aviso urgente con<input id="u_urg" type="number" min="0" step="1" value="${u.urgente}"><span class="muted">clases restantes o menos</span></label>
    <label class="field">Nombre en amarillo con<input id="u_ama" type="number" min="1" step="1" value="${coloresAviso().amarillo}"><span class="muted">clases restantes o menos · <span class="name resaltar amarillo">Así</span></span></label>
    <label class="field">Nombre en rojo con<input id="u_rojo" type="number" min="0" step="1" value="${coloresAviso().rojo}"><span class="muted">clases restantes o menos · <span class="name resaltar rojo">Así</span></span></label>
    <p class="err full" id="f_err" hidden></p>
    ${puedeEscribir() ? `<div class="full"><button class="btn primary" type="submit">Guardar</button></div>` : ""}
  </form>
  <p class="note">Con 0 clases restantes el pack se da por terminado y el alumno queda pendiente de renovar hasta que renueve o marques «No renueva».</p>`;
}

let mesFactura = sumarMes(mesKey(new Date()), -1), acFactura = "spanish-with-irene";
function datosFactura(){
  const m = modelo(), f = factura(m, m.datos, acFactura, mesFactura);
  const avisos = f.avisos.map(a => a.texto);
  // Lo que se queda fuera: clases con nombres sin vincular y (en LSI) clases sin pack
  const sinV = m.sesiones.filter(s => s.academiaId === acFactura && s.pasada && s.ev.date.slice(0, 7) === mesFactura && s.p.sinVincular.length);
  if (sinV.length) avisos.unshift(`${plural(sinV.length, "clase tiene", "clases tienen")} nombres sin vincular y no ${sinV.length === 1 ? "está" : "están"} en la factura: ${[...new Set(sinV.flatMap(s => s.p.sinVincular))].map(n => "«" + n + "»").join(", ")}.`);
  if (acFactura === "lsi-karmele") {
    const sp = m.consumos.filter(c => c.academiaId === acFactura && c.sinPack && c.fecha.slice(0, 7) === mesFactura);
    if (sp.length) avisos.push(`${plural(sp.length, "clase sin pack no se ha facturado", "clases sin pack no se han facturado")}. Revisa los packs en «Packs y renovaciones».`);
  }
  return { ...f, avisos: [...new Set(avisos)] };
}
const euros = n => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
function vFactura(){
  if (modoPrivado) acFactura = "spanish-with-irene";
  const f = datosFactura(), irene = acFactura === "spanish-with-irene";
  const m0 = modelo();
  const porPersona = new Map();
  for (const l of f.lineas) { const k = l.detalle.replace(/ \(\d+\.ª\)/g, ""); const x = porPersona.get(k) || { n: 0, total: 0 }; x.n++; x.total += l.importe; porPersona.set(k, x); }
  // Spanish with Irene: una fila por alumno con sus clases individuales y en pareja del mes
  const porAlumno = new Map();
  if (irene) for (const l of f.lineas) for (const id of l.alumnoIds || []) {
    const x = porAlumno.get(id) || { nombre: (a => a ? nombreCompleto(a) : "?")(m0.datos.alumnos.find(a => a.id === id)), ind: 0, par: 0 };
    if (l.concepto === "Clase en pareja") x.par++; else x.ind++;
    porAlumno.set(id, x);
  }
  // Spanish with Irene: detalle agrupado por alumno (individual) o pareja, y por tramo
  const tramoTxt = t => t === "1–12" ? "1–12" : "13 en adelante";
  const grupoIrene = (titulo, concepto) => {
    const g = new Map();
    for (const l of f.lineas) if (l.concepto === concepto) {
      const quien = l.detalle.replace(/ \(\d+\.ª\)/g, "");
      const x = g.get(quien) || { quien, tramos: new Map(), n: 0, total: 0 }; x.n++; x.total += l.importe;
      const tk = l.tramo + "|" + l.importe, t = x.tramos.get(tk) || { tramo: l.tramo, precio: l.importe, n: 0 }; t.n++; x.tramos.set(tk, t);
      g.set(quien, x);
    }
    if (!g.size) return "";
    const filas = [...g.values()].sort((a, b) => a.quien.localeCompare(b.quien, "es"));
    const ts = x => [...x.tramos.values()].sort((a, b) => parseInt(a.tramo, 10) - parseInt(b.tramo, 10) || a.precio - b.precio);
    const tramoCol = x => [...new Set(ts(x).map(t => tramoTxt(t.tramo)))].join(" y ");
    const precioCol = x => { const t = ts(x); return t.length === 1 ? euros(t[0].precio) : t.map(y => `${y.n} × ${euros(y.precio)}`).join(" + "); };
    const n = filas.reduce((t, x) => t + x.n, 0), tot = filas.reduce((t, x) => t + x.total, 0);
    return `<tr class="static grp"><td colspan="5"><b>${titulo}</b></td></tr>
      ${filas.map(x => `<tr class="static"><td>${esc(x.quien)}</td><td>${tramoCol(x)}</td><td class="n">${x.n}</td><td class="n muted">${precioCol(x)}</td><td class="n"><b>${euros(x.total)}</b></td></tr>`).join("")}
      <tr class="static"><td colspan="2" class="muted">Subtotal ${titulo.toLowerCase()}</td><td class="n muted">${n}</td><td></td><td class="n">${euros(tot)}</td></tr>`;
  };
  const ind = f.lineas.filter(l => l.concepto === "Clase individual").length, par = f.lineas.filter(l => l.concepto === "Clase en pareja").length;
  const packsL = f.lineas.filter(l => l.packId), sueltas = f.lineas.filter(l => !l.packId);
  return `${aviso()}
  ${head("Mi espacio de profe", "Factura del mes", irene ? "Las clases dadas en el mes, a 17/19 € individual y 21/23 € en pareja según el número de clases de cada alumno." : "Los packs comprados en el mes y las clases sueltas dadas en el mes.", `<div class="seg" role="group" aria-label="Academia">
    <button type="button" data-fac="spanish-with-irene" aria-pressed="${irene}">Spanish with Irene</button>${modoPrivado ? "" : `<button type="button" data-fac="lsi-karmele" aria-pressed="${!irene}">LSI Karmele</button>`}</div>`, "var(--burdeos)")}
  <div class="tools"><div class="monthnav"><button class="iconbtn" type="button" data-mesf="-1" aria-label="Mes anterior">${ic("left")}</button><b>${cap(mesNombre(mesFactura))}</b><button class="iconbtn" type="button" data-mesf="1" aria-label="Mes siguiente">${ic("right")}</button></div>
    ${f.lineas.length ? `<button class="btn" type="button" id="csv">Descargar CSV</button>` : ""}</div>
  <div class="ledger">
    <div><span class="v">${euros(f.total)}</span><span class="l">Total de ${esc(mesNombre(mesFactura))}</span></div>
    ${irene ? `<div><span class="v">${ind}</span><span class="l">Clases individuales</span></div><div><span class="v">${par}</span><span class="l">Clases en pareja</span></div>`
      : `<div><span class="v">${packsL.length}</span><span class="l">Packs comprados</span></div><div><span class="v">${sueltas.length}</span><span class="l">Clases sueltas</span></div>`}
    <div><span class="v">${irene ? porAlumno.size : porPersona.size}</span><span class="l">Alumnos</span></div>
  </div>
  ${f.avisos.length ? `<ul class="alerts">${f.avisos.map(t => `<li><span class="dot urgent"></span><div><b>${esc(t)}</b></div><span></span></li>`).join("")}</ul>` : ""}
  ${f.lineas.length ? `<div class="cols">
    ${irene ? `<section class="section"><header><h2>Detalle</h2><span class="muted" style="font-size:.8rem">${plural(f.lineas.length, "clase", "clases")}</span></header>
      <div class="twrap"><table class="fac"><thead><tr><th>Alumno o pareja</th><th>Tramo</th><th class="n">Clases</th><th class="n">Precio</th><th class="n">Importe</th></tr></thead>
      <tbody>${grupoIrene("Individual", "Clase individual")}${grupoIrene("En pareja", "Clase en pareja")}</tbody>
      <tfoot><tr><td colspan="2"><b>Total</b></td><td class="n"><b>${f.lineas.length}</b></td><td></td><td class="n"><b>${euros(f.total)}</b></td></tr></tfoot></table></div></section>` : `
    <section class="section"><header><h2>Detalle</h2><span class="muted" style="font-size:.8rem">${plural(f.lineas.length, "línea", "líneas")}</span></header>
      <div class="twrap"><table class="fac"><thead><tr><th>Fecha</th><th>Concepto</th><th>${irene ? "Alumno (n.º de clase)" : "Alumno"}</th>${irene ? "<th>Tramo</th>" : ""}<th class="n">Importe</th></tr></thead>
      <tbody>${f.lineas.map(l => `<tr class="static"><td>${fechaCorta(l.fecha)}</td><td>${esc(l.concepto)}</td><td>${esc(l.detalle)}</td>${irene ? `<td>${l.tramo === "1–12" ? "1–12" : "13 en adelante"}</td>` : ""}<td class="n">${euros(l.importe)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td colspan="${irene ? 4 : 3}"><b>Total</b></td><td class="n"><b>${euros(f.total)}</b></td></tr></tfoot></table></div></section>`}
    ${irene ? `<div>
    <section class="section"><header><h2>Clases por alumno</h2><span class="muted" style="font-size:.8rem">${plural(porAlumno.size, "alumno", "alumnos")}</span></header>
      <div class="twrap" style="border-top:0"><table class="fac" style="min-width:0"><thead><tr><th>Alumno</th><th class="n">Individual</th><th class="n">En pareja</th><th class="n">Total</th></tr></thead>
      <tbody>${[...porAlumno.values()].sort((a, b) => (b.ind + b.par) - (a.ind + a.par) || a.nombre.localeCompare(b.nombre, "es")).map(x => `<tr class="static"><td>${esc(x.nombre)}</td><td class="n">${x.ind}</td><td class="n">${x.par}</td><td class="n"><b>${x.ind + x.par}</b></td></tr>`).join("")}</tbody></table></div>
      <p class="muted" style="font-size:.78rem;margin:.6rem 0 0">Cada clase en pareja cuenta para los dos alumnos, pero se factura una sola vez.</p></section></div>` : `<section class="section"><header><h2>Por alumno</h2></header>
      <div class="twrap" style="border-top:0"><table class="fac" style="min-width:0"><tbody>${[...porPersona.entries()].sort((a, b) => b[1].total - a[1].total).map(([k, x]) => `<tr class="static"><td>${esc(k)}</td><td class="n muted">${x.n}</td><td class="n">${euros(x.total)}</td></tr>`).join("")}</tbody></table></div></section>`}
  </div>` : `<p class="empty">No hay nada que facturar a ${esc(acad(acFactura).nombre)} en ${esc(mesNombre(mesFactura))}.</p>`}`;
}
function descargarCSV(){
  const f = datosFactura(), irene = acFactura === "spanish-with-irene";
  const q = v => '"' + String(v).replace(/"/g, '""') + '"';
  const filas = [["Fecha", "Concepto", "Alumno", ...(irene ? ["Tramo"] : []), "Importe (€)"]];
  for (const l of f.lineas) filas.push([l.fecha, l.concepto, l.detalle, ...(irene ? [l.tramo] : []), l.importe.toFixed(2).replace(".", ",")]);
  filas.push(["", "Total", "", ...(irene ? [""] : []), f.total.toFixed(2).replace(".", ",")]);
  const csv = "﻿" + filas.map(r => r.map(q).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `factura-${acFactura === "lsi-karmele" ? "lsi" : "irene"}-${mesFactura}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

let fSeg = "todos";
function vSeguimiento(){
  const hoy = dayKey(new Date()), en30 = dayKey(new Date(Date.now() + 30 * 864e5));
  const filas = misAlumnos().filter(a => pasaFiltro(a.academiaId) && a.estado !== "finalizado").map(a => {
    const evs = evaluacionesDe(a.id), pr = proximaRevision(a), obj = a.objetivos || [];
    const necesita = (pr && pr < hoy) || !evs.length;
    return { a, evs, pr, obj, necesita, pronto: pr && pr >= hoy && pr <= en30 };
  }).filter(x => fSeg === "todos" || (fSeg === "revisar" && x.necesita) || (fSeg === "pronto" && x.pronto))
    .sort((x, y) => (y.necesita - x.necesita) || ((x.pr || "9") < (y.pr || "9") ? -1 : (x.pr || "9") > (y.pr || "9") ? 1 : nombreCompleto(x.a).localeCompare(nombreCompleto(y.a), "es")));
  return `${aviso()}
  ${head("Mi espacio de profe", "Seguimiento académico", "Nivel, evaluaciones y objetivos de tus alumnos. Pulsa uno para abrir su seguimiento.", acSeg(), "var(--burdeos)")}
  <div class="tools"><div class="seg" role="group" aria-label="Mostrar">${[["todos", "Todos"], ["revisar", "Necesitan revisión"], ["pronto", "Revisión en 30 días"]].map(([k, l]) => `<button type="button" data-seg="${k}" aria-pressed="${fSeg === k}">${l}</button>`).join("")}</div></div>
  ${filas.length ? `<div class="twrap"><table><thead><tr><th>Alumno</th><th>Academia</th><th>Nivel inicial</th><th>Nivel actual</th><th>Última evaluación</th><th>Próxima revisión</th><th>Objetivos</th></tr></thead>
    <tbody>${filas.map(x => `<tr data-seguim="${x.a.id}" tabindex="0"><td><span class="name">${esc(nombreCompleto(x.a))}</span></td><td>${chip(x.a.academiaId)}</td><td>${esc(x.a.nivelInicial || "—")}</td><td><b>${esc(nivelActual(x.a) || "—")}</b></td>
      <td>${x.evs[0] ? fechaCorta(x.evs[0].fecha) + " " + x.evs[0].fecha.slice(0, 4) : '<span class="muted">Sin evaluar</span>'}</td>
      <td${x.pr && x.pr < hoy ? ' class="vencida"' : ""}>${x.pr ? fechaCorta(x.pr) + (x.pr < hoy ? " · vencida" : "") : "—"}</td>
      <td>${x.obj.length ? `${x.obj.filter(o => o.estado === "alcanzado").length}/${x.obj.length}` : "—"}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="empty">${fSeg === "todos" ? "Todavía no hay fichas." : "Ningún alumno en esta lista."}</p>`}
  <p class="note">«Necesitan revisión»: alumnos sin ninguna evaluación o con la próxima revisión vencida.</p>`;
}

let mesAct = mesKey(new Date());
function vActividad(){
  const m = modelo(), enMes = f => f.slice(0, 7) === mesAct;
  const ses = m.sesiones.filter(s => s.pasada && enMes(s.ev.date) && pasaFiltro(s.academiaId));
  const cons = m.consumos.filter(c => enMes(c.fecha) && pasaFiltro(c.academiaId) && !c.prevista);
  // una sesión cuenta como impartida salvo que todos sus alumnos la hayan cancelado
  const dadas = ses.filter(s => { const cs = cons.filter(c => c.eventId === s.ev.id); return !cs.length || cs.some(c => c.estado !== "cancelada" && c.estado !== "cancelada_cuenta"); });
  const minutos = dadas.reduce((t, s) => t + duracion(s.ev), 0);
  const atendidos = new Set(cons.filter(c => c.cuenta).map(c => c.alumnoId));
  const canceladas = cons.filter(c => c.estado === "cancelada" || c.estado === "cancelada_cuenta").length;
  const porAc = ac => dadas.filter(s => s.academiaId === ac).length;
  const ind = dadas.filter(s => s.p.modalidad === "individual").length, par = dadas.filter(s => s.p.modalidad !== "individual").length;
  const mios = new Set(misAlumnos().filter(a => pasaFiltro(a.academiaId)).map(a => a.id));
  let terminados = 0;
  for (const [id, st] of m.porAlumno) if (mios.has(id)) for (const e of st.packs) if (e.estado === "terminado" && e.asignadas.length && enMes(e.asignadas[e.asignadas.length - 1].fecha)) terminados++;
  const renov = (S.rincon.packs || []).filter(p => mios.has(p.alumnoId) && p.renovacionDe && !p.historico && enMes(p.fechaCompraDesconocida ? dayKey(new Date(p.creadoEn || 0)) : p.fechaCompra)).length;
  return `${aviso()}
  ${head("Mi espacio de profe", "Mi actividad docente", "Tus clases de LSI e Irene del mes elegido. Las clases canceladas por todos sus alumnos no cuentan como impartidas.", acSeg(), "var(--burdeos)")}
  <div class="tools"><div class="monthnav"><button class="iconbtn" type="button" data-mesa="-1" aria-label="Mes anterior">${ic("left")}</button><b>${cap(mesNombre(mesAct))}</b><button class="iconbtn" type="button" data-mesa="1" aria-label="Mes siguiente">${ic("right")}</button></div></div>
  <div class="ledger">
    <div><span class="v">${dadas.length}</span><span class="l">Clases impartidas</span></div>
    <div><span class="v">${horas(minutos)}</span><span class="l">Horas de clase</span></div>
    <div><span class="v">${atendidos.size}</span><span class="l">Alumnos atendidos</span></div>
    <div><span class="v">${ind}</span><span class="l">Individuales</span></div>
    <div><span class="v">${par}</span><span class="l">En pareja (workshops)</span></div>
    <div><span class="v">${canceladas}</span><span class="l">Cancelaciones</span></div>
  </div>
  <div class="cols">
    <section class="section chart"><header><h2>Evolución de los últimos 12 meses</h2><div class="legend">${acEf() !== "spanish-with-irene" ? '<span><i style="background:var(--oliva)"></i>LSI</span>' : ""}${acEf() !== "lsi-karmele" ? '<span><i style="background:var(--burdeos)"></i>Irene</span>' : ""}</div></header>${chartMeses(mesAct, 12)}</section>
    <section class="section"><header><h2>En ${esc(mesNombre(mesAct))}</h2></header>
      <ul class="alerts">
        ${acEf() !== "lsi-karmele" ? `<li><span class="dot" style="background:var(--burdeos)"></span><div><b>${porAc("spanish-with-irene")} clases</b><small>Spanish with Irene</small></div><span></span></li>` : ""}
        ${acEf() !== "spanish-with-irene" ? `<li><span class="dot" style="background:var(--oliva)"></span><div><b>${porAc("lsi-karmele")} clases</b><small>LSI Karmele</small></div><span></span></li>` : ""}
        <li><span class="dot urgent"></span><div><b>${plural(terminados, "pack terminado", "packs terminados")}</b><small>Su última clase fue este mes</small></div><span></span></li>
        <li><span class="dot info"></span><div><b>${plural(renov, "renovación", "renovaciones")}</b><small>Packs renovados este mes</small></div><span></span></li>
      </ul></section>
  </div>`;
}

/* ================= Jefa de estudios ================= */
const headCoord = (title, intro, side = "") => head("Jefa de estudios · Spanish with Irene", title, intro, side, "var(--oliva)");
let fCo = { q: "", estado: "", nivel: "", prof: "", mod: "" };
const filaCoord = ({ a, act }) => `<tr data-fcoord="${a.id}" tabindex="0"><td><span class="name">${esc(nombreCompleto(a))}</span></td>
  <td>${a.edad ?? "—"}</td><td>${esc(nivelActual(a) || "—")}</td><td><b>${esc(modLabel(modalidadDe(a)) || "—")}</b>${a.soloIndividual ? `<small>Solo individual</small>` : ""}${textoCompaneros(a) ? `<small class="${companeros(a.id) ? "con" : "sincon"}">${esc(textoCompaneros(a))}</small>` : ""}</td>
  <td><small>${esc(textoFranjas(disponibilidadDe(a.id)) || (disponibilidadDe(a.id) || {}).notas || "—")}</small></td>
  <td><span class="state st-${a.estado === "pendiente" ? "pendiente" : a.estado === "activo" ? "activo" : ["propuesta", "temporal"].includes(a.estado) ? "propuesta" : "pausa"}">${esc(ESTADOS_ALUMNO[a.estado] || a.estado || "—")}</span></td></tr>`;
const tablaCoord = filas => `<div class="twrap"><table><thead><tr><th>Alumno</th><th>Edad</th><th>Nivel</th><th>Modalidad</th><th>Disponibilidad</th><th>Estado</th></tr></thead><tbody>${filas.map(filaCoord).join("")}</tbody></table></div>`;
function vAlumnado(){
  const todos = alumnadoCoord();
  const filas = todos.map(a => ({ a, act: asignacionActual(a.id) })).filter(({ a, act }) =>
    (!fCo.q || nombreCompleto(a).toLowerCase().includes(fCo.q.toLowerCase())) && (!fCo.estado || a.estado === fCo.estado) && (!fCo.nivel || nivelActual(a) === fCo.nivel)
    && (!fCo.prof || (fCo.prof === "-" ? !act : act && act.profesorId === fCo.prof)) && (!fCo.mod || modalidadDe(a) === fCo.mod))
    .sort((x, y) => nombreCompleto(x.a).localeCompare(nombreCompleto(y.a), "es"));
  const grupos = [...profesoras().map(p => ({ t: p.nombre, id: p.id, f: filas.filter(x => x.act && x.act.profesorId === p.id) })), { t: "Sin profesora asignada", id: "", f: filas.filter(x => !x.act) }].filter(g => g.f.length);
  const opt = (k, list) => list.map(([v, l]) => `<option value="${v}"${fCo[k] === v ? " selected" : ""}>${esc(l)}</option>`).join("");
  const resumen = f => { const n = k => f.filter(x => modalidadDe(x.a) === k).length; return [["individual", "individual"], ["pareja", "en pareja"], ["grupo3", "en grupo de 3"], ["grupo4", "en grupo de 4"], ["grupo", "en grupo"]].map(([k, l]) => n(k) ? `${n(k)} ${l}` : "").filter(Boolean).join(" · "); };
  return `${aviso()}
  ${headCoord("Alumnado", "Los alumnos de las profesoras de la academia, agrupados por profesora. Tus propios alumnos no aparecen aquí: están en Mi espacio de profe.", puedeEscribir() ? `<button class="btn primary oliva" type="button" id="nuevoCoord">+ Nuevo alumno</button>` : "")}
  <div class="tools">
    <input id="cq" type="search" placeholder="Buscar por nombre" value="${esc(fCo.q)}" aria-label="Buscar alumno">
    <select id="cestado" aria-label="Estado">${opt("estado", [["", "Todos los estados"], ...Object.entries(ESTADOS_ALUMNO)])}</select>
    <select id="cnivel" aria-label="Nivel">${opt("nivel", [["", "Todos los niveles"], ...NIVELES.map(n => [n, n])])}</select>
    <select id="cprof" aria-label="Profesora">${opt("prof", [["", "Todas las profesoras"], ["-", "Sin asignar"], ...profesoras().map(p => [p.id, p.nombre])])}</select>
    <select id="cmod" aria-label="Modalidad">${opt("mod", [["", "Todas las modalidades"], ...Object.entries(MODALIDADES)])}</select>
  </div>
  ${todos.length ? (grupos.length ? grupos.map(g => `<section class="section"><header><h2>${esc(g.t)}</h2><span class="muted" style="font-size:.85rem">${plural(g.f.length, "alumno", "alumnos")}${resumen(g.f) ? " · " + resumen(g.f) : ""}</span></header>${tablaCoord(g.f)}</section>`).join("")
      : `<p class="empty">Ningún alumno coincide con estos filtros.</p>`)
    : `<p class="empty">Todavía no hay alumnos de las profesoras. Añádelos con «+ Nuevo alumno» o desde la ficha de cada profesora en «Profesorado».</p>`}`;
}

function vProfesorado(){
  const carga = cargaProfesores();
  return `${aviso()}
  ${headCoord("Profesorado", "Las profesoras de la academia y sus alumnos. Pulsa una profesora para ver sus alumnos y añadirle nuevos.", puedeEscribir() ? `<button class="btn primary oliva" type="button" id="nuevoProf">+ Nueva profesora</button>` : "")}
  ${carga.length ? `<div class="twrap"><table><thead><tr><th>Profesora</th><th>Niveles</th><th>Modalidades</th><th class="n">Individual</th><th class="n">Pareja</th><th class="n">Grupo de 3</th><th class="n">Grupo de 4</th><th>Alumnos</th></tr></thead>
    <tbody>${carga.map(({ p, n, cap, ind, par, g3, g4 }) => `<tr data-verprof="${p.id}" tabindex="0"><td><span class="name">${esc(p.nombre)}</span>${(p.especialidades || []).length ? `<small>${esc(p.especialidades.join(", "))}</small>` : ""}</td>
      <td>${esc((p.niveles || []).join(", ") || "—")}</td><td>${esc((p.modalidades || []).map(x => modLabel(x)).join(", ") || "—")}</td>
      <td class="n">${ind}</td><td class="n">${par}</td><td class="n">${g3}</td><td class="n">${g4}</td>
      <td>${cap ? `<div class="load"><div class="row" style="grid-template-columns:minmax(80px,1fr) 60px"><span class="bar"><b class="${n >= cap ? "full" : ""}" style="width:${Math.min(100, Math.round(n / cap * 100))}%"></b></span><span class="num">${n}/${cap}</span></div></div>` : `<b>${n}</b>`}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="empty">Todavía no hay profesoras. Añade a Blanca con «+ Nueva profesora».</p>`}`;
}

/** Ficha de una profesora con sus alumnos. */
function verProfesora(id){
  const p = profById(id); if (!p) return;
  const filas = alumnadoCoord().map(a => ({ a, act: asignacionActual(a.id) })).filter(x => x.act && x.act.profesorId === id).sort((x, y) => nombreCompleto(x.a).localeCompare(nombreCompleto(y.a), "es"));
  const m = modal(`<div class="profhead"><div><span class="eyebrow" style="color:var(--oliva)">Profesora</span><h2>${esc(p.nombre)}</h2>
      <p class="muted">${esc([(p.niveles || []).join(", "), (p.modalidades || []).map(x => modLabel(x)).join(", "), (p.especialidades || []).join(", ")].filter(Boolean).join(" · "))}</p></div>
      ${puedeEscribir() ? `<div class="headside"><button class="btn sm" type="button" id="vp_edit">Editar</button><button class="btn sm primary oliva" type="button" id="vp_add">+ Añadir alumno</button></div>` : ""}</div>
    ${p.observaciones ? `<p class="note">${esc(p.observaciones)}</p>` : ""}
    ${filas.length ? `<div class="twrap"><table><thead><tr><th>Alumno</th><th>Nivel</th><th>Modalidad</th><th>Estado</th></tr></thead><tbody>${filas.map(({ a, act }) => `<tr data-vpal="${a.id}" tabindex="0"><td><span class="name">${esc(nombreCompleto(a))}</span></td><td>${esc(nivelActual(a) || "—")}</td><td><b>${esc(modLabel(modalidadDe(a)) || "—")}</b>${textoCompaneros(a) ? `<small>${esc(textoCompaneros(a))}</small>` : ""}</td><td>${esc(ESTADOS_ALUMNO[a.estado] || "—")}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="empty">Todavía no tiene alumnos. Añádelos con «+ Añadir alumno».</p>`}
    <div class="mfoot"><button type="button" class="btn ghost" data-cerrar>Cerrar</button></div>`);
  const e = m.querySelector("#vp_edit"); if (e) e.onclick = () => formProfesor(p);
  const ad = m.querySelector("#vp_add"); if (ad) ad.onclick = () => formAlumnoCoord(null, { profesorId: id });
  m.querySelectorAll("[data-vpal]").forEach(tr => tr.onclick = () => { cerrarModal(); abrirFicha(tr.dataset.vpal, "coordinacion"); });
}

function vCoordResumen(){
  const al = alumnadoCoord(), c = e => al.filter(a => a.estado === e).length, mes = mesKey(new Date());
  const carga = cargaProfesores(), pend = al.filter(a => a.estado === "pendiente" || (a.estado === "activo" && !asignacionActual(a.id)));
  const parejas = (S.rincon.grupos || []).filter(g => g.estado === "activo" && g.tipo === "pareja").length, grupos = (S.rincon.grupos || []).filter(g => g.estado === "activo" && g.tipo !== "pareja").length;
  const incid = (S.rincon.incidencias || []).filter(i => i.estado !== "resuelta");
  const nuevos = al.filter(a => a.creadoEn && mesKey(new Date(a.creadoEn)) === mes).length;
  const alertas = [
    ...pend.map(a => ({ cls: "urgent", t: `${nombreCompleto(a)} espera profesor`, s: `${nivelActual(a) || "Sin nivel"} ${a.soloIndividual ? " · solo individual" : ""}${textoFranjas(disponibilidadDe(a.id)) ? " · " + textoFranjas(disponibilidadDe(a.id)) : ""}`, id: a.id })),
    ...carga.filter(x => x.lleno).map(x => ({ cls: "", t: `${x.p.nombre} está completo`, s: `${x.n} de ${x.cap} alumnos` })),
    ...(S.rincon.incidencias || []).filter(i => i.estado !== "resuelta" && i.prioridad === "alta").map(i => ({ cls: "urgent", t: "Incidencia de prioridad alta", s: (i.alumnoId ? alumnoNombre(i.alumnoId) + " · " : "") + i.descripcion.slice(0, 80) })),
    ...al.filter(a => a.estado === "temporal" || a.estado === "propuesta").map(a => ({ cls: "coord", t: `${nombreCompleto(a)}: ${ESTADOS_ALUMNO[a.estado].toLowerCase()}`, s: "Revisa si se confirma", id: a.id }))
  ];
  return `${aviso()}
  ${headCoord("Resumen de coordinación", "Los alumnos de las profesoras de la academia. Tus propios alumnos están en Mi espacio de profe.")}
  <div class="ledger">
    <div><span class="v">${al.length}</span><span class="l">Alumnos en total</span></div>
    <div><span class="v">${c("activo")}</span><span class="l">Activos</span></div>
    <div><span class="v">${c("pausa")}</span><span class="l">En pausa</span></div>
    <div class="urg"><span class="v">${pend.length}</span><span class="l">Pendientes de asignación</span></div>
    <div><span class="v">${parejas}</span><span class="l">Parejas activas</span></div>
    <div><span class="v">${grupos}</span><span class="l">Grupos activos</span></div>
    <div><span class="v">${carga.filter(x => !x.lleno).length}</span><span class="l">Profesores con hueco</span></div>
    <div class="warn"><span class="v">${incid.length}</span><span class="l">Incidencias pendientes</span></div>
    <div><span class="v">${nuevos}</span><span class="l">Incorporaciones en ${MN[new Date().getMonth()]}</span></div>
  </div>
  <div class="cols">
    <section class="section"><header><h2>Alertas de coordinación</h2><span class="muted" style="font-size:.8rem">${plural(alertas.length, "alerta", "alertas")}</span></header>
      ${alertas.length ? `<ul class="alerts">${alertas.map(a => `<li><span class="dot ${a.cls}"></span><div><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div>${a.id ? `<button class="link" type="button" data-fcoord="${a.id}" style="color:var(--oliva)">Ver ficha</button>` : "<span></span>"}</li>`).join("")}</ul>` : `<p class="empty">Todo en orden.</p>`}</section>
    <section class="section"><header><h2>Carga del profesorado</h2><button class="link" type="button" data-go="coord-profesorado" style="color:var(--oliva)">Profesorado</button></header>
      ${carga.length ? `<div class="load">${carga.map(x => `<div class="row"><span>${esc(x.p.nombre)}</span><span class="bar"><b class="${x.lleno ? "full" : ""}" style="width:${x.cap ? Math.min(100, Math.round(x.n / x.cap * 100)) : Math.min(100, x.n * 8)}%"></b></span><span class="num">${x.n}${x.cap ? "/" + x.cap : ""} al.</span></div>`).join("")}</div>` : `<p class="empty">Añade el profesorado en «Profesorado».</p>`}</section>
  </div>`;
}

/* ================= matching y agrupaciones ================= */
const gruposVivos = () => (S.rincon.grupos || []).filter(g => g.estado === "prueba" || g.estado === "activo");
const enGrupo = () => { const s = new Set(); for (const g of gruposVivos()) for (const m of g.miembros || []) if (!m.hasta || m.hasta > hoyK()) s.add(m.alumnoId); return s; };
const propuestaDe = clave => (S.rincon.propuestas || []).find(p => p.clave === clave);
const perfilMatch = a => { const act = asignacionActual(a.id), d = disponibilidadDe(a.id);
  return { id: a.id, nombre: nombreCompleto(a), nivel: nivelActual(a), edad: Number.isInteger(a.edad) ? a.edad : null, franjas: (d && d.franjas) || [],
    profesorId: act ? act.profesorId : null, modalidad: modalidadDe(a), soloIndividual: !!a.soloIndividual, texto: [a.objetivoPrincipal, a.intereses].filter(Boolean).join(" ") }; };
let mTam = 2, mProf = "";
function candidatosMatching(){
  const ocupados = enGrupo();
  return alumnadoIrene().filter(a => !["finalizado", "pausa"].includes(a.estado) && !ocupados.has(a.id)).map(perfilMatch)
    .filter(x => !x.soloIndividual && (!mProf || x.profesorId === mProf || (mProf === "-" && !x.profesorId)));
}
const COMPAT = { alta: ["ok", "Alta compatibilidad"], media: ["warn", "Compatibilidad media"], baja: ["urg", "Compatibilidad baja"] };
function tarjetaPropuesta(pr, guardada){
  const [cls, txt] = COMPAT[pr.compatibilidad];
  return `<article class="propuesta" data-clave="${esc(pr.clave)}">
    <header><span class="pill ${cls}">${txt}</span><span class="muted num">${pr.puntos}/100</span></header>
    <ul class="miembros">${pr.miembros.map(m => `<li><b>${esc(m.nombre)}</b><span class="muted">${esc([m.nivel, m.edad ? m.edad + " años" : ""].filter(Boolean).join(" · "))} ${etiquetaProf(m.profesorId)}</span></li>`).join("")}</ul>
    ${pr.motivos.length ? `<ul class="motivos">${pr.motivos.map(t => `<li>✓ ${esc(t)}</li>`).join("")}</ul>` : ""}
    ${pr.avisos.length ? `<ul class="motivos avisos">${pr.avisos.map(t => `<li>! ${esc(t)}</li>`).join("")}</ul>` : ""}
    ${puedeEscribir() ? `<div class="packacts"><button class="btn sm primary oliva" type="button" data-maprobar="${esc(pr.clave)}">Aprobar</button>
      ${guardada ? `<button class="link" type="button" data-mquitar="${esc(pr.clave)}">Quitar de guardadas</button>` : `<button class="link" type="button" data-mguardar="${esc(pr.clave)}">Guardar para más adelante</button>`}
      <button class="link" type="button" data-mcambiar="${esc(pr.clave)}">Cambiar integrantes</button>
      <button class="link danger-l" type="button" data-mrechazar="${esc(pr.clave)}">Rechazar</button></div>` : ""}
  </article>`;
}
let propuestasVista = new Map();
function propuestasGuardadas(){
  const porId = new Map(alumnadoIrene().map(a => [a.id, perfilMatch(a)])), ocupados = enGrupo();
  return (S.rincon.propuestas || []).filter(p => p.estado === "guardada" && !p.miembros.some(id => ocupados.has(id))).map(p => {
    const ms = p.miembros.map(id => porId.get(id)).filter(Boolean);
    if (ms.length !== p.miembros.length) return null;
    return { clave: p.clave, miembros: ms, nombre: p.nombre || "", profesorId: p.profesorId || "", horario: p.horario || "", ...(ms.length === 2 ? puntuarPareja(ms[0], ms[1]) : puntuarGrupo(ms)) };
  }).filter(Boolean);
}
function vMatching(){
  const cand = candidatosMatching(), porId = new Map(alumnadoCoord().map(a => [a.id, perfilMatch(a)]));
  const excluir = new Set((S.rincon.propuestas || []).filter(p => ["rechazada", "aprobada", "guardada"].includes(p.estado)).map(p => p.clave));
  // las 30 mejores, y además la mejor de cada alumno que no haya salido (para que nadie se quede fuera de la lista)
  const todas = proponer(cand, mTam, { excluir, limite: 5000 }), lista = todas.slice(0, 30), salen = new Set(lista.flatMap(x => x.miembros.map(m => m.id)));
  for (const x of todas.slice(30)) if (x.miembros.some(m => !salen.has(m.id))) { lista.push(x); x.miembros.forEach(m => salen.add(m.id)); }
  const guardadas = propuestasGuardadas();
  propuestasVista = new Map([...lista, ...guardadas].map(x => [x.clave, x]));
  const grupos = gruposVivos().sort((a, b) => (a.estado === "prueba" ? 0 : 1) - (b.estado === "prueba" ? 0 : 1));
  const al = new Map(alumnadoIrene().map(a => [a.id, a]));
  return `${aviso()}
  ${headCoord("Matching y agrupaciones", "Propuestas de parejas y grupos entre tus alumnos de Irene y los de las profesoras. Elige una profesora para ver solo las suyas. Nada se crea hasta que lo apruebas.")}
  <div class="tools">
    <div class="seg" role="group" aria-label="Tamaño">${[[2, "Parejas"], [3, "Grupos de 3"], [4, "Grupos de 4"]].map(([n, l]) => `<button type="button" data-mtam="${n}" aria-pressed="${mTam === n}">${l}</button>`).join("")}</div>
    <select id="mprof" aria-label="Profesora"><option value="">Todas las profesoras</option><option value="${YO}"${mProf === YO ? " selected" : ""}>Mis alumnos</option>${profesoras().map(p => `<option value="${p.id}"${mProf === p.id ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}<option value="-"${mProf === "-" ? " selected" : ""}>Sin profesora</option></select>
  </div>
  ${guardadas.length + grupos.length ? `<p class="note">${plural(guardadas.length, "propuesta guardada", "propuestas guardadas")} · ${plural(grupos.filter(g => g.estado === "prueba").length, "en prueba", "en prueba")} · ${plural(grupos.filter(g => g.estado === "activo").length, "fija", "fijas")}. <a href="#coord-grupos">Ver parejas y grupos</a></p>` : ""}
  <section class="section"><header><h2>Propuestas</h2><span class="muted" style="font-size:.8rem">${plural(cand.length, "alumno disponible", "alumnos disponibles")}</span></header>
    ${lista.length ? `<div class="propuestas">${lista.map(x => tarjetaPropuesta(x)).join("")}</div>`
      : `<p class="empty">${cand.length < mTam ? `Hacen falta al menos ${mTam} alumnos sin pareja ni grupo. Los marcados como «solo clases individuales» no entran.` : "No hay más propuestas nuevas."}</p>`}</section>
  ${quienEntraMatching(cand)}
  <p class="note">Puntos: nivel (40), disponibilidad (35), edad (15) y objetivos o aficiones en común (10). La profesora no cuenta: puedes juntar a tus alumnos con los de Blanca u otras profesoras. Si no coinciden en ningún hueco, la compatibilidad es baja; si falta la disponibilidad de alguien, como mucho media.</p>`;
}

/** Lista de quién entra en el matching y por qué no entran los demás. */
function quienEntraMatching(cand){
  const dentro = new Set(cand.map(x => x.id)), ocup = enGrupo();
  const motivo = a => { if (a.estado === "finalizado") return "Finalizado"; if (a.estado === "pausa") return "En pausa"; if (ocup.has(a.id)) { const c = companeros(a.id); return c ? `Ya en ${c.g.tipo === "pareja" ? "pareja" : "grupo"} (${c.g.nombre}${c.g.estado === "prueba" ? ", en prueba" : ""})` : "Ya en pareja o grupo"; }
    if (a.soloIndividual) return "Solo clases individuales"; return "No es de la profesora elegida"; };
  const filas = alumnadoIrene().filter(a => a.estado !== "finalizado").map(a => { const act = asignacionActual(a.id); return { a, prof: act ? act.profesorId : (misAlumnos().some(x => x.id === a.id) ? YO : ""), entra: dentro.has(a.id) }; })
    .filter(x => x.entra || !mProf || x.prof === mProf || (mProf === "-" && !x.prof))
    .sort((x, y) => y.entra - x.entra || nombreCompleto(x.a).localeCompare(nombreCompleto(y.a), "es"));
  const fuera = filas.filter(x => !x.entra);
  return `<details class="ayuda"${fuera.length ? "" : ""}><summary>¿Quién entra en el matching? <span class="muted">${filas.length - fuera.length} entran · ${fuera.length} no entran</span></summary>
    <div class="twrap" style="margin-top:8px"><table class="compacta"><thead><tr><th>Alumno</th><th>Profesora</th><th>Nivel</th><th>¿Entra?</th></tr></thead><tbody>${filas.map(x => `<tr class="static"><td><b>${esc(nombreCompleto(x.a))}</b></td><td>${etiquetaProf(x.prof)}</td><td>${esc(nivelActual(x.a) || "—")}</td><td>${x.entra ? `<span class="pill ok mini">Sí</span>` : `<span class="muted">${esc(motivo(x.a))}</span>`}</td></tr>`).join("")}</tbody></table></div>
    <p class="muted" style="font-size:.8rem;margin:6px 0 0">Para que alguien entre: quita «solo clases individuales» en su ficha, cambia su estado o disuelve su pareja o grupo.</p></details>`;
}
/** Pareja o grupo actual de un alumno y sus compañeros. */
function companeros(alumnoId){
  const g = gruposVivos().find(x => (x.miembros || []).some(m => m.alumnoId === alumnoId && (!m.hasta || m.hasta > hoyK())));
  if (!g) return null;
  const al = new Map(alumnadoIrene().map(a => [a.id, a]));
  const otros = g.miembros.filter(m => m.alumnoId !== alumnoId && (!m.hasta || m.hasta > hoyK())).map(m => al.get(m.alumnoId)).filter(Boolean);
  return { g, otros };
}
const nombresY = l => l.length <= 1 ? (l[0] || "") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1];
/** Texto corto: «con David (en prueba)» o «sin compañero registrado». */
function textoCompaneros(a){
  const c = companeros(a.id);
  if (c) return `con ${nombresY(c.otros.map(x => x.nombre))}${c.g.estado === "prueba" ? " (en prueba)" : ""}`;
  return "";
}
/** Modalidad calculada: pareja o grupo si está en uno vivo (en prueba o fijo); si no, individual. */
function modalidadDe(a){
  const c = companeros(a.id);
  if (!c) return "individual";
  if (c.g.tipo === "pareja") return "pareja";
  const n = c.g.tamano || (c.otros.length + 1);
  return n >= 4 ? "grupo4" : "grupo3";
}
/** Color de cada profesora: yo en burdeos; las demás, por orden, en oliva, terracota, ocre, pizarra y ciruela. */
const COLORES_PROF = ["#626833", "#B35B3A", "#9A7A2C", "#56627A", "#7D4E6E"];
function colorProf(id){
  if (id === YO) return "var(--burdeos)";
  const i = profesoras().findIndex(p => p.id === id);
  return i < 0 ? "var(--muted)" : COLORES_PROF[i % COLORES_PROF.length];
}
const etiquetaProf = id => `<span class="profe-tag" style="--pc:${colorProf(id)}"><i></i>${esc(id ? nombreProf(id) : "Sin profesora")}</span>`;
const tipoGrupo = g => g.tipo === "pareja" ? "Pareja" : g.tamano ? `Grupo de ${g.tamano}` : `Grupo de ${(g.miembros || []).filter(m => !m.hasta).length}`;
function tarjetaGrupo(g){
  const al = new Map(alumnadoIrene().map(a => [a.id, a]));
  const ms = (g.miembros || []).filter(m => !m.hasta || g.estado === "finalizado").map(m => al.get(m.alumnoId)).filter(Boolean);
  return `<article class="propuesta">
    <header><span class="pill ${g.estado === "prueba" ? "warn" : g.estado === "activo" ? "ok" : "mute"}">${tipoGrupo(g)}</span><span class="muted" style="font-size:.8rem">${esc(nombreProf(g.profesorId))}</span></header>
    <h3>${esc(g.nombre)}</h3>
    <ul class="miembros">${ms.map(a => `<li><b>${esc(nombreCompleto(a))}</b><span class="muted">${esc([nivelActual(a), Number.isInteger(a.edad) ? a.edad + " años" : ""].filter(Boolean).join(" · "))}</span></li>`).join("")}</ul>
    <p class="muted" style="font-size:.82rem;margin:0">${g.horario ? esc(g.horario) + " · " : ""}desde ${fechaCorta((g.miembros || [])[0]?.desde || hoyK())}</p>
    ${puedeEscribir() && g.estado !== "finalizado" ? `<div class="packacts">${g.estado === "prueba" ? `<button class="btn sm primary oliva" type="button" data-gconfirmar="${g.id}">Confirmar como fija</button>` : ""}<button class="link danger-l" type="button" data-gdisolver="${g.id}">Disolver</button></div>` : ""}
  </article>`;
}
let gFiltro = "todos", gProf = "";
function vGrupos(){
  const deProf = x => !gProf || x.profesorId === gProf;
  const guardTodas = propuestasGuardadas();
  for (const x of guardTodas) propuestasVista.set(x.clave, x);
  const guard = guardTodas.filter(x => !gProf || x.profesorId === gProf || x.miembros.some(m => m.profesorId === gProf));
  const g = (S.rincon.grupos || []).filter(deProf), prueba = g.filter(x => x.estado === "prueba"), fijos = g.filter(x => x.estado === "activo"), fin = g.filter(x => x.estado === "finalizado");
  const profesUsadas = [YO, ...profesoras().map(p => p.id)];
  const al = new Map(alumnadoIrene().map(a => [a.id, a]));
  const nombresDe = x => nombresY((x.miembros || []).filter(m => !m.hasta || x.estado === "finalizado").map(m => al.get(m.alumnoId)).filter(Boolean).map(nombreCompleto));
  const desde = x => fechaCorta((x.miembros || [])[0]?.desde || hoyK());
  const filaGrupo = x => `<tr class="static franja" style="--pc:${colorProf(x.profesorId)}"><td><span class="pill ${x.estado === "prueba" ? "warn" : x.estado === "activo" ? "ok" : "mute"}">${x.estado === "prueba" ? "En prueba" : x.estado === "activo" ? "Fijo" : "Disuelto"}</span></td>
    <td><b>${esc(x.nombre)}</b>${nombresDe(x) && nombresDe(x) !== x.nombre ? `<small>${esc(nombresDe(x))}</small>` : ""}</td><td>${tipoGrupo(x)}</td><td>${etiquetaProf(x.profesorId)}</td><td><small>${x.horario ? esc(x.horario) + "<br>" : ""}desde ${desde(x)}</small></td>
    <td class="acciones">${puedeEscribir() && x.estado !== "finalizado" ? `${x.estado === "prueba" ? `<button class="link" type="button" data-gconfirmar="${x.id}">Confirmar fijo</button>` : ""}<button class="link" type="button" data-geditar="${x.id}">Editar</button><button class="link danger-l" type="button" data-gdisolver="${x.id}">Disolver</button>` : ""}</td></tr>`;
  const filaProp = x => { const [cls, txt] = COMPAT[x.compatibilidad]; const profs = [...new Set(x.miembros.map(m => m.profesorId ? nombreProf(m.profesorId) : "sin profesora"))];
    const pc = x.profesorId ? colorProf(x.profesorId) : [...new Set(x.miembros.map(m => m.profesorId))].length === 1 ? colorProf(x.miembros[0].profesorId) : "var(--line)";
    return `<tr class="static franja" style="--pc:${pc}"><td><span class="pill mute">Propuesta</span></td>
    <td><b>${esc(x.nombre || nombresY(x.miembros.map(m => m.nombre)))}</b>${x.nombre && x.nombre !== nombresY(x.miembros.map(m => m.nombre)) ? `<small>${esc(nombresY(x.miembros.map(m => m.nombre)))}</small>` : ""}<small title="${esc([...x.motivos.map(t => "✓ " + t), ...x.avisos.map(t => "! " + t)].join("\n"))}"><span class="pill ${cls} mini">${txt.replace("Compatibilidad ", "").replace(" compatibilidad", "")}</span> ${x.puntos}/100${x.avisos.length ? ` · <span class="aviso-t">${esc(x.avisos[0])}</span>` : ""}</small></td>
    <td>${x.miembros.length === 2 ? "Pareja" : "Grupo de " + x.miembros.length}</td><td>${x.profesorId ? etiquetaProf(x.profesorId) : [...new Set(x.miembros.map(m => m.profesorId || ""))].map(etiquetaProf).join(" ")}</td><td>${x.horario ? `<small>${esc(x.horario)}</small>` : ""}</td>
    <td class="acciones">${puedeEscribir() ? `<button class="link" type="button" data-maprobar="${esc(x.clave)}">Empezar</button><button class="link" type="button" data-mcambiar="${esc(x.clave)}">Cambiar</button><button class="link" type="button" data-mquitar="${esc(x.clave)}">Quitar</button>` : ""}</td></tr>`; };
  const filas = { propuestas: guard.map(filaProp), prueba: prueba.map(filaGrupo), fijos: fijos.map(filaGrupo) };
  const ver = gFiltro === "todos" ? [...filas.prueba, ...filas.fijos, ...filas.propuestas] : filas[gFiltro] || [];
  const seg = [["todos", "Todos", guard.length + prueba.length + fijos.length], ["propuestas", "Propuestas", guard.length], ["prueba", "En prueba", prueba.length], ["fijos", "Fijos", fijos.length]];
  return `${aviso()}
  ${headCoord("Parejas y grupos", "Propuestas que guardaste, parejas y grupos en prueba y fijos.", `<div class="headside">${puedeEscribir() ? `<button class="btn" type="button" id="registrarGrupo">+ Registrar pareja o grupo</button>` : ""}<button class="btn primary oliva" type="button" data-go="coord-matching">Buscar nuevas</button></div>`)}
  <div class="tools"><div class="seg" role="group" aria-label="Mostrar">${seg.map(([k, l, n]) => `<button type="button" data-gfil="${k}" aria-pressed="${gFiltro === k}">${l} <span class="cuenta">${n}</span></button>`).join("")}</div>
    <div class="seg profes" role="group" aria-label="Profesora"><button type="button" data-gprof="" aria-pressed="${!gProf}">Todas</button>${profesUsadas.map(id => `<button type="button" data-gprof="${id}" aria-pressed="${gProf === id}" style="--pc:${colorProf(id)}"><i></i>${id === YO ? "Mías" : esc(nombreProf(id))}</button>`).join("")}</div></div>
  ${ver.length ? `<div class="twrap"><table class="compacta"><thead><tr><th>Estado</th><th>Pareja o grupo</th><th>Tipo</th><th>Profesora</th><th>Horario</th><th></th></tr></thead><tbody>${ver.join("")}</tbody></table></div>`
    : `<p class="empty">${gFiltro === "propuestas" ? "Guarda propuestas desde Matching para verlas aquí." : gFiltro === "prueba" ? "Ninguna pareja ni grupo en prueba." : gFiltro === "fijos" ? "Todavía no hay parejas ni grupos fijos." : "Todavía no hay parejas ni grupos. Regístralos o búscalos en Matching."}</p>`}
  ${fin.length ? `<details class="ayuda"><summary>Disueltos (${fin.length})</summary><div class="twrap" style="margin-top:8px"><table class="compacta"><tbody>${fin.map(filaGrupo).join("")}</tbody></table></div></details>` : ""}`;
}

/** Aprobar: crea la pareja o el grupo (de prueba o definitivo) y asigna profesora y modalidad a cada alumno. */
function formAprobar(pr){
  const tam = pr.miembros.length, profs = [...new Set(pr.miembros.map(m => m.profesorId).filter(Boolean))], ant = propuestaDe(pr.clave) || {}, cual = tam === 2 ? "pareja" : "grupo";
  const m = modal(`<h2>${tam === 2 ? "Pareja" : "Grupo de " + tam}</h2>
    <p class="muted">${esc(pr.miembros.map(x => x.nombre).join(", "))} · ${esc(COMPAT[pr.compatibilidad][1].toLowerCase())}</p>
    <form id="fap" class="fgrid" novalidate>
      <label class="field full">Nombre<input id="ap_nombre" value="${esc(ant.nombre || (tam === 2 ? pr.miembros.map(x => x.nombre.split(" ")[0]).join(" y ") : "Grupo " + (pr.miembros[0].nivel || "")))}" maxlength="60"></label>
      <label class="field">Profesora<select id="ap_prof"><option value="${YO}"${ant.profesorId ? (ant.profesorId === YO ? " selected" : "") : profs.length && profs.every(x => x === YO) ? " selected" : ""}>Sara (yo)</option>${profesoras().map(p => `<option value="${p.id}"${(ant.profesorId ? ant.profesorId === p.id : profs.find(x => x !== YO) === p.id) ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label>
      <label class="field">Horario (opcional)<input id="ap_hor" value="${esc(ant.horario || (pr.huecos && pr.huecos.length ? textoHuecos(pr.huecos.slice(0, 1)) : ""))}" maxlength="80" placeholder="Ej.: miércoles 18:00"></label>
      <fieldset class="field full"><legend>¿Cómo queda?</legend><div class="estados">
        <label class="check"><input type="radio" name="ap_estado" value="propuesta"> <b>Propuesta</b> · solo es la idea: aún no dan clase juntos (no cambia nada de los alumnos)</label>
        <label class="check"><input type="radio" name="ap_estado" value="prueba" checked> <b>En prueba</b> · empiezan a dar clase juntos; después lo confirmas</label>
        <label class="check"><input type="radio" name="ap_estado" value="activo"> <b>Fija</b> · ya es definitiva</label></div></fieldset>
      ${profs.length > 1 || pr.miembros.some(x => !x.profesorId) ? `<p class="banner full">Todos pasarán a la profesora que elijas.${profs.includes(YO) ? " Si eliges a otra profesora, tus alumnos dejarán de estar en Mis alumnos (sus clases dadas siguen en tu historial y tu factura)." : ""}</p>` : ""}
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary oliva" id="ap_ok">Guardar</button></div>
    </form>`);
  const estadoSel = () => m.querySelector("input[name=ap_estado]:checked").value;
  const syncEst = () => { const pp = estadoSel() === "propuesta"; m.querySelector("#ap_ok").textContent = pp ? "Guardar como propuesta" : estadoSel() === "prueba" ? "Empezar la prueba" : "Guardar como fija"; const bn = m.querySelector(".banner"); if (bn) bn.hidden = pp; };
  m.querySelectorAll("input[name=ap_estado]").forEach(r => r.onchange = syncEst); syncEst();
  m.querySelector("#fap").onsubmit = e => {
    e.preventDefault();
    const err = m.querySelector("#f_err"), nombre = m.querySelector("#ap_nombre").value.trim(), profesorId = m.querySelector("#ap_prof").value;
    if (!nombre) { err.textContent = "Escribe un nombre."; err.hidden = false; return; }
    if (!profesorId) { err.textContent = "Añade primero a la profesora en «Profesorado»."; err.hidden = false; return; }
    if (estadoSel() === "propuesta") {
      const prev = propuestaDe(pr.clave);
      guardar([{ coleccion: "propuestas", id: prev ? prev.id : D.nuevoId("propuestas", "pp"), nuevo: !prev, datos: { clave: pr.clave, miembros: pr.miembros.map(x => x.id), estado: "guardada",
        puntuacionAlDecidir: pr.puntos, compatibilidad: pr.compatibilidad, motivos: pr.motivos, decididoEn: hoyK(), nombre, profesorId, horario: m.querySelector("#ap_hor").value.trim() } }],
        "Guardar propuesta", `${nombre} guardado como propuesta.`);
      return;
    }
    const enPrueba = estadoSel() === "prueba";
    const hoy = hoyK(), gid = D.nuevoId("grupos", "gr"), modalidad = tam === 2 ? "pareja" : "grupo" + tam, niveles = pr.miembros.map(x => x.nivel).filter(Boolean);
    const cambios = [{ coleccion: "grupos", id: gid, nuevo: true, datos: { tipo: tam === 2 ? "pareja" : "grupo", tamano: tam, nombre, academiaId: IRENE, nivel: niveles.sort()[0] || "", profesorId,
      estado: enPrueba ? "prueba" : "activo", horario: m.querySelector("#ap_hor").value.trim(), propuestaClave: pr.clave,
      miembros: pr.miembros.map(x => ({ alumnoId: x.id, desde: hoy, hasta: null })), creadoEn: Date.now() } }];
    const prev = propuestaDe(pr.clave);
    cambios.push({ coleccion: "propuestas", id: prev ? prev.id : D.nuevoId("propuestas", "pp"), nuevo: !prev, datos: { clave: pr.clave, miembros: pr.miembros.map(x => x.id), estado: "aprobada",
      puntuacionAlDecidir: pr.puntos, compatibilidad: pr.compatibilidad, motivos: pr.motivos, decididoEn: hoy, grupoId: gid } });
    for (const x of pr.miembros) {
      const a = alumnadoIrene().find(y => y.id === x.id); if (!a) continue;
      cambios.push(...cambiosAsignar(a, profesorId, null, null));
      if (["pendiente", "propuesta"].includes(a.estado) || a.soloIndividual) cambios.push({ coleccion: "alumnos", id: a.id, datos: { ...sinId(a), estado: ["pendiente", "propuesta"].includes(a.estado) ? "activo" : a.estado, soloIndividual: false } });
    }
    guardar(cambios, "Aprobar " + modLabel(modalidad).toLowerCase(), `${nombre} ${enPrueba ? "empieza en prueba" : "creado como fijo"}.`);
  };
}

function decidirPropuesta(pr, estado, ok){
  const prev = propuestaDe(pr.clave);
  if (estado === null) { if (prev) guardar([{ coleccion: "propuestas", id: prev.id, datos: null }], "Quitar de guardadas", ok); return; }
  guardar([{ coleccion: "propuestas", id: prev ? prev.id : D.nuevoId("propuestas", "pp"), nuevo: !prev, datos: { clave: pr.clave, miembros: pr.miembros.map(x => x.id), estado,
    puntuacionAlDecidir: pr.puntos, compatibilidad: pr.compatibilidad, motivos: pr.motivos, decididoEn: hoyK() } }], estado === "rechazada" ? "Rechazar propuesta" : "Guardar propuesta", ok);
}

/** Cambiar integrantes: eliges a mano y ves la compatibilidad al momento. */
function formCambiar(pr){
  // Al registrar a mano se puede elegir a cualquier alumno de las profesoras que no esté ya en una pareja o grupo.
  const libres = (() => { const ocup = enGrupo(); return alumnadoIrene().filter(a => a.estado !== "finalizado" && !ocup.has(a.id)).map(perfilMatch); })();
  const cand = new Map([...(pr.manual ? libres : candidatosMatching()), ...pr.miembros].map(x => [x.id, x]));
  const sel = new Set(pr.miembros.map(x => x.id));
  const m = modal(`<h2>${pr.manual ? "Registrar pareja o grupo" : "Cambiar integrantes"}</h2><p class="muted">Elige de 2 a 4 alumnos.${pr.manual ? " Para una pareja o grupo que ya funciona, al guardarlo quita la marca «de prueba»." : ""}</p>
    <div class="cambiar"><div><p class="elegidos" id="cm_sel"></p><div class="elegir">${(() => {
      const fila = x => `<li><label class="check"><input type="checkbox" value="${x.id}" data-nom="${esc(x.nombre)}"${sel.has(x.id) ? " checked" : ""}> ${esc(x.nombre)} <span class="muted">${esc([x.nivel, x.edad ? x.edad + " años" : "", x.soloIndividual ? "solo individual" : ""].filter(Boolean).join(" · "))}</span></label></li>`;
      const grupos = new Map();
      for (const x of [...cand.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) { const k = x.profesorId || ""; (grupos.get(k) || grupos.set(k, []).get(k)).push(x); }
      const orden = [YO, ...profesoras().map(p => p.id), ""].filter(k => grupos.has(k));
      return orden.map(k => `<details class="porprof"${grupos.get(k).some(x => sel.has(x.id)) ? " open" : ""}><summary>${k === YO ? "Mis alumnos" : k ? "Alumnos de " + esc(nombreProf(k)) : "Sin profesora"} <span class="muted">(${grupos.get(k).length})</span><b class="nsel"></b></summary><ul>${grupos.get(k).map(fila).join("")}</ul></details>`).join("")
        || `<p class="empty">No hay alumnos libres.</p>`;
    })()}</div></div>
    <div id="cm_res"></div></div>
    <div class="mfoot"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="button" class="btn primary oliva" id="cm_ok">Aprobar esta agrupación</button></div>`);
  let actual = null;
  const calc = () => {
    const marcados = [...m.querySelectorAll(".elegir input:checked")], ids = marcados.map(i => i.value), ms = ids.map(id => cand.get(id));
    m.querySelector("#cm_sel").innerHTML = marcados.length ? "Elegidos: <b>" + marcados.map(i => esc(i.dataset.nom)).join(", ") + "</b>" : '<span class="muted">Abre la lista de una profesora y elige a los alumnos.</span>';
    m.querySelectorAll("details.porprof").forEach(d => { const n = d.querySelectorAll("input:checked").length; d.querySelector(".nsel").textContent = n ? ` · ${n} elegido${n > 1 ? "s" : ""}` : ""; });
    const res = m.querySelector("#cm_res"), okb = m.querySelector("#cm_ok");
    if (ms.length < 2 || ms.length > 4) { actual = null; okb.disabled = true; res.innerHTML = `<p class="muted">${ms.length < 2 ? "Elige al menos 2." : "Como máximo 4."}</p>`; return; }
    const r = ms.length === 2 ? puntuarPareja(ms[0], ms[1]) : puntuarGrupo(ms);
    actual = { clave: claveGrupo(ids), miembros: ms, ...r }; okb.disabled = false;
    res.innerHTML = tarjetaPropuesta(actual).replace(/<div class="packacts">[\s\S]*?<\/div>/, "");
  };
  m.querySelectorAll(".elegir input").forEach(i => i.onchange = calc); calc();
  m.querySelector("#cm_ok").onclick = () => { if (actual) formAprobar(actual); };
  if (pr.manual) m.querySelector("#cm_ok").textContent = "Continuar";
}

/** Editar una pareja o grupo: nombre, profesora, horario, prueba o fija e integrantes. */
function formEditarGrupo(id){
  const g = (S.rincon.grupos || []).find(x => x.id === id); if (!g) return;
  const hoy = hoyK(), al = new Map(alumnadoIrene().map(a => [a.id, a]));
  const actuales = (g.miembros || []).filter(m => !m.hasta || m.hasta > hoy).map(m => al.get(m.alumnoId)).filter(Boolean);
  const ocupados = enGrupo(), libres = alumnadoIrene().filter(a => a.estado !== "finalizado" && !ocupados.has(a.id)).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const m = modal(`<h2>Editar ${g.tipo === "pareja" ? "pareja" : "grupo"}</h2>
    <form id="feg" class="fgrid" novalidate>
      <label class="field full">Nombre<input id="eg_nombre" value="${esc(g.nombre)}" maxlength="60"></label>
      <label class="field">Profesora<select id="eg_prof"><option value="${YO}"${g.profesorId === YO ? " selected" : ""}>Sara (yo)</option>${profesoras().map(p => `<option value="${p.id}"${p.id === g.profesorId ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label>
      <label class="field">Horario <span class="muted">(hora de España)</span><input id="eg_hor" value="${esc(g.horario || "")}" maxlength="80" placeholder="Ej.: miércoles 18:00"></label>
      <fieldset class="field full"><legend>Estado</legend><div class="estados">
        <label class="check"><input type="radio" name="eg_est" value="prueba"${g.estado === "prueba" ? " checked" : ""}> En prueba</label>
        <label class="check"><input type="radio" name="eg_est" value="activo"${g.estado === "activo" ? " checked" : ""}> Fija</label></div></fieldset>
      <fieldset class="field full"><legend>Integrantes <span class="muted">(de 2 a 4)</span></legend>
        <ul class="elegir" id="eg_miembros">${actuales.map(a => `<li><label class="check"><input type="checkbox" data-mid="${a.id}" checked> ${esc(nombreCompleto(a))} <span class="muted">${esc(nivelActual(a) || "")}</span></label></li>`).join("")}</ul>
        ${libres.length ? `<label class="field" style="margin-top:8px">Añadir alumno<select id="eg_add"><option value="">—</option>${libres.map(a => `<option value="${a.id}">${esc(nombreCompleto(a))}${(() => { const x = asignacionActual(a.id); return x ? " · " + esc(nombreProf(x.profesorId)) : ""; })()}</option>`).join("")}</select></label>` : ""}</fieldset>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary oliva">Guardar</button></div>
    </form>`);
  const add = m.querySelector("#eg_add");
  if (add) add.onchange = () => {
    const a = al.get(add.value); if (!a) return;
    m.querySelector("#eg_miembros").insertAdjacentHTML("beforeend", `<li><label class="check"><input type="checkbox" data-mid="${a.id}" checked> ${esc(nombreCompleto(a))} <span class="muted">nuevo</span></label></li>`);
    add.querySelector(`option[value="${a.id}"]`).remove(); add.value = "";
  };
  m.querySelector("#feg").onsubmit = e => {
    e.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const nombre = m.querySelector("#eg_nombre").value.trim(), profesorId = m.querySelector("#eg_prof").value;
    const ids = [...m.querySelectorAll("[data-mid]:checked")].map(i => i.dataset.mid);
    if (!nombre) return fail("Escribe un nombre.");
    if (ids.length < 2 || ids.length > 4) return fail("Una pareja o grupo tiene de 2 a 4 alumnos.");
    const antes = new Set(actuales.map(a => a.id));
    const miembros = (g.miembros || []).map(mm => (!mm.hasta || mm.hasta > hoy) && !ids.includes(mm.alumnoId) ? { ...mm, hasta: hoy } : mm);
    for (const id2 of ids) if (!antes.has(id2)) miembros.push({ alumnoId: id2, desde: hoy, hasta: null });
    const datos = { ...sinId(g), nombre, profesorId, horario: m.querySelector("#eg_hor").value.trim(), estado: m.querySelector("input[name=eg_est]:checked").value,
      tipo: ids.length === 2 ? "pareja" : "grupo", tamano: ids.length, miembros };
    const cambios = [{ coleccion: "grupos", id, datos }];
    for (const id2 of ids) { const a = al.get(id2); const act = asignacionActual(id2); if (a && (!act || act.profesorId !== profesorId)) cambios.push(...cambiosAsignar(a, profesorId, null, null)); }
    guardar(cambios, "Editar " + (ids.length === 2 ? "pareja" : "grupo"), `${nombre} guardado.`);
  };
}

function accionGrupo(id, tipo){
  const g = (S.rincon.grupos || []).find(x => x.id === id); if (!g) return;
  if (tipo === "confirmar") guardar([{ coleccion: "grupos", id, datos: { ...sinId(g), estado: "activo" } }], "Confirmar grupo", `${g.nombre}: ya es fijo.`);
  else confirmar("Disolver", `«${esc(g.nombre)}» dejará de estar activo. Sus alumnos volverán a aparecer en las propuestas. Su historial se conserva.`, "Disolver",
    motivo => guardar([{ coleccion: "grupos", id, datos: { ...sinId(g), estado: "finalizado", miembros: (g.miembros || []).map(m => m.hasta ? m : { ...m, hasta: hoyK() }) } }], motivo || "Disolver grupo", `${g.nombre} disuelto.`), true);
}

/* ================= incidencias ================= */
const CATEGORIAS = { asistencia: "Asistencia", horarios: "Horarios", agrupaciones: "Agrupaciones", progreso: "Progreso académico", comunicacion: "Comunicación", profesorado: "Profesorado", otras: "Otras" };
const PRIORIDADES = { alta: ["Alta", "urg"], media: ["Media", "warn"], baja: ["Baja", "mute"] };
const ESTADOS_INC = { pendiente: ["Pendiente", "urg"], revision: ["En revisión", "warn"], resuelta: ["Resuelta", "ok"] };
const incidencias = () => (S.rincon.incidencias || []).slice().sort((a, b) => (a.estado === "resuelta") - (b.estado === "resuelta") || ["alta", "media", "baja"].indexOf(a.prioridad) - ["alta", "media", "baja"].indexOf(b.prioridad) || (a.fecha < b.fecha ? 1 : -1));
const alumnoNombre = id => { const a = (S.rincon.alumnos || []).find(x => x.id === id); return a ? nombreCompleto(a) : ""; };
let fInc = { estado: "abiertas", cat: "", prof: "" };
function vIncidencias(){
  const todas = incidencias();
  const lista = todas.filter(i => (fInc.estado === "todas" || (fInc.estado === "abiertas" ? i.estado !== "resuelta" : i.estado === fInc.estado)) && (!fInc.cat || i.categoria === fInc.cat) && (!fInc.prof || i.profesorId === fInc.prof));
  const opt = (k, list) => list.map(([v, l]) => `<option value="${v}"${fInc[k] === v ? " selected" : ""}>${esc(l)}</option>`).join("");
  return `${aviso()}
  ${headCoord("Incidencias", "Registro de incidencias de la academia con su seguimiento.", puedeEscribir() ? `<button class="btn primary oliva" type="button" id="nuevaInc">+ Nueva incidencia</button>` : "")}
  <div class="tools">
    <select id="iestado" aria-label="Estado">${opt("estado", [["abiertas", `Sin resolver (${todas.filter(i => i.estado !== "resuelta").length})`], ["pendiente", "Pendientes"], ["revision", "En revisión"], ["resuelta", "Resueltas"], ["todas", `Todas (${todas.length})`]])}</select>
    <select id="icat" aria-label="Categoría">${opt("cat", [["", "Todas las categorías"], ...Object.entries(CATEGORIAS)])}</select>
    <select id="iprof" aria-label="Profesora">${opt("prof", [["", "Todas las profesoras"], [YO, "Sara (yo)"], ...profesoras().map(p => [p.id, p.nombre])])}</select>
  </div>
  ${lista.length ? `<div class="twrap"><table class="compacta"><thead><tr><th>Prioridad</th><th>Incidencia</th><th>Categoría</th><th>Alumno / profesora</th><th>Fecha</th><th>Estado</th></tr></thead>
    <tbody>${lista.map(i => `<tr data-inc="${i.id}" tabindex="0" class="franja" style="--pc:${i.profesorId ? colorProf(i.profesorId) : "var(--line)"}">
      <td><span class="pill ${PRIORIDADES[i.prioridad]?.[1] || "mute"}">${PRIORIDADES[i.prioridad]?.[0] || "—"}</span></td>
      <td><b>${esc(i.descripcion.length > 90 ? i.descripcion.slice(0, 90) + "…" : i.descripcion)}</b>${i.estado === "resuelta" && i.solucion ? `<small>Solución: ${esc(i.solucion)}</small>` : ""}</td>
      <td>${esc(CATEGORIAS[i.categoria] || "—")}</td>
      <td>${i.alumnoId ? esc(alumnoNombre(i.alumnoId)) : ""}${i.profesorId ? `<div>${etiquetaProf(i.profesorId)}</div>` : ""}</td>
      <td><small>${fechaCorta(i.fecha)}${i.fechaResolucion ? "<br>resuelta " + fechaCorta(i.fechaResolucion) : ""}</small></td>
      <td><span class="pill ${ESTADOS_INC[i.estado]?.[1] || "mute"}">${ESTADOS_INC[i.estado]?.[0] || "—"}</span>${i.responsable ? `<small>${esc(i.responsable)}</small>` : ""}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="empty">${todas.length ? "Ninguna incidencia con estos filtros." : "Todavía no hay incidencias."}</p>`}`;
}
function formIncidencia(inc, preset = {}){
  const nueva = !inc, v = inc || { fecha: hoyK(), categoria: "otras", prioridad: "media", estado: "pendiente", descripcion: "", responsable: "Sara", solucion: "", fechaResolucion: "", alumnoId: preset.alumnoId || "", profesorId: preset.profesorId || "" };
  const al = alumnadoIrene().slice().sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const m = modal(`<h2>${nueva ? "Nueva incidencia" : "Incidencia"}</h2>
    <form id="fi" class="fgrid" novalidate>
      <label class="field full">Descripción<textarea id="i_desc" rows="3" maxlength="1500">${esc(v.descripcion)}</textarea></label>
      <label class="field">Alumno (opcional)<select id="i_al"><option value="">—</option>${al.map(a => `<option value="${a.id}"${a.id === v.alumnoId ? " selected" : ""}>${esc(nombreCompleto(a))}</option>`).join("")}</select></label>
      <label class="field">Profesora (opcional)<select id="i_prof"><option value="">—</option><option value="${YO}"${v.profesorId === YO ? " selected" : ""}>Sara (yo)</option>${profesoras().map(p => `<option value="${p.id}"${p.id === v.profesorId ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label>
      <label class="field">Categoría<select id="i_cat">${Object.entries(CATEGORIAS).map(([k, l]) => `<option value="${k}"${k === v.categoria ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Prioridad<select id="i_pri">${Object.entries(PRIORIDADES).map(([k, [l]]) => `<option value="${k}"${k === v.prioridad ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Fecha<input id="i_fecha" type="date" value="${esc(v.fecha)}"></label>
      <label class="field">Estado<select id="i_est">${Object.entries(ESTADOS_INC).map(([k, [l]]) => `<option value="${k}"${k === v.estado ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Responsable<input id="i_resp" value="${esc(v.responsable || "")}" maxlength="60"></label>
      <label class="field full" id="i_sol_box">Solución adoptada<textarea id="i_sol" rows="2" maxlength="1000">${esc(v.solucion || "")}</textarea></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full">${nueva ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="i_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary oliva">Guardar</button></div>
    </form>`);
  const est = m.querySelector("#i_est"), alSel = m.querySelector("#i_al"), prSel = m.querySelector("#i_prof");
  alSel.onchange = () => { if (!prSel.value && alSel.value) { const x = asignacionActual(alSel.value); if (x) prSel.value = x.profesorId; } };
  const b = m.querySelector("#i_borrar");
  if (b) b.onclick = () => confirmar("Eliminar incidencia", "Se borrará esta incidencia. No se puede deshacer.", "Eliminar", mot => guardar([{ coleccion: "incidencias", id: inc.id, datos: null }], mot || "Eliminar incidencia", "Incidencia eliminada."), true);
  m.querySelector("#fi").onsubmit = e => {
    e.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const descripcion = m.querySelector("#i_desc").value.trim(), fecha = m.querySelector("#i_fecha").value;
    if (!descripcion) return fail("Describe la incidencia.");
    if (!fecha) return fail("Indica la fecha.");
    const resuelta = est.value === "resuelta";
    const datos = { ...(inc ? sinId(inc) : { creadoEn: Date.now() }), descripcion, fecha, alumnoId: alSel.value || null, profesorId: prSel.value || null,
      categoria: m.querySelector("#i_cat").value, prioridad: m.querySelector("#i_pri").value, estado: est.value, responsable: m.querySelector("#i_resp").value.trim(),
      solucion: m.querySelector("#i_sol").value.trim(), fechaResolucion: resuelta ? (inc && inc.fechaResolucion) || hoyK() : null };
    guardar([{ coleccion: "incidencias", id: inc ? inc.id : D.nuevoId("incidencias", "in"), nuevo: nueva, datos }], nueva ? "Nueva incidencia" : "Editar incidencia", nueva ? "Incidencia registrada." : "Incidencia guardada.");
  };
}

/* ================= informes ================= */
function csvDescarga(nombre, filas){
  const q = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + filas.map(r => r.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function datosInforme(){
  const al = alumnadoIrene().filter(a => a.estado !== "finalizado");
  return al.map(a => { const act = asignacionActual(a.id), c = companeros(a.id);
    return { a, prof: act ? act.profesorId : (misAlumnos().some(x => x.id === a.id) ? YO : ""), mod: modalidadDe(a), nivel: nivelActual(a) || "Sin nivel", prueba: !!(c && c.g.estado === "prueba"), con: c ? nombresY(c.otros.map(nombreCompleto)) : "" }; });
}
function vInformes(){
  const d = datosInforme(), profs = [YO, ...profesoras().map(p => p.id)];
  const cuenta = f => d.filter(f).length;
  const barra = (n, max, color) => `<span class="bar"><b style="width:${max ? Math.round(n / max * 100) : 0}%;background:${color}"></b></span>`;
  const porProf = profs.map(id => ({ id, n: cuenta(x => x.prof === id), ind: cuenta(x => x.prof === id && x.mod === "individual"), par: cuenta(x => x.prof === id && x.mod === "pareja"), gru: cuenta(x => x.prof === id && x.mod.startsWith("grupo")) })).filter(x => x.n);
  const maxP = Math.max(1, ...porProf.map(x => x.n));
  const niveles = [...NIVELES, "Sin nivel"].map(n => ({ n, c: cuenta(x => x.nivel === n) })).filter(x => x.c), maxN = Math.max(1, ...niveles.map(x => x.c));
  const g = gruposVivos(), parejas = g.filter(x => x.tipo === "pareja"), grupos = g.filter(x => x.tipo !== "pareja");
  const pend = alumnadoIrene().filter(a => a.estado === "pendiente" || (a.estado === "activo" && !asignacionActual(a.id) && !misAlumnos().some(x => x.id === a.id)));
  // disponibilidad de los alumnos sin pareja ni grupo, por día
  const libres = new Set(d.filter(x => x.mod === "individual" && !x.a.soloIndividual).map(x => x.a.id));
  const dias = [1, 2, 3, 4, 5, 6, 7].map(dia => ({ dia, c: (S.rincon.disponibilidad || []).filter(x => libres.has(x.id) && (x.franjas || []).some(f => f.dia === dia)).length }));
  const maxD = Math.max(1, ...dias.map(x => x.c));
  // matrícula: altas por mes (12 meses)
  const hoyMes = mesKey(new Date()), meses = Array.from({ length: 12 }, (_, i) => sumarMes(hoyMes, i - 11));
  const altas = meses.map(mm => alumnadoIrene().filter(a => a.creadoEn && mesKey(new Date(a.creadoEn)) === mm).length), maxA = Math.max(1, ...altas);
  const carga = cargaProfesores().filter(x => x.cap);
  return `${aviso()}
  ${headCoord("Informes", "Spanish with Irene: alumnado activo de todas las profesoras, incluidos tus alumnos.", `<button class="btn" type="button" id="csvAlumnado">Descargar alumnado (CSV)</button>`)}
  <div class="ledger">
    <div><span class="v">${d.length}</span><span class="l">Alumnos</span></div>
    <div><span class="v">${cuenta(x => x.mod === "individual")}</span><span class="l">Individuales</span></div>
    <div><span class="v">${parejas.length}</span><span class="l">Parejas</span></div>
    <div><span class="v">${grupos.length}</span><span class="l">Grupos</span></div>
    <div class="warn"><span class="v">${cuenta(x => x.prueba)}</span><span class="l">Alumnos en prueba</span></div>
    <div class="urg"><span class="v">${pend.length}</span><span class="l">Pendientes de asignación</span></div>
  </div>
  <div class="cols">
    <section class="section"><header><h2>Alumnos por profesora</h2></header>
      <div class="load">${porProf.map(x => `<div class="row"><span>${etiquetaProf(x.id)}</span>${barra(x.n, maxP, colorProf(x.id))}<span class="num">${x.n}</span></div><p class="muted" style="font-size:.78rem;margin:-6px 0 4px">${x.ind} individual · ${x.par} en pareja · ${x.gru} en grupo</p>`).join("") || `<p class="empty">Sin datos.</p>`}</div></section>
    <section class="section"><header><h2>Alumnos por nivel</h2></header>
      <div class="load">${niveles.map(x => `<div class="row"><span>${x.n}</span>${barra(x.c, maxN, "var(--oliva)")}<span class="num">${x.c}</span></div>`).join("") || `<p class="empty">Sin datos.</p>`}</div></section>
  </div>
  <div class="cols">
    <section class="section"><header><h2>Disponibilidad de alumnos sin pareja</h2><span class="muted" style="font-size:.8rem">por día</span></header>
      <div class="load">${dias.map(x => `<div class="row"><span>${DIAS[x.dia]}</span>${barra(x.c, maxD, "var(--terracota)")}<span class="num">${x.c}</span></div>`).join("")}</div>
      <p class="note">Los días con más alumnos libres son los mejores para formar nuevas parejas o grupos.</p></section>
    <section class="section"><header><h2>Ocupación del profesorado</h2></header>
      ${carga.length ? `<div class="load">${carga.map(x => `<div class="row"><span>${etiquetaProf(x.p.id)}</span>${barra(x.n, x.cap, x.lleno ? "var(--terracota)" : colorProf(x.p.id))}<span class="num">${x.n}/${x.cap}</span></div>`).join("")}</div>` : `<p class="empty">Indica un máximo de alumnos en la ficha de cada profesora para ver su ocupación.</p>`}</section>
  </div>
  <section class="section chart"><header><h2>Evolución de la matrícula</h2><span class="muted" style="font-size:.8rem">altas por mes en Mi rincón de profe</span></header>
    <div class="load">${meses.map((mm, i) => `<div class="row"><span>${cap(MN[Number(mm.slice(5)) - 1].slice(0, 3))} ${mm.slice(2, 4)}</span>${barra(altas[i], maxA, "var(--oliva)")}<span class="num">${altas[i]}</span></div>`).join("")}</div></section>
  ${pend.length ? `<section class="section"><header><h2>Pendientes de asignación</h2></header><ul class="alerts">${pend.map(a => `<li><span class="dot urgent"></span><div><b>${esc(nombreCompleto(a))}</b><small>${esc(nivelActual(a) || "Sin nivel")}${textoFranjas(disponibilidadDe(a.id)) ? " · " + esc(textoFranjas(disponibilidadDe(a.id))) : ""}</small></div><span></span></li>`).join("")}</ul></section>` : ""}`;
}
function csvAlumnado(){
  const filas = [["Alumno", "Profesora", "Nivel", "Modalidad", "Con", "En prueba", "Estado", "Edad", "Disponibilidad"]];
  for (const x of datosInforme().sort((a, b) => nombreCompleto(a.a).localeCompare(nombreCompleto(b.a), "es")))
    filas.push([nombreCompleto(x.a), x.prof ? nombreProf(x.prof) : "", x.nivel, modLabel(x.mod), x.con, x.prueba ? "sí" : "", ESTADOS_ALUMNO[x.a.estado] || "", x.a.edad ?? "", textoFranjas(disponibilidadDe(x.a.id))]);
  csvDescarga(`alumnado-irene-${hoyK()}.csv`, filas);
}

const PEND = {
  "coord-seguimiento": ["Jefa de estudios", "Seguimiento académico", "Evolución del alumnado y quién necesita seguimiento."],
  "conf-niveles": ["Configuración", "Niveles", "A1, A2 y B1."],
  "conf-modalidades": ["Configuración", "Modalidades", "Individual, pareja (en la agenda, «Workshop») y grupo."],
  "conf-estados": ["Configuración", "Estados", "Estados de alumnos, packs y clases."]
};
function vPend(id){
  const [eyebrow, title, intro] = PEND[id];
  const col = eyebrow === "Jefa de estudios" ? "var(--oliva)" : eyebrow === "Mi espacio de profe" ? "var(--burdeos)" : "";
  return `${aviso()}${head(eyebrow, title, esc(intro), `<span class="phase">${eyebrow === "Jefa de estudios" ? "Fase 5" : "Próximos pasos de la fase 4"}</span>`, col)}`;
}

/* ================= escritura: fichas, alias y configuración ================= */
const NIVELES = ["A1", "A2", "B1"];
const ESTADOS_ALUMNO = { activo: "Activo", pausa: "En pausa", finalizado: "Finalizado", propuesta: "Propuesta", temporal: "Temporal", pendiente: "Pendiente de asignación" };
const YO = "pr_sara";
const puedeEscribir = () => S.sesion === "demo" || (S.sesion === "dentro" && !S.rinconDenegado && "alumnos" in S.rincon);
const configurado = () => (S.rincon.academias || []).length > 0;

/** Lo que se guarda la primera vez: academias, tarifas, ajustes generales y tu ficha de profesora. */
const TARIFAS_BASE = (() => { const IRE = "spanish-with-irene", LSI = "lsi-karmele", desde = "2026-01-01"; return [
    { coleccion: "tarifas", id: "irene-2026", nuevo: true, datos: { academiaId: IRE, nombre: "Clases Spanish with Irene", concepto: "honorarios_profesora", tipo: "por_clase_escalonada",
      contador: "acumulado_alumno", reglaPareja: "si_alguno_supera_tramo", moneda: "EUR", vigenteDesde: desde,
      tramos: [{ desdeClase: 1, hastaClase: 12, individual: 17, pareja: 21 }, { desdeClase: 13, hastaClase: null, individual: 19, pareja: 23 }] } },
    { coleccion: "tarifas", id: "lsi-adultos-2026", nuevo: true, datos: { academiaId: LSI, nombre: "Pack adultos", categoria: "adultos", tipo: "pack", clases: 10, precio: 180, moneda: "EUR", vigenteDesde: desde } },
    { coleccion: "tarifas", id: "lsi-apoyo-2026", nuevo: true, datos: { academiaId: LSI, nombre: "Pack apoyo", categoria: "apoyo", tipo: "pack", clases: 10, precio: 190, moneda: "EUR", vigenteDesde: desde } },
    { coleccion: "tarifas", id: "lsi-suelta-2026", nuevo: true, datos: { academiaId: LSI, nombre: "Clase suelta", tipo: "por_clase_duracion", precios: [{ minutos: 45, precio: 15 }, { minutos: 60, precio: 19 }], moneda: "EUR", vigenteDesde: desde } }
]; })();
function baseInicial(){
  if (configurado()) return [];
  const ac = academias();
  const out = ac.map(a => ({ coleccion: "academias", id: a.id, nuevo: true, datos: {
    nombre: a.nombre, nombreCorto: a.corto, tiposAgenda: a.tiposAgenda, enMiEspacio: a.enMiEspacio, coordinada: a.coordinada, packsHabituales: a.packsHabituales, activa: true } }));
  const IRE = "spanish-with-irene", LSI = "lsi-karmele", desde = "2026-01-01";
  out.push(
    ...TARIFAS_BASE,
    { coleccion: "config", id: "general", nuevo: true, datos: { umbrales: { renovacion: 3, urgente: 1 }, niveles: NIVELES, nivelesDestrezas: NIVELES,
      destrezas: ["CL", "CA", "EE", "EO", "IO"], modalidades: ["individual", "pareja", "grupo3", "grupo4"] } }
  );
  if (!(S.rincon.profesores || []).some(p => p.id === YO))
    out.push({ coleccion: "profesores", id: YO, nuevo: true, datos: { nombre: "Sara", esYo: true, academias: [IRE, LSI], niveles: NIVELES, modalidades: ["individual", "pareja", "grupo3", "grupo4"], activo: true } });
  return out;
}

/* deshacer: solo para cambios del horario (colocar, mover, quitar, disponibles) */
const pilaDeshacer = [];
async function guardar(cambios, motivo, ok, esDeshacer){
  const deshacible = !esDeshacer && cambios.length && cambios.every(c => c.coleccion === "horarios");
  const antes = deshacible ? cambios.map(c => { const prev = (S.rincon.horarios || []).find(x => x.id === c.id); return { coleccion: "horarios", id: c.id, nuevo: !prev ? false : c.datos === null, datos: prev ? sinId(prev) : null }; }) : null;
  try { await D.guardar(cambios, motivo); cerrarModal();
    if (antes) { pilaDeshacer.push({ cambios: antes, motivo }); if (pilaDeshacer.length > 30) pilaDeshacer.shift(); }
    if (ok) flash(ok); else if (antes) render(); }
  catch (e) {
    console.error("No se pudo guardar:", e);
    const err = document.querySelector("#f_err");
    const msg = D.esPermisoDenegado && D.esPermisoDenegado(e) ? "No hay permiso para guardar. ¿Están publicadas las reglas nuevas en Firebase?" : "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.";
    if (err) { err.textContent = msg; err.hidden = false; } else flash(msg);
  }
}

function deshacer(){
  const u = pilaDeshacer.pop(); if (!u) return;
  guardar(u.cambios, "Deshacer: " + (u.motivo || ""), `Deshecho: ${(u.motivo || "último cambio").toLowerCase()}.`, true);
}
const botonDeshacer = () => puedeEscribir() ? `<button class="btn" type="button" id="deshacerBtn"${pilaDeshacer.length ? ` title="Deshacer: ${esc((pilaDeshacer[pilaDeshacer.length - 1].motivo || "").toLowerCase())} (Ctrl+Z)"` : " disabled"}>↶ Deshacer</button>` : "";
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && (/^(coord|profe)-horario/.test(location.hash.slice(1))) && !document.querySelector(".modal") && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) { e.preventDefault(); deshacer(); }
});
let flashMsg = "";
function flash(msg){ flashMsg = msg; render(); setTimeout(() => { if (flashMsg === msg) { flashMsg = ""; render(); } }, 4000); }

function modal(html){
  $("#modalRoot").innerHTML = `<div class="scrim" id="mscrim"></div><div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  $("#mscrim").onclick = cerrarModal;
  const m = $("#modalRoot .modal");
  m.querySelectorAll("[data-cerrar]").forEach(b => b.onclick = cerrarModal);
  const f = m.querySelector("input, select"); if (f) setTimeout(() => f.focus(), 0);
  return m;
}
function cerrarModal(){ $("#modalRoot").innerHTML = ""; }

const misAcademias = () => academias().filter(a => a.enMiEspacio);
const aliasDe = alumnoId => (S.rincon.alias || []).filter(a => a.alumnoId === alumnoId || (a.alumnoIds || []).includes(alumnoId));
const nombreCompleto = a => [a.nombre, a.apellidos].filter(Boolean).join(" ");
const misAlumnos = () => {
  const asig = (S.rincon.asignaciones || []).filter(x => x.destino && x.destino.tipo === "alumno"), hoy = dayKey(new Date());
  const actual = new Map(), mioAlgunaVez = new Set();
  for (const x of asig) { if (x.profesorId === YO) mioAlgunaVez.add(x.destino.id); if (!x.hasta || x.hasta > hoy) actual.set(x.destino.id, x.profesorId); }
  const mios = new Set([...mioAlgunaVez].filter(id => !actual.has(id) || actual.get(id) === YO));
  const enMi = new Set(misAcademias().map(a => a.id));
  return (S.rincon.alumnos || []).filter(a => enMi.has(a.academiaId) && mios.has(a.id));
};

/** Formulario de ficha. preset: { nombre, academiaId, aliasTexto, modalidad, desde } para crearla desde un nombre de la agenda. */
function formFicha(alumno, preset = {}){
  const nuevo = !alumno;
  const v = Object.assign({ nombre: "", apellidos: "", academiaId: misAcademias()[0].id, nivelInicial: "", estado: "activo", modoPago: "pack",
    nacionalidad: "", lenguaMaterna: "", clasesPreviasTarifa: null }, alumno || {}, nuevo ? preset : {});
  if (nuevo && preset.academiaId === "spanish-with-irene") v.modoPago = "pack";
  const prev = v.clasesPreviasTarifa || {};
  const m = modal(`
    <h2>${nuevo ? "Nueva ficha" : "Editar ficha"}</h2>
    ${preset.aliasTexto ? `<p class="muted">Se vinculará con «<b>${esc(preset.aliasTexto)}</b>» de la agenda: sus clases empezarán a contar en cuanto guardes.</p>` : ""}
    <form id="ff" class="fgrid" autocomplete="off" novalidate>
      <label class="field">Nombre<input id="f_nombre" value="${esc(v.nombre)}" maxlength="60" required></label>
      <label class="field">Apellidos<input id="f_apellidos" value="${esc(v.apellidos)}" maxlength="80"></label>
      <label class="field">Academia<select id="f_ac"${preset.academiaId || !nuevo ? " disabled" : ""}>${misAcademias().map(a => `<option value="${a.id}"${a.id === v.academiaId ? " selected" : ""}>${esc(a.nombre)}</option>`).join("")}</select></label>
      <label class="field">Nivel inicial<select id="f_nivel"><option value="">Sin nivel</option>${NIVELES.map(n => `<option${n === v.nivelInicial ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="field">Forma de pago<select id="f_pago"><option value="pack"${v.modoPago === "pack" ? " selected" : ""}>Con pack</option><option value="por_clase"${v.modoPago === "por_clase" ? " selected" : ""}>Clase a clase</option></select></label>
      <label class="field">Estado<select id="f_estado">${Object.entries(ESTADOS_ALUMNO).filter(([k]) => ["activo", "pausa", "finalizado", "temporal"].includes(k)).map(([k, l]) => `<option value="${k}"${k === v.estado ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Nacionalidad<input id="f_nac" value="${esc(v.nacionalidad)}" maxlength="40"></label>
      <label class="field">Lengua materna<input id="f_lengua" value="${esc(v.lenguaMaterna)}" maxlength="40"></label>
      <label class="field full" id="f_prev_box">Clases anteriormente dadas <span class="muted">Las que hizo contigo antes de apuntarlas en la agenda. Sirve para saber si cobras 17 € o 19 €. Si es nuevo, déjalo vacío.</span>
        <input id="f_prev_n" type="number" min="0" step="1" value="${prev.clases ?? ""}" placeholder="0" style="max-width:140px"></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full">${nuevo ? "" : `<span class="mfoot-izq"><button type="button" class="link" id="e_fusion">Fusionar con otra ficha</button><button type="button" class="link danger-l" id="e_borrar">Eliminar ficha</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  if (!nuevo) { m.querySelector("#e_fusion").onclick = () => formFusionar(alumno); m.querySelector("#e_borrar").onclick = () => eliminarFicha(alumno); }
  const acSel = m.querySelector("#f_ac"), box = m.querySelector("#f_prev_box");
  const upd = () => { box.hidden = acSel.value !== "spanish-with-irene"; };
  acSel.onchange = upd; upd();
  m.querySelector("#ff").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const d = {
      nombre: m.querySelector("#f_nombre").value.trim(), apellidos: m.querySelector("#f_apellidos").value.trim(),
      academiaId: acSel.value, nivelInicial: m.querySelector("#f_nivel").value, modoPago: m.querySelector("#f_pago").value,
      estado: m.querySelector("#f_estado").value,
      nacionalidad: m.querySelector("#f_nac").value.trim(), lenguaMaterna: m.querySelector("#f_lengua").value.trim()
    };
    if (!d.nombre) return fail("Escribe el nombre del alumno.");
    const pn = m.querySelector("#f_prev_n").value.trim();
    if (d.academiaId === "spanish-with-irene" && pn) {
      const n = Number(pn);
      if (!Number.isInteger(n) || n < 0) return fail("Las clases anteriores tienen que ser un número entero, por ejemplo 20.");
      // Se suman antes de la primera clase del alumno en la agenda: sin fecha que rellenar.
      d.clasesPreviasTarifa = n > 0 ? { clases: n } : null;
    } else d.clasesPreviasTarifa = null;
    if (nuevo) {
      const id = D.nuevoId("alumnos", "al");
      const cambios = [...baseInicial(), { coleccion: "alumnos", id, nuevo: true, datos: { ...d, creadoEn: Date.now() } },
        { coleccion: "asignaciones", id: D.nuevoId("asignaciones", "as"), nuevo: true, datos: { destino: { tipo: "alumno", id }, profesorId: YO,
          modalidad: preset.modalidad || "individual", estado: "confirmada", desde: preset.fechaIncorporacion || dayKey(new Date()), hasta: null } }];
      if (preset.aliasTexto) cambios.push({ coleccion: "alias", id: aliasId(d.academiaId, preset.aliasTexto), nuevo: true,
        datos: { academiaId: d.academiaId, texto: preset.aliasTexto, tipo: "alumno", alumnoId: id } });
      guardar(cambios, "Nueva ficha", `Ficha de ${d.nombre} creada.`);
    } else {
      const { id, actualizadoEn, ...antes } = alumno; void actualizadoEn;
      guardar([{ coleccion: "alumnos", id, datos: { ...antes, ...d, academiaId: alumno.academiaId } }], "Editar ficha", "Ficha guardada.");
    }
  };
}

/** Vincular un nombre de la agenda a una ficha existente de la misma academia. */
function formVincular(x){
  const fichas = (S.rincon.alumnos || []).filter(a => a.academiaId === x.academiaId).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  if (!fichas.length) { flash(`Todavía no hay fichas de ${acad(x.academiaId).nombre}. Crea primero una ficha.`); return; }
  const m = modal(`
    <h2>Vincular «${esc(x.texto)}»</h2>
    <p class="muted">Elige la ficha de ${esc(acad(x.academiaId).nombre)} a la que corresponde este nombre. Sus ${plural(x.eventos.length, "clase", "clases")} contarán para ese alumno.</p>
    <form id="fv" class="fgrid" novalidate>
      <label class="field full">Ficha<select id="v_al">${fichas.map(a => `<option value="${a.id}">${esc(nombreCompleto(a))}${aliasDe(a.id).length ? ` (en la agenda: ${esc(aliasDe(a.id).map(z => z.texto).join(", "))})` : ""}</option>`).join("")}</select></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Vincular</button></div>
    </form>`);
  m.querySelector("#fv").onsubmit = ev => {
    ev.preventDefault();
    const alumnoId = m.querySelector("#v_al").value, a = fichas.find(f => f.id === alumnoId);
    guardar([{ coleccion: "alias", id: aliasId(x.academiaId, x.texto), nuevo: true, datos: { academiaId: x.academiaId, texto: x.texto, tipo: "alumno", alumnoId } }],
      "Vincular nombre", `«${x.texto}» vinculado a ${nombreCompleto(a)}.`);
  };
}

/** «Alex- Joe», «Alex y Joe», «Alex, Joe»… → ["Alex", "Joe"]. Solo sugiere; la agenda no se toca. */
function sugerirNombres(texto){
  return String(texto).split(/\s*(?:[-–—,;\/+&·]|\s+y\s+|\s+e\s+)\s*/i).map(s => s.trim()).filter(s => s.length > 1);
}

/** Un nombre de la agenda con varias personas: una ficha individual para cada una. */
function formSeparar(x){
  const partes = sugerirNombres(x.texto);
  const fichas = (S.rincon.alumnos || []).filter(a => a.academiaId === x.academiaId).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const parecida = n => fichas.find(a => a.nombre.toLowerCase() === n.toLowerCase() || aliasDe(a.id).some(z => z.texto.toLowerCase() === n.toLowerCase()));
  const evs = x.eventos.map(id => modelo().eventos.find(e => e.id === id)).filter(Boolean).sort((a, b) => a.date < b.date ? -1 : 1);
  const m = modal(`
    <h2>Separar «${esc(x.texto)}»</h2>
    <p class="muted">Cada persona tendrá su propia ficha. En cada clase «${esc(x.texto)}» se descontará una clase del pack de cada uno y contará como clase en pareja.</p>
    <form id="fs" class="fgrid" novalidate>
      ${partes.map((p, i) => { const sug = parecida(p); return `<fieldset class="field full persona"><legend>Persona ${i + 1}</legend>
        <div class="row2"><label class="field">Ficha<select data-modo="${i}"><option value="nueva"${sug ? "" : " selected"}>Crear ficha nueva</option>${fichas.map(a => `<option value="${a.id}"${sug && sug.id === a.id ? " selected" : ""}>${esc(nombreCompleto(a))}</option>`).join("")}</select></label>
        <label class="field" data-nombre-box="${i}">Nombre<input data-nombre="${i}" value="${esc(p)}" maxlength="60"></label></div></fieldset>`; }).join("")}
      <label class="field">Nivel inicial (fichas nuevas)<select id="s_nivel"><option value="">Sin nivel</option>${NIVELES.map(n => `<option>${n}</option>`).join("")}</select></label>
      <label class="field">Forma de pago (fichas nuevas)<select id="s_pago"><option value="pack">Con pack</option><option value="por_clase">Clase a clase</option></select></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const sync = () => m.querySelectorAll("[data-modo]").forEach(s => { m.querySelector(`[data-nombre-box="${s.dataset.modo}"]`).hidden = s.value !== "nueva"; });
  m.querySelectorAll("[data-modo]").forEach(s => s.onchange = sync); sync();
  m.querySelector("#fs").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const cambios = [...baseInicial()], ids = [], nuevos = [];
    for (const s of m.querySelectorAll("[data-modo]")) {
      if (s.value !== "nueva") { ids.push(s.value); continue; }
      const nombre = m.querySelector(`[data-nombre="${s.dataset.modo}"]`).value.trim();
      if (!nombre) return fail("Escribe el nombre de cada persona nueva.");
      const id = D.nuevoId("alumnos", "al"), desde = evs[0] ? evs[0].date : dayKey(new Date());
      ids.push(id); nuevos.push(nombre);
      cambios.push({ coleccion: "alumnos", id, nuevo: true, datos: { nombre, apellidos: "", academiaId: x.academiaId, nivelInicial: m.querySelector("#s_nivel").value,
        modoPago: m.querySelector("#s_pago").value, estado: "activo", nacionalidad: "", lenguaMaterna: "", clasesPreviasTarifa: null, creadoEn: Date.now() } });
      cambios.push({ coleccion: "asignaciones", id: D.nuevoId("asignaciones", "as"), nuevo: true, datos: { destino: { tipo: "alumno", id }, profesorId: YO,
        modalidad: "pareja", estado: "confirmada", desde, hasta: null } });
    }
    if (new Set(ids).size !== ids.length) return fail("Has elegido la misma ficha dos veces.");
    cambios.push({ coleccion: "alias", id: aliasId(x.academiaId, x.texto), nuevo: true, datos: { academiaId: x.academiaId, texto: x.texto, tipo: "varios", alumnoIds: ids } });
    guardar(cambios, "Separar nombre de pareja", `«${x.texto}» separado en ${ids.length} fichas individuales${nuevos.length ? " (nuevas: " + nuevos.join(", ") + ")" : ""}.`);
  };
}

function quitarAlias(al){
  guardar([{ coleccion: "alias", id: al.id, datos: null }], "Desvincular nombre", `«${al.texto}» vuelve a Nombres sin vincular.`);
}

/* ================= estados de cada clase ================= */
const ETIQUETA = { impartida: "Impartida", cancelada_cuenta: "Cancelada (cuenta)", cancelada: "Cancelada", recuperacion: "Recuperación" };
const CSS_ESTADO = { impartida: "st-activo", cancelada_cuenta: "st-propuesta", cancelada: "st-pausa", recuperacion: "st-activo" };
/** Etiqueta del estado de un alumno en una clase (consumo del motor). */
function etiquetaConsumo(c){
  if (c.prevista) return c.estado !== "impartida" ? `<span class="state st-pausa">Prevista · ${ETIQUETA[c.estado]}</span>` : '<span class="state st-pausa">Prevista</span>';
  if (c.estado === "recuperacion" && !c.cuenta) return `<span class="state st-pausa" title="No descuenta: la clase original ya contaba">Recuperación (no cuenta)</span>`;
  return `<span class="state ${CSS_ESTADO[c.estado]}">${ETIQUETA[c.estado]}</span>`;
}
function estadoSesion(s){
  const m = modelo(), al = new Map((S.rincon.alumnos || []).map(a => [a.id, a]));
  const cs = m.consumos.filter(c => c.eventId === s.ev.id);
  if (!cs.length) return s.pasada ? '<span class="state st-activo">Impartida</span>' : '<span class="state st-pausa">Prevista</span>';
  if (cs.every(c => c.estado === "impartida")) return etiquetaConsumo(cs[0]);
  return cs.map(c => `<span class="estado-al">${cs.length > 1 ? esc(al.get(c.alumnoId)?.nombre || "?") + ": " : ""}${etiquetaConsumo(c)}</span>`).join("");
}

/** Marcar estados, recuperación, contenido y observaciones de una clase. */
function formClase(eventId){
  const m = modelo(), s = m.sesiones.find(x => x.ev.id === eventId); if (!s) return;
  const reg = m.datos.registros.get(eventId) || {}, porAl = reg.porAlumno || {};
  const al = new Map((S.rincon.alumnos || []).map(a => [a.id, a]));
  // Clases que se pueden recuperar: canceladas del mismo alumno, anteriores a esta y sin otra recuperación.
  const yaRecuperadas = new Map();
  for (const [id, r] of m.datos.registros) if (id !== eventId) for (const [a, x] of Object.entries(r.porAlumno || {})) if (x.estado === "recuperacion" && x.recuperaDe) yaRecuperadas.set(a + "|" + x.recuperaDe, id);
  const candidatas = alumnoId => m.consumos.filter(c => c.alumnoId === alumnoId && c.eventId !== eventId && ["cancelada", "cancelada_cuenta"].includes(c.estado)
    && c.fecha <= s.ev.date && !yaRecuperadas.has(alumnoId + "|" + c.eventId)).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  const filaAl = id => { const r = porAl[id] || {}, est = r.estado || "impartida", cand = candidatas(id);
    return `<fieldset class="field full persona" data-al="${esc(id)}"><legend>${esc(nombreCompleto(al.get(id) || { nombre: "?" }))}</legend>
      <div class="estados">${Object.entries(ETIQUETA).map(([k, l]) => `<label class="check"><input type="radio" name="e_${esc(id)}" value="${k}"${k === est ? " checked" : ""}> ${l}</label>`).join("")}</div>
      <div class="row2"><label class="field" data-recup>Recupera la clase del<select data-recupera>${cand.length ? cand.map(c => `<option value="${esc(c.eventId)}"${c.eventId === r.recuperaDe ? " selected" : ""}>${fechaCorta(c.fecha)} · ${ETIQUETA[c.estado]}</option>`).join("") : '<option value="">No hay clases canceladas para recuperar</option>'}</select></label>
      <label class="field">Nota (opcional)<input data-nota value="${esc(r.nota || "")}" maxlength="140" placeholder="Ej.: avisó tarde, urgencia familiar"></label></div></fieldset>`; };
  const ayuda = `<details class="ayuda"><summary>¿Qué cuenta cada estado?</summary><ul>
    <li><b>Impartida:</b> descuenta 1 del pack y se factura.</li><li><b>Cancelada (cuenta):</b> canceló tarde o no la recupera. Descuenta y se factura.</li>
    <li><b>Cancelada:</b> no descuenta ni se factura. Si la recupera más adelante, marca la nueva clase como Recuperación.</li>
    <li><b>Recuperación:</b> recupera una clase cancelada. La original y su recuperación cuentan 1 en total.</li>
    ${s.p.modalidad === "pareja" ? "<li>En pareja: si solo cuenta uno de los dos, en Irene se factura como clase individual.</li>" : ""}</ul></details>`;
  const md = modal(`
    <h2>Clase del ${fechaCorta(s.ev.date)} · ${esc(s.ev.start)}–${esc(s.ev.end)}</h2>
    <p class="muted">${esc(s.ev.title)} · ${esc(acad(s.academiaId).nombre)} · ${cap(s.p.modalidad)}${s.pasada ? "" : " · todavía no se ha dado"}</p>
    <form id="fc" class="fgrid" novalidate>
      ${s.p.alumnos.length ? s.p.alumnos.map(filaAl).join("") : ""}
      ${s.p.sinVincular.length ? `<p class="banner full">${s.p.sinVincular.map(n => "«" + esc(n) + "»").join(", ")} sin vincular: vincúlalo en «Nombres sin vincular» para poder marcar su estado.</p>` : ""}
      ${ayuda}
      <label class="field full">Contenido trabajado<input id="c_cont" value="${esc(reg.contenido || "")}" maxlength="200" placeholder="Ej.: Unidad 5, pretérito imperfecto"></label>
      <label class="field full">Observaciones<textarea id="c_obs" rows="3" maxlength="1000">${esc(reg.observaciones || "")}</textarea></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const sync = () => md.querySelectorAll("[data-al]").forEach(fs => { fs.querySelector("[data-recup]").hidden = fs.querySelector("input[type=radio]:checked").value !== "recuperacion"; });
  md.querySelectorAll("input[type=radio]").forEach(r => r.onchange = sync); sync();
  md.querySelector("#fc").onsubmit = ev => {
    ev.preventDefault();
    const err = md.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const nuevoPor = {};
    for (const fs of md.querySelectorAll("[data-al]")) {
      const id = fs.dataset.al, estado = fs.querySelector("input[type=radio]:checked").value, nota = fs.querySelector("[data-nota]").value.trim();
      const x = {};
      if (estado !== "impartida") x.estado = estado;
      if (estado === "recuperacion") { const o = fs.querySelector("[data-recupera]").value; if (!o) return fail(`${fs.querySelector("legend").textContent}: elige qué clase cancelada recupera.`); x.recuperaDe = o; }
      if (nota) x.nota = nota;
      if (porAl[id] && porAl[id].packId) x.packId = porAl[id].packId;
      if (Object.keys(x).length) nuevoPor[id] = x;
    }
    const contenido = md.querySelector("#c_cont").value.trim(), observaciones = md.querySelector("#c_obs").value.trim();
    const vacio = !Object.keys(nuevoPor).length && !contenido && !observaciones && !reg.participantes;
    const existe = m.datos.registros.has(eventId);
    if (vacio && !existe) { cerrarModal(); return; }
    const datos = vacio ? null : { ...(reg.participantes ? { participantes: reg.participantes } : {}), porAlumno: nuevoPor, contenido, observaciones };
    guardar([{ coleccion: "registrosClase", id: eventId, nuevo: !existe, datos }], "Estado de la clase", "Clase guardada.");
  };
}

/* ================= packs ================= */
const PLANTILLAS = {
  "spanish-with-irene": [{ id: "24", nombre: "Pack 6 meses (24 clases)", clases: 24, meses: 6 }, { id: "36", nombre: "Pack 9 meses (36 clases)", clases: 36, meses: 9 }],
  "lsi-karmele": [{ id: "adultos", nombre: "Pack adultos", categoria: "adultos", clases: 10, precio: 180, tarifaId: "lsi-adultos-2026" },
                  { id: "apoyo", nombre: "Pack apoyo", categoria: "apoyo", clases: 10, precio: 190, tarifaId: "lsi-apoyo-2026" }]
};
const etiquetaPlantilla = p => p.meses ? p.nombre : `${p.nombre} · ${p.clases} clases${p.precio ? " · " + p.precio + " €" : ""}`;
/** Nombres antiguos de packs de Irene → nombres actuales (solo al mostrar; se guardan con el nuevo al editarlos). */
const NOMBRE_ACTUAL = { "Pack 24": "Pack 6 meses (24 clases)", "Pack 36": "Pack 9 meses (36 clases)" };
function normalizar(col, docs){
  if (col !== "packs") return docs;
  return docs.map(d => NOMBRE_ACTUAL[d.nombre] ? { ...d, nombre: NOMBRE_ACTUAL[d.nombre] } : d);
}
const ESTADO_PACK = { anterior: "Terminado (anterior)", activo: "En curso", renovar: "Aviso de renovación", urgente: "Aviso urgente", terminado: "Terminado", pendiente: "Pendiente de empezar", anulado: "Anulado" };
/** renovado = hay un pack posterior (no anulado) del mismo alumno */
const pillPack = (e, renovado) => {
  const fin = e.estado === "terminado";
  const cls = fin ? (renovado || e.pack.noRenueva ? "mute" : "urg") : { anterior: "mute", activo: "ok", renovar: "warn", urgente: "urg", pendiente: "mute", anulado: "mute" }[e.estado];
  return `<span class="pill ${cls}">${ESTADO_PACK[e.estado]}${fin ? (renovado ? " · renovado" : e.pack.noRenueva ? " · no renueva" : " · pendiente de renovar") : ""}</span>`;
};
function ticksPack(e, academiaId, big){
  const total = Math.max(e.disponibles, e.realizadas);
  let h = "";
  for (let i = 0; i < total; i++) h += `<i class="${i < e.previas ? "on prev" : i < e.realizadas ? "on" : ""}"></i>`;
  return `<span class="ticks ${academiaId === "lsi-karmele" ? "lsi" : ""}${["renovar", "urgente"].includes(e.estado) ? " alert" : ""}${big ? " big" : ""}" role="img" aria-label="${e.realizadas} de ${e.disponibles} clases">${h}</span>`;
}
const packById = id => (S.rincon.packs || []).find(p => p.id === id);
/** Color del nombre: amarillo con 6 clases restantes o menos, rojo con 2 o menos (o pack terminado sin renovar). Configurable. */
const coloresAviso = () => { const c = (S.rincon.config || []).find(x => x.id === "general"), u = (c && c.umbrales) || {};
  return { amarillo: Number.isInteger(u.amarillo) ? u.amarillo : 6, rojo: Number.isInteger(u.rojo) ? u.rojo : 2 }; };
function colorAlumno(alumnoId){
  const st = modelo().porAlumno.get(alumnoId);
  if (!st || st.alumno.modoPago === "por_clase" || st.alumno.estado === "finalizado") return "";
  if (st.pendienteRenovar) return "rojo";
  if (!st.actual || st.actual.estado === "pendiente") return "";
  const c = coloresAviso(), r = st.actual.restantes;
  return r <= c.rojo ? "rojo" : r <= c.amarillo ? "amarillo" : "";
}
const resaltado = id => { const c = colorAlumno(id); return c ? " resaltar " + c : ""; };
const sinId = ({ id, actualizadoEn, ...r }) => { void id; void actualizadoEn; return r; };

/** Nuevo pack, renovación o edición. */
function formPack(alumno, pack, opts = {}){
  const nuevo = !pack, ac = alumno.academiaId, plant = PLANTILLAS[ac] || [];
  const base = opts.renovarDe ? packById(opts.renovarDe) : null;
  const elegida = pack ? (plant.find(p => p.nombre === pack.nombre)?.id || "otro") : base ? (plant.find(p => p.nombre === base.nombre)?.id || "otro") : (plant[0]?.id || "otro");
  const v = pack || { nombre: "", clasesContratadas: "", fechaCompra: dayKey(new Date()), precio: null, consumidasPrevias: null };
  const stA = modelo().porAlumno.get(alumno.id);
  const primeraAg = stA && stA.consumos[0] ? stA.consumos[0].fecha : null;
  const tienePacks = (S.rincon.packs || []).some(p => p.alumnoId === alumno.id && (!pack || p.id !== pack.id));
  const desconocida = pack ? !!pack.fechaCompraDesconocida : !base;   // marcada siempre, salvo al renovar
  void tienePacks;
  const m = modal(`
    <h2>${nuevo ? (base ? "Renovar pack" : "Nuevo pack") : "Editar pack"} · ${esc(nombreCompleto(alumno))}</h2>
    ${base ? `<p class="muted">El pack nuevo empezará a contar cuando se termine el «${esc(base.nombre)}».</p>` : ""}
    <form id="fp" class="fgrid" novalidate>
      <label class="field full">Pack<select id="p_tipo">${plant.map(p => `<option value="${p.id}"${p.id === elegida ? " selected" : ""}>${esc(etiquetaPlantilla(p))}</option>`).join("")}<option value="otro"${elegida === "otro" ? " selected" : ""}>Otro</option></select></label>
      <label class="field" id="p_nombre_box">Nombre del pack<input id="p_nombre" value="${esc(v.nombre)}" maxlength="40" placeholder="Ej.: Pack 12"></label>
      <label class="field">Clases contratadas<input id="p_clases" type="number" min="1" step="1" value="${esc(v.clasesContratadas)}"></label>
      <div class="field">Fecha de compra
        <label class="check"><input type="checkbox" id="p_nose"${desconocida ? " checked" : ""}> No sé la fecha de compra</label>
        <input id="p_compra" type="date" value="${esc(v.fechaCompra)}">
        <span class="muted" id="p_nose_txt">Se contarán sus clases de la agenda desde la primera${primeraAg ? " (" + fechaCorta(primeraAg) + ")" : ""}.${ac === "lsi-karmele" ? " No entra en la factura del mes de LSI." : ""}</span></div>
      <label class="field"${ac === "lsi-karmele" ? "" : " hidden"}>Lo que cobras por el pack (€)<input id="p_precio" type="number" min="0" step="0.01" value="${v.precio && v.precio.importe != null ? v.precio.importe : ""}"></label>
      ${base ? "" : `<label class="field full">Clases de este pack ya gastadas antes de la agenda <span class="muted">Solo las que no están apuntadas en tu agenda. Si el pack es nuevo, déjalo vacío.</span>
        <input id="p_prev" type="number" min="0" step="1" value="${v.consumidasPrevias ? v.consumidasPrevias.clases : ""}" style="max-width:140px"></label>`}
      <p class="muted full" style="font-size:.82rem">${ac === "lsi-karmele" ? "En LSI el pack se factura entero en el mes de su fecha de compra." : "En Spanish with Irene facturas cada mes las clases dadas (17/19 € o 21/23 €). El pack solo sirve para controlar las clases que le quedan al alumno."}</p>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const tipo = m.querySelector("#p_tipo");
  const aplicar = primera => {
    const p = plant.find(x => x.id === tipo.value);
    m.querySelector("#p_nombre_box").hidden = !!p;
    if (p && (!primera || nuevo)) { m.querySelector("#p_clases").value = p.clases; if (p.precio != null) m.querySelector("#p_precio").value = p.precio; }
  };
  tipo.onchange = () => aplicar(false); aplicar(true);
  const nose = m.querySelector("#p_nose"), syncNose = () => { m.querySelector("#p_compra").hidden = nose.checked; m.querySelector("#p_nose_txt").hidden = !nose.checked; };
  nose.onchange = syncNose; syncNose();
  m.querySelector("#fp").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const p = plant.find(x => x.id === tipo.value);
    const nombre = p ? p.nombre : m.querySelector("#p_nombre").value.trim();
    const sinFecha = nose.checked;
    const clases = Number(m.querySelector("#p_clases").value), compra = sinFecha ? (primeraAg || dayKey(new Date())) : m.querySelector("#p_compra").value;
    const precioTxt = m.querySelector("#p_precio").value.trim(), precio = precioTxt === "" ? null : Number(precioTxt);
    const prevTxt = m.querySelector("#p_prev") ? m.querySelector("#p_prev").value.trim() : "", prev = prevTxt === "" ? 0 : Number(prevTxt);
    if (!nombre) return fail("Escribe un nombre para el pack.");
    if (!Number.isInteger(clases) || clases < 1) return fail("Las clases contratadas tienen que ser un número entero mayor que 0.");
    if (!compra) return fail("Indica la fecha de compra.");
    if (precio != null && (!Number.isFinite(precio) || precio < 0)) return fail("El precio no es válido.");
    if (ac === "lsi-karmele" && precio == null && !sinFecha) return fail("Indica lo que cobras por el pack: hace falta para la factura de LSI.");
    if (!Number.isInteger(prev) || prev < 0) return fail("Las clases ya gastadas tienen que ser un número entero.");
    if (prev > clases) return fail("Las clases ya gastadas no pueden ser más que las contratadas.");
    const datos = { ...(pack ? sinId(pack) : { alumnoId: alumno.id, noRenueva: null, estadoManual: null, creadoEn: Date.now(), renovacionDe: base ? base.id : null }),
      nombre, categoria: p && p.categoria || null, tarifaId: p && p.tarifaId || null, clasesContratadas: clases, fechaCompra: compra, fechaCompraDesconocida: sinFecha,
      precio: precio == null ? null : { importe: precio, moneda: "EUR" }, consumidasPrevias: prev > 0 ? { clases: prev } : null };
    const resumen = pack && pack.clasesContratadas !== clases ? { clasesContratadas: [pack.clasesContratadas, clases] } : null;
    guardar([...baseInicial(), { coleccion: "packs", id: pack ? pack.id : D.nuevoId("packs", "pk"), nuevo, datos, resumen }],
      nuevo ? (base ? "Renovación" : "Nuevo pack") : "Editar pack", nuevo ? (base ? `Renovación de ${alumno.nombre} guardada.` : `Pack de ${alumno.nombre} creado.`) : "Pack guardado.");
  };
}

/** Pack ya terminado antes de usar Mi rincón de profe: solo deja constancia. */
function formPackAnterior(alumno){
  const ac = alumno.academiaId, plant = PLANTILLAS[ac] || [], irene = ac === "spanish-with-irene";
  const prevActual = (alumno.clasesPreviasTarifa && alumno.clasesPreviasTarifa.clases) || 0;
  const m = modal(`
    <h2>Pack anterior · ${esc(nombreCompleto(alumno))}</h2>
    <p class="muted">Para dejar constancia de un pack que ya terminó antes de usar Mi rincón de profe. No descuenta clases de la agenda, no se factura y no genera avisos.</p>
    <form id="fh" class="fgrid" novalidate>
      <label class="field">Pack<select id="h_tipo">${plant.map(p => `<option value="${p.id}">${esc(etiquetaPlantilla(p))}</option>`).join("")}<option value="otro">Otro</option></select></label>
      <label class="field">Clases<input id="h_clases" type="number" min="1" step="1" value="${plant[0] ? plant[0].clases : ""}"></label>
      <label class="field" id="h_nombre_box" hidden>Nombre del pack<input id="h_nombre" maxlength="40" placeholder="Ej.: Pack 12"></label>
      <label class="field">Periodo (opcional)<input id="h_periodo" maxlength="40" placeholder="Ej.: 6 meses · ene–jun 2025"></label>
      <label class="field">¿Cuántos packs así? <input id="h_n" type="number" min="1" max="10" step="1" value="1"></label>
      ${irene ? `<p class="muted full" style="font-size:.85rem">Sus clases cuentan solas como «clases anteriormente dadas» para la tarifa: a partir de la 13.ª cobras 19/23 €.</p>` : ""}
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const tipo = m.querySelector("#h_tipo"), cl = m.querySelector("#h_clases"), nn = m.querySelector("#h_n");
  const upd = () => { const p = plant.find(x => x.id === tipo.value); m.querySelector("#h_nombre_box").hidden = !!p;
    void prevActual; };
  const per = m.querySelector("#h_periodo"); let perAuto = true; per.oninput = () => { perAuto = false; };
  const ponPeriodo = () => { const p = plant.find(x => x.id === tipo.value); if (perAuto) per.value = p && p.meses ? p.meses + " meses" : ""; };
  tipo.onchange = () => { const p = plant.find(x => x.id === tipo.value); if (p) cl.value = p.clases; ponPeriodo(); upd(); };
  ponPeriodo();
  cl.oninput = upd; nn.oninput = upd; upd();
  m.querySelector("#fh").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const p = plant.find(x => x.id === tipo.value), clases = Number(cl.value), n = Number(nn.value);
    const nombre = p ? p.nombre : m.querySelector("#h_nombre").value.trim(), periodo = m.querySelector("#h_periodo").value.trim();
    if (!nombre) return fail("Escribe un nombre para el pack.");
    if (!Number.isInteger(clases) || clases < 1) return fail("Las clases tienen que ser un número entero mayor que 0.");
    if (!Number.isInteger(n) || n < 1 || n > 10) return fail("El número de packs tiene que estar entre 1 y 10.");
    const cambios = [...baseInicial()];
    for (let i = 0; i < n; i++) cambios.push({ coleccion: "packs", id: D.nuevoId("packs", "pk"), nuevo: true, datos: { alumnoId: alumno.id, nombre, categoria: p && p.categoria || null,
      clasesContratadas: clases, fechaCompra: "2000-01-01", fechaCompraDesconocida: true, historico: true, periodo, precio: null, consumidasPrevias: null,
      noRenueva: null, estadoManual: null, renovacionDe: null, creadoEn: Date.now() - (n - i) } });
    guardar(cambios, "Pack anterior", n === 1 ? "Pack anterior guardado." : `${n} packs anteriores guardados.`);
  };
}

function formAjuste(alumno, pack){
  const m = modal(`
    <h2>Ajuste manual · ${esc(pack.nombre)}</h2>
    <p class="muted">Suma o resta clases disponibles a este pack, por ejemplo una clase regalada (+1) o una corrección (−1). Queda registrado con su motivo.</p>
    <form id="fa" class="fgrid" novalidate>
      <label class="field">Clases (+ o −)<input id="a_n" type="number" step="1" placeholder="+1 o -1"></label>
      <label class="field">Fecha<input id="a_f" type="date" value="${dayKey(new Date())}"></label>
      <label class="field full">Motivo<input id="a_m" maxlength="140" placeholder="Ej.: clase regalada por un problema con Zoom"></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar ajuste</button></div>
    </form>`);
  m.querySelector("#fa").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const n = Number(m.querySelector("#a_n").value), motivo = m.querySelector("#a_m").value.trim(), fecha = m.querySelector("#a_f").value;
    if (!Number.isInteger(n) || n === 0) return fail("Escribe un número entero distinto de 0, por ejemplo 1 o -1.");
    if (!motivo) return fail("El motivo es obligatorio.");
    guardar([{ coleccion: "ajustesPack", id: D.nuevoId("ajustesPack", "aj"), nuevo: true, datos: { packId: pack.id, alumnoId: alumno.id, cantidad: n, motivo, fecha } }],
      motivo, "Ajuste guardado.");
  };
}

/** Confirmación dentro de la página (el navegador no muestra confirm()). */
function confirmar(titulo, texto, boton, accion, peligro){
  const m = modal(`<h2>${esc(titulo)}</h2><p class="muted">${texto}</p>
    <label class="field" id="c_m_box">Motivo (opcional)<input id="c_m" maxlength="140"></label>
    <div class="mfoot"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="button" class="btn ${peligro ? "danger" : "primary"}" id="c_ok">${esc(boton)}</button></div>`);
  m.querySelector("#c_ok").onclick = () => accion(m.querySelector("#c_m").value.trim());
}
function accionPack(tipo, alumno, pack){
  const guarda = (cambios, mot, ok) => guardar(cambios, mot, ok);
  if (tipo === "norenueva") confirmar("No renueva", `${esc(alumno.nombre)} no renueva después del «${esc(pack.nombre)}». El aviso de renovación desaparecerá.`, "Guardar",
    motivo => guarda([{ coleccion: "packs", id: pack.id, datos: { ...sinId(pack), noRenueva: { fecha: dayKey(new Date()), motivo } } }], motivo || "No renueva", "Anotado: no renueva."));
  if (tipo === "sirenueva") guarda([{ coleccion: "packs", id: pack.id, datos: { ...sinId(pack), noRenueva: null } }], "Quitar «no renueva»", "Vuelve a aparecer como pendiente de renovar.");
  if (tipo === "anular") confirmar("Anular pack", `El «${esc(pack.nombre)}» dejará de descontar clases y no se facturará. Sus clases pasarán al pack siguiente o quedarán sin pack. Se puede deshacer.`, "Anular pack",
    motivo => guarda([{ coleccion: "packs", id: pack.id, datos: { ...sinId(pack), estadoManual: "anulado" } }], motivo || "Anular pack", "Pack anulado."), true);
  if (tipo === "eliminar") {
    const aj = (S.rincon.ajustesPack || []).filter(x => x.packId === pack.id);
    confirmar("Eliminar pack", `Se borrará el «${esc(pack.nombre)}» de ${esc(alumno.nombre)}${aj.length ? ` y sus ${plural(aj.length, "ajuste", "ajustes")}` : ""}. Las clases de la agenda no cambian: pasarán al pack siguiente o quedarán sin pack. No se puede deshacer.`, "Eliminar",
      motivo => guarda([{ coleccion: "packs", id: pack.id, datos: null }, ...aj.map(x => ({ coleccion: "ajustesPack", id: x.id, datos: null }))], motivo || "Eliminar pack", "Pack eliminado."), true);
  }
  if (tipo === "reactivar") guarda([{ coleccion: "packs", id: pack.id, datos: { ...sinId(pack), estadoManual: null } }], "Reactivar pack", "Pack reactivado.");
}

function tabPacks(a, st){
  const packs = st ? [...st.packs].reverse() : [];
  const ultimo = st && st.packs.filter(e => !e.anulado).slice(-1)[0];
  const puedeRenovar = ultimo && ["renovar", "urgente", "terminado"].includes(ultimo.estado);
  const ajustes = id => (S.rincon.ajustesPack || []).filter(x => x.packId === id).sort((x, y) => x.fecha < y.fecha ? 1 : -1);
  const acciones = (e, renovado) => !puedeEscribir() ? "" : e.historico ? `<div class="packacts"><button class="link danger-l" type="button" data-pk="eliminar" data-id="${e.pack.id}">Eliminar</button></div>` : `<div class="packacts">
      <button class="link" type="button" data-pk="editar" data-id="${e.pack.id}">Editar</button>
      <button class="link" type="button" data-pk="ajuste" data-id="${e.pack.id}">Ajuste manual</button>
      ${e.estado === "terminado" && !renovado ? (e.pack.noRenueva ? `<button class="link" type="button" data-pk="sirenueva" data-id="${e.pack.id}">Quitar «no renueva»</button>` : `<button class="link" type="button" data-pk="norenueva" data-id="${e.pack.id}">No renueva</button>`) : ""}
      ${e.anulado ? `<button class="link" type="button" data-pk="reactivar" data-id="${e.pack.id}">Reactivar</button>` : ""}
      <button class="link danger-l" type="button" data-pk="eliminar" data-id="${e.pack.id}">Eliminar</button></div>`;
  return `
    <div class="packtop">${puedeEscribir() ? `${puedeRenovar ? `<button class="btn primary sm" type="button" data-pk="renovar" data-id="${ultimo.pack.id}">Renovar</button>` : ""}<button class="btn sm ghost" type="button" data-pk="anterior">+ Pack anterior</button><button class="btn sm" type="button" data-pk="nuevo">+ Nuevo pack</button>` : ""}</div>
    ${a.modoPago === "por_clase" ? `<p class="note">Paga clase a clase: sus clases cuentan como sueltas. Si compra un pack, créalo aquí y las clases desde su fecha de compra se descontarán del pack.</p>` : ""}
    ${st && st.sinPack.length ? `<p class="banner">${plural(st.sinPack.length, "clase dada sin pack", "clases dadas sin pack")}: ${st.sinPack.slice(-5).map(c => fechaCorta(c.fecha)).join(", ")}${st.sinPack.length > 5 ? "…" : ""}. Crea o renueva un pack con una fecha de compra anterior para que se descuenten.</p>` : ""}
    ${st && st.antesDePacks.length ? `<p class="note">${plural(st.antesDePacks.length, "clase de la agenda es anterior", "clases de la agenda son anteriores")} a su primer pack registrado: no se descuentan de ningún pack.</p>` : ""}
    ${packs.length ? packs.map(e => { const renovado = e !== ultimo && !e.anulado; return `<article class="packcard">
        <header><div><h3>${esc(e.pack.nombre || "Pack")}</h3><span class="muted" style="font-size:.8rem">${e.historico ? `Antes de Mi rincón de profe${e.pack.periodo ? " · " + esc(e.pack.periodo) : ""}` : ""}${e.historico ? "" : "Compra: "}${e.historico ? "" : e.pack.fechaCompraDesconocida ? "fecha desconocida" : fechaCorta(e.pack.fechaCompra) + " " + e.pack.fechaCompra.slice(0, 4)}${e.pack.precio ? ` · ${String(e.pack.precio.importe).replace(".", ",")} €` : ""}${e.pack.renovacionDe ? " · renovación" : ""}</span></div>${pillPack(e, renovado)}</header>
        ${ticksPack(e, a.academiaId, true)}
        <dl class="packnums"><div><dt>Contratadas</dt><dd>${e.pack.clasesContratadas}${e.disponibles !== e.pack.clasesContratadas ? ` <small>(${e.disponibles > e.pack.clasesContratadas ? "+" : ""}${e.disponibles - e.pack.clasesContratadas} ajuste)</small>` : ""}</dd></div>
          <div><dt>Realizadas</dt><dd>${e.realizadas}${e.previas ? ` <small>(${e.previas} antes de la agenda)</small>` : ""}</dd></div>
          <div><dt>Restantes</dt><dd class="big">${e.restantes}</dd></div></dl>
        ${acciones(e, renovado)}
        ${e.asignadas.length || ajustes(e.pack.id).length ? `<details><summary>Historial de consumos (${e.asignadas.length} de la agenda${ajustes(e.pack.id).length ? `, ${plural(ajustes(e.pack.id).length, "ajuste", "ajustes")}` : ""})</summary>
          <ul class="hist">${ajustes(e.pack.id).map(x => `<li><span class="num">${fechaCorta(x.fecha)}</span><span>Ajuste: ${esc(x.motivo)}</span><b>${x.cantidad > 0 ? "+" : ""}${x.cantidad}</b></li>`).join("")}
          ${[...e.asignadas].reverse().map((c, i) => `<li><span class="num">${fechaCorta(c.fecha)}</span><span>${cap(c.modalidad)} · ${c.minutos} min${c.estado !== "impartida" ? " · " + esc(c.estado === "cancelada_cuenta" ? "cancelada (cuenta)" : c.estado) : ""}</span><span class="muted">${e.previas + e.asignadas.length - i}.ª</span></li>`).join("")}</ul></details>` : ""}
      </article>`; }).join("") : `<p class="empty">${a.modoPago === "por_clase" ? "Sin packs." : "Todavía no tiene ningún pack. Créalo con «+ Nuevo pack»."}</p>`}`;
}

/* ================= fusionar y eliminar fichas ================= */
/** Cambios para mover todo lo de la ficha «de» a la ficha «a» (o borrarlo si a = null). */
function cambiosFicha(de, a){
  const out = [];
  for (const z of S.rincon.alias || []) {
    if (z.alumnoId === de.id) out.push({ coleccion: "alias", id: z.id, datos: a ? { ...sinId(z), alumnoId: a.id } : null });
    else if ((z.alumnoIds || []).includes(de.id)) {
      if (a) out.push({ coleccion: "alias", id: z.id, datos: { ...sinId(z), alumnoIds: [...new Set(z.alumnoIds.map(x => x === de.id ? a.id : x))] } });
      else out.push({ coleccion: "alias", id: z.id, datos: null });   // el nombre de pareja vuelve a «Nombres sin vincular» para separarlo de nuevo
    }
  }
  for (const pk of S.rincon.packs || []) if (pk.alumnoId === de.id) {
    if (a) out.push({ coleccion: "packs", id: pk.id, datos: { ...sinId(pk), alumnoId: a.id } });
    else { out.push({ coleccion: "packs", id: pk.id, datos: null }); for (const x of S.rincon.ajustesPack || []) if (x.packId === pk.id) out.push({ coleccion: "ajustesPack", id: x.id, datos: null }); }
  }
  if (a) for (const x of S.rincon.ajustesPack || []) if (x.alumnoId === de.id) out.push({ coleccion: "ajustesPack", id: x.id, datos: { ...sinId(x), alumnoId: a.id } });
  for (const r of S.rincon.registrosClase || []) if (r.porAlumno && r.porAlumno[de.id]) {
    const por = { ...r.porAlumno }; const mio = por[de.id]; delete por[de.id];
    if (a && !por[a.id]) por[a.id] = mio;
    out.push({ coleccion: "registrosClase", id: r.id, datos: { ...sinId(r), porAlumno: por } });
  }
  for (const x of S.rincon.asignaciones || []) if (x.destino && x.destino.id === de.id) out.push({ coleccion: "asignaciones", id: x.id, datos: null });
  out.push({ coleccion: "alumnos", id: de.id, datos: null });
  return out;
}

function formFusionar(de){
  const otras = (S.rincon.alumnos || []).filter(x => x.id !== de.id && x.academiaId === de.academiaId).sort((x, y) => nombreCompleto(x).localeCompare(nombreCompleto(y), "es"));
  if (!otras.length) { flash(`No hay otra ficha de ${acad(de.academiaId).nombre} con la que fusionar.`); return; }
  const m = modal(`
    <h2>Fusionar «${esc(nombreCompleto(de))}» con otra ficha</h2>
    <p class="muted">Úsalo cuando la misma persona tiene dos fichas. Todo lo de esta ficha pasará a la que elijas: sus nombres de la agenda (también los de pareja, como «Colin- Nick»), sus packs y los estados de sus clases. Después, esta ficha desaparece.</p>
    <form id="fz" class="fgrid" novalidate>
      <label class="field full">Quedarse con la ficha de<select id="z_a">${otras.map(x => `<option value="${x.id}">${esc(nombreCompleto(x))} · ${esc(aliasDe(x.id).map(z => "«" + z.texto + "»").join(", ") || "sin nombres de agenda")}</option>`).join("")}</select></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Fusionar</button></div>
    </form>`);
  m.querySelector("#fz").onsubmit = ev => {
    ev.preventDefault();
    const a = otras.find(x => x.id === m.querySelector("#z_a").value);
    const extra = {};
    for (const k of ["apellidos", "nivelInicial", "nacionalidad", "lenguaMaterna", "clasesPreviasTarifa"]) if (!a[k] && de[k]) extra[k] = de[k];
    const cambios = cambiosFicha(de, a);
    if (Object.keys(extra).length) cambios.push({ coleccion: "alumnos", id: a.id, datos: { ...sinId(a), ...extra } });
    if (fichaAbierta === de.id) fichaAbierta = a.id;
    guardar(cambios, `Fusionar ${nombreCompleto(de)} con ${nombreCompleto(a)}`, `Fichas fusionadas: ahora todo está en ${nombreCompleto(a)}.`);
  };
}

function eliminarFicha(de){
  const nPacks = (S.rincon.packs || []).filter(x => x.alumnoId === de.id).length;
  const pareja = (S.rincon.alias || []).filter(z => (z.alumnoIds || []).includes(de.id));
  confirmar("Eliminar ficha", `Se borrará la ficha de <b>${esc(nombreCompleto(de))}</b>${nPacks ? ` con ${plural(nPacks, "pack", "packs")}` : ""}. Sus nombres de la agenda volverán a «Nombres sin vincular»${pareja.length ? `, también ${pareja.map(z => "«" + esc(z.texto) + "»").join(", ")}, que tendrás que separar de nuevo` : ""}. La agenda no cambia. No se puede deshacer.<br><br>Si es la misma persona que otra ficha, mejor usa <b>Fusionar</b>.`, "Eliminar ficha",
    motivo => { cerrarFicha(); guardar(cambiosFicha(de, null), motivo || "Eliminar ficha", `Ficha de ${nombreCompleto(de)} eliminada.`); }, true);
}

/* ================= información académica, seguimiento y notas ================= */
const DESTREZAS = { CL: "Comprensión lectora", CA: "Comprensión auditiva", EE: "Expresión escrita", EO: "Expresión oral", IO: "Interacción oral" };
const TIPOS_EVAL = { inicial: "Prueba inicial", revision: "Revisión", prueba_nivel: "Prueba de nivel", examen: "Examen", dele: "DELE" };
const evaluacionesDe = id => (S.rincon.evaluaciones || []).filter(e => e.alumnoId === id).sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
/** Nivel actual = el de la evaluación más reciente con nivel; si no hay, el inicial. */
const nivelActual = a => (evaluacionesDe(a.id).find(e => e.nivel) || {}).nivel || a.nivelInicial || "";
const proximaRevision = a => (evaluacionesDe(a.id).find(e => e.proximaRevision) || {}).proximaRevision || "";
const notasDe = id => (S.rincon.observaciones || []).filter(o => o.alumnoId === id && o.ambito !== "coordinacion").sort((a, b) => (b.fecha + (b.creadoEn || 0)) < (a.fecha + (a.creadoEn || 0)) ? -1 : 1);
const marcarSucia = root => root.querySelectorAll("input, textarea, select").forEach(el => el.addEventListener("input", () => { fichaSucia = true; }));

function tabAcademica(a){
  const obj = a.objetivos || [], dm = new Set(a.destrezasMejorar || []), ro = !puedeEscribir() ? " disabled" : "";
  return `<form id="acad" class="fgrid" novalidate>
    <fieldset class="field full"><legend>Objetivos de aprendizaje <span class="muted">· marca los alcanzados</span></legend>
      <ul class="objetivos" id="objs">${obj.map(o => `<li><input type="checkbox" data-hecho${o.estado === "alcanzado" ? " checked" : ""}${ro} aria-label="Alcanzado"><input data-texto value="${esc(o.texto)}" maxlength="140"${ro}><button type="button" class="iconbtn" data-quitar aria-label="Quitar objetivo"${ro}>✕</button></li>`).join("")}</ul>
      ${ro ? "" : `<button type="button" class="link" id="addObj" style="align-self:flex-start">+ Añadir objetivo</button>`}</fieldset>
    <fieldset class="field full"><legend>Destrezas que necesita mejorar</legend><div class="estados">${Object.entries(DESTREZAS).map(([k, l]) => `<label class="check"><input type="checkbox" value="${k}" data-destreza${dm.has(k) ? " checked" : ""}${ro}> ${l}</label>`).join("")}</div></fieldset>
    <label class="field full">Necesidades específicas<textarea id="ac_nec" rows="2" maxlength="600"${ro}>${esc(a.necesidades || "")}</textarea></label>
    <label class="field full">Dificultades detectadas<textarea id="ac_dif" rows="2" maxlength="600"${ro}>${esc(a.dificultades || "")}</textarea></label>
    <input type="hidden" id="ac_int" value="${esc(a.intereses || "")}">
    <label class="field full">Observaciones de la profesora<textarea id="ac_obs" rows="3" maxlength="1500"${ro}>${esc(a.observacionesProfe || "")}</textarea></label>
    <p class="err full" id="f_err" hidden></p>
    ${ro ? "" : `<div class="mfoot full"><button type="submit" class="btn primary">Guardar</button></div>`}
  </form>`;
}

function tabSeguimiento(a){
  const evs = evaluacionesDe(a.id), obj = a.objetivos || [], pr = proximaRevision(a), hoy = dayKey(new Date());
  const alc = obj.filter(o => o.estado === "alcanzado"), pen = obj.filter(o => o.estado !== "alcanzado");
  const ult = evs.find(e => e.destrezas && Object.keys(e.destrezas).length);
  return `
    <dl class="facts">
      <div><dt>Nivel inicial</dt><dd>${esc(a.nivelInicial || "—")}</dd></div><div><dt>Nivel actual</dt><dd>${esc(nivelActual(a) || "—")}</dd></div>
      <div><dt>Próxima revisión</dt><dd${pr && pr < hoy ? ' class="vencida"' : ""}>${pr ? fechaCorta(pr) + " " + pr.slice(0, 4) + (pr < hoy ? " · vencida" : "") : "—"}</dd></div>
      <div><dt>Objetivos</dt><dd>${alc.length} alcanzados · ${pen.length} pendientes</dd></div>
    </dl>
    ${ult ? `<section class="section"><header><h3>Destrezas</h3><span class="muted" style="font-size:.8rem">Evaluación del ${fechaCorta(ult.fecha)}</span></header>
      <ul class="destrezas">${Object.entries(DESTREZAS).map(([k, l]) => { const n = ult.destrezas[k]; const i = NIVELES.indexOf(n);
        return `<li><span>${l}</span><span class="escala">${NIVELES.map((x, j) => `<i class="${j <= i ? "on" : ""}">${x}</i>`).join("")}</span></li>`; }).join("")}</ul></section>` : ""}
    ${obj.length ? `<section class="section"><header><h3>Objetivos</h3><button class="link" type="button" data-tab="academica">Editar</button></header><ul class="hist">${[...pen, ...alc].map(o => `<li><span>${o.estado === "alcanzado" ? "✓" : "○"}</span><span>${esc(o.texto)}</span><span class="muted">${o.estado === "alcanzado" ? "Alcanzado" : "Pendiente"}</span></li>`).join("")}</ul></section>` : ""}
    <section class="section"><header><h3>Evaluaciones</h3>${puedeEscribir() ? `<button class="btn sm" type="button" id="nuevaEval">+ Nueva evaluación</button>` : ""}</header>
      ${evs.length ? `<ul class="evals">${evs.map(e => `<li><div><b>${fechaCorta(e.fecha)} ${e.fecha.slice(0, 4)} · ${esc(TIPOS_EVAL[e.tipo] || e.tipo)}</b>${e.nivel ? ` <span class="pill ok">${esc(e.nivel)}</span>` : ""}
          <small>${[e.destrezas && Object.keys(e.destrezas).length ? Object.entries(e.destrezas).map(([k, v]) => k + " " + v).join(" · ") : "", e.unidades ? "Unidades: " + esc(e.unidades) : "", e.proximaRevision ? "Próxima revisión: " + fechaCorta(e.proximaRevision) : ""].filter(Boolean).join("<br>")}</small>
          ${e.comentario ? `<p>${esc(e.comentario)}</p>` : ""}</div>${puedeEscribir() ? `<span class="packacts"><button class="link" type="button" data-editeval="${esc(e.id)}">Editar</button><button class="link danger-l" type="button" data-borraeval="${esc(e.id)}">Eliminar</button></span>` : ""}</li>`).join("")}</ul>`
        : `<p class="empty">Todavía no hay evaluaciones. El nivel actual es el inicial hasta que registres una.</p>`}</section>`;
}

function formEvaluacion(a, ev){
  const v = ev || { fecha: dayKey(new Date()), tipo: "revision", nivel: nivelActual(a), destrezas: {}, unidades: "", comentario: "", proximaRevision: "" };
  const m = modal(`<h2>${ev ? "Editar evaluación" : "Nueva evaluación"} · ${esc(nombreCompleto(a))}</h2>
    <form id="fe" class="fgrid" novalidate>
      <label class="field">Fecha<input id="e_fecha" type="date" value="${esc(v.fecha)}"></label>
      <label class="field">Tipo<select id="e_tipo">${Object.entries(TIPOS_EVAL).map(([k, l]) => `<option value="${k}"${k === v.tipo ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Nivel general<select id="e_nivel"><option value="">Sin indicar</option>${NIVELES.map(n => `<option${n === v.nivel ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="field">Próxima revisión<input id="e_prox" type="date" value="${esc(v.proximaRevision || "")}"></label>
      <fieldset class="field full"><legend>Nivel por destreza</legend><div class="destgrid">${Object.entries(DESTREZAS).map(([k, l]) => `<label class="field">${l}<select data-dest="${k}"><option value="">—</option>${NIVELES.map(n => `<option${(v.destrezas || {})[k] === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}</div></fieldset>
      <label class="field full">Unidades completadas<input id="e_unid" value="${esc(v.unidades || "")}" maxlength="140" placeholder="Ej.: U1–U4"></label>
      <label class="field full">Comentario<textarea id="e_com" rows="3" maxlength="1500">${esc(v.comentario || "")}</textarea></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  m.querySelector("#fe").onsubmit = e => {
    e.preventDefault();
    const fecha = m.querySelector("#e_fecha").value, err = m.querySelector("#f_err");
    if (!fecha) { err.textContent = "Indica la fecha de la evaluación."; err.hidden = false; return; }
    const destrezas = {}; m.querySelectorAll("[data-dest]").forEach(s => { if (s.value) destrezas[s.dataset.dest] = s.value; });
    const datos = { alumnoId: a.id, profesorId: YO, fecha, tipo: m.querySelector("#e_tipo").value, nivel: m.querySelector("#e_nivel").value, destrezas,
      unidades: m.querySelector("#e_unid").value.trim(), comentario: m.querySelector("#e_com").value.trim(), proximaRevision: m.querySelector("#e_prox").value, creadoEn: ev ? ev.creadoEn || Date.now() : Date.now() };
    guardar([{ coleccion: "evaluaciones", id: ev ? ev.id : D.nuevoId("evaluaciones", "ev"), nuevo: !ev, datos }], "Evaluación", "Evaluación guardada.");
  };
}

function tabNotas(a){
  const notas = notasDe(a.id);
  return `${puedeEscribir() ? `<form id="nota" class="fgrid" novalidate>
      <label class="field full">Nueva nota<textarea id="n_txt" rows="3" maxlength="2000" placeholder="Observación privada sobre el alumno"></textarea></label>
      <label class="field">Fecha<input id="n_fecha" type="date" value="${dayKey(new Date())}"></label>
      <div class="mfoot" style="align-self:end"><button type="submit" class="btn primary">Guardar nota</button></div></form>` : ""}
    ${notas.length ? `<ul class="notas">${notas.map(n => `<li><div class="nh"><b>${fechaCorta(n.fecha)} ${n.fecha.slice(0, 4)}</b>${puedeEscribir() ? `<button class="link danger-l" type="button" data-borranota="${esc(n.id)}">Eliminar</button>` : ""}</div><p>${esc(n.texto).replace(/\n/g, "<br>")}</p></li>`).join("")}</ul>`
      : `<p class="empty">Todavía no hay notas.</p>`}`;
}

/** Botones y formularios de las pestañas de información académica, seguimiento y notas. */
function conectarTabsFicha(a){
  const root = $("#drawerRoot");
  const fa = root.querySelector("#acad");
  if (fa) {
    marcarSucia(fa);
    const fila = () => { const li = document.createElement("li"); li.innerHTML = `<input type="checkbox" data-hecho aria-label="Alcanzado"><input data-texto maxlength="140" placeholder="Ej.: aprobar el DELE B1"><button type="button" class="iconbtn" data-quitar aria-label="Quitar objetivo">✕</button>`; return li; };
    const conectarQuitar = () => fa.querySelectorAll("[data-quitar]").forEach(b => b.onclick = () => { b.closest("li").remove(); fichaSucia = true; });
    conectarQuitar();
    const add = fa.querySelector("#addObj"); if (add) add.onclick = () => { const li = fila(); fa.querySelector("#objs").appendChild(li); marcarSucia(li); conectarQuitar(); li.querySelector("[data-texto]").focus(); fichaSucia = true; };
    fa.onsubmit = e => {
      e.preventDefault();
      const objetivos = [...fa.querySelectorAll("#objs li")].map((li, i) => ({ id: "ob" + i, texto: li.querySelector("[data-texto]").value.trim(), estado: li.querySelector("[data-hecho]").checked ? "alcanzado" : "pendiente" })).filter(o => o.texto);
      const prev = new Map((a.objetivos || []).map(o => [o.texto, o]));
      objetivos.forEach(o => { const p = prev.get(o.texto); if (o.estado === "alcanzado") o.fecha = p && p.estado === "alcanzado" && p.fecha ? p.fecha : dayKey(new Date()); });
      const datos = { ...sinId(a), objetivos, destrezasMejorar: [...fa.querySelectorAll("[data-destreza]:checked")].map(x => x.value),
        necesidades: fa.querySelector("#ac_nec").value.trim(), dificultades: fa.querySelector("#ac_dif").value.trim(),
        intereses: fa.querySelector("#ac_int").value.trim(), observacionesProfe: fa.querySelector("#ac_obs").value.trim() };
      fichaSucia = false;
      guardar([{ coleccion: "alumnos", id: a.id, datos }], "Información académica", "Información académica guardada.");
    };
  }
  const ne = root.querySelector("#nuevaEval"); if (ne) ne.onclick = () => formEvaluacion(a);
  const ec = root.querySelector("#editCoord"); if (ec) ec.onclick = () => formAlumnoCoord(a);
  const ia = root.querySelector("#incAlumno"); if (ia) ia.onclick = () => formIncidencia(null, { alumnoId: a.id, profesorId: (asignacionActual(a.id) || {}).profesorId || "" });
  root.querySelectorAll("[data-editeval]").forEach(b => b.onclick = () => formEvaluacion(a, evaluacionesDe(a.id).find(e => e.id === b.dataset.editeval)));
  root.querySelectorAll("[data-borraeval]").forEach(b => b.onclick = () => confirmar("Eliminar evaluación", "Se borrará esta evaluación. No se puede deshacer.", "Eliminar",
    motivo => guardar([{ coleccion: "evaluaciones", id: b.dataset.borraeval, datos: null }], motivo || "Eliminar evaluación", "Evaluación eliminada."), true));
  const fn = root.querySelector("#nota");
  if (fn) {
    marcarSucia(fn);
    fn.onsubmit = e => {
      e.preventDefault();
      const texto = fn.querySelector("#n_txt").value.trim(), fecha = fn.querySelector("#n_fecha").value || dayKey(new Date());
      if (!texto) { fn.querySelector("#n_txt").focus(); return; }
      fichaSucia = false;
      guardar([{ coleccion: "observaciones", id: D.nuevoId("observaciones", "ob"), nuevo: true, datos: { alumnoId: a.id, fecha, texto, ambito: "profe", creadoEn: Date.now() } }], "Nota", "Nota guardada.");
    };
  }
  root.querySelectorAll("[data-borranota]").forEach(b => b.onclick = () => confirmar("Eliminar nota", "Se borrará esta nota. No se puede deshacer.", "Eliminar",
    motivo => guardar([{ coleccion: "observaciones", id: b.dataset.borranota, datos: null }], motivo || "Eliminar nota", "Nota eliminada."), true));
}

/* ================= perfil del alumno (objetivo, aficiones, disponibilidad y contacto) ================= */
const soloDigitos = t => String(t || "").replace(/[^\d]/g, "");
function enlacesContacto(c){
  if (!c) return "";
  const out = [];
  if (c.email) out.push(`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
  if (c.telefono) out.push(`<a href="https://wa.me/${soloDigitos(c.telefono)}" target="_blank" rel="noopener">${esc(c.telefono)}</a> <span class="muted">(WhatsApp)</span>`);
  if (c.otro) out.push(esc(c.otro));
  return out.join("<br>");
}
function tabPerfil(a){
  const c = a.contacto || {}, disp = disponibilidadDe(a.id), ro = puedeEscribir() ? "" : " disabled";
  return `<form id="perfil" class="fgrid" novalidate>
    <label class="field full">Objetivo<textarea id="pf_obj" rows="2" maxlength="600" placeholder="Ej.: preparar el DELE B1 · poder trabajar en España"${ro}>${esc(a.objetivoPrincipal || "")}</textarea></label>
    <label class="field full">Aficiones<textarea id="pf_afi" rows="2" maxlength="600" placeholder="Ej.: diseño, senderismo, cine coreano"${ro}>${esc(a.intereses || "")}</textarea></label>
    <fieldset class="field full"><legend>Disponibilidad <span class="muted">· hora de España</span></legend>${editorFranjas("pf_disp", disp && disp.franjas)}
      <label class="check" style="margin-top:8px"><input type="checkbox" id="pf_rot"${disp && disp.rotativos ? " checked" : ""}${ro}> <b>Turnos rotativos</b> · su horario cambia según la semana (no se avisa si cae fuera de estas franjas)</label>
      <label class="field" style="margin-top:8px">Notas de disponibilidad<input id="pf_dnotas" value="${esc((disp && disp.notas) || "")}" maxlength="200" placeholder="Ej.: flexible · vive en Japón (+8 h)"${ro}></label></fieldset>
    <fieldset class="field full"><legend>Contacto</legend><div class="row2">
      <label class="field">Email<input id="pf_mail" type="email" value="${esc(c.email || "")}" maxlength="120"${ro}></label>
      <label class="field">Teléfono / WhatsApp<input id="pf_tel" type="tel" value="${esc(c.telefono || "")}" maxlength="30" placeholder="+34 600 000 000"${ro}></label></div>
      <label class="field" style="margin-top:8px">Otro contacto<input id="pf_otro" value="${esc(c.otro || "")}" maxlength="120" placeholder="Ej.: Zoom: ana.l · Instagram"${ro}></label>
      ${enlacesContacto(c) ? `<p class="contacto">${enlacesContacto(c)}</p>` : ""}</fieldset>
    <p class="err full" id="f_err" hidden></p>
    ${ro ? "" : `<div class="mfoot full"><button type="submit" class="btn primary">Guardar perfil</button></div>`}
  </form>`;
}
function conectarPerfil(a){
  const f = $("#drawerRoot #perfil"); if (!f) return;
  marcarSucia(f); conectarFranjas(f);
  f.querySelectorAll("[data-addf], [data-quitarf]").forEach(b => b.addEventListener("click", () => { fichaSucia = true; }));
  f.onsubmit = e => {
    e.preventDefault();
    const err = f.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const email = f.querySelector("#pf_mail").value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("El email no parece correcto.");
    const fr = leerFranjas(f, "pf_disp"); if (fr.error) return fail(fr.error);
    const dnotas = f.querySelector("#pf_dnotas").value.trim();
    const cambios = [{ coleccion: "alumnos", id: a.id, datos: { ...sinId(a), objetivoPrincipal: f.querySelector("#pf_obj").value.trim(), intereses: f.querySelector("#pf_afi").value.trim(),
      contacto: { email, telefono: f.querySelector("#pf_tel").value.trim(), otro: f.querySelector("#pf_otro").value.trim() } } }];
    const d = disponibilidadDe(a.id);
    const rot = f.querySelector("#pf_rot").checked;
    if (fr.franjas.length || dnotas || rot || d) cambios.push({ coleccion: "disponibilidad", id: a.id, nuevo: !d, datos: { ...(d ? sinId(d) : { personaTipo: "alumno", zonaHoraria: "Europe/Madrid" }), franjas: fr.franjas, notas: dnotas, rotativos: rot } });
    fichaSucia = false;
    guardar(cambios, "Perfil del alumno", "Perfil guardado.");
  };
}

let fPerf = "";
function vPerfiles(){
  const al = misAlumnos().filter(a => pasaFiltro(a.academiaId) && (!fPerf || nombreCompleto(a).toLowerCase().includes(fPerf.toLowerCase())))
    .sort((x, y) => (x.estado === "activo" ? 0 : 1) - (y.estado === "activo" ? 0 : 1) || nombreCompleto(x).localeCompare(nombreCompleto(y), "es"));
  const vacio = t => `<span class="muted">${t}</span>`;
  return `${aviso()}
  ${head("Mi espacio de profe", "Perfiles", "Objetivo, aficiones, disponibilidad y contacto de cada alumno. Pulsa una tarjeta para editar su perfil.", acSeg(), "var(--burdeos)")}
  <div class="tools"><input id="pq" type="search" placeholder="Buscar por nombre" value="${esc(fPerf)}" aria-label="Buscar alumno"></div>
  ${al.length ? `<div class="perfiles">${al.map(a => { const d = disponibilidadDe(a.id);
    return `<article class="perfil${a.estado === "activo" ? "" : " inactivo"}" data-perfil="${a.id}" tabindex="0">
      <header><span class="avatar ${acad(a.academiaId).css}">${esc((a.nombre[0] || "") + ((a.apellidos || "")[0] || ""))}</span><div><h3><span class="name${resaltado(a.id)}">${esc(nombreCompleto(a))}</span></h3><div>${chip(a.academiaId)} <span class="muted" style="font-size:.8rem">${esc(nivelActual(a) || "")}${a.estado !== "activo" ? " · " + esc(ESTADOS_ALUMNO[a.estado] || "") : ""}</span></div></div></header>
      <dl>
        <dt>Objetivo</dt><dd>${a.objetivoPrincipal ? esc(a.objetivoPrincipal) : vacio("Sin indicar")}</dd>
        <dt>Aficiones</dt><dd>${a.intereses ? esc(a.intereses) : vacio("Sin indicar")}</dd>
        <dt>Disponibilidad</dt><dd>${textoFranjas(d) || (d && d.notas) ? esc(textoFranjas(d)) + (d && d.notas ? `${textoFranjas(d) ? "<br>" : ""}<span class="muted">${esc(d.notas)}</span>` : "") : vacio("Sin indicar")}</dd>
        <dt>Contacto</dt><dd>${enlacesContacto(a.contacto) || vacio("Sin indicar")}</dd>
      </dl></article>`; }).join("")}</div>`
    : `<p class="empty">${fPerf ? "Ningún alumno coincide." : "Todavía no hay fichas de alumnos."}</p>`}`;
}

/* ================= horarios semanales ================= */
const DIAS_C = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const JORNADA_DEF = [1, 2, 3, 4, 5].map(dia => ({ dia, inicio: "09:00", fin: "22:00" }));
const jornadaDe = profId => { const p = profById(profId); return p && Array.isArray(p.jornada) && p.jornada.length ? p.jornada : JORNADA_DEF; };
/** Huecos libres (≥ 30 min) de cada día: jornada menos lo ocupado. ocupados: [{dia, ini, fin}] en minutos. */
function huecosLibres(jornada, ocupados){
  const out = [];
  for (const j of jornada) {
    let tramos = [[mins(j.inicio), mins(j.fin)]];
    for (const o of ocupados.filter(o => o.dia === j.dia)) tramos = tramos.flatMap(([a, b]) => o.fin <= a || o.ini >= b ? [[a, b]] : [[a, Math.min(b, o.ini)], [Math.max(a, o.fin), b]].filter(([x, y]) => y - x > 0));
    for (const [a, b] of tramos) if (b - a >= 30) out.push({ dia: j.dia, ini: a, fin: b });
  }
  return out;
}
const durTxt = m => m >= 60 ? (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`) : `${m} min`;
/** Rejilla semanal. bloques: [{dia, ini, fin, titulo, sub, color, attrs, aviso}] · libres: [{dia, ini, fin}] */
function rejilla({ dias, bloques, libres, vacioClic, altoDisponible }){
  const todos = [...bloques, ...libres];
  const desde = Math.floor(Math.min(9 * 60, ...todos.map(b => b.ini)) / 60) * 60, hasta = Math.ceil(Math.max(22 * 60, ...todos.map(b => b.fin)) / 60) * 60;
  // En pantalla completa la escala se ajusta para que quepa todo el día sin desplazarse.
  const PX = altoDisponible ? Math.max(0.45, Math.min(1.6, altoDisponible / (hasta - desde))) : 0.9, alto = (hasta - desde) * PX;
  const horas = []; for (let h = desde; h <= hasta; h += 60) horas.push(h);
  return `<div class="rejilla-wrap"><div class="rejilla" style="--dias:${dias.length}">
    <div class="rj-esquina"></div>${dias.map(d => `<div class="rj-dia">${d.etiqueta}</div>`).join("")}
    <div class="rj-horas" style="height:${alto}px">${horas.map(h => `<span style="top:${(h - desde) * PX}px">${hhmmA(h)}</span>`).join("")}</div>
    ${dias.map(d => `<div class="rj-col" style="height:${alto}px" data-dia="${d.dia}" data-desde="${desde}" data-px="${PX}"${vacioClic ? ' data-vacio="1"' : ""}>
      ${horas.slice(1, -1).map(h => `<i class="rj-linea" style="top:${(h - desde) * PX}px"></i>`).join("")}
      ${libres.filter(l => l.dia === d.dia).map(l => `<div class="rj-libre" style="top:${(l.ini - desde) * PX}px;height:${(l.fin - l.ini) * PX}px" title="Libre ${hhmmA(l.ini)}–${hhmmA(l.fin)}"><span>Libre · ${durTxt(l.fin - l.ini)}</span></div>`).join("")}
      ${bloques.filter(b => b.dia === d.dia).map(b => `<div class="rj-bloque${b.aviso ? " aviso" : ""}${b.clase === "prueba" ? " prueba" : ""}${b.clase === "disponible" ? " disponible" : ""}" style="top:${(b.ini - desde) * PX}px;height:${Math.max(22, (b.fin - b.ini) * PX - 2)}px;--c:${b.color}" ${b.attrs || ""} title="${esc(hhmmA(b.ini) + "–" + hhmmA(b.fin) + " · " + b.titulo + (b.aviso ? " · " + b.aviso : ""))}"><b>${esc(b.titulo)}</b><small>${hhmmA(b.ini)}–${hhmmA(b.fin)}${b.sub ? " · " + esc(b.sub) : ""}</small>${b.aviso ? `<small class="rj-aviso">! ${esc(b.aviso)}</small>` : ""}${b.quitar ? `<button type="button" class="rj-x" data-quitar-h="${esc(b.quitar)}" aria-label="Quitar del horario" title="Quitar del horario">✕</button>` : ""}</div>`).join("")}
    </div>`).join("")}
  </div></div>`;
}
const hhmmA = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");

/* ---- pantalla completa ---- */
let horarioFS = false;
const altoFS = () => Math.max(300, window.innerHeight - 130);
const botonFS = () => `<button class="btn" type="button" id="fsOn">⛶ Pantalla completa</button>`;
const envolverFS = (titulo, extra, grid) => `<div class="horario-fs"><div class="fs-cab"><h2>${titulo}</h2>${extra}<button class="btn" type="button" id="fsOff">Salir ✕</button></div>${grid}</div>`;
// La pantalla completa se pide para toda la página (no se redibuja); el horario la ocupa entera con CSS.
function entrarFS(){ horarioFS = true; render(); const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
function salirFS(){ horarioFS = false; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); render(); }
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && horarioFS) { horarioFS = false; render(); } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && horarioFS && !document.querySelector(".modal")) salirFS(); });
let fsResize = null;
window.addEventListener("resize", () => { if (!horarioFS) return; clearTimeout(fsResize); fsResize = setTimeout(render, 150); });

/* ---- horario de una profesora (Jefa de estudios) ---- */
const horariosDe = profId => (S.rincon.horarios || []).filter(h => h.profesorId === profId);
/** Lo que se puede colocar en el horario de una profesora: sus parejas y grupos, y sus alumnos que no están en ninguno. */
function destinosDe(profId){
  const out = gruposVivos().filter(g => g.profesorId === profId).map(g => ({ tipo: "grupo", id: g.id, nombre: g.nombre, sub: tipoGrupo(g), alumnos: (g.miembros || []).filter(m => !m.hasta || m.hasta > hoyK()).map(m => m.alumnoId) }));
  const alumnos = new Map((S.rincon.alumnos || []).map(a => [a.id, a])), vistos = new Set();
  const sufijo = a => a.academiaId && a.academiaId !== "spanish-with-irene" ? " · " + ((academias().find(x => x.id === a.academiaId) || {}).corto || "") : "";
  const indiv = (a, extra, grupoId) => { if (!a || vistos.has(a.id) || a.estado === "finalizado") return; vistos.add(a.id);
    out.push({ tipo: "alumno", id: a.id, nombre: nombreCompleto(a), sub: "Individual" + sufijo(a) + (extra ? " · " + extra : ""), alumnos: [a.id], grupoId: grupoId || null }); };
  const suyos = profId === YO ? misAlumnos() : alumnadoIrene().filter(a => { const act = asignacionActual(a.id); return act && act.profesorId === profId; });
  // primero los individuales de verdad; después, los que están en pareja o grupo (por si de momento dan clase sola/o)
  for (const a of suyos) if (!companeros(a.id)) indiv(a);
  for (const a of suyos) { const c = companeros(a.id); if (c) indiv(a, `sin ${c.g.tipo === "pareja" ? "su pareja" : "su grupo"} (${c.g.nombre})`, c.g.id); }
  // alumnos de una propuesta guardada para esta profesora (aún no son pareja)
  for (const pp of (S.rincon.propuestas || []).filter(x => x.estado === "guardada" && x.profesorId === profId))
    for (const id of pp.miembros || []) { const otros = (pp.miembros || []).filter(o => o !== id).map(o => alumnos.get(o)).filter(Boolean).map(o => o.nombre);
      indiv(alumnos.get(id), `propuesta con ${nombresY(otros)}`); }
  return out.sort((x, y) => !!x.grupoId - !!y.grupoId || x.nombre.localeCompare(y.nombre, "es"));
}
const destinoDe = (profId, d) => destinosDe(profId).find(x => x.tipo === d.tipo && x.id === d.id) || null;
/** Colores del horario por tipo de clase. */
const COLOR_CLASE = { individual: "#B35B3A", pareja: "#626833", grupo: "#7D4E6E", prueba: "#C99A2E", disponible: "#D4789B" };
const esDisponible = h => h && h.tipo === "disponible";
function claseDeDestino(dest){
  if (!dest) return "individual";
  if (dest.tipo === "alumno") return "individual";
  const g = (S.rincon.grupos || []).find(x => x.id === dest.id);
  if (g && g.estado === "prueba") return "prueba";
  return g && g.tipo === "pareja" ? "pareja" : "grupo";
}
const leyendaClases = () => `<div class="leyenda-cl">${[["individual", "Individual"], ["pareja", "Pareja"], ["grupo", "Grupo"], ["prueba", "En prueba"], ["disponible", "Disponible"]].map(([k, l]) => `<span class="${k === "prueba" ? "prueba" : ""}" style="--c:${COLOR_CLASE[k]}"><i></i>${l}</span>`).join("")}</div>`;
/** Avisos de una clase colocada: se solapa con otra o cae fuera de la disponibilidad de algún alumno. */
function avisoHorario(h, todas, dest){
  if (esDisponible(h)) return "";
  const i = mins(h.inicio), f = mins(h.fin);
  if (todas.some(o => o.id !== h.id && !esDisponible(o) && o.dia === h.dia && mins(o.inicio) < f && i < mins(o.fin))) return "se solapa con otra clase";
  if (dest && !h.dispOk) { const fuera = fueraDisp(dest, h.dia, i, f); if (fuera.length) return `fuera de la disponibilidad de ${nombresY(fuera)}`; }
  return "";
}
/** Nombres de los alumnos de un destino que no han marcado disponibilidad a esa hora (los que no tienen disponibilidad no cuentan). */
function fueraDisp(dest, dia, i, f){
  if (!dest) return [];
  return dest.alumnos.filter(id => { const d = disponibilidadDe(id); return d && !d.rotativos && (d.franjas || []).length && !d.franjas.some(fr => fr.dia === dia && mins(fr.inicio) <= i && f <= mins(fr.fin)); })
    .map(id => ((S.rincon.alumnos || []).find(a => a.id === id) || { nombre: "?" }).nombre);
}
/** Al soltar fuera de su disponibilidad: pregunta si lo ha confirmado. Devuelve null si se cancela, o el valor de dispOk. */
function confirmarFuera(dest, dia, i, f){
  const fuera = fueraDisp(dest, dia, i, f); if (!fuera.length) return false;
  return confirm(`${nombresY(fuera)} no ${fuera.length > 1 ? "han" : "ha"} marcado disponibilidad el ${DIAS[dia].toLowerCase()} de ${hhmmA(i)} a ${hhmmA(f)}.\n\n¿Lo ${fuera.length > 1 ? "colocas" : "colocas"} igualmente porque ya lo habéis hablado y sí puede?`) ? true : null;
}
let hProf = "";
function vHorarioCoord(propio){
  const profs = profesoras();
  if (!propio && !profs.length) return `${aviso()}${headCoord("Horarios", "El horario semanal de cada profesora.")}<p class="empty">Añade primero a las profesoras en «Profesorado».</p>`;
  if (!propio && !profs.some(p => p.id === hProf)) hProf = profs[0].id;
  const pid = propio ? YO : hProf;
  const hs = horariosDe(pid), dests = destinosDe(pid), jornada = jornadaDe(pid);
  const bloques = hs.map(h => {
    if (esDisponible(h)) return { dia: h.dia, ini: mins(h.inicio), fin: mins(h.fin), titulo: "Disponible", sub: h.nota || "", color: COLOR_CLASE.disponible, clase: "disponible", attrs: `data-horario="${esc(h.id)}" data-arr-nombre="Disponible"`, aviso: "", quitar: puedeEscribir() ? h.id : "" };
    const d = destinoDe(pid, h.destino);
    const tipoCl = claseDeDestino(h.destino);
    if (propio && d && !pasaPrivDest(d)) return { dia: h.dia, ini: mins(h.inicio), fin: mins(h.fin), titulo: "Ocupado", sub: "", color: "#8a8079", clase: "", attrs: "", aviso: "" };
    return { dia: h.dia, ini: mins(h.inicio), fin: mins(h.fin), titulo: d ? d.nombre : "(ya no está con esta profesora)", sub: d ? d.sub + (tipoCl === "prueba" ? " · en prueba" : "") : "", color: COLOR_CLASE[tipoCl], clase: tipoCl, attrs: `data-horario="${esc(h.id)}" data-arr-nombre="${esc(d ? d.nombre : "")}"`, aviso: d ? avisoHorario(h, hs, d) : "revisa esta clase", quitar: puedeEscribir() ? h.id : "" }; });
  const libres = huecosLibres(jornada, bloques);
  const colocado = (tipo, id) => hs.some(h => h.destino && h.destino.tipo === tipo && h.destino.id === id);
  // los alumnos de una pareja o grupo ya colocado no salen sueltos en la lista (se pueden elegir igualmente en «+ Colocar»)
  // los alumnos que ya están en una pareja o grupo no salen sueltos en la lista (si hace falta, se eligen en «+ Colocar»)
  const ocultos = new Set((profById(pid) || {}).ocultosHorario || []);
  const pendientes = dests.filter(d => pasaPrivDest(d) && !d.grupoId && !colocado(d.tipo, d.id));
  const sinHora = pendientes.filter(d => !ocultos.has(d.tipo + ":" + d.id)), ocultosL = pendientes.filter(d => ocultos.has(d.tipo + ":" + d.id));
  const disp = bloques.filter(b => b.clase === "disponible"), dispMin = disp.reduce((t, b) => t + b.fin - b.ini, 0);
  const dias = [1, 2, 3, 4, 5, 6, 7].filter(dia => dia <= 5 || hs.some(h => h.dia === dia) || jornada.some(j => j.dia === dia)).map(dia => ({ dia, etiqueta: DIAS_C[dia] }));
  const ocupado = bloques.filter(b => b.clase !== "disponible").reduce((t, b) => t + b.fin - b.ini, 0);
  const resumenH = `${durTxt(ocupado)} de clase${dispMin ? ` · ${durTxt(dispMin)} disponibles` : ""}`;
  if (horarioFS) return envolverFS(propio ? "Mi horario fijo" : `Horario · ${esc(nombreProf(pid))}`, `${botonDeshacer()}<span class="muted">${resumenH}</span>${leyendaClases()}`,
    rejilla({ dias, bloques, libres: [], vacioClic: puedeEscribir(), altoDisponible: altoFS() }));
  return `${aviso()}
  ${propio ? head("Mi espacio de profe", "Mi horario", "Tu horario fijo semanal: coloca a tus alumnos, parejas y grupos, márcate huecos «Disponible», muévelos o devuélvelos a la lista. No cambia tu agenda. Horas de España.", `<div class="headside">${botonDeshacer()}${botonFS()}${puedeEscribir() ? `<button class="btn primary" type="button" id="colocar">+ Colocar</button>` : ""}</div>`, "var(--burdeos)") : headCoord("Horarios", "Coloca a los alumnos, parejas y grupos de cada profesora y sus bloques «Disponible». Arrastra los bloques para moverlos o devuélvelos a la lista para quitarlos (también con la ✕). Pulsa un bloque para cambiar día, hora o duración. Horas de España.",
    `<div class="headside">${botonDeshacer()}${botonFS()}${puedeEscribir() ? `<button class="btn primary oliva" type="button" id="colocar">+ Colocar</button>` : ""}</div>`)}
  <div class="tools">${propio ? selectorMH() : `<div class="seg profes" role="group" aria-label="Profesora">${profs.map(p => `<button type="button" data-hprof="${p.id}" aria-pressed="${hProf === p.id}" style="--pc:${colorProf(p.id)}"><i></i>${esc(p.nombre)}</button>`).join("")}</div>`}
    <span class="muted" style="font-size:.85rem">${resumenH} a la semana</span>${leyendaClases()}</div>
  <div class="horario-cols">
    ${rejilla({ dias, bloques, libres: [], vacioClic: puedeEscribir() })}
    <aside class="sinhora"><h3>Sin hora asignada <span class="muted">(${sinHora.length})</span></h3>
      <p class="muted" style="font-size:.78rem;margin:0 0 8px">Arrástralos al horario. Para quitar una clase del horario, arrástrala aquí.</p>
      ${puedeEscribir() ? `<div class="arrastrable bloque-disp" data-arr-disp="1" data-arr-nombre="Disponible"><span class="asa" aria-hidden="true">⋮⋮</span><b>Bloque disponible</b><small>Arrástralo para marcar un hueco para un alumno</small></div>` : ""}
      ${sinHora.length ? `<ul>${sinHora.map(d => `<li class="arrastrable" data-arr-dest="${d.tipo}:${d.id}" data-arr-nombre="${esc(d.nombre)}"><span class="asa" aria-hidden="true" style="color:${COLOR_CLASE[claseDeDestino(d)]}">⋮⋮</span><button class="link" type="button" data-colocar="${d.tipo}:${d.id}">${esc(d.nombre)}</button>${puedeEscribir() ? `<button type="button" class="sh-x" data-ocultar="${d.tipo}:${d.id}" aria-label="Quitar de la lista" title="Quitar de la lista">✕</button>` : ""}</li>`).join("")}</ul>` : `<p class="empty">Todo colocado.</p>`}
      ${ocultosL.length ? `<details class="ocultos"><summary>Quitados de la lista (${ocultosL.length})</summary><ul>${ocultosL.map(d => `<li><span>${esc(d.nombre)}</span>${puedeEscribir() ? `<button type="button" class="link" data-mostrar="${d.tipo}:${d.id}">Volver a mostrar</button>` : ""}</li>`).join("")}</ul></details>` : ""}
    </aside>
  </div>`;
}
function formHorario(profId, h, preset = {}){
  const nuevo = !h, dests = destinosDe(profId);
  const v = h || { dia: preset.dia || 1, inicio: preset.inicio || "17:00", fin: "", destino: preset.destino || (dests[0] ? { tipo: dests[0].tipo, id: dests[0].id } : null), nota: "" };
  const dur = h ? mins(h.fin) - mins(h.inicio) : 60;
  const sel = v.destino ? v.destino.tipo + ":" + v.destino.id : "";
  const disp0 = h ? esDisponible(h) : !!preset.disponible;
  const m = modal(`<h2>${nuevo ? "Colocar en el horario" : disp0 ? "Bloque disponible" : "Clase del horario"} · ${esc(nombreProf(profId))}</h2>
    <form id="fh2" class="fgrid" novalidate>
      <fieldset class="field full"><legend>Tipo</legend><div class="estados">
        <label class="check"><input type="radio" name="h_tipo" value="clase"${disp0 ? "" : " checked"}> Clase con un alumno, pareja o grupo</label>
        <label class="check"><input type="radio" name="h_tipo" value="disponible"${disp0 ? " checked" : ""}> <span class="punto-rosa"></span>Disponible (hueco para un alumno)</label></div></fieldset>
      <label class="field full" id="h_dest_box">Alumno, pareja o grupo<select id="h_dest">${dests.map(d => `<option value="${d.tipo}:${d.id}"${d.tipo + ":" + d.id === sel ? " selected" : ""}>${esc(d.nombre)} · ${esc(d.sub)}</option>`).join("")}</select></label>
      <p class="muted full" id="h_disp" style="font-size:.84rem;margin:0"></p>
      <div class="full fuera-box" id="h_fuera" hidden><p id="h_fuera_t"></p><label class="check"><input type="checkbox" id="h_ok"${h && h.dispOk ? " checked" : ""}> Sí puede a esta hora: lo ha confirmado (quitar el aviso)</label></div>
      <label class="field">Día<select id="h_dia">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}"${d === v.dia ? " selected" : ""}>${DIAS[d]}</option>`).join("")}</select></label>
      <label class="field">Empieza <span class="muted">(hora de España)</span><input id="h_ini" type="time" step="900" value="${esc(v.inicio)}"></label>
      <label class="field">Duración<select id="h_dur">${[30, 45, 60, 75, 90, 120].map(x => `<option value="${x}"${x === dur ? " selected" : ""}>${durTxt(x)}</option>`).join("")}</select></label>
      <label class="field">Nota (opcional)<input id="h_nota" value="${esc(v.nota || "")}" maxlength="120" placeholder="Ej.: cada dos semanas"></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full">${nuevo ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="h_borrar">Quitar del horario</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary oliva">Guardar</button></div>
    </form>`);
  const dsel = m.querySelector("#h_dest"), info = m.querySelector("#h_disp");
  const tipoSel = () => m.querySelector("input[name=h_tipo]:checked").value;
  const syncTipo = () => { const dp = tipoSel() === "disponible"; m.querySelector("#h_dest_box").hidden = dp; info.hidden = dp; m.querySelector("#h_nota").placeholder = dp ? "Ej.: para alumno nuevo B1" : "Ej.: cada dos semanas"; };
  m.querySelectorAll("input[name=h_tipo]").forEach(r => r.onchange = syncTipo);
  const pinta = () => { const d = dests.find(x => x.tipo + ":" + x.id === dsel.value); const t = d ? d.alumnos.map(id => { const a = alumnadoIrene().find(x => x.id === id), f = textoFranjas(disponibilidadDe(id)); return f ? `${a ? a.nombre : "?"}: ${f}` : ""; }).filter(Boolean) : []; info.textContent = ""; void t; };
  const fueraBox = m.querySelector("#h_fuera");
  const pintaFuera = () => { const d = dests.find(x => x.tipo + ":" + x.id === dsel.value), ini = m.querySelector("#h_ini").value;
    const fu = tipoSel() === "clase" && d && ini ? fueraDisp(d, Number(m.querySelector("#h_dia").value), mins(ini), mins(ini) + Number(m.querySelector("#h_dur").value)) : [];
    fueraBox.hidden = !fu.length; if (fu.length) m.querySelector("#h_fuera_t").textContent = `${nombresY(fu)} no ${fu.length > 1 ? "han" : "ha"} marcado disponibilidad a esta hora.`; };
  m.querySelector("#fh2").addEventListener("change", pintaFuera); m.querySelector("#fh2").addEventListener("input", pintaFuera);
  dsel.onchange = () => { pinta(); pintaFuera(); }; pinta(); syncTipo(); pintaFuera();
  const bo = m.querySelector("#h_borrar"); if (bo) bo.onclick = () => guardar([{ coleccion: "horarios", id: h.id, datos: null }], "Quitar del horario", "Quitado del horario.");
  m.querySelector("#fh2").onsubmit = e => {
    e.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const esDisp = tipoSel() === "disponible";
    if (!esDisp && !dsel.value) return fail("Esta profesora todavía no tiene alumnos asignados. Puedes marcar un bloque «Disponible».");
    const ini = m.querySelector("#h_ini").value; if (!ini) return fail("Indica la hora de inicio.");
    const fin = mins(ini) + Number(m.querySelector("#h_dur").value); if (fin > 24 * 60) return fail("La clase no puede pasar de medianoche.");
    const [tipo, id] = (dsel.value || ":").split(":");
    const datos = { ...(h ? sinId(h) : { creadoEn: Date.now() }), profesorId: profId, dia: Number(m.querySelector("#h_dia").value), inicio: ini, fin: hhmmA(fin),
      tipo: esDisp ? "disponible" : "clase", destino: esDisp ? null : { tipo, id }, nota: m.querySelector("#h_nota").value.trim(), dispOk: !esDisp && !fueraBox.hidden && m.querySelector("#h_ok").checked };
    guardar([{ coleccion: "horarios", id: h ? h.id : D.nuevoId("horarios", "ho"), nuevo, datos }], "Horario", nuevo ? (esDisp ? "Bloque disponible añadido." : "Clase colocada en el horario.") : "Horario guardado.");
  };
}
function formJornada(profId){
  const p = profById(profId);
  const m = modal(`<h2>Horario de trabajo · ${esc(p.esYo ? "Sara (yo)" : p.nombre)}</h2>
    <p class="muted">Las horas en las que puede dar clase. Lo que quede libre dentro de este horario se marca en verde.</p>
    <form id="fj" class="fgrid" novalidate><fieldset class="field full"><legend>Hora de España</legend>${editorFranjas("j_fr", jornadaDe(profId))}</fieldset>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div></form>`);
  conectarFranjas(m);
  m.querySelector("#fj").onsubmit = e => {
    e.preventDefault();
    const fr = leerFranjas(m, "j_fr"); if (fr.error) { const er = m.querySelector("#f_err"); er.textContent = fr.error; er.hidden = false; return; }
    const base = baseInicial(), doc = (S.rincon.profesores || []).find(x => x.id === profId), ini = base.find(c => c.coleccion === "profesores" && c.id === profId);
    guardar([...base.filter(c => !(c.coleccion === "profesores" && c.id === profId)), { coleccion: "profesores", id: profId, nuevo: !doc, datos: { ...(doc ? sinId(doc) : ini ? ini.datos : { nombre: p.nombre, esYo: !!p.esYo, activo: true }), jornada: fr.franjas } }], "Horario de trabajo", "Horario de trabajo guardado.");
  };
}

/* ---- arrastrar en el horario de la profesora ---- */
let arrFin = 0;   // para no abrir el formulario justo después de soltar
/**
 * Arrastre con ratón (al moverse 5 px) o dedo (manteniendo pulsado 350 ms).
 * op: { nombre, dur (min), agarre (min desde el inicio del bloque), soltar({ dia, inicio } | "lista" | null) }
 */
function arrastrar(el, pd, op){
  const tactil = pd.pointerType === "touch", x0 = pd.clientX, y0 = pd.clientY;
  let activo = false, timer = null, fantasma = null, destino = null, colAct = null, ultimo = null, raf = 0, previa = null;
  const bloquearScroll = e => { if (activo) e.preventDefault(); };
  const empezar = () => {
    activo = true; document.body.classList.add("arrastrando");
    fantasma = document.createElement("div"); fantasma.className = "arr-fantasma"; fantasma.innerHTML = `<b>${esc(op.nombre)}</b><small></small>`;
    document.body.appendChild(fantasma);
    if (tactil && navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    mover(pd);
  };
  const limpiar = () => {
    clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; if (previa) previa.remove();
    document.removeEventListener("pointermove", alMover); document.removeEventListener("pointerup", alSoltar); document.removeEventListener("pointercancel", cancelar);
    document.removeEventListener("touchmove", bloquearScroll);
    document.body.classList.remove("arrastrando"); if (fantasma) fantasma.remove();
    if (colAct) colAct.classList.remove("rj-destino"); document.querySelector(".sinhora")?.classList.remove("rj-destino");
  };
  const mover = e => {
    fantasma.style.left = e.clientX + 12 + "px"; fantasma.style.top = e.clientY + 8 + "px";
    const bajo = document.elementFromPoint(e.clientX, e.clientY), col = bajo && bajo.closest(".rj-col"), lista = bajo && bajo.closest(".sinhora");
    if (colAct && colAct !== col) colAct.classList.remove("rj-destino");
    document.querySelector(".sinhora")?.classList.toggle("rj-destino", !!lista && op.quitable);
    if (col) {
      colAct = col; col.classList.add("rj-destino");
      const r = col.getBoundingClientRect(), px = Number(col.dataset.px), desdeC = Number(col.dataset.desde);
      let m = desdeC + Math.round(((e.clientY - r.top) / px - (op.agarre || 0)) / 15) * 15;
      m = Math.max(0, Math.min(m, 24 * 60 - op.dur));
      destino = { dia: Number(col.dataset.dia), inicio: hhmmA(m) };
      fantasma.querySelector("small").textContent = `${DIAS_C[destino.dia]} ${hhmmA(m)}–${hhmmA(m + op.dur)}`;
      if (!previa) { previa = document.createElement("div"); previa.className = "rj-previa"; }
      if (previa.parentNode !== col) col.appendChild(previa);
      fantasma.classList.add("sobre-col");
      previa.style.top = (m - desdeC) * px + "px"; previa.style.height = Math.max(22, op.dur * px - 2) + "px";
      previa.innerHTML = `<b>${hhmmA(m)}–${hhmmA(m + op.dur)}</b><small>${esc(op.nombre)}</small>`;
    } else if (lista && op.quitable) { if (previa) previa.remove(); fantasma.classList.remove("sobre-col"); colAct = null; destino = "lista"; fantasma.querySelector("small").textContent = "Quitar del horario"; }
    else { if (previa) previa.remove(); fantasma.classList.remove("sobre-col"); colAct = null; destino = null; fantasma.querySelector("small").textContent = ""; }
  };
  // desplazar la página sola al acercarse al borde (para llegar a horas de abajo o volver a la lista)
  const autoScroll = () => {
    raf = 0; if (!activo || !ultimo) return;
    const m = 70, h = window.innerHeight, y = ultimo.clientY;
    const v = y < m ? -Math.ceil((m - y) / 4) : y > h - m ? Math.ceil((y - (h - m)) / 4) : 0;
    if (v) { window.scrollBy(0, v); mover(ultimo); raf = requestAnimationFrame(autoScroll); }
  };
  const alMover = e => {
    if (!activo) { const d = Math.hypot(e.clientX - x0, e.clientY - y0); if (tactil) { if (d > 8) limpiar(); return; } if (d < 5) return; empezar(); }
    e.preventDefault(); ultimo = { clientX: e.clientX, clientY: e.clientY }; mover(e); if (!raf) raf = requestAnimationFrame(autoScroll);
  };
  const alSoltar = () => { const era = activo; limpiar(); if (!era) return; arrFin = Date.now(); op.soltar(destino); };
  const cancelar = () => { limpiar(); };
  if (tactil) { timer = setTimeout(empezar, 350); document.addEventListener("touchmove", bloquearScroll, { passive: false }); }
  document.addEventListener("pointermove", alMover, { passive: false }); document.addEventListener("pointerup", alSoltar); document.addEventListener("pointercancel", cancelar);
}
function conectarArrastreHorario(v){
  if (!puedeEscribir()) return;
  v.querySelectorAll(".sinhora [data-arr-dest]").forEach(li => li.addEventListener("pointerdown", pd => {
    if (pd.button !== 0) return;
    const [tipo, id] = li.dataset.arrDest.split(":");
    arrastrar(li, pd, { nombre: li.dataset.arrNombre, dur: 60, agarre: 0, quitable: false, soltar: dest => {
      if (!dest || dest === "lista") return;
      const ok = confirmarFuera(destinoDe(profVista(), { tipo, id }), dest.dia, mins(dest.inicio), mins(dest.inicio) + 60); if (ok === null) return;
      guardar([{ coleccion: "horarios", id: D.nuevoId("horarios", "ho"), nuevo: true, datos: { profesorId: profVista(), dia: dest.dia, inicio: dest.inicio, fin: hhmmA(mins(dest.inicio) + 60), destino: { tipo, id }, nota: "", dispOk: ok, creadoEn: Date.now() } }],
        "Colocar en el horario", `${li.dataset.arrNombre}: ${DIAS[dest.dia].toLowerCase()} ${dest.inicio}.`);
    } });
  }));
  v.querySelectorAll(".sinhora [data-arr-disp]").forEach(el => el.addEventListener("pointerdown", pd => {
    if (pd.button !== 0) return;
    arrastrar(el, pd, { nombre: "Disponible", dur: 60, agarre: 0, quitable: false, soltar: dest => {
      if (!dest || dest === "lista") return;
      guardar([{ coleccion: "horarios", id: D.nuevoId("horarios", "ho"), nuevo: true, datos: { profesorId: profVista(), dia: dest.dia, inicio: dest.inicio, fin: hhmmA(mins(dest.inicio) + 60), tipo: "disponible", destino: null, nota: "", creadoEn: Date.now() } }],
        "Bloque disponible", `Disponible: ${DIAS[dest.dia].toLowerCase()} ${dest.inicio}.`);
    } });
  }));
  v.querySelectorAll("[data-quitar-h]").forEach(x => {
    x.addEventListener("pointerdown", e => e.stopPropagation());
    x.onclick = e => { e.stopPropagation(); const h = (S.rincon.horarios || []).find(y => y.id === x.dataset.quitarH); if (!h) return;
      const nom = x.closest(".rj-bloque").dataset.arrNombre || "este bloque";
      if (confirm(`¿Quitar «${nom}» (${DIAS[h.dia].toLowerCase()} ${h.inicio}) del horario?`)) guardar([{ coleccion: "horarios", id: h.id, datos: null }], "Quitar del horario", esDisponible(h) ? "Bloque disponible quitado." : "Quitado del horario."); };
  });
  v.querySelectorAll(".rj-bloque[data-horario]").forEach(bl => bl.addEventListener("pointerdown", pd => {
    if (pd.button !== 0 || pd.target.closest(".rj-x")) return;
    const h = (S.rincon.horarios || []).find(x => x.id === bl.dataset.horario); if (!h) return;
    const col = bl.closest(".rj-col"), px = Number(col.dataset.px), agarre = (pd.clientY - bl.getBoundingClientRect().top) / px;
    arrastrar(bl, pd, { nombre: bl.dataset.arrNombre || "Clase", dur: mins(h.fin) - mins(h.inicio), agarre, quitable: true, soltar: dest => {
      if (!dest) return;
      if (dest === "lista") { guardar([{ coleccion: "horarios", id: h.id, datos: null }], "Quitar del horario", esDisponible(h) ? "Bloque disponible quitado." : "Clase quitada del horario."); return; }
      if (dest.dia === h.dia && dest.inicio === h.inicio) return;
      const dur = mins(h.fin) - mins(h.inicio), ok = esDisponible(h) ? false : confirmarFuera(destinoDe(h.profesorId, h.destino), dest.dia, mins(dest.inicio), mins(dest.inicio) + dur); if (ok === null) return;
      guardar([{ coleccion: "horarios", id: h.id, datos: { ...sinId(h), dia: dest.dia, inicio: dest.inicio, fin: hhmmA(mins(dest.inicio) + dur), dispOk: ok } }], "Mover en el horario", `${esDisponible(h) ? "Disponible movido" : "Movida"} a ${DIAS[dest.dia].toLowerCase()} ${dest.inicio}.`);
    } });
  }));
}

/* ---- mi horario (desde la agenda) ---- */
let semanaMH = 0;
let mhModo = (() => { try { return localStorage.getItem("rincon-mh") || "fijo"; } catch (e) { return "fijo"; } })();
const selectorMH = () => `<div class="seg" role="group" aria-label="Qué horario ver"><button type="button" data-mh="fijo" aria-pressed="${mhModo === "fijo"}">Horario fijo</button><button type="button" data-mh="agenda" aria-pressed="${mhModo === "agenda"}">Semana de la agenda</button></div>`;
/** En modo «Compartir», ¿se puede enseñar este alumno/pareja/grupo? */
const pasaPrivDest = d => !modoPrivado || d.alumnos.every(id => { const a = (S.rincon.alumnos || []).find(x => x.id === id); return !a || pasaFiltroPriv(a.academiaId); });
const profVista = () => location.hash.slice(1) === "profe-horario" ? YO : hProf;
function vMiHorario(){
  if (mhModo === "fijo") return vHorarioCoord(true);
  const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7) + semanaMH * 7);
  const dias = [1, 2, 3, 4, 5, 6, 7].map(dia => { const d = new Date(lunes); d.setDate(d.getDate() + dia - 1); return { dia, fecha: dayKey(d), etiqueta: `${DIAS_C[dia]} ${d.getDate()}` }; });
  const fechas = new Map(dias.map(d => [d.fecha, d.dia])), tipos = tiposAgenda(), ac = academias();
  const evs = (S.agenda || []).filter(i => i.kind === "event" && !i.example && fechas.has(i.date) && i.start && i.end);
  const bloques = evs.map(ev => {
    const a = ac.find(x => (x.tiposAgenda || []).includes(ev.type)), tipo = tipos.find(t => t.id === ev.type);
    const oculto = modoPrivado && (!a || a.id !== "spanish-with-irene");
    return { dia: fechas.get(ev.date), ini: mins(ev.start), fin: mins(ev.end), titulo: oculto ? "Ocupado" : ev.title, sub: oculto ? "" : a ? a.corto : (tipo ? tipo.label : ""),
      color: oculto ? "#8a8079" : a ? (a.id === "spanish-with-irene" ? "var(--burdeos)" : "var(--oliva)") : (/^#[0-9a-f]{6}$/i.test(tipo && tipo.color || "") ? tipo.color : "#8a8079"), aviso: "" };
  });
  const jornada = jornadaDe(YO), libres = huecosLibres(jornada, bloques);
  const usados = dias.filter(d => d.dia <= 5 || bloques.some(b => b.dia === d.dia) || jornada.some(j => j.dia === d.dia));
  const ocupado = bloques.reduce((t, b) => t + b.fin - b.ini, 0);
  const fin = new Date(lunes); fin.setDate(fin.getDate() + 6);
  if (horarioFS) return envolverFS(`Mi horario · ${lunes.getDate()} ${MN[lunes.getMonth()].slice(0, 3)} – ${fin.getDate()} ${MN[fin.getMonth()].slice(0, 3)}`,
    `<div class="monthnav"><button class="iconbtn" type="button" data-sem="-1" aria-label="Semana anterior">${ic("left")}</button><button class="iconbtn" type="button" data-sem="1" aria-label="Semana siguiente">${ic("right")}</button></div><span class="muted">${durTxt(ocupado)} de clase</span>`,
    rejilla({ dias: usados, bloques, libres: [], vacioClic: false, altoDisponible: altoFS() }));
  return `${aviso()}
  ${head("Mi espacio de profe", "Mi horario", "Tu semana tal y como está en tu agenda (solo se lee). Horas de España.", `<div class="headside">${botonFS()}</div>`, "var(--burdeos)")}
  <div class="tools">${selectorMH()}<div class="monthnav"><button class="iconbtn" type="button" data-sem="-1" aria-label="Semana anterior">${ic("left")}</button><b>${lunes.getDate()} ${MN[lunes.getMonth()].slice(0, 3)} – ${fin.getDate()} ${MN[fin.getMonth()].slice(0, 3)}</b><button class="iconbtn" type="button" data-sem="1" aria-label="Semana siguiente">${ic("right")}</button></div>
    ${semanaMH ? `<button class="link" type="button" data-sem="0">Esta semana</button>` : ""}
    <span class="muted" style="font-size:.85rem">${durTxt(ocupado)} de clase</span></div>
  ${rejilla({ dias: usados, bloques, libres: [], vacioClic: false })}`;
}

/* ================= ausencias (vacaciones, no puede dar clase…) ================= */
const TIPOS_AUS = { vacaciones: "Vacaciones", nopuede: "No puede dar clase", enfermedad: "Enfermedad", otro: "Otro motivo" };
const finAus = x => x.hasta || x.desde;
const ausenciasDe = id => (S.rincon.ausencias || []).filter(x => x.alumnoId === id).sort((a, b) => a.desde < b.desde ? 1 : -1);
/** Ausencia que cubre una fecha. */
const ausenteEn = (id, fecha) => (S.rincon.ausencias || []).find(x => x.alumnoId === id && x.desde <= fecha && fecha <= finAus(x)) || null;
const textoAus = x => `${TIPOS_AUS[x.tipo] || "Ausencia"} ${x.hasta && x.hasta !== x.desde ? `del ${fechaCorta(x.desde)} al ${fechaCorta(x.hasta)}` : `el ${fechaCorta(x.desde)}`}`;
/** Etiqueta para listas: «Vacaciones hasta 20 dic» si está ausente hoy, «Vacaciones desde 10 dic» si empieza en ≤ 14 días. */
function etiquetaAus(id){
  const hoy = hoyK(), en14 = dayKey(new Date(Date.now() + 14 * 864e5));
  const ahora = ausenteEn(id, hoy);
  if (ahora) return `<span class="aus">${esc(TIPOS_AUS[ahora.tipo] || "Ausente")}${finAus(ahora) !== hoy ? " hasta " + fechaCorta(finAus(ahora)) : " hoy"}</span>`;
  const prox = (S.rincon.ausencias || []).filter(x => x.alumnoId === id && x.desde > hoy && x.desde <= en14).sort((a, b) => a.desde < b.desde ? -1 : 1)[0];
  return prox ? `<span class="aus prox">${esc(TIPOS_AUS[prox.tipo] || "Ausencia")} desde ${fechaCorta(prox.desde)}</span>` : "";
}
function formAusencia(alumno, aus){
  const nueva = !aus, v = aus || { tipo: "vacaciones", desde: hoyK(), hasta: "", nota: "" };
  const lista = alumno ? null : misAlumnos().filter(a => a.estado !== "finalizado").sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const m = modal(`<h2>${nueva ? "Apuntar ausencia" : "Ausencia"}${alumno ? " · " + esc(nombreCompleto(alumno)) : ""}</h2>
    <form id="fau" class="fgrid" novalidate>
      ${lista ? `<label class="field full">Alumno<select id="au_al"><option value="">Elige un alumno</option>${lista.map(a => `<option value="${a.id}">${esc(nombreCompleto(a))}</option>`).join("")}</select></label>` : ""}
      <label class="field full">Motivo<select id="au_tipo">${Object.entries(TIPOS_AUS).map(([k, l]) => `<option value="${k}"${k === v.tipo ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Desde<input id="au_desde" type="date" value="${esc(v.desde)}"></label>
      <label class="field">Hasta <span class="muted">(vacío = un solo día)</span><input id="au_hasta" type="date" value="${esc(v.hasta || "")}"></label>
      <label class="field full">Nota (opcional)<input id="au_nota" value="${esc(v.nota || "")}" maxlength="200" placeholder="Ej.: vuelve el 7 de enero · avisó por WhatsApp"></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full">${nueva ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="au_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const bo = m.querySelector("#au_borrar");
  if (bo) bo.onclick = () => guardar([{ coleccion: "ausencias", id: aus.id, datos: null }], "Eliminar ausencia", "Ausencia eliminada.");
  m.querySelector("#fau").onsubmit = e => {
    e.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const alumnoId = alumno ? alumno.id : m.querySelector("#au_al").value, desde = m.querySelector("#au_desde").value, hasta = m.querySelector("#au_hasta").value;
    if (!alumnoId) return fail("Elige el alumno.");
    if (!desde) return fail("Indica desde qué día.");
    if (hasta && hasta < desde) return fail("La fecha «hasta» no puede ser anterior a «desde».");
    const datos = { ...(aus ? sinId(aus) : { creadoEn: Date.now() }), alumnoId, tipo: m.querySelector("#au_tipo").value, desde, hasta: hasta && hasta !== desde ? hasta : null, nota: m.querySelector("#au_nota").value.trim() };
    const a = (S.rincon.alumnos || []).find(x => x.id === alumnoId);
    guardar([{ coleccion: "ausencias", id: aus ? aus.id : D.nuevoId("ausencias", "au"), nuevo: nueva, datos }], "Ausencia", `Ausencia de ${a ? a.nombre : "alumno"} guardada.`);
  };
}
function seccionAusencias(a){
  const hoy = hoyK(), todas = ausenciasDe(a.id), proximas = todas.filter(x => finAus(x) >= hoy).reverse(), pasadas = todas.filter(x => finAus(x) < hoy);
  const fila = x => `<li class="clic" data-aus="${esc(x.id)}" tabindex="0"><span class="num">${fechaCorta(x.desde)}</span><span>${esc(textoAus(x))}${x.nota ? ` · <span class="muted">${esc(x.nota)}</span>` : ""}</span><span class="pill ${x.desde <= hoy && hoy <= finAus(x) ? "warn" : "mute"}">${x.desde <= hoy && hoy <= finAus(x) ? "Ahora" : finAus(x) < hoy ? "Pasada" : "Próxima"}</span></li>`;
  return `<section class="section"><header><h3>Ausencias</h3>${puedeEscribir() ? `<button class="link" type="button" id="nuevaAus">+ Apuntar ausencia</button>` : ""}</header>
    ${proximas.length ? `<ul class="hist">${proximas.map(fila).join("")}</ul>` : `<p class="empty">Ninguna ausencia prevista.</p>`}
    ${pasadas.length ? `<details class="ayuda"><summary>Anteriores (${pasadas.length})</summary><ul class="hist">${pasadas.map(fila).join("")}</ul></details>` : ""}</section>`;
}

/* ================= coordinación: profesorado, asignaciones y disponibilidad ================= */
const IRENE = "spanish-with-irene";
const DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MODALIDADES = { individual: "Individual", pareja: "Pareja", grupo3: "Grupo de 3", grupo4: "Grupo de 4" };
const modLabel = k => MODALIDADES[k] || (k === "grupo" ? "Grupo" : "");
const esGrupo = k => k === "grupo" || k === "grupo3" || k === "grupo4";
const profesores = () => (S.rincon.profesores || []).filter(p => p.activo !== false).sort((a, b) => (b.esYo ? 1 : 0) - (a.esYo ? 1 : 0) || a.nombre.localeCompare(b.nombre, "es"));
const profById = id => (S.rincon.profesores || []).find(p => p.id === id) || (id === YO ? { id: YO, nombre: "Sara", esYo: true } : null);
const nombreProf = id => { const p = profById(id); return p ? (p.esYo ? "Sara (yo)" : p.nombre) : "—"; };
const hoyK = () => dayKey(new Date());
/** Asignaciones vigentes (sin fecha de fin o con fin futuro). */
const vigente = x => !x.hasta || x.hasta > hoyK();   // cerrada hoy = ya no vigente
const asignacionesDe = alumnoId => (S.rincon.asignaciones || []).filter(x => x.destino && x.destino.tipo === "alumno" && x.destino.id === alumnoId).sort((a, b) => (a.desde || "") < (b.desde || "") ? 1 : -1);
const asignacionActual = alumnoId => asignacionesDe(alumnoId).find(vigente) || null;
const alumnadoIrene = () => (S.rincon.alumnos || []).filter(a => a.academiaId === IRENE);
/** Alumnos de las profesoras (Jefa de estudios): los de Irene que no son míos. Mis alumnos se quedan en Mi espacio de profe. */
const alumnadoCoord = () => { const mios = new Set(misAlumnos().map(a => a.id)); return alumnadoIrene().filter(a => !mios.has(a.id)); };
const profesoras = () => profesores().filter(p => !p.esYo);
const disponibilidadDe = id => (S.rincon.disponibilidad || []).find(d => d.id === id) || null;
const textoFranjas = d => (d && d.rotativos ? "Turnos rotativos" + (d.franjas && d.franjas.length ? " · " : "") : "") + textoFranjasSolo(d);
const textoFranjasSolo = d => d && d.franjas && d.franjas.length ? agruparFranjas(d.franjas).map(f => { const ds = diasDeRango(f.dia); return `${ds.length > 1 ? (ds.length === 7 ? "Todos los días" : `${DIAS[ds[0]].slice(0, 3)}–${DIAS[ds[ds.length - 1]].slice(0, 3)}`) : DIAS[ds[0]].slice(0, 3)} ${f.inicio}–${f.fin}`; }).join(" · ") : "";
const minutosHorario = h => (h || []).reduce((t, f) => t + Math.max(0, mins(f.fin) - mins(f.inicio)), 0);

/** Cambiar la profesora de un alumno desde su ficha (también una profe nueva, que se guarda en Profesorado). */
function formCambiarProf(a){
  const act = asignacionActual(a.id), cur = act ? act.profesorId : "";
  const m = modal(`
    <h2>Profesora de ${esc(nombreCompleto(a))}</h2>
    <form id="fcp" class="fgrid" novalidate>
      <label class="field full">Profesora<select id="cp_prof">${cur ? "" : `<option value="" selected>Sin asignar</option>`}<option value="${YO}"${cur === YO ? " selected" : ""}>Sara (yo)</option>${profesoras().map(p => `<option value="${p.id}"${p.id === cur ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}<option value="__nueva">+ Añadir otra profe…</option></select></label>
      <label class="field full" id="cp_nueva_box" hidden>Nombre de la nueva profe<input id="cp_nueva" maxlength="60" autocomplete="off"></label>
      <p class="banner full" id="cp_aviso" hidden>${esc(a.nombre)} dejará de estar en Mis alumnos y pasará a «Alumnos que has pasado a otra profe». Sus clases contigo siguen en tu historial y en tu factura.</p>
      <p class="muted full" style="font-size:.82rem;margin:0">Una profe nueva se guarda en Profesorado y ya saldrá en esta lista las próximas veces.</p>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  const sel = m.querySelector("#cp_prof"), box = m.querySelector("#cp_nueva_box"), av = m.querySelector("#cp_aviso");
  sel.onchange = () => { box.hidden = sel.value !== "__nueva"; av.hidden = !(cur === YO && sel.value && sel.value !== YO); if (!box.hidden) m.querySelector("#cp_nueva").focus(); };
  m.querySelector("#fcp").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    let pid = sel.value, nombreP = "";
    const cambios = [...baseInicial()];
    if (pid === "__nueva") {
      nombreP = m.querySelector("#cp_nueva").value.trim();
      if (!nombreP) return fail("Escribe el nombre de la nueva profe.");
      const ya = profesoras().find(p => p.nombre.trim().toLowerCase() === nombreP.toLowerCase());
      if (ya) pid = ya.id;
      else { pid = D.nuevoId("profesores", "pr");
        cambios.push({ coleccion: "profesores", id: pid, nuevo: true, datos: { nombre: nombreP, esYo: false, academias: [a.academiaId], niveles: NIVELES.slice(), modalidades: ["individual", "pareja", "grupo3", "grupo4"], capacidadAlumnos: null, especialidades: [], observaciones: "", activo: true } }); }
    }
    if (!pid) return fail("Elige una profesora.");
    if (pid === cur) return fail("Ya tiene esa profesora.");
    cambios.push(...cambiosAsignar(a, pid, act ? act.modalidad : null, null));
    const quien = pid === YO ? "" : (nombreP || nombreProf(pid));
    guardar(cambios, "Cambiar profesora", pid === YO ? `${a.nombre} vuelve a Mis alumnos.` : `${a.nombre} pasa a ${quien}.`);
  };
}

/** Cambios para asignar un profesor: cierra la asignación vigente y abre otra. */
function cambiosAsignar(alumno, profesorId, modalidad, horario){
  const act = asignacionActual(alumno.id), hoy = hoyK(), out = [];
  if (act && act.profesorId === profesorId) {
    out.push({ coleccion: "asignaciones", id: act.id, datos: { ...sinId(act), modalidad: modalidad || act.modalidad, ...(horario ? { horario } : {}) } });
    return out;
  }
  if (act) out.push({ coleccion: "asignaciones", id: act.id, datos: { ...sinId(act), hasta: hoy, estado: "finalizada" } });
  if (profesorId) out.push({ coleccion: "asignaciones", id: D.nuevoId("asignaciones", "as"), nuevo: true,
    datos: { destino: { tipo: "alumno", id: alumno.id }, profesorId, modalidad: modalidad || "individual", estado: "confirmada", desde: hoy, hasta: null, horario: horario || [] } });
  return out;
}

/** Rangos de días que se pueden elegir de una vez. */
const RANGOS_DIAS = [["1-5", "Lunes a viernes"], ["1-4", "Lunes a jueves"], ["2-5", "Martes a viernes"], ["1-3", "Lunes a miércoles"], ["6-7", "Sábado y domingo"], ["1-7", "Todos los días"]];
const diasDeRango = r => { const [x, y] = String(r).split("-").map(Number); return y ? Array.from({ length: y - x + 1 }, (_, i) => x + i) : [x]; };
/** Junta en una fila los días con la misma hora que forman un rango (p. ej. lunes a viernes 17:00–20:00). */
function agruparFranjas(franjas){
  const filas = [], resto = [...(franjas || [])];
  const porHora = new Map(); for (const f of resto) { const k = f.inicio + "|" + f.fin; if (!porHora.has(k)) porHora.set(k, new Set()); porHora.get(k).add(f.dia); }
  const usados = new Set();
  for (const [k, dias] of porHora) for (const [r] of RANGOS_DIAS) {
    const ds = diasDeRango(r); if (ds.every(d => dias.has(d) && !usados.has(k + d))) { ds.forEach(d => usados.add(k + d)); const [inicio, fin] = k.split("|"); filas.push({ dia: r, inicio, fin }); }
  }
  for (const f of resto) if (!usados.has(f.inicio + "|" + f.fin + f.dia)) filas.push(f);
  return filas.sort((x, y) => diasDeRango(x.dia)[0] - diasDeRango(y.dia)[0] || mins(x.inicio) - mins(y.inicio));
}
/** Editor de franjas horarias (disponibilidad o horario). */
function editorFranjas(id, franjas){
  const fila = f => `<li><select data-dia>${DIAS.slice(1).map((d, i) => `<option value="${i + 1}"${f && String(f.dia) === String(i + 1) ? " selected" : ""}>${d}</option>`).join("")}
      <optgroup label="Varios días">${RANGOS_DIAS.map(([v, l]) => `<option value="${v}"${f && String(f.dia) === v ? " selected" : ""}>${l}</option>`).join("")}</optgroup></select>
    <input type="time" data-ini value="${f ? esc(f.inicio) : "17:00"}" step="900"><span>–</span><input type="time" data-fin value="${f ? esc(f.fin) : "18:00"}" step="900">
    <button type="button" class="iconbtn" data-quitarf aria-label="Quitar franja">✕</button></li>`;
  return `<ul class="franjas" id="${id}">${agruparFranjas(franjas).map(fila).join("")}</ul><button type="button" class="link" data-addf="${id}" style="align-self:flex-start">+ Añadir franja</button><template id="${id}_t">${fila(null)}</template>`;
}
function conectarFranjas(root){
  const quitar = () => root.querySelectorAll("[data-quitarf]").forEach(b => b.onclick = () => b.closest("li").remove());
  quitar();
  root.querySelectorAll("[data-addf]").forEach(b => b.onclick = () => {
    const ul = root.querySelector("#" + b.dataset.addf), t = root.querySelector("#" + b.dataset.addf + "_t");
    ul.insertAdjacentHTML("beforeend", t.innerHTML); quitar();
  });
}
function leerFranjas(root, id){
  const out = [], vistos = new Set();
  for (const li of root.querySelectorAll(`#${id} li`)) {
    const dias = diasDeRango(li.querySelector("[data-dia]").value), inicio = li.querySelector("[data-ini]").value, fin = li.querySelector("[data-fin]").value;
    if (!inicio || !fin) continue;
    if (mins(fin) <= mins(inicio)) return { error: `En ${dias.length > 1 ? (RANGOS_DIAS.find(r => r[0] === li.querySelector("[data-dia]").value) || ["", "esos días"])[1].toLowerCase() : DIAS[dias[0]]}, la hora de fin tiene que ser posterior a la de inicio.` };
    for (const dia of dias) { const k = dia + inicio + fin; if (!vistos.has(k)) { vistos.add(k); out.push({ dia, inicio, fin }); } }
  }
  return { franjas: out.sort((a, b) => a.dia - b.dia || mins(a.inicio) - mins(b.inicio)) };
}

const TODA_SEMANA = [1, 2, 3, 4, 5, 6, 7].map(dia => ({ dia, inicio: "00:00", fin: "23:59" }));   // turnos rotativos: vale cualquier bloque
/* ---- huecos de las profesoras para un alumno nuevo ---- */
/** Horas ocupadas de una profesora: su horario fijo (sin los bloques «Disponible»); en mi caso, también mis clases de esta semana en la agenda. */
function ocupadoProf(pid, sinAlumno){
  const occ = horariosDe(pid).filter(h => !esDisponible(h) && !(sinAlumno && h.destino && h.destino.tipo === "alumno" && h.destino.id === sinAlumno)).map(h => ({ dia: h.dia, ini: mins(h.inicio), fin: mins(h.fin) }));
  if (pid === YO) {
    const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    const fechas = new Map([1, 2, 3, 4, 5, 6, 7].map(dia => { const d = new Date(lunes); d.setDate(d.getDate() + dia - 1); return [dayKey(d), dia]; }));
    for (const ev of S.agenda || []) if (ev.kind === "event" && !ev.example && fechas.has(ev.date) && ev.start && ev.end) occ.push({ dia: fechas.get(ev.date), ini: mins(ev.start), fin: mins(ev.end) });
  }
  return occ;
}
const restarTramos = (tramos, quitar) => tramos.flatMap(t => { let r = [[t.ini, t.fin]]; for (const q of quitar.filter(q => q.dia === t.dia)) r = r.flatMap(([a, b]) => q.fin <= a || q.ini >= b ? [[a, b]] : [[a, Math.min(b, q.ini)], [Math.max(a, q.fin), b]].filter(([x, y]) => y > x)); return r.map(([ini, fin]) => ({ ...t, ini, fin })); });
/** Para unas franjas de disponibilidad: qué profesoras (yo incluida) tienen un bloque «Disponible» que encaja, y cuándo. Solo cuentan los bloques rosas. */
function huecosProfesoras(franjas, nivel, sinAlumno){
  if (!franjas || !franjas.length) return null;
  const out = [];
  for (const p of [profById(YO), ...profesoras()]) {
    const occ = ocupadoProf(p.id, sinAlumno);
    const disp = restarTramos(horariosDe(p.id).filter(esDisponible).map(h => ({ dia: h.dia, ini: mins(h.inicio), fin: mins(h.fin), disp: true })), occ);
    const encajes = [];
    for (const t of disp) for (const f of franjas.filter(f => f.dia === t.dia)) {
      const ini = Math.max(t.ini, mins(f.inicio)), fin = Math.min(t.fin, mins(f.fin));
      if (fin - ini >= Math.min(60, t.fin - t.ini) && fin - ini >= 30) encajes.push({ dia: t.dia, ini, fin, disp: !!t.disp });
    }
    if (!encajes.length) continue;
    encajes.sort((a, b) => b.disp - a.disp || a.dia - b.dia || a.ini - b.ini);
    const nivelOk = !nivel || !(p.niveles || []).length || p.niveles.includes(nivel);
    out.push({ p, encajes, nivelOk, conDisp: encajes.some(e => e.disp), minutos: encajes.reduce((t, e) => t + e.fin - e.ini, 0) });
  }
  return out.sort((a, b) => b.nivelOk - a.nivelOk || b.conDisp - a.conDisp || b.minutos - a.minutos);
}
function htmlHuecosProf(lista, conBoton){
  if (lista === null) return `<p class="muted" style="font-size:.82rem;margin:0">Añade su disponibilidad para ver qué profesora tiene hueco.</p>`;
  if (!lista.length) return `<p class="muted" style="font-size:.82rem;margin:0">Ningún bloque «Disponible» de las profesoras coincide con su disponibilidad. Puedes marcarlos en Horarios o en Mi horario.</p>`;
  return `<ul class="sugprof">${lista.map(x => `<li><div class="sp-cab">${etiquetaProf(x.p.id)}${x.nivelOk ? "" : `<small class="muted">· no tiene ese nivel</small>`}${conBoton && puedeEscribir() ? `<button type="button" class="link" data-asigprof="${x.p.id}">Asignar</button>` : ""}</div>
    <div class="sp-huecos">${x.encajes.slice(0, 6).map(e => `<span class="sp-h${e.disp ? " disp" : ""}">${DIAS_C[e.dia]} ${hhmmA(e.ini)}–${hhmmA(e.fin)}</span>`).join("")}${x.encajes.length > 6 ? `<span class="muted">+${x.encajes.length - 6}</span>` : ""}</div></li>`).join("")}</ul>`;
}
/** Alta o edición de un alumno de la academia desde Jefa de estudios. */
function formAlumnoCoord(alumno, preset = {}){
  const nuevo = !alumno, a = alumno || { nombre: "", apellidos: "", edad: null, nacionalidad: "", lenguaMaterna: "", nivelInicial: "", nivelObjetivo: "", modalidadPreferida: "individual", estado: "pendiente", modoPago: "pack" };
  const act = alumno ? asignacionActual(alumno.id) : (preset.profesorId ? { profesorId: preset.profesorId, modalidad: "individual" } : null), disp = alumno ? disponibilidadDe(alumno.id) : null;
  if (nuevo && preset.profesorId) a.estado = "activo";
  const m = modal(`
    <h2>${nuevo ? "Nuevo alumno · Spanish with Irene" : "Coordinación · " + esc(nombreCompleto(a))}</h2>
    <form id="fac" class="fgrid" novalidate>
      ${nuevo ? `<label class="field">Nombre<input id="c_nombre" maxlength="60"></label><label class="field">Apellidos<input id="c_apellidos" maxlength="80"></label>` : ""}
      <label class="field">Edad<input id="c_edad" type="number" min="3" max="99" step="1" value="${a.edad ?? ""}"></label>
      <label class="field">Nivel inicial<select id="c_ini"><option value="">Sin nivel</option>${NIVELES.map(n => `<option${n === a.nivelInicial ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="check full" id="c_solo_box"><input type="checkbox" id="c_solo"${a.soloIndividual ? " checked" : ""}> Solo clases individuales: no quiere pareja ni grupo (no aparecerá en el matching)</label>
      <p class="muted full" style="font-size:.82rem;margin:0">La modalidad (individual, pareja o grupo) se calcula sola según «Parejas y grupos».</p>
      <label class="field">Estado<select id="c_estado">${Object.entries(ESTADOS_ALUMNO).map(([k, l]) => `<option value="${k}"${k === a.estado ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field">Profesora<select id="c_prof"><option value="">Sin asignar</option><option value="${YO}"${act && act.profesorId === YO ? " selected" : ""}>Sara (yo)</option>${profesoras().map(p => `<option value="${p.id}"${act && act.profesorId === p.id ? " selected" : ""}>${esc(p.esYo ? "Sara (yo)" : p.nombre)}</option>`).join("")}</select></label>
      <fieldset class="field full"><legend>Disponibilidad <span class="muted">· la del formulario de entrada, en hora de España</span></legend>${editorFranjas("c_disp", disp && disp.franjas)}
        <label class="check" style="margin-top:8px"><input type="checkbox" id="c_rot"${disp && disp.rotativos ? " checked" : ""}> <b>Turnos rotativos</b> · su horario cambia según la semana (no se avisa si cae fuera de estas franjas)</label>
        <label class="field" style="margin-top:8px">Notas de disponibilidad<input id="c_dnotas" value="${esc((disp && disp.notas) || "")}" maxlength="200" placeholder="Ej.: flexible · mejor por la tarde · vive en Japón (+8 h)"></label></fieldset>
      <div class="field full sug-box"><span class="sug-tit">Bloques «Disponible» que encajan con su disponibilidad</span><div id="c_sug"></div></div>
      <label class="field full">Observaciones de coordinación<textarea id="c_obs" rows="2" maxlength="1000">${esc(a.observacionesCoord || "")}</textarea></label>
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  conectarFranjas(m);
  const prof = m.querySelector("#c_prof"), est = m.querySelector("#c_estado");
  const pintarSug = () => { const fr = leerFranjas(m, "c_disp"); const box = m.querySelector("#c_sug");
    box.innerHTML = fr.error ? `<p class="muted" style="font-size:.82rem;margin:0">${esc(fr.error)}</p>` : htmlHuecosProf(huecosProfesoras(m.querySelector("#c_rot").checked ? TODA_SEMANA : fr.franjas, m.querySelector("#c_ini").value || (alumno && nivelActual(alumno)) || "", alumno && alumno.id), true);
    box.querySelectorAll("[data-asigprof]").forEach(b => b.onclick = () => { prof.value = b.dataset.asigprof; prof.onchange(); box.querySelectorAll("li").forEach(li => li.classList.toggle("elegida", li.contains(b))); }); };
  m.querySelector("#fac").addEventListener("input", pintarSug); m.querySelector("#fac").addEventListener("change", pintarSug);
  m.querySelector("#fac").addEventListener("click", e => { if (e.target.closest("[data-addf],[data-quitarf]")) setTimeout(pintarSug, 0); });
  prof.onchange = () => { if (prof.value && est.value === "pendiente") est.value = "activo"; if (!prof.value && est.value === "activo") est.value = "pendiente"; };
  pintarSug();
  m.querySelector("#fac").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const edadTxt = m.querySelector("#c_edad").value.trim(), edad = edadTxt === "" ? null : Number(edadTxt);
    if (edad != null && (!Number.isInteger(edad) || edad < 3 || edad > 99)) return fail("La edad tiene que ser un número entre 3 y 99.");
    const fr = leerFranjas(m, "c_disp"); if (fr.error) return fail(fr.error);
    const datos = { ...(alumno ? sinId(alumno) : { academiaId: IRENE, modoPago: "pack", lenguaMaterna: "", clasesPreviasTarifa: null, creadoEn: Date.now() }),
      edad, nivelInicial: m.querySelector("#c_ini").value, soloIndividual: m.querySelector("#c_solo").checked, estado: est.value, observacionesCoord: m.querySelector("#c_obs").value.trim() };
    if (nuevo) { datos.nombre = m.querySelector("#c_nombre").value.trim(); datos.apellidos = m.querySelector("#c_apellidos").value.trim(); if (!datos.nombre) return fail("Escribe el nombre del alumno."); }
    if (prof.value && est.value === "pendiente") return fail("Si tiene profesor asignado, el estado no puede ser «Pendiente de asignación».");
    const id = alumno ? alumno.id : D.nuevoId("alumnos", "al"), al = { ...datos, id };
    const cambios = [...baseInicial(), { coleccion: "alumnos", id, nuevo, datos },
      ...cambiosAsignar(al, prof.value || null, null, null)];
    const dnotas = m.querySelector("#c_dnotas").value.trim();
    const rot = m.querySelector("#c_rot").checked;
    if (fr.franjas.length || dnotas || rot || disponibilidadDe(id)) cambios.push({ coleccion: "disponibilidad", id, nuevo: !disponibilidadDe(id), datos: { personaTipo: "alumno", zonaHoraria: "Europe/Madrid", franjas: fr.franjas, notas: dnotas, rotativos: rot } });
    guardar(cambios, nuevo ? "Nuevo alumno (coordinación)" : "Coordinación del alumno", prof.value === YO ? `${datos.nombre || nombreCompleto(a)} pasa a Mis alumnos.` : nuevo ? `${datos.nombre} añadido al alumnado.` : "Datos de coordinación guardados.");
  };
}

function tabCoordinacion(a){
  const act = asignacionActual(a.id), hist = asignacionesDe(a.id), disp = disponibilidadDe(a.id);
  return `
    <dl class="facts">
      <div><dt>Estado</dt><dd>${esc(ESTADOS_ALUMNO[a.estado] || a.estado || "—")}</dd></div><div><dt>Edad</dt><dd>${a.edad ?? "—"}</dd></div>
      <div><dt>Nivel</dt><dd>${esc(nivelActual(a) || "—")}</dd></div><div><dt>Modalidad</dt><dd>${esc(modLabel(modalidadDe(a)) || "—")}${a.soloIndividual ? " · solo individual" : ""}</dd></div>
      <div><dt>Profesora</dt><dd>${act ? esc(nombreProf(act.profesorId)) : "Sin asignar"}</dd></div>
      ${(() => { const c = companeros(a.id); return c ? `<div class="full"><dt>${c.g.tipo === "pareja" ? "Pareja" : "Grupo"}</dt><dd><b>${esc(c.g.nombre)}</b> · con ${esc(nombresY(c.otros.map(nombreCompleto)))}${c.g.estado === "prueba" ? " · en prueba" : " · fija"}</dd></div>` : ""; })()}
      <div class="full"><dt>Disponibilidad</dt><dd>${esc(textoFranjas(disp) || "Sin indicar")}${disp && disp.notas ? `<br><span class="muted">${esc(disp.notas)}</span>` : ""}</dd></div>
    </dl>
    ${a.observacionesCoord ? `<p class="note">${esc(a.observacionesCoord)}</p>` : ""}
    ${!act ? `<section class="section"><header><h3>Bloques «Disponible» que encajan</h3></header>${htmlHuecosProf(huecosProfesoras(disp && disp.rotativos ? TODA_SEMANA : disp && disp.franjas, nivelActual(a), a.id), false)}<p class="muted" style="font-size:.78rem;margin:6px 0 0">Para asignarla, pulsa «Editar coordinación».</p></section>` : ""}
    ${puedeEscribir() ? `<button class="btn sm" type="button" id="editCoord" style="align-self:flex-start">Editar coordinación</button>` : ""}
    ${(() => { const inc = (S.rincon.incidencias || []).filter(i => i.alumnoId === a.id); return `<section class="section"><header><h3>Incidencias</h3>${puedeEscribir() ? `<button class="link" type="button" id="incAlumno">+ Nueva</button>` : ""}</header>
      ${inc.length ? `<ul class="hist">${inc.map(i => `<li><span class="num">${fechaCorta(i.fecha)}</span><span>${esc(i.descripcion.slice(0, 70))}</span><span class="pill ${ESTADOS_INC[i.estado]?.[1] || "mute"}">${ESTADOS_INC[i.estado]?.[0] || ""}</span></li>`).join("")}</ul>` : `<p class="empty">Sin incidencias.</p>`}</section>`; })()}
    <section class="section"><header><h3>Historial de profesores</h3></header>
      ${hist.length ? `<ul class="hist">${hist.map(x => `<li><span class="num">${x.desde ? fechaCorta(x.desde) : "—"}</span><span>${esc(nombreProf(x.profesorId))}</span><span class="muted">${vigente(x) ? "Actual" : "hasta " + fechaCorta(x.hasta)}</span></li>`).join("")}</ul>` : `<p class="empty">Sin asignaciones.</p>`}</section>`;
}

/** Ficha de profesor. */
function formProfesor(p){
  const nuevo = !p, v = p || { nombre: "", especialidades: [], niveles: NIVELES.slice(), modalidades: ["individual", "pareja", "grupo3", "grupo4"], capacidadAlumnos: null, observaciones: "", activo: true };
  const m = modal(`
    <h2>${nuevo ? "Nueva profesora" : esc(v.esYo ? "Sara (yo)" : v.nombre)}</h2>
    <form id="fpr" class="fgrid" novalidate>
      <label class="field">Nombre<input id="r_nombre" value="${esc(v.nombre)}" maxlength="60"${v.esYo ? " disabled" : ""}></label>
      <label class="field">Máximo de alumnos <span class="muted">(opcional)</span><input id="r_cap" type="number" min="0" step="1" value="${v.capacidadAlumnos ?? ""}"></label>
      <label class="field full">Especialidades<input id="r_esp" value="${esc((v.especialidades || []).join(", "))}" maxlength="200" placeholder="Ej.: conversación, DELE, negocios"></label>
      <fieldset class="field"><legend>Niveles que imparte</legend><div class="estados">${NIVELES.map(n => `<label class="check"><input type="checkbox" data-niv value="${n}"${(v.niveles || []).includes(n) ? " checked" : ""}> ${n}</label>`).join("")}</div></fieldset>
      <fieldset class="field"><legend>Modalidades</legend><div class="estados">${Object.entries(MODALIDADES).map(([k, l]) => `<label class="check"><input type="checkbox" data-modp value="${k}"${(v.modalidades || []).includes(k) ? " checked" : ""}> ${l}</label>`).join("")}</div></fieldset>
      <label class="field full">Observaciones<textarea id="r_obs" rows="2" maxlength="1000">${esc(v.observaciones || "")}</textarea></label>
      ${!nuevo && !v.esYo ? `<label class="check full"><input type="checkbox" id="r_baja"${v.activo === false ? " checked" : ""}> Ya no trabaja en la academia (se oculta de las listas)</label>` : ""}
      <p class="err full" id="f_err" hidden></p>
      <div class="mfoot full"><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
    </form>`);
  m.querySelector("#fpr").onsubmit = ev => {
    ev.preventDefault();
    const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
    const nombre = v.esYo ? v.nombre : m.querySelector("#r_nombre").value.trim(), capTxt = m.querySelector("#r_cap").value.trim(), cap = capTxt === "" ? null : Number(capTxt);
    if (!nombre) return fail("Escribe el nombre del profesor.");
    if (cap != null && (!Number.isInteger(cap) || cap < 0)) return fail("El máximo de alumnos tiene que ser un número entero.");
    const id = p ? p.id : D.nuevoId("profesores", "pr"), baja = m.querySelector("#r_baja");
    const datos = { ...(p ? sinId(p) : { esYo: false, academias: [IRENE] }), nombre, capacidadAlumnos: cap,
      especialidades: m.querySelector("#r_esp").value.split(",").map(x => x.trim()).filter(Boolean),
      niveles: [...m.querySelectorAll("[data-niv]:checked")].map(x => x.value), modalidades: [...m.querySelectorAll("[data-modp]:checked")].map(x => x.value),
      observaciones: m.querySelector("#r_obs").value.trim(), activo: baja ? !baja.checked : true };
    const cambios = [...baseInicial().filter(c => !(c.coleccion === "profesores" && c.id === id)), { coleccion: "profesores", id, nuevo: !(S.rincon.profesores || []).some(x => x.id === id), datos }];
    guardar(cambios, nuevo ? "Nuevo profesor" : "Editar profesor", nuevo ? `${nombre} añadido al profesorado.` : "Profesor guardado.");
  };
}

/** Carga de cada profesor: alumnos con asignación vigente y horas semanales de su horario. */
function cargaProfesores(){
  const al = new Map(alumnadoCoord().map(a => [a.id, a]));
  return profesoras().map(p => {
    const asig = (S.rincon.asignaciones || []).filter(x => x.profesorId === p.id && vigente(x) && x.destino && (x.destino.tipo !== "alumno" || al.has(x.destino.id)));
    const alumnos = asig.filter(x => x.destino.tipo === "alumno").map(x => al.get(x.destino.id)).filter(a => a && a.estado !== "finalizado");
    const n = alumnos.length, cap = Number.isInteger(p.capacidadAlumnos) ? p.capacidadAlumnos : 0;
    const cuenta = k => alumnos.filter(x => modalidadDe(x) === k).length;
    return { p, alumnos, n, cap, ind: cuenta("individual"), par: cuenta("pareja"), g3: cuenta("grupo3"), g4: cuenta("grupo4"), lleno: !!cap && n >= cap };
  });
}

/* ================= ficha del alumno ================= */
let fichaAbierta = null, fichaTab = "resumen";
function abrirFicha(id, tab = "resumen"){ fichaAbierta = id; fichaTab = tab; fichaSucia = false; pintarFicha(true); }
function cerrarFicha(){ fichaAbierta = null; fichaSucia = false; $("#drawerRoot").innerHTML = ""; }
let fichaSucia = false;
function pintarFicha(forzar = false){
  if (fichaSucia && !forzar && $("#drawerRoot .dbody")) return;   // hay cambios sin guardar en la ficha
  fichaSucia = false;
  const a = (S.rincon.alumnos || []).find(x => x.id === fichaAbierta);
  if (!a) { cerrarFicha(); return; }
  const st = modelo().porAlumno.get(a.id), ac = acad(a.academiaId);
  const clases = (st ? st.consumos : []).slice().reverse();
  const dadas = clases.filter(c => !c.prevista);
  // Información académica, Seguimiento y Notas se quitaron a petición de Sara (el código se conserva por si se recuperan).
  const tabs = [["resumen", "Resumen"], ["perfil", "Perfil"], ["packs", "Packs"], ["historial", "Historial"],
    ...(a.academiaId === IRENE && !misAlumnos().some(x => x.id === a.id) ? [["coordinacion", "Coordinación"]] : [])];
  const fila = c => { const r = modelo().datos.registros.get(c.eventId); return `<li class="clic" data-clase="${esc(c.eventId)}" tabindex="0"><span class="num">${fechaCorta(c.fecha)}</span><span>${cap(c.modalidad)} · ${c.minutos} min${r && r.contenido ? ` · <span class="muted">${esc(r.contenido)}</span>` : ""}${c.nota ? ` · <span class="muted">${esc(c.nota)}</span>` : ""}</span>${etiquetaConsumo(c)}</li>`; };
  let body;
  if (fichaTab === "resumen") body = `
    <dl class="facts">
      <div><dt>Academia</dt><dd>${esc(ac.nombre)}</dd></div><div><dt>Estado</dt><dd>${esc(ESTADOS_ALUMNO[a.estado] || a.estado || "—")}</dd></div>
      <div><dt>Nivel inicial</dt><dd>${esc(a.nivelInicial || "—")}</dd></div><div><dt>Forma de pago</dt><dd>${a.modoPago === "por_clase" ? "Clase a clase" : "Con pack"}</dd></div>
      <div><dt>Profesora</dt><dd>${(() => { const x = asignacionActual(a.id); return x ? esc(nombreProf(x.profesorId)) : "Sin asignar"; })()}${puedeEscribir() ? ` <button class="link" type="button" id="f_prof">Cambiar</button>` : ""}</dd></div><div><dt>Primera clase en la agenda</dt><dd>${st && st.consumos[0] ? fechaCorta(st.consumos[0].fecha) + " " + st.consumos[0].fecha.slice(0, 4) : "—"}</dd></div>
      <div><dt>Nacionalidad</dt><dd>${esc(a.nacionalidad || "—")}</dd></div><div><dt>Lengua materna</dt><dd>${esc(a.lenguaMaterna || "—")}</dd></div>
      ${a.academiaId === "spanish-with-irene" ? `<div><dt>Clases anteriormente dadas</dt><dd>${st ? st.previasTarifa : 0}${st && st.previasAuto && st.previasAuto >= ((a.clasesPreviasTarifa || {}).clases || 0) ? ' <small class="muted">(de sus packs)</small>' : ""}</dd></div>
      <div><dt>Clases en total contigo</dt><dd>${st ? st.totalTarifa : 0} ${st && st.totalTarifa >= 12 ? "· ya cobras 19/23 €" : "· 17/21 € hasta la 12"}</dd></div>` : ""}
    </dl>
    <section class="section"><header><h3>${st && st.actual ? esc(st.actual.pack.nombre || "Pack actual") : a.modoPago === "por_clase" ? "Clase a clase" : "Pack"}</h3><button class="link" type="button" data-tab="packs">Ver packs</button></header>
      ${st && st.actual ? `${ticksPack(st.actual, a.academiaId, true)}<p><b class="num">${st.actual.realizadas}</b> de ${st.actual.disponibles} realizadas · <b class="num">${st.actual.restantes}</b> ${st.actual.restantes === 1 ? "restante" : "restantes"} · ${pillPack(st.actual)}</p>`
        : `<p class="empty">${a.modoPago === "por_clase" ? "Paga clase a clase." : "Todavía no tiene pack."}</p>`}
    </section>
    ${seccionAusencias(a)}
    <section class="section"><header><h3>Nombres en la agenda</h3></header>
      ${aliasDe(a.id).length ? `<ul class="hist">${aliasDe(a.id).map(z => `<li><span>«${esc(z.texto)}»</span><span class="muted">${esc(acad(z.academiaId).corto)}</span>${puedeEscribir() ? `<button class="link" type="button" data-unalias="${esc(z.id)}">Desvincular</button>` : "<span></span>"}</li>`).join("")}</ul>` : `<p class="empty">Ningún nombre de la agenda está vinculado a esta ficha todavía.</p>`}
    </section>
    <section class="section"><header><h3>Últimas clases</h3><span class="muted" style="font-size:.8rem">${plural(dadas.length, "clase dada", "clases dadas")} en la agenda${a.clasesPreviasTarifa && a.clasesPreviasTarifa.clases ? ` + ${a.clasesPreviasTarifa.clases} anteriores` : ""}</span></header>
      ${clases.length ? `<ul class="hist">${clases.slice(0, 8).map(fila).join("")}</ul>` : `<p class="empty">Sin clases en la agenda.</p>`}</section>
    ${puedeEscribir() ? `<div class="packacts gestion"><button class="link" type="button" id="f_fusion">Fusionar con otra ficha</button><button class="link danger-l" type="button" id="f_borrar">Eliminar ficha</button></div>` : ""}`;
  else if (fichaTab === "packs") body = tabPacks(a, st);
  else if (fichaTab === "academica") body = tabAcademica(a);
  else if (fichaTab === "seguimiento") body = tabSeguimiento(a);
  else if (fichaTab === "notas") body = tabNotas(a);
  else if (fichaTab === "coordinacion") body = tabCoordinacion(a);
  else if (fichaTab === "perfil") body = tabPerfil(a);
  else if (fichaTab === "historial") body = clases.length ? `<ul class="hist">${clases.map(fila).join("")}</ul>` : `<p class="empty">Sin clases en la agenda.</p>`;
  else body = `<p class="phase" style="align-self:flex-start">Próximo paso</p><p class="muted">La pestaña «${esc(tabs.find(t => t[0] === fichaTab)[1])}» llega en los siguientes pasos.</p>`;
  const antes = $("#drawerRoot .dbody"), scrollFicha = antes && antes.dataset.k === fichaAbierta + "|" + fichaTab ? antes.scrollTop : 0;
  $("#drawerRoot").innerHTML = `<div class="scrim" id="fscrim"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-label="Ficha de ${esc(nombreCompleto(a))}">
      <div class="dh"><span class="avatar ${ac.css}">${esc((a.nombre[0] || "") + ((a.apellidos || "")[0] || ""))}</span><div><span class="eyebrow">Ficha de alumno</span><h2><span class="name${resaltado(a.id)}">${esc(nombreCompleto(a))}</span></h2><div style="margin-top:6px">${chip(a.academiaId)}</div></div>
        <div class="dh-actions">${puedeEscribir() ? `<button class="btn sm" type="button" id="f_edit">Editar</button>` : ""}<button class="x" type="button" id="f_close" aria-label="Cerrar ficha"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${fichaTab === k}">${l}</button>`).join("")}</div>
      <div class="dbody" data-k="${esc(fichaAbierta + "|" + fichaTab)}">${fichaTab === "perfil" ? (horaUK ? `<p class="banner">Estás viendo las horas en hora de UK, pero aquí se escriben en <b>hora de España</b>.</p>` : "") + body : pasarHoras(body)}</div>
    </aside>`;
  if (scrollFicha) $("#drawerRoot .dbody").scrollTop = scrollFicha;
  $("#fscrim").onclick = cerrarFicha; $("#f_close").onclick = cerrarFicha;
  const ed = $("#f_edit"); if (ed) ed.onclick = () => formFicha(a);
  const fp = $("#f_prof"); if (fp) fp.onclick = () => formCambiarProf(a);
  const fu = $("#f_fusion"); if (fu) fu.onclick = () => formFusionar(a);
  const fb = $("#f_borrar"); if (fb) fb.onclick = () => eliminarFicha(a);
  document.querySelectorAll("#drawerRoot [data-clase]").forEach(li => { li.onclick = () => formClase(li.dataset.clase); li.onkeydown = e => { if (e.key === "Enter") formClase(li.dataset.clase); }; });
  document.querySelectorAll("#drawerRoot [data-pk]").forEach(b => b.onclick = () => {
    const pk = b.dataset.id ? packById(b.dataset.id) : null, t = b.dataset.pk;
    if (t === "nuevo") formPack(a, null);
    else if (t === "anterior") formPackAnterior(a);
    else if (t === "renovar") formPack(a, null, { renovarDe: pk.id });
    else if (t === "editar") formPack(a, pk);
    else if (t === "ajuste") formAjuste(a, pk);
    else accionPack(t, a, pk);
  });
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { fichaTab = b.dataset.tab; fichaSucia = false; pintarFicha(true); });
  conectarTabsFicha(a); conectarPerfil(a);
  const na = $("#drawerRoot #nuevaAus"); if (na) na.onclick = () => formAusencia(a);
  document.querySelectorAll("#drawerRoot [data-aus]").forEach(li => li.onclick = () => formAusencia(a, (S.rincon.ausencias || []).find(x => x.id === li.dataset.aus)));
  document.querySelectorAll("[data-unalias]").forEach(b => b.onclick = () => { const z = aliasDe(a.id).find(q => q.id === b.dataset.unalias); if (z) quitarAlias(z); });
}

/* ================= router y pantallas ================= */
/* ================= creación de material ================= */
const MAT = crearMaterial({ S, esc, head, aviso, modal, guardar, confirmar, puedeEscribir, render: () => render(), hoyK, fechaCorta, sinId, ic, I,
  nuevoId: (c, p) => D.nuevoId(c, p) });
/* ================= reuniones con alumnos ================= */
const REU = crearReuniones({ S, esc, head, aviso, modal, guardar, guardarSilencioso: (c, m) => D.guardar(c, m), confirmar, puedeEscribir, render: () => render(), hoyK, fechaCorta, sinId, ic, I,
  nombreCompleto, pasaFiltroPriv, nuevoId: (c, p) => D.nuevoId(c, p) });

const VISTAS = { inicio: vInicio, calendario: vCalendario, "profe-resumen": vProfeResumen, "profe-alumnos": vProfeAlumnos, "profe-vincular": vVincular,
  "profe-historial": vHistorial, "conf-tipos": vTipos, "conf-academias": vAcademias, "profe-packs": vPacks, "conf-preferencias": vPreferencias, "profe-factura": vFactura, "profe-seguimiento": vSeguimiento, "profe-actividad": vActividad, "profe-perfiles": vPerfiles, "coord-resumen": vCoordResumen, "coord-alumnado": vAlumnado, "coord-profesorado": vProfesorado, "coord-matching": vMatching, "coord-grupos": vGrupos, "coord-incidencias": vIncidencias, "coord-informes": vInformes, "coord-horarios": vHorarioCoord, "profe-horario": vMiHorario, "profe-diario": vDiario, ...MAT.vistas, ...REU.vistas };

/** Agrupa los datos que llegan de golpe (por ejemplo al volver a la ventana) en un solo redibujado. */
let renderPendiente = false;
function programarRender(){
  if (renderPendiente) return;
  renderPendiente = true;
  requestAnimationFrame(() => { renderPendiente = false; render(); });   // con la ventana minimizada espera a que vuelva
}
function pintarBarra(){
  const t = $("#topinfo"); if (!t) return;
  t.innerHTML = `<span class="seg sm horas" role="group" aria-label="Horas"><button type="button" data-hora="esp" aria-pressed="${!horaUK}">ESP</button><button type="button" data-hora="uk" aria-pressed="${horaUK}">UK</button></span><button type="button" class="privado${modoPrivado ? " on" : ""}" id="privado" aria-pressed="${modoPrivado}"><span class="sw"><i></i></span><span title="${modoPrivado ? "Solo se ve Spanish with Irene" : "Ocultar LSI para compartir pantalla"}">${modoPrivado ? "Compartir: SWI" : "Compartir"}</span></button>`;
  $("#privado").onclick = () => { modoPrivado = !modoPrivado; flashMsg = ""; try { localStorage.setItem("rincon-privado", modoPrivado ? "1" : "0"); } catch (e) {} if (fichaAbierta) cerrarFicha(); cerrarModal(); render(); };
  document.body.classList.toggle("privado-on", modoPrivado);
  t.querySelectorAll("[data-hora]").forEach(b => b.onclick = () => { horaUK = b.dataset.hora === "uk"; try { localStorage.setItem("rincon-hora", horaUK ? "uk" : "esp"); } catch (e) {} render(); });
}
function render(){
  const act = document.activeElement, foco = act && act.id && $("#view") && $("#view").contains(act) ? { id: act.id, ini: act.selectionStart, fin: act.selectionEnd } : null;
  pintar();
  if (foco) { const n = document.getElementById(foco.id); if (n && n !== document.activeElement) { n.focus(); try { if (foco.ini != null) n.setSelectionRange(foco.ini, foco.fin); } catch (e) {} } }
}
function pintar(){
  pintarBarra();
  const app = $("#app"), login = $("#login"), boot = $("#boot");
  boot.hidden = !(S.sesion === "cargando" || ((S.sesion === "dentro" || S.sesion === "demo") && !S.agenda && !S.agendaError));
  login.hidden = S.sesion !== "fuera";
  app.hidden = boot.hidden === false || S.sesion === "fuera";
  if (app.hidden) return;
  let id = location.hash.slice(1);
  if (!VISTAS[id] && !PEND[id]) id = "inicio";
  renderNav(id);
  const v = $("#view");
  let html = VISTAS[id] ? VISTAS[id]() : vPend(id);
  // Modo compartir: las frases fijas que nombran LSI pasan a hablar solo de Spanish with Irene.
  if (modoPrivado) html = html.replace(/LSI Karmele y Spanish with Irene/g, "Spanish with Irene").replace(/de LSI ni de Irene/g, "de Spanish with Irene")
    .replace(/LSI e Irene/g, "Spanish with Irene").replace(/LSI y de Irene/g, "Spanish with Irene");
  v.innerHTML = pasarHoras(html);
  v.style.setProperty("--accent", id.startsWith("coord") ? "var(--oliva)" : id.startsWith("mat-") ? "var(--terracota)" : "var(--burdeos)");
  v.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  v.querySelectorAll("[data-ac]").forEach(b => b.onclick = () => { acFilter = b.dataset.ac; try { localStorage.setItem("rincon-ac", acFilter); } catch (e) {} render(); });
  v.querySelectorAll("[data-mes]").forEach(b => b.onclick = () => { mesHist = sumarMes(mesHist, Number(b.dataset.mes)); render(); });
  if (id === "profe-diario") conectarDiario(v);
  if (id.startsWith("mat-")) MAT.conectar(v);
  if (id === "profe-reuniones") REU.conectar(v);
  // Nombres sin vincular
  const sv = id => modelo().sinVincular.find(x => x.aliasId === id);
  const primera = x => x.eventos.map(id => modelo().eventos.find(e => e.id === id)).filter(Boolean).map(e => e.date).sort()[0];
  v.querySelectorAll("[data-crear]").forEach(b => b.onclick = () => { const x = sv(b.dataset.crear); if (x) formFicha(null, { nombre: x.texto, academiaId: x.academiaId, aliasTexto: x.texto, fechaIncorporacion: primera(x) || dayKey(new Date()) }); });
  v.querySelectorAll("[data-vincular]").forEach(b => b.onclick = () => { const x = sv(b.dataset.vincular); if (x) formVincular(x); });
  v.querySelectorAll("[data-separar]").forEach(b => b.onclick = () => { const x = sv(b.dataset.separar); if (x) formSeparar(x); });
  // Mis alumnos
  v.querySelectorAll("[data-ficha]").forEach(tr => { tr.onclick = () => abrirFicha(tr.dataset.ficha); tr.onkeydown = e => { if (e.key === "Enter") abrirFicha(tr.dataset.ficha); }; });
  const na = v.querySelector("#nuevoAl"); if (na) na.onclick = () => formFicha(null);
  const nag = v.querySelector("#nuevaAusG"); if (nag) nag.onclick = () => formAusencia(null);
  const fq = v.querySelector("#fq");
  if (fq) {
    fq.oninput = () => { fAl.q = fq.value; const p = fq.selectionStart; render(); const n = $("#fq"); n.focus(); n.setSelectionRange(p, p); };
    [["fnivel", "nivel"], ["festado", "estado"], ["fpago", "pago"]].forEach(([id, k]) => v.querySelector("#" + id).onchange = e => { fAl[k] = e.target.value; render(); });
  }
  const ct = v.querySelector("#confirmarTipos"); if (ct) ct.onclick = () => guardar(baseInicial(), "Configuración inicial", "Configuración guardada: academias, tarifas y avisos.");
  v.querySelectorAll("[data-mtam]").forEach(b => b.onclick = () => { mTam = Number(b.dataset.mtam); render(); });
  const mp = v.querySelector("#mprof"); if (mp) mp.onchange = () => { mProf = mp.value; render(); };
  const prop = k => propuestasVista.get(k);
  v.querySelectorAll("[data-maprobar]").forEach(b => b.onclick = () => formAprobar(prop(b.dataset.maprobar)));
  v.querySelectorAll("[data-mguardar]").forEach(b => b.onclick = () => decidirPropuesta(prop(b.dataset.mguardar), "guardada", "Guardada para más adelante."));
  v.querySelectorAll("[data-mquitar]").forEach(b => b.onclick = () => decidirPropuesta(prop(b.dataset.mquitar), null, "Vuelve a las propuestas."));
  v.querySelectorAll("[data-mrechazar]").forEach(b => b.onclick = () => decidirPropuesta(prop(b.dataset.mrechazar), "rechazada", "Propuesta rechazada: no se volverá a proponer."));
  v.querySelectorAll("[data-mcambiar]").forEach(b => b.onclick = () => formCambiar(prop(b.dataset.mcambiar)));
  v.querySelectorAll("[data-gconfirmar]").forEach(b => b.onclick = () => accionGrupo(b.dataset.gconfirmar, "confirmar"));
  v.querySelectorAll("[data-hprof]").forEach(b => b.onclick = () => { hProf = b.dataset.hprof; render(); });
  v.querySelectorAll("[data-mh]").forEach(b => b.onclick = () => { mhModo = b.dataset.mh; try { localStorage.setItem("rincon-mh", mhModo); } catch (e) {} render(); });
  v.querySelectorAll("[data-sem]").forEach(b => b.onclick = () => { semanaMH = b.dataset.sem === "0" ? 0 : semanaMH + Number(b.dataset.sem); render(); });
  const co = v.querySelector("#colocar"); if (co) co.onclick = () => formHorario(profVista(), null);
  const jb = v.querySelector("#jornadaBtn"); if (jb) jb.onclick = () => formJornada(hProf);
  const jy = v.querySelector("#jornadaYo"); if (jy) jy.onclick = () => formJornada(YO);
  v.querySelectorAll("[data-colocar]").forEach(b => b.onclick = () => { if (Date.now() - arrFin < 300) return; const [tipo, id] = b.dataset.colocar.split(":"); formHorario(profVista(), null, { destino: { tipo, id } }); });
  v.querySelectorAll("[data-horario]").forEach(el => el.onclick = e => { e.stopPropagation(); if (Date.now() - arrFin < 300) return; const h = (S.rincon.horarios || []).find(x => x.id === el.dataset.horario); if (h && puedeEscribir()) formHorario(h.profesorId, h); });
  const fon = v.querySelector("#fsOn"); if (fon) fon.onclick = entrarFS;
  const dbt = v.querySelector("#deshacerBtn"); if (dbt) dbt.onclick = deshacer;
  const cambiarOcultos = (clave, ocultar) => { const pid = profVista(), base = baseInicial(), p = profById(pid), pre = base.find(c => c.coleccion === "profesores" && c.id === pid);
    const datos = { ...(pre ? pre.datos : sinId(p)) }, set = new Set(datos.ocultosHorario || []); ocultar ? set.add(clave) : set.delete(clave); datos.ocultosHorario = [...set];
    guardar([...base.filter(c => c !== pre), { coleccion: "profesores", id: pid, nuevo: !!pre, datos }], ocultar ? "Quitar de la lista del horario" : "Volver a mostrar en la lista", ocultar ? "Quitado de la lista." : "Vuelve a la lista."); };
  v.querySelectorAll("[data-ocultar]").forEach(b => { b.addEventListener("pointerdown", e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); cambiarOcultos(b.dataset.ocultar, true); }; });
  v.querySelectorAll("[data-mostrar]").forEach(b => b.onclick = () => cambiarOcultos(b.dataset.mostrar, false));
  const foff = v.querySelector("#fsOff"); if (foff) foff.onclick = salirFS;
  conectarArrastreHorario(v);
  v.querySelectorAll(".rj-col[data-vacio]").forEach(col => col.onclick = e => {
    if (e.target.closest(".rj-bloque") || Date.now() - arrFin < 300) return;
    const r = col.getBoundingClientRect(), m0 = Number(col.dataset.desde) + Math.round((e.clientY - r.top) / Number(col.dataset.px) / 30) * 30;
    formHorario(profVista(), null, { dia: Number(col.dataset.dia), inicio: hhmmA(Math.max(0, Math.min(m0, 23 * 60))) });
  });
  v.querySelectorAll("[data-geditar]").forEach(b => b.onclick = () => formEditarGrupo(b.dataset.geditar));
  v.querySelectorAll("[data-gdisolver]").forEach(b => b.onclick = () => accionGrupo(b.dataset.gdisolver, "disolver"));
  v.querySelectorAll("[data-perfil]").forEach(el => { el.onclick = e => { if (e.target.closest("a")) return; abrirFicha(el.dataset.perfil, "perfil"); }; el.onkeydown = e => { if (e.key === "Enter") abrirFicha(el.dataset.perfil, "perfil"); }; });
  const pq = v.querySelector("#pq"); if (pq) pq.oninput = () => { fPerf = pq.value; render(); };
  v.querySelectorAll("[data-fcoord]").forEach(el => { el.onclick = () => abrirFicha(el.dataset.fcoord, "coordinacion"); el.onkeydown = e => { if (e.key === "Enter") abrirFicha(el.dataset.fcoord, "coordinacion"); }; });
  v.querySelectorAll("[data-verprof]").forEach(tr => { tr.onclick = () => verProfesora(tr.dataset.verprof); tr.onkeydown = e => { if (e.key === "Enter") verProfesora(tr.dataset.verprof); }; });
  const nc = v.querySelector("#nuevoCoord"); if (nc) nc.onclick = () => formAlumnoCoord(null);
  const np = v.querySelector("#nuevoProf"); if (np) np.onclick = () => formProfesor(null);
  const cq = v.querySelector("#cq");
  if (cq) {
    cq.oninput = () => { fCo.q = cq.value; render(); };
    [["cestado", "estado"], ["cnivel", "nivel"], ["cprof", "prof"], ["cmod", "mod"]].forEach(([id, k]) => v.querySelector("#" + id).onchange = e => { fCo[k] = e.target.value; render(); });
  }
  v.querySelectorAll("[data-seg]").forEach(b => b.onclick = () => { fSeg = b.dataset.seg; render(); });
  v.querySelectorAll("[data-seguim]").forEach(tr => { tr.onclick = () => abrirFicha(tr.dataset.seguim, "seguimiento"); tr.onkeydown = e => { if (e.key === "Enter") abrirFicha(tr.dataset.seguim, "seguimiento"); }; });
  v.querySelectorAll("[data-mesa]").forEach(b => b.onclick = () => { mesAct = sumarMes(mesAct, Number(b.dataset.mesa)); render(); });
  v.querySelectorAll("[data-fac]").forEach(b => b.onclick = () => { acFactura = b.dataset.fac; render(); });
  v.querySelectorAll("[data-mesf]").forEach(b => b.onclick = () => { mesFactura = sumarMes(mesFactura, Number(b.dataset.mesf)); render(); });
  const csv = v.querySelector("#csv"); if (csv) csv.onclick = descargarCSV;
  v.querySelectorAll("[data-fichapk]").forEach(b => b.onclick = () => abrirFicha(b.dataset.fichapk, "packs"));
  v.querySelectorAll("[data-clase]").forEach(tr => { tr.onclick = () => formClase(tr.dataset.clase); tr.onkeydown = e => { if (e.key === "Enter") formClase(tr.dataset.clase); }; });
  const ni = v.querySelector("#nuevaInc"); if (ni) ni.onclick = () => formIncidencia(null);
  v.querySelectorAll("[data-inc]").forEach(tr => { const f = () => formIncidencia((S.rincon.incidencias || []).find(i => i.id === tr.dataset.inc)); tr.onclick = f; tr.onkeydown = e => { if (e.key === "Enter") f(); }; });
  [["iestado", "estado"], ["icat", "cat"], ["iprof", "prof"]].forEach(([id, k]) => { const el = v.querySelector("#" + id); if (el) el.onchange = () => { fInc[k] = el.value; render(); }; });
  const ca = v.querySelector("#csvAlumnado"); if (ca) ca.onclick = csvAlumnado;
  v.querySelectorAll("[data-gprof]").forEach(b => b.onclick = () => { gProf = b.dataset.gprof; render(); });
  v.querySelectorAll("[data-gfil]").forEach(b => b.onclick = () => { gFiltro = b.dataset.gfil; render(); });
  const rg = v.querySelector("#registrarGrupo"); if (rg) rg.onclick = () => formCambiar({ manual: true, miembros: [] });
  const pf = v.querySelector("#prefs");
  if (pf) pf.onsubmit = ev => {
    ev.preventDefault();
    const ren = Number(pf.querySelector("#u_ren").value), urg = Number(pf.querySelector("#u_urg").value), ama = Number(pf.querySelector("#u_ama").value), rojo = Number(pf.querySelector("#u_rojo").value), err = pf.querySelector("#f_err");
    if (!Number.isInteger(ama) || !Number.isInteger(rojo) || rojo < 0 || rojo >= ama) { err.textContent = "El número del rojo tiene que ser menor que el del amarillo, por ejemplo 6 y 2."; err.hidden = false; return; }
    if (!Number.isInteger(ren) || !Number.isInteger(urg) || ren < 1 || urg < 0 || urg >= ren) { err.textContent = "El aviso urgente tiene que ser menor que el de renovación, por ejemplo 3 y 1."; err.hidden = false; return; }
    const base = baseInicial(), cfg = (S.rincon.config || []).find(c => c.id === "general"), ini = base.find(c => c.coleccion === "config");
    const datos = { ...(cfg ? sinId(cfg) : ini.datos), umbrales: { renovacion: ren, urgente: urg, amarillo: ama, rojo } };
    guardar([...base.filter(c => c.coleccion !== "config"), { coleccion: "config", id: "general", nuevo: !cfg, datos }], "Cambiar avisos de renovación", "Avisos guardados.");
  };
  if (fichaAbierta) pintarFicha();
  document.body.classList.remove("menu-open");
}

/* ================= arranque ================= */
let lastHash = location.hash;
window.addEventListener("hashchange", () => { if (horarioFS) { horarioFS = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } const same = location.hash === lastHash; lastHash = location.hash; render(); if (!same) window.scrollTo(0, 0); });
// En el ordenador, ☰ oculta o muestra el menú lateral (se recuerda); en el móvil lo abre como panel.
try { if (localStorage.getItem("rincon-menu") === "oculto") document.body.classList.add("menu-oculto"); } catch (e) {}
$("#menuBtn").onclick = () => {
  if (window.innerWidth > 860) {
    const oculto = document.body.classList.toggle("menu-oculto");
    try { localStorage.setItem("rincon-menu", oculto ? "oculto" : "visible"); } catch (e) {}
    $("#menuBtn").setAttribute("aria-label", oculto ? "Mostrar menú" : "Ocultar menú");
  } else document.body.classList.add("menu-open");
};
let finResize = null;
window.addEventListener("resize", () => {
  document.body.classList.add("resizing");
  if (window.innerWidth > 860) document.body.classList.remove("menu-open");
  clearTimeout(finResize); finResize = setTimeout(() => document.body.classList.remove("resizing"), 250);
});
$("#scrimMenu").onclick = () => document.body.classList.remove("menu-open");
document.addEventListener("keydown", e => { if (e.key === "Escape") document.body.classList.remove("menu-open"); });

$("#loginForm").onsubmit = async ev => {
  ev.preventDefault();
  const err = $("#lg_err"), btn = $("#lg_btn"), u = $("#lg_user").value.trim(), p = $("#lg_pass").value;
  err.hidden = true;
  const fail = msg => { err.textContent = msg; err.hidden = false; };
  if (!u || !p) return fail("Escribe tu usuario y tu contraseña.");
  btn.disabled = true; btn.textContent = "Entrando…";
  try { await D.entrar(u, p); $("#lg_pass").value = ""; }
  catch (e) {
    const c = e && e.code || "";
    fail(c === "auth/too-many-requests" ? "Demasiados intentos. Espera unos minutos y vuelve a intentarlo."
      : c === "auth/network-request-failed" ? "No hay conexión a internet. Revisa tu conexión y vuelve a intentarlo."
      : "Usuario o contraseña incorrectos. Son los mismos que usas en la agenda.");
  } finally { btn.disabled = false; btn.textContent = "Entrar"; }
};

async function arrancar(){
  render();
  if (DEMO) {
    const { agendaDemo, materialDemo } = await import("./demo.js?v=2026-12-10g");
    // Guardado de prueba: solo en memoria, se pierde al recargar.
    D = {
      nuevoId: (c, p) => p + "_" + Math.random().toString(36).slice(2, 12),
      esPermisoDenegado: () => false,
      guardar: async cambios => {
        for (const c of cambios) {
          const arr = S.rincon[c.coleccion] || (S.rincon[c.coleccion] = []);
          const i = arr.findIndex(x => x.id === c.id);
          if (c.datos === null) { if (i >= 0) arr.splice(i, 1); }
          else if (i >= 0) arr[i] = { ...c.datos, id: c.id }; else arr.push({ ...c.datos, id: c.id });
        }
        invalidar(); render();
      }
    };
    for (const c of ["config", "academias", "tarifas", "profesores", "alumnos", "alias", "grupos", "asignaciones", "packs", "ajustesPack", "registrosClase", "ausencias", "horarios", "unidades", "talleres", "ideas", "extras", "reuniones"]) S.rincon[c] = [];
    Object.assign(S.rincon, materialDemo());
    S.agenda = agendaDemo(); invalidar(); render(); return;
  }
  try {
    D = await import("./datos.js?v=2026-12-10g");
    await D.iniciar();
  } catch (e) {
    $("#boot").textContent = "No se pudo conectar. Revisa tu conexión a internet y recarga la página.";
    return;
  }
  D.alCambiarSesion(user => {
    D.parar();
    S.agenda = null; S.agendaError = ""; S.rincon = {}; S.rinconDenegado = false; invalidar();
    if (!user) { S.sesion = "fuera"; render(); setTimeout(() => $("#lg_user")?.focus(), 0); return; }
    S.sesion = "dentro"; render();
    D.escucharAgenda(items => { S.agenda = items; invalidar(); programarRender(); },
      e => { S.agendaError = D.esPermisoDenegado(e) ? "Tu usuario no tiene permiso para leer la agenda." : "Revisa tu conexión."; render(); });
    D.escucharRincon((col, docs) => { S.rincon[col] = normalizar(col, docs); S.rinconDenegado = false; invalidar(); programarRender(); },
      (col, e) => { if (D.esPermisoDenegado(e)) { S.rinconDenegado = true; programarRender(); } });
  });
}
arrancar();
