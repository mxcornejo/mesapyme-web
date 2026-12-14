export function crearSolicitud(titulo: string, descripcion: string, categoria: string, id: number, fecha: string, categorias = ['Accesos', 'Equipos']) {
  titulo = titulo.trim();
  descripcion = descripcion.trim();
  if (!titulo || !descripcion || titulo.length > 150 || descripcion.length > 2000)
    throw new Error('Ingresa un asunto y una descripción válidos.');
  if (!categorias.includes(categoria)) throw new Error('Categoría inválida.');
  return { id, titulo, descripcion, categoria, fecha, estado: 'Nueva', prioridad: 'Media' };
}

export type Seguimiento = { fecha: string; autor: string; texto: string };

export type Caso = ReturnType<typeof crearSolicitud> & {
  responsable?: string;
  version?: number; vence?: string; alerta?: boolean;
  comentarios?: Comentario[];
  historial?: { fecha: string; accion: string; detalle: string }[];
  seguimiento?: Seguimiento[];
  /** Quien registró la solicitud. */
  solicitante?: string;
};

export function avanzar(caso: Caso, accion: string, detalle: string, solucion = '', fecha = new Date().toISOString()): Caso {
  const destinos: Record<string, Record<string, string>> = {
    Nueva: { Asignar: 'Asignada' },
    Asignada: { Atender: 'En atención' },
    'En atención': { Resolver: 'Resuelta' },
    Resuelta: { Confirmar: 'Cerrada', Reabrir: 'En atención' },
  };
  const estado = destinos[caso.estado]?.[accion];
  if (!estado) throw new Error('La solicitud cambió de estado. Revisa el detalle.');
  const texto = detalle.trim();
  if (['Asignar', 'Resolver', 'Reabrir'].includes(accion) && !texto)
    throw new Error('Completa el campo solicitado.');
  if (accion === 'Resolver' && !solucion.trim()) throw new Error('Indica la solución aplicada.');
  const registro = { fecha, accion, detalle: accion === 'Resolver' ? 'Diagnóstico: ' + texto + ' · Solución: ' + solucion.trim() : texto };
  return { ...caso, estado, responsable: accion === 'Asignar' ? texto : caso.responsable,
    historial: [...(caso.historial ?? []), registro] };
}

export type Comentario = { autor: string; texto: string; fecha: string };
export function agregarComentario(comentarios: Comentario[], autor: string, texto: string, fecha = new Date().toISOString()): Comentario[] {
  autor = autor.trim(); texto = texto.trim();
  if (!autor || autor.length > 100 || !texto || texto.length > 2000) throw new Error('Ingresa un autor y un comentario válidos.');
  return [...comentarios, { autor, texto, fecha }];
}
export function filtrarCasos<T extends { estado: string; prioridad: string; responsable?: string }>(casos: T[], estado: string, prioridad: string, responsable: string): T[] {
  const busqueda = responsable.trim().toLocaleLowerCase('es-CL');
  return casos.filter(c => (!estado || c.estado === estado) && (!prioridad || c.prioridad === prioridad) && (!busqueda || (c.responsable ?? '').toLocaleLowerCase('es-CL').includes(busqueda)));
}
export function exportarCsv(casos: Caso[]): string {
  const celda = (valor: unknown) => {
    let texto = String(valor ?? '');
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(texto)) texto = "'" + texto;
    return '"' + texto.replaceAll('"', '""') + '"';
  };
  const filas = [['ID', 'Asunto', 'Categoría', 'Estado', 'Prioridad', 'Responsable', 'Fecha'], ...casos.map(c => [c.id, c.titulo, c.categoria, c.estado, c.prioridad, c.responsable ?? '', c.fecha])];
  return '\uFEFF' + filas.map(fila => fila.map(celda).join(',')).join('\r\n');
}

