# Propuesta técnica: arquitectura y despliegue

El portal Next.js se sirve mediante HTTPS en EC2; Microsoft Entra ID B2C proporciona el inicio de sesión. La aplicación usa tres servicios Java para configuración, solicitudes y seguimiento y esquemas de Oracle. En los registros compartidos se observó el inicio de los tres contenedores y conexiones Oracle en solicitudes y seguimiento. Los puertos internos se usan en la red privada; el acceso del portal pasa por el proxy HTTPS. Esto no implica que las API estén publicadas para acceso externo directo.

La decisión reemplaza el proveedor Auth0 previsto originalmente para aprovechar la tecnología y el acceso académico disponibles. El documento `Cambio_proveedor_identidad.md` conserva la justificación y los límites de la validación. Deben verificarse nuevamente disponibilidad, versiones y configuración antes de presentar la arquitectura como estado vigente.

Estado: revisión del 14 de diciembre de 2026. Resultados pendientes según la matriz de ejecución.
