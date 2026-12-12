# Panel de control de CH MOTORS (`/admin`)

Página privada para llevar el control de cada auto: compra, arreglos hechos y pendientes, gastos, venta y ganancia.

- **Sin configurar** funciona en *modo demo*: autos de ejemplo guardados solo en el navegador.
- **Para usarlo de verdad** (gratis, con Supabase):
  1. Crear cuenta en supabase.com y un proyecto nuevo.
  2. En *SQL Editor*, pegar y correr `supabase/schema.sql`.
  3. En *Authentication > Providers > Email*, desactivar "Allow new users to sign up".
  4. En *Authentication > Users > Add user*, crear el usuario de cada persona de CH.
  5. Copiar *Project URL* y la clave *anon public* (Settings > API) en `js/config.js`.

Los datos quedan protegidos: la base no deja leer ni escribir nada sin iniciar sesión.
