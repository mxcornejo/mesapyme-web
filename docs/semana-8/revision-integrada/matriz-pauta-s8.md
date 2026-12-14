# Matriz de avance frente a la pauta de la Sumativa 2

Revisión: 14 de diciembre de 2026. Los estados expresan la evidencia disponible, no una calificación docente.

| Criterio de la pauta | Evidencia disponible | Brecha pendiente |
|---|---|---|
| Pruebas funcionales manuales y/o automatizadas con registro claro | Recorridos con tres roles, casos #2, #21, #22 y #23, filtros, CSV y bitácora; 22 pruebas Java locales y 23 pruebas web (17 de modelo y 6 de autenticación y permisos). | 44 fichas conformes para los escenarios documentados; verificar accesos para la entrega. |
| Gravedad e impacto de fallas | `registro-defectos-integrado.md` separa las fallas observadas, su estado y las observaciones sin causa confirmada. | Reproducir y clasificar cualquier nuevo hallazgo; evaluar el 401 en Chrome normal. |
| Correcciones y regresión | Cancelación comprobada en incógnito. Acceso administrativo recuperado en Chrome. Estados incorrectos rechazados en pruebas locales. | Repetir desde un perfil limpio y verificar la recuperación en el perfil afectado. |
| Rendimiento, recursos y eficiencia | CP-43 en el portal integrado con 20 solicitudes y 20 cambios de filtro. Media de 162,85 ms y p95 de 381 ms. | También hay una serie de recargas autenticadas y muestras de recursos coincidentes. No se midió concurrencia ni capacidad máxima. |
| Funcionalidades desplegadas, microservicios y acceso en nube | Portal HTTPS, sesiones con tres roles y recorrido integrado. | Cuatro contenedores activos y acceso administrativo comprobado. Falta repetir el recorrido completo tras el despliegue. |
| Documentos actualizados y disponibles en repositorio | Informe y siete documentos publicados en develop del portal, en docs/semana-8. | Confirmar acceso del docente y anexar el enlace a la grabación funcional. |

## Entrega y restricciones

El formato solicita enlace del proyecto, enlace de acceso, funciones disponibles y documentos actualizados. Las seis pruebas de autorización AUT1–AUT6 están dentro de las 44 fichas, no son seis casos adicionales. El escenario CP-43 exige 20 solicitudes y 20 mediciones; se ejecutó con p95 de 381 ms. La grabación y publicación deben realizarse cuando el contenido y los resultados se encuentren verificados.

Se verificó la publicación en develop de los cinco repositorios. La publicación del código y la disponibilidad del portal son comprobaciones distintas. El 14 de diciembre se observó el acceso administrativo con Microsoft, 16 solicitudes abiertas y una alerta pendiente. El caso 23 conservó el reconocimiento anterior tras la reapertura. Esta observación no identifica la imagen de Docker que atendió la solicitud.

## Regresión administrativa del 14 de diciembre tras el despliegue

En Chrome, el resumen de Administración mostró 20 casos, 16 activos, uno vencido activo y un tiempo medio de 0,2 h. La primera página contiene diez filas. Se usó el contador global para medir el filtrado y se descartó la comprobación preliminar que solo contaba filas visibles.

- CP-43. En 20 alternancias entre Cerrada y Todos, el contador mostró 3 y 20 respectivamente en cada ciclo. Desde la selección hasta la lectura del indicador se midieron 36,3 ms de media, p95 de 53 ms por rango más próximo y máximo de 69 ms. La serie [CP-43-posdespliegue.csv](CP-43-posdespliegue.csv) incluye el tiempo de automatización. No mide el primer renderizado, la consulta a Oracle ni el repintado completo. No se atribuye una mejora frente a la serie previa porque el punto final de medición puede diferir.
- CP-28. Cerrada, Crítica y el técnico de prueba devolvieron solo el caso 21.
- CP-31. Cambiar el estado a Cancelada conservando prioridad y responsable produjo cero coincidencias y tiempo medio sin valor. Al limpiar los filtros volvieron los 20 casos.
- CP-29. Se pulsó Exportar CSV para el caso 21. La descarga no pudo verificarse en esta repetición. La evidencia anterior se conserva por separado.

