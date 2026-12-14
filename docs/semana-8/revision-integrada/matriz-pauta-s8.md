# Matriz de avance frente a la pauta de la Sumativa 2

Revisión: 14 de diciembre de 2026. Los estados expresan la evidencia disponible, no una calificación docente.

| Criterio de la pauta | Evidencia disponible | Brecha pendiente |
|---|---|---|
| Pruebas funcionales manuales y/o automatizadas con registro claro | Recorridos con tres roles, casos #2, #21, #22 y #23, filtros, CSV y bitácora; 22 pruebas Java locales y 23 pruebas web (17 de modelo y 6 de autenticación y permisos). | Completar fichas originales y evidencias. Las pruebas locales no sustituyen pruebas con Oracle y sesiones reales. |
| Gravedad e impacto de fallas | `registro-defectos-integrado.md` separa las fallas observadas, su estado y las observaciones sin causa confirmada. | Reproducir y clasificar cualquier nuevo hallazgo; evaluar el 401 en Chrome normal. |
| Correcciones y regresión | Cancelación comprobada en incógnito. Acceso administrativo recuperado en Chrome. Estados incorrectos rechazados en pruebas locales. | Repetir desde un perfil limpio y verificar la recuperación en el perfil afectado. |
| Rendimiento, recursos y eficiencia | CP-43 en el portal integrado con 20 solicitudes y 20 cambios de filtro. Media de 162,85 ms y p95 de 381 ms. | CPU y memoria de arranque registradas en el informe. Falta correlacionarlas con una nueva serie bajo carga. |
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
