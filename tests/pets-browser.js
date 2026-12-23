const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const server=require('../scripts/dev').createServer()
server.listen(0,'127.0.0.1',async()=>{
  let browser
  try {
    const base='http://127.0.0.1:'+server.address().port+'/'
    browser=await chromium.launch({channel:'msedge',headless:true})
    const page=await browser.newPage()
    page.setDefaultTimeout(4000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.route('**/*',r=>{
      const url=r.request().url()
      if(url.includes('accounts.google.com/gsi/client')) return r.fulfill({contentType:'application/javascript',body:'window.google={accounts:{id:{initialize(){},renderButton(el,o){el.innerHTML="<button style=width:"+o.width+"px>Sign in</button>"}}}}'})
      if(url.startsWith(base+'api/')) return r.fulfill({json:{}})
      return url.startsWith(base)?r.continue():r.abort()
    })
    await page.goto(base+'pets.html')
    for (const width of [320,375,768,1024,1201,1440]) {
      await page.setViewportSize({width,height:820})
      await page.click('.guest-chip')
      await page.waitForSelector('.google-login button')
      const fits=await page.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,
        document.querySelector('.google-login button').getBoundingClientRect().right<=innerWidth,
        document.querySelector('.header-actions').getBoundingClientRect().right<=innerWidth])
      console.log(width,fits)
      assert.ok(fits.every(Boolean))
      await page.mouse.click(1,1)
    }
    for(const game of ['perfect-pour','mango-catcher']){
      await page.goto(base+'play.html?game='+game)
      if(await page.locator('#play-btn').count()) await page.click('#play-btn')
      await page.waitForSelector('#game-frame')
      const frame=await (await page.$('#game-frame')).contentFrame()
      await frame.waitForLoadState()
      await frame.evaluate(gameId=>{
        for(let i=0;i<(gameId==='perfect-pour'?10:5);i++){
          const msg={type:'ZORI_LEVEL',gameId,level:2+i,id:crypto.randomUUID().replaceAll('-','')}
          parent.postMessage(msg,location.origin)
          parent.postMessage(msg,location.origin)
        }
      },game)
      await page.waitForFunction(n=>document.querySelector('.pet-coins').textContent==='🪙 '+n,game==='perfect-pour'?10:15)
    }
    await page.goto(base+'pets.html')
    for(const type of ['buy','hatch','upgrade']) await page.click('[data-type='+type+']')
    await page.waitForSelector('[data-from="2"]')
    await page.reload()
    await page.waitForSelector('[data-from="2"]')
    assert.deepEqual(errors,[])
    console.log('Guest flow passed')
  }catch(e){console.error(e);process.exitCode=1}
  finally{await browser?.close();server.close()}
})
