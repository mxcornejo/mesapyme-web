# Cambio de proveedor de identidad

## Decisión

La propuesta inicial de MesaPyme consideraba Auth0 como proveedor de identidad. El equipo decidió implementar Microsoft Entra ID mediante OAuth 2.0 y OpenID Connect.

## Motivo

Se aprovechan las tecnologías enseñadas en Duoc UC y el acceso académico disponible para el equipo. La disponibilidad efectiva y los permisos del tenant deben verificarse durante la configuración.

## Alcance y estado

El proveedor externo gestiona la autenticación y las credenciales. MesaPyme conserva los roles Solicitante, Técnico y Administrador y debe autorizar cada operación según usuario, rol y asignación. En el entorno HTTPS de EC2 se observó el inicio de sesión mediante Microsoft Entra ID B2C con tres cuentas y el flujo integrado de la solicitud #21 entre roles distintos. La autorización completa por API aún requiere validación con identidades reales.

El frontend, los tres microservicios, Oracle y el despliegue en AWS mantienen sus responsabilidades. La solución anterior con perfiles simulados se distingue del portal integrado autenticado. El acceso desde Chrome normal presenta un 401 no diagnosticado; las sesiones en incógnito funcionaron para las pruebas observadas.

## Documentos y pruebas afectados

- Propuesta inicial y propuesta técnica, para reflejar el proveedor real.
- Plan de calidad y riesgos, para registrar la configuración del tenant, permisos y gestión de identidad.
- Plan de pruebas, para repetir CP-01 a CP-03 y los casos de autorización AUT1 a AUT6 con usuarios reales.
- Plan de trabajo y comunicaciones, para registrar implementación, configuración y resultados.
- Informe de la sumativa y video funcional, para mostrar únicamente capacidades comprobadas.

La integración real se verificó para los escenarios documentados en `evidencias/avance-integrado-2026-12-13.md`. La actualización de los siete documentos y la validación completa de permisos y rendimiento siguen pendientes. La información histórica de Auth0 se conserva para explicar el cambio.
