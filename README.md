# MesaPyme · Portal web

Interfaz web de MesaPyme para registrar y consultar solicitudes de soporte.

## Ejecución y alcance actual

Requiere Node.js 22.12 o superior: `npm ci`, `npm test` y `npm run dev`. El portal es una demostración local con datos ficticios guardados en el navegador. Permite registrar y avanzar solicitudes, clasificar prioridad, agregar comentarios, filtrar la lista y descargar un CSV de los resultados filtrados. La identidad escrita en comentarios no está verificada; no existen aún permisos por rol ni persistencia compartida. El prototipo no está integrado con las API ni con Oracle.
