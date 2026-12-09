import { test } from "node:test";
import assert from "node:assert/strict";
import { fichaPorNombre, ordenReuniones, pasaFiltroReunion } from "../reuniones.js";

const nom = a => [a.nombre, a.apellidos].filter(Boolean).join(" ");
const al = [{ id: "a1", nombre: "Ángela", apellidos: "Ruiz" }, { id: "a2", nombre: "John", apellidos: "Meehan" }, { id: "a3", nombre: "Ana" }, { id: "a4", nombre: "Ana" }];

test("encuentra la ficha sin tildes ni mayúsculas", () => {
  assert.equal(fichaPorNombre("angela  ruiz", al, nom).id, "a1");
  assert.equal(fichaPorNombre("Pepe", al, nom), null);
  assert.equal(fichaPorNombre("Ana", al, nom), null, "si hay dos fichas iguales no elige ninguna");
  assert.equal(fichaPorNombre("", al, nom), null);
});

test("ordena de la más reciente a la más antigua", () => {
  const r = [{ id: 1, fecha: "2026-11-02" }, { id: 2, fecha: "2026-12-01", creadoEn: 1 }, { id: 3, fecha: "2026-12-01", creadoEn: 2 }].sort(ordenReuniones);
  assert.deepEqual(r.map(x => x.id), [3, 2, 1]);
});

test("filtra por alumno y busca en notas y conclusión", () => {
  const r = { alumno: "John Meehan", titulo: "Repaso", notas: "Le cuesta el subjuntivo", conclusion: "Más práctica oral" };
  assert.ok(pasaFiltroReunion(r, { alumno: "john meehan" }));
  assert.ok(!pasaFiltroReunion(r, { alumno: "Ana" }));
  assert.ok(pasaFiltroReunion(r, { q: "subjuntivo" }));
  assert.ok(pasaFiltroReunion(r, { q: "practica" }));
  assert.ok(!pasaFiltroReunion(r, { q: "viajes" }));
});

import { textoPlano } from "../reuniones.js";
test("textoPlano quita el formato y respeta los saltos de línea", () => {
  assert.equal(textoPlano('<div><b>Muy</b> bien &amp; <mark class="hl-verde">contento</mark></div><div>Otra</div>'), "Muy bien & contento\nOtra\n");
  assert.ok(pasaFiltroReunion({ alumno: "Ana", notas: "<b>subjuntivo</b>", formato: "html" }, { q: "subjuntivo" }));
});

test("busca también en las notas tomadas durante la reunión", () => {
  assert.ok(pasaFiltroReunion({ alumno: "Ana", enVivo: "<div>prefiere los <b>martes</b></div>", formato: "html" }, { q: "martes" }));
});

import { reunionHecha } from "../reuniones.js";
test("una reunión cuenta como hecha al terminarla o al tener notas en vivo o conclusión", () => {
  assert.equal(reunionHecha({ notas: "<div>guion</div>" }), false);
  assert.equal(reunionHecha({ notas: "guion", hecha: true }), true);
  assert.equal(reunionHecha({ enVivo: "<div>dice que…</div>" }), true);
  assert.equal(reunionHecha({ conclusion: "Plan" }), true);
  assert.equal(reunionHecha({ conclusion: "<div><br></div>" }), false);
});
