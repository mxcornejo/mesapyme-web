const {createRequire}=require('node:module');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const req=createRequire(process.cwd()+'/mesapyme-web/package.json');
const ts=req('typescript'), {NextRequest}=req('next/server');
const [CFG_URL,SOL_URL]=process.argv.slice(2);
for(const x of [CFG_URL,SOL_URL])assert.equal(new URL(x).hostname,'127.0.0.1');
const APP_URL='https://portal.invalid', oidc='https://prueba.b2clogin.com';
const env={CFG_URL,SOL_URL,APP_URL,B2C_TENANT:'prueba',B2C_POLICY:'B2C_1_login',ENTRA_CLIENT_ID:'qa',ENTRA_CLIENT_SECRET:'qa-ficticio',SESSION_KEY:'local-only-qa-fixture'.repeat(3),INTERNAL_KEY:'qa-ficticio-no-utilizar-fuera-de-local-37-38-42'};
const calls=[];
const fetchQA=async(u,o)=>{
 if(u.startsWith(oidc+'/')&&u.endsWith('/.well-known/openid-configuration')){
  return Response.json({issuer:oidc,authorization_endpoint:oidc+'/authorize',token_endpoint:oidc+'/token',jwks_uri:oidc+'/keys',end_session_endpoint:oidc+'/logout'});
 }
 assert.ok([CFG_URL,SOL_URL].some(x=>u.startsWith(x+'/api/')));
 calls.push(new URL(u).pathname);return fetch(u,o);
};
const js=ts.transpileModule(fs.readFileSync('mesapyme-web/app/api/mesa/[...ruta]/route.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const api={};
new Function('exports','require','process','fetch',js)(api,req,{env},fetchQA);
function fixture(sub){
 const d=Buffer.from(JSON.stringify({sub,exp:Date.now()+60000})).toString('base64url');
 return '__Host-mesa='+d+'.'+createHmac('sha256',env.SESSION_KEY).update(d).digest('base64url');
}
const call=(name,method='GET',cookie='',query='',body)=>api[method](new NextRequest(APP_URL+'/api/mesa/'+name+query,{method,headers:{origin:APP_URL,cookie},body:body&&JSON.stringify(body)}),{params:Promise.resolve({ruta:[name]})});
(async()=>{
 const start=await call('login');
 const state=new URL(start.headers.get('location')).searchParams.get('state');
 const flow=start.cookies.get('__Host-mesa-flow');
 const result=await call('callback','GET',flow.name+'='+flow.value,'?'+new URLSearchParams({state,error:'access_denied',error_description:'Identidad ficticia: acceso rechazado por el proveedor simulado'}));
 assert.equal(result.status,401);
 assert.equal(result.cookies.get('__Host-mesa'),undefined);
 assert.equal((await call('solicitudes')).status,401);
 console.log('EVIDENCIA CP-02 '+new Date().toISOString()+' rechazo del proveedor simulado con estado válido; portal 401 sin crear sesión; no prueba credenciales en Microsoft');
 const body={prioridad:'MEDIA',horas:6};
 const list=async()=>await (await fetch(CFG_URL+'/api/politicas',{headers:{'X-Internal-Key':env.INTERNAL_KEY}})).json();
 const before=await list();
 calls.length=0;
 const denied=await call('politicas','POST',fixture('demo|tecnico'),'',body);
 assert.equal(denied.status,403); assert.deepEqual(calls,['/api/yo']); assert.deepEqual(await list(),before);
 calls.length=0;
 const accepted=await call('politicas','POST',fixture('demo|admin'),'',body);
 assert.equal(accepted.status,200); assert.deepEqual(calls,['/api/yo','/api/politicas']);
 const after=await list(); assert.equal(after.length,before.length+1);
 assert.equal(after.at(-1).HORAS,6);
 console.log('EVIDENCIA CP-34 '+new Date().toISOString()+' ruta web con identidades ficticias: técnico 403 y política intacta; administrador 200 y una versión nueva en Configuración local');
})().catch(e=>{console.error(e);process.exitCode=1;});
