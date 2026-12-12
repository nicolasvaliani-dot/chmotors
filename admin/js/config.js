// Conexión a la base de datos (Supabase).
// Mientras estos dos valores estén vacíos, el panel funciona en MODO DEMO:
// muestra autos de ejemplo y guarda los cambios solo en este navegador.
// Cuando se cree la cuenta de Supabase, se pegan acá y queda todo guardado en la nube.
window.CH_ADMIN = {
  supabaseUrl: "",      // ej: "https://xxxx.supabase.co"
  supabaseAnonKey: "",  // la clave "anon public" (es pública, la seguridad la da el login)
  moneda: "USD"
};
