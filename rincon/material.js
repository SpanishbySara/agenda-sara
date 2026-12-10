// Mi rincón de profe · Creación de material
// ------------------------------------------------------------------
// Sirve para PLANIFICAR y ORDENAR el material antes de diseñarlo en Canva:
// unidades didácticas, talleres, mapa del curso, banco de ideas y contenido extra.
// Guarda en Mi rincón de profe (rincon/principal/unidades, talleres, ideas, extras),
// igual que las fichas de alumnos. No toca la agenda.
// Los textos largos (cultura, actividades, ideas, objetivo y notas de talleres, descripción
// de los recursos y el banco de ideas) admiten formato; esos registros llevan formato: "html".

import { textoPlano, limpiarHtml, textoAHtml, editorRico, barraFormato, cajaRica, prepararCaja, activarEditores } from "./editor.js?v=2026-12-10g";

/** Estructura del curso. Para añadir módulos o niveles basta con cambiar esta lista. */
export const CURSOS = [
  { id: "principiante", nombre: "Principiante", modulos: [{ n: 1, desde: 1, hasta: 7 }, { n: 2, desde: 8, hasta: 15 }] },
  { id: "principiante-plus", nombre: "Principiante Plus", modulos: [] }
];
const ESTADOS = { idea: ["Idea", "mute"], proceso: ["En proceso", "warn"], terminada: ["Terminada", "ok"] };
const TIPOS_IDEA = { unidad: "Para una unidad", taller: "Para un taller", extra: "Para contenido extra", libre: "Sin decidir" };
const TIPOS_RECURSO = { ficha: "Ficha", juego: "Juego", presentacion: "Presentación", lectura: "Lectura", video: "Vídeo / canción", actividad: "Actividad de clase", refuerzo: "Refuerzo", otro: "Otro" };

/** Domingo de Pascua (algoritmo de Butcher). */
function pascua(y){
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mes - 1, dia);
}
const mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const primerDomingo = (y, m) => { const d = new Date(y, m, 1); return mas(d, (7 - d.getDay()) % 7); };
/** Fechas especiales que suelen dar juego en clase de ELE. */
export const OCASIONES = [
  { id: "navidad", nombre: "Navidad", f: y => new Date(y, 11, 25) },
  { id: "nochevieja", nombre: "Nochevieja y las uvas", f: y => new Date(y, 11, 31) },
  { id: "reyes", nombre: "Día de Reyes", f: y => new Date(y, 0, 6) },
  { id: "sanvalentin", nombre: "San Valentín", f: y => new Date(y, 1, 14) },
  { id: "carnaval", nombre: "Carnaval", f: y => mas(pascua(y), -47) },
  { id: "mujer", nombre: "Día de la Mujer", f: y => new Date(y, 2, 8) },
  { id: "semanasanta", nombre: "Semana Santa", f: y => mas(pascua(y), -7) },
  { id: "libro", nombre: "Día del Libro · Sant Jordi", f: y => new Date(y, 3, 23) },
  { id: "madre", nombre: "Día de la Madre", f: y => primerDomingo(y, 4) },
  { id: "sanjuan", nombre: "Noche de San Juan", f: y => new Date(y, 5, 23) },
  { id: "sanfermin", nombre: "San Fermín", f: y => new Date(y, 6, 6) },
  { id: "hispanidad", nombre: "Día de la Hispanidad", f: y => new Date(y, 9, 12) },
  { id: "muertos", nombre: "Halloween y Día de Muertos", f: y => new Date(y, 9, 31) }
];

const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Las próximas fechas especiales a partir de hoy (la de hoy incluida). */
export function proximasOcasiones(hoy = new Date(), n = 8){
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return OCASIONES.map(o => { let d = o.f(h.getFullYear()); if (d < h) d = o.f(h.getFullYear() + 1); return { ...o, fecha: iso(d), dias: Math.round((d - h) / 864e5) }; })
    .sort((a, b) => a.dias - b.dias).slice(0, n);
}

/** Convierte un texto con una cosa por línea en una lista limpia. */
export const lineas = t => String(t || "").split(/\n|;/).map(s => s.replace(/^\s*[-•·*]\s*/, "").trim()).filter(Boolean);
/** Actividades de una unidad: lista (nuevo) o texto con una por línea (antiguo). */
export const actividadesDe = u => Array.isArray(u.actividades) ? u.actividades.map(a => String(a || "").trim()).filter(Boolean) : lineas(u.actividades);
const clavePunto = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.,:()¿?¡!]/g, " ").replace(/\s+/g, " ").trim();

/** ¿Los textos largos de este registro están guardados con formato? */
export const conFormato = x => !!x && x.formato === "html";
/** Un campo de texto largo sin formato (para buscar, recortar y medir). */
export const planoDe = (x, campo) => conFormato(x) ? textoPlano(x[campo]).trim() : String(x[campo] || "");

export function moduloDe(u){
  const c = CURSOS.find(x => x.id === u.curso);
  const m = c && c.modulos.find(m => u.numero >= m.desde && u.numero <= m.hasta);
  return m ? m.n : null;
}
const curso = id => CURSOS.find(c => c.id === id) || { nombre: "—", modulos: [] };
const ordenU = (a, b) => CURSOS.findIndex(c => c.id === a.curso) - CURSOS.findIndex(c => c.id === b.curso) || (a.numero || 0) - (b.numero || 0);

/** Qué puntos de gramática o vocabulario aparecen en más de una unidad. */
export function repetidos(unidades, campo){
  const donde = new Map();
  for (const u of unidades) for (const p of new Set(lineas(u[campo]).map(clavePunto))) { if (!p) continue; if (!donde.has(p)) donde.set(p, []); donde.get(p).push(u); }
  return donde;
}

/** Enlace de Canva seguro: solo http(s). */
export function enlace(url){
  const t = String(url || "").trim();
  if (!t) return "";
  const u = /^https?:\/\//i.test(t) ? t : "https://" + t;
  try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch (e) { return ""; }
}

