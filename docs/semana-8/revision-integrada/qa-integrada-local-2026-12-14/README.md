# MesaPyme · pruebas integradas locales, 14 de diciembre de 2026

**Alcance:** código Java de los microservicios del proyecto, JDK 17, puertos locales efímeros y bases H2 en memoria con esquemas del repositorio. No se usaron sesiones de Microsoft, Oracle, servicios desplegados ni datos del portal. Los escenarios integrados de esta bitácora no equivalen a pasar en nube.

| Caso | Resultado observado en QA local | Qué falta fuera del Mac |
|---|---|---|
| CP-33 | Configuración publicó versiones sucesivas de la política MEDIA. Solicitudes guardó el primer caso en v2/4 h y el segundo en v3/6 h. El primero conservó el mismo vencimiento. Dos servicios reales comunicados por HTTP. | Contraste en QA con Oracle, sin cambiar la política del portal de demostración. |
| CP-35 | Se ejecutó el detector sobre un caso en atención con plazo futuro. Cero escalamientos y cero alertas. | Correlación del ciclo con la observación anterior en la nube. |
| CP-37 | Reentrega del mismo cuerpo al receptor real: HTTP 200; no aumentaron eventos, proyecciones ni alertas. | Validación en entorno QA con Oracle. |
| CP-38 | Un proxy local devolvió 503 una vez. No se reintentó antes del plazo real de 30 s. Al reintentar, Seguimiento devolvió 200 y persistió el evento una vez. El cuerpo y el ID coincidieron. | Validación en entorno QA con Oracle y registro de la ejecución automática del publicador. El harness invoca el publicador; no prueba su programación periódica. |
| CP-42 | Después de un escalamiento existente, un evento distinto elevó la proyección a versión 3. Se conservó el ID del escalamiento y quedó una sola alerta. | Contraste en entorno QA con Oracle. |

La salida de ejecución está en `resultados.log`. Se incluyen los dos programas de prueba. Para repetir manualmente: compilar con Java 17 y `javac -parameters` usando las dependencias de Maven del proyecto (Spring Boot 3.3.5 y H2) y las fuentes de los servicios correspondientes. Pasar las rutas absolutas de los archivos `schema.sql` de Solicitudes y Seguimiento, en ese orden, a `cl.mesapyme.solicitudes.QaEventos`; para `cl.mesapyme.qa.QaPoliticas`, pasar primero el esquema de Configuración y luego el de Solicitudes. Ambos comprueban que se use la clave ficticia de sus fuentes y no un secreto de producción.

## Permisos y acceso
Ejecutar `QaRoles.java` con los esquemas de Configuración y Solicitudes y la ruta absoluta de `qa-web.cjs`, desde la raíz de `proyecto`, con Java 17, Node 22 y dependencias locales. Usar compilación `-parameters` y la clave ficticia del programa. El harness inicia ambos servicios solo en loopback y usa sesiones sintéticas para la ruta web; la respuesta del proveedor OpenID se simula y se bloquean conexiones fuera de loopback.

- CP-10/12/17/22/24: cada rechazo se contrastó con una consulta previa y posterior de estado, descripción, historial, comentarios, resoluciones y eventos de salida.
- CP-11/16: controles positivos y negativos con dos identidades por rol, datos ficticios.
- CP-34: el administrador sirvió de control positivo de escritura real contra Configuración local.
- CP-02: confirma la respuesta del portal ante rechazo simulado, no la validación de una contraseña por Microsoft.

Ver `resultados-roles.log`. No se modificó ninguna cuenta, política ni solicitud de EC2.
