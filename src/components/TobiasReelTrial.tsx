import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { type Post } from "@/lib/posts";

type Trial = { id: string; revision: string; state: string; scheduled_at: string; error_code: string | null };
const bucket = "tobias-reel-test";
const stateLabel: Record<string,string> = {
  approved:"Aprovado para ensaio", claimed:"Validando mídia no Tobias",
  simulated:"Ensaio concluído (não publicado)", cancelled:"Ensaio cancelado",
  invalidated:"Alterado — nova aprovação necessária", error:"Falha no ensaio",
};
const videoExt: Record<string,string> = {"video/mp4":"mp4","video/quicktime":"mov"};
const coverExt: Record<string,string> = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
function localTime(iso: string) {
  // Calendar uses America/Sao_Paulo. Build an ISO datetime-local string in this zone.
  const parts = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(iso));
  return parts.replace(" ","T");
}
async function hashFile(file: File) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await file.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
}
const testProjectRef=import.meta.env.VITE_SUPABASE_PROJECT_ID;
const enabled=import.meta.env.VITE_TOBIAS_TEST_ENABLED==="true" &&
  /^[a-z0-9]{20}$/.test(testProjectRef??"") && testProjectRef!=="dbdegsgglguswgfqvdfd" &&
  import.meta.env.VITE_SUPABASE_URL===`https://${testProjectRef}.supabase.co`;

