# CP-43 · Rendimiento del listado
El solicitante registró 15 casos ficticios, del 41 al 55. Se sumaron a los cinco casos originales, con identificadores 1, 2, 21, 22 y 23. La bandeja administrativa mostró los 20 tras una recarga.
En Chrome se alternó diez veces entre Nueva y Cerrada. Cada medición comenzó antes de cambiar el selector y terminó al confirmar la presencia de los 15 o tres identificadores esperados en la tabla. Se incluyó el tiempo de automatización. El filtro opera sobre datos cargados en el navegador. No mide la carga inicial ni el registro en Oracle.
| Nueva · milisegundos | 172, 142, 228, 135, 138, 131, 134, 137, 381, 129 |
| Cerrada · milisegundos | 132, 133, 123, 130, 119, 132, 381, 121, 126, 133 |
La media fue 162,85 ms. El valor 19 de los 20 tiempos ordenados fue 381 ms. Se cumplió el límite de 2.000 ms. Se restauró el filtro general y se verificaron nuevamente las 20 filas.
Optimización local posterior
Al recuperar 20 casos, el servicio hacía 42 consultas, incluidas dos por cada solicitud. La nueva implementación agrupa el historial y los comentarios en dos consultas con el mismo filtro de permisos. La prueba con H2 contó cuatro consultas en total y verificó el orden, la asociación de los datos y la exclusión de un caso ajeno.
También se bloqueó el segundo envío durante el registro y se añadió un indicador de progreso. Estos cambios compilaron en local. El resultado de CP-43 corresponde al despliegue anterior a estos ajustes.