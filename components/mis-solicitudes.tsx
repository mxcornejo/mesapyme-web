"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, MessageSquare, Plus, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deSolicitante, esperaRespuesta, type Caso } from "@/lib/model";
import { Encabezado, Estado, Prioridad, fechaCorta, ir, type TituloRef } from "@/components/piezas";

const ESTADOS = ["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada", "Cancelada"];
const FINALIZADOS = ["Resuelta", "Cerrada", "Cancelada"];
const POR_PAGINA = 10;

/** Vista del solicitante: solo los casos que registró, con lo que requiere su atención. */
export function MisSolicitudes({ casos, nombre, tituloRef, onEjemplos }: { casos: Caso[]; nombre: string; tituloRef: TituloRef; onEjemplos: () => void }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);

  const mias = deSolicitante(casos, nombre);
  const q = busqueda.trim().replace(/^#/, "").toLocaleLowerCase("es-CL");
  const filtradas = mias.filter(c => (!estado || c.estado === estado) && (!q || String(c.id) === q || c.titulo.toLocaleLowerCase("es-CL").includes(q)));
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const visibles = filtradas.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const hayFiltros = !!(busqueda || estado);
  const limpiar = () => { setBusqueda(""); setEstado(""); setPagina(1); };

  const indicadores = [
    { label: "Activas", valor: mias.filter(c => !FINALIZADOS.includes(c.estado)).length, nota: "Aún en atención" },
    { label: "Esperando respuesta", valor: mias.filter(esperaRespuesta).length, nota: "Soporte te escribió" },
    { label: "Por confirmar", valor: mias.filter(c => c.estado === "Resuelta").length, nota: "Revisa la solución" },
  ];

  return <>
    <Encabezado tituloRef={tituloRef} titulo="Mis solicitudes"
      migas={<><a href="#/">Inicio</a><ChevronRight aria-hidden="true" /><span aria-current="page">Mis solicitudes</span></>}
      descripcion="Solo ves los casos que registraste. Sigue su avance y responde cuando soporte lo necesite."
      acciones={<Button asChild><a href="#/nueva"><Plus /> Nueva solicitud</a></Button>} />

    {casos.some(c => !c.solicitante) && <p className="aside-tip">Hay solicitudes creadas en la versión anterior sin solicitante registrado. Puedes consultarlas ingresando como administrador.</p>}

    <section className="stats stats-3" aria-label="Resumen de mis solicitudes">
      {indicadores.map(s => <div key={s.label} className="stat">
        <span className="stat-label">{s.label}</span>
        <strong className="stat-value">{s.valor}</strong>
        <span className="stat-note">{s.nota}</span>
      </div>)}
    </section>

    <section className="card" aria-labelledby="mis-titulo">
      <h2 id="mis-titulo" className="sr-only">Listado de mis solicitudes</h2>
      <div className="toolbar toolbar-mine">
        <label className="field">
          <span className="field-label">Buscar por número o asunto</span>
          <span className="search">
            <Search aria-hidden="true" />
            <Input type="search" value={busqueda} onChange={e => { setBusqueda(e.target.value); setPagina(1); }} placeholder="Escribe un número o asunto" />
          </span>
        </label>
        <label className="field">
          <span className="field-label">Estado</span>
          <select value={estado} onChange={e => { setEstado(e.target.value); setPagina(1); }}><option value="">Todos</option>{ESTADOS.map(e => <option key={e}>{e}</option>)}</select>
        </label>
      </div>

      {mias.length === 0 ? <div className="empty">
        <span className="empty-icon"><ClipboardList /></span>
        <strong>Aún no registras solicitudes</strong>
        <p>Cuando tengas un problema con un acceso o un equipo, regístralo aquí y sigue su atención hasta el cierre.</p>
        <div className="empty-actions">
          <Button asChild><a href="#/nueva"><Plus /> Registrar una solicitud</a></Button>
          {casos.length === 0 && process.env.NEXT_PUBLIC_MESA_MODE !== "oracle" && <Button type="button" variant="outline" onClick={onEjemplos}>Cargar ejemplos</Button>}
        </div>
      </div>
      : filtradas.length === 0 ? <div className="empty">
        <span className="empty-icon"><Search /></span>
        <strong>No hay coincidencias</strong>
        <p>Prueba con otro número, asunto o estado.</p>
        <div className="empty-actions"><Button type="button" variant="outline" onClick={limpiar}><RotateCcw /> Limpiar filtros</Button></div>
      </div>
      : <div className="table-wrap">
        <table className="table">
          <thead><tr><th scope="col">N.º</th><th scope="col">Asunto</th><th scope="col">Estado</th><th scope="col">Prioridad</th><th scope="col">Registrada</th><th scope="col"><span className="sr-only">Acción</span></th></tr></thead>
          <tbody>
            {visibles.map(c => <tr key={c.id} onClick={() => ir(`#/solicitud/${c.id}`)}>
              <td className="cell-id">#{c.id}</td>
              <td className="cell-subject">
                <a href={`#/solicitud/${c.id}`} onClick={e => e.stopPropagation()}>{c.titulo}</a>
                <span>{c.categoria}</span>
                {esperaRespuesta(c) && <span className="needs-reply"><MessageSquare aria-hidden="true" /> Soporte espera tu respuesta</span>}
                {c.estado === "Resuelta" && <span className="needs-reply"><MessageSquare aria-hidden="true" /> Confirma si quedó resuelto</span>}
              </td>
              <td data-label="Estado"><Estado estado={c.estado} /></td>
              <td data-label="Prioridad"><Prioridad prioridad={c.prioridad} /></td>
              <td data-label="Registrada" className="cell-date"><time dateTime={c.fecha}>{fechaCorta(c.fecha)}</time></td>
              <td data-label="Acción" className="cell-action"><a className="link-btn" href={`#/solicitud/${c.id}`} onClick={e => e.stopPropagation()}>Ver detalle <ChevronRight aria-hidden="true" /></a></td>
            </tr>)}
          </tbody>
        </table>
      </div>}

      {mias.length > 0 && <div className="table-foot">
        <span>{filtradas.length} {filtradas.length === 1 ? "resultado" : "resultados"} · Orden: más recientes · Página {actual} de {paginas}</span>
        <span className="pager">
          {hayFiltros && <button type="button" className="link-btn" onClick={limpiar}><RotateCcw /> Limpiar filtros</button>}
          <button type="button" className="icon-btn" aria-label="Página anterior" disabled={actual <= 1} onClick={() => setPagina(actual - 1)}><ChevronLeft /></button>
          <button type="button" className="icon-btn" aria-label="Página siguiente" disabled={actual >= paginas} onClick={() => setPagina(actual + 1)}><ChevronRight /></button>
        </span>
      </div>}
    </section>
  </>;
}
