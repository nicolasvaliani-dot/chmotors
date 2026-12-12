/* Panel de control de CH MOTORS
   - Con Supabase configurado (js/config.js): login real y datos en la nube.
   - Sin configurar: modo demo con autos de ejemplo guardados en este navegador. */
(function () {
  "use strict";

  const CFG = window.CH_ADMIN || {};
  const DEMO = !(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
  const sb = DEMO ? null : window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  const LS_KEY = "chmotors_admin_demo_v1";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
  const n = (v) => (v === "" || v == null || isNaN(+v) ? 0 : +v);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (v) => (v < 0 ? "−" : "") + "US$ " + Math.abs(Math.round(v)).toLocaleString("es-AR");
  const moneyOrDash = (v) => (v ? money(v) : "—");
  const today = () => new Date().toISOString().slice(0, 10);
  const days = (a, b) => (a ? Math.max(0, Math.round((new Date(b || today()) - new Date(a)) / 864e5)) : 0);
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const ESTADOS = { preparacion: "En preparación", venta: "En venta", reservado: "Reservado", vendido: "Vendido" };

  let autos = [];
  let filtro = "todos";
  let periodo = "mes";
  let editando = null;

  /* ---------- Cuentas por auto ---------- */
  function calc(a) {
    const tr = a.trabajos || [];
    const gastado = tr.filter((t) => t.hecho).reduce((s, t) => s + n(t.monto), 0);
    const falta = tr.filter((t) => !t.hecho).reduce((s, t) => s + n(t.monto), 0);
    const consig = a.tipo === "consignacion";
    const compra = consig ? 0 : n(a.precio_compra);
    const vendido = a.estado === "vendido";
    const ingreso = consig ? n(a.comision) : vendido ? n(a.precio_venta) : n(a.precio_publicado);
    const costo = compra + gastado + (vendido ? 0 : falta);
    const ganancia = vendido ? ingreso - compra - gastado : ingreso ? ingreso - costo : null;
    const base = compra + gastado;
    return {
      gastado, falta, compra, consig, vendido, ganancia,
      invertido: compra + gastado,
      margen: vendido && base > 0 && !consig ? ganancia / base : null,
      dias: days(a.fecha_ingreso, vendido ? a.fecha_venta : null),
      estimada: !vendido
    };
  }

  /* ---------- Datos ---------- */
  async function cargar() {
    if (DEMO) {
      const raw = localStorage.getItem(LS_KEY);
      autos = raw ? JSON.parse(raw) : ejemplo();
      if (!raw) guardarDemo();
      return;
    }
    const { data, error } = await sb.from("autos").select("id, datos").order("creado", { ascending: false });
    if (error) return toast("No se pudieron cargar los autos");
    autos = data.map((r) => ({ ...r.datos, id: r.id }));
  }
  function guardarDemo() { localStorage.setItem(LS_KEY, JSON.stringify(autos)); }

  async function guardarAuto(a) {
    if (DEMO) {
      const i = autos.findIndex((x) => x.id === a.id);
      if (i >= 0) autos[i] = a; else autos.unshift(a);
      guardarDemo();
      return true;
    }
    const { id, ...datos } = a;
    const existe = autos.some((x) => x.id === id);
    const q = existe
      ? sb.from("autos").update({ datos, actualizado: new Date().toISOString() }).eq("id", id)
      : sb.from("autos").insert({ id, datos });
    const { error } = await q;
    if (error) { toast("No se pudo guardar: " + error.message); return false; }
    await cargar();
    return true;
  }

  async function borrarAuto(id) {
    if (DEMO) { autos = autos.filter((x) => x.id !== id); guardarDemo(); return true; }
    const { error } = await sb.from("autos").delete().eq("id", id);
    if (error) { toast("No se pudo borrar"); return false; }
    await cargar();
    return true;
  }

  /* ---------- Login ---------- */
  async function init() {
    $("#demoNote").hidden = !DEMO;
    $("#badgeDemo").hidden = !DEMO;
    if (DEMO) {
      if (sessionStorage.getItem("ch_demo_in")) return entrar();
    } else {
      const { data } = await sb.auth.getSession();
      if (data.session) return entrar();
    }
    $("#login").hidden = false;
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (DEMO) { $("#loginMsg").textContent = "En la demo usá el botón \"Entrar a la demo\"."; return; }
    $("#loginMsg").textContent = "";
    const u = String(f.get("email")).trim().toLowerCase();
    const email = u.includes("@") ? u : u + "@" + (CFG.dominioUsuarios || "chmotors.test");
    const { error } = await sb.auth.signInWithPassword({ email, password: f.get("password") });
    if (error) { $("#loginMsg").textContent = "Usuario o contraseña incorrectos."; return; }
    entrar();
  });
  $("#demoBtn").addEventListener("click", () => { sessionStorage.setItem("ch_demo_in", "1"); entrar(); });
  $("#logoutBtn").addEventListener("click", async () => {
    if (DEMO) sessionStorage.removeItem("ch_demo_in"); else await sb.auth.signOut();
    location.reload();
  });

  async function entrar() {
    $("#login").hidden = true;
    $("#app").hidden = false;
    await cargar();
    render();
  }

  /* ---------- Navegación ---------- */
  $$(".tab").forEach((b) => b.addEventListener("click", () => {
    $$(".tab").forEach((x) => x.classList.toggle("is-on", x === b));
    $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + b.dataset.view));
    window.scrollTo(0, 0);
  }));
  $$("#periodo button").forEach((b) => b.addEventListener("click", () => {
    periodo = b.dataset.p;
    $$("#periodo button").forEach((x) => x.classList.toggle("is-on", x === b));
    renderResumen();
  }));
  $$("#filtros button").forEach((b) => b.addEventListener("click", () => {
    filtro = b.dataset.f;
    $$("#filtros button").forEach((x) => x.classList.toggle("is-on", x === b));
    renderAutos();
  }));
  $("#buscar").addEventListener("input", renderAutos);

  function render() { renderResumen(); renderAutos(); renderPendientes(); }

  /* ---------- Resumen ---------- */
  function enPeriodo(fecha) {
    if (!fecha) return false;
    if (periodo === "todo") return true;
    const d = new Date(fecha + "T12:00:00"), h = new Date();
    if (periodo === "anio") return d.getFullYear() === h.getFullYear();
    return d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth();
  }

  function renderResumen() {
    const vendidos = autos.filter((a) => a.estado === "vendido" && enPeriodo(a.fecha_venta));
    const stock = autos.filter((a) => a.estado !== "vendido");
    const cv = vendidos.map(calc);
    const ganancia = cv.reduce((s, c) => s + c.ganancia, 0);
    const facturado = vendidos.reduce((s, a) => s + (a.tipo === "consignacion" ? n(a.precio_venta) : n(a.precio_venta)), 0);
    const margenes = cv.filter((c) => c.margen != null).map((c) => c.margen);
    const margen = margenes.length ? margenes.reduce((s, m) => s + m, 0) / margenes.length : null;
    const diasProm = cv.length ? Math.round(cv.reduce((s, c) => s + c.dias, 0) / cv.length) : null;
    const cs = stock.map(calc);
    const invertido = cs.reduce((s, c) => s + c.invertido, 0);
    const falta = cs.reduce((s, c) => s + c.falta, 0);
    const potencial = cs.reduce((s, c) => s + (c.ganancia || 0), 0);
    const lbl = { mes: "este mes", anio: "este año", todo: "en total" }[periodo];

    $("#kpis").innerHTML = [
      kpi("Ganancia " + lbl, money(ganancia), `${vendidos.length} auto${vendidos.length === 1 ? "" : "s"} vendido${vendidos.length === 1 ? "" : "s"}`, "hero"),
      kpi("Vendido " + lbl, money(facturado), margen != null ? `Margen promedio ${(margen * 100).toFixed(1)}%` : "Sin compras propias vendidas"),
      kpi("Plata metida en stock", money(invertido), `${stock.length} autos sin vender`),
      kpi("Ganancia esperada del stock", money(potencial), "Si se venden al precio publicado"),
      kpi("Falta gastar", money(falta), `${cs.reduce((s, c, i) => s + (stock[i].trabajos || []).filter((t) => !t.hecho).length, 0)} arreglos pendientes`),
      kpi("Días promedio para vender", diasProm != null ? diasProm + " días" : "—", "Desde que entra hasta que se vende")
    ].join("");

    // Ganancia por mes (últimos 6 meses)
    const h = new Date();
    const meses = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(h.getFullYear(), h.getMonth() - i, 1);
      const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      const del = autos.filter((a) => a.estado === "vendido" && (a.fecha_venta || "").startsWith(key));
      meses.push({ m: MESES[d.getMonth()] + " " + String(d.getFullYear()).slice(2), v: del.reduce((s, a) => s + calc(a).ganancia, 0), c: del.length });
    }
    const max = Math.max(1, ...meses.map((x) => Math.abs(x.v)));
    $("#chartMeses").innerHTML = meses.some((x) => x.c)
      ? meses.map((x) => `<div class="bar-row" title="${x.c} vendido(s)"><span class="m">${x.m}</span><div class="bar-track"><div class="bar-fill ${x.v < 0 ? "neg" : ""}" style="width:${(Math.abs(x.v) / max) * 100}%"></div></div><span class="v">${x.c ? money(x.v) : "—"}</span></div>`).join("")
      : `<p class="empty">Todavía no hay ventas cargadas.</p>`;

    // Plata metida por auto
    $("#stockCount").textContent = stock.length + " autos";
    $("#stockList").innerHTML = stock.length
      ? stock.map((a) => ({ a, c: calc(a) })).sort((x, y) => y.c.invertido - x.c.invertido)
        .map(({ a, c }) => `<div class="mini" data-id="${a.id}"><span class="mini-t">${esc(a.marca)} ${esc(a.modelo)}${c.consig ? '<span class="tag-consig">Consig.</span>' : ""}</span><span class="mini-v">${c.consig ? moneyOrDash(c.gastado) : money(c.invertido)}</span><span class="mini-s">${ESTADOS[a.estado]} · ${c.dias} días${c.falta ? " · falta " + money(c.falta) : ""}</span></div>`).join("")
      : `<p class="empty">No hay autos en stock.</p>`;
    $$("#stockList .mini").forEach((el) => el.addEventListener("click", () => abrir(el.dataset.id)));
  }
  const kpi = (l, v, s, cls = "") => `<div class="kpi ${cls}"><span class="kpi-label">${l}</span><span class="kpi-val">${v}</span><span class="kpi-sub">${s}</span></div>`;

  /* ---------- Lista de autos ---------- */
  function filtrados() {
    const q = $("#buscar").value.trim().toLowerCase();
    return autos.filter((a) => {
      if (filtro === "consignacion" ? a.tipo !== "consignacion" : filtro !== "todos" && a.estado !== filtro) return false;
      if (!q) return true;
      return [a.marca, a.modelo, a.version, a.patente, a.anio].join(" ").toLowerCase().includes(q);
    });
  }

  function renderAutos() {
    const list = filtrados();
    const tb = $("#tablaAutos tbody");
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="8" class="empty">No hay autos con ese filtro.</td></tr>`;
      $("#tablaAutos tfoot").innerHTML = "";
      return;
    }
    const tot = { compra: 0, gastado: 0, falta: 0, venta: 0, gan: 0 };
    tb.innerHTML = list.map((a) => {
      const c = calc(a);
      tot.compra += c.compra; tot.gastado += c.gastado; tot.falta += c.falta;
      if (c.vendido) { tot.venta += n(a.precio_venta); tot.gan += c.ganancia; }
      const venta = c.vendido ? money(n(a.precio_venta)) : a.precio_publicado ? `<span class="muted">${money(n(a.precio_publicado))}</span>` : "—";
      const gan = c.ganancia == null ? "—" : `<span class="${c.ganancia >= 0 ? "pos" : "neg"}">${money(c.ganancia)}</span>${c.estimada ? '<span class="est-hint"> est.</span>' : ""}`;
      return `<tr data-id="${a.id}">
        <td><div class="car-t">${esc(a.marca)} ${esc(a.modelo)}${c.consig ? '<span class="tag-consig">Consig.</span>' : ""}</div><div class="car-s">${[a.version, a.anio, a.km ? n(a.km).toLocaleString("es-AR") + " km" : "", a.patente].filter(Boolean).map(esc).join(" · ")}</div></td>
        <td><span class="est est-${a.estado}">${ESTADOS[a.estado]}</span></td>
        <td class="num">${c.consig ? '<span class="muted">—</span>' : money(c.compra)}</td>
        <td class="num">${moneyOrDash(c.gastado)}</td>
        <td class="num">${c.falta ? `<span style="color:var(--warn)">${money(c.falta)}</span>` : "—"}</td>
        <td class="num">${venta}</td>
        <td class="num">${gan}</td>
        <td class="num">${c.dias}</td>
      </tr>`;
    }).join("");
    $("#tablaAutos tfoot").innerHTML = `<tr><td>Total (${list.length})</td><td></td><td class="num">${money(tot.compra)}</td><td class="num">${money(tot.gastado)}</td><td class="num">${money(tot.falta)}</td><td class="num">${money(tot.venta)}</td><td class="num">${money(tot.gan)}</td><td></td></tr>`;
    $$("#tablaAutos tbody tr[data-id]").forEach((tr) => tr.addEventListener("click", () => abrir(tr.dataset.id)));
  }

  /* ---------- Pendientes ---------- */
  function renderPendientes() {
    const con = autos.filter((a) => a.estado !== "vendido" && (a.trabajos || []).some((t) => !t.hecho));
    const total = con.reduce((s, a) => s + calc(a).falta, 0);
    $("#pendTotal").textContent = con.length ? `${money(total)} en ${con.length} autos` : "";
    $("#pendList").innerHTML = con.length ? con.map((a) => `
      <div class="pend-car">
        <div class="pend-car-h" data-id="${a.id}"><span class="car-t">${esc(a.marca)} ${esc(a.modelo)} <span class="muted">${esc(a.patente || "")}</span></span><span class="est est-${a.estado}">${ESTADOS[a.estado]}</span></div>
        ${(a.trabajos || []).filter((t) => !t.hecho).map((t) => `<label class="pend-item"><input type="checkbox" data-a="${a.id}" data-t="${t.id}" /><span>${esc(t.desc)}</span><span class="num">${moneyOrDash(n(t.monto))}</span></label>`).join("")}
      </div>`).join("") : `<p class="empty">No hay nada pendiente. 👌</p>`;
    $$("#pendList .pend-car-h").forEach((el) => el.addEventListener("click", () => abrir(el.dataset.id)));
    $$("#pendList input[type=checkbox]").forEach((cb) => cb.addEventListener("change", async () => {
      const a = structuredClone(autos.find((x) => x.id === cb.dataset.a));
      const t = a.trabajos.find((x) => x.id === cb.dataset.t);
      t.hecho = true; t.fecha = t.fecha || today();
      if (await guardarAuto(a)) { toast("Marcado como hecho"); render(); }
    }));
  }

  /* ---------- Ficha ---------- */
  const form = $("#autoForm");
  const CAMPOS = ["marca", "modelo", "version", "anio", "km", "patente", "color", "tipo", "estado", "fecha_ingreso", "precio_compra", "proveedor", "dueno", "dueno_tel", "comision", "precio_publicado", "precio_venta", "fecha_venta", "comprador", "notas"];

  function abrir(id) {
    const a = id ? autos.find((x) => x.id === id) : { id: uid(), tipo: "compra", estado: "preparacion", fecha_ingreso: today(), trabajos: [] };
    editando = structuredClone(a);
    $("#drawerTitle").textContent = id ? `${a.marca} ${a.modelo}` : "Nuevo auto";
    $("#borrarBtn").hidden = !id;
    CAMPOS.forEach((k) => { form.elements[k].value = a[k] ?? ""; });
    renderTrabajos();
    actualizarFicha();
    $("#drawer").hidden = false;
    document.body.style.overflow = "hidden";
    if (!id) setTimeout(() => form.elements.marca.focus(), 50);
  }
  function cerrar() { $("#drawer").hidden = true; document.body.style.overflow = ""; editando = null; }
  $$("[data-close]").forEach((el) => el.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) cerrar(); });
  $("#nuevoBtn").addEventListener("click", () => abrir(null));

  function leerForm() {
    CAMPOS.forEach((k) => { editando[k] = form.elements[k].value.trim(); });
    if (editando.estado === "vendido" && !editando.fecha_venta) editando.fecha_venta = today();
  }

  function renderTrabajos() {
    $("#trabajos").innerHTML = editando.trabajos.map((t) => `
      <div class="trab ${t.hecho ? "done" : ""}" data-t="${t.id}">
        <input type="checkbox" ${t.hecho ? "checked" : ""} title="¿Ya se hizo?" />
        <input type="text" value="${esc(t.desc)}" placeholder="Ej: service, pintura paragolpe, cubiertas" />
        <input type="number" value="${esc(t.monto)}" placeholder="US$" inputmode="decimal" />
        <input type="date" value="${esc(t.fecha || "")}" title="Fecha" />
        <button type="button" class="del" aria-label="Quitar">×</button>
      </div>`).join("") || `<p class="hint">Sin arreglos cargados.</p>`;
    $$("#trabajos .trab").forEach((row) => {
      const t = editando.trabajos.find((x) => x.id === row.dataset.t);
      const [cb, desc, monto, fecha] = $$("input", row);
      cb.addEventListener("change", () => { t.hecho = cb.checked; if (t.hecho && !t.fecha) { t.fecha = today(); fecha.value = t.fecha; } row.classList.toggle("done", t.hecho); actualizarFicha(); });
      desc.addEventListener("input", () => (t.desc = desc.value));
      monto.addEventListener("input", () => { t.monto = monto.value; actualizarFicha(); });
      fecha.addEventListener("input", () => (t.fecha = fecha.value));
      $(".del", row).addEventListener("click", () => { editando.trabajos = editando.trabajos.filter((x) => x !== t); renderTrabajos(); actualizarFicha(); });
    });
  }
  $("#addTrabajo").addEventListener("click", () => {
    editando.trabajos.push({ id: uid(), desc: "", monto: "", hecho: false, fecha: "" });
    renderTrabajos();
    $$("#trabajos .trab input[type=text]").pop().focus();
  });

  function actualizarFicha() {
    leerForm();
    const c = calc(editando);
    const consig = editando.tipo === "consignacion";
    $$(".only-compra", form).forEach((el) => (el.hidden = consig));
    $$(".only-consig", form).forEach((el) => (el.hidden = !consig));
    $$(".only-vendido", form).forEach((el) => (el.hidden = editando.estado !== "vendido"));
    const g = c.ganancia;
    $("#calc").innerHTML = `
      <div><span class="l">${consig ? "Comisión" : "Compra"}</span><span class="v">${money(consig ? n(editando.comision) : c.compra)}</span></div>
      <div><span class="l">Gastado en arreglos</span><span class="v">${money(c.gastado)}</span></div>
      <div><span class="l">Falta gastar</span><span class="v" style="color:var(--warn)">${money(c.falta)}</span></div>
      <div class="big"><span class="l">${c.vendido ? "Ganancia" : "Ganancia estimada"}</span><span class="v">${g == null ? "—" : money(g)}</span></div>`;
  }
  form.addEventListener("input", (e) => { if (!e.target.closest(".trab")) actualizarFicha(); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    leerForm();
    if (!editando.marca || !editando.modelo) { toast("Poné al menos marca y modelo"); return; }
    editando.trabajos = editando.trabajos.filter((t) => t.desc || t.monto);
    if (await guardarAuto(editando)) { cerrar(); render(); toast("Guardado"); }
  });
  $("#borrarBtn").addEventListener("click", async () => {
    const btn = $("#borrarBtn");
    if (!editando) return;
    if (!btn.dataset.ok) { btn.dataset.ok = "1"; btn.textContent = "¿Seguro? Tocá de nuevo"; setTimeout(() => { delete btn.dataset.ok; btn.textContent = "Borrar"; }, 3000); return; }
    delete btn.dataset.ok; btn.textContent = "Borrar";
    if (await borrarAuto(editando.id)) { cerrar(); render(); toast("Borrado"); }
  });

  /* ---------- Exportar a Excel (CSV) ---------- */
  $("#exportBtn").addEventListener("click", () => {
    const head = ["Marca", "Modelo", "Versión", "Año", "Km", "Patente", "Tipo", "Estado", "Ingreso", "Compra", "Arreglos hechos", "Falta gastar", "Precio publicado", "Precio venta", "Comisión", "Fecha venta", "Ganancia", "Días"];
    const rows = filtrados().map((a) => {
      const c = calc(a);
      return [a.marca, a.modelo, a.version, a.anio, a.km, a.patente, a.tipo === "consignacion" ? "Consignación" : "Compra", ESTADOS[a.estado], a.fecha_ingreso, c.compra, c.gastado, c.falta, a.precio_publicado, a.precio_venta, a.comision, a.fecha_venta, c.ganancia ?? "", c.dias];
    });
    const csv = "﻿" + [head, ...rows].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `ch-motors-autos-${today()}.csv`;
    link.click();
  });

  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); }

  /* ---------- Autos de ejemplo (solo demo) ---------- */
  function ejemplo() {
    const h = new Date();
    const d = (meses, dia) => { const x = new Date(h.getFullYear(), h.getMonth() - meses, dia); return x.toISOString().slice(0, 10); };
    const t = (desc, monto, hecho, fecha) => ({ id: uid(), desc, monto, hecho, fecha: hecho ? fecha : "" });
    return [
      { id: uid(), marca: "Mercedes-Benz", modelo: "G63 AMG", version: "4.0 V8", anio: 2021, km: 28000, patente: "AE 123 CH", color: "Negro", tipo: "compra", estado: "venta", fecha_ingreso: d(1, 3), precio_compra: 168000, proveedor: "Particular", precio_publicado: 189000, trabajos: [t("Service oficial", 1400, true, d(1, 6)), t("Pulido y tratamiento cerámico", 900, true, d(1, 9)), t("Cubiertas nuevas", 2600, false)], notas: "Papeles al día. Ojo: vence VTV en marzo." },
      { id: uid(), marca: "Chevrolet", modelo: "Corvette", version: "Stingray Z51", anio: 2020, km: 14500, patente: "AD 456 CV", color: "Rojo", tipo: "consignacion", estado: "venta", fecha_ingreso: d(0, 2), dueno: "Martín R.", dueno_tel: "11 5555-0000", comision: 4500, precio_publicado: 98000, trabajos: [t("Lavado de motor y detailing", 350, true, d(0, 4))], notas: "Dueño acepta ofertas desde US$ 94.000." },
      { id: uid(), marca: "BMW", modelo: "430i", version: "Coupé M Sport", anio: 2022, km: 21000, patente: "AF 789 BM", color: "Blanco", tipo: "compra", estado: "preparacion", fecha_ingreso: d(0, 5), precio_compra: 52000, proveedor: "Agencia Norte", precio_publicado: 61500, trabajos: [t("Service", 650, true, d(0, 7)), t("Pintura paragolpe delantero", 800, false), t("Cambio de pastillas", 420, false), t("Fotos y video profesional", 150, false)] },
      { id: uid(), marca: "Porsche", modelo: "Macan", version: "S", anio: 2019, km: 46000, patente: "AC 321 PO", color: "Gris", tipo: "compra", estado: "vendido", fecha_ingreso: d(1, 18), precio_compra: 71000, precio_publicado: 82000, precio_venta: 80500, fecha_venta: d(0, 8), comprador: "Lucía G.", trabajos: [t("Service + frenos", 1900, true, d(1, 20)), t("Detailing", 400, true, d(1, 21))] },
      { id: uid(), marca: "Audi", modelo: "RS3", version: "Sportback", anio: 2021, km: 19000, patente: "AE 654 RS", color: "Azul", tipo: "compra", estado: "vendido", fecha_ingreso: d(3, 2), precio_compra: 58000, precio_publicado: 67000, precio_venta: 66000, fecha_venta: d(2, 10), trabajos: [t("Service", 700, true, d(3, 4)), t("Llantas reparadas", 550, true, d(3, 8))] },
      { id: uid(), marca: "Land Rover", modelo: "Range Rover Sport", version: "HSE", anio: 2020, km: 38000, patente: "AD 987 RR", color: "Negro", tipo: "consignacion", estado: "vendido", fecha_ingreso: d(2, 1), dueno: "Diego P.", comision: 5000, precio_publicado: 92000, precio_venta: 90000, fecha_venta: d(1, 12), trabajos: [t("Detailing completo", 450, true, d(2, 3))] },
      { id: uid(), marca: "Mercedes-Benz", modelo: "C300", version: "AMG Line", anio: 2022, km: 12000, patente: "AF 147 MB", color: "Gris", tipo: "compra", estado: "vendido", fecha_ingreso: d(5, 5), precio_compra: 46000, precio_publicado: 53000, precio_venta: 52000, fecha_venta: d(4, 2), trabajos: [t("Service", 600, true, d(5, 7))] },
      { id: uid(), marca: "Toyota", modelo: "Hilux GR-S", version: "4x4 AT", anio: 2023, km: 9000, patente: "AG 258 TY", color: "Blanco", tipo: "compra", estado: "reservado", fecha_ingreso: d(0, 1), precio_compra: 49000, precio_publicado: 55000, trabajos: [t("Lámina de seguridad", 300, true, d(0, 3))], notas: "Seña de US$ 2.000 recibida. Entrega la semana que viene." }
    ];
  }

  init();
})();
