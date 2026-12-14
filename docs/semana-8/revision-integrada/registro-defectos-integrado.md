# Registro de defectos y observaciones: MesaPyme

Actualizado: 14 de diciembre de 2026, hora de Santiago. Alcance: pruebas observadas del portal integrado; este registro se debe actualizar al encontrar nuevos resultados.

La gravedad describe el efecto de la falla. El impacto describe a quién o qué función afecta. Una hipótesis no se presenta como causa confirmada.

| ID | Situación y evidencia | Gravedad | Impacto | Estado y siguiente acción |
|---|---|---|---|---|
| D-I01 | En Chrome normal se observó un error 401 durante el acceso con Microsoft; en ventanas de incógnito se logró ingresar. Limpiar datos del sitio y probar sin las extensiones indicadas no lo resolvió. | Alta | Bloquea el ingreso desde la configuración afectada; no hay evidencia para afirmar que afecte a todos los navegadores. | Abierto. Reproducir con captura del paso exacto y registros sin credenciales; identificar la causa, corregir y repetir el flujo en normal e incógnito. |
| D-I02 | Al cancelar la recuperación de contraseña, el callback devolvía JSON 401. | Media | Interrumpe el retorno comprensible al acceso después de cancelar. | Corregido y desplegado; se comprobó que cancelar retorna al acceso en incógnito. En local, cuatro pruebas validaron olvido, cancelación y rechazo del estado incorrecto en ambos flujos. Falta verificar Chrome normal. |
| D-I03 | La pantalla decía «Ingresar con Auth0» pese al uso de Microsoft Entra ID B2C. | Baja | Induce a error sobre el proveedor de acceso. | Corregido y desplegado; se observó «Ingresar con Microsoft». |
| O-I04 | En algunas acciones la interfaz tardó en mostrar el resultado, que apareció después o al actualizar la vista. | Por determinar | Posible confusión al no recibir retroalimentación inmediata; alcance y causa no medidos. | Observación abierta, no falla confirmada. Registrar operación, tiempos y resultado para determinar si requiere corrección. |
| O-I05 | GET `/api/mesa/solicitudes/22` devolvió 405; el servicio implementa lectura mediante el listado autorizado, no GET individual. | No clasificado como defecto | La ficha AUT1 requiere adaptar su paso de consulta al contrato o establecer si se exige un endpoint de detalle individual. | Pendiente contrastar el listado con dos solicitantes reales y documentar el contrato; 405 no acredita autorización. |

Las 22 pruebas Java y las 17 pruebas del modelo web y seis de autenticación y autorización ejecutadas localmente no acreditan por sí solas las pruebas en EC2 con Oracle. Cuatro pruebas Java ejercen HTTP con MockMvc y el filtro interno deshabilitado; otras tres prueban el filtro por separado con una clave ficticia. La matriz de fichas y el registro de escenarios se mantienen en `avance-integrado-2026-12-13.md`.

## Investigación de D-I01

El código del callback devuelve el mismo 401 ante varias condiciones: datos de flujo ausentes o distintos, rechazo del intercambio del código, o validación fallida del token. El código usa una sola cookie de flujo por navegador; iniciar un segundo acceso antes de terminar el primero puede reemplazarla. Esto es una hipótesis verificable, no una causa demostrada del error observado en Chrome normal. Para distinguir las causas hace falta reproducir el flujo y observar en qué etapa falla, sin registrar códigos, cookies ni tokens.

La consola EC2 mostró el 14 de diciembre la instancia activa y gráficos de CPU y red de CloudWatch. Los valores visibles en los ejes del gráfico no son mediciones individuales; no se han usado como resultados de rendimiento. CP-43 registró un p95 de 381 ms al cambiar filtros. La muestra de arranque posterior figura en la sección de despliegue del informe.

### Repetición del acceso el 14 de diciembre

Al recargar el portal en Chrome apareció la pantalla de acceso. Al seleccionar «Ingresar con Microsoft» se recuperó la sesión administrativa sin introducir credenciales. Se observaron 16 solicitudes abiertas y una alerta pendiente para el caso 23 con el seguimiento anterior. D-I01 no se reprodujo en este intento. Sigue pendiente una prueba desde una sesión limpia en el perfil afectado. La repetición local con Node 22.23.3 pasó las 23 pruebas web, incluidos los rechazos de estado incorrecto en acceso y recuperación.
