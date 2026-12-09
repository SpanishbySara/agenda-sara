// Mi rincón de profe · Reuniones con alumnos
// ------------------------------------------------------------------
// Registro de las reuniones con alumnos: fecha, alumno, título, notas importantes
// y conclusión. Guarda en rincon/principal/reuniones. No toca la agenda.

const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Busca la ficha de alumno cuyo nombre coincide con lo escrito (sin tildes ni mayúsculas). */
export function fichaPorNombre(texto, alumnos, nombreDe){
  const t = norm(texto);
  if (!t) return null;
  const iguales = alumnos.filter(a => norm(nombreDe(a)) === t);
  return iguales.length === 1 ? iguales[0] : null;
}

/** Más recientes primero; a igualdad de fecha, la última creada arriba. */
export const ordenReuniones = (a, b) => (b.fecha || "").localeCompare(a.fecha || "") || (b.creadoEn || 0) - (a.creadoEn || 0);

/** ¿Pasa el filtro de alumno y la búsqueda libre? */
export function pasaFiltroReunion(r, { alumno = "", q = "" } = {}){
  if (alumno && norm(r.alumno) !== norm(alumno)) return false;
  if (q) { const t = norm(q); return [r.alumno, r.titulo, r.notas, r.conclusion].some(x => norm(x).includes(t)); }
  return true;
}

