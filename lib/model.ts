export function crearSolicitud(titulo: string, descripcion: string, categoria: string, id: number, fecha: string) {
  titulo = titulo.trim();
  descripcion = descripcion.trim();
  if (!titulo || !descripcion || titulo.length > 150 || descripcion.length > 2000)
    throw new Error('Ingresa un asunto y una descripción válidos.');
  if (!['Accesos', 'Equipos'].includes(categoria)) throw new Error('Categoría inválida.');
  return { id, titulo, descripcion, categoria, fecha, estado: 'Nueva', prioridad: 'Media' };
}

export type Caso = ReturnType<typeof crearSolicitud> & {
  responsable?: string;
  comentarios?: Comentario[];
  historial?: { fecha: string; accion: string; detalle: string }[];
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
  const puntuacion = impacto * urgencia;
  const prioridad = puntuacion >= 9 ? 'Crítica' : puntuacion >= 6 ? 'Alta' : puntuacion >= 3 ? 'Media' : 'Baja';
  return { ...caso, prioridad, historial: [...(caso.historial ?? []), { fecha, accion: 'Clasificar', detalle: `Impacto ${impacto}, urgencia ${urgencia}, prioridad ${prioridad}. ${motivo.trim()} · ${autor.trim()}` }] };
}
