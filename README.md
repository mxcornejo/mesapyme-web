# MesaPyme · Portal web

Interfaz web de MesaPyme para registrar y consultar solicitudes de soporte.

## Ejecución y alcance actual

Requiere Node.js 22.12 o superior: `npm ci`, `npm test` y `npm run dev`. El portal es una demostración local con datos ficticios guardados en el navegador. Permite registrar y avanzar solicitudes, clasificar prioridad, agregar comentarios, filtrar la lista y descargar un CSV de los resultados filtrados.

En el detalle, el administrador clasifica y asigna (impacto × urgencia). El técnico asignado inicia la atención, pide antecedentes, registra actividades y resuelve; quien registró la solicitud confirma la solución o la reabre con un motivo. El plazo de resolución siempre corre desde la creación de la solicitud.

Para administración, incluye un resumen con indicadores (activos, vencidos y tiempo medio de resolución), la gestión de categorías, políticas de plazo versionadas por prioridad y alertas de plazos vencidos con registro de seguimiento.

El acceso es simulado: se elige el rol (Solicitante, Técnico o Administrador) y no hay conexión con Microsoft Entra ID. Cada rol usa una identidad ficticia (el solicitante es «Ana Pérez»). Los permisos por rol solo controlan la interfaz, los comentarios usan la identidad simulada y no hay persistencia compartida. El prototipo no está integrado con las API ni con Oracle.

Las solicitudes guardadas por la versión anterior se conservan. Como no registraban solicitante, se pueden consultar desde el rol Administrador; no se asignan automáticamente a una persona. Los ejemplos solo se cargan cuando no existen solicitudes guardadas.

El solicitante puede editar la descripción y cancelar con motivo antes de iniciar la atención. Cada técnico ve su propia bandeja. En el panel administrativo los vencimientos se revisan cada 30 segundos mientras está abierto. Tras una reapertura se exige un nuevo seguimiento si el plazo está vencido.

## Pantallas

| Pantalla | Ruta | Rol |
|---|---|---|
| Acceso | `#/acceso` | Sin sesión |
| Mis asignaciones | `#/` | Técnico seleccionado |
| Solicitudes (todas) | `#/` | Administrador |
| Mis solicitudes | `#/mis-solicitudes` (o `#/`) | Solicitante: solo los casos que registró |
| Nueva solicitud | `#/nueva` | Solicitante |
| Detalle de solicitud | `#/solicitud/{id}` | Todos |
| Resumen de soporte | `#/resumen` | Administrador |
| Categorías y plazos | `#/categorias` | Administrador |
| Alertas y seguimiento | `#/alertas` | Administrador |