export function crearReuniones(ctx){
  const { S, esc, head, aviso, modal, guardar, confirmar, puedeEscribir, nuevoId, render, hoyK, fechaCorta, sinId, ic, I, nombreCompleto, pasaFiltroPriv } = ctx;
  Object.assign(I, { chat: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>' });
  const alumnos = () => (S.rincon.alumnos || []).slice().sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const ficha = id => (S.rincon.alumnos || []).find(a => a.id === id);
  // En modo compartir solo se ven las reuniones de alumnos de Spanish with Irene (o sin ficha).
  const visible = r => { const a = r.alumnoId && ficha(r.alumnoId); return !a || pasaFiltroPriv(a.academiaId); };
  const todas = () => (S.rincon.reuniones || []).filter(visible).sort(ordenReuniones);
  const parrafos = t => String(t || "").split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("");
  const f = { alumno: "", q: "" };

  function vReuniones(){
    const lista = todas(), vis = lista.filter(r => pasaFiltroReunion(r, f));
    const nombres = [...new Set(lista.map(r => r.alumno).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    const nuevo = puedeEscribir() ? `<button class="btn primary" type="button" id="nuevaReu">+ Nueva reunión</button>` : "";
    return `${aviso()}
    ${head("Mi espacio de profe", "Reuniones con alumnos", "Apunta cada reunión con un alumno: de qué hablasteis, lo importante y a qué conclusión llegasteis.", nuevo, "var(--burdeos)")}
    ${lista.length ? `<div class="tools">
      <select id="reuAl" aria-label="Alumno"><option value="">Todos los alumnos</option>${nombres.map(n => `<option${norm(n) === norm(f.alumno) ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
      <input id="reuQ" type="search" placeholder="Buscar en las reuniones…" value="${esc(f.q)}" aria-label="Buscar">
      <span class="muted" style="font-size:.85rem">${vis.length} ${vis.length === 1 ? "reunión" : "reuniones"}</span>
    </div>` : ""}
    ${vis.length ? `<div class="reu-lista">${vis.map(tarjeta).join("")}</div>`
      : lista.length ? `<p class="empty">Ninguna reunión con estos filtros.</p>`
      : `<div class="emptybox"><h2>Todavía no hay reuniones</h2><p>Cuando tengas una reunión con un alumno, apúntala aquí para no perder lo que hablasteis.</p>${puedeEscribir() ? `<button class="go" type="button" id="nuevaReu2">+ Apuntar la primera reunión</button>` : ""}</div>`}`;
  }
  function tarjeta(r){
    const futura = r.fecha && r.fecha > hoyK();
    return `<article class="reu" data-reunion="${r.id}" tabindex="0">
      <header><div class="reu-fecha"><b>${r.fecha ? fechaCorta(r.fecha) : "—"}</b><small>${r.fecha ? r.fecha.slice(0, 4) : ""}</small></div>
        <div style="min-width:0"><h3>${esc(r.titulo || "Sin título")}</h3><span class="muted">${esc(r.alumno || "—")}${futura ? ` · <span class="pill warn">Próxima</span>` : ""}</span></div></header>
      ${r.notas ? `<div class="reu-bloque"><span class="eyebrow">Notas importantes</span>${parrafos(r.notas)}</div>` : ""}
      ${r.conclusion ? `<div class="reu-bloque reu-concl"><span class="eyebrow">Conclusión</span>${parrafos(r.conclusion)}</div>` : ""}
    </article>`;
  }
  function form(r, preset = {}){
    const nueva = !r, v = r || { fecha: hoyK(), alumno: "", titulo: "", notas: "", conclusion: "", ...preset };
    const m = modal(`<h2>${nueva ? "Nueva reunión" : esc(r.titulo || "Reunión")}</h2>
      <form id="freu" class="fgrid" novalidate>
        <label class="field">Fecha<input id="r_fecha" type="date" value="${esc(v.fecha || "")}"></label>
        <label class="field">Alumno<input id="r_al" list="r_al_lista" maxlength="120" value="${esc(v.alumno)}" placeholder="Escribe o elige un nombre" autocomplete="off"></label>
        <datalist id="r_al_lista">${alumnos().filter(a => pasaFiltroPriv(a.academiaId)).map(a => `<option value="${esc(nombreCompleto(a))}">`).join("")}</datalist>
        <label class="field full">Título<input id="r_tit" maxlength="150" value="${esc(v.titulo)}" placeholder="Por ejemplo: Revisión del primer trimestre"></label>
        <label class="field full">Notas importantes de la reunión<textarea id="r_not" rows="6" maxlength="6000">${esc(v.notas)}</textarea></label>
        <label class="field full">Conclusión<textarea id="r_con" rows="3" maxlength="3000">${esc(v.conclusion)}</textarea></label>
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full">${nueva ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="r_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
      </form>`);
    const b = m.querySelector("#r_borrar");
    if (b) b.onclick = () => confirmar("Eliminar reunión", `Se borrará la reunión «${esc(r.titulo || "")}» con ${esc(r.alumno || "este alumno")}.`, "Eliminar",
      mot => guardar([{ coleccion: "reuniones", id: r.id, datos: null }], mot || "Eliminar reunión", "Reunión eliminada."), true);
    m.querySelector("#freu").onsubmit = e => {
      e.preventDefault();
      const err = m.querySelector("#f_err"), fail = x => { err.textContent = x; err.hidden = false; };
      const val = id => m.querySelector(id).value.trim();
      const fecha = val("#r_fecha"), alumno = val("#r_al"), titulo = val("#r_tit");
      if (!fecha) return fail("Pon la fecha de la reunión.");
      if (!alumno) return fail("Escribe con qué alumno fue la reunión.");
      if (!titulo) return fail("Ponle un título a la reunión.");
      const fa = fichaPorNombre(alumno, alumnos(), nombreCompleto);
      const datos = { ...(r ? sinId(r) : { creadoEn: Date.now() }), fecha, alumno: fa ? nombreCompleto(fa) : alumno, alumnoId: fa ? fa.id : null,
        titulo, notas: val("#r_not"), conclusion: val("#r_con") };
      guardar([{ coleccion: "reuniones", id: r ? r.id : nuevoId("reuniones", "re"), nuevo: nueva, datos }], nueva ? "Nueva reunión" : "Editar reunión", nueva ? "Reunión guardada." : "Cambios guardados.");
    };
  }
  function conectar(v){
    ["#nuevaReu", "#nuevaReu2"].forEach(s => { const el = v.querySelector(s); if (el) el.onclick = () => form(null, f.alumno ? { alumno: f.alumno } : {}); });
    const al = v.querySelector("#reuAl"); if (al) al.onchange = () => { f.alumno = al.value; render(); };
    const q = v.querySelector("#reuQ"); if (q) q.oninput = () => { f.q = q.value; render(); };
    v.querySelectorAll("[data-reunion]").forEach(el => {
      const abrir = () => { const r = (S.rincon.reuniones || []).find(x => x.id === el.dataset.reunion); if (r && puedeEscribir()) form(r); };
      el.onclick = abrir; el.onkeydown = e => { if (e.key === "Enter" && e.target === el) abrir(); };
    });
  }
  return { item: ["profe-reuniones", "Reuniones con alumnos", "chat"], vistas: { "profe-reuniones": vReuniones }, conectar };
}
