import test from 'node:test';
import assert from 'node:assert/strict';
import { crearSolicitud } from './lib/model.ts';
test('El alta normaliza el asunto e inicia el caso con prioridad media', () => {
  const caso = crearSolicitud(' Correo ', 'Acceso bloqueado', 'Accesos', 1, '2026-11-19');
  assert.deepEqual([caso.titulo, caso.estado, caso.prioridad], ['Correo', 'Nueva', 'Media']);
});
test('El formulario rechaza espacios vacíos y categorías desconocidas', () => {
  assert.throws(() => crearSolicitud('   ', 'Detalle', 'Accesos', 1, ''));
  assert.throws(() => crearSolicitud('Correo', 'Detalle', 'Servicios', 1, ''));
});
import { avanzar, agregarComentario, filtrarCasos, exportarCsv, clasificar } from './lib/model.ts';
test('Veinte tickets conservan su historial al resolver, reabrir y cerrar', () => {
  for (let id = 1; id <= 20; id++) {
    let caso = crearSolicitud('Correo', 'Bloqueado', 'Accesos', id, '2026-11-30');
    for (const [accion, detalle, solucion] of [['Asignar','Soporte'],['Atender',''],['Resolver','Bloqueo','Desbloqueo'],['Reabrir','Persiste'],['Resolver','Sesión vencida','Renovar sesión'],['Confirmar','']])
      caso = avanzar(caso, accion, detalle, solucion);
    assert.equal(caso.estado, 'Cerrada');
    assert.equal(caso.historial.length, 6);
    assert.match(caso.historial[2].detalle, /Desbloqueo/);
    assert.throws(() => avanzar(caso, 'Atender', ''));
  }
});
test('Validaciones de asignación, diagnóstico, solución y reapertura', () => {
  const nuevo = crearSolicitud('Correo','Bloqueado','Accesos',1,'');
  assert.throws(() => avanzar(nuevo,'Asignar',' '));
  const activo = avanzar(avanzar(nuevo,'Asignar','Soporte'),'Atender','');
  assert.throws(() => avanzar(activo,'Resolver','','Acción'));
  assert.throws(() => avanzar(activo,'Resolver','Causa',''));
  assert.throws(() => avanzar(avanzar(activo,'Resolver','Causa','Acción'),'Reabrir',' '));
});

test('Conversación conserva autor, fecha y contenido y rechaza entradas vacías', () => {
  const mensajes = agregarComentario([], ' Técnico ', ' Se revisó el acceso ', '2026-12-06T12:00:00Z');
  assert.deepEqual(mensajes[0], { autor: 'Técnico', texto: 'Se revisó el acceso', fecha: '2026-12-06T12:00:00Z' });
  assert.throws(() => agregarComentario(mensajes, ' ', 'Hola'));
  assert.throws(() => agregarComentario(mensajes, 'Ana', ' '));
});
test('Filtros combinan estado, prioridad y responsable, y el CSV protege fórmulas', () => {
  const casos = [{...crearSolicitud('=SUM(1,2)', 'Detalle', 'Accesos', 1, ''), responsable: 'María'}, {...crearSolicitud('Equipo', 'Detalle', 'Equipos', 2, ''), responsable: 'Luis', estado: 'Cerrada'}];
  assert.deepEqual(filtrarCasos(casos, 'Nueva', 'Media', 'MAR'), [casos[0]]);
  assert.equal(filtrarCasos(casos, 'Cerrada', '', 'MAR').length, 0);
  assert.match(exportarCsv([casos[0]]), /"'=SUM\(1,2\)"/);
  assert.doesNotMatch(exportarCsv([casos[0]]), /Equipo/);
});
test('Clasificación calcula prioridad, conserva motivo y rechaza solicitudes finalizadas', () => {
  const caso = crearSolicitud('Acceso', 'Bloqueo', 'Accesos', 1, '');
  const resultado = clasificar(caso, 3, 2, 'Afecta al equipo', 'Admin', '2026-12-06T12:00:00Z');
  assert.equal(resultado.prioridad, 'Alta');
  assert.match(resultado.historial[0].detalle, /Afecta al equipo/);
  assert.throws(() => clasificar(caso, 0, 2, 'motivo', 'Admin'));
  assert.throws(() => clasificar({...caso, estado: 'Cerrada'}, 2, 2, 'motivo', 'Admin'));
});
