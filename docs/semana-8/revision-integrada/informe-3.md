# Calidad y recuperación
La batería local completó 45 pruebas sin fallos ni omisiones. Se ejecutaron 17 pruebas del modelo web y seis de autenticación y autorización con Node.js y 22 pruebas Java con Maven. Configuración aportó una, Solicitudes 17 y Seguimiento cuatro. Las pruebas automatizadas se solapan con las fichas funcionales y se contabilizan por separado.
Control de acceso
Las pruebas locales verificaron aislamiento de solicitudes, rechazo de acciones sin permiso y validación de la clave interna. Las pruebas HTTP con identidades simuladas se complementaron con pruebas independientes del filtro. Las seis comprobaciones AUT con usuarios reales siguen abiertas.
Recuperación de eventos
En una transacción local con H2, el receptor simulado respondió 503 al evento cp38. El publicador guardó el error y un intento fallido. Una ejecución inmediata respetó la espera. Al adelantar únicamente la disponibilidad del evento de prueba, el siguiente envío conservó el identificador y dejó el registro publicado, sin error. Una ejecución posterior no volvió a enviarlo.
Correcciones
Se corrigió el retorno al acceso al cancelar la recuperación y se reemplazó la referencia a Auth0 por Microsoft. La repetición en incógnito confirmó ambos cambios. Sigue abierto el 401 en Chrome normal, de impacto alto. El anexo de calidad registra la gravedad y el alcance de cada hallazgo.