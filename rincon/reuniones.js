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

/** Colores de resaltado disponibles (clase CSS hl-<id>). */
export const RESALTADOS = [["amarillo", "Amarillo", "#fff0a0"], ["verde", "Verde", "#c8efc0"], ["rosa", "Rosa", "#ffd0e2"], ["azul", "Azul", "#cde4ff"], ["naranja", "Naranja", "#ffd9b0"]];

/** Quita las etiquetas de un texto con formato (para buscar y medir). */
export function textoPlano(html){
  return String(html || "").replace(/<(br|\/div|\/p|\/li)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

/**
 * Deja solo el formato permitido: negrita, cursiva, subrayado, resaltado de colores y saltos de línea.
 * Todo lo demás (estilos pegados, enlaces, scripts…) se quita. Necesita el navegador (DOMParser).
 */
export function limpiarHtml(html){
  const doc = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
  const muestra = document.createElement("span"), rgb = c => { muestra.style.backgroundColor = ""; muestra.style.backgroundColor = c; return muestra.style.backgroundColor.replace(/\s/g, ""); };
  const colores = new Map(RESALTADOS.map(([id, , hex]) => [rgb(hex), id]));
  const e = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const paso = n => {
    if (n.nodeType === 3) return e(n.nodeValue);
    if (n.nodeType !== 1) return "";
    const tag = n.tagName.toLowerCase();
    if (["script", "style", "template", "iframe", "object", "head", "title", "meta", "link"].includes(tag)) return "";
    if (tag === "br") return "<br>";
    let dentro = [...n.childNodes].map(paso).join("");
    const st = n.style || {}, fondo = st.backgroundColor ? colores.get(rgb(st.backgroundColor)) : null;
    const claseHl = tag === "mark" && [...n.classList].map(c => c.replace(/^hl-/, "")).find(c => RESALTADOS.some(r => r[0] === c));
    const hl = claseHl || fondo;
    if (hl && dentro) dentro = `<mark class="hl-${hl}">${dentro}</mark>`;
    if ((tag === "u" || /underline/.test(st.textDecoration || st.textDecorationLine || "")) && dentro) dentro = `<u>${dentro}</u>`;
    if ((tag === "i" || tag === "em" || st.fontStyle === "italic") && dentro) dentro = `<i>${dentro}</i>`;
    if ((tag === "b" || tag === "strong" || /^(bold|[6-9]00)$/.test(st.fontWeight || "")) && dentro) dentro = `<b>${dentro}</b>`;
    if (["div", "p", "li", "h1", "h2", "h3", "h4", "blockquote"].includes(tag)) return `<div>${dentro || "<br>"}</div>`;
    return dentro;
  };
  const out = [...doc.body.childNodes].map(paso).join("").replace(/(<div><br><\/div>|<br>)+$/, "");
  return textoPlano(out).trim() ? out : "";
}

/** Una reunión está hecha si se terminó con «Terminar y cerrar» o ya tiene notas de la reunión o conclusión. */
export const reunionHecha = r => !!(r.hecha || textoPlano(r.enVivo).trim() || textoPlano(r.conclusion).trim());

/** Más recientes primero; a igualdad de fecha, la última creada arriba. */
export const ordenReuniones = (a, b) => (b.fecha || "").localeCompare(a.fecha || "") || (b.creadoEn || 0) - (a.creadoEn || 0);

/** ¿Pasa el filtro de alumno y la búsqueda libre? */
export function pasaFiltroReunion(r, { alumno = "", q = "" } = {}){
  if (alumno && norm(r.alumno) !== norm(alumno)) return false;
  if (q) { const t = norm(q); return [r.alumno, r.titulo, textoPlano(r.notas), textoPlano(r.enVivo), textoPlano(r.conclusion)].some(x => norm(x).includes(t)); }
  return true;
}

export function crearReuniones(ctx){
  const { S, esc, head, aviso, modal, guardar, guardarSilencioso, confirmar, puedeEscribir, nuevoId, render, hoyK, fechaCorta, sinId, ic, I, nombreCompleto, pasaFiltroPriv } = ctx;
  Object.assign(I, { chat: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>' });
  const alumnos = () => (S.rincon.alumnos || []).slice().sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
  const ficha = id => (S.rincon.alumnos || []).find(a => a.id === id);
  // En modo compartir solo se ven las reuniones de alumnos de Spanish with Irene (o sin ficha).
  const visible = r => { const a = r.alumnoId && ficha(r.alumnoId); return !a || pasaFiltroPriv(a.academiaId); };
  const todas = () => (S.rincon.reuniones || []).filter(visible).sort(ordenReuniones);
  const parrafos = t => String(t || "").split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("");
  // Texto con formato (nuevo) o texto plano (reuniones antiguas).
  const rico = (r, campo) => `<div class="reu-cuerpo">${r.formato === "html" ? limpiarHtml(r[campo]) : parrafos(r[campo])}</div>`;
  const aEditor = (r, campo) => r.formato === "html" ? limpiarHtml(r[campo]) : String(r[campo] || "").split("\n").map(x => `<div>${x.trim() ? esc(x) : "<br>"}</div>`).join("");
  const editor = (id, etiqueta, html, alto) => `<div class="field full"><span id="${id}_lbl">${etiqueta}</span>
    <div class="reu-ed">
      <div class="reu-barra" role="toolbar" aria-label="Formato de ${etiqueta.toLowerCase()}" data-para="${id}">
        <button type="button" data-cmd="bold" title="Negrita (Ctrl+B)"><b>N</b></button>
        <button type="button" data-cmd="italic" title="Cursiva (Ctrl+I)"><i>K</i></button>
        <button type="button" data-cmd="underline" title="Subrayado (Ctrl+U)"><u>S</u></button>
        <span class="reu-sep" aria-hidden="true"></span>
        ${RESALTADOS.map(([c, n, hex]) => `<button type="button" class="reu-hl" data-hl="${hex}" title="Resaltar en ${n.toLowerCase()}" aria-label="Resaltar en ${n.toLowerCase()}" style="--hl:${hex}"></button>`).join("")}
        <button type="button" data-hl="transparent" title="Quitar resaltado" aria-label="Quitar resaltado" class="reu-sinhl">✕</button>
      </div>
      <div class="reu-texto" id="${id}" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="${id}_lbl" style="min-height:${alto}px">${html}</div>
    </div></div>`;
  const PARTES = [["notas", "Preparación", "Tu guion: qué quieres decir, preguntas y cómo encaminar la reunión."],
    ["enVivo", "Durante la reunión", "Lo que vas apuntando mientras habláis."],
    ["conclusion", "Conclusión y próximos pasos", ""]];
  function activarEditores(m){
    m.querySelectorAll(".reu-barra").forEach(barra => {
      const caja = m.querySelector("#" + barra.dataset.para);
      barra.querySelectorAll("button").forEach(b => {
        b.onmousedown = e => e.preventDefault();          // no perder la selección
        b.onclick = () => {
          caja.focus();
          if (b.dataset.cmd) { document.execCommand("styleWithCSS", false, false); document.execCommand(b.dataset.cmd); }
          else { document.execCommand("styleWithCSS", false, true); document.execCommand("hiliteColor", false, b.dataset.hl); document.execCommand("styleWithCSS", false, false); }
        };
      });
      // Al pegar, solo el texto (sin los estilos de Word, webs, etc.).
      caja.onpaste = e => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain")); };
    });
  }
  const f = { alumno: "", q: "" };
  const abiertas = new Set();   // reuniones desplegadas en el listado
  const prepAbierta = new Set(); // reuniones hechas en las que se ha desplegado la preparación

  function vReuniones(){
    const lista = todas(), vis = lista.filter(r => pasaFiltroReunion(r, f));
    const nombres = [...new Set(lista.map(r => r.alumno).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    const nuevo = puedeEscribir() ? `<button class="btn primary" type="button" id="nuevaReu">+ Nueva reunión</button>` : "";
    return `${aviso()}
    ${head("Mi espacio de profe", "Reuniones con alumnos", "Prepara cada reunión con tu guion, apunta lo que surge mientras habláis y cierra con la conclusión y los próximos pasos.", nuevo, "var(--burdeos)")}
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
    const futura = r.fecha && r.fecha > hoyK(), abierta = abiertas.has(r.id);
    const lleno = c => !!textoPlano(r[c]).trim(), hecha = reunionHecha(r);
    const bloque = ([c, t]) => `<div class="reu-bloque reu-rico reu-${c}"><span class="eyebrow">${t}</span>${rico(r, c)}</div>`;
    // Antes de la reunión se ve el guion; una vez hecha, primero lo apuntado y la preparación plegada.
    const verPrep = !hecha || prepAbierta.has(r.id);
    const partes = PARTES.filter(([c]) => lleno(c) && (c !== "notas" || verPrep));
    const orden = hecha ? [...partes.filter(([c]) => c !== "notas"), ...partes.filter(([c]) => c === "notas")] : partes;
    const plegar = hecha && lleno("notas") ? `<button class="link reu-prep-btn" type="button" data-reuprep="${r.id}">${verPrep ? "▴ Ocultar la preparación" : "▾ Ver la preparación (tu guion)"}</button>` : "";
    return `<article class="reu${abierta ? " abierta" : ""}">
      <header data-reunion="${r.id}" tabindex="0" role="button" aria-expanded="${abierta}"><div class="reu-fecha"><b>${r.fecha ? fechaCorta(r.fecha) : "—"}</b><small>${r.fecha ? r.fecha.slice(0, 4) : ""}</small></div>
        <div style="min-width:0"><h3>${esc(r.titulo || "Sin título")}</h3><span class="muted">${esc(r.alumno || "—")}${futura ? ` · <span class="pill warn">Próxima</span>` : ""}${hecha ? ` · <span class="pill ok">Hecha</span>` : ""}</span></div>
        <span class="reu-flecha" aria-hidden="true">${abierta ? "▴" : "▾"}</span></header>
      ${abierta ? `<div class="reu-cuerpo-wrap">
        ${orden.filter(([c]) => c !== "notas" || !hecha).map(bloque).join("")}
        ${plegar}${hecha && verPrep && lleno("notas") ? bloque(PARTES[0]) : ""}
        ${!PARTES.some(([c]) => lleno(c)) ? `<p class="muted">Todavía no hay nada apuntado.</p>` : ""}
        ${puedeEscribir() ? `<div class="reu-acc"><button class="btn" type="button" data-reueditar="${r.id}">Editar</button><button class="btn primary" type="button" data-reuvivo="${r.id}">${hecha ? "▶ Retomar reunión" : "▶ Empezar reunión"}</button></div>` : ""}
      </div>` : ""}
    </article>`;
  }
  function form(r, preset = {}){
    const nueva = !r, v = r || { fecha: hoyK(), alumno: "", titulo: "", notas: "", enVivo: "", conclusion: "", ...preset };
    const m = modal(`<h2>${nueva ? "Nueva reunión" : esc(r.titulo || "Reunión")}</h2>
      <form id="freu" class="fgrid" novalidate>
        <label class="field">Fecha<input id="r_fecha" type="date" value="${esc(v.fecha || "")}"></label>
        <label class="field">Alumno<input id="r_al" list="r_al_lista" maxlength="120" value="${esc(v.alumno)}" placeholder="Escribe o elige un nombre" autocomplete="off"></label>
        <datalist id="r_al_lista">${alumnos().filter(a => pasaFiltroPriv(a.academiaId)).map(a => `<option value="${esc(nombreCompleto(a))}">`).join("")}</datalist>
        <label class="field full">Título<input id="r_tit" maxlength="150" value="${esc(v.titulo)}" placeholder="Por ejemplo: Revisión del primer trimestre"></label>
        ${editor("r_not", "Preparación (tu guion)", r ? aEditor(r, "notas") : "", 130)}
        ${editor("r_viv", "Durante la reunión", r ? aEditor(r, "enVivo") : "", 90)}
        ${editor("r_con", "Conclusión y próximos pasos", r ? aEditor(r, "conclusion") : "", 70)}
        <p class="err full" id="f_err" hidden></p>
        <div class="mfoot full">${nueva ? "" : `<span class="mfoot-izq"><button type="button" class="link danger-l" id="r_borrar">Eliminar</button></span>`}<button type="button" class="btn ghost" data-cerrar>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div>
      </form>`);
    activarEditores(m);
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
      const notas = limpiarHtml(m.querySelector("#r_not").innerHTML), enVivo = limpiarHtml(m.querySelector("#r_viv").innerHTML), conclusion = limpiarHtml(m.querySelector("#r_con").innerHTML);
      if ([notas, enVivo, conclusion].some(x => textoPlano(x).length > 15000)) return fail("El texto es demasiado largo.");
      const fa = fichaPorNombre(alumno, alumnos(), nombreCompleto);
      const datos = { ...(r ? sinId(r) : { creadoEn: Date.now() }), fecha, alumno: fa ? nombreCompleto(fa) : alumno, alumnoId: fa ? fa.id : null,
        titulo, notas, enVivo, conclusion, formato: "html" };
      guardar([{ coleccion: "reuniones", id: r ? r.id : nuevoId("reuniones", "re"), nuevo: nueva, datos }], nueva ? "Nueva reunión" : "Editar reunión", nueva ? "Reunión guardada." : "Cambios guardados.");
    };
  }

  /* ---------- Empezar reunión: guion a la izquierda, notas en vivo a la derecha ---------- */
  function enVivo(r){
    cerrarVivo();
    const caja = document.createElement("div");
    caja.className = "reu-vivo"; caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true"); caja.setAttribute("aria-label", "Reunión en curso");
    const guion = textoPlano(r.notas).trim() ? rico(r, "notas") : `<p class="muted">No preparaste guion para esta reunión.</p>`;
    caja.innerHTML = `<header class="reu-vivo-cab">
        <div style="min-width:0"><span class="eyebrow" style="color:var(--burdeos)">Reunión en curso · ${r.fecha ? fechaCorta(r.fecha) : ""}</span><h2>${esc(r.titulo || "Reunión")} <span class="muted">· ${esc(r.alumno || "")}</span></h2></div>
        <span class="reu-estado muted" id="rv_estado">Todo guardado</span>
        <button class="btn primary" type="button" id="rv_fin">Terminar y cerrar</button></header>
      <div class="reu-vivo-cols">
        <section class="reu-vivo-guion"><span class="eyebrow">Preparación · tu guion</span><div class="reu-rico">${guion}</div></section>
        <section class="reu-vivo-notas">
          ${editor("rv_viv", "Durante la reunión", aEditor(r, "enVivo"), 240)}
          ${editor("rv_con", "Conclusión y próximos pasos", aEditor(r, "conclusion"), 90)}
        </section>
      </div>`;
    document.body.appendChild(caja); document.body.classList.add("reu-vivo-on");
    activarEditores(caja);
    const viv = caja.querySelector("#rv_viv"), con = caja.querySelector("#rv_con"), estado = caja.querySelector("#rv_estado");
    let ultimo = { enVivo: limpiarHtml(viv.innerHTML), conclusion: limpiarHtml(con.innerHTML) }, temporizador = null, enCurso = Promise.resolve();
    const pon = (t, cls = "") => { estado.textContent = t; estado.className = "reu-estado " + cls; };
    const guardarYa = () => {
      clearTimeout(temporizador); temporizador = null;
      const ahora = { enVivo: limpiarHtml(viv.innerHTML), conclusion: limpiarHtml(con.innerHTML) };
      if (ahora.enVivo === ultimo.enVivo && ahora.conclusion === ultimo.conclusion) return enCurso;
      const actual = (S.rincon.reuniones || []).find(x => x.id === r.id) || r;
      pon("Guardando…", "muted");
      enCurso = enCurso.then(() => guardarSilencioso([{ coleccion: "reuniones", id: r.id, datos: { ...sinId(actual), ...ahora, notas: actual.formato === "html" ? actual.notas : aEditor(actual, "notas"), formato: "html" } }], "Notas durante la reunión"))
        .then(() => { ultimo = ahora; const d = new Date(); pon(`Guardado a las ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, "muted"); })
        .catch(e => { console.error(e); pon("No se pudo guardar. Revisa tu conexión: lo intentaré otra vez.", "reu-err"); temporizador = setTimeout(guardarYa, 10000); });
      return enCurso;
    };
    const programar = () => { pon("Sin guardar…", "muted"); clearTimeout(temporizador); temporizador = setTimeout(guardarYa, 3000); };
    viv.oninput = programar; con.oninput = programar;
    const alOcultar = () => { if (document.visibilityState === "hidden") guardarYa(); };
    document.addEventListener("visibilitychange", alOcultar);
    const avisoSalir = e => { if (temporizador) { guardarYa(); e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", avisoSalir);
    caja.querySelector("#rv_fin").onclick = async () => {
      await guardarYa();
      const actual = (S.rincon.reuniones || []).find(x => x.id === r.id);
      if (actual && !actual.hecha && !estado.classList.contains("reu-err")) {
        try { await guardarSilencioso([{ coleccion: "reuniones", id: r.id, datos: { ...sinId(actual), hecha: true } }], "Reunión terminada"); }
        catch (e) { console.error(e); pon("No se pudo guardar. Revisa tu conexión y vuelve a pulsar.", "reu-err"); return; }
      }
      if (estado.classList.contains("reu-err")) return;
      document.removeEventListener("visibilitychange", alOcultar); window.removeEventListener("beforeunload", avisoSalir);
      cerrarVivo(); abiertas.add(r.id); render();
    };
    setTimeout(() => viv.focus(), 0);
  }
  function cerrarVivo(){ document.querySelectorAll(".reu-vivo").forEach(x => x.remove()); document.body.classList.remove("reu-vivo-on"); }
  function conectar(v){
    ["#nuevaReu", "#nuevaReu2"].forEach(s => { const el = v.querySelector(s); if (el) el.onclick = () => form(null, f.alumno ? { alumno: f.alumno } : {}); });
    const al = v.querySelector("#reuAl"); if (al) al.onchange = () => { f.alumno = al.value; render(); };
    const q = v.querySelector("#reuQ"); if (q) q.oninput = () => { f.q = q.value; render(); };
    v.querySelectorAll("[data-reunion]").forEach(el => {
      const alternar = () => { const id = el.dataset.reunion; if (abiertas.has(id)) abiertas.delete(id); else abiertas.add(id); render(); };
      el.onclick = alternar; el.onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target === el) { e.preventDefault(); alternar(); } };
    });
    v.querySelectorAll("[data-reuprep]").forEach(b => b.onclick = () => { const id = b.dataset.reuprep; if (prepAbierta.has(id)) prepAbierta.delete(id); else prepAbierta.add(id); render(); });
    v.querySelectorAll("[data-reuvivo]").forEach(b => b.onclick = () => { const r = (S.rincon.reuniones || []).find(x => x.id === b.dataset.reuvivo); if (r && puedeEscribir()) enVivo(r); });
    v.querySelectorAll("[data-reueditar]").forEach(b => b.onclick = () => { const r = (S.rincon.reuniones || []).find(x => x.id === b.dataset.reueditar); if (r && puedeEscribir()) form(r); });
  }
  return { item: ["profe-reuniones", "Reuniones con alumnos", "chat"], vistas: { "profe-reuniones": vReuniones }, conectar };
}
