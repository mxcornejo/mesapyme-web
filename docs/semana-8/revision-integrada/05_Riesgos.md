# Riesgos: estado revisado

| Riesgo | Estado conocido | Acción pendiente |
|---|---|---|
| Acceso y autorización | Tres roles iniciaron sesión y la lectura de alertas por un técnico devolvió 403. Un 401 en Chrome normal continúa sin causa confirmada. | Reproducir el 401 y completar AUT1–AUT6 en el entorno integrado. |
| Persistencia y consistencia | Un mismo caso fue visto y actualizado por sesiones distintas; el historial persistió tras recargar. | Completar verificaciones de permisos y eventos con Oracle. |
| Desfase entre código, despliegue y entrega | Los cinco repositorios se observaron en `develop` local; hay cambios sin publicar y el ZIP preliminar es anterior a la integración. | Comparar versiones locales, remotas y desplegadas antes de publicar y entregar. |
| Alertas y recuperación | Las pruebas locales comprobaron ciertos escenarios con H2. | Validar vencimientos, reintentos, duplicados y reconocimiento en un entorno controlado equivalente al integrado. |
| Rendimiento | Se midió el algoritmo local. El filtro integrado cumplió el umbral. | Medir tiempos, CPU y memoria de la versión integrada con los datos y condiciones definidos. |

Estado: revisión del 14 de diciembre de 2026. Resultados pendientes según la matriz de ejecución.
