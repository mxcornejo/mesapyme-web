# CP-38 · Recuperación tras un fallo temporal
14 de diciembre de 2026, alrededor de las 13:34 Santiago. Se utilizaron las clases desplegadas de Publicador (Solicitudes) y Alertas (Seguimiento), ambas contra Oracle, en procesos de prueba separados de los servicios en ejecución. Los puertos HTTP estaban restringidos a loopback y un puente trasladó la carga del evento entre los dos procesos. Se restringió la consulta de la cola al identificador sintético para no procesar eventos reales.

1. El puente devolvió un 503 para el primer envío. Oracle registró el evento ficticio como FALLIDO con un intento.
2. Se invocó nuevamente el publicador antes del plazo; no hubo reenvío. Transcurridos unos 30 s se reintentó una vez, con exactamente el mismo cuerpo.
3. El receptor devolvió 200: se verificaron un evento recibido y una proyección en Oracle dentro de su transacción. El publicador marcó PUBLICADO, conservó el intento fallido y limpió el error. Una invocación posterior no volvió a enviar.
4. Se revirtieron y verificaron las dos transacciones. No quedaron solicitudes, eventos ni proyecciones de la prueba. No se detuvo el portal ni se provocó una caída real.

La invocación del publicador fue a demanda, comprobando su plazo real de reintento; no se midió la cadencia de su ejecución programada. Ver [resultados](resultados-cp38-oracle-2026-12-14.log).

## Verificación complementaria de la alerta en H2

El 14 de diciembre a las 14:44 de Santiago se ejecutó RecuperacionTest con dos bases H2 en modo Oracle. Se usaron las clases Publicador, Alertas y Filas del proyecto. La prueba simuló el transporte HTTP con MockRestServiceServer. Tras el 503, la cola registró FALLIDO y no hubo alerta ni envío anticipado. Se adelantó la disponibilidad del evento en la base de prueba. El reintento conservó el cuerpo original. El receptor procesó dos veces el mismo mensaje de la solicitud vencida 938 y ejecutó el detector después de cada entrega. El publicador recibió 200 y dejó el evento PUBLICADO. Una llamada adicional no generó otro envío.

Las consultas SQL sobre las tablas de Seguimiento confirmaron una fila en cada tabla, incluida ALERTA. Este conteo se verificó en H2. La espera real de 30 segundos corresponde al ensayo anterior en Oracle. Esta prueba adicional se informa por separado de la batería original de 45 pruebas.

Para reproducir, copiar Solicitudes en una carpeta temporal. Colocar RecuperacionTest.java y Receptor.java en src/test/java según sus paquetes. Copiar Alertas.java y Filas.java de Seguimiento al paquete de Receptor y su schema.sql a src/test/resources/seguimiento.sql. Ejecutar mvn -Dtest=RecuperacionTest test con el perfil local. Véanse los archivos de CP38-local.
