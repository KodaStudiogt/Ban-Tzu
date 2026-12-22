# Roadmap / pendientes

- [ ] Migrar base de datos (ver MIGRACION-BASE-DE-DATOS.md).
- [ ] Hosting propio (el artifact de claude.ai no permite conexión a backend).
- [ ] Datos reales: productos, fotos/modelos, precios, medidas de Bán-Tzu.
- [x] Roles por sección: ventas, taller, bodega y finanzas (22 dic 2026).
- [x] ERP: cotizaciones, cobros, materiales, entregas, reportes y alertas (22 dic 2026; falta aplicar la migración en Supabase, ver `por-hacer.md`).
- [ ] Pasarela de pago / método de cobro.
- [x] ERP básico en el panel: inventario con movimientos, gastos, resumen de utilidad (12 dic 2026, Supabase).
- [ ] Integración con POS (descuenta de inventario desde las máquinas).
- [ ] Corregir sillas del comedor al cambiar medida.
- [ ] Verificar visibilidad del texto en login en el dispositivo del cliente (se forzó color de input; confirmar).
- [ ] Eliminar cuentas y datos de demo antes de producción.
- [ ] Completar los datos de la Política de privacidad (razón social, NIT, dirección, correo) y pedir revisión legal.
- [ ] Al migrar la base de datos: añadir el dominio del backend a `connect-src` en la CSP y actualizar la sección de almacenamiento de la política.
- [ ] Recuperación de contraseña por correo (requiere backend).