export function clasificar(caso: Caso, impacto: number, urgencia: number, motivo: string, autor: string, fecha = new Date().toISOString()): Caso {
  if (!Number.isInteger(impacto) || impacto < 1 || impacto > 3 || !Number.isInteger(urgencia) || urgencia < 1 || urgencia > 3 || !motivo.trim() || !autor.trim())
    throw new Error('Indica impacto, urgencia, motivo y autor válidos.');
  if (['Resuelta', 'Cerrada', 'Cancelada'].includes(caso.estado)) throw new Error('No se puede clasificar una solicitud finalizada.');
  const prioridad = prioridadPor(impacto, urgencia);
  return { ...caso, prioridad, historial: [...(caso.historial ?? []), { fecha, accion: 'Clasificar', detalle: `Impacto ${impacto}, urgencia ${urgencia}, prioridad ${prioridad}. ${motivo.trim()} · ${autor.trim()}` }] };
}

/* ---------- Configuración: categorías y políticas de plazo ---------- */

export type Categoria = { id?: number; nombre: string; descripcion: string; activa: boolean };
export type Politica = { prioridad: string; horas: number; version: number; desde: string };

export const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];
const FINALIZADOS = ['Resuelta', 'Cerrada', 'Cancelada'];

export function categoriasIniciales(): Categoria[] {
  return [
    { nombre: 'Accesos', descripcion: 'Cuentas, contraseñas y permisos', activa: true },
    { nombre: 'Equipos', descripcion: 'Computadores, impresoras y periféricos', activa: true },
  ];
}

export function politicasIniciales(desde = '2000-01-01T00:00:00.000Z'): Politica[] {
  return [['Crítica', 4], ['Alta', 8], ['Media', 24], ['Baja', 72]]
    .map(([prioridad, horas]) => ({ prioridad: String(prioridad), horas: Number(horas), version: 1, desde }));
}

/** Crea o edita una categoría. `original` es el nombre de la que se edita; vacío para crear. */
export function guardarCategoria(categorias: Categoria[], nombre: string, descripcion: string, original = ''): Categoria[] {
  nombre = nombre.trim(); descripcion = descripcion.trim();
  if (!nombre || nombre.length > 60 || descripcion.length > 200) throw new Error('Ingresa un nombre de hasta 60 caracteres.');
  const repetida = categorias.some(c => c.nombre.toLocaleLowerCase('es-CL') === nombre.toLocaleLowerCase('es-CL') && c.nombre !== original);
  if (repetida) throw new Error('Ya existe una categoría con ese nombre.');
  if (!original) return [...categorias, { nombre, descripcion, activa: true }];
  if (!categorias.some(c => c.nombre === original)) throw new Error('Categoría no encontrada.');
  return categorias.map(c => c.nombre === original ? { ...c, nombre, descripcion } : c);
}

/** Desactivar impide nuevos usos, pero conserva la categoría en las solicitudes anteriores. */
export function cambiarEstadoCategoria(categorias: Categoria[], nombre: string, activa: boolean): Categoria[] {
  if (!activa && categorias.filter(c => c.activa && c.nombre !== nombre).length === 0)
    throw new Error('Debe quedar al menos una categoría activa.');
  return categorias.map(c => c.nombre === nombre ? { ...c, activa } : c);
}

/** Registra una nueva versión del plazo de una prioridad. Las versiones anteriores se conservan. */
export function nuevaVersionPolitica(politicas: Politica[], prioridad: string, horas: number, desde = new Date().toISOString()): Politica[] {
  if (!PRIORIDADES.includes(prioridad)) throw new Error('Prioridad inválida.');
  if (!Number.isInteger(horas) || horas < 1 || horas > 720) throw new Error('Indica un plazo entre 1 y 720 horas.');
  return [...politicas, { prioridad, horas, version: versionActual(politicas, prioridad) + 1, desde }];
}

export function versionActual(politicas: Politica[], prioridad: string) {
  return Math.max(0, ...politicas.filter(p => p.prioridad === prioridad).map(p => p.version));
}

