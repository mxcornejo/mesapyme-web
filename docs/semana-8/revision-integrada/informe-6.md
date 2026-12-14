# Seguimiento de plazos en Oracle
14 de diciembre de 2026 · Hora de Santiago (UTC−3)
| Antes del vencimiento · CP-35 | A las 04:16:45 el caso 23 figuraba asignado, sin escalamientos ni alertas. No se dispone de la traza del ciclo anterior del detector. |
| Detección · CP-36 | El caso 23 venció a las 04:48:39. El escalamiento 1 y la alerta 1 se crearon a las 04:48:43. La diferencia de cuatro segundos cumple el límite de 120. A las 09:27 seguía asignado al mismo técnico, con un solo aviso pendiente. |
| Resolución previa · CP-39 | El caso 21 se resolvió a las 00:37:19 y venció a las 04:18:24. En la consulta posterior, ya cerrado, no tenía registros asociados de escalamiento ni alerta. |
| Reconocimiento · CP-40 | Administración reconoció el aviso desde Alertas. La consulta posterior devolvió una acción con administrador a las 09:27:39, pendiente igual a cero y el mismo escalamiento 1. El portal mostró la acción en el historial sin resolver la solicitud. |
CP-41. El técnico resolvió el caso 23 y el solicitante lo reabrió con motivo. A las 09:31:45 Oracle mostró EN_ATENCION y el mismo escalamiento 1. Pendiente pasó de 0 a 1. Administración volvió a ver el aviso y la acción previa.
Se contrastaron las vistas de Alertas y Detalle con las tablas TICKET_PROYECCION, ESCALAMIENTO, ALERTA y SEGUIMIENTO de MP_SEG. Los tiempos de Oracle se convirtieron de UTC a hora local.
Control del resumen antes del vencimiento del caso 23
Sobre 20 solicitudes, Oracle y el portal mostraron 16 activas. Las tres con resolución promediaron 0,1809 horas, coherente con las 0,2 horas visibles. La ficha CP-30 exige además un conjunto específico de dos casos.