import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { makeHandler, validProductionProject } from "./protocol.mjs";
const url = Deno.env.get("SUPABASE_URL") ?? "";
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const allowed = validProductionProject(url) && !!service;
const db = allowed ? createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}}) : null;
const fields="id,title,date,time,type,status,owner,caption,is_blocked,completed,updated_at";
const stages=["para_comecar","para_reparar","para_gravar","para_editar","criando_arte","para_revisar","editado","separado"];
const unwrap = <T>(r:{data:T;error:unknown}):T=>{if(r.error)throw Error("Database operation failed");return r.data;};
const digest=async(key:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))),x=>x.toString(16).padStart(2,"0")).join("");
Deno.serve(makeHandler({
 allowed,
 authenticate: async (key:string)=>{
  if(!db)return null;
  const hash=await digest(key);
  const r=await db.from("tobias_connection").select("enabled").eq("singleton",true).eq("key_hash",hash).maybeSingle();
  const row=unwrap(r);
  if(!row)return null;
  unwrap(await db.from("tobias_connection").update({last_seen_at:new Date().toISOString()}).eq("singleton",true).eq("key_hash",hash));
  return {hash,enabled:row.enabled};
 },
 call: async(name:string,args:Record<string,any>,auth:{hash:string;enabled:boolean})=>{
  if(!db)throw Error("Not connected");
  const rpc=async(fn:string,payload:Record<string,unknown>={})=>unwrap(await db.rpc(fn,payload));
  const list=async(table:string,cols:string)=>{
    let q=db.from(table).select(cols).order("date").limit(args.limit??30);
    if(args.from_date)q=q.gte("date",args.from_date);
    if(args.to_date)q=q.lte("date",args.to_date);
    if(table==="posts"&&args.owner)q=q.eq("owner",args.owner);
    if(table==="posts"&&args.status)q=q.eq("status",args.status);
    return unwrap(await q);
  };
  const find=async(id:string)=>unwrap(await db.from("posts").select(fields).eq("id",id).single());
  switch(name){
   case "list_calendar_posts":return list("posts",fields);
   case "get_calendar_post":return find(args.id);
   case "list_calendar_events":return list("events","id,title,date,time,status,location");
   case "list_daily_items":return list("daily_items","id,title,date,kind,responsible,progress,completed,is_blocked");
   case "create_calendar_post":
    return unwrap(await db.from("posts").insert({title:args.title,date:args.date,time:args.time??null,owner:args.owner??null,caption:args.caption??null,status:"para_comecar",type:"Reels",platforms:["Instagram"],updated_by:"Tobias",is_system_generated:true}).select(fields).single());
   case "update_calendar_post":
   case "set_caption_draft":{
    const current=await find(args.id);
    if(!current||!stages.includes(current.status)||current.completed||current.is_blocked)throw Error("Only unfinished drafts");
    const patch:Record<string,string>={updated_by:"Tobias"};
    for(const k of ["title","date","time","owner","caption","status"])if(args[k]!==undefined)patch[k]=args[k];
    if(args.caption!==undefined)patch.status="para_revisar";
    return unwrap(await db.from("posts").update(patch).eq("id",args.id).eq("updated_at",current.updated_at).in("status",stages).select(fields).single());
   }
   case "list_due_approved_posts":return auth.enabled?rpc("tobias_list_due_reels"):[];
   case "claim_post_for_publishing":{
    if(!auth.enabled)throw Error("Publishing paused");
    const q=await rpc("tobias_claim_reel",{_id:args.id,_revision:args.revision,_key_hash:auth.hash});
    if(!q||q.target!=="@zforce_ofc"||q.state!=="claimed")throw Error("Unavailable");
    try{
     const bucket=db.storage.from("tobias-reel-final");
     const [v,c]=await Promise.all([bucket.createSignedUrl(q.video_path,900),bucket.createSignedUrl(q.cover_path,900)]);
     const video=unwrap(v),cover=unwrap(c);
     if(!video?.signedUrl||!cover?.signedUrl)throw Error("Download failed");
     return {id:q.id,revision:q.revision,target:q.target,caption:q.caption,scheduled_at:q.scheduled_at,video_url:video.signedUrl,cover_url:cover.signedUrl,video_sha256:q.video_sha256,cover_sha256:q.cover_sha256,expires_in:900,instruction:"Valide os arquivos e SHA-256. Confirme a conta @zforce_ofc, publique agora apenas uma vez, confirme o resultado real e reporte mark_post_published. Em caso de dúvida, mark_post_error; não repita."};
    }catch{
     await rpc("tobias_report_reel",{_id:q.id,_revision:q.revision,_media_id:null,_permalink:null,_video_sha256:null,_cover_sha256:null,_error_code:"download_failed"});
     throw Error("Download failed");
    }
   }
   case "mark_post_published":
   case "mark_post_error":{
    const q=await rpc("tobias_report_reel",{_id:args.id,_revision:args.revision,_media_id:args.media_id??null,_permalink:args.permalink??null,_video_sha256:args.video_sha256??null,_cover_sha256:args.cover_sha256??null,_error_code:args.error_code??null});
    return {id:q.id,revision:q.revision,state:q.state,permalink:q.permalink,error_code:q.error_code};
   }
   default:throw Error("Not allowed");
  }
 }
}));
