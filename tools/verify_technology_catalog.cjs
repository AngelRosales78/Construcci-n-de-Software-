const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),out=path.resolve(repo,'../output/technology-catalog'),phase=process.argv.includes('--after')?'after':'before'
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const context=await browser.newContext({viewport:{width:1440,height:1000},recordVideo:{dir:path.join(out,'video'),size:{width:1440,height:1000}}})
 const page=await context.newPage(),errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 try {
  const credentials=JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3/demo_credentials.json'),'utf8').replace(/^\uFEFF/,'')).pro
  await page.goto('http://127.0.0.1:55193/login');await page.locator('#username').fill(credentials.username);await page.locator('#password').fill(credentials.password)
  await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL('**/dashboard')
  await page.goto('http://127.0.0.1:55193/search?sector=technology')
  await page.locator('.company-list .company-card-wrapper').first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(1100)
  const first=page.locator('.company-card-wrapper').first()
  await first.scrollIntoViewIfNeeded()
  const report=await page.evaluate(()=>({
   mode:document.documentElement.dataset.motionMode,preference:document.documentElement.dataset.motionPreference,
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,hover:matchMedia('(any-hover: hover)').matches,fine:matchMedia('(any-pointer: fine)').matches,
   heading:getComputedStyle(document.querySelector('.search-header h1')).font,
   name:getComputedStyle(document.querySelector('.company-name')).font,
   cardMotion:document.querySelector('.company-card-wrapper').dataset.motion,
   cardAnimation:getComputedStyle(document.querySelector('.company-card-wrapper')).animationName
  }))
  await page.mouse.move(300,30)
  await page.waitForTimeout(500)
  report.rest=await first.evaluate(el=>({transform:getComputedStyle(el).transform,background:getComputedStyle(el).backgroundColor}))
  await first.getByRole('button',{name:/Ver ficha de/}).hover()
  await page.waitForTimeout(500)
  report.hoverState=await first.evaluate(el=>({transform:getComputedStyle(el).transform,background:getComputedStyle(el).backgroundColor,shadow:getComputedStyle(el).boxShadow}))
  await page.screenshot({path:path.join(out,phase+'-hover.png'),animations:'disabled'})
  if(phase==='after') {
   assert.notEqual(report.hoverState.transform,'none')
   assert.match(report.heading,/IBM Plex Sans/)
   assert.match(report.name,/IBM Plex Sans/)
   const motion=page.locator('.search-header').getByLabel('Preferencia de animaciones')
   await motion.selectOption('reduced')
   await first.getByRole('button',{name:/Ver ficha de/}).hover();await page.waitForTimeout(450)
   assert.equal(await first.evaluate(el=>getComputedStyle(el).transform),'none')
   await motion.selectOption('full')
   await page.emulateMedia({reducedMotion:'reduce'})
   await first.getByRole('button',{name:/Ver ficha de/}).hover();await page.waitForTimeout(450)
   assert.notEqual(await first.evaluate(el=>getComputedStyle(el).transform),'none','Explicit full must work even when the OS reduces motion')
   await page.emulateMedia({reducedMotion:'no-preference'})
   for(const width of [1440,768,390,320]) {
    await page.setViewportSize({width,height:1000});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(350)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Overflow ${width}`)
    if(width<=760){const header=await page.locator('.workspace-header').boundingBox(),account=await page.locator('.workspace-account').boundingBox();assert.ok(account.y+account.height<=header.y+header.height+1,`Account controls must stay inside header ${width}`)}
    await page.screenshot({path:path.join(out,`catalog-${width}.png`),animations:'disabled'})
   }
   await page.setViewportSize({width:1440,height:1000})
   await page.getByLabel('Ordenar por:').selectOption('name')
   await page.locator('.company-card-wrapper').first().waitFor()
   await page.getByLabel('Sector:',{exact:true}).selectOption('healthcare')
   await page.waitForURL('**/search?**sector=healthcare**')
   await page.getByRole('heading',{name:'Empresas de salud',exact:true}).waitFor()
   await page.getByLabel('Sector:',{exact:true}).selectOption('technology')
   await page.waitForURL('**/search?**sector=technology**')
   await page.locator('.company-card-wrapper').first().getByRole('button',{name:/Ver ficha de/}).click()
   await page.waitForURL('**/company/**')
   await page.getByRole('button',{name:'← Volver',exact:true}).click()
   await page.waitForURL('**/search?**sector=technology**')
   assert.equal(await page.getByLabel('Sector:',{exact:true}).inputValue(),'technology')
   report.filters_and_return=true
  }
  report.errors=errors;assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,phase+'-report.json'),JSON.stringify(report,null,2))
  process.stdout.write(JSON.stringify(report)+'\n')
 }finally{
  const video=page.video();await context.close();fs.copyFileSync(await video.path(),path.join(out,phase+'-chrome.webm'));await browser.close()
 }
})().catch(error=>{process.stderr.write(String(error.stack || error)+'\n');process.exitCode=1})
