// Production MCP bridge. It supplies approved media; the existing Muse Instagram connection publishes.
// This module runs in Deno and Node so the protocol can be exercised offline.
const uuid = { type: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" };
const date = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
const time = { type: "string", pattern: "^(?:[01]\\d|2[0-3]):[0-5]\\d$" };
const short = { type: "string", minLength: 1, maxLength: 250 };
const caption = { type: "string", maxLength: 2200 };
const hash = { type: "string", pattern: "^[a-f0-9]{64}$" };
const stages = { type: "string", enum: ["para_comecar","para_reparar","para_gravar","para_editar","criando_arte","para_revisar","editado","separado"] };
const define = (name, description, properties, required, readOnlyHint, idempotentHint = readOnlyHint) => ({
  name, description, inputSchema: { type: "object", properties, required, additionalProperties: false },
  annotations: { readOnlyHint, destructiveHint: !readOnlyHint && name === "update_calendar_post", idempotentHint, openWorldHint: false },
});
const range = { from_date: date, to_date: date, limit: { type: "integer", minimum: 1, maximum: 50 } };
export const TOOLS = [
  define("list_calendar_posts","List editorial calendar posts.", {...range, owner: short, status: {type:"string",maxLength:40}},[],true),
  define("get_calendar_post","Read one editorial item.",{id:uuid},["id"],true),
  define("list_calendar_events","Read calendar events.",range,[],true),
  define("list_daily_items","Read production/recording tasks.",range,[],true),
  define("create_calendar_post","Create a draft Reel; cannot approve or schedule publication.",{title:short,date,time,owner:short,caption},["title","date"],false),
  define("update_calendar_post","Edit an unfinished draft. Changes invalidate prior approval. Cannot finalize, approve, or publish.",{id:uuid,title:short,date,time,owner:short,caption,status:stages},["id"],false,true),
  define("set_caption_draft","Save a draft caption; it never approves.",{id:uuid,caption},["id","caption"],false,true),
  define("list_due_approved_posts","List only due and human-approved Instagram Reels. No automatic retries.",{},[],true),
  define("claim_post_for_publishing","Claim one approved due revision once. Download exact final video/cover, compare SHA-256, verify target @zforce_ofc; publish directly now only if all match and Muse authorizes; report the actual outcome. Never call publish twice.",{id:uuid,revision:uuid},["id","revision"],false,false),
  define("mark_post_published","After actual Instagram publication and read-back, report the real media ID, permalink and matching downloaded hashes. Never invent a success.",{id:uuid,revision:uuid,media_id:{type:"string",pattern:"^[0-9]{5,40}$"},permalink:{type:"string",pattern:"^https://(www\\.)?instagram\\.com/(reel|p)/[A-Za-z0-9_-]+/?$"},video_sha256:hash,cover_sha256:hash},["id","revision","media_id","permalink","video_sha256","cover_sha256"],false,true),
  define("mark_post_error","Record uncertain or failed attempt. Do not retry; administration must reconcile Instagram manually.",{id:uuid,revision:uuid,error_code:{type:"string",enum:["download_failed","invalid_media","hash_mismatch","uncertain","abandoned"]}},["id","revision","error_code"],false,true),
];
const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
export function validProductionProject(url) {return url === "https://dbdegsgglguswgfqvdfd.supabase.co";}
function isObject(v){return !!v && typeof v==="object" && !Array.isArray(v);}
function validDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===v;}
function validate(tool,args){
  if (!isObject(args)) return false;
  const schema=tool.inputSchema;
  if (schema.required.some(k=>!(k in args))) return false;
  for(const [key,value] of Object.entries(args)){
    if(!Object.hasOwn(schema.properties,key))return false;
    const s=schema.properties[key];
    if(s.type==="string"){
      if(typeof value!=="string" || (s.minLength&&value.trim().length<s.minLength) || (s.maxLength!==undefined&&value.length>s.maxLength)
         ||(s.pattern&&!new RegExp(s.pattern).test(value))||(s.enum&&!s.enum.includes(value)))return false;
      if(["date","from_date","to_date"].includes(key)&&!validDate(value))return false;
    }else if(s.type==="integer"&&(!Number.isInteger(value)||value<s.minimum||value>s.maximum))return false;
  }
  if(args.from_date&&args.to_date&&args.from_date>args.to_date)return false;
  if(tool.name==="update_calendar_post"&&Object.keys(args).length===1)return false;
  return true;
}
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const rpcError=(id,code,message)=>json({jsonrpc:"2.0",id,error:{code,message}});
export function makeHandler({authenticate,call,allowed=false}) {
  return async req=>{
    if(!allowed)return json({error:"Production bridge unavailable"},503);
    const authHeader=req.headers.get("authorization")??"";
    if(!/^Bearer [a-f0-9]{64}$/.test(authHeader))return json({error:"Unauthorized"},401);
    let auth;
    try{auth=await authenticate(authHeader.slice(7));}catch{return json({error:"Authentication unavailable"},503);}
    if(!auth)return json({error:"Unauthorized"},401);
    // No browser callers; Muse is server-side. Reject arbitrary cross-site Origin.
    if(req.headers.has("origin"))return json({error:"Origin not allowed"},403);
    if(req.method!=="POST")return new Response(null,{status:405,headers:{Allow:"POST"}});
    if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json({error:"Expected JSON"},415);
    const declared=Number(req.headers.get("content-length")??0);
    if(declared>32768)return json({error:"Request too large"},413);
    let message;
    try {
      const reader=req.body?.getReader(); if(!reader)throw Error();
      const chunks=[];let total=0;
      while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>32768){await reader.cancel();return json({error:"Request too large"},413)}chunks.push(value);}
      const bytes=new Uint8Array(total);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length}
      message=JSON.parse(new TextDecoder().decode(bytes));
    }catch{return rpcError(null,-32700,"Parse error");}
    if(!isObject(message)||message.jsonrpc!=="2.0"||typeof message.method!=="string")return rpcError(null,-32600,"Invalid request");
    const id=message.id;
    if(id===undefined){
      // Do not execute any write as a notification.
      return new Response(null,{status:202});
    }
    if(typeof id!=="string"&&typeof id!=="number")return rpcError(null,-32600,"Invalid request id");
    const protocol=req.headers.get("mcp-protocol-version");
    if(protocol&&!versions.includes(protocol))return rpcError(id,-32600,"Unsupported protocol version");
    const result=value=>json({jsonrpc:"2.0",id,result:value});
    switch(message.method){
      case "initialize": return result({protocolVersion:versions.includes(message.params?.protocolVersion)?message.params.protocolVersion:versions[0],capabilities:{tools:{}},serverInfo:{name:"zforce-tobias",version:"1.0.0"},instructions:"Official ZFORCE calendar. Only publish a claimed due revision to @zforce_ofc after validating hashes and confirming its target and actual Instagram outcome. Never retry an ambiguous attempt."});
      case "ping":return result({});
      case "tools/list":return result({tools:TOOLS});
      case "tools/call":{
        const p=message.params, tool=TOOLS.find(t=>t.name===p?.name), args=p?.arguments??{};
        if(!tool||!validate(tool,args))return rpcError(id,-32602,"Invalid tool or arguments");
        try{
          const data=await call(tool.name,args,auth);
          const payload={data};
          return result({content:[{type:"text",text:JSON.stringify(payload)}],structuredContent:payload});
        }catch{
          // Do not reveal SQL, secrets, or signed URLs in errors.
          return result({isError:true,content:[{type:"text",text:"Operação bloqueada ou indisponível. Confira o estado; não repita um claim de resultado desconhecido."}]});
        }
      }
      default:return rpcError(id,-32601,"Method not found");
    }
  };
}