export function crearMaterial(ctx){
  const { S, esc, head, aviso, modal, guardar, confirmar, puedeEscribir, nuevoId, render, hoyK, fechaCorta, sinId, ic, I } = ctx;
  Object.assign(I, {
    map: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2z"/><path d="M9 4v14M15 6v14"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.7-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.8-1.5-2.5z"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'
  });
  const COLOR = "var(--terracota)";
  const headMat = (title, intro, side = "") => head("Creación de material", title, intro, side, COLOR);
  const unidades = () => (S.rincon.unidades || []).slice().sort(ordenU);
  const talleres = () => (S.rincon.talleres || []).slice();
  const ideas = () => (S.rincon.ideas || []).slice().sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
  const extras = () => (S.rincon.extras || []).slice();
  const pillEstado = (e, fem = true) => { const [l, c] = ESTADOS[e] || ESTADOS.idea; return `<span class="pill ${c}">${esc(fem || e !== "terminada" ? l : "Terminado")}</span>`; };
  const nomU = u => `U${u.numero}${u.curso === "principiante-plus" ? " (Plus)" : ""}`;
  const canvaBtn = url => { const h = enlace(url); return h ? `<a class="link canva" href="${esc(h)}" target="_blank" rel="noopener">Abrir en Canva ↗</a>` : ""; };
  const ocasion = id => OCASIONES.find(o => o.id === id);
  const nombreOcasion = x => x.ocasion === "otra" ? (x.nombreOcasion || "Otra fecha") : (ocasion(x.ocasion)?.nombre || "—");
  const recorta = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n).trimEnd() + "…" : t; };
  const lista = (t, max = 4) => { const l = lineas(t); return l.length ? `<ul class="mat-ul">${l.slice(0, max).map(x => `<li>${esc(x)}</li>`).join("")}${l.length > max ? `<li class="muted">y ${l.length - max} más</li>` : ""}</ul>` : `<span class="muted">—</span>`; };
  const etiquetas = (t, rep, u) => { const l = lineas(t); if (!l.length) return `<span class="mat-falta">Sin rellenar</span>`;
    return `<div class="mat-tags">${l.map(x => { const otras = rep ? (rep.get(clavePunto(x)) || []).filter(o => o.id !== u.id) : [];
      return `<span class="mat-tag${otras.length ? " rep" : ""}"${otras.length ? ` title="También en ${esc(otras.map(nomU).join(", "))}"` : ""}>${esc(x)}${otras.length ? ` <i>· ${esc(otras.map(nomU).join(", "))}</i>` : ""}</span>`; }).join("")}</div>`; };
  // Texto con formato: lo que va en el editor y lo que se lee al guardar.
  const enEditor = (x, campo) => conFormato(x) ? limpiarHtml(x[campo]) : textoAHtml(x[campo]);
  const leerRico = (m, sel) => limpiarHtml(m.querySelector(sel).innerHTML);
  const rico = (x, campo) => conFormato(x) ? limpiarHtml(x[campo]) : esc(x[campo] || "").replace(/\n/g, "<br>");
  const nuevoBtn = (id, txt) => puedeEscribir() ? `<button class="btn primary terra" type="button" id="${id}">${txt}</button>` : "";

  /* ---------- Unidades didácticas ---------- */
  const fU = { ver: "todas", estado: "", q: "" };
  function vUnidades(){
    const todas = unidades();
    const pasa = u => (fU.ver === "todas" || (fU.ver === "plus" ? u.curso === "principiante-plus" : u.curso === "principiante" && String(moduloDe(u)) === fU.ver))
      && (!fU.estado || u.estado === fU.estado)
      && (!fU.q || [u.titulo, u.objetivos, u.funciones, u.gramatica, u.vocabulario, planoDe(u, "cultura"), actividadesDe(u).map(a => conFormato(u) ? textoPlano(a) : a).join(" "), planoDe(u, "ideas")].join(" ").toLowerCase().includes(fU.q.toLowerCase()));
    const vis = todas.filter(pasa);
    const segs = [["todas", "Todas"], ["1", "Módulo 1"], ["2", "Módulo 2"], ["plus", "Principiante Plus"]];
    return `${aviso()}
    ${headMat("Unidades didácticas", "Una ficha por unidad para ordenar lo que va a llevar antes de diseñarla en Canva: objetivos, gramática, vocabulario, cultura y actividades. Todos los alumnos usan las mismas unidades.", nuevoBtn("nuevaU", "+ Nueva unidad"))}
    <div class="tools">
      <div class="seg" role="group" aria-label="Qué unidades ver">${segs.map(([v, l]) => `<button type="button" data-uver="${v}" aria-pressed="${fU.ver === v}">${l}</button>`).join("")}</div>
      <select id="uestado" aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(ESTADOS).map(([k, [l]]) => `<option value="${k}"${fU.estado === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      <input id="uq" type="search" placeholder="Buscar en las unidades…" value="${esc(fU.q)}" aria-label="Buscar">
    </div>
    ${vis.length ? `<div class="mat-grid">${vis.map(tarjetaU).join("")}</div>`
      : todas.length ? `<p class="empty">Ninguna unidad con estos filtros.</p>`
      : `<div class="emptybox terra"><h2>Todavía no hay unidades</h2><p>Empieza por la que tengas entre manos. Puedes dejarla como «Idea» e ir completándola poco a poco.</p>${puedeEscribir() ? `<button class="go" type="button" id="nuevaU2">+ Planificar la primera unidad</button>` : ""}</div>`}`;
  }
  function tarjetaU(u){
    const m = moduloDe(u), act = actividadesDe(u).length;
    return `<article class="perfil mat-card" data-unidad="${u.id}" tabindex="0">
      <header><span class="mat-num">${esc(u.numero)}</span><div style="min-width:0"><b class="mat-tit">${esc(u.titulo || "Sin tema")}</b><small class="muted">${esc(curso(u.curso).nombre)}${m ? " · Módulo " + m : ""}</small></div><span style="margin-left:auto">${pillEstado(u.estado)}</span></header>
      <dl><dt>Objetivos</dt><dd>${lista(u.objetivos, 2)}</dd>
      <dt>Gramática</dt><dd>${lineas(u.gramatica).length ? esc(recorta(lineas(u.gramatica).join(" · "), 90)) : `<span class="mat-falta">Sin rellenar</span>`}</dd>
      <dt>Vocabulario</dt><dd>${lineas(u.vocabulario).length ? esc(recorta(lineas(u.vocabulario).join(" · "), 90)) : `<span class="mat-falta">Sin rellenar</span>`}</dd></dl>
      <footer class="mat-foot"><small class="muted">${act ? act + (act === 1 ? " actividad" : " actividades") : "Sin actividades aún"}</small>${canvaBtn(u.canva)}</footer>
    </article>`;
  }
  function formUnidad(u, preset = {}, idea = null){
    const nueva = !u, v = u || { curso: "principiante", numero: "", titulo: "", estado: "idea", objetivos: "", funciones: "", gramatica: "", vocabulario: "", cultura: "", actividades: [], ideas: "", canva: "", formato: "html", ...preset };
    const ta = (id, label, val, ayuda, rows = 3) => `<label class="field full"><span>${label}${ayuda ? ` <span class="ayuda-m">${ayuda}</span>` : ""}</span><textarea id="${id}" rows="${rows}" maxlength="4000">${esc(val || "")}</textarea></label>`;
    const m = modal(`<h2>${nueva ? "Nueva unidad didáctica" : esc(nomU(u) + " · " + (u.titulo || "Sin tema"))}</h2>
      <form id="fu" class="fgrid" novalidate>
        <label class="field">Curso<select id="u_curso">${CURSOS.map(c => `<option value="${c.id}"${c.id === v.curso ? " selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
        <label class="field"><span>Número de unidad <span class="ayuda-m" id="u_mod"></span></span><input id="u_num" type="number" min="1" max="99" step="1" value="${esc(v.numero)}"></label>
        <label class="field">Tema<input id="u_tit" maxlength="120" value="${esc(v.titulo)}" placeholder="Por ejemplo: Mi familia"></label>
        <label class="field">Estado<select id="u_est">${Object.entries(ESTADOS).map(([k, [l]]) => `<option value="${k}"${k === v.estado ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        ${ta("u_obj", "Objetivos", v.objetivos, "uno por línea")}
        ${ta("u_fun", "Funciones comunicativas", v.funciones, "uno por línea", 2)}
        ${ta("u_gra", "Gramática", v.gramatica, "un punto por línea")}
        ${ta("u_voc", "Vocabulario", v.vocabulario, "un campo por línea")}
        ${editorRico("u_cul", "Cultura", enEditor(v, "cultura"), 56)}
        <div class="field full"><span>Actividades</span><div class="reu-ed mat-acts-ed">${barraFormato(null, "Actividades")}<div class="mat-acts" id="u_acts"></div></div><button type="button" class="btn sm mat-add" id="u_addact">+ Añadir actividad</button></div>
        ${editorRico("u_ide", "Ideas sueltas", enEditor(v, "ideas"), 56)}
        <label class="field full">Enlace de Canva<input id="u_canva" type="url" maxlength="500" value="${esc(v.canva || "")}" placeholder="https://www.canva.com/design/…"></label>
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full">${nueva ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="u_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary terra">Guardar</button></div>
      </form>`);
    m.classList.add("ancho");
    const cSel = m.querySelector("#u_curso"), nIn = m.querySelector("#u_num"), modTxt = m.querySelector("#u_mod");
    const pintaMod = () => { const n = moduloDe({ curso: cSel.value, numero: Number(nIn.value) }); modTxt.textContent = n ? "· Módulo " + n : ""; };
    cSel.onchange = nIn.oninput = pintaMod; pintaMod();
    if (nueva && !v.numero) { const usados = new Set(unidades().filter(x => x.curso === cSel.value).map(x => x.numero)); let n = 1; while (usados.has(n)) n++; nIn.value = n; pintaMod(); }
    const acts = m.querySelector("#u_acts");
    const numerar = () => acts.querySelectorAll(".mat-act").forEach((el, i) => { el.querySelector("b").textContent = i + 1; el.querySelector(".reu-texto").setAttribute("aria-label", "Actividad " + (i + 1)); });
    const addAct = (texto = "", foco = false) => {
      const el = document.createElement("div"); el.className = "mat-act";
      el.innerHTML = `<b></b>${cajaRica("", texto, 44, ' data-placeholder="Describe la actividad…"')}<button type="button" class="iconbtn" aria-label="Quitar actividad" title="Quitar">✕</button>`;
      el.querySelector("button").onclick = () => { el.remove(); numerar(); };
      acts.appendChild(el); numerar(); prepararCaja(el.querySelector(".reu-texto")); if (foco) el.querySelector(".reu-texto").focus();
    };
    actividadesDe(v).forEach(t => addAct(conFormato(v) ? limpiarHtml(t) : textoAHtml(t)));
    activarEditores(m);
    m.querySelector("#u_addact").onclick = () => addAct("", true);
    const b = m.querySelector("#u_borrar");
    if (b) b.onclick = () => confirmar("Eliminar unidad", `Se borrará la ficha de ${esc(nomU(u))}. Tu diseño de Canva no se toca.`, "Eliminar", mot => guardar([{ coleccion: "unidades", id: u.id, datos: null }], mot || "Eliminar unidad", "Unidad eliminada."), true);
    m.querySelector("#fu").onsubmit = e => {
      e.preventDefault();
      const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
      const val = id => m.querySelector(id).value.trim();
      const numero = Number(nIn.value), titulo = val("#u_tit"), canvaTxt = val("#u_canva");
      if (!Number.isInteger(numero) || numero < 1) return fail("Pon el número de la unidad (1, 2, 3…).");
      if (!titulo) return fail("Ponle un tema a la unidad, aunque sea provisional.");
      const dup = unidades().find(x => x.curso === cSel.value && x.numero === numero && (!u || x.id !== u.id));
      if (dup) return fail(`Ya hay una unidad ${numero} en ${curso(cSel.value).nombre}: «${dup.titulo}».`);
      if (canvaTxt && !enlace(canvaTxt)) return fail("El enlace de Canva no parece una dirección web.");
      const datos = { ...(u ? sinId(u) : { creadoEn: Date.now() }), curso: cSel.value, numero, titulo, estado: val("#u_est"),
        objetivos: val("#u_obj"), funciones: val("#u_fun"), gramatica: val("#u_gra"), vocabulario: val("#u_voc"), cultura: leerRico(m, "#u_cul"),
        actividades: [...acts.querySelectorAll(".reu-texto")].map(c => limpiarHtml(c.innerHTML)).filter(Boolean), ideas: leerRico(m, "#u_ide"), canva: canvaTxt ? enlace(canvaTxt) : "", formato: "html" };
      const id = u ? u.id : nuevoId("unidades", "un");
      guardar([{ coleccion: "unidades", id, nuevo: nueva, datos }, ...marcarIdea(idea, "unidades", id)], nueva ? "Nueva unidad didáctica" : "Editar unidad didáctica", nueva ? "Unidad guardada." : "Cambios guardados.");
    };
  }
  const marcarIdea = (idea, coleccion, id) => idea ? [{ coleccion: "ideas", id: idea.id, datos: { ...sinId(idea), usada: true, usadaEn: { coleccion, id } } }] : [];

  /* ---------- Talleres ---------- */
  const fT = { estado: "" };
  function vTalleres(){
    const hoy = hoyK(), todos = talleres();
    const vis = todos.filter(t => !fT.estado || t.estado === fT.estado)
      .sort((a, b) => (!a.fecha) - (!b.fecha) || (a.fecha < hoy) - (b.fecha < hoy) || (a.fecha < hoy ? (a.fecha < b.fecha ? 1 : -1) : (a.fecha < b.fecha ? -1 : 1)) || (b.creadoEn || 0) - (a.creadoEn || 0));
    return `${aviso()}
    ${headMat("Talleres", "Los workshops generales con los alumnos: de qué van, qué buscas con ellos, cuánto duran y qué material hace falta.", nuevoBtn("nuevoT", "+ Nuevo taller"))}
    <div class="tools"><div class="seg" role="group" aria-label="Estado">${[["", "Todos"], ...Object.entries(ESTADOS).map(([k, [l]]) => [k, k === "terminada" ? "Terminados" : l])].map(([v, l]) => `<button type="button" data-tfil="${v}" aria-pressed="${fT.estado === v}">${l}</button>`).join("")}</div></div>
    ${vis.length ? `<div class="twrap"><table class="compacta"><thead><tr><th>Fecha</th><th>Taller</th><th>Objetivo</th><th>Duración</th><th>Materiales</th><th>Estado</th><th></th></tr></thead>
      <tbody>${vis.map(t => `<tr data-taller="${t.id}" tabindex="0"${t.fecha && t.fecha < hoy ? ' class="mat-pasado"' : ""}>
        <td>${t.fecha ? `<b>${fechaCorta(t.fecha)}</b><small>${t.fecha.slice(0, 4)}${t.fecha < hoy ? " · pasado" : ""}</small>` : `<span class="muted">Sin fecha</span>`}</td>
        <td><b>${esc(t.titulo)}</b>${t.tema ? `<small>${esc(t.tema)}</small>` : ""}</td>
        <td>${esc(recorta(planoDe(t, "objetivo"), 90)) || `<span class="muted">—</span>`}</td>
        <td>${esc(t.duracion || "—")}</td>
        <td>${lineas(t.materiales).length ? esc(recorta(lineas(t.materiales).join(", "), 60)) : `<span class="muted">—</span>`}</td>
        <td>${pillEstado(t.estado, false)}</td>
        <td class="acciones">${canvaBtn(t.canva)}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="empty">${todos.length ? "Ningún taller con este filtro." : "Todavía no hay talleres."}</p>`}`;
  }
  function formTaller(t, preset = {}, idea = null){
    const nuevo = !t, v = t || { titulo: "", tema: "", objetivo: "", duracion: "", materiales: "", canva: "", fecha: "", estado: "idea", notas: "", formato: "html", ...preset };
    const m = modal(`<h2>${nuevo ? "Nuevo taller" : esc(t.titulo)}</h2>
      <form id="ft" class="fgrid" novalidate>
        <label class="field full">Título del taller<input id="t_tit" maxlength="120" value="${esc(v.titulo)}" placeholder="Por ejemplo: Tapas y bares"></label>
        <label class="field">Tema<input id="t_tema" maxlength="120" value="${esc(v.tema)}"></label>
        <label class="field">Fecha (si ya la sabes)<input id="t_fecha" type="date" value="${esc(v.fecha || "")}"></label>
        <label class="field">Duración<input id="t_dur" maxlength="40" value="${esc(v.duracion)}" placeholder="60 min"></label>
        <label class="field">Estado<select id="t_est">${Object.entries(ESTADOS).map(([k, [l]]) => `<option value="${k}"${k === v.estado ? " selected" : ""}>${k === "terminada" ? "Terminado" : l}</option>`).join("")}</select></label>
        ${editorRico("t_obj", "Objetivo", enEditor(v, "objetivo"), 56)}
        <label class="field full"><span>Materiales <span class="ayuda-m">uno por línea</span></span><textarea id="t_mat" rows="3" maxlength="2000">${esc(v.materiales)}</textarea></label>
        ${editorRico("t_not", "Notas", enEditor(v, "notas"), 56)}
        <label class="field full">Enlace de Canva<input id="t_canva" type="url" maxlength="500" value="${esc(v.canva || "")}" placeholder="https://www.canva.com/design/…"></label>
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full">${nuevo ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="t_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary terra">Guardar</button></div>
      </form>`);
    activarEditores(m);
    const b = m.querySelector("#t_borrar");
    if (b) b.onclick = () => confirmar("Eliminar taller", `Se borrará «${esc(t.titulo)}».`, "Eliminar", mot => guardar([{ coleccion: "talleres", id: t.id, datos: null }], mot || "Eliminar taller", "Taller eliminado."), true);
    m.querySelector("#ft").onsubmit = e => {
      e.preventDefault();
      const err = m.querySelector("#f_err"), fail = x => { err.textContent = x; err.hidden = false; };
      const val = id => m.querySelector(id).value.trim(), titulo = val("#t_tit"), canvaTxt = val("#t_canva");
      if (!titulo) return fail("Ponle un título al taller.");
      if (canvaTxt && !enlace(canvaTxt)) return fail("El enlace de Canva no parece una dirección web.");
      const datos = { ...(t ? sinId(t) : { creadoEn: Date.now() }), titulo, tema: val("#t_tema"), fecha: val("#t_fecha") || null, duracion: val("#t_dur"), estado: val("#t_est"),
        objetivo: leerRico(m, "#t_obj"), materiales: val("#t_mat"), notas: leerRico(m, "#t_not"), canva: canvaTxt ? enlace(canvaTxt) : "", formato: "html" };
      const id = t ? t.id : nuevoId("talleres", "ta");
      guardar([{ coleccion: "talleres", id, nuevo, datos }, ...marcarIdea(idea, "talleres", id)], nuevo ? "Nuevo taller" : "Editar taller", nuevo ? "Taller guardado." : "Cambios guardados.");
    };
  }

  /* ---------- Mapa del curso ---------- */
  function vMapa(){
    const todas = unidades(), repG = repetidos(todas, "gramatica"), repV = repetidos(todas, "vocabulario");
    const fila = (u, n) => u ? `<tr data-unidad="${u.id}" tabindex="0">
        <td><span class="mat-num sm">${esc(u.numero)}</span></td>
        <td><b>${esc(u.titulo || "Sin tema")}</b>${canvaBtn(u.canva) ? `<small>${canvaBtn(u.canva)}</small>` : ""}</td>
        <td>${lista(u.objetivos, 6)}</td><td>${etiquetas(u.gramatica, repG, u)}</td><td>${etiquetas(u.vocabulario, repV, u)}</td><td>${pillEstado(u.estado)}</td></tr>`
      : `<tr class="mat-hueco"><td><span class="mat-num sm vacio">${n}</span></td><td colspan="4"><span class="muted">Sin planificar</span></td><td>${puedeEscribir() ? `<button class="link" type="button" data-planificar="principiante:${n}">+ Planificar</button>` : ""}</td></tr>`;
    const tabla = filas => `<div class="twrap"><table class="compacta mat-mapa"><thead><tr><th>U.</th><th>Tema</th><th>Objetivos</th><th>Gramática</th><th>Vocabulario</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table></div>`;
    const bloques = CURSOS.map(c => {
      const us = todas.filter(u => u.curso === c.id);
      if (!c.modulos.length) return `<section class="section"><header><h2>${esc(c.nombre)}</h2><span class="muted">${us.length ? `${us.length} ${us.length === 1 ? "unidad" : "unidades"}` : "Aún sin definir"}</span></header>
        ${us.length ? tabla(us.map(u => fila(u)).join("")) : `<p class="note">Cuando planifiques una unidad de ${esc(c.nombre)} aparecerá aquí.${puedeEscribir() ? ` <button class="link" type="button" data-planificar="${c.id}:1">+ Planificar la primera</button>` : ""}</p>`}</section>`;
      return c.modulos.map(md => {
        const nums = Array.from({ length: md.hasta - md.desde + 1 }, (_, i) => md.desde + i);
        const hechas = nums.filter(n => us.some(u => u.numero === n)).length, term = us.filter(u => u.numero >= md.desde && u.numero <= md.hasta && u.estado === "terminada").length;
        const extra = us.filter(u => u.numero >= md.desde && u.numero <= md.hasta);
        return `<section class="section"><header><h2>${esc(c.nombre)} · Módulo ${md.n} <span class="muted mat-rango">unidades ${md.desde}–${md.hasta}</span></h2><span class="muted">${hechas} de ${nums.length} planificadas · ${term} terminadas</span></header>
          <div class="mat-barra" aria-hidden="true">${nums.map(n => { const u = extra.find(x => x.numero === n); return `<i class="${u ? "e-" + (u.estado || "idea") : ""}" title="U${n}${u ? ": " + esc(u.titulo) : " sin planificar"}"></i>`; }).join("")}</div>
          ${tabla(nums.map(n => fila(extra.find(u => u.numero === n), n)).join(""))}</section>`;
      }).join("") + (us.some(u => !moduloDe(u)) ? `<section class="section"><header><h2>${esc(c.nombre)} · Fuera de módulo</h2></header>${tabla(us.filter(u => !moduloDe(u)).map(u => fila(u)).join(""))}</section>` : "");
    }).join("");
    const nRep = [...repG.values(), ...repV.values()].filter(x => x.length > 1).length;
    const sinG = todas.filter(u => !lineas(u.gramatica).length).length;
    return `${aviso()}
    ${headMat("Mapa del curso", "Todo el curso de un vistazo: cada unidad con su tema, objetivos, gramática, vocabulario y estado, para ver qué falta y qué se repite.")}
    <div class="mat-leyenda">
      <span><i class="mat-tag rep">punto</i> aparece en más de una unidad (puede ser un repaso buscado o una repetición)${nRep ? ` · <b>${nRep}</b> ${nRep === 1 ? "punto" : "puntos"} así` : ""}</span>
      <span><span class="mat-falta">Sin rellenar</span> falta por decidir${sinG ? ` · <b>${sinG}</b> ${sinG === 1 ? "unidad" : "unidades"} sin gramática` : ""}</span>
    </div>
    ${bloques}`;
  }

  /* ---------- Banco de ideas ---------- */
  const fI = { ver: "pendientes" };
  let borrador = "", borradorTipo = "libre";
  function vIdeas(){
    const todas = ideas(), pend = todas.filter(i => !i.usada);
    const vis = fI.ver === "pendientes" ? pend : fI.ver === "usadas" ? todas.filter(i => i.usada) : todas;
    const destino = i => { if (!i.usadaEn) return "";
      const col = S.rincon[i.usadaEn.coleccion] || [], x = col.find(y => y.id === i.usadaEn.id);
      if (!x) return `<small class="muted">Ya usada</small>`;
      return `<small class="muted">Usada en ${i.usadaEn.coleccion === "unidades" ? esc(nomU(x) + " · " + x.titulo) : esc(x.titulo)}</small>`; };
    const convertir = i => { const t = i.tipo === "libre" ? ["unidad", "taller", "extra"] : [i.tipo];
      return t.map(k => `<button class="link" type="button" data-convertir="${k}:${i.id}">→ ${k === "unidad" ? "Unidad" : k === "taller" ? "Taller" : "Contenido extra"}</button>`).join(""); };
    return `${aviso()}
    ${headMat("Banco de ideas", "Apunta aquí cualquier idea en cuanto se te ocurra. Más tarde la conviertes en una unidad, un taller o un recurso extra con un clic.")}
    ${puedeEscribir() ? `<form class="mat-rapida" id="ideaForm">
      <div class="reu-ed">${barraFormato("idea_txt", "Idea")}${cajaRica("idea_txt", borrador, 56, ' aria-label="Idea" data-placeholder="Una idea rápida… (por ejemplo: juego de las 12 uvas para practicar los números)"')}</div>
      <div class="mat-rapida-pie"><select id="idea_tipo" aria-label="Para qué es">${Object.entries(TIPOS_IDEA).map(([k, l]) => `<option value="${k}"${borradorTipo === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      <span class="muted ayuda-m">Ctrl + Intro también guarda</span><button class="btn primary terra" type="submit">Guardar idea</button></div>
      <p class="err" id="f_err" hidden></p></form>` : ""}
    <div class="tools"><div class="seg" role="group" aria-label="Qué ideas ver">${[["pendientes", `Por usar (${pend.length})`], ["usadas", "Ya usadas"], ["todas", `Todas (${todas.length})`]].map(([v, l]) => `<button type="button" data-ifil="${v}" aria-pressed="${fI.ver === v}">${l}</button>`).join("")}</div></div>
    ${vis.length ? `<div class="mat-ideas">${vis.map(i => `<article class="mat-idea${i.usada ? " usada" : ""}">
        <div class="reu-cuerpo">${rico(i, "texto")}</div>
        <div class="mat-idea-pie"><span class="pill mini mute">${esc(TIPOS_IDEA[i.tipo] || TIPOS_IDEA.libre)}</span>${i.creadoEn ? `<small class="muted">${fechaCorta(iso(new Date(i.creadoEn)))}</small>` : ""}${destino(i)}</div>
        ${puedeEscribir() ? `<div class="mat-idea-acc">${i.usada ? "" : convertir(i)}<span style="margin-left:auto"></span><button class="link" type="button" data-ieditar="${i.id}">Editar</button></div>` : ""}
      </article>`).join("")}</div>`
      : `<p class="empty">${fI.ver === "pendientes" ? (todas.length ? "Has usado todas tus ideas. ¡Bien!" : "Aún no hay ideas apuntadas.") : "Nada por aquí."}</p>`}`;
  }
  function formIdea(i){
    const m = modal(`<h2>Idea</h2>
      <form id="fid" class="fgrid" novalidate>
        ${editorRico("id_txt", "Idea", enEditor(i, "texto"), 90)}
        <label class="field">Para<select id="id_tipo">${Object.entries(TIPOS_IDEA).map(([k, l]) => `<option value="${k}"${i.tipo === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field check-m"><span>Estado</span><span><input type="checkbox" id="id_usada"${i.usada ? " checked" : ""}> Ya la he usado</span></label>
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full"><span class="mfoot-izq"><button type="button" class="link danger-l" id="id_borrar">Eliminar</button></span><button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary terra">Guardar</button></div>
      </form>`);
    activarEditores(m);
    m.querySelector("#id_borrar").onclick = () => guardar([{ coleccion: "ideas", id: i.id, datos: null }], "Eliminar idea", "Idea eliminada.");
    m.querySelector("#fid").onsubmit = e => {
      e.preventDefault();
      const texto = leerRico(m, "#id_txt");
      if (!texto) { const err = m.querySelector("#f_err"); err.textContent = "La idea está vacía."; err.hidden = false; return; }
      const usada = m.querySelector("#id_usada").checked;
      guardar([{ coleccion: "ideas", id: i.id, datos: { ...sinId(i), texto, formato: "html", tipo: m.querySelector("#id_tipo").value, usada, usadaEn: usada ? i.usadaEn || null : null } }], "Editar idea", "Idea guardada.");
    };
  }
  function convertirIdea(tipo, i){
    const texto = enEditor(i, "texto");
    if (tipo === "unidad") formUnidad(null, { ideas: texto }, i);
    else if (tipo === "taller") formTaller(null, { notas: texto }, i);
    else formExtra(null, { descripcion: texto }, i);
  }

  /* ---------- Contenido extra ---------- */
  const fE = { ocasion: "" };
  function vExtras(){
    const todos = extras(), prox = proximasOcasiones(new Date(), 8);
    const cuenta = id => todos.filter(x => x.ocasion === id).length;
    const vis = todos.filter(x => !fE.ocasion || x.ocasion === fE.ocasion);
    const grupos = new Map();
    const orden = id => { const p = prox.findIndex(o => o.id === id); return p < 0 ? 99 + OCASIONES.findIndex(o => o.id === id) : p; };
    for (const x of vis.slice().sort((a, b) => orden(a.ocasion) - orden(b.ocasion) || (a.titulo || "").localeCompare(b.titulo || "", "es"))) {
      const k = x.ocasion === "otra" ? "otra:" + (x.nombreOcasion || "") : x.ocasion;
      if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x);
    }
    const falta = d => d === 0 ? "¡Es hoy!" : d === 1 ? "mañana" : d < 45 ? `faltan ${d} días` : `faltan ${Math.round(d / 7)} semanas`;
    return `${aviso()}
    ${headMat("Contenido extra", "Recursos para fechas especiales: Navidad, Reyes, San Valentín… Así los tienes preparados con tiempo.", nuevoBtn("nuevoE", "+ Nuevo recurso"))}
    <section class="section"><header><h2>Próximas fechas</h2>${fE.ocasion ? `<button class="link" type="button" data-eocas="">Ver todas</button>` : ""}</header>
      <div class="mat-cal">${prox.map(o => { const d = new Date(o.fecha + "T00:00"), n = cuenta(o.id);
        return `<button type="button" class="mat-dia${o.dias <= 30 ? " pronto" : ""}${fE.ocasion === o.id ? " sel" : ""}" data-eocas="${o.id}" aria-pressed="${fE.ocasion === o.id}">
          <span class="mat-dia-f"><b>${d.getDate()}</b><small>${MESES[d.getMonth()]}</small></span>
          <span class="mat-dia-t"><b>${esc(o.nombre)}</b><small>${falta(o.dias)}</small><small class="${n ? "con" : "sin"}">${n ? n + (n === 1 ? " recurso" : " recursos") : "sin recursos"}</small></span></button>`; }).join("")}</div>
    </section>
    <section class="section"><header><h2>${fE.ocasion ? esc(ocasion(fE.ocasion)?.nombre || "") : "Todos los recursos"}</h2>${fE.ocasion && puedeEscribir() ? `<button class="link" type="button" id="nuevoEOc">+ Recurso para esta fecha</button>` : ""}</header>
    ${grupos.size ? [...grupos.entries()].map(([k, xs]) => `<div class="mat-grupo"><h3>${esc(nombreOcasion(xs[0]))}${xs[0].ocasion === "otra" && xs[0].fechaOcasion ? ` <span class="muted">· ${fechaCorta(xs[0].fechaOcasion)}</span>` : ""}</h3>
        <div class="twrap"><table class="compacta"><tbody>${xs.map(x => `<tr data-extra="${x.id}" tabindex="0"><td><b>${esc(x.titulo)}</b>${planoDe(x, "descripcion") ? `<small>${esc(recorta(planoDe(x, "descripcion"), 110))}</small>` : ""}</td>
          <td>${esc(TIPOS_RECURSO[x.tipo] || "—")}</td><td>${esc(x.para || "")}</td><td>${pillEstado(x.estado, false)}</td><td class="acciones">${canvaBtn(x.canva)}</td></tr>`).join("")}</tbody></table></div></div>`).join("")
      : `<p class="empty">${todos.length ? "Todavía no hay recursos para esta fecha." : "Todavía no hay recursos. Toca una fecha de arriba para empezar con ella."}</p>`}
    </section>`;
  }
  function formExtra(x, preset = {}, idea = null){
    const nuevo = !x, v = x || { ocasion: preset.ocasion || proximasOcasiones(new Date(), 1)[0].id, nombreOcasion: "", fechaOcasion: "", titulo: "", tipo: "ficha", para: "", descripcion: "", canva: "", estado: "idea", formato: "html", ...preset };
    const m = modal(`<h2>${nuevo ? "Nuevo recurso" : esc(x.titulo)}</h2>
      <form id="fe" class="fgrid" novalidate>
        <label class="field">Fecha especial<select id="e_oc">${OCASIONES.map(o => `<option value="${o.id}"${o.id === v.ocasion ? " selected" : ""}>${esc(o.nombre)}</option>`).join("")}<option value="otra"${v.ocasion === "otra" ? " selected" : ""}>Otra fecha…</option></select></label>
        <label class="field">Tipo de recurso<select id="e_tipo">${Object.entries(TIPOS_RECURSO).map(([k, l]) => `<option value="${k}"${k === v.tipo ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field" data-otra>Nombre de la fecha<input id="e_ocn" maxlength="80" value="${esc(v.nombreOcasion || "")}" placeholder="Por ejemplo: Fin de curso"></label>
        <label class="field" data-otra>Día<input id="e_ocf" type="date" value="${esc(v.fechaOcasion || "")}"></label>
        <label class="field full">Título<input id="e_tit" maxlength="120" value="${esc(v.titulo)}" placeholder="Por ejemplo: Villancicos para A1"></label>
        <label class="field"><span>Para quién <span class="ayuda-m">opcional</span></span><input id="e_para" maxlength="80" value="${esc(v.para || "")}" placeholder="Módulo 1, todos…"></label>
        <label class="field">Estado<select id="e_est">${Object.entries(ESTADOS).map(([k, [l]]) => `<option value="${k}"${k === v.estado ? " selected" : ""}>${k === "terminada" ? "Terminado" : l}</option>`).join("")}</select></label>
        ${editorRico("e_desc", "Descripción e ideas", enEditor(v, "descripcion"), 90)}
        <label class="field full">Enlace de Canva<input id="e_canva" type="url" maxlength="500" value="${esc(v.canva || "")}" placeholder="https://www.canva.com/design/…"></label>
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full">${nuevo ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="e_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary terra">Guardar</button></div>
      </form>`);
    const oc = m.querySelector("#e_oc"), otra = () => m.querySelectorAll("[data-otra]").forEach(el => el.hidden = oc.value !== "otra");
    oc.onchange = otra; otra(); activarEditores(m);
    const b = m.querySelector("#e_borrar");
    if (b) b.onclick = () => confirmar("Eliminar recurso", `Se borrará «${esc(x.titulo)}».`, "Eliminar", mot => guardar([{ coleccion: "extras", id: x.id, datos: null }], mot || "Eliminar recurso extra", "Recurso eliminado."), true);
    m.querySelector("#fe").onsubmit = e => {
      e.preventDefault();
      const err = m.querySelector("#f_err"), fail = t => { err.textContent = t; err.hidden = false; };
      const val = id => m.querySelector(id).value.trim(), titulo = val("#e_tit"), canvaTxt = val("#e_canva"), esOtra = oc.value === "otra";
      if (!titulo) return fail("Ponle un título al recurso.");
      if (esOtra && !val("#e_ocn")) return fail("Escribe el nombre de la fecha especial.");
      if (canvaTxt && !enlace(canvaTxt)) return fail("El enlace de Canva no parece una dirección web.");
      const datos = { ...(x ? sinId(x) : { creadoEn: Date.now() }), ocasion: oc.value, nombreOcasion: esOtra ? val("#e_ocn") : "", fechaOcasion: esOtra ? val("#e_ocf") || null : null,
        titulo, tipo: val("#e_tipo"), para: val("#e_para"), estado: val("#e_est"), descripcion: leerRico(m, "#e_desc"), canva: canvaTxt ? enlace(canvaTxt) : "", formato: "html" };
      const id = x ? x.id : nuevoId("extras", "ex");
      guardar([{ coleccion: "extras", id, nuevo, datos }, ...marcarIdea(idea, "extras", id)], nuevo ? "Nuevo recurso extra" : "Editar recurso extra", nuevo ? "Recurso guardado." : "Cambios guardados.");
    };
  }

  /* ---------- conexión de eventos ---------- */
  const clicable = (v, sel, attr, fn) => v.querySelectorAll(sel).forEach(el => { el.onclick = e => { if (e.target.closest("a")) return; fn(el.dataset[attr]); }; el.onkeydown = e => { if (e.key === "Enter" && e.target === el) fn(el.dataset[attr]); }; });
  const byId = (col, id) => (S.rincon[col] || []).find(x => x.id === id);
  function conectar(v){
    const on = (sel, fn) => { const el = v.querySelector(sel); if (el) el.onclick = fn; };
    on("#nuevaU", () => formUnidad(null)); on("#nuevaU2", () => formUnidad(null));
    on("#nuevoT", () => formTaller(null)); on("#nuevoE", () => formExtra(null));
    on("#nuevoEOc", () => formExtra(null, { ocasion: fE.ocasion }));
    clicable(v, "[data-unidad]", "unidad", id => { const u = byId("unidades", id); if (u && puedeEscribir()) formUnidad(u); });
    clicable(v, "[data-taller]", "taller", id => { const t = byId("talleres", id); if (t && puedeEscribir()) formTaller(t); });
    clicable(v, "[data-extra]", "extra", id => { const x = byId("extras", id); if (x && puedeEscribir()) formExtra(x); });
    v.querySelectorAll("[data-planificar]").forEach(b => b.onclick = () => { const [c, n] = b.dataset.planificar.split(":"); formUnidad(null, { curso: c, numero: Number(n) }); });
    v.querySelectorAll("[data-uver]").forEach(b => b.onclick = () => { fU.ver = b.dataset.uver; render(); });
    const ue = v.querySelector("#uestado"); if (ue) ue.onchange = () => { fU.estado = ue.value; render(); };
    const uq = v.querySelector("#uq"); if (uq) uq.oninput = () => { fU.q = uq.value; render(); };
    v.querySelectorAll("[data-tfil]").forEach(b => b.onclick = () => { fT.estado = b.dataset.tfil; render(); });
    v.querySelectorAll("[data-ifil]").forEach(b => b.onclick = () => { fI.ver = b.dataset.ifil; render(); });
    v.querySelectorAll("[data-eocas]").forEach(b => b.onclick = () => { fE.ocasion = fE.ocasion === b.dataset.eocas ? "" : b.dataset.eocas; render(); });
    v.querySelectorAll("[data-ieditar]").forEach(b => b.onclick = () => { const i = byId("ideas", b.dataset.ieditar); if (i) formIdea(i); });
    v.querySelectorAll("[data-convertir]").forEach(b => b.onclick = () => { const [t, id] = b.dataset.convertir.split(":"); const i = byId("ideas", id); if (i) convertirIdea(t, i); });
    const f = v.querySelector("#ideaForm");
    if (f) {
      const txt = f.querySelector("#idea_txt"), tipo = f.querySelector("#idea_tipo");
      activarEditores(f);
      txt.oninput = () => { borrador = txt.innerHTML; };
      tipo.onchange = () => { borradorTipo = tipo.value; };
      txt.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.requestSubmit(); } };
      f.onsubmit = async e => {
        e.preventDefault();
        const texto = limpiarHtml(txt.innerHTML);
        if (!texto) { txt.focus(); return; }
        const guardado = borrador;
        borrador = "";
        await guardar([{ coleccion: "ideas", id: nuevoId("ideas", "id"), nuevo: true, datos: { texto, formato: "html", tipo: tipo.value, usada: false, usadaEn: null, creadoEn: Date.now() } }], "Nueva idea", "Idea apuntada.");
        if (document.querySelector("#f_err:not([hidden])")) borrador = guardado;
      };
    }
  }

  return {
    grupo: () => ({ title: "Creación de material", space: "mat", items: [
      ["mat-unidades", "Unidades didácticas", "book"], ["mat-talleres", "Talleres", "spark"], ["mat-mapa", "Mapa del curso", "map"],
      ["mat-ideas", "Banco de ideas", "bulb", (S.rincon.ideas || []).filter(i => !i.usada).length || ""], ["mat-extra", "Contenido extra", "gift"],
      ["https://spanishbysara.github.io/recursos-interactivos-espanol/", "Recursos interactivos", "spark"],
      ["https://spanishbysara.github.io/aprende-espanol-junior/", "Recursos interactivos (junior)", "spark"]] }),
    vistas: { "mat-unidades": vUnidades, "mat-talleres": vTalleres, "mat-mapa": vMapa, "mat-ideas": vIdeas, "mat-extra": vExtras },
    conectar
  };
}
