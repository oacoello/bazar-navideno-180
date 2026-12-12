# Guía de Configuración — Bazar Navideño

Esta guía te explica paso a paso cómo conectar tu **Google Sheet**, subir las fotos a **Google Drive**, agregar tu **logo** y publicar la tienda gratis en **Vercel**.

---

## 1. Agrega tu logo
1. Copia la imagen de tu logo en la carpeta `public/` del proyecto con el nombre **`logo.png`** (`public/logo.png`).
2. La tienda lo detectará automáticamente y lo mostrará arriba a la izquierda.

---

## 2. Sube las fotos de tus ~100 productos a Google Drive
1. En tu **Google Drive**, crea una carpeta llamada **`Fotos Bazar Navideño`**.
2. Haz clic derecho sobre esa carpeta → **Compartir** → en *Acceso general* cámbialo a **"Cualquier persona con el enlace"** (rol: **Lector**).
   - *Importante:* Esto permite que la página web muestre las fotos de tus productos sin pedir inicio de sesión a tus clientes.
3. Sube las fotos de cada producto adentro de esa carpeta (puedes subir varias por artículo).
4. Para cada foto, haz clic derecho → **Compartir** → **Copiar enlace**.
   - Se verá algo así: `https://drive.google.com/file/d/1AbCDefG.../view?usp=sharing`
   - Pega los enlaces de todas las fotos de ese producto en la columna **`Fotos`** de tu Google Sheet **separados por coma** (ejemplo: `enlace1, enlace2, enlace3`). La web los convierte automáticamente para mostrarlos rápido.

---

## 3. Configura tu Google Sheet y el Script de Ventas
1. Crea un nuevo **Google Sheet** en tu cuenta de Google (por ejemplo, llámalo `Bazar Navideño 2026`).
2. En el menú superior ve a **Extensiones → Apps Script**.
3. Borra el código de ejemplo que aparece y pega todo el contenido del archivo `google-apps-script/Code.gs` de este proyecto.
4. Haz clic en el ícono de **Guardar** (💾).
5. Vuelve a tu Google Sheet y **recarga la página** (F5).
6. Verás un nuevo menú arriba llamado **`🎄 Bazar Navideño`**. Haz clic en **`Inicializar hojas (Productos y Ventas)`**.
   - Google te pedirá permisos la primera vez: haz clic en *Continuar → Configuración avanzada → Ir a Proyecto sin título (no seguro) → Permitir*.
   - Esto creará automáticamente las pestañas **`Productos`** y **`Ventas`** con sus columnas y listas desplegables listas.

### Publicar el Apps Script como API (Aplicación web)
1. Vuelve a la pestaña de **Apps Script**.
2. Haz clic en el botón azul **Implementar → Nueva implementación**.
3. En **Tipo**, selecciona **Aplicación web**.
4. Configura así:
   - **Descripción:** `API Bazar Navideño`
   - **Ejecutar como:** **Yo** (tu correo de Google)
   - **Quién tiene acceso:** **Cualquier persona** *(muy importante para que tus clientes puedan ver el catálogo y subir comprobantes)*
5. Haz clic en **Implementar** y **copia la URL de la aplicación web** (termina en `/exec`).

---

## 4. Publicar la tienda en Vercel (Gratis)
1. Sube la carpeta `bazar-navideno` a un repositorio de **GitHub** (puede ser privado) o usa Vercel CLI.
2. Entra a [vercel.com](https://vercel.com), haz clic en **Add New → Project** e importa tu repositorio.
3. Antes de darle a Deploy, abre la sección **Environment Variables** y agrega:
   - **Name:** `VITE_APPS_SCRIPT_URL`
   - **Value:** *(pega aquí la URL `/exec` que copiaste de Apps Script)*
4. Haz clic en **Deploy**. En ~1 minuto tendrás tu enlace `https://tu-bazar.vercel.app` listo para compartir por WhatsApp e Instagram.

---

## 5. Cómo administrar inventario y ventas en diciembre
- **Para ocultar un artículo vendido o agotado:**
  - Cuando un cliente sube un comprobante, el sistema cambia automáticamente ese producto a **`Reservado`** en la pestaña `Productos`, así desaparece al instante del frente de la página.
  - Si vendes algo en persona o por otro medio, simplemente cambia su columna `Estado` a **`Agotado`** en el Google Sheet.
- **Dónde quedan los comprobantes:**
  - Cada vez que alguien compra, aparece una nueva fila en la pestaña **`Ventas`** con la fecha, nombre, teléfono/WhatsApp, cuenta BAC elegida, artículos, total en Lempiras (`L`) y el **enlace directo a la captura del comprobante** (guardada automáticamente en tu Drive dentro de la carpeta privada `Comprobantes Bazar Navideño`).
- **Si un comprobante resulta falso o no se completó el pago:**
  - Cambia el `Estado Pago` a `Rechazado` en la pestaña `Ventas` y vuelve a poner el artículo como **`Disponible`** en la pestaña `Productos` para que reaparezca en la tienda.
