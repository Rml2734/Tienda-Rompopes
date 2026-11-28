# Tienda Rompopes · Tienda Online

Tienda web de **Rompopes Don Nino**: catálogo, carrito, pago con tarjeta (Stripe) o contra entrega, seguimiento de pedidos, reseñas de clientes y formulario de contacto.

## Tecnologías
HTML · CSS · JavaScript · Vite · Stripe.js

## Funciones
- Catálogo de productos y carrito (se guarda en el navegador)
- Checkout con tarjeta (Stripe) o pago contra entrega
- Correo de confirmación del pedido
- Seguimiento del pedido con número de pedido + correo
- Reseñas de clientes y newsletter

## Repositorios relacionados
- [Tienda-Rompopes-backend](https://github.com/Rml2734/Tienda-Rompopes-backend) (API, necesaria)
- [Tienda-Rompopes-Admin](https://github.com/Rml2734/Tienda-Rompopes-Admin) (panel de administración)

## Instalación
```bash
npm install
cp .env.example .env.development   # completa VITE_API_URL y la clave PÚBLICA de Stripe
npm run dev
npm run build                       # genera dist/ para publicar
```

## Variables de entorno
| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del backend (ej. `http://localhost:3001`) |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Clave pública de Stripe (`pk_...`) |

## Seguridad
- Los precios los calcula el backend: modificar el carrito en el navegador no cambia lo que se cobra.
- El seguimiento de pedidos valida el correo en el servidor.
- Los textos de clientes (reseñas, nombres) se escapan antes de mostrarse.
