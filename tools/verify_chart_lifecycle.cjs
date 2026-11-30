const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const repo=path.resolve(__dirname,'..'),out=path.resolve(repo,'../output/beginner-walkthrough')
const {chromium}=require(require.resolve('playwright',{paths:[path.join(repo,'frontend')]}))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:1440,height:1000}}),report={cycles:0,errors:[]}
 let step='login';page.on('pageerror',error=>report.errors.push({step,stack:error.stack}))
 try{
  const credentials=JSON.parse(fs.readFileSync(path.resolve(repo,'../presentation_runtime_sprint3/demo_credentials.json'),'utf8').replace(/^\uFEFF/,'')).pro
  await page.goto('http://127.0.0.1:55193/login');await page.locator('#username').fill(credentials.username);await page.locator('#password').fill(credentials.password);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await page.waitForURL('**/dashboard')
  await page.goto('http://127.0.0.1:55193/company/AAPL');await page.locator('.chart-session-control').waitFor()
  for(let index=0;index<12;index++){
   step='range '+index;await page.getByRole('button',{name:index%2?'1 mes':'6 meses',exact:true}).click();await page.locator('.chart-session-control').waitFor()
   step='session '+index;await page.getByRole('button',{name:'Fecha anterior',exact:true}).click();await page.getByRole('button',{name:'Fecha siguiente',exact:true}).click()
   step='reset '+index;await page.getByRole('button',{name:'Ver rango completo',exact:true}).click();await page.setViewportSize({width:index%2?1440:390,height:1000});await page.waitForTimeout(100);report.cycles++
  }
  await page.setViewportSize({width:1440,height:1000});step='compatible selection'
  await page.goto('http://127.0.0.1:55193/compare?a=GOOGL&b=META&fiscal_year=2024');await page.locator('.comparison-reading').waitFor();await page.waitForTimeout(1000)
  report.example={tickers:['GOOGL','META'],year:2024,comparable:await page.locator('.comparison-reading-item.is-comparable').count(),notComparable:await page.locator('.comparison-reading-item.is-incompatible').count()}
  await page.locator('.comparison-reading').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'comparacion-googl-meta.png'),animations:'disabled'})
  fs.writeFileSync(path.join(out,'chart-stress-after.json'),JSON.stringify(report,null,2));assert.deepEqual(report.errors,[]);process.stdout.write(JSON.stringify(report)+'\n')
 }finally{await browser.close()}
})().catch(error=>{process.stderr.write(String(error.stack||error)+'\n');process.exitCode=1})
