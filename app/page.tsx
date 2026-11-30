"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { avanzar, crearSolicitud, type Caso } from "@/lib/model";

type Solicitud = Caso;
const clave = "mesapyme.solicitudes.v1";

function leer(): Solicitud[] {
  return JSON.parse(localStorage.getItem(clave) ?? "[]");
}

export default function Portal() {
  const [casos, setCasos] = useState<Solicitud[]>([]);
  const [categoria, setCategoria] = useState("Accesos");
  const [mensaje, setMensaje] = useState("");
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

  return <main>
    <h1>Mis solicitudes</h1>
    <p>Demostración local. Registra un caso con datos ficticios.</p>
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
    <section><h2>Solicitudes registradas</h2>
      {casos.length === 0 && <p>Todavía no tienes solicitudes.</p>}
      {casos.map(caso => <details key={caso.id}>
        <summary>#{caso.id} · {caso.titulo} · {caso.estado}</summary>
        <p>{caso.categoria} · Prioridad {caso.prioridad}</p>
        <p>{new Date(caso.fecha).toLocaleString("es-CL")}<br />{caso.descripcion}</p>
        {caso.responsable && <p>Responsable: {caso.responsable}</p>}
        {!!caso.historial?.length && <><h3>Historial de atención</h3><ol>{caso.historial.map((paso, i) =>
          <li key={i}>{new Date(paso.fecha).toLocaleString("es-CL")} · {paso.accion} {paso.detalle}</li>)}</ol></>}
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
