# Estado de las 44 fichas: MesaPyme

Corte: 14 de diciembre de 2026. «Conforme» se refiere al escenario observado descrito en la bitácora, no a una certificación general. Las pruebas locales complementan las pruebas en nube. AUT1–AUT6 están incluidas en estas fichas.

| Ficha | Objetivo | Estado y evidencia o siguiente paso |
|---|---|---|
| CP-01 | Sesión válida | Conforme: ingreso de la cuenta solicitante y bandeja propia. |
| CP-02 | Credencial incorrecta | Conforme en nube: Microsoft Entra ID B2C rechazó un único intento de la cuenta de pruebas con contraseña ficticia. En la misma sesión aislada, abrir el caso propio ficticio #61 mostró «Acceso a MesaPyme» y no reveló el caso. |
| CP-03 | Cierre | Conforme en EC2: el técnico abrió el caso ficticio #23, cerró sesión y al volver a abrir su URL y recargar vio «Acceso a MesaPyme», sin el detalle del caso. La eliminación de la cookie y el 401 posterior son evidencia local separada. |
| CP-04 | Crear categoría | Conforme: categoría ficticia creada una vez y activa. |
| CP-05 | Editar categoría | Conforme en el escenario observado: ID 21 con nombre Redes internas y versión 7 en Oracle; se renombró a Redes verificación, persistió en el catálogo y conservó ID 21 con versión 8 en Oracle. Se restauró el nombre anterior y se observó en el catálogo. |
| CP-06 | Desactivar con historial | Conforme: #23 conservó categoría desactivada y no se ofreció para casos nuevos. |
| CP-07 | Registrar | Conforme: #2 y #21 se crearon con identificador, autor y plazo. |
| CP-08 | Editar antes de atención | Conforme: descripción de #2 conservada tras recarga. |
| CP-09 | Cancelar | Conforme: #22 cancelada, con motivo en historial y listado. |
| CP-10 | Edición tardía | Conforme en el servidor desplegado: el propietario del caso ficticio #23 intentó editarlo en estado En atención; HTTP 400. La ficha, versión e historial no cambiaron. En el portal no se ofrecía Editar. |
| CP-11 | AUT1: lectura ajena | Conforme en EC2: con dos cuentas Microsoft reales, el solicitante original vio su caso ficticio #23 y no pudo abrir #61; la segunda cuenta solo listó su caso ficticio #61 y no pudo abrir #23. En ambos cruces el portal mostró «No encontramos esta solicitud» sin revelar datos. |
| CP-12 | AUT2: edición ajena | Conforme en el servidor desplegado: el solicitante original intentó editar el caso ficticio #61 de la segunda cuenta; HTTP 403 y ficha, versión e historial intactos. |
| CP-13 | Priorizar | Conforme: #21 pasó a Crítica con impacto y urgencia 3, motivo y autor. |
| CP-14 | Recalcular plazo | Conforme para #21: vencimiento de 4 horas desde creación. |
| CP-15 | Asignar | Conforme: #21 se visualizó en la bandeja técnica. |
| CP-16 | Reasignar | Conforme en EC2: el caso ficticio #62 salió de la primera bandeja técnica y apareció en la segunda; conservó En atención y el motivo del traspaso. Se revirtió el rol temporal a Solicitante y se cerró el caso de prueba. |
| CP-17 | AUT3: asignación | Conforme en el servidor desplegado: el titular del caso ficticio #61 intentó asignarlo; HTTP 403, sin cambios. En el navegador solo el administrador veía el control de asignación. |
| CP-18 | Iniciar atención | Conforme: #21 En atención con técnico y fecha. |
| CP-19 | Solicitar antecedentes | Conforme: solicitante vio el mensaje y el vencimiento permaneció. |
| CP-20 | Resolver | Conforme: el solicitante vio diagnóstico y solución de #21. |
| CP-21 | Resolución incompleta | Conforme: se rechazó solución vacía y el estado persistió al recargar. |
| CP-22 | AUT4: resolución | Conforme en el servidor desplegado: el titular del caso ficticio #23 en atención intentó resolverlo; HTTP 403, sin cambios. El portal no mostraba Resolver al solicitante. |
| CP-23 | Conversación | Conforme: mensajes de solicitante y técnico conservaron autor, fecha y orden tras recargar. |
| CP-24 | AUT5: comentario ajeno | Conforme en el servidor desplegado: el solicitante original intentó comentar el caso ficticio #61 de la segunda cuenta; HTTP 403 y no se guardó un comentario ni cambió la ficha. |
| CP-25 | Confirmar cierre | Conforme: cierre de #2 y #21 registrado con actor y fecha. |
| CP-26 | Reabrir | Conforme: #21 volvió a atención y conservó motivo y solución previa visibles para el técnico. |
| CP-27 | Motivo obligatorio | Conforme: motivo vacío rechazado y #21 permaneció resuelta tras recarga. |
| CP-28 | Filtrar | Conforme para el escenario observado: el 14 de diciembre se contrastaron cinco filas con `CP-28-referencia-oracle.csv`, transcrita desde Oracle. Cerrada + Crítica + Manuel Cornejo Tecnico devolvió únicamente #21, el único ID coincidente. |
| CP-29 | Exportar | Conforme para resultados observados: CSV coincidió con el tablero. |
| CP-30 | Tiempo medio | Conforme en regresión controlada: dos resoluciones ficticias de 2 h y 4 h leídas por Solicitudes desde Oracle dieron 3 h al pasar por el adaptador y el cálculo del frontend. Se verificó rollback; en el portal integrado la media real ya se contrastó con Oracle. |
| CP-31 | Sin coincidencias | Conforme: contador cero y CSV solo con encabezados. |
| CP-32 | Política positiva | Conforme: cero rechazado y política anterior visible al volver. |
| CP-33 | Política versionada | Conforme con Oracle: Configuración emitió en su transacción las versiones 2 (4 h) y 3 (6 h). Solicitudes recibió esas respuestas en un puente local controlado y conservó el plazo y la versión del primer caso. Se verificó rollback en ambos esquemas. |
| CP-34 | AUT6: política | Conforme en la ruta web compilada del despliegue: un proceso aislado con sesión de prueba, al consultar el rol de un técnico real en Solicitudes, respondió HTTP 403 sin enviar una escritura a Configuración. Las políticas permanecieron idénticas. |
| CP-35 | Antes de vencer | Conforme en el detector desplegado con Oracle: ciclo invocado a demanda sobre un caso ficticio en atención y plazo futuro; 0 escalamientos y 0 alertas. Complementa la observación de #23 real anterior al vencimiento. |
| CP-36 | Vencimiento activo | Conforme. El caso 23 venció a las 04:48:39. Oracle registró un escalamiento y una alerta a las 04:48:43. El técnico se mantuvo. Demora de 4 s frente a 120 s permitidos. |
| CP-37 | Reentrega | Conforme en QA integrada: la reentrega HTTP local al receptor real no duplicó filas; al repetir la lógica desplegada contra Oracle con el mismo ID tampoco aumentaron eventos, proyecciones, escalamientos ni alertas. Transacción revertida. |
| CP-38 | Fallo temporal | Conforme con evidencia combinada. En Oracle se verificó 503, espera de 30 s, reintento exitoso y rollback. En H2, el reintento del mismo mensaje y su entrega duplicada dejaron un evento, una proyección, un escalamiento y una sola alerta tras dos ciclos del detector. |
| CP-39 | Resuelto antes de vencer | Conforme para el caso 21. Resolución a las 00:37:19 y vencimiento a las 04:18:24. El caso ya estaba cerrado al vencer. Sin escalamiento ni aviso a las 09:27. El estado Resuelta sin cierre se probó en H2. |
| CP-40 | Reconocer alerta | Conforme. El administrador reconoció la alerta del caso 23. Oracle guardó una acción a las 09:27:39 y pendiente pasó a 0. El detalle conservó el estado Asignada y mostró la acción. |
| CP-41 | Reabrir escalado | Conforme. CP-41. El técnico resolvió el caso 23 y el solicitante lo reabrió con motivo. A las 09:31:45 Oracle mostró EN_ATENCION y el mismo escalamiento 1. Pendiente pasó de 0 a 1. Administración volvió a ver el aviso y la acción previa. |
| CP-42 | Otro identificador | Conforme en la lógica desplegada con Oracle: un ID distinto para el mismo caso ya escalado elevó la proyección a versión 3 y mantuvo el mismo escalamiento y una sola alerta. Transacción revertida. |
| CP-43 | Rendimiento en nube | Conforme. En Chrome, 20 casos y 20 cambios de filtro. Media de 162,85 ms y p95 de 381 ms frente al máximo de 2.000 ms. |
| CP-44 | Recorrido integrado | Conforme para #2: actores distintos e historial consultado por administrador. |

El detalle de las observaciones y el estado del caso #23 están en `avance-integrado-2026-12-13.md`. Los resultados de código local se ejecutaron con identidades simuladas y no se presentan como validación de B2C, Oracle o permisos de la red.