/** Política vigente para una prioridad en una fecha dada (la primera versión si ninguna es anterior). */
export function politicaVigente(politicas: Politica[], prioridad: string, fecha: string): Politica | undefined {
  let inicial: Politica | undefined;
  let vigente: Politica | undefined;
  for (const p of politicas) {
    if (p.prioridad !== prioridad) continue;
    if (!inicial || p.version < inicial.version) inicial = p;
    if (p.desde <= fecha && (!vigente || p.version > vigente.version)) vigente = p;
  }
  return vigente ?? inicial;
}

/**
 * Fecha límite de resolución. El plazo siempre corre desde la creación original; se usa la política
 * vigente al registrar o al reclasificar por última vez, así una versión nueva no modifica casos activos
 * y reabrir conserva el vencimiento original.
 */
export function vencimiento(caso: Caso, politicas: Politica[]): string | undefined {
  if (caso.vence) return caso.vence;
  const referencia = (caso.historial ?? []).filter(h => h.accion === 'Clasificar').at(-1)?.fecha ?? caso.fecha;
  const politica = politicaVigente(politicas, caso.prioridad, referencia);
  return politica && new Date(new Date(caso.fecha).getTime() + politica.horas * 3600_000).toISOString();
}

export function estaVencido(caso: Caso, politicas: Politica[], ahora = new Date().toISOString()) {
  if (FINALIZADOS.includes(caso.estado)) return false;
  const limite = vencimiento(caso, politicas);
  return !!limite && limite < ahora;
}

/** Horas promedio desde el registro hasta la última resolución, solo para casos Resueltos o Cerrados. */
export function tiempoMedioHoras(casos: Caso[]): number | null {
  const duraciones = casos.filter(c => c.estado === 'Resuelta' || c.estado === 'Cerrada').flatMap(c => {
    const resuelto = (c.historial ?? []).filter(h => h.accion === 'Resolver').at(-1);
    return resuelto ? [(new Date(resuelto.fecha).getTime() - new Date(c.fecha).getTime()) / 3600_000] : [];
  });
  return duraciones.length ? duraciones.reduce((a, b) => a + b, 0) / duraciones.length : null;
}

/** Reconocer una alerta registra la acción de seguimiento; no cambia el estado de la solicitud. */
export function reconocerAlerta(caso: Caso, texto: string, autor: string, fecha = new Date().toISOString()): Caso {
  texto = texto.trim(); autor = autor.trim();
  if (!texto || texto.length > 1000 || !autor || autor.length > 100) throw new Error('Describe la acción de seguimiento.');
  return { ...caso, seguimiento: [...(caso.seguimiento ?? []), { fecha, autor, texto }] };
}

/* ---------- Vista del solicitante ---------- */

/** Solicitudes registradas por una persona, más recientes primero. */
export function deSolicitante(casos: Caso[], nombre: string): Caso[] {
  return casos.filter(c => c.solicitante === nombre).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
}

/** Solicitud activa cuyo último mensaje es de soporte: espera la respuesta de quien la registró. */
export function esperaRespuesta(caso: Caso): boolean {
  if (FINALIZADOS.includes(caso.estado)) return false;
  const ultimo = caso.comentarios?.at(-1);
  return !!ultimo && !!caso.solicitante && ultimo.autor !== caso.solicitante;
}

/* ---------- Atención del caso ---------- */

export const IMPACTOS = ['Una persona', 'Varias personas', 'Toda el área afectada'];
export const URGENCIAS = ['Puede esperar', 'Trabajo limitado', 'Trabajo detenido'];

/** Matriz impacto × urgencia (1 a 3 cada uno). */
export function prioridadPor(impacto: number, urgencia: number) {
  const puntuacion = impacto * urgencia;
  return puntuacion >= 9 ? 'Crítica' : puntuacion >= 6 ? 'Alta' : puntuacion >= 3 ? 'Media' : 'Baja';
}

