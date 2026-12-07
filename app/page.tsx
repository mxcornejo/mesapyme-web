"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { avanzar, crearSolicitud, agregarComentario, filtrarCasos, exportarCsv, clasificar, type Caso } from "@/lib/model";

type Solicitud = Caso;
const clave = "mesapyme.solicitudes.v1";

function leer(): Solicitud[] {
  return JSON.parse(localStorage.getItem(clave) ?? "[]");
}

export default function Portal() {
  const [casos, setCasos] = useState<Solicitud[]>([]);
  const [categoria, setCategoria] = useState("Accesos");
  const [mensaje, setMensaje] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroPrioridad, setFiltroPrioridad] = useState("");
  const [filtroResponsable, setFiltroResponsable] = useState("");
  const visibles = filtrarCasos(casos, filtroEstado, filtroPrioridad, filtroResponsable);
  useEffect(() => {
    try { setCasos(leer()); }
    catch { setMensaje("No se pudieron cargar las solicitudes guardadas."); }
  }, []);

  function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    try {
      const anteriores = leer();
      const caso = crearSolicitud(String(datos.get("titulo")), String(datos.get("descripcion")),
        String(datos.get("categoria")), (anteriores[0]?.id ?? 0) + 1, new Date().toISOString());
      const nuevos = [caso, ...anteriores];
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos);
      setMensaje("Solicitud #" + caso.id + " registrada.");
      form.reset();
      setCategoria("Accesos");
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo registrar la solicitud.");
    }
  }

  function gestionar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    const boton = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
    try {
      const actuales = leer();
      const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const actualizado = avanzar(caso, boton.value, String(datos.get("detalle") ?? ""), String(datos.get("solucion") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? actualizado : item);
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos);
      setMensaje("Solicitud #" + id + " · " + actualizado.estado);
      form.reset();
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo actualizar.");
    }
  }

  function comentar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    try {
      const actuales = leer();
      const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const comentarios = agregarComentario(caso.comentarios ?? [], String(datos.get("autor") ?? ""), String(datos.get("comentario") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? { ...item, comentarios } : item);
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos); form.reset(); setMensaje("Comentario agregado a la solicitud #" + id + ".");
    } catch (error) { setMensaje(error instanceof Error ? error.message : "No se pudo guardar el comentario."); }
  }

  function priorizar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget; const datos = new FormData(form);
    try {
      const actuales = leer(); const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const actualizado = clasificar(caso, Number(datos.get("impacto")), Number(datos.get("urgencia")), String(datos.get("motivo") ?? ""), String(datos.get("clasificador") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? actualizado : item);
      localStorage.setItem(clave, JSON.stringify(nuevos)); setCasos(nuevos); form.reset();
      setMensaje("Prioridad actualizada para la solicitud #" + id + ".");
    } catch (error) { setMensaje(error instanceof Error ? error.message : "No se pudo clasificar."); }
  }

  function descargar() {
    const url = URL.createObjectURL(new Blob([exportarCsv(visibles)], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a"); enlace.href = url; enlace.download = "solicitudes-mesapyme.csv"; enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main>
    <h1>Mis solicitudes</h1>
    <p>Demostración local con datos ficticios. La información se guarda únicamente en este navegador; la identidad y los permisos aún no están integrados.</p>
    <section><h2>Nueva solicitud</h2>
      <form onSubmit={registrar}>
        <label>Asunto<Input required name="titulo" maxLength={150} /></label>
        <div className="campo-categoria">
          <label htmlFor="categoria">Categoría</label>
          <Select name="categoria" value={categoria} onValueChange={setCategoria}>
            <SelectTrigger id="categoria"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="Accesos">Accesos</SelectItem>
              <SelectItem value="Equipos">Equipos</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <label>Descripción<Textarea required name="descripcion" maxLength={2000} rows={3} /></label>
        <Button type="submit">Registrar solicitud</Button>
      </form>
    </section>
    <p role="status">{mensaje}</p>
    <section><h2>Seguimiento de solicitudes</h2>
      <p>Total: {casos.length} · Resultados: {visibles.length} · Cerradas: {casos.filter(c => c.estado === "Cerrada").length}</p>
      <div className="filtros">
        <label>Estado<select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}><option value="">Todos</option>{["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada"].map(e => <option key={e}>{e}</option>)}</select></label>
        <label>Prioridad<select value={filtroPrioridad} onChange={e => setFiltroPrioridad(e.target.value)}><option value="">Todas</option>{["Baja", "Media", "Alta", "Crítica"].map(e => <option key={e}>{e}</option>)}</select></label>
        <label>Responsable<Input value={filtroResponsable} onChange={e => setFiltroResponsable(e.target.value)} /></label>
      </div>
      <Button type="button" onClick={descargar}>Exportar resultados CSV</Button>
    </section>
    <section><h2>Solicitudes registradas</h2>
      {casos.length === 0 && <p>Todavía no tienes solicitudes.</p>}
      {casos.length > 0 && visibles.length === 0 && <p>No hay solicitudes que coincidan con los filtros.</p>}
      {visibles.map(caso => <details key={caso.id}>
        <summary>#{caso.id} · {caso.titulo} · {caso.estado}</summary>
        <p>{caso.categoria} · Prioridad {caso.prioridad}</p>
        <p>{new Date(caso.fecha).toLocaleString("es-CL")}<br />{caso.descripcion}</p>
        {caso.responsable && <p>Responsable: {caso.responsable}</p>}
        {!!caso.historial?.length && <><h3>Historial de atención</h3><ol>{caso.historial.map((paso, i) =>
          <li key={i}>{new Date(paso.fecha).toLocaleString("es-CL")} · {paso.accion} {paso.detalle}</li>)}</ol></>}
        {!['Resuelta', 'Cerrada', 'Cancelada'].includes(caso.estado) && <details><summary>Clasificar prioridad</summary>
          <p>Escala: 1 baja, 2 media, 3 alta. La prioridad resulta de multiplicar impacto por urgencia.</p>
          <form onSubmit={event => priorizar(event, caso.id)}>
            <label>Impacto<select name="impacto" defaultValue="2"><option>1</option><option>2</option><option>3</option></select></label>
            <label>Urgencia<select name="urgencia" defaultValue="2"><option>1</option><option>2</option><option>3</option></select></label>
            <label>Autor<Input name="clasificador" required maxLength={100}/></label>
            <label>Motivo<Input name="motivo" required maxLength={500}/></label>
            <Button>Actualizar prioridad</Button>
          </form></details>}
        <h3>Conversación</h3>
        {caso.comentarios?.length ? <ol>{caso.comentarios.map((comentario, i) => <li key={i}><strong>{comentario.autor}</strong> · {new Date(comentario.fecha).toLocaleString("es-CL")}<p>{comentario.texto}</p></li>)}</ol> : <p>Sin comentarios.</p>}
        <form onSubmit={event => comentar(event, caso.id)}>
          <label>Autor<Input required name="autor" maxLength={100}/></label>
          <label>Comentario<Textarea required name="comentario" maxLength={2000}/></label>
          <Button>Agregar comentario</Button>
        </form>
        {caso.estado !== "Cerrada" && <form key={caso.estado} onSubmit={event => gestionar(event, caso.id)}>
          {caso.estado === "Nueva" && <><label>Técnico responsable<Input required name="detalle" maxLength={100}/></label><Button value="Asignar">Asignar</Button></>}
          {caso.estado === "Asignada" && <Button value="Atender">Iniciar atención</Button>}
          {caso.estado === "En atención" && <><label>Diagnóstico<Textarea required name="detalle"/></label><label>Solución aplicada<Textarea required name="solucion"/></label><Button value="Resolver">Registrar solución</Button></>}
          {caso.estado === "Resuelta" && <><Button value="Confirmar">Confirmar y cerrar</Button><label>Motivo de reapertura<Input name="detalle"/></label><Button value="Reabrir">Reabrir solicitud</Button></>}
        </form>}
      </details>)}
    </section>
  </main>;
}