## Validación adicional, 14 de diciembre a las 12:16

- CP-29: la descarga se verificó. El CSV recién descargado contenía un encabezado de siete columnas y solo el caso ficticio #21, coincidente con el filtro.
- Recursos: 60/60 respuestas HTTP 200 durante 62 s a la portada pública y seis muestras de CPU/memoria de los cuatro contenedores. Falta medir carga autenticada sostenida.
- [Bitácora y metodología](regresion-2026-12-14-1216.md) · [Respuestas](respuesta-publica-2026-12-14-1216.csv) · [Recursos](recursos-ec2-2026-12-14-1216.csv)

- CP-03 conforme en EC2: tras cerrar sesión como técnico, reabrir y recargar la URL del caso ficticio #23 mostró solo la pantalla de acceso.

- [Regresión de controles por rol](regresion-permisos-2026-12-14.md): CP-10/17/22 parciales por evidencia visual en EC2; CP-16 bloqueado con un único técnico elegible.

- [QA local integrada: políticas y eventos](qa-integrada-local-2026-12-14/README.md): CP-33, CP-35, CP-37, CP-38 y CP-42 verificados con código real y datos ficticios en H2; no se cuentan como conformes en nube.

- [QA local de permisos y acceso](qa-integrada-local-2026-12-14/resultados-roles.log): CP-02, CP-10–12, CP-16–17, CP-22, CP-24 y CP-34 con evidencia local. Total: 29 conformes y 15 parciales. Las parciales requieren validación adicional, no equivalen a aprobadas en nube.

- [Rendimiento autenticado y recursos](rendimiento-autenticado-2026-12-14.md): 20/20 recargas, p95 1.855 ms al caso visible y tres muestras coincidentes de recursos de los cuatro contenedores. No mide concurrencia ni capacidad máxima.

- [CP-11 / AUT1 conforme en EC2](cp-11-aislamiento-2026-12-14.md): dos solicitantes reales accedieron a sus respectivos casos ficticios #23 y #61 y no pudieron abrir el caso de la otra cuenta.

- [Rechazos del servidor en EC2](rechazos-servidor-2026-12-14.md): CP-10, CP-12, CP-17, CP-22 y CP-24 conformes. Se verificó que los dos casos ficticios permanecieran intactos tras cada rechazo.

- [CP-02 conforme](cp-02-credencial-2026-12-14.md): Microsoft rechazó un intento con credencial ficticia y no se obtuvo acceso al caso propio en la sesión de prueba.

- [CP-16 conforme en EC2](cp-16-reasignacion-2026-12-14.md): en #62 se verificó el traspaso entre bandejas y el historial. Rol temporal restaurado y caso ficticio cerrado.

- [Regresión de eventos con Oracle](eventos-oracle-2026-12-14.md): CP-35, CP-37 y CP-42 verificados mediante la lógica desplegada, sobre un caso ficticio acotado. Rollback comprobado. No se simularon fallas en el servicio de demostración.

- [Regresión de media, plazos y permisos](plazos-media-permisos-2026-12-14.md): CP-30, CP-33 y CP-34 conformes en escenarios controlados de cierre, con evidencia y límites explícitos.

- [CP-38 conforme: recuperación controlada contra Oracle](cp-38-reintento-oracle-2026-12-14.md), con rollback verificado en ambos servicios. **Cierre de matriz: 44 de 44 fichas conformes en los escenarios documentados.** No equivale a entregar la Sumativa 2 ni a cerrar el 401 intermitente.

- [CP-38 en H2](CP38-local/resultado.log). Tras el reintento y la entrega duplicada se contó una sola alerta. La espera real se midió en Oracle.
