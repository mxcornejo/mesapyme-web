# MesaPyme · listado autenticado y recursos de EC2

14 de diciembre de 2026, 12:37 Santiago. Chrome, sesión real de administrador. Se recargó el listado 20 veces de forma secuencial entre 15:37:15 y 15:37:53 UTC. En cada intento se esperó que apareciera un caso ficticio de referencia y se confirmó el contador «Mostrando 20 de 20». No se modificaron datos.

- **20/20 recargas correctas**. Media **1.686,55 ms**; p95 por rango más próximo **1.855 ms**; máximo **1.955 ms**.
- El cronómetro va desde ordenar la recarga hasta comprobar que el caso es visible. Incluye la automatización y no separa navegador, red, API u Oracle. Es una medición distinta de CP-43, que mide cambiar filtros sobre el listado ya cargado; no se comparan directamente.
- Se tomaron nueve capturas de `docker stats --no-stream`, tres con inicio dentro de la ventana de recargas. Los valores corresponden a instantáneas y pueden incluir tráfico concurrente.

| Contenedor | CPU máxima observada durante | Memoria durante (MiB) |
|---|---:|---:|
| web | 4.24% | 59.65–74 |
| solicitudes | 5.86% | 208.7–208.9 |
| configuracion | 0.62% | 201.7–202 |
| seguimiento | 0.55% | 281.2–281.7 |

Carga ligera de un usuario durante unos 38 segundos. No estima capacidad máxima, estabilidad prolongada ni concurrencia de usuarios. La matriz de 44 fichas no cambia: esto amplía la evidencia de rendimiento y recursos.

Series: [recargas](recargas-autenticadas-2026-12-14.csv) y [recursos](recursos-autenticados-2026-12-14.csv).
