const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),out=path.resolve(repo,'../output/typography-and-pro')
;(async()=>{
 const credentials=JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3/demo_credentials.json'),'utf8').replace(/^\uFEFF/,'')).pro
 const base='http://127.0.0.1:58020/api/v1'
 const auth=await fetch(base+'/auth/token/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials)})
 assert.equal(auth.status,200)
 const access=(await auth.json()).access,headers={'Content-Type':'application/json',Authorization:'Bearer '+access}
 const usage=()=>fetch(base+'/user/ai-usage/',{headers}).then(r=>r.json())
 const before=await usage()
 const ask=async question=>{
  const response=await fetch(base+'/companies/AAPL/assistant/',{method:'POST',headers,body:JSON.stringify({action:'question',fiscal_year:2024,question}),signal:AbortSignal.timeout(65000)})
  return {status:response.status,body:await response.json()}
 }
 const result=await ask('¿Qué significa su liquidez?'),after=await usage()
 const greeting=await ask('Hola'),afterGreeting=await usage()
 assert.equal(greeting.status,200);assert.equal(afterGreeting.used,after.used)
 if(result.status===200)assert.ok(after.used===before.used || after.used===before.used+1)
 else assert.equal(after.used,before.used)
 const report={status:result.status,model:result.body.assistant?.model,mode:result.body.generation_mode,before,after,afterGreeting,
  messages:result.body.answer?.messages,validated_at:new Date().toISOString()}
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'live-credit.json'),JSON.stringify(report,null,2))
 process.stdout.write(JSON.stringify({status:report.status,model:report.model,mode:report.mode,before:before.used,after:after.used,greeting_charged:false})+'\n')
})().catch(error=>{process.stderr.write(String(error)+'\n');process.exitCode=1})
