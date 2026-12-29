// Stateless JSON-only MCP over HTTPS. No tool can issue an Instagram request.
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
  annotations: { readOnlyHint, destructiveHint: !readOnlyHint && name === "update_test_post", idempotentHint, openWorldHint: false },
});
const range = { from_date: date, to_date: date, limit: { type: "integer", minimum: 1, maximum: 50 } };
export const TOOLS = [
  define("list_test_posts","List only synthetic calendar posts (never real content).", {...range, owner: short, status: {type:"string",maxLength:40}},[],true),
  define("get_test_post","Read one synthetic editorial item.",{id:uuid},["id"],true),
  define("list_test_events","Read synthetic events.",range,[],true),
  define("list_test_daily_items","Read synthetic production/recording tasks.",range,[],true),
  define("create_test_post","Create a synthetic draft Reel; cannot approve or schedule publication.",{title:short,date,time,owner:short,caption},["title","date"],false),
  define("update_test_post","Edit a synthetic draft. Changes invalidate prior approval. Cannot finalize, approve, or publish.",{id:uuid,title:short,date,time,owner:short,caption,status:stages},["id"],false,true),
  define("set_test_caption_draft","Save a synthetic caption draft; it never approves.",{id:uuid,caption},["id","caption"],false,true),
  define("list_due_approved_trials","List due, approved DRY-RUN items. Never publish or schedule on Instagram.",{},[],true),
  define("claim_trial","Claim exactly one approved TEST item and receive temporary media downloads. Never call Instagram.",{id:uuid,revision:uuid},["id","revision"],false,false),
  define("finish_trial","Report a completed simulation only, after validating downloaded media and hashes. Never claim real publication.",{id:uuid,revision:uuid,video_sha256:hash,cover_sha256:hash,error_code:{type:"string",enum:["download_failed","invalid_media","hash_mismatch","uncertain","abandoned"]}},["id","revision"],false,true),
];
const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
const stringEqual = async (a,b) => {
  const encode = new TextEncoder();
  const digest = async v => new Uint8Array(await crypto.subtle.digest("SHA-256", encode.encode(v)));
  const [x,y] = await Promise.all([digest(a),digest(b)]);
  let diff = 0; for (let i=0;i<x.length;i++) diff |= x[i]^y[i];
  return diff === 0;
};
export function validTestProject(url, ref) {
  // Explicit separate project, never the live reference. No localhost/alternate domain.
  return /^[a-z0-9]{20}$/.test(ref ?? "") && ref !== "dbdegsgglguswgfqvdfd"
    && url === `https://${ref}.supabase.co`;
}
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
  if(tool.name==="update_test_post"&&Object.keys(args).length===1)return false;
  if(tool.name==="finish_trial"&&!args.error_code&&(!args.video_sha256||!args.cover_sha256))return false;
  return true;
}
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const rpcError=(id,code,message)=>json({jsonrpc:"2.0",id,error:{code,message}});
export function makeHandler({key,call,allowed=false}) {
  return async req=>{
    // A compromised/test-misconfigured endpoint must fail closed.
    if(!allowed||typeof key!=="string"||key.length<32)return json({error:"Test environment not enabled"},503);
    const authHeader=req.headers.get("authorization")??"";
    if(!await stringEqual(authHeader,`Bearer ${key}`))return json({error:"Unauthorized"},401);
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
      case "initialize": return result({protocolVersion:versions.includes(message.params?.protocolVersion)?message.params.protocolVersion:versions[0],capabilities:{tools:{}},serverInfo:{name:"zforce-tobias-test",version:"0.1.0"},instructions:"TEST ONLY. Never publish or schedule anything on Instagram. No real Instagram operation is exposed."});
      case "ping":return result({});
      case "tools/list":return result({tools:TOOLS});
      case "tools/call":{
        const p=message.params, tool=TOOLS.find(t=>t.name===p?.name), args=p?.arguments??{};
        if(!tool||!validate(tool,args))return rpcError(id,-32602,"Invalid tool or arguments");
        try{
          const data=await call(tool.name,args);
          const payload={dry_run:true,never_publish:true,data};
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
