# Rechazos de edición, comentarios, asignación y resolución en EC2
14 de diciembre de 2026, 13:03 Santiago. Cinco escenarios en el microservicio de Solicitudes desplegado, con Oracle y dos cuentas reales previamente verificadas en el portal; se probaron únicamente los casos ficticios #23 y #61. Se consultó el rol de ambas identidades. Las peticiones se hicieron desde el contenedor web a través de la red interna existente, con su autenticación entre servicios, no repitiendo el inicio de sesión de Microsoft ni simulando una sesión web.

Se obtuvo con el propietario la ficha desde el listado antes y después de cada operación, usando su versión vigente. Las cinco lecturas posteriores coincidieron con las anteriores, incluyendo descripción, estado, responsable, versión, historial y comentarios. No se modificaron esos casos ni se cambió la configuración.

| Ficha | Caso | Observación |
|---|---:|---|
| CP-12 | 61 | Edición de caso ajeno rechazada con HTTP 403. |
| CP-24 | 61 | Comentario de caso ajeno rechazado con HTTP 403. |
| CP-17 | 61 | Asignación por el solicitante propietario rechazada con HTTP 403. |
| CP-10 | 23 | Edición del propietario con el caso en atención rechazada con HTTP 400. |
| CP-22 | 23 | Resolución del caso por el solicitante propietario rechazada con HTTP 403. |

[Registro de resultados](rechazos-servidor-2026-12-14.csv) sin identificadores de autenticación ni credenciales. Evidencia del microservicio desplegado, no una prueba de la ruta pública de modificación ni de una versión distinta.
