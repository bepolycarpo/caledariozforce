import {test} from "node:test";
import assert from "node:assert/strict";
import {makeHandler,validTestProject,TOOLS} from "../supabase/functions/tobias-mcp-test/protocol.mjs";
const key="development-fixture-key-not-a-real-secret-123";
const id="11111111-1111-4111-8111-111111111111";
const revision="22222222-2222-4222-8222-222222222222";
const hash="a".repeat(64);
const make=(overrides={})=>{
  const calls=[];
  const handle=makeHandler({key,allowed:true,call:async(name,args)=>{calls.push({name,args});return {ok:true}},...overrides});
  const req=(message,opts={})=>handle(new Request("https://test.invalid/mcp",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json",...opts.headers},body:JSON.stringify(message),...Object.fromEntries(Object.entries(opts).filter(([k])=>k!=="headers"))}));
  const rpc=(method,params={},opts={})=>req({jsonrpc:"2.0",id:1,method,params},opts);
  const tool=(name,args)=>rpc("tools/call",{name,arguments:args});
  return {calls,req,rpc,tool,handle};
};
test("only a separate exact project host passes the test gate",()=>{
  assert.equal(validTestProject("https://abcdefghijklmnopqrst.supabase.co","abcdefghijklmnopqrst"),true);
  assert.equal(validTestProject("https://dbdegsgglguswgfqvdfd.supabase.co","dbdegsgglguswgfqvdfd"),false);
  assert.equal(validTestProject("https://another.invalid","abcdefghijklmnopqrst"),false);
  assert.equal(validTestProject("https://abcdefghijklmnopqrst.supabase.co/","abcdefghijklmnopqrst"),false);
});
test("disabled or short key rejects before executing code",async()=>{
  for(const overrides of [{allowed:false},{key:"short"}]){
    const h=make(overrides);assert.equal((await h.rpc("tools/list")).status,503);assert.equal(h.calls.length,0);
  }
});
test("wrong secret, no origin allowed",async()=>{
  const h=make();assert.equal((await h.rpc("tools/list",{},{headers:{Authorization:"Bearer wrong"}})).status,401);
  assert.equal((await h.rpc("tools/list",{},{headers:{Origin:"https://untrusted.invalid"}})).status,403);
  assert.equal(h.calls.length,0);
});
test("initialize, no SSE, notification and tool discovery", async()=>{
  const h=make();
  let res=await (await h.rpc("initialize",{protocolVersion:"2025-06-18"})).json();assert.equal(res.result.protocolVersion,"2025-06-18");
  assert.equal((await h.req({jsonrpc:"2.0",method:"notifications/initialized"})).status,202);
  assert.equal((await h.handle(new Request("https://test.invalid/mcp",{headers:{Authorization:"Bearer "+key}}))).status,405);
  res=await (await h.rpc("tools/list")).json();assert.deepEqual(res.result.tools,TOOLS);
  assert.ok(TOOLS.every(t=>!["publish","approve","schedule_post","mark_post_published"].includes(t.name)));
});
test("unsupported protocol is denied",async()=>{
  const h=make();const res=await (await h.rpc("ping",{},{headers:{"mcp-protocol-version":"bad"}})).json();assert.equal(res.error.code,-32600);
});
test("notification cannot invoke mutation",async()=>{
  const h=make();assert.equal((await h.req({jsonrpc:"2.0",method:"tools/call",params:{name:"create_test_post",arguments:{title:"x",date:"2027-01-01"}}})).status,202);
  assert.equal(h.calls.length,0);
});
test("calendar read and draft writes return explicit dry-run envelope",async()=>{
  const h=make();
  for(const [name,args] of [["list_test_posts",{from_date:"2027-01-01",limit:5}],["get_test_post",{id}],["create_test_post",{title:"Rascunho",date:"2027-01-01"}],["set_test_caption_draft",{id,caption:"teste"}]]){
    const res=await (await h.tool(name,args)).json();assert.equal(res.result.structuredContent.dry_run,true);assert.equal(res.result.structuredContent.never_publish,true);
  }
  assert.equal(h.calls.length,4);
});
test("tool cannot approve content or set final state, inject fields or bypass scope",async()=>{
  const h=make();
  for(const [name,args] of [["publish",{id}],["update_test_post",{id,status:"finalizado"}],["update_test_post",{id,status:"programado"}],["update_test_post",{id,completed:true}],["create_test_post",{title:"x",date:"2027-01-01",approved_by:id}],["get_test_post",{id:"bad"}],["list_test_posts",{limit:1000}],["list_test_posts",{from_date:"2027-02-30"}],["list_test_posts",{from_date:"2027-02-02",to_date:"2027-02-01"}]]){
    const res=await (await h.tool(name,args)).json();assert.equal(res.error.code,-32602);
  }
  assert.equal(h.calls.length,0);
});
test("finish requires exact-shaped hashes or known failure code; never media id",async()=>{
  const h=make();
  for(const args of [{id,revision},{id,revision,error_code:"anything"},{id,revision,video_sha256:hash,cover_sha256:hash,instagram_media_id:"real"}]){
    assert.equal((await (await h.tool("finish_trial",args)).json()).error.code,-32602);
  }
  for(const args of [{id,revision,video_sha256:hash,cover_sha256:hash},{id,revision,error_code:"uncertain"}]){
    assert.ok((await (await h.tool("finish_trial",args)).json()).result);
  }
  assert.equal(h.calls.length,2);
});
test("backend error is sanitized, not leaked and not retried",async()=>{
 let n=0;const h=make({call:async()=>{n++;throw Error("secret SQL test marker")}});const res=await (await h.tool("claim_trial",{id,revision})).json(); assert.equal(res.result.isError,true);assert.equal(n,1);assert.ok(!JSON.stringify(res).includes("secret SQL test marker"));
});
test("oversize request is rejected",async()=>{
  const h=make();const res=await h.tool("create_test_post",{title:"a".repeat(33000),date:"2027-01-01"});assert.equal(res.status,413);assert.equal(h.calls.length,0);
});
test("end-to-end protocol against simulated worker: one claim wins, hashes complete, no Instagram",async()=>{
  let state="approved",claimCount=0;
  const h=make({call:async(name,args)=>{
    if(name==="list_due_approved_trials")return state==="approved"?[{id,revision}]:[];
    if(name==="claim_trial"){
      if(state!=="approved"||args.revision!==revision)throw Error("unavailable");
      state="claimed";claimCount++;return {id,revision,video_sha256:hash,cover_sha256:hash};
    }
    if(name==="finish_trial"){
      if(state!=="claimed")throw Error("not claimed");
      state=args.video_sha256===hash&&args.cover_sha256===hash?"simulated":"error";return {state};
    }
    throw Error("not allowed");
  }});
  const due=await (await h.tool("list_due_approved_trials",{})).json();assert.equal(due.result.structuredContent.data.length,1);
  const results=await Promise.all([h.tool("claim_trial",{id,revision}),h.tool("claim_trial",{id,revision})].map(async r=>(await r).json()));
  assert.equal(results.filter(r=>!r.result.isError).length,1);assert.equal(claimCount,1);
  const finish=await (await h.tool("finish_trial",{id,revision,video_sha256:hash,cover_sha256:hash})).json();
  assert.equal(finish.result.structuredContent.data.state,"simulated");assert.equal(finish.result.structuredContent.never_publish,true);
});
