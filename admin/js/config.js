// Conexión a la base de datos (Supabase).
// Mientras estos dos valores estén vacíos, el panel funciona en MODO DEMO:
// muestra autos de ejemplo y guarda los cambios solo en este navegador.
// Cuando se cree la cuenta de Supabase, se pegan acá y queda todo guardado en la nube.
window.CH_ADMIN = {
  supabaseUrl: "https://jgjnjywurhpkxwnsxtwa.supabase.co",
  supabaseAnonKey: "sb_publishable_dIbVPSUBfkIFbqk9jVuLKw_iUOxJDUQ", // clave pública: sin login no deja ver nada
  // Usuarios: en el login alcanza con poner "marcos"; el panel lo completa como marcos@chmotors.test
  dominioUsuarios: "chmotors.test",
  // Nombre con el que saluda el panel a cada usuario
  nombres: { marcos: "Marcos", matias: "Matías" },
  moneda: "USD"
};
