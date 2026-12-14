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

import { categoriasIniciales, guardarCategoria, cambiarEstadoCategoria, politicasIniciales, nuevaVersionPolitica, vencimiento, estaVencido, tiempoMedioHoras, reconocerAlerta } from './lib/model.ts';
test('Categorías: crear, editar, evitar duplicados y mantener al menos una activa', () => {
  let cats = guardarCategoria(categoriasIniciales(), ' Software ', 'Programas', '');
  assert.equal(cats.length, 3);
  assert.throws(() => guardarCategoria(cats, 'accesos', '', ''));
  cats = guardarCategoria(cats, 'Aplicaciones', 'Programas', 'Software');
  assert.equal(cats[2].nombre, 'Aplicaciones');
  cats = cambiarEstadoCategoria(cambiarEstadoCategoria(cats, 'Accesos', false), 'Equipos', false);
  assert.throws(() => cambiarEstadoCategoria(cats, 'Aplicaciones', false));
  assert.throws(() => crearSolicitud('Correo', 'Detalle', 'Accesos', 1, '', cats.filter(c => c.activa).map(c => c.nombre)));
});
test('Una nueva versión de plazo no cambia el vencimiento de los casos ya registrados', () => {
  const caso = { ...crearSolicitud('Correo', 'Detalle', 'Accesos', 1, '2026-12-01T10:00:00.000Z'), prioridad: 'Alta' };
  let politicas = politicasIniciales();
  assert.equal(vencimiento(caso, politicas), '2026-12-01T18:00:00.000Z');
  politicas = nuevaVersionPolitica(politicas, 'Alta', 2, '2026-12-02T00:00:00.000Z');
  assert.equal(politicas.at(-1).version, 2);
  assert.equal(vencimiento(caso, politicas), '2026-12-01T18:00:00.000Z');
  assert.ok(estaVencido(caso, politicas, '2026-12-01T19:00:00.000Z'));
  assert.ok(!estaVencido({ ...caso, estado: 'Resuelta' }, politicas, '2026-12-05T00:00:00.000Z'));
  assert.throws(() => nuevaVersionPolitica(politicas, 'Alta', 0));
});
test('Tiempo medio usa la última resolución y la alerta reconocida no cambia el estado', () => {
  let caso = crearSolicitud('Correo', 'Detalle', 'Accesos', 1, '2026-12-01T00:00:00.000Z');
  caso = avanzar(avanzar(caso, 'Asignar', 'Diego', '', '2026-12-01T01:00:00.000Z'), 'Atender', '', '', '2026-12-01T02:00:00.000Z');
  assert.equal(tiempoMedioHoras([caso]), null);
  caso = avanzar(caso, 'Resolver', 'Causa', 'Acción', '2026-12-01T06:00:00.000Z');
  assert.equal(tiempoMedioHoras([caso]), 6);
  const reconocido = reconocerAlerta(caso, ' Coordinar ', 'Admin', '2026-12-02T00:00:00.000Z');
  assert.equal(reconocido.estado, caso.estado);
  assert.equal(reconocido.seguimiento[0].texto, 'Coordinar');
  assert.throws(() => reconocerAlerta(caso, ' ', 'Admin'));
});

test('El promedio de dos resoluciones de 2 y 4 horas es 3 horas', () => {
  const inicio = '2026-12-01T00:00:00.000Z';
  const resolver = (id, hora) => {
    let caso = crearSolicitud('Prueba', 'Detalle', 'Accesos', id, inicio);
    caso = avanzar(avanzar(caso, 'Asignar', 'Diego', '', inicio), 'Atender', '', '', inicio);
    return avanzar(caso, 'Resolver', 'Diagnóstico', 'Solución', `2026-12-01T0${hora}:00:00.000Z`);
  };
  assert.equal(tiempoMedioHoras([resolver(1, 2), resolver(2, 4)]), 3);
});

import { deSolicitante, esperaRespuesta } from './lib/model.ts';
test('El solicitante ve solo sus casos y sabe cuándo soporte espera su respuesta', () => {
  const propio = { ...crearSolicitud('Correo', 'Detalle', 'Accesos', 1, '2026-12-01T00:00:00Z'), solicitante: 'Ana' };
  const reciente = { ...crearSolicitud('Equipo', 'Detalle', 'Equipos', 2, '2026-12-02T00:00:00Z'), solicitante: 'Ana' };
  const ajeno = { ...crearSolicitud('Impresora', 'Detalle', 'Equipos', 3, '2026-12-03T00:00:00Z'), solicitante: 'Luis' };
  assert.deepEqual(deSolicitante([propio, ajeno, reciente], 'Ana').map(c => c.id), [2, 1]);
  assert.equal(esperaRespuesta(propio), false);
  const conPregunta = { ...propio, comentarios: agregarComentario([], 'Diego', '¿Desde cuándo ocurre?') };
  assert.equal(esperaRespuesta(conPregunta), true);
  assert.equal(esperaRespuesta({ ...conPregunta, comentarios: agregarComentario(conPregunta.comentarios, 'Ana', 'Desde ayer') }), false);
  assert.equal(esperaRespuesta({ ...conPregunta, estado: 'Resuelta' }), false);
});

