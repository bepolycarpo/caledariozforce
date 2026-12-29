import { createClient } from "npm:@supabase/supabase-js@2";
import { makeHandler, validTestProject } from "./protocol.mjs";

const ref = Deno.env.get("TOBIAS_TEST_PROJECT_REF") ?? "";
const url = Deno.env.get("SUPABASE_URL") ?? "";
const key = Deno.env.get("TOBIAS_TEST_API_KEY") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const allowed = Deno.env.get("TOBIAS_TEST_ENABLED") === "true" &&
  validTestProject(url, ref) && serviceKey.length > 0 && key !== serviceKey;
const prefix = "[TESTE TOBIAS] ";
const fields = "id,title,date,time,type,status,owner,caption,is_blocked,completed,updated_at";
const unwrap = <T>(r: { data: T; error: unknown }): T => { if (r.error) throw Error("Database operation failed"); return r.data; };

Deno.serve(makeHandler({
  key, allowed,
  call: async (name: string, args: Record<string, any>) => {
    // Instantiate only after authentication and project validation.
    const db = createClient(url, serviceKey, {auth:{persistSession:false,autoRefreshToken:false}});
    const rpc = async (fn: string, payload: Record<string, unknown> = {}) => unwrap(await db.rpc(fn, payload));
    const list = async (table: string, columns: string) => {
      let q = db.from(table).select(columns).like("title",prefix+"%").order("date").limit(args.limit ?? 30);
      if(args.from_date) q=q.gte("date",args.from_date);
      if(args.to_date) q=q.lte("date",args.to_date);
      if(table==="posts"&&args.owner) q=q.eq("owner",args.owner);
      if(table==="posts"&&args.status) q=q.eq("status",args.status);
      return unwrap(await q);
    };
    const markedTitle = (title:string) => prefix + title.replace(/^\[TESTE TOBIAS\]\s*/,"").trim();
    const find = async(id:string) => unwrap(await db.from("posts").select(fields).eq("id",id).like("title",prefix+"%").single());
    switch(name){
      case "list_test_posts": return list("posts",fields);
      case "get_test_post": return find(args.id);
      case "list_test_events": return list("events","id,title,date,time,status,location");
      case "list_test_daily_items": return list("daily_items","id,title,date,kind,responsible,progress,completed,is_blocked");
      case "create_test_post": return unwrap(await db.from("posts").insert({
        title:markedTitle(args.title),date:args.date,time:args.time??null,owner:args.owner??"Tobias (teste)",
        caption:args.caption??null,status:"para_comecar",type:"Reels",platforms:["Instagram"],
        updated_by:"Tobias (teste)",is_system_generated:true
      }).select(fields).single());
      case "update_test_post":
      case "set_test_caption_draft": {
        const current=await find(args.id);
        if(!current)throw Error("Not found");
        const patch:Record<string,string>={updated_by:"Tobias (teste)"};
        for(const k of ["title","date","time","owner","caption","status"])if(args[k]!==undefined)patch[k]=k==="title"?markedTitle(args[k]):args[k];
        // A caption change explicitly returns the item to review.
        if(args.caption!==undefined)patch.status="para_revisar";
        return unwrap(await db.from("posts").update(patch).eq("id",args.id).like("title",prefix+"%").eq("updated_at",current.updated_at).select(fields).single());
      }
      case "list_due_approved_trials":return rpc("tobias_list_due_trials");
      case "claim_trial":{
        const q=await rpc("tobias_claim_trial",{_id:args.id,_revision:args.revision});
        if(!q || q.dry_run!==true || q.state!=="claimed")throw Error("Not a test");
        try{
          const bucket=db.storage.from("tobias-reel-test");
          const [video,cover]=await Promise.all([bucket.createSignedUrl(q.video_path,900),bucket.createSignedUrl(q.cover_path,900)]);
          const v=unwrap(video),c=unwrap(cover);
          if(!v?.signedUrl||!c?.signedUrl)throw Error("Download not available");
          return {id:q.id,revision:q.revision,caption:q.caption,scheduled_at:q.scheduled_at,
            video_url:v.signedUrl,cover_url:c.signedUrl,video_sha256:q.video_sha256,cover_sha256:q.cover_sha256,expires_in:900,
            instruction:"SOMENTE TESTE: baixe, confira a mídia e reporte finish_trial. NÃO chame o Instagram."};
        }catch{
          await rpc("tobias_finish_trial",{_id:q.id,_revision:q.revision,_video_sha256:null,_cover_sha256:null,_error_code:"download_failed"});
          throw Error("Download unavailable");
        }
      }
      case "finish_trial":{
        const q=await rpc("tobias_finish_trial",{_id:args.id,_revision:args.revision,_video_sha256:args.video_sha256??null,_cover_sha256:args.cover_sha256??null,_error_code:args.error_code??null});
        return {id:q.id,revision:q.revision,state:q.state,error_code:q.error_code,dry_run:true};
      }
      default:throw Error("Not allowed");
    }
  },
}));
