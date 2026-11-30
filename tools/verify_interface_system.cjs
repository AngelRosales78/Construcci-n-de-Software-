// Local Chrome review: reads existing screens; does not save accounts, limits or payments.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),phase=process.argv.includes('--after')?'after':'before'
const out=path.resolve(repo,'../output/interface-system',phase),web='http://127.0.0.1:55193'
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
const read=name=>JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3',name),'utf8').replace(/^\uFEFF/,''))
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true}),report={screens:[],errors:[],motion:{}}
 const context=await browser.newContext({viewport:{width:1440,height:1000},recordVideo:{dir:path.join(out,'video'),size:{width:1440,height:1000}}}),page=await context.newPage()
 page.on('pageerror',err=>report.errors.push(err.message))
 const snap=async(name)=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(950);await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});report.screens.push(name)}
 const visit=async(route,name)=>{await page.goto(web+route);await page.locator('h1').first().waitFor();await snap(name)}
 const login=async(creds)=>{await page.goto(web+'/login');await page.locator('#username').fill(creds.username);await page.locator('#password').fill(creds.password);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL(/\/(dashboard|admin-panel)$/)}
 try {
  await visit('/login','01-login');await visit('/register','02-register');await visit('/forgot-password','03-recovery')
  await login(read('demo_credentials.json').pro)
  const routes=[['/dashboard','04-home'],['/search?sector=technology','05-catalog'],['/favorites','06-favorites'],['/notifications','07-alerts'],['/profile/notifications','08-preferences'],['/profile','09-profile'],['/profile/subscription','10-plans'],['/compare','11-comparison'],['/company/AAPL','12-company']]
  for(const [route,name] of routes)await visit(route,name)
  await page.getByRole('button',{name:'Abrir asistente IA',exact:true}).click()
  const chat=page.getByRole('dialog',{name:'Entiende las cifras con IA'})
  await chat.getByLabel('Tu pregunta',{exact:true}).waitFor();await snap('13-assistant')
  if(phase==='after'){
   await chat.getByLabel('Tu pregunta',{exact:true}).fill('Hola')
   await chat.getByRole('button',{name:'Enviar pregunta',exact:true}).click()
   await chat.locator('.assistant-message').first().waitFor();await snap('14-chat-greeting')
   report.chat_greeting=true
  }
  await page.keyboard.press('Escape')
  if(phase==='after'){
   for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:1000})
    for(const [route,name] of routes){
     await page.goto(web+route);await page.locator('h1').first().waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1100)
     if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)){
      const offenders=await page.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('body *')].map(el=>({tag:el.tagName,cls:el.className,x:el.getBoundingClientRect().x,right:el.getBoundingClientRect().right})).filter(el=>el.right>innerWidth+.05)}))
      await snap(`${name}-overflow-${width}`)
      fs.writeFileSync(path.join(out,'overflow.json'),JSON.stringify(offenders,null,2))
      assert.fail(`${name} overflow at ${width}`)
     }
     if(width===390)await snap(name+'-mobile')
    }
    await page.getByRole('button',{name:'Abrir asistente IA',exact:true}).click();await chat.getByLabel('Tu pregunta',{exact:true}).waitFor()
    const composer=await chat.locator('.assistant-question-form').boundingBox()
    assert.ok(composer.y>=0&&composer.y+composer.height<=1001,`Composer visible at ${width}`)
    assert.equal(await chat.evaluate(el=>el.scrollWidth>el.clientWidth),false,`Chat overflow at ${width}`)
    if(width===390)await snap('13-assistant-mobile')
    await page.keyboard.press('Escape')
   }
   await page.setViewportSize({width:1440,height:1000});await page.goto(web+'/dashboard');await page.waitForTimeout(1000)
   const tile=page.locator('.sector-tile').first();await tile.scrollIntoViewIfNeeded();await tile.hover();await page.waitForTimeout(600)
   report.motion.hover=await tile.evaluate(el=>({transform:getComputedStyle(el).transform,image:getComputedStyle(el.querySelector('img')).transform}))
   assert.notEqual(report.motion.hover.transform,'none')
   await page.locator('.workspace-footer').getByLabel('Preferencia de animaciones').selectOption('reduced')
   await tile.hover();assert.equal(await tile.evaluate(el=>getComputedStyle(el).transform),'none')
   await page.locator('.workspace-footer').getByLabel('Preferencia de animaciones').selectOption('full')
   await snap('15-hover')
   report.motion.reduced=true
  }
  await context.clearCookies();await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()})
  await login(read('sprint4_admin_credentials.json'))
  const adminRoutes=[['/admin-panel','16-admin'],['/admin-panel/users','17-users'],['/admin-panel/companies','18-companies'],['/admin-panel/monitoring?section=ai-limits','19-ai-limits'],['/admin-panel/monitoring?section=ai','20-ai-usage']]
  for(const [route,name]of adminRoutes)await visit(route,name)
  if(phase==='after')for(const width of [768,390,320]){
   await page.setViewportSize({width,height:1000})
   for(const [route,name] of adminRoutes){await page.goto(web+route);await page.locator('h1').first().waitFor();await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name} overflow at ${width}`);if(width===390)await snap(name+'-mobile')}
  }
  assert.deepEqual(report.errors,[])
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));process.stdout.write(JSON.stringify(report)+'\n')
 }finally{const video=page.video();await context.close();fs.copyFileSync(await video.path(),path.join(out,'FINDSCORE.webm'));await browser.close()}
})().catch(err=>{process.stderr.write(String(err.stack||err)+'\n');process.exitCode=1})
