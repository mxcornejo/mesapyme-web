# Despliegue y consumo en EC2
14 de diciembre de 2026 · Verificación posterior al despliegue
Docker Compose reconstruyó Web y Solicitudes. Los cuatro contenedores estaban activos al tomar la muestra. El primer sondeo de Web recibió un reinicio de conexión durante el arranque. El siguiente control confirmó respuesta de ambos servicios.
Consumo instantáneo por contenedor según docker stats
| Configuración | CPU 0,17 % · Memoria 197,60 MiB · 2 horas activo |
| Seguimiento | CPU 0,19 % · Memoria 274,60 MiB · 2 horas activo |
| Solicitudes | CPU 111,34 % · Memoria 183,50 MiB · 8 segundos activo |
| Web | CPU 0,10 % · Memoria 42,43 MiB · 8 segundos activo |
Los cuatro contenedores sumaban 698,13 MiB. Docker informó un límite de 3,746 GiB para cada uno. El porcentaje de CPU de Solicitudes equivale a cerca de 1,11 núcleos durante la muestra. La instancia dispone de dos CPU virtuales.
Esta lectura corresponde al arranque. No permite estimar la carga sostenida ni atribuir un ahorro de recursos a la optimización. La prueba de filtros CP-43 se realizó en otro momento.
Verificación funcional
Tras recargar el portal e ingresar con Microsoft, Administración mostró 16 solicitudes abiertas. El caso 23 seguía en atención, con prioridad crítica y técnico asignado. El error 401 no apareció en este recorrido.

## Rendimiento autenticado posterior al despliegue
En EC2 se comprobó el listado de administración en 20 de 20 recargas secuenciales, con 20 solicitudes por intento. Media 1.686,55 ms; p95 1.855 ms; máximo 1.955 ms, desde ordenar recarga hasta caso visible. En tres muestras coincidentes, Solicitudes tuvo un máximo observado de 5,86 % de CPU y 208,9 MiB de RAM. Carga ligera de un usuario; no es una prueba de concurrencia ni corresponde a la métrica de filtros CP-43. Ver [bitácora y series](rendimiento-autenticado-2026-12-14.md).
