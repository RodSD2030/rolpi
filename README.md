# Rolpi · Red de especialistas

App de OLPROS para la red de especialistas: cada marca se registra, OLPROS la aprueba y recibe su link personal.

## Qué hay hasta ahora (paso 1)

- Cuentas con correo y contraseña.
- Registro de la marca en 5 pasos guiado por Rolpi: datos, servicios, precios, portafolio y redes, testimonios.
- Aprobación de OLPROS: una marca nueva queda "En revisión" y solo aparece como aprobada cuando un administrador la aprueba. También se le pueden pedir cambios con una nota.
- Se instala desde el navegador ("Agregar a pantalla de inicio").

Falta: el diagnóstico para clientes, el resto de la app del especialista y el widget para el sitio de Wix.

## Configurar Supabase (una sola vez)

1. En Supabase abre **SQL Editor**, pega el contenido de `supabase/schema.sql` y presiona **Run**.
2. La persona de OLPROS que va a aprobar marcas crea su cuenta en la app.
3. En el SQL Editor corre esto con su correo:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo@olpros.com.mx'
   on conflict do nothing;
   ```

El archivo `.env` trae la dirección del proyecto y la llave pública. Nunca guardes aquí la contraseña de la base ni la llave `service_role` / secreta.

## Publicar en Netlify

Importa este repositorio en Netlify. `netlify.toml` ya trae el comando de build (`npm run build`) y la carpeta a publicar (`dist`).

## Probar en tu computadora

```
npm install
npm run dev
```

Agrega `?demo` al final de la dirección para el modo demo: no toca la base, todo se guarda en el navegador. En modo demo, una cuenta con correo `@olpros.` entra como administrador.

## Paso 2: link de diagnóstico para clientes
1. En Supabase, SQL Editor, pega `supabase/paso2.sql` y presiona Run (crea la tabla `leads` y la función que guarda solicitudes).
2. El link `https://<tu-sitio>/r/<marca>` abre el diagnóstico sin necesidad de cuenta. Las solicitudes aparecen en el panel de la marca y en "Ver clientes" de OLPROS.

## Paso 3: avisos por correo
1. Cuenta en resend.com y una API key. En Netlify (Site configuration → Environment variables) agrega `RESEND_API_KEY` y `NOTIFY_SECRET` (una frase larga que tú inventes). Vuelve a publicar el sitio.
2. En Supabase, SQL Editor, corre `supabase/paso3-avisos.sql` cambiando `PON_AQUI_EL_SECRETO` por esa misma frase.
3. Con el correo de prueba de Resend solo se puede mandar al correo con el que abriste la cuenta. Para mandar a más personas, verifica el dominio de OLPROS en Resend y agrega `AVISOS_FROM` (por ejemplo `Rolpi <avisos@olpros.com.mx>`).

## Paso 4: protección contra spam
En Supabase, SQL Editor, corre `supabase/paso4-spam.sql`. Límite: 3 solicitudes por teléfono por hora y 120 en total por hora. El formulario además trae un campo escondido y un tiempo mínimo para frenar robots.

## Paso 5: seguimiento de clientes y estadísticas
En Supabase, SQL Editor, corre `supabase/paso5-seguimiento-estadisticas.sql`. Cada marca puede marcar a sus clientes como Nuevo, Contactado, Ganado o Perdido (después corre `paso8-estados-clientes.sql`). Los administradores ven en "Estadísticas" cuántas personas abren, inician y terminan el diagnóstico y cuántas dejan sus datos.

## Paso 6 · Avisos al celular y cara de Rolpi

- Rolpi cambia de cara en la pantalla de inicio según cuánto llevan esperando los clientes sin contactar (y, para OLPROS, las marcas por revisar): contento → atento → pensativo → preocupado → triste (`src/lib/mood.js`).
- Avisos push: botón "Activar avisos en este aparato" en la pantalla de inicio. En iPhone solo funcionan si la app está agregada a la pantalla de inicio.
- Netlify, variables de entorno nuevas: `VAPID_PRIVATE_KEY` (llave privada) y opcional `VAPID_SUBJECT` (`mailto:rodrigo@olpros.com.mx`). `NOTIFY_SECRET` es la misma del paso 3. La llave pública va en `.env` (`VITE_VAPID_PUBLIC_KEY`).
- Supabase: correr `supabase/paso6-notificaciones.sql` (cambiar `PON_AQUI_EL_SECRETO` por `NOTIFY_SECRET`) y activar la extensión `pg_cron` (Database → Extensions) para los recordatorios cada hora (9 a 20 h, hora CDMX, máximo uno cada 11 horas por persona).

## Paso 7: puertas, pie de foto y testimonios por tipo

Corre `supabase/paso7-puertas.sql` una vez en Supabase (SQL Editor). Agrega las columnas `doors` (hasta 3 servicios por marca) y `portfolio_notes` (pie de foto). Si todavía no se corre, la app guarda el perfil sin esas columnas y sigue funcionando.

## Paso 9: estado por marca

Corre `supabase/paso9-estado-por-marca.sql` una vez. Cada marca lleva su propio estado de cada cliente (quien recibe al cliente y quien compartió el link ya no se pisan el estado).

## Paso 10: WhatsApp privado de cada marca

Corre `supabase/paso10-whatsapp-privado.sql` una vez. El registro pide el WhatsApp de la marca y lo guarda en una tabla privada (solo la marca y OLPROS lo ven). Hasta correrlo, el registro funciona pero el número no se guarda.
