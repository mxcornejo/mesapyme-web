# Estado de las 44 fichas: MesaPyme

Corte: 14 de diciembre de 2026. «Conforme» se refiere al escenario observado descrito en la bitácora, no a una certificación general. Las pruebas locales complementan las pruebas en nube. AUT1–AUT6 están incluidas en estas fichas.

| Ficha | Objetivo | Estado y evidencia o siguiente paso |
|---|---|---|
| CP-01 | Sesión válida | Conforme: ingreso de la cuenta solicitante y bandeja propia. |
| CP-02 | Credencial incorrecta | Pendiente: verificar rechazo sin crear sesión. |
| CP-03 | Cierre | Pendiente: probar acceso privado posterior al cierre desde la sesión técnica. En local se verificó la eliminación de la cookie y el 401 posterior. |
| CP-04 | Crear categoría | Conforme: categoría ficticia creada una vez y activa. |
| CP-05 | Editar categoría | Conforme en el escenario observado: ID 21 con nombre Redes internas y versión 7 en Oracle; se renombró a Redes verificación, persistió en el catálogo y conservó ID 21 con versión 8 en Oracle. Se restauró el nombre anterior y se observó en el catálogo. |
| CP-06 | Desactivar con historial | Conforme: #23 conservó categoría desactivada y no se ofreció para casos nuevos. |
| CP-07 | Registrar | Conforme: #2 y #21 se crearon con identificador, autor y plazo. |
| CP-08 | Editar antes de atención | Conforme: descripción de #2 conservada tras recarga. |
| CP-09 | Cancelar | Conforme: #22 cancelada, con motivo en historial y listado. |
| CP-10 | Edición tardía | Pendiente en nube; rechazo y conservación comprobados en H2 y MockMvc locales. |
| CP-11 | AUT1: lectura ajena | Pendiente entre dos solicitantes reales. El servicio expone lista filtrada; GET individual devuelve 405 y no acredita autorización. |
| CP-12 | AUT2: edición ajena | Pendiente en nube; rechazo y conservación comprobados localmente con identidades simuladas. |
| CP-13 | Priorizar | Conforme: #21 pasó a Crítica con impacto y urgencia 3, motivo y autor. |
| CP-14 | Recalcular plazo | Conforme para #21: vencimiento de 4 horas desde creación. |
| CP-15 | Asignar | Conforme: #21 se visualizó en la bandeja técnica. |
| CP-16 | Reasignar | Pendiente: requiere dos técnicos habilitados y contraste de ambas bandejas. En H2 se verificaron las dos bandejas y el motivo. |
| CP-17 | AUT3: asignación | Pendiente en nube; rechazo por solicitante comprobado localmente. |
| CP-18 | Iniciar atención | Conforme: #21 En atención con técnico y fecha. |
| CP-19 | Solicitar antecedentes | Conforme: solicitante vio el mensaje y el vencimiento permaneció. |
| CP-20 | Resolver | Conforme: el solicitante vio diagnóstico y solución de #21. |
| CP-21 | Resolución incompleta | Conforme: se rechazó solución vacía y el estado persistió al recargar. |
| CP-22 | AUT4: resolución | Pendiente en nube; HTTP local con MockMvc e identidad simulada devolvió 403. |
| CP-23 | Conversación | Conforme: mensajes de solicitante y técnico conservaron autor, fecha y orden tras recargar. |
| CP-24 | AUT5: comentario ajeno | Pendiente en nube; HTTP local con otro solicitante simulado devolvió 403. |
| CP-25 | Confirmar cierre | Conforme: cierre de #2 y #21 registrado con actor y fecha. |
| CP-26 | Reabrir | Conforme: #21 volvió a atención y conservó motivo y solución previa visibles para el técnico. |
| CP-27 | Motivo obligatorio | Conforme: motivo vacío rechazado y #21 permaneció resuelta tras recarga. |
| CP-28 | Filtrar | Conforme para el escenario observado: el 14 de diciembre se contrastaron cinco filas con `CP-28-referencia-oracle.csv`, transcrita desde Oracle. Cerrada + Crítica + Manuel Cornejo Tecnico devolvió únicamente #21, el único ID coincidente. |
| CP-29 | Exportar | Conforme para resultados observados: CSV coincidió con el tablero. |
| CP-30 | Tiempo medio | Parcial. Las tres resoluciones promediaron 0,1809 h en Oracle y 0,2 h en pantalla. El escenario de 2 y 4 horas pasó en el modelo local. Falta repetir ese par en nube. |
| CP-31 | Sin coincidencias | Conforme: contador cero y CSV solo con encabezados. |
| CP-32 | Política positiva | Conforme: cero rechazado y política anterior visible al volver. |
| CP-33 | Política versionada | Pendiente en entorno integrado: requiere dos casos y versiones de política controladas. En H2 con configuración simulada las dos solicitudes conservaron sus plazos de 4 y 6 horas. |
| CP-34 | AUT6: política | Pendiente: técnico debe intentar modificación por API. Lectura de alertas devolvió 403, pero es otra operación. La ruta web local respondió 403 al técnico simulado sin llamar a Configuración. |
| CP-35 | Antes de vencer | Parcial: #23 asignada con vencimiento 04:48 del 14 de diciembre; a las 04:16:45 Oracle registró ASIGNADA, cero escalamientos y cero alertas. Falta acreditar ciclo y registro. |
| CP-36 | Vencimiento activo | Conforme. El caso 23 venció a las 04:48:39. Oracle registró un escalamiento y una alerta a las 04:48:43. El técnico se mantuvo. Demora de 4 s frente a 120 s permitidos. |
| CP-37 | Reentrega | Pendiente en QA integrado; idempotencia comprobada en H2 local. |
| CP-38 | Fallo temporal | Parcial. En H2, el publicador recibió un 503 simulado, respetó la espera y reenvió el mismo evento una sola vez al habilitar el reintento. Falta comprobar el receptor integrado. |
| CP-39 | Resuelto antes de vencer | Conforme para el caso 21. Resolución a las 00:37:19 y vencimiento a las 04:18:24. El caso ya estaba cerrado al vencer. Sin escalamiento ni aviso a las 09:27. El estado Resuelta sin cierre se probó en H2. |
| CP-40 | Reconocer alerta | Conforme. El administrador reconoció la alerta del caso 23. Oracle guardó una acción a las 09:27:39 y pendiente pasó a 0. El detalle conservó el estado Asignada y mostró la acción. |
| CP-41 | Reabrir escalado | Conforme. CP-41. El técnico resolvió el caso 23 y el solicitante lo reabrió con motivo. A las 09:31:45 Oracle mostró EN_ATENCION y el mismo escalamiento 1. Pendiente pasó de 0 a 1. Administración volvió a ver el aviso y la acción previa. |
| CP-42 | Otro identificador | Pendiente en nube; unicidad probada en H2 local. |
| CP-43 | Rendimiento en nube | Conforme. En Chrome, 20 casos y 20 cambios de filtro. Media de 162,85 ms y p95 de 381 ms frente al máximo de 2.000 ms. |
| CP-44 | Recorrido integrado | Conforme para #2: actores distintos e historial consultado por administrador. |

El detalle de las observaciones y el estado del caso #23 están en `avance-integrado-2026-12-13.md`. Los resultados de código local se ejecutaron con identidades simuladas y no se presentan como validación de B2C, Oracle o permisos de la red.
