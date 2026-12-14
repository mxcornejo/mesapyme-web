# MesaPyme · Controles por rol tras el despliegue
14 de diciembre de 2026. Chrome incógnito, sesiones reales del solicitante y administrador, portal EC2. Solo lectura de casos ficticios: no se guardaron cambios.

| Ficha | Observación en EC2 | Límite de la evidencia |
|---|---|---|
| CP-10 | El solicitante vio Editar descripción en su caso #55 (Nueva), pero no en #23 (En atención). | El bloqueo visual no prueba por sí solo el rechazo de una edición fuera de plazo por el servidor. |
| CP-17 | Para #55, Clasificar y asignar estuvo visible con el administrador y ausente con el solicitante. | No se envió una modificación con la identidad del solicitante. |
| CP-22 | El solicitante abrió #23 (En atención); no se ofreció Resolver. | No se comprobó el rechazo de una resolución con el servidor de EC2. |
| CP-16 | En #55, el selector Técnico habilitado solo ofreció un técnico. Se cerró sin guardar; el caso siguió en Nueva. | No es posible acreditar un traspaso entre dos técnicos con una sola opción. |

## Cómo completar los escenarios restantes
- CP-02: cuenta de prueba dedicada y credencial de control aprobada, sin arriesgar cuentas de uso habitual.
- CP-11/12/24: segundo solicitante y casos ficticios de propietarios distintos. CP-16: segundo técnico habilitado con acceso a su bandeja.
- CP-10/17/22/34: verificación de servidor en entorno QA con identidades acotadas; no confundir controles visuales con autorización de API.
- CP-30/33: datos controlados en QA para la media de 2 y 4 horas y para las dos versiones de política sin alterar las políticas globales del portal de demostración.
- CP-35: evidencia fechada de un ciclo previo al vencimiento y ausencia de escalamiento/aviso. CP-37/38/42: QA aislado para registrar una repetición, una recuperación provocada y la distinción de identificadores, sin interrumpir el portal desplegado.
