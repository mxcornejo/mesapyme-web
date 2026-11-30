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
