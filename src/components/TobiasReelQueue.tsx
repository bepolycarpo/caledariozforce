import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { PublishAuthorizers } from "@/components/PublishAuthorizers";
import { type Post } from "@/lib/posts";

type ReelQueue = { id: string; revision: string; state: string; scheduled_at: string; error_code: string | null; permalink: string | null };
const bucket = "tobias-reel-final";
const stateLabel: Record<string,string> = {
  approved:"Aprovado · aguardando publicação", claimed:"Em publicação pelo Tobias",
  published:"Publicado · confirmado pelo Tobias", cancelled:"Publicação cancelada",
  invalidated:"Alterado — nova aprovação necessária", error:"Falha na publicação", uncertain:"Resultado incerto · conferir Instagram",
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
const endpoint="https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/tobias-mcp";
type Connection={configured:boolean;enabled:boolean;last_seen_at:string|null};
export function TobiasReelQueue({post,changed}: {post:Post;changed:boolean}) {
  const {user,profile,isMaster} = useAuth();
  const [queue,setQueue]=useState<ReelQueue|null>(null);
  const [video,setVideo]=useState<File|null>(null);
  const [cover,setCover]=useState<File|null>(null);
  const [videoUrl,setVideoUrl]=useState("");
  const [coverUrl,setCoverUrl]=useState("");
  const [when,setWhen]=useState(post.time ? `${post.date}T${post.time.slice(0,5)}` : localTime(new Date().toISOString()));
  const [confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [loadError,setLoadError]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [connection,setConnection]=useState<Connection|null>(null);
  const [secret,setSecret]=useState("");
  const [showConnection,setShowConnection]=useState(false);
  const [enableConfirmed,setEnableConfirmed]=useState(false);
  const [reconcile,setReconcile]=useState(false);
  const [mediaId,setMediaId]=useState("");
  const [permalink,setPermalink]=useState("");
  const [noPost,setNoPost]=useState(false);
  const [granted,setGranted]=useState(false);
  // Conexão, chave e conciliação: só admin/master. Agendar: também quem tem "Autorizar Publicações".
  const canManage= !!profile?.approved && isMaster && !!user;
  const authorized= canManage || (!!profile?.approved && !!user && granted);
  const eligible=post.type==="Reels" &&
    ["finalizado","programado"].includes(post.status) && !post.is_blocked && !!post.platforms?.includes("Instagram");
  useEffect(()=>{
    setQueue(null);setVideo(null);setCover(null);setConfirmed(false);setLoaded(false);
    setWhen(post.time?`${post.date}T${post.time.slice(0,5)}`:localTime(new Date().toISOString()));
  },[post.id,post.updated_at,post.date,post.time]);
  useEffect(()=>{
    setGranted(false);
    if(!user?.id||!profile?.approved||canManage||post.type!=="Reels")return;
    let active=true;
    void supabase.rpc("tobias_publish_access").then(({data})=>{
      if(active)setGranted((data as {can_publish?:boolean}|null)?.can_publish===true);
    });
    return()=>{active=false};
  },[user?.id,profile?.approved,canManage,post.type]);
  useEffect(()=>{
    if(!authorized||post.type!=="Reels")return;
    let active=true;
    const read=async()=>{
      const {data,error}=await supabase.from("tobias_reel_queue" as never).select("id,revision,state,scheduled_at,error_code,permalink").eq("post_id",post.id).maybeSingle();
      const conn=await supabase.rpc(canManage?"tobias_connection_status":"tobias_publish_access");
      if(active){setConnection(conn.error?null:conn.data as unknown as Connection);setLoadError(!!error||!!conn.error);setQueue(error?null:data as ReelQueue|null);setLoaded(true);}
    };
    void read();
    const timer=window.setInterval(()=>void read(),8000);
    return()=>{active=false;window.clearInterval(timer)};
  },[authorized,canManage,eligible,post.id,post.updated_at,post.type]);
  useEffect(()=>{setConfirmed(false);if(!video){setVideoUrl("");return;}const u=URL.createObjectURL(video);setVideoUrl(u);return()=>URL.revokeObjectURL(u)},[video]);
  useEffect(()=>{setConfirmed(false);if(!cover){setCoverUrl("");return;}const u=URL.createObjectURL(cover);setCoverUrl(u);return()=>URL.revokeObjectURL(u)},[cover]);
  useEffect(()=>setConfirmed(false),[when,changed,post.updated_at]);
  if(!authorized||post.type!=="Reels"||(!eligible&&!queue))return null;
  const taken=queue && ["claimed","published","uncertain"].includes(queue.state);
  const approve=async(now:boolean)=>{
    if(!eligible||!connection?.enabled||!user||!video||!cover||!confirmed||changed||taken||busy||!loaded||loadError)return;
    if(!videoExt[video.type]||video.size<=0||video.size>100000000){toast.error("Escolha MP4 ou MOV até 100 MB.");return;}
    if(!coverExt[cover.type]||cover.size<=0||cover.size>10000000){toast.error("Escolha uma capa JPG, PNG ou WebP até 10 MB.");return;}
    if(!post.caption?.trim()){toast.error("Salve a legenda final no post antes de agendar.");return;}
    if((post.caption??"").length>2200){toast.error("A legenda excede 2.200 caracteres.");return;}
    // Brazilia/São Paulo has UTC−03:00 in the current 90-day scheduling window.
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
      const {data,error}=await supabase.rpc("tobias_schedule_reel",{
        _post_id:post.id,_post_version:post.updated_at,_caption:post.caption??"",
        _video_path:vpath,_cover_path:cpath,_video_sha256:vh,_cover_sha256:ch,
        _scheduled_at:now?new Date().toISOString():scheduled.toISOString(),
        _not_published_elsewhere:confirmed,
      });
      if(error)throw error;
      setQueue(data as ReelQueue);setConfirmed(false);setVideo(null);setCover(null);
      toast.success("Publicação autorizada e agendada em seu nome.");
    }catch{toast.error("Não foi possível agendar a publicação. Confira o post salvo, sua permissão e a conexão.");}
    finally{setBusy(false);}
  };
  const cancel=async()=>{
    if(!queue||queue.state!=="approved"||busy)return;
    setBusy(true);
    try{
      const {data,error}=await supabase.rpc("tobias_cancel_reel" as never,{_post_id:post.id,_revision:queue.revision} as never);
      if(error)throw error;
      setQueue(data as ReelQueue);setConfirmed(false);toast.success("Publicação cancelada.");
    }catch{toast.error("Não foi possível cancelar. Consulte o estado atualizado.");}
    finally{setBusy(false);}
  };
  const configure=async(action:string)=>{
    if(busy)return;
    if(action==="enable"&&!enableConfirmed)return;
    setBusy(true);
    try{
      let newSecret="",hash:string|null=null;
      if(action==="rotate"){
        newSecret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
        hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(newSecret))),x=>x.toString(16).padStart(2,"0")).join("");
      }
      const {data,error}=await supabase.rpc("tobias_connection_configure" as never,{_action:action,_hash:hash} as never);
      if(error)throw error;
      setConnection(data as Connection);setSecret(newSecret);setEnableConfirmed(false);
      toast.success("Conexão atualizada.");
    }catch{toast.error("Não foi possível atualizar a conexão. Confira o acesso e o estado.");}
    finally{setBusy(false);}
  };
  const resolve=async(published:boolean)=>{
    if(!queue||busy||!reconcile||(!published&&!noPost))return;
    setBusy(true);
    try{
      const {data,error}=await supabase.rpc("tobias_resolve_reel" as never,{_id:queue.id,_revision:queue.revision,_published:published,_media_id:published?mediaId:null,_permalink:published?permalink:null} as never);
      if(error)throw error;
      setQueue(data as ReelQueue);setReconcile(false);setNoPost(false);setMediaId("");setPermalink("");
      toast.success("Resultado conciliado.");
    }catch{toast.error("Não foi possível registrar o resultado. Confira o ID/link e estado.");}
    finally{setBusy(false);}
  };
  return <section className="rounded-xl border p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Reels · Tobias</h3><p className="text-xs text-muted-foreground">Publicação em @zforce_ofc, após aprovação.</p></div>{canManage&&<Button type="button" size="sm" variant="outline" onClick={()=>{setShowConnection(!showConnection);setSecret("")}}>Conexão Muse</Button>}</div>
    {canManage&&showConnection&&<div className="rounded-md bg-muted p-3 space-y-2 text-sm">
      <PublishAuthorizers />
      <p>{connection?.enabled?"Publicações habilitadas":connection?.configured?"Publicações pausadas":"Muse não configurado"}</p>
      <p className="break-all">MCP: {endpoint}</p>
      {connection?.last_seen_at&&<p>Última conexão: {localTime(connection.last_seen_at).replace("T"," ")}</p>}
      {secret&&<div className="space-y-1"><Label>Chave Bearer (exibida uma única vez)</Label><Input readOnly value={secret} /><Button type="button" size="sm" variant="outline" onClick={()=>void navigator.clipboard.writeText("Bearer "+secret).then(()=>toast.success("Copiada")).catch(()=>toast.error("Copie manualmente"))}>Copiar Authorization</Button><p>Cole apenas na configuração segura do Muse, nunca em chat.</p></div>}
      <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={busy||!connection} onClick={()=>void configure("rotate")}>{connection?.configured?"Gerar nova chave e pausar":"Gerar chave"}</Button>
      {connection?.configured&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void configure("revoke")}>Revogar conexão</Button>}
      {connection?.enabled&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void configure("pause")}>Pausar novas publicações</Button>}
      </div>
      {connection?.configured&&!connection.enabled&&<><label className="flex gap-2"><input type="checkbox" checked={enableConfirmed} onChange={e=>setEnableConfirmed(e.target.checked)}/>Confirmei no Muse a conexão e a conta @zforce_ofc. Autorizo publicar somente os Reels explicitamente aprovados.</label><Button type="button" disabled={busy||!enableConfirmed||!connection.last_seen_at} onClick={()=>void configure("enable")}>Habilitar publicações</Button></>}
      <p className="text-xs text-muted-foreground">Pausar ou revogar impede novas reivindicações, mas não desfaz envios já iniciados.</p>
    </div>}
    {loadError&&<p role="alert" className="text-sm text-destructive">Fila indisponível. Verifique a implantação do servidor.</p>}
    {queue&&<div className="rounded-md bg-muted p-3 text-sm">
      <p className="font-medium">{stateLabel[queue.state]??queue.state}</p>
      <p>{localTime(queue.scheduled_at).replace("T"," ")} · Brasília</p>
      {queue.permalink&&<a className="underline" href={queue.permalink} target="_blank" rel="noreferrer">Ver publicação no Instagram</a>}
      {queue.error_code&&<p className="text-destructive">{queue.error_code}</p>}
      {queue.state==="approved"&&<Button type="button" variant="outline" className="mt-2" disabled={busy} onClick={()=>void cancel()}>Cancelar publicação</Button>}
    </div>}
    {queue&&["claimed","uncertain"].includes(queue.state)&&<div className="space-y-2 text-sm">
      <p>Não repita a publicação. Confira o Instagram e interrompa tentativas no Muse antes de reconciliar.</p>
      {canManage?<Button type="button" variant="outline" onClick={()=>setReconcile(!reconcile)}>Conciliar resultado</Button>:<p>Peça a um administrador para conciliar.</p>}
      {canManage&&reconcile&&<div className="space-y-2"><Input placeholder="ID da mídia publicada" value={mediaId} onChange={e=>setMediaId(e.target.value)}/><Input placeholder="https://www.instagram.com/reel/..." value={permalink} onChange={e=>setPermalink(e.target.value)}/><Button type="button" disabled={busy||!mediaId||!permalink} onClick={()=>void resolve(true)}>Confirmar publicação existente</Button><label className="flex gap-2"><input type="checkbox" checked={noPost} onChange={e=>setNoPost(e.target.checked)}/>Conferi o Instagram, não houve publicação e o Muse encerrou a tentativa.</label><Button type="button" variant="outline" disabled={busy||!noPost} onClick={()=>void resolve(false)}>Encerrar sem publicação</Button></div>}
    </div>}
    {!connection?.enabled&&<p className="text-sm text-muted-foreground">{canManage?"Conecte o Muse e habilite a publicação para agendar envios.":"A publicação está pausada. Um administrador precisa habilitá-la."}</p>}
    {changed&&<p role="status" className="text-sm text-muted-foreground">Salve as alterações no post antes de agendar.</p>}
    {eligible&&connection?.enabled&&!taken&&!changed&&<fieldset className="space-y-3" disabled={busy||!loaded||loadError}>
      <div className="grid gap-1"><Label htmlFor="tobias-video">Vídeo final (MP4/MOV, até 100 MB)</Label>
        <Input id="tobias-video" type="file" accept="video/mp4,video/quicktime,.mp4,.mov" onChange={e=>setVideo(e.target.files?.[0]??null)}/>
        {videoUrl&&<video className="max-h-52 rounded-md bg-black w-full" src={videoUrl} controls playsInline/>}
      </div>
      <div className="grid gap-1"><Label htmlFor="tobias-cover">Capa final (JPG/PNG/WebP)</Label>
        <Input id="tobias-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCover(e.target.files?.[0]??null)}/>
        {coverUrl&&<img className="max-h-36 object-contain rounded" src={coverUrl} alt="Capa selecionada"/>}
      </div>
      <div className="grid gap-1"><Label>Legenda salva</Label><p className="whitespace-pre-wrap text-sm rounded bg-muted p-2 break-words">{post.caption||"(Sem legenda)"}</p></div>
      <div className="grid gap-1"><Label htmlFor="tobias-time">Horário de publicação (Brasília)</Label><Input id="tobias-time" type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></div>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> Revisei o vídeo final, a capa, a legenda e o horário. Confirmei que ainda não foi publicado nem agendado externamente. Autorizo, em meu nome, a publicação em @zforce_ofc.</label>
      <div className="flex gap-2 flex-wrap">
        <Button type="button" disabled={!confirmed||!video||!cover||!post.caption?.trim()||busy} onClick={()=>void approve(true)}>Autorizar e publicar agora</Button>
        <Button type="button" variant="outline" disabled={!confirmed||!video||!cover||!post.caption?.trim()||busy||!when} onClick={()=>void approve(false)}>{queue?.state==="approved"?"Reagendar publicação do Reel":"Agendar publicação do Reel"}</Button>
      </div>
    </fieldset>}
  </section>;
}
