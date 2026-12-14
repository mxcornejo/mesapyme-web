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

public final class QaPoliticas {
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
 static void policy(String conf,int h)throws Exception{post(conf,"/api/politicas","demo|admin","{\"prioridad\":\"MEDIA\",\"horas\":"+h+"}");}
 static long crear(String sol,int caso)throws Exception{
  return JSON.readTree(post(sol,"/api/solicitudes","demo|solicitante","{\"titulo\":\"Caso ficticio "+caso+"\",\"descripcion\":\"Prueba en memoria\",\"categoria\":1}")).path("id").asLong();
 }
 record Snapshot(int version,int plazo,long segundos){}
 static Snapshot snap(JdbcTemplate d,long id){
  return d.queryForObject("select politica_version,plazo_horas,creada_en,vence_en from solicitud where id=?",(r,i)->new Snapshot(r.getInt(1),r.getInt(2),Duration.between(r.getObject(3,OffsetDateTime.class),r.getObject(4,OffsetDateTime.class)).getSeconds()),id);
 }
 public static void main(String[] a)throws Exception{
  check(KEY.equals(System.getenv("INTERNAL_KEY")),"Solo clave ficticia");
  try(var config=start(cl.mesapyme.configuracion.ConfiguracionApplication.class,"config",a[0]);var sol=start(cl.mesapyme.solicitudes.Application.class,"sol",a[1],"--CFG_URL="+base(config))){
   var db=sol.getBean(JdbcTemplate.class); String c=base(config), s=base(sol);
   policy(c,4); long id1=crear(s,1); Snapshot bef=snap(db,id1);
   policy(c,6); long id2=crear(s,2);
   Snapshot left=snap(db,id1), right=snap(db,id2);
   check(id1!=id2&&bef.equals(left)&&left.equals(new Snapshot(2,4,14400))&&right.equals(new Snapshot(3,6,21600)),"Versiones y plazo deben preservarse");
   System.out.println("EVIDENCIA CP-33 "+Instant.now()+" Configuración y Solicitudes por HTTP real en localhost; caso 1 v2 / 4 h (sin cambio); caso 2 v3 / 6 h; verificado en H2");
  }
 }
}
