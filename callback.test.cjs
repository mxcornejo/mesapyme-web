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
 const flow=start.cookies.get('__Host-mesa-flow-'+stateOf(start));
 assert.ok(flow.secure && flow.httpOnly);
 const state=new URL(start.headers.get('location')).searchParams.get('state');
 assert.ok(state);
 const result=await call('callback','?'+new URLSearchParams({state:invalid?'incorrecto':state,
  error:'access_denied',error_description:error}),{cookie:flow.name+'='+flow.value});
 assert.equal(calls.length,invalid?1:2);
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
 assert.equal(res.cookies.getAll().find(c=>c.name.startsWith('__Host-mesa-flow-')).maxAge,0);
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

const getRoute=(route,query='',cookie='')=>api.GET(
 new NextRequest(origin+'/api/mesa/'+route+query,{headers:{cookie}}),
 {params:Promise.resolve({ruta:[route]})});
const stateOf=res=>new URL(res.headers.get('location')).searchParams.get('state');
const cancelQuery=res=>'?'+new URLSearchParams({state:stateOf(res),error:'access_denied',error_description:'AADB2C90091'});
test('D-I01: un segundo inicio no invalida el retorno pendiente de la primera pestaña',async()=>{
 for(const mode of ['login','reset']){
  const first=await getRoute('login');
  const second=await getRoute(mode,'',first.cookies.toString());
  const jar=new Map([...first.cookies.getAll(),...second.cookies.getAll()].map(c=>[c.name,c.value]));
  for(const start of [first,second]){
   const result=await getRoute('callback',cancelQuery(start),Array.from(jar,([k,v])=>k+'='+v).join('; '));
   assert.equal(result.status,307);
   const cleared=result.cookies.getAll().find(c=>c.maxAge===0);
   assert.ok(jar.delete(cleared.name));
   assert.equal(result.cookies.has('__Host-mesa'),false);
  }
 }
});
test('D-I01: sin estado válido no inicia sesión y solo comunica la etapa',async()=>{
 const start=await getRoute('login');
 const result=await getRoute('callback',cancelQuery(start));
 assert.equal(result.status,401);
 assert.equal(result.headers.get('X-Mesa-Stage'),'flow');
 assert.deepEqual(await result.json(),{error:401,referencia:'MP01'});
 assert.equal(result.cookies.getAll().length,0);
});
test('D-I01: limita intentos pendientes sin eliminar la sesión activa',async()=>{
 const cookies=Array.from({length:6},(_,i)=>'__Host-mesa-flow-'+i+'=pendiente');
 const start=await getRoute('login','',[...cookies,'__Host-mesa=activa'].join('; '));
 assert.equal(start.cookies.getAll().filter(c=>c.maxAge===0).length,1);
 assert.equal(start.cookies.has('__Host-mesa'),false);
});
test('D-I01: el primer acceso completa la sesión con un segundo intento pendiente',async()=>{
 const crypto=require('node:crypto');
 const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
 const first=await getRoute('login');
 const second=await getRoute('login','',first.cookies.toString());
 const nonce=new URL(first.headers.get('location')).searchParams.get('nonce');
 const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const head=encode({alg:'RS256',kid:'local'});
 const body=encode({nonce,iss:issuer,aud:env.ENTRA_CLIENT_ID,tfp:env.B2C_POLICY,
  sub:'prueba',exp:Math.floor(Date.now()/1000)+300});
 const signed=head+'.'+body;
 const signature=crypto.sign('RSA-SHA256',Buffer.from(signed),privateKey).toString('base64url');
 const local={};
 const mock=async url=>{
  if(url===issuer+'/token')return Response.json({id_token:signed+'.'+signature});
  if(url===issuer+'/keys')return Response.json({keys:[{...publicKey.export({format:'jwk'}),kid:'local'}]});
  return mockDiscovery(url);
 };
 new Function('exports','require','process','fetch',source)(local,require,{env},mock);
 const cookie=[first.cookies.toString(),second.cookies.toString()].join('; ');
 const req=new NextRequest(origin+'/api/mesa/callback?code=prueba&state='+stateOf(first),{headers:{cookie}});
 const res=await local.GET(req,{params:Promise.resolve({ruta:['callback']})});
 assert.equal(res.status,307);
 assert.ok(res.cookies.get('__Host-mesa').httpOnly);
 assert.equal(res.cookies.get('__Host-mesa-flow-'+stateOf(first)).maxAge,0);
 assert.equal(res.cookies.has('__Host-mesa-flow-'+stateOf(second)),false);
});

for(const [category,ref] of [['invalid_client','MP04'],['invalid_grant','MP05'],['other','MP03']]){
 test('D-I01: referencia segura de intercambio '+ref,async()=>{
  const start=await getRoute('login');
  const local={};
  const mock=async url=>url===issuer+'/token'
   ?Response.json({error:category,error_description:'dato privado'},{status:400}):mockDiscovery(url);
  new Function('exports','require','process','fetch',source)(local,require,{env},mock);
  const req=new NextRequest(origin+'/api/mesa/callback?code=prueba&state='+stateOf(start),
   {headers:{cookie:start.cookies.toString()}});
  const res=await local.GET(req,{params:Promise.resolve({ruta:['callback']})});
  assert.equal(res.status,401);
  assert.deepEqual(await res.json(),{error:401,referencia:ref});
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal(res.cookies.has('__Host-mesa'),false);
 });
}
