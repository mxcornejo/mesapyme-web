# MesaPyme · Portal web

Interfaz web de MesaPyme para registrar y consultar solicitudes de soporte.

## Ejecución y alcance actual

Requiere Node.js 22.12 o superior: `npm ci`, `npm test` y `npm run dev`. El portal es una demostración local con datos ficticios guardados en el navegador. Permite registrar y avanzar solicitudes, clasificar prioridad, agregar comentarios, filtrar la lista y descargar un CSV de los resultados filtrados.

En el detalle, el administrador clasifica y asigna (impacto × urgencia), inicia la atención, pide antecedentes, registra actividades y resuelve; quien registró la solicitud confirma la solución o la reabre con un motivo. El plazo de resolución siempre corre desde la creación de la solicitud.

Para administración, incluye un resumen con indicadores (activos, vencidos y tiempo medio de resolución), la gestión de categorías, políticas de plazo versionadas por prioridad y alertas de plazos vencidos con registro de seguimiento.

El acceso es simulado: se elige el rol (Solicitante o Administrador) y no hay conexión con Auth0. Cada rol usa una identidad ficticia (el solicitante es «Ana Pérez»). Los permisos por rol solo controlan la interfaz, la identidad escrita en comentarios no está verificada y no hay persistencia compartida. El prototipo no está integrado con las API ni con Oracle.

Las solicitudes guardadas por la versión anterior se conservan. Como no registraban solicitante, se pueden consultar desde el rol Administrador; no se asignan automáticamente a una persona. Los ejemplos solo se cargan cuando no existen solicitudes guardadas.

## Pantallas

| Pantalla | Ruta | Rol |
|---|---|---|
| Acceso | `#/acceso` | Sin sesión |
| Solicitudes (todas) | `#/` | Administrador |
| Mis solicitudes | `#/mis-solicitudes` (o `#/`) | Solicitante: solo los casos que registró |
| Nueva solicitud | `#/nueva` | Todos |
| Detalle de solicitud | `#/solicitud/{id}` | Todos |
| Resumen de soporte | `#/resumen` | Administrador |
| Categorías y plazos | `#/categorias` | Administrador |
| Alertas y seguimiento | `#/alertas` | Administrador |
