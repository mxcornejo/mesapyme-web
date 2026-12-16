import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, createHmac, timingSafeEqual, createPublicKey, verify } from "node:crypto";

const cookie = { httpOnly:true, secure:true, sameSite:"lax" as const, path:"/" };
const random = () => randomBytes(32).toString("base64url");
function firma(data:string) {
  return createHmac("sha256",process.env.SESSION_KEY!).update(data).digest("base64url");
}
type Contexto={params:Promise<{ruta:string[]}>};
const error=(status:number)=>NextResponse.json({error:status},{status});
// Cada pestaña conserva su propio estado, verificador PKCE y nonce durante diez minutos.
const flowPrefix="__Host-mesa-flow-";
function unauthorized(stage:string){
 const res=error(401);
 res.headers.set("X-Mesa-Stage",stage);
 res.headers.set("Cache-Control","no-store");
 return res;
}
// Solo referencias fijas en el retorno. Nunca mostrar el código OAuth, el token o el mensaje del proveedor.
const callbackRefs={flow:"MP01",provider:"MP02",exchange:"MP03",client:"MP04",grant:"MP05",
 token:"MP06",signature:"MP07",subject:"MP08",issuer:"MP09",audience:"MP10",policy:"MP11",nonce:"MP12",time:"MP13"};
