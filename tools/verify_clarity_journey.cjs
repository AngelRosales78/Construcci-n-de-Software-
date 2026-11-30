const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),out=path.resolve(repo,'../output/clarity-journey'),web='http://127.0.0.1:55193'
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
const read=file=>JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3',file),'utf8').replace(/^\uFEFF/,''))
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true}),context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await context.newPage()
 const report={checks:[],errors:[],assistantActions:[]}
 page.on('pageerror',error=>report.errors.push(error.message))
 page.on('request',request=>{if(request.method()==='POST'&&/\/assistant\/$/.test(new URL(request.url()).pathname))report.assistantActions.push(request.postDataJSON()?.action)})
 const snap=async name=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})}
 const overflow=async name=>{if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)){await snap(name+'-overflow');process.stdout.write(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right})).filter(e=>e.right>innerWidth+.05)))+'\n');assert.fail(name+' overflow')}}
 const login=async creds=>{await page.goto(web+'/login');await page.locator('#username').fill(creds.username);await page.locator('#password').fill(creds.password);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL(/\/(dashboard|admin-panel)$/)}
 try{
  await login(read('demo_credentials.json').pro)
  const settings=page.locator('.motion-settings--header')
  await settings.locator('summary').click()
  await settings.getByText(/Tu navegador solicita menos movimiento/).waitFor()
  assert.equal(await settings.getByRole('button',{name:'Ver efecto'}).isDisabled(),true)
  await snap('01-movimiento-reducido')
  await settings.getByLabel('Preferencia de animaciones').selectOption('full')
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.motionMode),'full')
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true)
  await settings.getByRole('button',{name:'Ver efecto'}).click()
  assert.equal(await settings.locator('.motion-preview-tile').evaluate(el=>getComputedStyle(el).animationName),'fs-motion-preview')
  await snap('02-vista-previa');await page.keyboard.press('Escape')
  assert.equal(await settings.evaluate(el=>el.open),false)
  await page.reload();await page.getByRole('button',{name:'Soy nuevo, ¿cómo empiezo?',exact:true}).click()
  assert.equal(await page.evaluate(()=>document.activeElement.id),'home-start-guide')
  await snap('03-primera-lectura')
  const recent=page.getByRole('region',{name:'Empresas recientes'});await recent.scrollIntoViewIfNeeded()
  await recent.locator('li').first().waitFor()
  assert.ok(await recent.locator('.recent-company-copy strong').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16)
  await snap('04-recientes')
  await page.goto(web+'/search?sector=technology');await page.locator('.company-list .company-card').first().waitFor();await snap('05-catalogo')
  await page.goto(web+'/company/AAPL');await page.locator('.company-orientation').waitFor();await snap('06-negocio-y-balance')
  await page.getByRole('button',{name:'Conocer el negocio',exact:true}).click()
  assert.equal(await page.locator('.company-business').evaluate(el=>el.open),true)
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY')
  await page.getByRole('button',{name:'Abrir asistente IA',exact:true}).click()
  const dialog=page.getByRole('dialog',{name:'Entiende las cifras con IA'})
  await dialog.getByLabel('Tu pregunta',{exact:true}).waitFor()
  for(const name of ['Preguntar','Lectura rápida','Cambios entre años','Aprender'])assert.equal(await dialog.getByRole('button',{name,exact:true}).isVisible(),true)
  await snap('07-herramientas-ia')
  await dialog.getByRole('button',{name:'Aprender',exact:true}).click();await dialog.getByRole('heading',{name:'Aprende a interpretar las cifras'}).waitFor();await snap('08-aprender')
  await dialog.getByRole('button',{name:'Preguntar',exact:true}).click();await page.keyboard.press('Escape')
  for(const width of [1440,1280,1152,1100,768,390,320]){
   await page.setViewportSize({width,height:900})
   for(const [route,name] of [['/dashboard','inicio'],['/search?sector=technology','catalogo'],['/company/AAPL','empresa']]){
    await page.goto(web+route);await page.locator('h1').first().waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1100);await overflow(name+'-'+width)
    if(width===390)await snap(name+'-390')
   }
   if(width<=760){await page.getByRole('button',{name:'Abrir navegación',exact:true}).click();const side=page.locator('.motion-settings--sidebar');await side.locator('summary').click();assert.equal(await side.getByLabel('Preferencia de animaciones').isVisible(),true);await snap('ajustes-'+width);await page.keyboard.press('Escape');await page.keyboard.press('Escape')}
   await page.getByRole('button',{name:'Abrir asistente IA',exact:true}).click();await dialog.getByLabel('Tu pregunta',{exact:true}).waitFor()
   const composer=await dialog.locator('.assistant-question-form').boundingBox()
   assert.ok(composer.y>=0&&composer.y+composer.height<=901,'Composer '+width)
   const welcome=await dialog.locator('.assistant-chat-welcome').boundingBox(),log=await dialog.locator('.assistant-conversation').boundingBox()
   assert.ok(welcome.y>=log.y-1,'Welcome begins inside the conversation '+width)
   assert.equal(await dialog.evaluate(el=>el.scrollWidth>el.clientWidth),false,'Chat '+width)
   if(width===390)await snap('ia-390')
   await page.keyboard.press('Escape')
  }
  await context.clearCookies();await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()})
  await login(read('sprint4_admin_credentials.json'))
  for(const width of [1440,1280,1152,1100,390,320]){await page.setViewportSize({width,height:1000});await page.goto(web+'/admin-panel');await page.getByRole('heading',{name:'Tu centro de control'}).waitFor();await page.waitForTimeout(1100);await overflow('admin-'+width)}
  assert.deepEqual(report.errors,[]);assert.equal(report.assistantActions.some(action=>['question','summary'].includes(action)),false)
  report.checks=['Preferencia del sistema respetada','Activación explícita y vista previa','Preferencia conservada tras recargar','Guía visible y foco','Recientes legibles','Negocio desplegable con foco','Herramientas IA visibles','Aprender sin llamada al modelo','Distribución, navegación y editor a siete anchos','Cabecera de administración a seis anchos']
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));process.stdout.write(JSON.stringify(report)+'\n')
 }finally{await context.close();await browser.close()}
})().catch(error=>{process.stderr.write(String(error.stack||error)+'\n');process.exitCode=1})
