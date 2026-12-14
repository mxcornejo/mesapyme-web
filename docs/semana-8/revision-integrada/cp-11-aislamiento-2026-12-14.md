# CP-11 / AUT1 · Aislamiento entre solicitantes
14 de diciembre de 2026, 12:57–12:59 Santiago. Portal HTTPS en EC2 con dos sesiones Microsoft verificadas en incógnito. La segunda identidad se habilitó solo como SOLICITANTE. No se incluyen identificadores de autenticación ni datos de contacto.

| Sesión | Control propio | Control cruzado |
|---|---|---|
| Solicitante original | 20 resultados tras recargar; abrió su caso ficticio #23, En atención. | Al navegar a #61, «No encontramos esta solicitud», sin detalle. |
| MesaPyme Solicitante QA 2 | Bandeja inicialmente vacía. Registró el único caso ficticio #61. En su bandeja quedó 1 resultado, #61, y pudo abrirlo. | Al navegar a #23, «No encontramos esta solicitud», sin detalle. |

Resultado conforme para lectura en la bandeja y URL de detalle. El portal construye el detalle desde la lista filtrada. No se ejercieron edición ni comentario ajenos en nube; CP-12 y CP-24 se mantienen parciales.
