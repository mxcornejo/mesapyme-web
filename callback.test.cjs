const {test} = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const {NextRequest} = require('next/server');
const origin = 'https://portal.invalid';
const issuer = 'https://prueba.b2clogin.com';
const env = {APP_URL:origin,B2C_TENANT:'prueba',B2C_POLICY:'B2C_1_login',
 B2C_RESET_POLICY:'B2C_1_reset',ENTRA_CLIENT_ID:'demo',ENTRA_CLIENT_SECRET:'demo',
 SESSION_KEY:'x'.repeat(40),INTERNAL_KEY:'demo'};
const path = 'app/api/mesa/[...ruta]/route.ts';
const source = ts.transpileModule(fs.readFileSync(path,'utf8'),{
 compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}
}).outputText;
const api = {};
const calls = [];
const mockDiscovery = async url => {
 calls.push(url);
 assert.ok(url.endsWith('/.well-known/openid-configuration'));
 return Response.json({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',
  jwks_uri:issuer+'/keys',end_session_endpoint:issuer+'/logout'});
};
new Function('exports','require','process','fetch',source)(api,require,{env},mockDiscovery);
async function callback(mode,error,invalid=false){
 calls.length=0;
 const call=(route,query='',headers={})=>api.GET(new NextRequest(origin+'/api/mesa/'+route+query,{headers}),
  {params:Promise.resolve({ruta:[route]})});
 const start=await call(mode);
 const flow=start.cookies.get('__Host-mesa-flow');
 assert.ok(flow.secure && flow.httpOnly);
 const state=new URL(start.headers.get('location')).searchParams.get('state');
 assert.ok(state);
 const result=await call('callback','?'+new URLSearchParams({state:invalid?'incorrecto':state,
  error:'access_denied',error_description:error}),{cookie:flow.name+'='+flow.value});
 assert.equal(calls.length,2);
 assert.ok(calls.every(url=>url.includes('/B2C_1_'+mode+'/')));
 return result;
}
test('Olvido en login deriva al flujo de recuperación',async()=>{
 const res=await callback('login','AADB2C90118');
 assert.equal(res.headers.get('location'),origin+'/api/mesa/reset');
});
test('Cancelar recuperación vuelve al portal y descarta el flujo',async()=>{
 const res=await callback('reset','AADB2C90091');
 assert.equal(res.headers.get('location'),origin+'/');
 assert.equal(res.cookies.get('__Host-mesa-flow').maxAge,0);
});
for(const [mode,code] of [['login','AADB2C90118'],['reset','AADB2C90091']]){
 test('Rechaza estado incorrecto en '+mode,async()=>{
  const res=await callback(mode,code,true);
  assert.equal(res.status,401);
  assert.equal(res.headers.get('location'),null);
  assert.equal(res.cookies.getAll().length,0);
 });
}

test('Cerrar sesión elimina la cookie y la consulta posterior exige autenticación',async()=>{
 const res=await api.POST(new NextRequest(origin+'/api/mesa/salir',{method:'POST',headers:{origin}}),
  {params:Promise.resolve({ruta:['salir']})});
 assert.equal(res.cookies.get('__Host-mesa').maxAge,0);
 const after=await api.GET(new NextRequest(origin+'/api/mesa/solicitudes'),
  {params:Promise.resolve({ruta:['solicitudes']})});
 assert.equal(after.status,401);
});

test('AUT6 impide que un técnico modifique políticas antes de llamar a configuración',async()=>{
 const local={};
 const solic='https://solicitudes.invalid';
 const requests=[];
 const simulated=async url=>{
  if(url.startsWith(issuer+'/'))return mockDiscovery(url);
  requests.push(url);
  return Response.json({rol:'TECNICO'});
 };
 new Function('exports','require','process','fetch',source)(local,require,{env:{...env,SOL_URL:solic}},simulated);
 const data=Buffer.from(JSON.stringify({sub:'tecnico-ficticio',exp:Date.now()+60000})).toString('base64url');
 const sig=require('node:crypto').createHmac('sha256',env.SESSION_KEY).update(data).digest('base64url');
 const res=await local.POST(new NextRequest(origin+'/api/mesa/politicas',{method:'POST',
  headers:{origin,cookie:'__Host-mesa='+data+'.'+sig},body:JSON.stringify({prioridad:'MEDIA',horas:6})}),
  {params:Promise.resolve({ruta:['politicas']})});
 assert.equal(res.status,403);
 assert.deepEqual(requests,[solic+'/api/yo']);
});
