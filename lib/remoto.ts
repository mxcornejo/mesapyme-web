import type {Caso,Categoria} from "./model";
import type {Configuracion,Rol} from "@/components/piezas";
export const remoto=process.env.NEXT_PUBLIC_MESA_MODE==="oracle";
export async function api(path:string, body?:unknown){
 const res=await fetch("/api/mesa/"+path,{cache:"no-store",...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
 if(!res.ok)throw new Error(({401:"Inicia sesión para continuar.",403:"Tu cuenta no tiene acceso a esta operación.",409:"Existe un cambio previo o duplicado. Actualiza la página.",400:"Revisa los campos ingresados."} as Record<number,string>)[res.status]??"No se pudo consultar el servicio. Reintenta.");
 return res.json();
}
const rol:Record<string,Rol>={ADMINISTRADOR:"Administrador",SOLICITANTE:"Solicitante",TECNICO:"Técnico"};
const prioridad:Record<string,string>={MEDIA:"Media",BAJA:"Baja",ALTA:"Alta",CRITICA:"Crítica"};
const estado:Record<string,string>={NUEVA:"Nueva",ASIGNADA:"Asignada",EN_ATENCION:"En atención",ESPERA_ANTECEDENTES:"En atención",RESUELTA:"Resuelta",CERRADA:"Cerrada",CANCELADA:"Cancelada"};
type Fila=Record<string,string>;
type Registro=Fila & {HISTORIAL:Fila[],COMENTARIOS:Fila[]};
export async function cargar(){
 const usuario=await api("yo");
 const admin=usuario.rol==="ADMINISTRADOR";
 const [categorias,politicas,filas,alertas,tecnicos]=await Promise.all([api("categorias"),api("politicas"),api("solicitudes"),admin?api("alertas"):[],admin?api("tecnicos"):[]]);
 const config:Configuracion={categorias:categorias.map((c:Categoria)=>({...c,descripcion:c.descripcion??""})),politicas:politicas.map((p:Fila)=>({prioridad:prioridad[p.PRIORIDAD],version:+p.VERSION,horas:+p.HORAS,desde:new Date(p.CREADA_EN).toISOString()}))};
 const casos:Caso[]=filas.map((f:Registro)=>{
  const alert=alertas.filter((a:Fila)=>+a.SOLICITUD_ID===+f.ID);
  return {id:+f.ID,version:+f.VERSION,titulo:f.TITULO,descripcion:f.DESCRIPCION,categoria:f.CATEGORIA,fecha:f.FECHA,vence:f.VENCE_EN,solicitante:f.SOLICITANTE,responsable:f.RESPONSABLE??undefined,estado:estado[f.ESTADO],prioridad:prioridad[f.PRIORIDAD],alerta:!!alert.length,
   historial:f.HISTORIAL.filter(h=>!["Crear","Comentario","Antecedentes"].includes(h.ACCION)).map(h=>({accion:h.ACCION,detalle:h.DETALLE,fecha:h.FECHA})),
   comentarios:f.COMENTARIOS.map(c=>({texto:c.TEXTO,autor:c.AUTOR,fecha:c.FECHA})),
   seguimiento:alert.filter((a:Fila)=>a.ACCION).map((a:Fila)=>({autor:"Administración",texto:a.ACCION,fecha:a.CREADO_EN}))};
 });
 return {usuario:{rol:rol[usuario.rol],nombre:usuario.nombre as string},config,casos,tecnicos:tecnicos as {id:number,nombre:string}[]};
}
export async function guardarCambios(prev:Configuracion,next:Configuracion){
 if(next.politicas.length>prev.politicas.length){
  const p=next.politicas.at(-1)!;
  return api("politicas",{prioridad:Object.keys(prioridad).find(k=>prioridad[k]===p.prioridad),horas:p.horas});
 }
 const i=next.categorias.findIndex((c,i)=>c!==prev.categorias[i]);
 if(i<0)return;
 const a=prev.categorias[i],b=next.categorias[i];
 const ruta=a?"/"+a.id+(a.activa===b.activa?"":b.activa?"/activar":"/desactivar"):"";
 return api("categorias"+ruta,{nombre:b.nombre,descripcion:b.descripcion});
}
