import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
  '--no-sandbox','--disable-dev-shm-usage','--enable-webgl',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
// TerrainOcclusion is now shared with the village. Only map-specific code waits for the gate.
const mountainRequests=[];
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

  const training=await run('Treino básico, avanço de missão, desafio avançado e cooldown',()=>{
    const g=window.__brumariaQAGame;
    g.missions.stage=6;g.missions.progress=0;g.missions.refreshVisible();
    if(!g.dragon.riding){g.dragon.mount();g.hero.setMounted(true);}
    g.dragon.airborne=false;
    g.dragon.speed=0;
    g.dragon.group.position.set(8,g.world.groundHeightAt(8,7)+2.58,7);
    const initial=g.progression.points,prev=g.progression.circuits;
    g.startTraining('basic');
    if(!g.training.active)throw Error('Treino básico não iniciou');
    for(const spot of g.training.definition.checkpoints){
      g.dragon.group.position.set(...spot);
      g.training.update(.05,g.elapsed,g.dragon);
    }
    if(g.training.active||g.missions.stage!==7)throw Error('Treino básico não completou missão final');
    if(g.progression.circuits!==prev+1||g.progression.points!==initial+3)throw Error('Recompensa básica errada');
    g.dragon.group.position.set(8,g.world.groundHeightAt(8,7)+2.58,7);
    g.dragon.airborne=false;
    g.startTraining('advanced');
    if(g.training.active)throw Error('Cooldown permitiu repetir treino imediatamente');
    g.training.update(26,g.elapsed,g.dragon);
    g.startTraining('advanced');
    if(!g.training.active)throw Error('Treino avançado bloqueado indevidamente');
    const first=g.training.definition.checkpoints[0];
    g.dragon.group.position.set(...first);
    g.dragon.speed=9;
    g.training.update(.05,g.elapsed,g.dragon);
    if(g.training.progress!==0)throw Error('Aro avançado aceitou velocidade baixa');
    g.dragon.speed=22;
    for(const spot of g.training.definition.checkpoints){
      g.dragon.group.position.set(...spot);
      g.training.update(.05,g.elapsed,g.dragon);
    }
    if(g.training.active||g.progression.circuits!==prev+2||g.progression.points!==initial+5)
      throw Error('Treino avançado não concluiu corretamente');
    g.training.update(40,g.elapsed,g.dragon);
    if(g.progression.points!==initial+5)throw Error('Recompensa duplicada');
    return {stage:g.missions.stage,circuits:g.progression.circuits,earned:g.progression.points-initial};
  });
  assert.equal(training.stage,7);

  const before=await run('Aproximação e portal bloqueado não carregam o mapa',()=>{
    const g=window.__brumariaQAGame,d=g.dragon,stage=g.missions.stage;
    d.airborne=true;d.speed=0;
    for(const [x,y,mission] of [[515,50,stage],[603,44,stage],[632,110,stage],[632,44,2]]){
      g.missions.stage=mission;
      d.group.position.set(x,y,-192.5);
      g.updateExpedition(.05);
      if(g.mapTransition||g.mountain||document.querySelector('#map-loading').open)throw Error('Carga antecipada');
    }
    g.missions.stage=stage;d.group.position.set(515,50,-192.5);
    g.cycleMountainRoute();g.ui.update(.5,g);
    if(g.ui.markerTarget?.x!==g.portal.position.x||g.mapTransition||g.mountain)
      throw Error('Marcar o portal iniciou o carregamento ou errou o destino');
    g.cycleMountainRoute();g.ui.update(.5,g);
    if(g.ui.markerTarget)throw Error('Não voltou à rota da missão');
    return g.world.obstacles.length;
  });
  assert.deepEqual(mountainRequests,[]);
  await page.evaluate(()=>{
    const g=window.__brumariaQAGame;
    // Hold the import so the loading screen can be verified even on a warm cache.
    const build=g.buildMountain;
    g.buildMountain=async function(){
      await new Promise(resolve=>{window.resumePassage=resolve;});
      g.buildMountain=build;
      return build.call(g);
    };
    g.dragon.group.position.set(632,44,-192.5);
    g.effects.pulse(g.dragon.group.position);
    const first=g.updateExpedition(.05);
    if(!first||first!==g.updateExpedition(.05))throw Error('Transição duplicada');
    window.travelTime=g.elapsed;
  });
  await page.waitForFunction(()=>!!window.resumePassage);
  assert.equal(await page.locator('#map-loading').isVisible(),true);
  assert.equal(await page.locator('#map-destination').innerText(),'Montanhas da Sombra');
  await page.keyboard.press('Escape');
  await page.screenshot({path:'artifacts/mountain-loading.png'});
  const gate=await run('Portal monta região sob demanda, entra sem limpar progresso',async()=>{
    const g=window.__brumariaQAGame;
    if(g.elapsed!==window.travelTime||!document.querySelector('#map-loading').open)throw Error('Simulação avançou durante a viagem');
    window.resumePassage();
    await g.mapTransition;
    if(g.mapTransition||document.querySelector('#map-loading').open)throw Error('Tela de viagem ficou aberta');
    if(g.effects.pulseRing.visible||g.effects.buckets.pulse.particles.length)
      throw Error('Pulso da ilha atravessou o portal');
    if(g.world.lampBatch.visible||g.world.lanternGlow.visible)
      throw Error('Lanternas da vila ativas no segundo mapa');
    if(Math.abs(g.world.sun.target.position.x-g.dragon.group.position.x)>5)
      throw Error('A luz não acompanhou a chegada às montanhas');
    if(!g.world.harbor.away||g.world.harbor.boats.some(b=>b.root.visible))throw Error('Porto ativo nas montanhas');
    if(!g.mountain||!g.world.mountainRegion)throw Error('Carregamento dinâmico não criou MountainRegion');
    const terrain=g.world.terrainTextures;
    if(!terrain.suspended||terrain.levels.size||terrain.retireTimers.size||
       [...terrain.loading.keys()].some(url=>!url.endsWith('_low.webp')))
      throw Error('Texturas de alta resolução das ilhas ficaram nas montanhas');
    const added=g.mountain.obstacles.length;
    if(added<3)throw Error('Região não tem colisões');
    if(!g.inMountain||!g.expedition.inRegion)throw Error('Portal não moveu para nova região');
    return {inMountain:g.inMountain,x:g.dragon.group.position.x,added};
  });
  assert.equal(gate.inMountain,true);
  assert.equal(mountainRequests.length,5);
  await run('A prova não interfere na missão dos barcos',()=>{
    const g=window.__brumariaQAGame;
    g.toggleCaveTrial();
    if(g.mountain.trial.active)throw Error('Prova liberada antes do chefe');
    return true;
  });
  assert.ok(await page.evaluate(()=>window.__brumariaQAGame.world.obstacles.length)>=before+gate.added);
  await page.waitForTimeout(300);
  await page.screenshot({path:'artifacts/mountain-entry.png'});

  await page.waitForFunction(()=>{
    const w=window.__brumariaQAGame.world;
    return w.terrainTextures.loading.get('./assets/textures/terrain/crystal_diff_low.webp')===w.rockMap.value;
  },null,{timeout:45000});
  await run('Radar e marcador seguem um bando, com troca pelo toque e pelo teclado',()=>{
    const g=window.__brumariaQAGame,ui=g.ui,m=g.mountain;
    ui.update(.5,g);
    const button=document.getElementById('route-next');
    if(button.classList.contains('hidden')||!ui.waypoint.textContent.includes('Navio'))throw Error('Rota inicial ausente');
    button.click();ui.update(.5,g);ui.positionFlightMarker(g);
    if(ui.markerTarget!==m.wildlife.leaders[0]||ui.marker.classList.contains('hidden')||
       !ui.waypoint.textContent.includes('Aurora')||ui.marker.style.transform.includes('NaN'))
      throw Error('Rota não acompanhou o líder');
    return ui.waypoint.textContent;
  });
  await page.keyboard.press('l');
  await page.waitForFunction(()=>window.__brumariaQAGame.ui.waypoint.textContent.includes('Poente'),null,{timeout:45000});
  await page.screenshot({path:'artifacts/mountain-routes.png'});
  const landscape=await page.evaluate(()=>{
    const {world:w,mountain:m,camera,renderer,scene}=window.__brumariaQAGame;
    const rocks=[w.coastRocks,m.rocksMesh,m.root.getObjectByName('MACIÇO_DA_SOMBRA'),
      m.root.getObjectByName('GALERIAS_DA_SOMBRA'),scene.getObjectByName('PENHASCOS_DO_REFUGIO')];
    for(const rock of rocks){
      const shader={uniforms:{},vertexShader:'',fragmentShader:''};
      rock.material.onBeforeCompile(shader);
      if(shader.uniforms.uStrata!==w.rockMap)throw Error('A rocha perdeu o mapa compartilhado');
    }
    if(w.water.material.map!==w.water.material.bumpMap||!w.water.geometry.attributes.shoal)
      throw Error('Relevo e cor do oceano devem compartilhar a textura');
    const batches=m.wildlife.batches.flat();
    if(batches.length!==6||!batches.every(b=>b.isInstancedMesh&&b.count===3))
      throw Error('Instâncias dos bandos incompletas');
    const parts=m.boats.map((boat,i)=>{
      if(m.boatSails[i].parent!==boat||m.boatMasts[i].parent!==boat||m.boatDecks[i].parent!==boat)
        throw Error('Parte móvel fundida ao casco');
      let count=0;boat.traverse(obj=>{if(obj.isMesh)count++;});return count;
    });
    if(parts.some(n=>n>16)||w.villageCabins.some(h=>h.children.length!==1))
      throw Error('Excesso de peças separadas nos navios ou nas casas');
    const view=camera.clone();
    view.position.set(865,68,135);view.lookAt(1030,26,-20);
    renderer.render(scene,view);
    return {calls:renderer.info.render.calls,parts,image:renderer.domElement.toDataURL('image/png')};
  });
  writeFileSync('artifacts/paisagem-montanhas.png',Buffer.from(landscape.image.split(',')[1],'base64'));
  console.log('PASS: Paisagem, mapa compartilhado, peças dos navios e chamadas',landscape.parts,landscape.calls);

  const crossing=await run('Galerias de voo, feira e mar',()=>{
    const g=window.__brumariaQAGame,d=g.dragon,region=g.mountain;
    const {market,water,tide}=g.world;
    if(!market.geometry.attributes.position.count||!Number.isFinite(tide.value)||
       water.geometry.parameters.width/2<region.passes[1].east+50)throw Error('Cenário incompleto');
    const paths=[],points=g.progression.points;
    const start=d.group.position.clone(),wind=d.windStrength,yaw=d.yaw;
    d.setWind(0);
    for(const pass of region.passes){
      for(const dir of [-1,1]){
        const end=dir>0?pass.east+10:pass.west-10;
        d.group.position.set(dir>0?pass.west-10:pass.east+10,pass.altitude,pass.z);
        d.yaw=-dir*Math.PI/2;d.turnAxis=0;d.speed=28;d.verticalVelocity=0;
        g.cameraOrbit.yaw=d.yaw;g.cameraOrbit.pitch=0;
        g.camera.position.set(d.group.position.x-dir*21,pass.altitude+8,pass.z);
        const input={cameraYaw:d.yaw,axis:key=>key==='w'?-1:0,isDown:()=>false};
        let steps=0;
        while(dir*(end-d.group.position.x)>0&&steps<360){
          d.update(1/30,input,steps/30);
          g.updateCamera(1/30);g.updateExpedition(1/30);
          if(Math.abs(d.group.position.z-pass.z)>2||!Number.isFinite(g.camera.position.y))throw Error('Desvio no túnel');
          steps++;
        }
        if(steps>=360||!d.airborne)throw Error('Voo bloqueado em '+pass.name);
        paths.push([pass.name,dir,steps]);
      }
    }
    d.group.position.copy(start);d.setWind(wind);d.yaw=yaw;g.cameraOrbit.yaw=yaw;
    if(!g.survey.crossed.every(Boolean)||g.progression.points!==points+5)
      throw Error('Recompensas de travessia ausentes ou duplicadas');
    return {paths,coast:market.name,span:water.geometry.parameters.width};
  });
  assert.equal(crossing.paths.length,6);

  await run('Oclusão do relevo e setores do pinhal sem alterar a frota',()=>{
    const g=window.__brumariaQAGame,m=g.mountain,w=m.wildlife,cam=g.camera.clone();
    const before=m.boats.map(b=>b.visible);
    cam.position.set(917,22,57);cam.lookAt(1030,22,57);
    w.updateVisibility(cam);
    const low=w.trees.count,hidden=w.ships.filter(s=>!s.parent.visible).length;
    if(!hidden||!low||low>=w.forest.total||g.islandSignals.visible)throw Error('Sem descarte junto ao paredão');
    cam.position.set(1042,470,3);cam.lookAt(1042,0,3);
    w.updateVisibility(cam);
    if(w.trees.count!==w.forest.total||w.ships.some(s=>!s.parent.visible)||
        m.boats.some((b,i)=>b.visible!==before[i]))throw Error('A vista aérea perdeu navios ou árvores');
    w.updateVisibility(g.camera);
    return {low,hidden,total:w.forest.total};
  });
  const survey=await run('Bandos, pinhais e descobertas nos ninhos',()=>{
    const g=window.__brumariaQAGame,d=g.dragon,w=g.mountain.wildlife;
    const start=d.group.position.clone(),yaw=d.yaw,speed=d.speed,points=g.progression.points;
    if(!w.trees.isInstancedMesh||w.forest.total<500||w.forest.total!==w.trees.instanceMatrix.count||w.groups.flat().length!==6)
      throw Error('Pinhal ou bandos incompletos');
    if(g.mountain.obstacles.filter(o=>o.type==='tree').length!==w.forest.total)
      throw Error('Colisores dos pinheiros ausentes');
    d.airborne=true;d.speed=17;
    for(let i=0;i<2;i++)for(let step=0;step<43;step++){
      const {x,y,z,yaw}=w.leaders[i];
      d.group.position.set(x+12*Math.sin(yaw),y,z+12*Math.cos(yaw));
      d.yaw=yaw;g.updateExpedition(.05);
    }
    if(g.progression.points!==points+2)throw Error('Vigília não concluída');
    for(const {x,y,z} of w.nests){
      d.group.position.set(x,y+9,z);g.updateExpedition(.05);g.updateExpedition(.05);
    }
    if(w.nests.some(n=>n.signal.visible)||g.progression.points!==points+4||g.expedition.phase!=='boats')
      throw Error('Descobertas ou recompensa dos ninhos incorretas');
    d.group.position.copy(start);d.yaw=yaw;d.speed=speed;
    return {trees:w.forest.total,earned:g.progression.points-points,...g.survey.snapshot()};
  });
  assert.deepEqual(survey.nests,[true,true,true]);
  assert.deepEqual(survey.flocks,[true,true]);

  const ships=await run('Combate verdadeiro: afundar 3 barcos com dois tiros cada',()=>{
    const g=window.__brumariaQAGame;
    const shoot=target=>{
      const p=target.position;
      g.dragon.group.position.set(p.x,p.y,p.z+66);
      g.dragon.yaw=0;g.dragon.group.rotation.y=0;
      g.dragon.speed=0;g.dragon.fireCooldown=0;
      g.dragon.energy=g.progression.stats.maxEnergy;
      g.dragon.group.updateMatrixWorld(true);
      const before=g.projectiles.length;
      g.fire();
      if(g.projectiles.length<=before)throw Error('Disparo não gerado');
      for(let i=0;i<22;i++)g.updateProjectiles(.05);
      g.clearProjectiles();
    };
    for(let boatIndex=0;boatIndex<3;boatIndex++){
      const ship=g.mountain.boats[boatIndex];
      shoot(ship);
      if(g.expedition.boatHealth[boatIndex]!==1)throw Error('Primeiro acerto no barco '+boatIndex+' falhou');
      shoot(ship);
      if(g.expedition.boatHealth[boatIndex]!==0)throw Error('Barco '+boatIndex+' não afundou');
    }
    if(g.expedition.phase!=='boss'||g.expedition.boatsSunk!==3)throw Error('Chefe não foi liberado');
    return {boats:g.expedition.boatHealth,phase:g.expedition.phase,visible:g.mountain.boss.visible};
  });
  assert.equal(ships.phase,'boss');
  await page.waitForTimeout(400);
  await page.screenshot({path:'artifacts/mountain-boss.png'});

  const attack=await run('Chefe anuncia ataque antes de disparar',()=>{
    const g=window.__brumariaQAGame,b=g.mountain.boss;
    g.dragon.group.position.copy(b.position).add({x:0,y:0,z:95});
    g.dragon.airborne=true;g.dragon.speed=0;
    let warned=false,fired=false;
    const atStart=g.bossAttackCount;
    for(let i=0;i<112;i++){
      g.updateExpedition(.05);
      if(g.bossAttackState.warned)warned=true;
      if(g.bossAttackCount>atStart){fired=true;break;}
    }
    if(!warned||!fired)throw Error('Chefe não anunciou e disparou no intervalo previsto');
    if(g.bossCounterTime<=0)throw Error('Janela de contra-ataque ausente');
    g.clearProjectiles();
    return {warned,fired,pattern:g.bossAttackCount,counter:g.bossCounterTime};
  });
  assert.equal(attack.fired,true);

  const checkpoint=await run('Salvar montanha com barcos concluídos e chefe ativo',()=>{
    const g=window.__brumariaQAGame;
    g.dragon.group.position.set(940,54,43);g.dragon.airborne=true;
    if(!g.saveGame())throw Error('Falha ao salvar progresso da montanha');
    return {phase:g.expedition.phase,boatHealth:[...g.expedition.boatHealth],boss:g.expedition.bossHealth};
  });
  assert.equal(checkpoint.phase,'boss');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__brumariaQAGame,null,{timeout:45000});
  await page.locator('#start-btn').click();
  await page.locator('#start-screen').waitFor({state:'hidden',timeout:90000});
  const restore=await run('Restaurar campanha da montanha ao recarregar',async()=>{
    const g=window.__brumariaQAGame;
    if(g.expedition.phase!=='boss'||g.expedition.boatsSunk!==3)throw Error('Save perdeu barcos e chefe');
    if(!g.survey.crossed.every(Boolean))throw Error('Save perdeu as travessias');
    if(!g.survey.flocks.every(Boolean)||!g.survey.nests.every(Boolean))throw Error('Save perdeu as descobertas das montanhas');
    if(g.dragon.group.position.x>650)throw Error('Save distante não voltou ao portal');
    if(g.mountain||g.mapTransition)throw Error('O save carregou as montanhas antecipadamente');
    g.dragon.airborne=true;
    g.dragon.group.position.set(632,44,-192.5);
    await g.updateExpedition(.05);
    if(!g.inMountain||g.expedition.phase!=='boss')throw Error('Retorno à montanha falhou');
    return {phase:g.expedition.phase,boats:g.expedition.boatsSunk,entry:g.dragon.group.position.x};
  });
  assert.equal(restore.phase,'boss');

  const boss=await run('Derrotar chefe com projéteis e contra-ataque',()=>{
    const g=window.__brumariaQAGame;
    let shots=0;
    while(g.expedition.bossHealth>0&&shots<14){
      const p=g.mountain.boss.position;
      g.dragon.group.position.set(p.x,p.y,p.z+69);
      g.dragon.yaw=0;g.dragon.group.rotation.y=0;
      g.dragon.speed=0;g.dragon.airborne=true;
      g.dragon.fireCooldown=0;
      g.dragon.energy=g.progression.stats.maxEnergy;
      g.dragon.group.updateMatrixWorld(true);
      if(shots===0)g.bossCounterTime=1.0;
      g.fire();
      for(let i=0;i<22;i++)g.updateProjectiles(.05);
      g.clearProjectiles();shots++;
    }
    if(g.expedition.phase!=='return'||g.expedition.bossHealth!==0)
      throw Error('Chefe não derrotado: '+JSON.stringify(g.expedition.snapshot()));
    return {shots,health:g.expedition.bossHealth,phase:g.expedition.phase};
  });
  assert.equal(boss.phase,'return');

  const trialResult=await run('Três Grutas usa o mesmo aro, salva o recorde e premia uma vez',()=>{
    const g=window.__brumariaQAGame,d=g.dragon,m=g.mountain;
    const points=g.progression.points,ring=m.entryBeacon,home=ring.position.clone();
    const trial=m.trial,button=document.getElementById('cave-trial');
    const children=m.root.children.length,textures=g.renderer.info.memory.textures;
    d.airborne=true;
    g.ui.update(1,g);
    if(button.classList.contains('hidden'))throw Error('Prova não foi liberada');
    button.click();g.ui.update(1,g);
    if(!trial.active||!g.ui.questTitle.textContent.includes('Marés'))throw Error('HUD de largada ausente');
    button.click();
    if(trial.active||!ring.position.equals(home))throw Error('Cancelamento perdeu o aro');
    let best;
    for(const dt of [.05,.04]){
      button.click();
      d.group.position.set(858,17,-207);g.updateExpedition(dt);
      for(const [index,dir] of [[0,1],[2,1],[1,-1]]){
        const pass=m.passes[index],entry=dir===1?pass.west:pass.east,exit=dir===1?pass.east:pass.west;
        const start=d.group.position.clone(),aligned=start.clone().set(entry-dir*10,pass.altitude,pass.z);
        const steps=Math.ceil(start.distanceTo(aligned)/2);
        for(let n=1;n<=steps;n++){
          d.group.position.lerpVectors(start,aligned,n/steps);g.updateExpedition(dt);
        }
        for(let x=aligned.x;dir*(exit-x)>=0;x+=dir*2){
          d.group.position.set(x,pass.altitude,pass.z);g.updateExpedition(dt);
          if(x===entry&&ring.position.x!==exit)throw Error('Aro de saída desalinhado');
        }
      }
      const saved=g.saveSystem.read().survey.trialBest;
      if(trial.active||!saved||saved!==g.survey.trialBest||(best&&saved>=best))throw Error('Tempo inválido');
      if(g.progression.points!==points+4||g.expedition.phase!=='return')throw Error('Prêmio ou campanha incorretos');
      best=saved;
    }
    if(ring!==m.entryBeacon||!ring.position.equals(home)||m.root.children.length!==children||
        g.renderer.info.memory.textures!==textures)throw Error('A prova duplicou objetos ou texturas');
    return {best,points:g.progression.points-points};
  });
  assert.equal(trialResult.points,4);

  const returnTrip=await run('Voltar pelo portal e receber recompensa uma única vez',async()=>{
    const g=window.__brumariaQAGame,base=g.progression.points;
    const trees=g.mountain.obstacles.filter(o=>o.type==='tree');
    let disposed=false;
    g.mountain.wildlife.trees.addEventListener('dispose',()=>{disposed=true;});
    const ring=g.mountain.entryBeacon.position;
    g.dragon.airborne=true;
    for(const [x,y,z] of [[712,55,35],[752,55,-300],[752,90,35],[645,44,-192]]){
      g.dragon.group.position.set(x,y,z);
      if(g.updateExpedition(.05)||!g.inMountain||g.dragon.group.position.x<=650)
        throw Error('Saída sem o aro de retorno');
    }
    g.ui.update(.5,g);
    const target=g.ui.markerTarget;
    if(target.x!==ring.x||target.y!==ring.y||target.z!==ring.z)throw Error('Radar e passagem desalinhados');
    g.dragon.group.position.copy(ring);
    const returning=g.updateExpedition(.05);
    if(!document.querySelector('#map-loading').open||returning!==g.updateExpedition(.05))throw Error('Retorno sem tela ou duplicado');
    await returning;
    if(g.ui.markerTarget||!g.ui.marker.classList.contains('hidden'))throw Error('Marcador ficou no arquipélago');
    if(g.world.terrainTextures.suspended||!g.world.terrainTextures.focus)
      throw Error('Fila das ilhas não retomou no retorno');
    if(g.world.harbor.away)throw Error('O porto não retomou as rotas');
    if(!g.islandSignals.visible||g.world.mountainRegion||document.querySelector('#map-loading').open)throw Error('Retorno incompleto');
    if(g.inMountain||g.expedition.phase!=='complete'||g.progression.points!==base+3)
      throw Error('Expedição não finalizou ou premiação inválida');
    g.updateExpedition(.05);
    if(g.progression.points!==base+3)throw Error('Prêmio da expedição duplicado');
    if(!disposed||trees.some(o=>g.world.obstacles.includes(o)))throw Error('O pinhal permaneceu após o retorno');
    const success={phase:g.expedition.phase,added:g.progression.points-base,unloaded:g.mountain===null&&!g.world.obstacles.some(o=>o.type==='cave')};
    if(!g.saveGame())throw Error('Conquista não foi salva');
    return success;
  });
  assert.equal(returnTrip.unloaded,true);
  await run('Falha de montagem libera a tela e permite tentar novamente',async()=>{
    const g=window.__brumariaQAGame,build=g.buildMountain,points=g.progression.points;
    const crossing=()=>{
      g.dragon.group.position.set(632,44,-192.5);
      return g.updateExpedition(.05);
    };
    g.buildMountain=async()=>{throw Error('Falha simulada');};
    await crossing();
    if(g.mapTransition||g.mountain||g.inMountain||g.dragon.group.position.x!==603||document.querySelector('#map-loading').open)
      throw Error('Transição travada após falha');
    if(g.world.terrainTextures.suspended||!g.world.terrainTextures.focus)
      throw Error('Falha de montagem não restaurou as texturas das ilhas');
    g.buildMountain=build;
    g.updateExpedition(.05);
    await crossing();
    if(!g.inMountain||!g.mountain)throw Error('Nova tentativa não entrou nas montanhas');
    g.toggleCaveTrial();
    if(!g.mountain.trial.active||!g.survey.trialBest)throw Error('Recorde ou prova ausente na revisita');
    await g.resetPosition();
    if(g.inMountain||g.mountain||g.progression.points!==points)throw Error('Retorno à vila inválido');
    return {points};
  });

  await page.waitForTimeout(900);
  if(errors.length)throw Error('Erros do browser: '+errors.join('\n'));
  if(await page.locator('#fatal').isVisible())throw Error('Jogo exibiu erro fatal');
  await page.screenshot({path:'artifacts/mountain-complete.png'});
  console.log('QA TREINO E MONTANHA CONCLUÍDO: viagem, navios, chefe, saves e recompensa');
}catch(error){
  console.error('QA TREINO MONTANHA ERROR:',error);
  try{await page.screenshot({path:'artifacts/mountain-failure.png',fullPage:true});}catch{}
  throw error;
}finally{await browser.close();}
