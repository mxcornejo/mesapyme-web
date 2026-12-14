package cl.mesapyme.seguimiento;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.*;
import com.fasterxml.jackson.databind.ObjectMapper;

public class Receptor {
 private final JdbcTemplate db = new JdbcTemplate(new EmbeddedDatabaseBuilder()
    .setType(EmbeddedDatabaseType.H2).setName("seg;MODE=Oracle")
    .addScript("classpath:seguimiento.sql").build());
 private final Alertas api = new Alertas(db);
 public void entregar(byte[] json) throws Exception {
    var e = new ObjectMapper().findAndRegisterModules().readValue(json, Alertas.Evento.class);
    api.recibir(e);
    api.detectar();
    api.recibir(e);
    api.detectar();
 }
 public int contar(String tabla){
    return db.queryForObject("select count(*) from "+tabla,Integer.class);
 }
}
