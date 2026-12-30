import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
  '--no-sandbox','--disable-dev-shm-usage','--enable-webgl',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
// TerrainOcclusion is now shared with the village. Only map-specific code waits for the gate.
const mountainRequests=[],imports=[];page.on("request",r=>{if(r.url().includes("AuroraRegion.js"))imports.push(r.url())});
page.on('request',r=>{
  if(/\/(world\/Mountain(Region|Wildlife|Caves)|systems\/(CaveTrial|MountainRoutes))\.js$/.test(new URL(r.url()).pathname))mountainRequests.push(r.url());
});
page.on('pageerror',e=>errors.push(String(e?.stack??e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
// QA-only access, injected into a Playwright response. Production files never
// expose internal game objects or cheat shortcuts.
await page.route('**/src/main.js',async route=>{
  const r=await route.fetch(),s=await r.text(),needle='    new Game();';
  if(!s.includes(needle))throw Error('Main boot entry not found');
  await route.fulfill({response:r,body:s.replace(needle,'    window.__brumariaQAGame=new Game();')});
});
async function run(label,fn){
  const value=await page.evaluate(fn);
  if(await page.locator('#fatal').isVisible())throw Error(label+': '+(await page.locator('#fatal').innerText()).slice(0,1500));
  if(errors.length)throw Error(label+': '+errors.join('\n').slice(0,1500));
  console.log('PASS:',label,JSON.stringify(value));return value;
}
try{
  await page.goto(process.env.BRUMARIA_TEST_URL??'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:50000});
  await page.waitForFunction(()=>!!window.__brumariaQAGame,null,{timeout:45000});
  await page.locator('#start-btn').click();
  await page.locator('#start-screen').waitFor({state:'hidden',timeout:90000});
  await page.waitForFunction(()=>window.__brumariaQAGame?.started===true);
  assert.equal(imports.length,0);
  await run('Rota violeta',()=>{
    const g=window.__brumariaQAGame,d=g.dragon;
    d.mount();g.hero.setMounted(true,{animate:false});d.airborne=true;d.speed=0;d.group.position.set(-285,48,-282);
    d.yaw=g.cameraOrbit.yaw=0;g.updateCamera(2);g.ui.uiClock=1;g.ui.update(0,g);
    window.baseObstacles=g.world.obstacles.length;
    window.points=g.progression.points;
  });
  await page.locator('#aurora-route').click({timeout:8000});
  await page.waitForFunction(()=>window.__brumariaQAGame.ui.markerTarget?.x===-285);
  await page.screenshot({path:'artifacts/passagem-aurora.png'});
  await run('Travessia única',()=>{
    const g=window.__brumariaQAGame;
    g.dragon.group.position.set(-285,48,-362);
    const trip=g.updateExpedition(.02);
    if(!trip||trip!==g.updateExpedition(.02)||!document.querySelector('#map-loading').open)throw Error('Passagem duplicada');
  });
  await page.waitForFunction(()=>!window.__brumariaQAGame.mapTransition,null,{timeout:60000});
  await run('Caldeira ativa sem a expedição',()=>{
    const g=window.__brumariaQAGame;
    if(!g.aurora||g.mountain||!g.world.terrainTextures.suspended||g.islandSignals.visible)throw Error('Regiões simultâneas');
    if(g.world.detailStream.pending||g.world.detailStream.residentCount)throw Error('Lotes de ilhas ativos na caldeira');
    g.dragon.speed=0;
    return {calls:g.renderer.info.render.calls,peaks:g.aurora.peaks.length};
  });
  assert.equal(imports.length,1);
  assert.equal(mountainRequests.length,0);
  await page.screenshot({path:'artifacts/caldeira.png'});
  await page.keyboard.press('k');
  await page.waitForFunction(()=>window.__brumariaQAGame.ui.markerTarget?.z===1190);
  await page.locator('#aurora-route').click();
  await page.waitForFunction(()=>window.__brumariaQAGame.ui.markerTarget?.x===944);
  await run('Três santuários, save e retorno',async()=>{
    const g=window.__brumariaQAGame;
    const {SHRINES,AURORA_EXIT}=await import('/src/systems/AuroraRoute.js');
    for(const p of SHRINES){
      g.dragon.group.position.copy(p);
      g.updateExpedition(.01);g.updateExpedition(.01);
    }
    const data=g.saveSystem.read();
    if(g.progression.points!==window.points+3||!data.aurora.every(Boolean)||data.player.x!==-285)
      throw Error('Recompensa ou salvamento incorreto');
    const root=g.aurora.root;
    let disposed=0;root.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));
    g.dragon.group.position.copy(AURORA_EXIT);
    await g.updateExpedition(.01);
    if(!disposed||root.parent||g.aurora||g.world.mountainRegion||g.world.terrainTextures.suspended||
        g.world.obstacles.length!==window.baseObstacles||!g.islandSignals.visible)throw Error('Recursos não liberados');
    return {disposed};
  });
  await run('Reentrada e retorno à vila',async()=>{
    const g=window.__brumariaQAGame;
    g.dragon.group.position.set(-285,48,-362);
    await g.updateExpedition(.01);
    if(!g.aurora?.found.every(Boolean))throw Error('Perdeu os santuários');
    await g.resetPosition();
    if(g.aurora||g.dragon.group.position.x!==8||g.progression.points!==window.points+3||g.world.obstacles.length!==window.baseObstacles)
      throw Error('Falha no retorno à vila');
  });
  await run('Uma falha durante a construção volta ao arquipélago',async()=>{
    const g=window.__brumariaQAGame;
    const {AuroraRegion}=await import('/src/world/AuroraRegion.js');
    const build=AuroraRegion.prototype.build;
    AuroraRegion.prototype.build=async function(frame){await build.call(this,frame);throw Error('Falha simulada');};
    try{
      g.dragon.airborne=true;g.dragon.group.position.set(-285,48,-362);
      await g.updateExpedition(.01);
      if(g.aurora||g.world.mountainRegion||g.world.terrainTextures.suspended||g.mapTransition||
        g.world.obstacles.length!==window.baseObstacles||document.querySelector('#map-loading').open)
        throw Error('Falha deixou recursos na cena');
    }finally{AuroraRegion.prototype.build=build;}
  });
}finally{await browser.close();}