function callbackFailure(stage:keyof typeof callbackRefs){
 const res=NextResponse.json({error:401,referencia:callbackRefs[stage]},{status:401});
 res.headers.set("Cache-Control","no-store");
 res.headers.set("Referrer-Policy","no-referrer");
 res.headers.set("X-Mesa-Stage",stage);
 return res;
}
async function atender(req:NextRequest,ctx:Contexto){
 const {B2C_TENANT,B2C_POLICY,B2C_RESET_POLICY,ENTRA_CLIENT_ID,ENTRA_CLIENT_SECRET,APP_URL,INTERNAL_KEY,SESSION_KEY}=process.env;
 if (!B2C_TENANT || !B2C_POLICY || !ENTRA_CLIENT_ID || !ENTRA_CLIENT_SECRET || !APP_URL?.startsWith("https://") || !INTERNAL_KEY || !SESSION_KEY || SESSION_KEY.length<32) return error(503);
 if(!/^[a-zA-Z0-9-]+$/.test(B2C_TENANT)||!/^B2C_1_[a-zA-Z0-9_]+$/i.test(B2C_POLICY))return error(503);
 const path=(await ctx.params).ruta.join("/");
 const returnedState=req.nextUrl.searchParams.get("state")??"";
 const flowName=flowPrefix+returnedState;
 const flowParts=path==="callback" && /^[a-zA-Z0-9_-]{43}$/.test(returnedState)
  ? (req.cookies.get(flowName)?.value??"").split(".") : [];
 if(path==="callback" && (!flowParts[0] || flowParts[0]!==returnedState))return callbackFailure("flow");
 const complete=(res:NextResponse)=>{
  res.cookies.set(flowName,"",{...cookie,maxAge:0});
  res.headers.set("Cache-Control","no-store");
  return res;
 };
 const reset=path==="reset" || (path==="callback" && flowParts[3]==="reset");
 if(reset && (!B2C_RESET_POLICY || !/^B2C_1_[a-zA-Z0-9_]+$/i.test(B2C_RESET_POLICY)))return error(503);
 const policy=reset?B2C_RESET_POLICY!:B2C_POLICY;
 const authority="https://"+B2C_TENANT+".b2clogin.com/"+B2C_TENANT+".onmicrosoft.com/"+policy;
 const callback=APP_URL+"/api/mesa/callback";
 let meta:{issuer:string;authorization_endpoint:string;token_endpoint:string;jwks_uri:string;end_session_endpoint:string};
 try {
  const response=await fetch(authority+"/v2.0/.well-known/openid-configuration",{signal:AbortSignal.timeout(10000),next:{revalidate:3600}});
  if(!response.ok)return error(503);
  meta=await response.json();
  for(const url of [meta.authorization_endpoint,meta.token_endpoint,meta.jwks_uri,meta.end_session_endpoint]){
   if(new URL(url).hostname!==B2C_TENANT.toLowerCase()+".b2clogin.com")return error(503);
  }
 } catch {return error(503);}
 const post=req.method==="POST";
 if(post && req.headers.get("origin")!==APP_URL)return error(403);
 if(!post && (path==="login" || path==="reset")){
  const state=random(),verifier=random(),nonce=random();
  const query=new URLSearchParams({response_type:"code",client_id:ENTRA_CLIENT_ID,redirect_uri:callback,scope:"openid profile",state,nonce,code_challenge_method:"S256",code_challenge:createHash("sha256").update(verifier).digest("base64url")});
  const res=NextResponse.redirect(meta.authorization_endpoint+"?"+query);
  res.headers.set("Cache-Control","no-store");
  // Limitar el tamaño de la cabecera si se abandonan varios intentos.
  const pending=req.cookies.getAll().filter(c=>c.name.startsWith(flowPrefix));
  for(const old of pending.slice(0,Math.max(0,pending.length-5))){
   res.cookies.set(old.name,"",{...cookie,maxAge:0});
  }
  res.cookies.set(flowPrefix+state,state+"."+verifier+"."+nonce+"."+(reset?"reset":"login"),{...cookie,maxAge:600});
  return res;
 }
 if(!post && path==="callback"){
  const [state,verifier,nonce]=flowParts;
  const code=req.nextUrl.searchParams.get("code");
  if(!reset && state && verifier && nonce && state===req.nextUrl.searchParams.get("state") && req.nextUrl.searchParams.get("error")==="access_denied" && req.nextUrl.searchParams.get("error_description")?.includes("AADB2C90118") && B2C_RESET_POLICY) return complete(NextResponse.redirect(APP_URL+"/api/mesa/reset"));
  if(state && verifier && nonce && state===req.nextUrl.searchParams.get("state") && req.nextUrl.searchParams.get("error")==="access_denied" && req.nextUrl.searchParams.get("error_description")?.includes("AADB2C90091")){
   const res=NextResponse.redirect(APP_URL+"/");
   return complete(res);
  }
  if(!state||!verifier||!nonce||state!==returnedState)return callbackFailure("flow");
  if(!code)return complete(callbackFailure("provider"));
  const token=await fetch(meta.token_endpoint,{method:"POST",body:new URLSearchParams({grant_type:"authorization_code",client_id:ENTRA_CLIENT_ID,client_secret:ENTRA_CLIENT_SECRET,redirect_uri:callback,code,code_verifier:verifier}),cache:"no-store"});
  if(!token.ok){
   const problem=await token.json().catch(()=>null);
   const category=problem?.error;
   if(category==="invalid_client")return complete(callbackFailure("client"));
   if(category==="invalid_grant")return complete(callbackFailure("grant"));
   return complete(callbackFailure("exchange"));
  }
  const {id_token}=await token.json();
  if(typeof id_token!=="string")return complete(callbackFailure("token"));
  let claims:{sub?:string;iss?:string;aud?:string;exp?:number;nbf?:number;nonce?:string;tid?:string};
  try {
   const parts=id_token.split(".");
   if(parts.length!==3)return complete(callbackFailure("token"));
   const header=JSON.parse(Buffer.from(parts[0],"base64url").toString());
   if(header.alg!=="RS256"||typeof header.kid!=="string")return complete(callbackFailure("token"));
   const jwks=await fetch(meta.jwks_uri,{cache:"no-store",signal:AbortSignal.timeout(10000)});
   if(!jwks.ok)return error(503);
   const {keys}=await jwks.json();
   const jwk=keys.find((key:{kid:string;kty:string})=>key.kid===header.kid&&key.kty==="RSA");
   if(!jwk||!verify("RSA-SHA256",Buffer.from(parts[0]+"."+parts[1]),createPublicKey({key:jwk,format:"jwk"}),Buffer.from(parts[2],"base64url")))return complete(callbackFailure("signature"));
   claims=JSON.parse(Buffer.from(parts[1],"base64url").toString());
  }catch{return complete(callbackFailure("token"));}
  const now=Math.floor(Date.now()/1000);
  if(typeof claims.sub!=="string"||!claims.sub)return complete(callbackFailure("subject"));
  if(claims.iss!==meta.issuer)return complete(callbackFailure("issuer"));
  if(claims.aud!==ENTRA_CLIENT_ID)return complete(callbackFailure("audience"));
  const tfp=(claims as {tfp?:unknown}).tfp;
  if(typeof tfp!=="string"||tfp.toLowerCase()!==policy.toLowerCase())return complete(callbackFailure("policy"));
  if(claims.nonce!==nonce)return complete(callbackFailure("nonce"));
  if(typeof claims.exp!=="number"||claims.exp<=now||(claims.nbf!==undefined&&(typeof claims.nbf!=="number"||claims.nbf>now+60)))return complete(callbackFailure("time"));
  if(reset){const res=NextResponse.redirect(APP_URL+"/api/mesa/login");return complete(res);}
  const sub=claims.sub;
  const ttl=Math.min(claims.exp-now,1800);
  const data=Buffer.from(JSON.stringify({sub,exp:Date.now()+ttl*1000})).toString("base64url");
  const res=NextResponse.redirect(APP_URL+"/");
  res.cookies.set("__Host-mesa",data+"."+firma(data),{...cookie,maxAge:ttl});
  return complete(res);
 }
 if(post && path==="salir"){
  const res=NextResponse.json({url:meta.end_session_endpoint+"?"+new URLSearchParams({post_logout_redirect_uri:APP_URL+"/"})});
  res.cookies.set("__Host-mesa","",{...cookie,maxAge:0});return res;
 }
 const [data,sig]=(req.cookies.get("__Host-mesa")?.value??"").split(".");
 if(!data||!sig||Buffer.byteLength(sig)!==43||!timingSafeEqual(Buffer.from(firma(data)),Buffer.from(sig)))return unauthorized("session");
 const {sub,exp}=JSON.parse(Buffer.from(data,"base64url").toString());
 if(exp<=Date.now())return unauthorized("session");
 const headers={"X-Sub":sub,"X-Internal-Key":INTERNAL_KEY,"Content-Type":"application/json"};
 const sol=process.env.SOL_URL;
 const user=await fetch(sol+"/api/yo",{headers,cache:"no-store"});
 if(!user.ok)return user.status===401?unauthorized("profile"):error(user.status);
 if(path==="yo"&&!post)return user;
 const admin=(await user.json()).rol==="ADMINISTRADOR";
 let url=sol,method=req.method;
 if(/^categorias(\/\d+(\/(activar|desactivar))?)?$/.test(path)||path==="politicas"){
  if(post&&!admin)return error(403);
  url=process.env.CFG_URL;
  if(post&&path.includes("/"))method=path.split("/").length===3?"PATCH":"PUT";
 }else if(/^alertas(\/\d+)?$/.test(path)){
  if(!admin)return error(403);url=process.env.SEG_URL;
 }else if(!/^solicitudes(\/\d+)?$/.test(path)&&path!=="tecnicos")return error(404);
 const response=await fetch(url+"/api/"+path,{method,headers,cache:"no-store",body:post?await req.text():undefined,signal:AbortSignal.timeout(12000)});
 if(!response.ok)return response.status===401?unauthorized("service"):error(response.status);
 return new NextResponse(await response.text()||"null",{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
}
export {atender as GET, atender as POST};
