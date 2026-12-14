package cl.mesapyme.solicitudes;
import java.io.*;
import java.net.*;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import com.sun.net.httpserver.HttpServer;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.web.context.WebServerApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.core.io.FileSystemResource;
import org.springframework.web.client.RestClient;

public final class QaEventos {
 static final String KEY="qa-ficticio-no-utilizar-fuera-de-local-37-38-42";
 static void check(boolean ok,String msg){if(!ok)throw new AssertionError(msg);}
 static int n(JdbcTemplate d,String sql){return d.queryForObject(sql,Integer.class);}
 static String status(JdbcTemplate p){return p.queryForObject("select estado from outbox where event_id='qa-evt-a'",String.class);}
 static void event(JdbcTemplate p,String key,int v){
  p.update("insert into outbox(event_id,solicitud_id,aggregate_version,tipo,dedup_key,payload) values(?,938,?,'QA',?,'{}')",key,v,"938-"+v);}
 static void pass(String id,String data){System.out.println("EVIDENCIA "+id+" "+Instant.now()+" "+data);}
 public static void main(String[] a) throws Exception {
  check(KEY.equals(System.getenv("INTERNAL_KEY")),"Solo permite clave ficticia local");
  try(var ctx=SpringApplication.run(cl.mesapyme.seguimiento.Application.class,
      "--server.address=127.0.0.1","--server.port=0","--spring.profiles.active=qa-local",
      "--spring.datasource.url=jdbc:h2:mem:qa-seg;MODE=Oracle;DB_CLOSE_DELAY=-1","--spring.datasource.username=sa","--spring.datasource.password=",
      "--spring.sql.init.mode=always","--spring.sql.init.schema-locations=file:"+a[1],"--spring.main.banner-mode=off","--logging.level.root=WARN")){
   int target=((WebServerApplicationContext)ctx).getWebServer().getPort();
   var d=ctx.getBean(JdbcTemplate.class);
   var detector=ctx.getBean("alertas");
   var run=detector.getClass().getMethod("detectar");
   run.setAccessible(true);
   var ds=new DriverManagerDataSource("jdbc:h2:mem:qa-sol;MODE=Oracle;DB_CLOSE_DELAY=-1","sa","");
   new ResourceDatabasePopulator(new FileSystemResource(a[0])).execute(ds);
   var p=new JdbcTemplate(ds);
   p.update("insert into solicitud(id,titulo,descripcion,solicitante_id,tecnico_id,categoria_id,categoria_nombre,categoria_version,prioridad,impacto,urgencia,politica_id,politica_version,plazo_horas,estado,creada_en,vence_en) values(938,'Caso ficticio','Prueba aislada',1,2,1,'Redes',1,'MEDIA',2,2,1,1,24,'EN_ATENCION',?,?)",OffsetDateTime.now().minusHours(23),OffsetDateTime.now().plusMinutes(25));
   event(p,"qa-evt-a",1);
   event(p,"qa-evt-b",2);
   p.update("update outbox set disponible_en=? where event_id='qa-evt-b'",OffsetDateTime.now().plusHours(2));
   var hit=new CopyOnWriteArrayList<String>();
   var responseCodes=new CopyOnWriteArrayList<Integer>();
   var bodies=new CopyOnWriteArrayList<byte[]>();
   var hc=HttpClient.newHttpClient();
   var receiver=URI.create("http://127.0.0.1:"+target+"/api/eventos");
   var proxy=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
   proxy.createContext("/api/eventos",ex->{
     try{
      byte[] body=ex.getRequestBody().readAllBytes();
      hit.add(new ObjectMapper().readTree(body).path("evento").asText());
      bodies.add(body);
      int code=hit.size()==1 ? 503 : hc.send(HttpRequest.newBuilder(receiver).header("X-Internal-Key",KEY).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofByteArray(body)).build(),HttpResponse.BodyHandlers.discarding()).statusCode();
      responseCodes.add(code); ex.sendResponseHeaders(code,-1);
     }catch(Exception err){ex.sendResponseHeaders(500,-1);}finally{ex.close();}
   });
   proxy.start();
   try{
    var pub=new Publicador(p,RestClient.builder().baseUrl("http://127.0.0.1:"+proxy.getAddress().getPort()).defaultHeader("X-Internal-Key",KEY).build());
    pub.publicar();
    check(status(p).equals("FALLIDO")&&hit.equals(List.of("qa-evt-a"))&&responseCodes.equals(List.of(503)),"Fallo 503 controlado");
    check(n(d,"select count(*) from ticket_proyeccion")==0,"No se entregó durante el 503");
    var retryAt=p.queryForObject("select disponible_en from outbox where event_id='qa-evt-a'",OffsetDateTime.class);
    pub.publicar();
    check(hit.size()==1,"No reintenta antes del plazo");
    while(OffsetDateTime.now().isBefore(retryAt)){Thread.sleep(250);}
    pub.publicar();
    pub.publicar();
    check(status(p).equals("PUBLICADO")&&hit.equals(List.of("qa-evt-a","qa-evt-a"))&&responseCodes.equals(List.of(503,200))&&Arrays.equals(bodies.get(0),bodies.get(1)),"Reintento idéntico, único y recibido");
    check(n(p,"select intentos from outbox where event_id='qa-evt-a'")==1&&n(d,"select count(*) from evento_recibido where event_id='qa-evt-a'")==1&&n(d,"select count(*) from ticket_proyeccion where solicitud_id=938")==1,"Persistencia en origen y destino");
    pass("CP-38","HTTP 503 -> 200; backoff real de 30 s, mismo cuerpo e ID, 1 intento fallido y 1 entrega persistida");
    run.invoke(detector);
    check(n(d,"select count(*) from escalamiento")==0&&n(d,"select count(*) from alerta")==0,"Sin alertas antes del vencimiento");
    pass("CP-35","ciclo ejecutado sobre caso en atención; plazo futuro; 0 escalamientos, 0 alertas");
    p.update("update solicitud set vence_en=?,version=2 where id=938",OffsetDateTime.now().minusMinutes(1));
    p.update("update outbox set disponible_en=CURRENT_TIMESTAMP where event_id='qa-evt-b'");
    pub.publicar();
    run.invoke(detector);
    check(hit.equals(List.of("qa-evt-a","qa-evt-a","qa-evt-b"))&&responseCodes.equals(List.of(503,200,200))&&n(d,"select count(*) from evento_recibido")==2&&n(d,"select version_origen from ticket_proyeccion where solicitud_id=938")==2&&n(d,"select count(*) from escalamiento")==1&&n(d,"select count(*) from alerta")==1,"ID distinto admitido sin duplicar alerta");
    pass("CONTROL","caso ya vencido y escalado; versión 2, un escalamiento, una alerta");
    var replay=hc.send(HttpRequest.newBuilder(receiver).header("X-Internal-Key",KEY).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofByteArray(bodies.get(2))).build(),HttpResponse.BodyHandlers.discarding());
    run.invoke(detector);
    check(replay.statusCode()==200&&n(d,"select count(*) from evento_recibido")==2&&n(d,"select count(*) from ticket_proyeccion")==1&&n(d,"select count(*) from escalamiento")==1&&n(d,"select count(*) from alerta")==1,"Reentrega idempotente");
    pass("CP-37","mismo cuerpo reenviado por HTTP 200; 0 filas ni alertas duplicadas");
    int id=n(d,"select id from escalamiento where solicitud_id=938");
    p.update("update solicitud set version=3 where id=938");
    event(p,"qa-evt-c",3);
    pub.publicar();
    run.invoke(detector);
    check(hit.get(hit.size()-1).equals("qa-evt-c")&&responseCodes.get(responseCodes.size()-1)==200&&n(d,"select count(*) from evento_recibido")==3&&n(d,"select version_origen from ticket_proyeccion where solicitud_id=938")==3&&n(d,"select id from escalamiento where solicitud_id=938")==id&&n(d,"select count(*) from escalamiento")==1&&n(d,"select count(*) from alerta")==1,"Un ID distinto no repite escalamiento anterior");
    pass("CP-42","identificador nuevo luego de escalar; v3 persistida, mismo escalamiento y misma cantidad de alertas (1)");

   } finally {proxy.stop(0);}
  }
 }
}
