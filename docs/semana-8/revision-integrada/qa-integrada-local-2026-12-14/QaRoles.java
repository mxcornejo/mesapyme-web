package cl.mesapyme.qa;
import java.net.*;
import java.net.http.*;
import java.time.*;
import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.web.context.WebServerApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.ConfigurableApplicationContext;

public final class QaRoles {
 static final String KEY="qa-ficticio-no-utilizar-fuera-de-local-37-38-42";
 static final HttpClient HC=HttpClient.newHttpClient();
 static final ObjectMapper JSON=new ObjectMapper();
 static void check(boolean b,String s){if(!b)throw new AssertionError(s);}
 static ConfigurableApplicationContext start(Class<?> c,String area,String schema,String... extra){
  var a=new ArrayList<>(List.of("--server.address=127.0.0.1","--server.port=0","--spring.profiles.active=qa-local","--spring.datasource.url=jdbc:h2:mem:qa-"+area+";MODE=Oracle;DB_CLOSE_DELAY=-1","--spring.datasource.username=sa","--spring.datasource.password=","--spring.sql.init.mode=always","--spring.sql.init.schema-locations=file:"+schema,"--spring.main.banner-mode=off","--logging.level.root=WARN"));
  a.addAll(List.of(extra)); return SpringApplication.run(c,a.toArray(String[]::new));
 }
 static String base(ConfigurableApplicationContext c){return "http://127.0.0.1:"+((WebServerApplicationContext)c).getWebServer().getPort();}
 static String post(String b,String path,String sub,String data) throws Exception{
  var r=HC.send(HttpRequest.newBuilder(URI.create(b+path)).header("X-Internal-Key",KEY).header("X-Sub",sub).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(data)).build(),HttpResponse.BodyHandlers.ofString());
  check(r.statusCode()>=200&&r.statusCode()<300,"HTTP "+r.statusCode()+" en "+path);return r.body();}
 static HttpResponse<String> request(String b,String path,String sub,String body)throws Exception{
  var builder=HttpRequest.newBuilder(URI.create(b+path)).header("X-Internal-Key",KEY).header("X-Sub",sub);
  if(body!=null)builder.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(body));
  return HC.send(builder.build(),HttpResponse.BodyHandlers.ofString());
 }
 static long create(String sol,String sub,String name)throws Exception{
  return JSON.readTree(post(sol,"/api/solicitudes",sub,"{\"titulo\":\""+name+"\",\"descripcion\":\"Caso ficticio\",\"categoria\":1}")).path("id").asLong();
 }
 static void pass(String id,String detalle){System.out.println("EVIDENCIA "+id+" "+Instant.now()+" "+detalle);}
 static Set<Long> list(String sol,String sub)throws Exception{
  var r=request(sol,"/api/solicitudes",sub,null);
  check(r.statusCode()==200,"Crear línea base de lista "+r.statusCode());
  var ids=new HashSet<Long>();
  for(var x:JSON.readTree(r.body()))ids.add(x.path("ID").asLong());
  return ids;
 }
 static Map<String,Object> read(JdbcTemplate db,long id){return db.queryForMap("select version,estado,descripcion,tecnico_id,(select count(*) from historial where solicitud_id=?) historia,(select count(*) from comentario where solicitud_id=?) comentarios,(select count(*) from resolucion where solicitud_id=?) resoluciones,(select count(*) from outbox where solicitud_id=?) eventos from solicitud where id=?",id,id,id,id,id);}
 static void reject(String id,String s,JdbcTemplate db,long c,String sub,String body,int expected,String desc)throws Exception{
  var before=read(db,c); var r=request(s,"/api/solicitudes/"+c,sub,body);
  check(r.statusCode()==expected,"Esperado "+expected+" para "+id+"; HTTP "+r.statusCode());
  check(read(db,c).equals(before),"Cambios persistidos en "+id);
  pass(id,desc+"; HTTP "+expected+"; datos, historial, comentarios, resoluciones y eventos sin cambios");
 }
 static String ass(int v,long t,String motivo){return "{\"version\":"+v+",\"accion\":\"Clasificar\",\"impacto\":2,\"urgencia\":2,\"tecnico\":"+t+",\"texto\":\""+motivo+"\"}";}
 public static void main(String[] a)throws Exception{
  check(KEY.equals(System.getenv("INTERNAL_KEY")),"Solo clave ficticia");
  try(var config=start(cl.mesapyme.configuracion.ConfiguracionApplication.class,"config",a[0]);var sol=start(cl.mesapyme.solicitudes.Application.class,"sol",a[1],"--CFG_URL="+base(config))){
   var db=sol.getBean(JdbcTemplate.class);String s=base(sol);
   String a1="demo|solicitante",a2="qa|sol2",t1="demo|tecnico",t2="qa|tec2",adm="demo|admin";
   db.update("insert into usuario(oidc_sub,nombre,rol) values(?,?,'SOLICITANTE')",a2,"Solicitante ficticio 2");
   db.update("insert into usuario(oidc_sub,nombre,rol) values(?,?,'TECNICO')",t2,"Técnico ficticio 2");
   long t1id=db.queryForObject("select id from usuario where oidc_sub=?",Long.class,t1), t2id=db.queryForObject("select id from usuario where oidc_sub=?",Long.class,t2);
   long uno=create(s,a1,"QA caso propio A"),dos=create(s,a2,"QA caso propio B");
   check(list(s,a1).equals(Set.of(uno))&&list(s,a2).equals(Set.of(dos))&&list(s,adm).equals(Set.of(uno,dos)),"Aislamiento por solicitante");
   pass("CP-11","dos solicitantes ficticios: cada lista mostró solo su caso; administración vio ambos");
   reject("CP-12",s,db,uno,a2,"{\"version\":1,\"accion\":\"Editar\",\"texto\":\"Texto de prueba\"}",403,"segundo solicitante no puede editar el caso ajeno");
   reject("CP-24",s,db,uno,a2,"{\"version\":1,\"accion\":\"Comentario\",\"texto\":\"Comentario ficticio\"}",403,"segundo solicitante no puede comentar el caso ajeno");
   reject("CP-17",s,db,uno,a1,ass(1,t1id,"Asignación de prueba"),403,"solicitante propietario no puede asignar");
   post(s,"/api/solicitudes/"+uno,adm,ass(1,t1id,"Asignación inicial QA"));
   check(list(s,t1).equals(Set.of(uno))&&list(s,t2).isEmpty(),"Bandejas anteriores");
   post(s,"/api/solicitudes/"+uno,t1,"{\"version\":2,\"accion\":\"Atender\"}");
   check("EN_ATENCION".equals(read(db,uno).get("ESTADO")),"Precondición: caso en atención");
   reject("CP-10",s,db,uno,a1,"{\"version\":3,\"accion\":\"Editar\",\"texto\":\"Edición tardía QA\"}",400,"no se permite edición tardía al titular");
   reject("CP-22",s,db,uno,a1,"{\"version\":3,\"accion\":\"Resolver\",\"diagnostico\":\"Diagnóstico QA\",\"solucion\":\"Solución QA\"}",403,"solicitante propietario no puede resolver");
   post(s,"/api/solicitudes/"+uno,adm,ass(3,t2id,"Reasignación QA por turno"));
   check(list(s,t1).isEmpty()&&list(s,t2).equals(Set.of(uno))&&"EN_ATENCION".equals(read(db,uno).get("ESTADO"))&&db.queryForObject("select count(*) from historial where solicitud_id=? and motivo like ?",Integer.class,uno,"%Reasignación QA por turno%")==1,"Traspaso y auditoría");
   pass("CP-16","segundo técnico recibe el caso, primero deja de verlo; estado En atención y motivo registrados");
   if(a.length==3){
    var worker=new ProcessBuilder("node",a[2],base(config),s).inheritIO().start();
    check(worker.waitFor()==0,"Fallo el ejercicio local de rutas web");
   }

  }
 }
}
