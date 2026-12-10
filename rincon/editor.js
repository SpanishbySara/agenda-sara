// Mi rincón de profe · Texto con formato
// ------------------------------------------------------------------
// Caja de texto con barra de formato (negrita, cursiva, subrayado y resaltado de colores).
// La usan «Reuniones con alumnos» y «Creación de material». Lo guardado se limpia con
// limpiarHtml para que solo quede ese formato.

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

const escTxt = t => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Pasa un texto de siempre (con saltos de línea) al formato del editor. */
export const textoAHtml = t => String(t || "").trim() ? String(t).split("\n").map(x => `<div>${x.trim() ? escTxt(x) : "<br>"}</div>`).join("") : "";

/** Barra de formato. `para` es el id de la caja; sin él, actúa sobre la última caja usada dentro del mismo bloque. */
export const barraFormato = (para, etiqueta) => `<div class="reu-barra" role="toolbar" aria-label="Formato de ${escTxt(etiqueta.toLowerCase())}"${para ? ` data-para="${para}"` : ""}>
        <button type="button" data-cmd="bold" title="Negrita (Ctrl+B)"><b>N</b></button>
        <button type="button" data-cmd="italic" title="Cursiva (Ctrl+I)"><i>K</i></button>
        <button type="button" data-cmd="underline" title="Subrayado (Ctrl+U)"><u>S</u></button>
        <span class="reu-sep" aria-hidden="true"></span>
        ${RESALTADOS.map(([c, n, hex]) => `<button type="button" class="reu-hl" data-hl="${hex}" title="Resaltar en ${n.toLowerCase()}" aria-label="Resaltar en ${n.toLowerCase()}" style="--hl:${hex}"></button>`).join("")}
        <button type="button" data-hl="transparent" title="Quitar resaltado" aria-label="Quitar resaltado" class="reu-sinhl">✕</button>
      </div>`;

/** La caja editable (sin barra). */
export const cajaRica = (id, html, alto, extra = "") => `<div class="reu-texto"${id ? ` id="${id}"` : ""} contenteditable="true" role="textbox" aria-multiline="true"${extra} style="min-height:${alto}px">${html || ""}</div>`;

/** Campo completo: etiqueta + barra + caja. `ayuda` es un texto pequeño opcional junto a la etiqueta. */
export const editorRico = (id, etiqueta, html, alto, ayuda = "") => `<div class="field full"><span id="${id}_lbl">${etiqueta}${ayuda ? ` <span class="ayuda-m">${ayuda}</span>` : ""}</span>
    <div class="reu-ed">
      ${barraFormato(id, etiqueta)}
      ${cajaRica(id, html, alto, ` aria-labelledby="${id}_lbl"`)}
    </div></div>`;

/** Deja una caja lista: al pegar, solo el texto (sin los estilos de Word, webs, etc.). */
export function prepararCaja(caja){
  caja.onpaste = e => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain")); };
}

/** Conecta las barras de formato y las cajas que haya dentro de `m`. */
export function activarEditores(m){
  m.querySelectorAll(".reu-barra").forEach(barra => {
    const bloque = barra.closest(".reu-ed") || m;
    let ultima = null;
    bloque.addEventListener("focusin", e => { if (e.target.classList?.contains("reu-texto")) ultima = e.target; });
    const caja = () => barra.dataset.para ? m.querySelector("#" + barra.dataset.para) : (ultima && ultima.isConnected ? ultima : bloque.querySelector(".reu-texto"));
    barra.querySelectorAll("button").forEach(b => {
      b.onmousedown = e => e.preventDefault();          // no perder la selección
      b.onclick = () => {
        const c = caja(); if (!c) return;
        if (document.activeElement !== c) c.focus();
        if (b.dataset.cmd) { document.execCommand("styleWithCSS", false, false); document.execCommand(b.dataset.cmd); }
        else { document.execCommand("styleWithCSS", false, true); document.execCommand("hiliteColor", false, b.dataset.hl); document.execCommand("styleWithCSS", false, false); }
      };
    });
  });
  m.querySelectorAll(".reu-texto").forEach(prepararCaja);
}