/**
 * Clasifica la prioridad y asigna (o reasigna) el técnico en un solo cambio.
 * Una solicitud Nueva pasa a Asignada. El historial guarda autor, fecha, valores anteriores y nuevos.
 */
export function clasificarYAsignar(caso: Caso, impacto: number, urgencia: number, tecnico: string, motivo: string, autor: string, fecha = new Date().toISOString()): Caso {
  tecnico = tecnico.trim(); motivo = motivo.trim(); autor = autor.trim();
  const valida = (n: number) => Number.isInteger(n) && n >= 1 && n <= 3;
  if (!valida(impacto) || !valida(urgencia)) throw new Error('Indica impacto y urgencia entre 1 y 3.');
  if (!tecnico || tecnico.length > 100) throw new Error('Elige un técnico.');
  if (!motivo || motivo.length > 500 || !autor) throw new Error('Indica el motivo de la clasificación.');
  if (FINALIZADOS.includes(caso.estado)) throw new Error('No se puede clasificar una solicitud finalizada.');
  const prioridad = prioridadPor(impacto, urgencia);
  const cambios = [`Prioridad: ${caso.prioridad} → ${prioridad}`, `Técnico: ${caso.responsable ?? 'sin asignar'} → ${tecnico}`];
  return {
    ...caso, prioridad, responsable: tecnico, estado: caso.estado === 'Nueva' ? 'Asignada' : caso.estado,
    historial: [...(caso.historial ?? []), { fecha, accion: 'Clasificar', detalle: `${cambios.join(' · ')} (impacto ${impacto}, urgencia ${urgencia}). ${motivo} · ${autor}` }],
  };
}

/** Deja constancia de un avance de la atención, sin cambiar el estado. */
export function registrarActividad(caso: Caso, texto: string, autor: string, fecha = new Date().toISOString()): Caso {
  texto = texto.trim(); autor = autor.trim();
  if (!texto || texto.length > 1000 || !autor) throw new Error('Describe la actividad realizada.');
  if (caso.estado !== 'En atención') throw new Error('Solo se registran actividades durante la atención.');
  return { ...caso, historial: [...(caso.historial ?? []), { fecha, accion: 'Actividad', detalle: `${texto} · ${autor}` }] };
}

/** Diagnóstico y solución de la última resolución registrada. */
export function ultimaSolucion(caso: Caso): { diagnostico: string; solucion: string; fecha: string } | undefined {
  const registro = (caso.historial ?? []).filter(h => h.accion === 'Resolver').at(-1);
  const partes = registro?.detalle.match(/^Diagnóstico: ([\s\S]*) · Solución: ([\s\S]*)$/);
  return registro && partes ? { diagnostico: partes[1], solucion: partes[2], fecha: registro.fecha } : undefined;
}

export function modificarPropia(caso: Caso, autor: string, accion: 'Editar' | 'Cancelar', valor: string, fecha = new Date().toISOString()): Caso {
  if (!autor || caso.solicitante !== autor) throw new Error('Solo puede modificarla quien la registró.');
  if (!['Nueva', 'Asignada'].includes(caso.estado)) throw new Error('Solo puedes cambiar el caso antes de la atención.');
  const texto = valor.trim();
  if (!texto || texto.length > 2000) throw new Error('Ingresa entre 1 y 2000 caracteres.');
  const cambio = accion === 'Editar' ? { descripcion: texto } : { estado: 'Cancelada' };
  return { ...caso, ...cambio, historial: [...(caso.historial ?? []), { fecha, accion, detalle: autor + ' · ' + texto }] };
}
export function alertaReconocida(caso: Caso) {
  const ultimo = caso.seguimiento?.at(-1);
  if (!ultimo) return false;
  const reapertura = caso.historial?.filter(h => h.accion === 'Reabrir').at(-1);
  return !reapertura || Date.parse(ultimo.fecha) >= Date.parse(reapertura.fecha);
}
