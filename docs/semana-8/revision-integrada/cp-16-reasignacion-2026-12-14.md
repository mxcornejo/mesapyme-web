# CP-16 · Reasignación entre dos técnicos
14 de diciembre de 2026, 13:15 Santiago. Prueba por HTTP interno sobre el microservicio de Solicitudes de EC2 y Oracle, usando dos identidades reales de prueba. No se creó otra cuenta de Entra ni se modificaron las demás cuentas.

1. Se creó el caso ficticio #62 y se comprobó que el primer técnico lo veía; se inició su atención.
2. Se habilitó de forma temporal a la segunda identidad con rol Técnico en MesaPyme, confirmado por el servidor. No veía #62 antes de la reasignación.
3. Administración reasignó #62 con motivo «CP-16 - Traspaso ficticio de turno». El primer técnico dejó de ver el caso, el segundo lo vio en su bandeja y se conservó el estado En atención y el motivo en el historial.
4. Se retiró la asignación temporal. Se verificó tanto en Oracle como en la API que la segunda identidad recuperó el rol Solicitante. Conservó el acceso a su caso ficticio #61.
5. Se resolvió y confirmó el cierre de #62, conservando su evidencia histórica. No se modificó #61.

Resultado: conforme para reasignación en el servidor desplegado, verificada consultando ambas bandejas por API. La prueba no cambió roles de Azure ni políticas del portal.
