import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, createHmac, timingSafeEqual } from "node:crypto";

const cookie = { httpOnly:true, secure:true, sameSite:"lax" as const, path:"/" };
const random = () => randomBytes(32).toString("base64url");
function firma(data:string) {
  return createHmac("sha256",process.env.SESSION_KEY!).update(data).digest("base64url");
}
type Contexto={params:Promise<{ruta:string[]}>};
const error=(status:number)=>NextResponse.json({error:status},{status});
async function atender(req:NextRequest,ctx:Contexto){
 const {AUTH0_DOMAIN,AUTH0_CLIENT_ID,AUTH0_CLIENT_SECRET,APP_URL,INTERNAL_KEY,SESSION_KEY}=process.env;
 if (!AUTH0_DOMAIN || !AUTH0_CLIENT_ID || !AUTH0_CLIENT_SECRET || !APP_URL?.startsWith("https://") || !INTERNAL_KEY || !SESSION_KEY || SESSION_KEY.length<32) return error(503);
 const base="https://"+AUTH0_DOMAIN, callback=APP_URL+"/api/mesa/callback";
 const path=(await ctx.params).ruta.join("/");
 const post=req.method==="POST";
 if(post && req.headers.get("origin")!==APP_URL)return error(403);
 if(!post && path==="login"){
  const state=random(),verifier=random();
  const query=new URLSearchParams({response_type:"code",client_id:AUTH0_CLIENT_ID,redirect_uri:callback,scope:"openid profile",state,code_challenge_method:"S256",code_challenge:createHash("sha256").update(verifier).digest("base64url")});
  const res=NextResponse.redirect(base+"/authorize?"+query);
  res.cookies.set("__Host-mesa-flow",state+"."+verifier,{...cookie,maxAge:600});
  return res;
 }
 if(!post && path==="callback"){
  const [state,verifier]=(req.cookies.get("__Host-mesa-flow")?.value??"").split(".");
  const code=req.nextUrl.searchParams.get("code");
  if(!code||!verifier||state!==req.nextUrl.searchParams.get("state"))return error(401);
  const token=await fetch(base+"/oauth/token",{method:"POST",body:new URLSearchParams({grant_type:"authorization_code",client_id:AUTH0_CLIENT_ID,client_secret:AUTH0_CLIENT_SECRET,redirect_uri:callback,code,code_verifier:verifier}),cache:"no-store"});
  if(!token.ok)return error(401);
  const {access_token,expires_in}=await token.json();
  const profile=await fetch(base+"/userinfo",{headers:{Authorization:"Bearer "+access_token},cache:"no-store"});
  if(!profile.ok)return error(401);
  const {sub}=await profile.json();
  if(typeof sub!=="string"||!sub)return error(401);
  const ttl=Math.min(Number(expires_in)||900,1800);
  const data=Buffer.from(JSON.stringify({sub,exp:Date.now()+ttl*1000})).toString("base64url");
  const res=NextResponse.redirect(APP_URL+"/");
  res.cookies.set("__Host-mesa",data+"."+firma(data),{...cookie,maxAge:ttl});
  res.cookies.set("__Host-mesa-flow","",{...cookie,maxAge:0});
  return res;
 }
 if(post && path==="salir"){
  const res=NextResponse.json({url:base+"/v2/logout?"+new URLSearchParams({client_id:AUTH0_CLIENT_ID,returnTo:APP_URL+"/"})});
  res.cookies.set("__Host-mesa","",{...cookie,maxAge:0});return res;
 }
 const [data,sig]=(req.cookies.get("__Host-mesa")?.value??"").split(".");
 if(!data||!sig||Buffer.byteLength(sig)!==43||!timingSafeEqual(Buffer.from(firma(data)),Buffer.from(sig)))return error(401);
 const {sub,exp}=JSON.parse(Buffer.from(data,"base64url").toString());
 if(exp<=Date.now())return error(401);
 const headers={"X-Sub":sub,"X-Internal-Key":INTERNAL_KEY,"Content-Type":"application/json"};
 const sol=process.env.SOL_URL;
 const user=await fetch(sol+"/api/yo",{headers,cache:"no-store"});
 if(!user.ok)return error(user.status);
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
 if(!response.ok)return error(response.status);
 return new NextResponse(await response.text()||"null",{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
}
export {atender as GET, atender as POST};
