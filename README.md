# frt-cajaregistradora-main

Web de la caja registradora del Grupo Scout Los Descalzos: React + Vite, pensada para móvil y tablet. Se publica en GitHub Pages y habla con la API de [ms-cajaregistradora-back](https://github.com/gslosdescalzos/ms-cajaregistradora-back).

## Pantallas

- **Entrar**: usuario y contraseña. Es la página principal.
- **Caja**: lo que hay en caja, el resultado del evento y los pagos aparte, y tres botones grandes: venta de tickets, compra de materiales y pago aparte. Al vender tickets tocas lo que pide el cliente en la carta, agrupada por secciones (o sumas un importe libre con los botones de los tickets: 0,50, 1, 2, 5 y 10 €), y te dice el total, qué tickets entregar y el cambio.
- **Movimientos**: todo lo apuntado, filtrable, con opción de anular.
- **Cuentas**: el resumen para consultar en cualquier momento y el cierre de caja con el recuento y el descuadre. Exporta a CSV e imprime.
- **Eventos**: una caja por evento (zambomba, feria…).
- **Ajustes**: la carta del evento (productos con sección y precio, orden, ocultar, copiar de otro evento), datos del evento (incluidos los valores de los tickets), tu contraseña y, si eres administrador, los usuarios.

## En local

```bash
npm install
cp .env.example .env.local   # VITE_API_URL=http://localhost:8080
npm run dev                  # http://localhost:5173 (también desde la tablet en tu wifi: http://IP-de-tu-PC:5173)
```

Para probarlo desde otro dispositivo de tu red, la API tiene que escuchar en la red (`API_BIND=0.0.0.0`) y su `ALLOWED_ORIGINS` tiene que incluir `http://IP-de-tu-PC:5173`.

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` compila y publica en cada push a `main`. Una sola vez:

1. Settings → Pages → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → **Variables** → `API_URL` = la URL pública de la API, sin barra final (p. ej. `https://caja-api.gslosdescalzos.com`).
3. En la API, añade el origen de la web a `ALLOWED_ORIGINS` (`https://gslosdescalzos.github.io`).

La web quedará en `https://gslosdescalzos.github.io/frt-cajaregistradora-main/`. Usa rutas con `#`, así que funciona en cualquier subruta sin configuración extra. En el móvil se puede "Añadir a pantalla de inicio".
