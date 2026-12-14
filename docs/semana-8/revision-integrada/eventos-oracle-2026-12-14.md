# Seguimiento · regresión de eventos contra Oracle
14 de diciembre de 2026, 13:27–13:28 Santiago. Se ejecutó la clase de Seguimiento del JAR desplegado en EC2 conectada a Oracle MP_SEG. La prueba usó un ID sintético sin colisiones y conservó los predicados del detector con un filtro adicional para ese único ID. Se invocaron los métodos a demanda; no se prueba el temporizador periódico ni el transporte HTTP de Oracle. El escenario HTTP de reentrega se verificó por separado en QA local con H2.

- CP-35: se registró la hora de un ciclo para un caso en atención antes de su vencimiento; cero escalamientos y cero alertas. El escenario de control, al introducir el vencimiento ficticio anterior, produjo una alerta.
- CP-37: la segunda recepción del mismo evento no añadió filas de recepción, proyección, escalamiento ni alerta. Se conservó el mismo ID de escalamiento.
- CP-42: un evento con ID distinto llevó la proyección a versión 3 sin crear otro escalamiento ni alerta.
- Reversión: después del rollback se consultaron nuevamente las cuatro tablas para el ID sintético y todas devolvieron cero filas. No se cambiaron solicitudes existentes ni se reiniciaron servicios.

[Salida de evidencia](resultados-oracle-eventos-2026-12-14.log).