export function TobiasReelTrial({post,changed}: {post:Post;changed:boolean}) {
  const {user,profile,isMaster} = useAuth();
  const [trial,setTrial]=useState<Trial|null>(null);
  const [video,setVideo]=useState<File|null>(null);
  const [cover,setCover]=useState<File|null>(null);
  const [videoUrl,setVideoUrl]=useState("");
  const [coverUrl,setCoverUrl]=useState("");
  const [when,setWhen]=useState(post.time ? `${post.date}T${post.time.slice(0,5)}` : localTime(new Date().toISOString()));
  const [confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [loadError,setLoadError]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const authorized=enabled && !!profile?.approved && isMaster && !!user;
  const eligible=post.title.startsWith("[TESTE TOBIAS] ") && post.type==="Reels" &&
    ["finalizado","programado"].includes(post.status) && !post.is_blocked && !!post.platforms?.includes("Instagram");
  useEffect(()=>{
    setTrial(null);setVideo(null);setCover(null);setConfirmed(false);setLoaded(false);
    setWhen(post.time?`${post.date}T${post.time.slice(0,5)}`:localTime(new Date().toISOString()));
  },[post.id,post.updated_at,post.date,post.time]);
  useEffect(()=>{
    if(!authorized||!eligible)return;
    let active=true;
    const read=async()=>{
      const {data,error}=await supabase.from("tobias_reel_trials" as never).select("id,revision,state,scheduled_at,error_code").eq("post_id",post.id).maybeSingle();
      if(active){setLoadError(!!error);setTrial(error?null:data as Trial|null);setLoaded(true);}
    };
    void read();
    const timer=window.setInterval(()=>void read(),8000);
    return()=>{active=false;window.clearInterval(timer)};
  },[authorized,eligible,post.id,post.updated_at]);
  useEffect(()=>{setConfirmed(false);if(!video){setVideoUrl("");return;}const u=URL.createObjectURL(video);setVideoUrl(u);return()=>URL.revokeObjectURL(u)},[video]);
  useEffect(()=>{setConfirmed(false);if(!cover){setCoverUrl("");return;}const u=URL.createObjectURL(cover);setCoverUrl(u);return()=>URL.revokeObjectURL(u)},[cover]);
  useEffect(()=>setConfirmed(false),[when,changed,post.updated_at]);
  if(!authorized||!eligible)return null;
  const taken=trial && ["claimed","simulated"].includes(trial.state);
  const approve=async(now:boolean)=>{
    if(!user||!video||!cover||!confirmed||changed||taken||busy||!loaded||loadError)return;
    if(!videoExt[video.type]||video.size<=0||video.size>100000000){toast.error("Escolha MP4 ou MOV até 100 MB.");return;}
    if(!coverExt[cover.type]||cover.size<=0||cover.size>10000000){toast.error("Escolha uma capa JPG, PNG ou WebP até 10 MB.");return;}
    if((post.caption??"").length>2200){toast.error("A legenda excede 2.200 caracteres.");return;}
    // Brazilia/São Paulo has UTC−03:00 in the current 90-day test window.
    const scheduled=now ? new Date() : new Date(when+":00-03:00");
    if(!Number.isFinite(scheduled.valueOf())||(!now&&scheduled.valueOf()<=Date.now())|| scheduled.valueOf()>Date.now()+90*86400000){
      toast.error("Escolha um horário futuro nos próximos 90 dias.");return;
    }
    setBusy(true);
    try{
      const folder=`${user.id}/${post.id}`;
      const vpath=`${folder}/${crypto.randomUUID()}.${videoExt[video.type]}`;
      const cpath=`${folder}/${crypto.randomUUID()}.${coverExt[cover.type]}`;
      const [vh,ch]=await Promise.all([hashFile(video),hashFile(cover)]);
      for(const [path,file] of [[vpath,video],[cpath,cover]] as const){
        const {error}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});
        if(error)throw error;
      }
      const {data,error}=await supabase.rpc("tobias_approve_trial" as never,{
        _post_id:post.id,_post_version:post.updated_at,_caption:post.caption??"",
        _video_path:vpath,_cover_path:cpath,_video_sha256:vh,_cover_sha256:ch,
        _scheduled_at:now?new Date().toISOString():scheduled.toISOString(),
      } as never);
      if(error)throw error;
      setTrial(data as Trial);setConfirmed(false);setVideo(null);setCover(null);
      toast.success("Ensaio aprovado. Nenhum conteúdo será publicado.");
    }catch{toast.error("Não foi possível aprovar o ensaio. Confira se o post está salvo e se o ambiente de teste foi configurado.");}
    finally{setBusy(false);}
  };
  const cancel=async()=>{
    if(!trial||trial.state!=="approved"||busy)return;
    setBusy(true);
    try{
      const {data,error}=await supabase.rpc("tobias_cancel_trial" as never,{_post_id:post.id,_revision:trial.revision} as never);
      if(error)throw error;
      setTrial(data as Trial);setConfirmed(false);toast.success("Ensaio cancelado.");
    }catch{toast.error("Não foi possível cancelar. Consulte o estado atualizado.");}
    finally{setBusy(false);}
  };
  return <section className="rounded-xl border p-4 space-y-3">
    <div><h3 className="font-semibold">Reels · Tobias (teste)</h3><p className="text-xs text-muted-foreground">Somente simulação. Nada será enviado ao Instagram.</p></div>
    {loadError&&<p role="alert" className="text-sm text-destructive">Fila indisponível no ambiente de teste.</p>}
    {trial&&<div className="rounded-md bg-muted p-3 text-sm">
      <p className="font-medium">{stateLabel[trial.state]??trial.state}</p>
      <p>{localTime(trial.scheduled_at).replace("T"," ")} · Brasília</p>
      {trial.error_code&&<p className="text-destructive">{trial.error_code}</p>}
      {trial.state==="approved"&&<Button type="button" variant="outline" className="mt-2" disabled={busy} onClick={()=>void cancel()}>Cancelar ensaio</Button>}
    </div>}
    {changed&&<p role="status" className="text-sm text-muted-foreground">Salve as alterações no post antes de aprovar.</p>}
    {!taken&&!changed&&<fieldset className="space-y-3" disabled={busy||!loaded||loadError}>
      <div className="grid gap-1"><Label htmlFor="tobias-video">Vídeo final (MP4/MOV, até 100 MB)</Label>
        <Input id="tobias-video" type="file" accept="video/mp4,video/quicktime,.mp4,.mov" onChange={e=>setVideo(e.target.files?.[0]??null)}/>
        {videoUrl&&<video className="max-h-52 rounded-md bg-black w-full" src={videoUrl} controls playsInline/>}
      </div>
      <div className="grid gap-1"><Label htmlFor="tobias-cover">Capa final (JPG/PNG/WebP)</Label>
        <Input id="tobias-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCover(e.target.files?.[0]??null)}/>
        {coverUrl&&<img className="max-h-36 object-contain rounded" src={coverUrl} alt="Capa selecionada"/>}
      </div>
      <div className="grid gap-1"><Label>Legenda salva</Label><p className="whitespace-pre-wrap text-sm rounded bg-muted p-2 break-words">{post.caption||"(Sem legenda)"}</p></div>
      <div className="grid gap-1"><Label htmlFor="tobias-time">Horário do ensaio (Brasília)</Label><Input id="tobias-time" type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></div>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> Revisei o vídeo final, a capa e a legenda. Aprovo exclusivamente este ensaio sem publicação.</label>
      <div className="flex gap-2 flex-wrap">
        <Button type="button" disabled={!confirmed||!video||!cover||busy} onClick={()=>void approve(true)}>Simular agora</Button>
        <Button type="button" variant="outline" disabled={!confirmed||!video||!cover||busy||!when} onClick={()=>void approve(false)}>{trial?.state==="approved"?"Reaprovar e reagendar":"Aprovar e agendar ensaio"}</Button>
      </div>
    </fieldset>}
  </section>;
}
