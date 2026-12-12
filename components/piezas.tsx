"use client";

import type { ReactNode, RefObject } from "react";
import { categoriasIniciales, politicasIniciales, type Caso, type Categoria, type Politica } from "@/lib/model";

/* ---------- Almacenamiento local (demostración) ---------- */

export const CLAVE = "mesapyme.solicitudes.v1";
const CLAVE_CONFIG = "mesapyme.configuracion.v1";
const CLAVE_SESION = "mesapyme.sesion.v1";

export const TECNICOS = ["Diego Soto", "Camila Rojas", "Javiera Muñoz"];
export type Rol = "Técnico" | "Solicitante" | "Administrador";
export type Sesion = { rol: Rol; nombre?: string; tecnico?: string };
/** Identidad ficticia de cada rol en la demostración (no hay proveedor de identidad real). */
export const NOMBRES: Record<Rol, string> = { Técnico: TECNICOS[0], Solicitante: "Ana Pérez", Administrador: "Administración" };
export type Configuracion = { categorias: Categoria[]; politicas: Politica[] };

export const leer = (): Caso[] => JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
export const guardar = (casos: Caso[]) => localStorage.setItem(CLAVE, JSON.stringify(casos));

/** Lee la configuración; si falta o está dañada, parte de la inicial. */
export function leerConfig(): Configuracion {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE_CONFIG) ?? "null") as Configuracion | null;
    if (guardada?.categorias?.length && guardada.politicas?.length) return guardada;
  } catch { /* se usa la inicial */ }
  return { categorias: categoriasIniciales(), politicas: politicasIniciales() };
}
export const guardarConfig = (config: Configuracion) => localStorage.setItem(CLAVE_CONFIG, JSON.stringify(config));

export function leerSesion(): Sesion | null {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? "null") as Sesion | null;
    return sesion && (sesion.rol === "Solicitante" || sesion.rol === "Administrador" || (sesion.rol === "Técnico" && TECNICOS.includes(sesion.tecnico ?? ""))) ? sesion : null;
  } catch { return null; }
}
export const guardarSesion = (sesion: Sesion | null) =>
  sesion ? localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion)) : localStorage.removeItem(CLAVE_SESION);

/* ---------- Formato ---------- */

export const fecha = (iso: string) => new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
export const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
export const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
export const hora = (d = new Date()) => d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false });
export const iniciales = (nombre: string) => nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
export const ir = (hash: string) => { window.location.hash = hash; };

/* ---------- Piezas pequeñas ---------- */

export const Estado = ({ estado }: { estado: string }) => <span className="badge" data-estado={estado}>{estado}</span>;
export const Prioridad = ({ prioridad }: { prioridad: string }) => <span className="priority" data-prioridad={prioridad}>{prioridad}</span>;
export const Persona = ({ nombre }: { nombre?: string }) => nombre
  ? <span className="person"><span className="avatar" aria-hidden="true">{iniciales(nombre)}</span>{nombre}</span>
  : <span className="unassigned">Sin asignar</span>;

export function Campo({ etiqueta, ayuda, children, className = "" }: { etiqueta: ReactNode; ayuda?: string; children: ReactNode; className?: string }) {
  return <label className={"field " + className}><span className="field-label">{etiqueta}</span>{children}{ayuda && <span className="field-hint">{ayuda}</span>}</label>;
}

export type TituloRef = RefObject<HTMLHeadingElement | null>;

export function Encabezado({ titulo, migas, descripcion, acciones, etiquetas, tituloRef }: { titulo: ReactNode; migas: ReactNode; descripcion?: ReactNode; acciones?: ReactNode; etiquetas?: ReactNode; tituloRef: TituloRef }) {
  return <header className="page-head">
    <div>
      <nav className="crumbs" aria-label="Ruta">{migas}</nav>
      <h1 ref={tituloRef} tabIndex={-1}>{titulo}</h1>
      {etiquetas && <div className="tags">{etiquetas}</div>}
      {descripcion && <p className="page-lede">{descripcion}</p>}
    </div>
    {acciones && <div className="page-actions">{acciones}</div>}
  </header>;
}

export function descargarCsv(contenido: string, nombre: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8" }));
  const enlace = document.createElement("a"); enlace.href = url; enlace.download = nombre; enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
