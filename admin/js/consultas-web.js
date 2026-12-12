/* Guarda cada consulta del formulario "Cotizá tu auto" en el panel de CH (tabla consultas de Supabase).
   La página pública lo incluye así, después de admin/js/config.js:
     <script src="admin/js/config.js"></script>
     <script src="admin/js/consultas-web.js"></script>
   Se dispara cuando se envía el formulario (.quote-form) y tiene marca y modelo. No frena a WhatsApp si falla. */
(function () {
  "use strict";
  var CFG = window.CH_ADMIN || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return;
  var enviado = "";
  function guardar() {
    var form = document.querySelector(".quote-form");
    if (!form) return;
    var f = {};
    new FormData(form).forEach(function (v, k) { f[k] = String(v).trim().slice(0, 200); });
    if (!f.marca || !f.modelo) return; // igual que la validación de la página: sin marca y modelo no se manda
    var datos = {
      tipo: ["vender", "consignar", "comprar"].indexOf(f.tipo) >= 0 ? f.tipo : "vender",
      marca: f.marca || null, modelo: f.modelo || null, anio: f.anio || null, km: f.km || null,
      nombre: f.nombre || null, telefono: f.telefono || f.whatsapp || null
    };
    var clave = JSON.stringify(datos);
    if (clave === enviado) return; // evita duplicados por doble click
    enviado = clave;
    fetch(CFG.supabaseUrl + "/rest/v1/consultas", {
      method: "POST", keepalive: true,
      headers: { apikey: CFG.supabaseAnonKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: clave
    }).catch(function () {});
  }
  document.addEventListener("submit", function (e) {
    if (e.target.matches && e.target.matches(".quote-form")) guardar();
  }, true);
})();