import { clasificarYAsignar, registrarActividad, ultimaSolucion, prioridadPor } from './lib/model.ts';
test('Clasificar y asignar registra valores anteriores y nuevos, y el plazo corre desde la creación', () => {
  const caso = crearSolicitud('Equipo', 'Se reinicia', 'Equipos', 1, '2026-12-01T00:00:00.000Z');
  const politicas = politicasIniciales();
  assert.equal(vencimiento(caso, politicas), '2026-12-02T00:00:00.000Z');
  const clasificado = clasificarYAsignar(caso, 3, 2, 'Diego Soto', 'Afecta a ventas', 'Admin', '2026-12-01T05:00:00.000Z');
  assert.deepEqual([clasificado.prioridad, clasificado.estado, clasificado.responsable], ['Alta', 'Asignada', 'Diego Soto']);
  assert.match(clasificado.historial[0].detalle, /Media → Alta.*sin asignar → Diego Soto/);
  assert.equal(vencimiento(clasificado, politicas), '2026-12-01T08:00:00.000Z');
  const reasignado = clasificarYAsignar(avanzar(clasificado, 'Atender', ''), 1, 1, 'Camila Rojas', 'Carga del equipo', 'Admin');
  assert.deepEqual([reasignado.estado, reasignado.prioridad], ['En atención', 'Baja']);
  assert.throws(() => clasificarYAsignar(caso, 4, 1, 'Diego', 'x', 'Admin'));
  assert.throws(() => clasificarYAsignar(caso, 1, 1, ' ', 'x', 'Admin'));
  assert.equal(prioridadPor(3, 3), 'Crítica');
});
test('Actividad solo durante la atención y la solución se lee del historial', () => {
  let caso = avanzar(avanzar(crearSolicitud('Correo', 'Bloqueado', 'Accesos', 1, ''), 'Asignar', 'Diego'), 'Atender', '');
  assert.throws(() => registrarActividad(caso, ' ', 'Diego'));
  caso = registrarActividad(caso, 'Revisé los registros', 'Diego');
  assert.equal(caso.historial.at(-1).accion, 'Actividad');
  assert.equal(ultimaSolucion(caso), undefined);
  caso = avanzar(caso, 'Resolver', 'Cuenta bloqueada', 'Se desbloqueó · y se verificó');
  assert.deepEqual([ultimaSolucion(caso).diagnostico, ultimaSolucion(caso).solucion], ['Cuenta bloqueada', 'Se desbloqueó · y se verificó']);
  assert.throws(() => registrarActividad(caso, 'Algo', 'Diego'));
});

import { modificarPropia, alertaReconocida } from './lib/model.ts';
const propio = {...crearSolicitud('Correo','Sin acceso','Accesos',8,'2026-12-01T00:00:00.000Z'),solicitante:'Ana'};
test('CP-08 y CP-09 mantienen ID e historial y no cuentan canceladas vencidas',()=>{
  const editado = modificarPropia(propio,'Ana','Editar',' Bloqueada ');
  assert.equal(editado.descripcion,'Bloqueada');
  const cancelado = modificarPropia(avanzar(editado,'Asignar','Diego'),'Ana','Cancelar','Duplicado');
  assert.deepEqual([cancelado.id,cancelado.estado,cancelado.historial.length],[8,'Cancelada',3]);
  assert.equal(estaVencido(cancelado,politicasIniciales(),'2026-12-10'),false);
  assert.throws(()=>avanzar(cancelado,'Atender',''));
});
test('CP-10 y CP-12 deniegan edición tardía o ajena en el modelo',()=>{
  const atendido = avanzar(avanzar(propio,'Asignar','Diego'),'Atender','');
  for(const accion of ['Editar','Cancelar']){
    assert.throws(()=>modificarPropia(atendido,'Ana',accion,'Cambio'));
    assert.throws(()=>modificarPropia(propio,'Otro',accion,'Cambio'));
    assert.throws(()=>modificarPropia(propio,'Ana',accion,' '));
  }
});
test('CP-41 vuelve a dejar pendiente el seguimiento tras reabrir',()=>{
  const activo = avanzar(avanzar(propio,'Asignar','Diego'),'Atender','');
  const visto = reconocerAlerta(activo,'Priorizar','Admin','2026-12-03T11:00:00Z');
  assert.equal(alertaReconocida(visto),true);
  const abierto = avanzar(avanzar(visto,'Resolver','Causa','Acción','2026-12-03T12:00:00Z'),'Reabrir','Persiste','','2026-12-03T13:00:00Z');
  assert.equal(alertaReconocida(abierto),false);
  assert.equal(abierto.seguimiento.length,1);
  assert.equal(alertaReconocida(reconocerAlerta(abierto,'Revisar','Admin','2026-12-03T14:00:00Z')),true);
});
