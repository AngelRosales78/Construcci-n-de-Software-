const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),out=path.resolve(repo,'../output/typography-and-pro')
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
const web='http://127.0.0.1:55193',api='http://127.0.0.1:58020/api/v1'
const read=name=>JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3',name),'utf8').replace(/^\uFEFF/,''))
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'msedge',headless:true}),results={viewports:[],errors:[]}
 async function login(credentials,options={}) {
  const context=await browser.newContext({viewport:{width:1440,height:1000},...options}),page=await context.newPage()
  page.on('pageerror',error=>results.errors.push(error.message))
  await page.goto(web+'/login');await page.locator('#username').fill(credentials.username);await page.locator('#password').fill(credentials.password)
  await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL(/\/(dashboard|admin-panel)$/)
  await page.evaluate(()=>document.fonts.ready)
  return {context,page}
 }
 try {
  const {context,page}=await login(read('demo_credentials.json').pro,{recordVideo:{dir:path.join(out,'motion-video'),size:{width:1280,height:900}}})
  assert.equal(await page.getByRole('link',{name:'Abrir administración'}).count(),0)
  await page.goto(web+'/company/AAPL')
  await page.getByRole('heading',{name:'Apple Inc.',exact:true}).waitFor()
  await page.locator('#company-overview .financial-health').waitFor()
  await page.waitForFunction(()=>document.querySelectorAll('[data-motion=shown]').length>0)
  const reveal=await page.locator('[data-motion=shown]').first().evaluate(el=>getComputedStyle(el).animationName)
  assert.equal(reveal,'findscore-reveal');results.reveal_animation=reveal
  assert.equal(await page.locator('.dashboard-title h1').evaluate(el=>getComputedStyle(el).fontWeight),'500')
  const action=page.getByRole('button',{name:'Ver cifras de liquidez →',exact:true})
  await action.hover();await page.waitForTimeout(350)
  assert.equal(await action.evaluate(el=>getComputedStyle(el).backgroundSize),'100% 1px')
  results.hover_underline=true
  await page.screenshot({path:path.join(out,'company-refined.png'),animations:'disabled'})
  await page.getByRole('button',{name:'Abrir asistente IA',exact:true}).click()
  const drawer=page.getByRole('dialog',{name:'Entiende las cifras con IA'})
  await drawer.getByLabel('Tu pregunta',{exact:true}).waitFor()
  assert.ok(await drawer.getByText(/de 50 consultas disponibles hoy/).count())
  for(const [width,height] of [[1440,1000],[390,844],[320,600]]) {
   await page.setViewportSize({width,height})
   const box=await drawer.locator('.assistant-question-form').boundingBox()
   assert.ok(box.y>=0 && box.y+box.height<=height,`Composer visible ${width}`)
   assert.equal(await drawer.evaluate(el=>el.scrollWidth>el.clientWidth),false)
   await page.screenshot({path:path.join(out,`chat-pro-${width}.png`),animations:'disabled'})
   results.viewports.push(width)
  }
  // A simulated daily-limit response checks the UI without spending the presentation account's allowance.
  await page.route('**/companies/AAPL/assistant/',route=>route.request().method()==='POST' ? route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({code:'ai_daily_limit',ai_usage:{plan:'free',limit:5,used:5,remaining:0,resets_at:'2026-11-30T00:00:00-05:00'}})}) : route.continue())
  await drawer.getByLabel('Tu pregunta',{exact:true}).fill('¿Qué significa su liquidez?')
  await drawer.getByRole('button',{name:'Enviar pregunta',exact:true}).click()
  await drawer.getByRole('alert').getByText(/Usaste tus consultas de IA de hoy/).waitFor()
  assert.equal(await drawer.getByLabel('Tu pregunta',{exact:true}).inputValue(),'¿Qué significa su liquidez?')
  await drawer.getByText('0 de 5 consultas disponibles hoy').waitFor()
  results.simulated_daily_limit_ui=true
  await page.screenshot({path:path.join(out,'free-limit-ui.png'),animations:'disabled'})
  await page.unroute('**/companies/AAPL/assistant/')
  await page.keyboard.press('Escape')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(web+'/dashboard');await page.getByRole('heading',{name:/Detrás de cada cifra/}).waitFor()
  assert.equal(await page.locator('.clarity-hero h1').evaluate(el=>getComputedStyle(el).animationName),'none')
  results.reduced_motion=true
  const motionVideo=page.video()
  await context.close()
  fs.copyFileSync(await motionVideo.path(),path.join(out,'motion-demo.webm'))
  const admin=await login(read('sprint4_admin_credentials.json'))
  await admin.page.getByRole('link',{name:'Abrir administración',exact:true}).click()
  await admin.page.getByRole('heading',{name:'Tu centro de control'}).waitFor()
  await admin.page.screenshot({path:path.join(out,'admin-dashboard.png'),animations:'disabled'})
  await admin.page.locator('.admin-destinations').getByRole('link',{name:/Límites de IA por plan/}).click()
  const free=admin.page.getByRole('spinbutton',{name:/Plan Free/}),pro=admin.page.getByRole('spinbutton',{name:/Plan Pro/})
  await free.waitFor();assert.equal(await free.inputValue(),'5');assert.equal(await pro.inputValue(),'50')
  await admin.page.getByRole('button',{name:'Guardar límites',exact:true}).click()
  await admin.page.getByText(/Límites guardados/).waitFor()
  results.admin_save_verified=true
  for(const width of [1440,390,320]){
   await admin.page.setViewportSize({width,height:1000})
   assert.equal(await admin.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Admin overflow ${width}`)
   await admin.page.screenshot({path:path.join(out,`admin-limits-${width}.png`),animations:'disabled'})
  }
  await admin.context.close()
  assert.deepEqual(results.errors,[])
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(results,null,2))
  process.stdout.write(JSON.stringify(results)+'\n')
 }finally{await browser.close()}
})().catch(error=>{process.stderr.write(String(error.stack || error)+'\n');process.exitCode=1})
