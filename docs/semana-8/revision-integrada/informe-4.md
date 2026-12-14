# Rendimiento y recomendaciones
La selección de la política vigente pasó de filtrar y ordenar las políticas a recorrerlas una sola vez. Para cada prioridad se conserva la versión inicial y la mayor versión aplicable a la fecha consultada. Esta variante evita ordenar y crear listas intermedias.
Método local
Con Node.js 22 se contrastaron 160 combinaciones de fecha y prioridad, una fecha anterior al catálogo y una prioridad inexistente. Las dos implementaciones devolvieron las mismas referencias. Se realizaron cinco rondas de calentamiento y 30 rondas medidas de 1.600 consultas cada una. El percentil 95 corresponde al valor 29 de los 30 tiempos ordenados.
| Versión inicial | p95 de 2,033 ms por ronda. CPU acumulada de 56,840 ms. Memoria residente al final de 88,22 MiB. |
| Versión actual | p95 de 0,977 ms por ronda. CPU acumulada de 27,459 ms. Memoria residente al final de 88,36 MiB. |
El p95 de este cálculo bajó un 51,9 %. La memoria se leyó en el mismo proceso al final de cada serie, por lo que no permite atribuir una mejora de memoria al cambio. La ejecución secuencial puede favorecer a la segunda variante.
El filtro de CP-43 cumplió el umbral. Falta correlacionar los tiempos con CPU y memoria de EC2. Se recomienda resolver el 401 y verificar los permisos antes de habilitar la revisión externa.