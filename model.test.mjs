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
import { avanzar } from './lib/model.ts';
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
