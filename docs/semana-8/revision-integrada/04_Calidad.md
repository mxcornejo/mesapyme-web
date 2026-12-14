# Calidad: criterios y regresión

La compilación integrada se había completado y las pruebas locales ejecutadas el 14 de diciembre incluyen 22 pruebas Java y 17 pruebas de modelo web y seis de autenticación y autorización; todas terminaron sin fallos. Entre las Java hay pruebas con H2 y tres unitarias del filtro interno con clave ficticia. Cuatro pruebas HTTP locales usan MockMvc con identidades simuladas y filtro interno deshabilitado. No prueban por sí mismas el control de la red, el proveedor B2C ni Oracle en nube.

Se mantiene pendiente ejecutar las seis pruebas de autorización con usuarios reales, completar los escenarios de alertas y medir los recursos del servidor. Una corrección debe ir acompañada de una repetición del caso afectado y regresión de funciones relacionadas.

Estado: revisión del 14 de diciembre de 2026. Resultados pendientes según la matriz de ejecución.
