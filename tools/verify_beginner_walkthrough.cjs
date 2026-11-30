// A simulated first visit. No questions, summaries or network checks are sent to the AI provider.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),phase=process.argv.includes('--after')?'after':'before',out=path.resolve(repo,'../output/beginner-walkthrough',phase),web='http://127.0.0.1:55193'
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
const read=name=>JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3',name),'utf8').replace(/^\uFEFF/,''))
;(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true}),context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage()
 const report={screens:[],errors:[],errorDetails:[],aiPosts:0}
 page.on('pageerror',err=>{report.errors.push(err.message);report.errorDetails.push({url:page.url(),stack:err.stack});process.stdout.write(JSON.stringify(report.errorDetails.at(-1))+'\n')});page.on('request',req=>{if(req.method()==='POST'&&/\/assistant\/$/.test(new URL(req.url()).pathname))report.aiPosts++})
 const snap=async name=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1050);await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});report.screens.push(name)}
 const login=async creds=>{await page.goto(web+'/login');await page.locator('#username').fill(creds.username);await page.locator('#password').fill(creds.password);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL(/\/(dashboard|admin-panel)$/)}
 try{
  await login(read('demo_credentials.json').pro)
  await page.goto(web+'/dashboard');await page.locator('.first-reading').waitFor();await snap('01-inicio')
  await page.goto(web+'/company/AAPL');await page.locator('.company-orientation').waitFor();await snap('02-empresa')
  await page.locator('.price-chart').scrollIntoViewIfNeeded();await page.locator('.chart-session-control').waitFor();await snap('03-precios')
  if(phase==='after'){
   await page.getByRole('button',{name:'6 meses',exact:true}).click();await page.locator('.price-range-summary').waitFor()
   const input=page.getByRole('slider',{name:'Consultar un precio histórico'}),last=await input.inputValue()
   await page.getByRole('button',{name:'Fecha anterior',exact:true}).click();assert.equal(Number(await input.inputValue()),Number(last)-1)
   await page.getByRole('button',{name:'Fecha siguiente',exact:true}).click();assert.equal(await input.inputValue(),last)
   await page.getByRole('button',{name:'Ver rango completo',exact:true}).click();await snap('04-precios-6m');report.price_controls=true
   for(const name of ['1 mes','6 meses','1 mes','6 meses']){
    await page.getByRole('button',{name,exact:true}).click();await page.locator('.chart-session-control').waitFor()
    await page.getByRole('button',{name:'Fecha anterior',exact:true}).click();await page.getByRole('button',{name:'Fecha siguiente',exact:true}).click()
    await page.getByRole('button',{name:'Ver rango completo',exact:true}).click()
   }
  }
  await page.goto(web+'/compare');await page.getByRole('heading',{name:'Compara dos empresas',exact:true}).waitFor();await snap('05-comparar-seleccion')
  await page.goto(web+'/compare?a=AAPL&b=MSFT&fiscal_year=2024');await page.getByRole('region',{name:'Resultado de la selección'}).waitFor();await snap('06-comparar')
  await page.locator('.comparison-result').scrollIntoViewIfNeeded();await snap('07-diferencias')
  if(phase==='after'){
   await page.locator('.comparison-reading').waitFor();assert.equal(await page.locator('.comparison-reading-item').count(),5)
   for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:1000})
    for(const [route,name] of [['/company/AAPL','precios'],['/compare?a=AAPL&b=MSFT&fiscal_year=2024','comparador']]){
     await page.goto(web+route);await page.locator('h1').first().waitFor();if(name==='precios')await page.locator('.price-chart').scrollIntoViewIfNeeded();else await page.locator('.comparison-reading').scrollIntoViewIfNeeded();await page.waitForTimeout(1000)
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name} overflow ${width}`)
     if(width===390)await snap(name+'-390')
    }
   }
  }
  await page.setViewportSize({width:1440,height:1000});await context.clearCookies();await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await login(read('sprint4_admin_credentials.json'))
  await page.goto(web+'/admin-panel/companies');await page.locator('.account-table tbody tr').first().waitFor();await snap('08-catalogo-admin')
  if(phase==='after'){
   const queue=page.getByRole('region',{name:'Revisión de esta página'});await queue.waitFor()
   const buttons=queue.getByRole('button');let chosen=false
   for(const button of await buttons.all()){if(await button.isEnabled() && (await button.getAttribute('data-review'))!=='all'){await button.click();chosen=true;break}}
   assert.ok(chosen);await snap('09-pendientes');report.review_filter=true
   await queue.getByRole('button',{name:/Todas en esta página/}).click()
   for(const width of [768,390,320]){await page.setViewportSize({width,height:1000});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(1000);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Admin overflow '+width);if(width===390)await snap('admin-390')}
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));assert.equal(report.aiPosts,0);assert.deepEqual(report.errors,[]);process.stdout.write(JSON.stringify(report)+'\n')
 }finally{await context.close();await browser.close()}
})().catch(err=>{process.stderr.write(String(err.stack||err)+'\n');process.exitCode=1})
