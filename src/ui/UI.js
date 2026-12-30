import {AURORA_GATE,AURORA_EXIT,SHRINES,RIDGES} from '../systems/AuroraRoute.js';
const auroraPortal={point:AURORA_GATE,label:'AURORA',ink:'#efafff',hint:'Cruze o portal violeta entre os picos a noroeste, a 48 m de altura.'};
import {RESCUE_HOVER_SECONDS} from '../systems/RescueRules.js';
import {CUP,cupLock,medal,raceTime} from '../systems/TrainingConfig.js';
import {THERMALS} from '../entities/FlightFlow.js';
import { ISLANDS, QUEST_DEFS } from '../world/config.js';
import {MOUNTAIN_PORTAL,MOUNTAIN_EXIT} from '../systems/ExpeditionRules.js';
import {shouldThrottleHUD} from '../systems/PerformanceBudget.js';
import {bondProgress,BOND_PERKS,BOND_LEVELS} from '../systems/Progression.js';
import {FLOCKS,REVEAL_RADIUS,CAVE_TRIAL} from '../systems/MountainSurvey.js';
import {headingToObjective,missionNextStep,shouldShowMountainHint} from '../systems/ObjectiveGuidance.js';
import {SPECIES,SKILLS} from '../systems/Progression.js';
import {CONTRACTS} from '../systems/VillageContracts.js';
import {LANDMARKS} from '../systems/Discovery.js';
import {WILD_DRAGON_DEFS} from '../systems/WildBonds.js';
const portalRoute={label:'Montanhas',point:MOUNTAIN_PORTAL,ink:'#84f5ea',
  hint:'Voe até a Ilha das Cinzas. Cruze o aro azul a '+MOUNTAIN_PORTAL.y+' m de altura.'};

export class UI {
  constructor(){
    this.mode=document.getElementById('mode-pill');this.fps=document.getElementById('fps-pill');
    this.questIndex=document.getElementById('quest-index');this.questTitle=document.getElementById('quest-title');
    this.questDesc=document.getElementById('quest-desc');this.questProgress=document.getElementById('quest-progress');this.questGuide=document.getElementById('quest-guide');
    this.energyNumber=document.getElementById('energy-number');this.energyBar=document.getElementById('energy-bar');
    this.speed=document.getElementById('speed-text');this.altitude=document.getElementById('altitude-text');this.dodgeStatus=document.getElementById('dodge-status');this.pulseStatus=document.getElementById('pulse-status');
    this.healthNumber=document.getElementById('health-number');this.healthBar=document.getElementById('health-bar');
    this.healthLabel=document.getElementById('health-label');
    this.hitOverlay=document.getElementById('hurt-overlay');this.targetLock=document.getElementById('target-lock');
    this.waypoint=document.getElementById('waypoint');this.toastElement=document.getElementById('toast');
    this.interaction=document.getElementById('interaction');this.mini=document.getElementById('mini-map');this.ctx=this.mini.getContext('2d');
    this.lastStage=-1;this.lastProgress=-1;this.toastTimer=null;this.uiClock=0;
    this.stable=document.getElementById('stable');this.trainingStatus=document.getElementById('training-status');
    this.contractStatus=document.getElementById('contract-status');
    this.weatherPill=document.getElementById('weather-pill');this.clockPill=document.getElementById('clock-pill');this.expeditionStatus=document.getElementById('expedition-status');
    this.dialogue=document.getElementById('npc-dialogue');this.dialogueOpen=false;
    document.getElementById('npc-close').addEventListener('click',()=>this.hideDialogue());
  }
  connectStable(game){
    document.getElementById('stable-toggle').addEventListener('click',()=>game.toggleStable());
    document.getElementById('stable-close').addEventListener('click',()=>game.toggleStable());
    document.getElementById('train-start').addEventListener('click',()=>game.startTraining());
    document.getElementById('train-advanced').addEventListener('click',()=>game.startTraining('advanced'));
    document.getElementById('train-coast').addEventListener('click',()=>game.startTraining('coast'));
    document.getElementById('train-frontier').addEventListener('click',()=>game.startTraining('frontier'));
    this.marker=document.getElementById('flight-marker');
    this.routeButton=document.getElementById('route-next');
    this.routeButton.addEventListener('click',()=>game.cycleMountainRoute());
    this.auroraButton=document.getElementById('aurora-route');
    this.auroraButton.addEventListener('click',()=>game.toggleAuroraRoute());
    this.trialButton=document.getElementById('cave-trial');
    this.trialButton.addEventListener('click',()=>game.toggleCaveTrial());
    this.cupRows=[];
    const list=document.getElementById('cup-races');
    for(const [mode,def] of Object.entries(CUP)){
      const row=document.createElement('div'),info=document.createElement('div');
      const title=document.createElement('strong'),hint=document.createElement('small');
      const rules=document.createElement('small'),best=document.createElement('small');
      const button=document.createElement('button');
      row.className='training-footer cup-race';
      title.textContent=def.label;
      hint.textContent=def.hint;
      rules.textContent=`${def.checkpoints.length} aros · ${def.minSpeed} m/s ou mais · Ouro até ${def.gold}s · Prata até ${def.silver}s · Bronze em menos de ${def.seconds}s`;
      best.className='cup-record';
      button.type='button';button.id='train-'+mode;
      button.setAttribute('aria-label','Iniciar '+def.label);
      button.addEventListener('click',()=>game.startTraining(mode));
      info.append(title,hint,rules,best);row.append(info,button);list.append(row);
      this.cupRows.push({mode,def,best,button});
    }
    document.getElementById('stable-preview-motion').addEventListener('change',event=>{
      game.stablePreview?.setMotion(event.target.value);
    });
    const furyStatus=document.getElementById('fury-glb-status');
    for(const [species,buttonId,inputId] of [
      ['furia_noite','night-fury-glb-import','night-fury-glb-file'],
      ['furia_luz','light-fury-glb-import','light-fury-glb-file']
    ]){
      const button=document.getElementById(buttonId),input=document.getElementById(inputId);
      button.addEventListener('click',()=>input.click());
      input.addEventListener('change',async()=>{
        const file=input.files?.[0];input.value='';if(!file)return;
        button.disabled=true;furyStatus.dataset.state='neutral';
        furyStatus.textContent='Validando esqueleto e oito animações de '+SPECIES[species].name+'…';
        try{
          if(!file.name.toLowerCase().endsWith('.glb'))throw Error('Selecione o arquivo .glb, não o pacote .zip.');
          // Previewing the locked Fúria da Luz does not unlock or mount it.
          // It does, however, prove the GLB can render before caching it.
          if(game.stablePreview?.species!==species)game.stablePreview?.showSpecies(species);
          const result=await game.speciesModels.installUploaded(species,await file.arrayBuffer(),
            {previewDragon:game.stablePreview?.dragon});
          if(game.stablePreview?.species===species&&!result.previewed)
            await game.speciesModels.preview(game.stablePreview.dragon,species);
          furyStatus.dataset.state='ok';
          furyStatus.textContent=SPECIES[species].name+' carregada! '+result.info.animationCount+
            ' animações · '+(result.saved?'salva neste navegador.':'ativa nesta sessão (armazenamento indisponível).')+
            (species==='furia_luz'&&!game.progression.unlocked.includes(species)?
              ' Desbloqueie a Fúria da Luz com 4 pontos para montá-la.':'');
        }catch(error){
          furyStatus.dataset.state='error';
          furyStatus.textContent='Falha no GLB: '+String(error?.message??error);
        }finally{button.disabled=false;}
      });
    }
    document.getElementById('species-list').addEventListener('click',event=>{
      const preview=event.target.closest('[data-preview]');
      if(preview){
        game.stablePreview?.showSpecies(preview.dataset.preview);
        if(game.stablePreview)void game.speciesModels.preview(game.stablePreview.dragon,preview.dataset.preview);
        return;
      }
      const btn=event.target.closest('[data-species]');if(btn)game.chooseSpecies(btn.dataset.species);
    });
    document.getElementById('skill-list').addEventListener('click',event=>{
      const btn=event.target.closest('[data-skill]');if(btn)game.buySkill(btn.dataset.skill);
    });
  }
  renderStable(game){
    // v1.6.0: o estábulo fechado não é reconstruído a cada abate/recompensa
    // (isso refazia dezenas de nós do DOM em pleno combate). Abrir o estábulo
    // sempre chama renderStable com o painel já visível.
    if(this.stable?.classList?.contains('hidden')){this.stableDirty=true;return;}
    this.stableDirty=false;
    const bondList=document.getElementById('bond-list');
    if(bondList){
      const info=bondProgress(game.progression.bond);
      bondList.replaceChildren();
      for(const perk of BOND_PERKS){
        const row=document.createElement('div');row.className='bond-perk'+(perk.level<=info.level?' unlocked':'');
        const title=document.createElement('strong');title.textContent=`NV ${perk.level} · ${perk.name.toUpperCase()}`;
        const text=document.createElement('span');text.textContent=perk.level<=info.level?perk.description:`Libera com ${BOND_LEVELS[perk.level-1]} de Elo. ${perk.description}`;
        row.append(title,text);bondList.append(row);
      }
      const head=document.getElementById('bond-summary');
      if(head)head.textContent=info.next===null?`NÍVEL ${info.level} · ELO PLENO`:`NÍVEL ${info.level} · ${Math.floor(info.xp)}/${info.next} DE ELO`;
    }
    const p=game.progression,atVillage=game.nearStable();
    document.getElementById('daily-day').textContent=`DIA ${game.dayNight.state.day}`;
    const board=document.getElementById('daily-board');board.replaceChildren();
    for(const [key,def] of Object.entries(CONTRACTS)){
      const state=game.contracts.state[key];
      // v1.7.1: o quadro mostra o nome que aparece na plaquinha do morador
      // (antes dizia IARA/BORIN/TAVI, que não existem mais na vila).
      const giver=game.villagers?.npcs?.find(n=>n.spec.id===def.npc)?.spec.name??def.npc.toUpperCase();
      const row=document.createElement('div');row.className='daily-job';
      const title=document.createElement('strong');title.textContent=def.title;
      const status=document.createElement('span');status.textContent=state.status==='done'?'✓ CONCLUÍDO · AMANHÃ':state.status==='ready'?'VOLTE AO MORADOR':state.status==='active'?`${state.collected.filter(Boolean).length}/3 · EM ANDAMENTO`:`FALE COM ${giver} · +${def.reward} PT`;
      row.append(title,status);board.append(row);
    }
    document.getElementById('train-points').textContent=p.points;
    document.getElementById('discovery-list').textContent=`Marcos encontrados: ${game.discovery.total}/${LANDMARKS.length} · Dragões selvagens: ${game.wildBonds.total}/3. Cada amizade rende +1 ponto.`;
    document.getElementById('frontier-list').textContent='FRONTEIRA · '+game.frontier.summary();
    document.getElementById('train-circuits').textContent=p.circuits+' circuitos';
    const wildList=document.getElementById('wild-list');wildList.replaceChildren();
    for(const creature of WILD_DRAGON_DEFS){
      const level=game.wildBonds.progress(creature.id);
      const line=document.createElement('div');line.className='wild-entry';
      const label=document.createElement('strong');label.textContent=`✦ ${creature.name} · ${creature.island}`;
      const status=document.createElement('small');
      status.textContent=level===3?'AMIZADE CONQUISTADA':`Confiança ${level}/3 · ${creature.temperament} · pouse, aproxime-se e espere ele relaxar${creature.id==='nimbo'?' (SHIFT para andar devagar)':''}`;
      line.append(label,status);wildList.append(line);
    }
    const note=document.getElementById('stable-village-note');
    note.textContent=atVillage?'Você está na vila. Treinamento disponível.':'Fora da vila: viaje ao Refúgio, pouse e aproxime-se do estábulo para treinar ou trocar de dragão.';
    note.classList.toggle('warning',!atVillage);
    const species=document.getElementById('species-list');species.replaceChildren();
    for(const [id,spec] of Object.entries(SPECIES)){
      const unlocked=p.unlocked.includes(id),active=p.species===id;
      const card=document.createElement('div');card.className='species-card'+(active?' selected':'');
      const swatch=document.createElement('div');swatch.className='species-swatch';swatch.style.background=`linear-gradient(130deg,#${spec.colors[1].toString(16).padStart(6,'0')},#${spec.colors[4].toString(16).padStart(6,'0')})`;
      const info=document.createElement('div');info.className='species-info';
      const title=document.createElement('strong');title.textContent=spec.name+' · '+spec.kind;
      const desc=document.createElement('small');desc.textContent=spec.description;
      info.append(title,desc);
      const btn=document.createElement('button');btn.type='button';btn.dataset.species=id;
      btn.textContent=active?'ATUAL':unlocked?'ESCOLHER':`LIBERAR · ${spec.price} PT`;
      btn.disabled=active||!atVillage||( !unlocked&&p.points<spec.price);
      const inspect=document.createElement('button');inspect.type='button';inspect.className='preview-button';inspect.dataset.preview=id;inspect.textContent='VER EM 3D';
      card.append(swatch,info,inspect,btn);species.append(card);
    }
    const skills=document.getElementById('skill-list');skills.replaceChildren();
    for(const [id,skill] of Object.entries(SKILLS)){
      const level=p.skills[id],row=document.createElement('div');row.className='skill-row';
      const name=document.createElement('strong');name.textContent=skill.name;
      const lvl=document.createElement('span');lvl.className='skill-level';lvl.textContent=`NÍVEL ${level}/${skill.max}`;
      const btn=document.createElement('button');btn.type='button';btn.dataset.skill=id;btn.textContent=level>=skill.max?'MÁXIMO':`EVOLUIR · ${level+1} PT`;
      btn.disabled=!atVillage||level>=skill.max||p.points<level+1;
      row.append(name,lvl,btn);skills.append(row);
    }
    const start=document.getElementById('train-start');start.disabled=!atVillage||game.training.active||game.training.cooldown>0;
    start.textContent=game.training.cooldown>0?`RECARGA ${Math.ceil(game.training.cooldown)}s`:'INICIAR CIRCUITO';
    const advanced=document.getElementById('train-advanced');
    advanced.disabled=!atVillage||game.training.active||game.training.cooldown>0||p.circuits<1;
    advanced.textContent=p.circuits<1?'DESBLOQUEIA APÓS 1 TREINO':game.training.cooldown>0?`RECARGA ${Math.ceil(game.training.cooldown)}s`:'CIRCUITO AVANÇADO';
    const coast=document.getElementById('train-coast');
    coast.disabled=!atVillage||game.training.active||game.training.cooldown>0||p.circuits<1;
    coast.textContent=p.circuits<1?'DESBLOQUEIA APÓS 1 TREINO':game.training.cooldown>0?`RECARGA ${Math.ceil(game.training.cooldown)}s`:'ROTA DOS PENHASCOS';
    const times=game.training.best;
    document.getElementById('cup-total').textContent=Object.keys(times).length+' / '+this.cupRows.length;
    for(const {mode,def,best,button} of this.cupRows){
      const lock=cupLock(mode,p.circuits,times);
      const ms=times[mode];
      best.textContent=ms?`${medal(def,ms)} · Recorde de ${raceTime(ms)}`:lock||'Sem tempo registrado';
      button.disabled=!!lock||start.disabled;
      button.textContent=lock?'BLOQUEADA':game.training.cooldown>0?start.textContent:(ms?'REPETIR':'VOAR')+' · +'+def.reward+' PT';
    }
    const frontier=document.getElementById('train-frontier');
    frontier.disabled=!atVillage||game.training.active||game.training.cooldown>0||p.circuits<2;
    frontier.textContent=p.circuits<2?'DESBLOQUEIA APÓS 2 TREINOS':game.training.cooldown>0?`RECARGA ${Math.ceil(game.training.cooldown)}s`:'TRAVESSIA DAS SETE ILHAS';
  }
  showDialogue(name,role,text){
    document.getElementById('npc-name').textContent=name;
    document.getElementById('npc-role').textContent=role;
    document.getElementById('npc-text').textContent=text;
    this.dialogue.classList.remove('hidden');this.dialogueOpen=true;
  }
  hideDialogue(){this.dialogue.classList.add('hidden');this.dialogueOpen=false;}
  toast(text,secs=3){this.toastElement.textContent=text;this.toastElement.classList.add('visible');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>this.toastElement.classList.remove('visible'),secs*1000);}
  updateQuest(missions){
    const rescueHint=missions.rescueDescription?.()??'';
    const rescueStep=missions.stage===5?`${missions.carriedIndex}:${Math.floor(missions.rescueHold*4)}`:'';
    if(this.lastStage===missions.stage && this.lastProgress===missions.progress && this.lastRescueStep===rescueStep)return;
    this.lastRescueStep=rescueStep;
    this.lastStage=missions.stage;this.lastProgress=missions.progress;
    const q=missions.quest;
    this.questIndex.textContent=missions.complete?'✓ COMPLETA':`${String(missions.stage+1).padStart(2,'0')} / ${String(QUEST_DEFS.length).padStart(2,'0')}`;
    this.questTitle.textContent=q?.title??'GUARDIÃO DOS CÉUS';
    this.questDesc.textContent=rescueHint||q?.desc||'Todas as missões concluídas. Continue explorando Brumária!';
    this.questProgress.replaceChildren();
    const total=q?.total??1,progress=missions.complete?total:missions.progress;
    for(let i=0;i<total;i++){const el=document.createElement('div');el.className='quest-tick'+(i<progress?' done':'');this.questProgress.append(el);}
  }
  update(dt,game){
    this.uiClock+=dt;if(shouldThrottleHUD(this.uiClock,game.graphics?.tier??'balanced'))return;this.uiClock=0;
    const {dragon,hero,missions,world}=game;
    // v1.7.0 — barra de Elo: só toca no DOM quando o XP muda.
    const bondXp=game.progression.bond;
    if(bondXp!==this.bondShown){
      this.bondShown=bondXp;
      const info=bondProgress(bondXp);
      this.bondLabel??=document.getElementById('bond-status');this.bondBar??=document.getElementById('bond-bar');
      if(this.bondLabel)this.bondLabel.textContent=info.next===null?`ELO NV ${info.level} · MÁXIMO`:`ELO NV ${info.level} · ${Math.floor(info.xp-info.floor)}/${info.next-info.floor}`;
      if(this.bondBar)this.bondBar.style.width=Math.round(info.fraction*100)+'%';
    }
    const aurora=game.aurora,guideAurora=game.canVisitAurora&&game.toAurora;
    this.auroraButton.classList.toggle('hidden',aurora?!aurora.found.includes(false):!game.canVisitAurora);
    const auroraText=aurora?(aurora.leaving&&aurora.found.includes(false)?'K · SANTUÁRIOS':'K · MARCAR RETORNO'):guideAurora?'K · CANCELAR ROTA':'K · ROTA DA AURORA';
    if(this.auroraButton.textContent!==auroraText)this.auroraButton.textContent=auroraText;
    if(aurora&&this.mapMountain!=='aurora'){
      this.mapMountain='aurora';
      document.querySelector('.map-head span').textContent='CALDEIRA';
    }else if(!aurora&&this.mapMountain!==game.inMountain){
      this.mapMountain=game.inMountain;
      document.querySelector('.map-head span').textContent=game.inMountain?'MONTANHAS':'MAPA DAS ILHAS';
    }
    const challenge=game.inMountain?game.mountain?.trial:null;
    const trial=challenge?.active?challenge:null;
    const unlocked=challenge&&['return','complete'].includes(game.expedition.phase);
    this.trialButton.classList.toggle('hidden',!unlocked);
    if(unlocked){
      const best=game.survey.trialBest;
      const label=trial?'J · CANCELAR PROVA':'J · TRÊS GRUTAS'+(best?' · '+medal(CAVE_TRIAL,best):' · +4 PT');
      if(this.trialButton.textContent!==label)this.trialButton.textContent=label;
    }
    if(aurora){
      const done=aurora.found.filter(Boolean).length;
      if(this.lastMountain!=='aurora'+done){
        this.lastMountain='aurora'+done;
        this.questIndex.textContent=done+'/3';
        this.questTitle.textContent=done===3?'Aurora restaurada':'Caldeira da Aurora';
        this.questDesc.textContent='Aproxime-se dos três cristais em voo. Cada santuário concede um ponto de treino na primeira visita.';
        this.questProgress.replaceChildren();
        for(const lit of aurora.found){
          const dot=document.createElement('div');dot.className='quest-tick'+(lit?' done':'');this.questProgress.append(dot);
        }
      }
    }else if(trial){
      const key='trial'+trial.completed;
      if(this.lastMountain!==key){
        this.lastMountain=key;
        this.questTitle.textContent=trial.leg.pass.name;
        const best=game.survey.trialBest;
        this.questDesc.textContent='Três Grutas · Ouro até 55 s, prata até 90 s e bronze até 150 s. '+
          (best?'Recorde · '+raceTime(best):'A primeira vitória rende 4 pontos.');
        this.questProgress.replaceChildren();
        trial.legs.forEach(({pass},i)=>{
          const dot=document.createElement('div');dot.className='quest-tick';
          if(i<=trial.completed)dot.style.background=pass.ink;
          this.questProgress.append(dot);
        });
      }
      this.questIndex.textContent=(trial.completed+1)+'/3 · '+
        (trial.running?(CAVE_TRIAL.seconds-trial.elapsed).toFixed(1).replace('.',',')+' s':'LARGADA');
    }else if(game.inMountain){
      const exp=game.expedition,counts=game.survey.status;
      const total=exp.phase==='boss'?12:3,done=exp.phase==='boats'?exp.boatsSunk:exp.phase==='boss'?12-exp.bossHealth:3;
      const key=exp.phase+'|'+done+'|'+counts;
      if(key!==this.lastMountain||this.questIndex.textContent!==counts){
        this.lastMountain=key;
        this.questIndex.textContent=counts;
        this.questTitle.textContent=exp.phase==='boats'?'FROTA DOS SAQUEADORES':exp.phase==='boss'?'O DRAGÃO COLOSSAL':exp.phase==='complete'?'EXPLORAÇÃO LIVRE':'REGRESSO AO REFÚGIO';
        const objective=exp.phase==='boats'?`Destrua os barcos com fogo · ${exp.boatsSunk}/3 afundados (2 acertos por barco).`:
          exp.phase==='boss'?`Enfrente o dragão gigante · resistência ${exp.bossHealth}/12 · desvie das bolas de fogo.`:
          exp.phase==='complete'?'Montanhas libertadas. Saída a oeste.':
          'Retorne pelo portal a oeste para completar a expedição e receber +3 pontos.';
        const wings=game.survey.flocks.includes(false)?' Vigília das Asas · Siga cada seta colorida por 2 s.':'';
        const eggs=game.survey.nests.includes(false)?' Berçários da Bruma · Voe baixo nos círculos dourados.':'';
        const caves=game.survey.crossed.includes(false)?' Atravesse os túneis coloridos do radar.':'';
        this.questDesc.textContent=objective+wings+eggs+caves+
          (unlocked&&game.survey.trialBest?' Três Grutas · Recorde de '+raceTime(game.survey.trialBest):'');
        this.questProgress.replaceChildren();
        for(let i=0;i<total;i++){const dot=document.createElement('div');dot.className='quest-tick'+(i<done?' done':'');this.questProgress.append(dot);}
      }
    }else{
      if(this.lastMountain){this.lastStage=-1;this.lastMountain=null;}
      this.updateQuest(missions);
    }
    this.weatherPill.textContent=game.weather.mode.label+(dragon.riding&&dragon.airborne&&dragon.windDrift>.1?` · RAJADAS ${dragon.windDrift.toFixed(1)}m/s`:``);
    this.clockPill.textContent=`DIA ${game.dayNight.state.day} · ${game.dayNight.clock}`;
    this.expeditionStatus.textContent=`MARCOS ${game.discovery.total}/${LANDMARKS.length} · AMIZADES ${game.wildBonds.total}/3`;
    const phase=dragon.pose==='takeoff'?'DECOLAGEM':dragon.pose==='landing'?'POUSO':dragon.airborne?'VOO LIVRE':'MONTADO';
    this.mode.textContent=dragon.riding?`${phase} · ${SPECIES[game.progression.species].name.toUpperCase()}`:'EXPLORAÇÃO';
    const energyPct=100*dragon.energy/(game.progression.stats.maxEnergy);
    this.energyNumber.textContent=`${Math.ceil(dragon.energy)} / ${game.progression.stats.maxEnergy}`;this.energyBar.style.width=energyPct+'%';
    this.healthLabel.textContent='RESISTÊNCIA DE '+SPECIES[game.progression.species].name.toUpperCase();
    this.healthNumber.textContent=Math.ceil(game.health)+'%';this.healthBar.style.width=game.health+'%';
    this.hitOverlay.style.opacity=String(Math.min(.66,game.hitFlash*1.25));
    this.speed.textContent=dragon.riding?`VELOCIDADE ${Math.round(dragon.speed*3.6)} km/h`:game.input.isDown('shift')?'A PÉ · PASSOS LEVES':'A PÉ';
    this.dodgeStatus.textContent=dragon.dodgeRemaining>0?'✦ ESQUIVANDO':dragon.dodgeCooldown>0?`ESQUIVA ${dragon.dodgeCooldown.toFixed(1)}s`:dragon.riding&&dragon.airborne?'ESQUIVA Q · PRONTA':'ESQUIVA · EM VOO';
    if(this.pulseStatus)this.pulseStatus.textContent=game.pulseCooldown>0?`H · PODER ${game.pulseCooldown.toFixed(1)}s`:'H · PODER PRONTO';
    const ground=Math.max(-.9,world.heightAt(dragon.group.position.x,dragon.group.position.z));
    this.altitude.textContent=`ALT ${Math.max(0,Math.round(dragon.group.position.y-ground))} m`;
    const position=game.coast?.room?game.coast.anchor:dragon.riding?dragon.group.position:hero.group.position;
    if(game.inMountain&&dragon.riding){
      const pass=game.mountain?.passes?.find(p=>position.x>p.west-60&&position.x<p.east+60&&Math.abs(position.z-p.z)<32);
      if(pass&&position.y<pass.altitude+26)this.mode.textContent=pass.name.toUpperCase()+' · '+pass.altitude+' m';
    }
    const atPort=Math.hypot(position.x-57,position.z-111)<37;
    if(atPort)this.mode.textContent='PORTO DO REFÚGIO';
    for(const island of ISLANDS){
      if(island.falls&&Math.hypot(position.x-island.x,position.z-island.z)<island.r+36)
        this.mode.textContent=island.name.toUpperCase();
    }
    if(dragon.riding&&dragon.airborne){
      if(dragon.dive>.1)this.mode.textContent='MERGULHO';
      else if(dragon.lift>1)this.mode.textContent='CORRENTE ASCENDENTE';
      else if(dragon.skim>.05)this.mode.textContent='RASANTE';
    }
    const activeContract=game.contracts.active[0];
    const contractKey=activeContract?.[0];
    const contract=contractKey?CONTRACTS[contractKey]:null;
    const state=activeContract?.[1];
    const marker=contractKey&&state.status==='active'?game.villagers.markers.find(m=>m.id===contractKey&&!state.collected[m.index]):null;
    const npcReturn=contractKey&&state.status==='ready'?game.villagers.npcs.find(n=>n.spec.id===contract.npc):null;
    const contractTarget=marker?.group.position??npcReturn?.root.position??null;
    const region=game.inMountain?game.mountain:null;
    const seekingPortal=game.canGuideToPortal&&game.routeToPortal;
    const route=aurora?aurora.route:guideAurora?auroraPortal:seekingPortal?portalRoute:region&&!trial?region.wildlife.routes.resolve(region,position):null;
    const mountainTarget=route?.point;
    this.routeButton.classList.toggle('hidden',!!aurora||!!guideAurora||(!route&&!game.canGuideToPortal));
    const routeAction=region?'ROTA':seekingPortal?'MISSÃO':'PORTAL';
    if(this.routeAction!==routeAction){
      this.routeAction=routeAction;
      this.routeButton.firstElementChild.textContent='↻ L · '+routeAction;
      this.routeButton.setAttribute('aria-label',region?'Próxima rota nas montanhas':seekingPortal?'Voltar ao objetivo':'Guiar até o portal das montanhas');
    }
    // Optional local targets only take navigation priority while flying
    // near that frontier island, never during story expeditions or training.
    const frontierTarget=!aurora&&!guideAurora&&!game.inMountain&&!game.training.active&&!contractTarget&&!seekingPortal
      ?game.frontier.objective(position,missions.stage>=3):null;
    const finalPortal=!game.inMountain&&missions.stage>=7&&game.expedition.phase!=='complete'
      ?MOUNTAIN_PORTAL:null;
    const target=trial?.waypoint(position)??mountainTarget??game.training.waypoint??contractTarget??frontierTarget??finalPortal??missions.waypoint(dragon);
    const bearing=headingToObjective(position,target,dragon.riding?dragon.yaw:hero.group.rotation.y);
    const enemyForGuide=!game.inMountain&&missions.stage===4?game.enemies.nearest(dragon.group.position):null;
    this.questGuide.textContent=missionNextStep({stage:missions.stage,progress:missions.progress,riding:dragon.riding,
      carriedIndex:missions.carriedIndex,rescueHold:missions.rescueHold,
      nearestEnemyHealth:enemyForGuide?.health,inMountain:game.inMountain,expeditionPhase:game.expedition.phase,
      bossHealth:game.expedition.bossHealth,activeContract:contractTarget,activeContractType:contractKey,training:game.training.active});
    if(route?.hint&&!game.bossAttackState.warned&&!game.bossCounterTime)this.questGuide.textContent=route.hint;
    if(trial){
      const direction=trial.leg.dir>0?'leste':'oeste';
      const delta=Math.round(trial.target.y-position.y);
      const level=Math.abs(delta)<4?'Mantenha a altura':(delta>0?'Suba ':'Desça ')+Math.abs(delta)+' m';
      this.questGuide.textContent=target===trial.leg.approach?level+' · Alinhe-se a '+trial.target.y+' m pelo lado '+(direction==='leste'?'oeste.':'leste.'):
        level+' · '+(trial.inside?'Saia':'Entre')+' em direção ao '+direction+'.';
    }
    if(frontierTarget)this.questGuide.textContent=frontierTarget.kind==='relic'
      ?`FRONTEIRA · ${frontierTarget.label} · ${frontierTarget.remaining} pendente(s) · atravesse em voo.`
      :`FRONTEIRA · ${frontierTarget.label} · pressione F para lançar fogo e use Q para esquivar.`;
    const rescuing=!aurora&&!guideAurora&&!seekingPortal&&!game.inMountain&&missions.stage===5&&!game.training.active&&!contractTarget&&!frontierTarget;
    if(rescuing&&dragon.riding){
      const baby=missions.carriedIndex>=0?missions.hatchlings[missions.carriedIndex]:
        missions.hatchlings.find(b=>b.position===target);
      if(baby){
        const name=baby.userData.name;
        this.questGuide.textContent=missions.carriedIndex>=0?
          `${name} em escolta · Volte ao ninho abaixo de 65 km/h.`:
          missions.rescueHold>0?`${name} · Confiança ${Math.round(100*missions.rescueHold/RESCUE_HOVER_SECONDS)}% · Mantenha o ritmo.`:
          `${name} · Fique a até 9 m e reduza para 43 km/h por 1,25 s.`;
      }
    }
    const tip=document.getElementById('quest-hint');
    if(tip){
      const islandHint=aurora||guideAurora?route.hint:game.inMountain
        ?(trial||game.bossAttackState.warned||game.bossCounterTime>0?null:game.survey.hint)
        :rescuing||seekingPortal?null:atPort&&!game.training.active&&!contractTarget
        ?'Véu Azul ao norte · Conchas ao sul. Siga o veleiro azul para o sul.'
        :game.islandActivities?.hint(position);
      tip.textContent=islandHint??'';
      if(!islandHint)tip.textContent=this.questGuide.textContent;
      tip.classList.toggle('island-tip',!!islandHint);
    }
    const waypointType=trial?(trial.inside?'SAÍDA':target===trial.leg.approach?'ALINHAR':'ENTRADA'):route?route.label:game.training.active?'TREINO':contractTarget?'CONTRATO':frontierTarget?'FRONTEIRA':finalPortal?'PORTAL':'OBJETIVO';
    this.waypoint.textContent=bearing?`${bearing.symbol} ${waypointType} · ${bearing.distance} m · ${bearing.direction}`:
      missions.complete?'ARQUIPÉLAGO LIBERADO':missions.stage===6?'VOLTE À VILA · TECLA T':'ENCONTRE O PRÓXIMO OBJETIVO';
    if((region||seekingPortal||aurora||guideAurora)&&target){
      const delta=Math.round(target.y-position.y);
      const climb=Math.abs(delta)<=3?'NO NÍVEL':(delta>0?'↑ ':'↓ ')+Math.abs(delta)+' m';
      const color=trial?(trial.inside?'#ffda79':trial.leg.pass.ink):route.ink;
      this.waypoint.textContent=waypointType+'\n'+bearing.symbol+' '+bearing.distance+' m'+(route?.combat?'':' · '+climb);
      this.waypoint.style.color=color;
      this.marker.style.setProperty('--route-ink',color);
      this.marker.firstElementChild.textContent=bearing.distance+' m';
      this.markerTarget=target;
      this.markerHeight=route?.combat?12:0;
    }else if(this.markerTarget)this.clearFlightMarker();
    const portal=document.getElementById('mountain-status');
    portal.classList.toggle('hidden',!!aurora||!game.inMountain && !shouldShowMountainHint(position,missions.stage,false,game.expedition.phase==='complete'));

    this.contractStatus.classList.toggle('hidden',!activeContract);
    if(activeContract)this.contractStatus.textContent=`${contract.title} · ${state.collected.filter(Boolean).length}/${contract.points.length}${state.status==='ready'?' · VOLTE AO NPC':contract.requiresFire?' · USE FOGO':''}`;
    this.trainingStatus.classList.toggle('hidden',!game.training.active);
    if(game.training.active){
      const {definition,progress,seconds,waypoint}=game.training;
      const dy=Math.round(waypoint.y-position.y);
      const climb=Math.abs(dy)<4?'Nível do aro':(dy>0?'↑ ':'↓ ')+Math.abs(dy)+' m';
      this.trainingStatus.textContent=`${definition.label} · ${progress}/${definition.checkpoints.length} · ${Math.ceil(seconds)}s · ${climb}`;
    }
    const campaignEnemy=!game.inMountain&&missions.stage===4?game.enemies.nearest(dragon.group.position):null;
    const nearGuardians=game.inMountain?[]:game.frontier.activeGuardians;
    const frontierEnemy=nearGuardians.reduce((best,e)=>!best||
      e.position.distanceToSquared(dragon.group.position)<best.position.distanceToSquared(dragon.group.position)?e:best,null);
    const enemy=campaignEnemy&&frontierEnemy
      ?(campaignEnemy.position.distanceToSquared(dragon.group.position)
        <frontierEnemy.position.distanceToSquared(dragon.group.position)?campaignEnemy:frontierEnemy)
      :campaignEnemy??frontierEnemy;
    const toEnemy=enemy?enemy.position.clone().sub(dragon.group.position):null;
    const locked=dragon.riding&&toEnemy&&toEnemy.length()<165&&dragon.forward().dot(toEnemy.normalize())>.78;
    // An attack from behind matters even when a different dragon is in the reticle.
    let threat=null;
    if(!game.inMountain&&dragon.riding){
      for(const group of [game.enemies.enemies,nearGuardians]){
        for(const e of group){
          if(e.active&&e.alive&&e.aimTime>0&&(!threat||e.style.windup-e.aimTime<threat.style.windup-threat.aimTime))threat=e;
        }
      }
    }
    this.targetLock.classList.toggle('hidden',!locked&&!threat);
    this.targetLock.classList.toggle('incoming',!!threat);
    if(threat){
      const bearing=headingToObjective(position,threat.position,dragon.yaw);
      this.targetLock.textContent=`⚠ ${bearing?.symbol??''} ${threat.style.name} · ESQUIVE OU ATIRE!`;
    }else if(locked)this.targetLock.textContent=`◆ ${enemy===frontierEnemy?'GUARDIÃO':enemy.style.name.toUpperCase()} NA MIRA · ${Math.ceil(enemy.health)}/${enemy.maxHealth}`;
    const near=hero.group.position.distanceTo(dragon.group.position)<10.5;
    const nearNpc=!dragon.riding?game.villagers.nearby(hero.group.position,5.5):null;
    const nearWild=!dragon.riding&&!nearNpc?game.wildDragons.nearby(hero.group.position,8.2,true):null;
    const showInteraction=nearNpc||nearWild|| (dragon.riding?(dragon.group.position.y-world.heightAt(dragon.group.position.x,dragon.group.position.z)<4.8 && dragon.speed<11):near);
    this.interaction.classList.toggle('hidden',!showInteraction);
    const calm=nearWild?game.wildDragons.approach.get(nearWild.spec.id):null;
    const wildBefriended=!!nearWild&&game.wildBonds.progress(nearWild.spec.id)>=3;
    this.interaction.textContent=nearNpc?`E · CONVERSAR COM ${nearNpc.spec.name}`:nearWild?(calm.mood==='assustado'?`${nearWild.spec.name} ASSUSTADO · PARE E AGUARDE`:calm.mood==='tranquilo'?(wildBefriended?`E · ACARICIAR ${nearWild.spec.name} · AMIGO`:`E · CARINHO EM ${nearWild.spec.name} (${game.wildBonds.progress(nearWild.spec.id)}/3)`): `GANHANDO CONFIANÇA ${Math.round(calm.calm*100)}% · ${nearWild.spec.id==='nimbo'?'SHIFT = ANDAR DEVAGAR':'FIQUE POR PERTO'}`):dragon.riding?'E · DESMONTAR':`E · MONTAR EM ${SPECIES[game.progression.species].name.toUpperCase()}`;
    const mobileInteract=document.querySelector('[data-tap="e"]');
    if(mobileInteract)mobileInteract.textContent=nearNpc?'FALAR':nearWild?(calm.mood==='tranquilo'?'CARINHO':'ESPERAR'):dragon.riding?'DESCER':'MONTAR';
    const slowButton=document.querySelector('[data-hold="shift"]');
    if(slowButton)slowButton.textContent=dragon.riding?'TURBO':'DEVAGAR';
    const action=game.coast?.action();
    if(action){
      this.interaction.classList.remove('hidden');
      this.interaction.textContent='E · '+action.label;
      if(mobileInteract)mobileInteract.textContent=action.tap;
    }
    const boat=game.coast?.boat,room=game.coast?.room;
    if(boat||room){
      this.mode.textContent=(room?.spec??boat.spec).name.toUpperCase();
      this.waypoint.textContent=room?'E · VOLTAR À VILA':game.coast.hint();
      this.speed.textContent=boat?Math.round(Math.abs(boat.pose.speed)*3.6)+' km/h':'INTERIOR';
      this.altitude.textContent=boat?'GRUTAS '+game.coast.found.size+'/2':'A PÉ';
      this.dodgeStatus.textContent=boat?'S · RÉ':'E · SAIR';
      if(this.pulseStatus)this.pulseStatus.textContent=boat?'A/D · VIRAR   W · ACELERAR':'WASD · ANDAR';
      if(tip){tip.textContent=room?room.spec.tip:'Atravesse as quedas de água do Véu Azul e das Conchas. E para voltar ao cais.';tip.classList.add('island-tip');}
    }
    if(aurora){
      this.interaction.classList.add('hidden');this.targetLock.classList.add('hidden');
      this.contractStatus.classList.add('hidden');
      this.expeditionStatus.textContent='CALDEIRA · '+aurora.found.filter(Boolean).length+'/3';
      this.drawAurora(position,target,dragon.yaw,aurora);
      return;
    }
    this.drawMap(position,boat||room?null:target,boat?boat.pose.yaw+Math.PI:dragon.yaw,missions,game.enemies,game.villagers,game.contracts,game.discovery,game.wildDragons,game.mountain,game.expedition,game.frontier,world.harbor);
  }
  drawAurora(p,target,yaw,region){
    const ctx=this.ctx,w=this.mini.width,h=this.mini.height;
    const scale=Math.min(w,h)/870;
    const x=u=>w/2+(u-1100)*scale,z=v=>h/2+(v-946)*scale;
    ctx.save();ctx.fillStyle='#122940';ctx.fillRect(0,0,w,h);
    function disc(u,v,r,color){
      ctx.beginPath();ctx.arc(x(u),z(v),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    for(const [u,v,r] of region.peaks)disc(u,v,r*scale,'#63849a');
    ctx.strokeStyle='#efdaac';ctx.setLineDash([3,4]);ctx.beginPath();
    ctx.moveTo(x(p.x),z(p.z));ctx.lineTo(x(target.x),z(target.z));ctx.stroke();
    for(const [i,point] of SHRINES.entries())disc(point.x,point.z,4,region.found[i]?'#ffc95c':'#56fbe8');
    disc(AURORA_EXIT.x,AURORA_EXIT.z,5,'#ee92ff');
    ctx.translate(x(p.x),z(p.z));ctx.rotate(-yaw);ctx.fillStyle='#fff';
    ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(-4,5);ctx.lineTo(4,5);ctx.fill();ctx.restore();
  }
  clearFlightMarker(){
    this.markerTarget=null;
    this.marker.classList.add('hidden');
    this.waypoint.style.color='';
  }
  // The HUD chooses targets at its normal budget. Only the projection follows
  // the camera each frame, without any DOM measurements or WebGL geometry.
  positionFlightMarker(game){
    const target=this.markerTarget;
    if(!target)return;
    const {camera,dragon}=game;
    const point=this.markerPoint??=camera.position.clone();
    point.copy(target);
    const hide=point.distanceToSquared(dragon.group.position)<18*18;
    this.marker.classList.toggle('hidden',hide);
    if(hide)return;
    point.y+=this.markerHeight;
    point.applyMatrix4(camera.matrixWorldInverse);
    const behind=point.z>=-.01;
    if(!behind)point.applyMatrix4(camera.projectionMatrix);
    let x=behind?Math.sign(point.x)*.9:point.x;
    let y=behind?.7:-point.y;
    const width=innerWidth,height=innerHeight;
    // Reserve space for the mission panel, minimap and touch controls.
    const compact=width<=850;
    const margin=x<0?(compact?290:306):(compact?158:202);
    const side=width<530?.72:Math.max(.27,1-2*margin/width);
    const limit=Math.max(1,Math.abs(x)/side,Math.abs(y)/(width<530?.20:.42));
    const offscreen=limit>1;
    this.marker.classList.toggle('edge',offscreen);
    if(offscreen)this.marker.style.setProperty('--heading',Math.atan2(y,x)+'rad');
    const left=Math.round(width*(1+x/limit)/2);
    const top=Math.round(height*(1+y/limit)/2);
    this.marker.style.transform='translate3d('+left+'px,'+top+'px,0)';
  }
  drawMap(position,target,yaw,missions,enemies,villagers,contracts,discovery,wildDragons,mountain=null,expedition=null,frontier=null,harbor=null){
    const ctx=this.ctx,W=this.mini.width,H=this.mini.height;
    // Keep the distant objective inside the radar when island separation grows.
    const objectiveRange=target?Math.hypot(target.x-position.x,target.z-position.z):0;
    // The north gallery is beyond the old radar radius at the portal.
    const s=mountain&&position.x>650?Math.min(.3,Math.min(W,H)*.44/Math.max(410,objectiveRange)):objectiveRange>250?Math.max(.055,Math.min(.30,(Math.min(W,H)*.43)/objectiveRange)):.30;
    ctx.clearRect(0,0,W,H);ctx.fillStyle='#0b3645';ctx.fillRect(0,0,W,H);
    const mx=x=>W/2+(x-position.x)*s, my=z=>H/2+(z-position.z)*s;
    ctx.fillStyle='#4e8d76';ctx.strokeStyle='#8bc19c';ctx.lineWidth=1;
    if(position.x>650){ctx.beginPath();ctx.arc(mx(1042),my(3),176*s,0,Math.PI*2);ctx.fill();ctx.stroke();}
    else for(const island of ISLANDS){ctx.beginPath();ctx.arc(mx(island.x),my(island.z),island.r*s,0,Math.PI*2);ctx.fill();ctx.stroke();}
    ctx.strokeStyle='rgba(232,250,255,.13)';ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();
    ctx.save();ctx.lineWidth=1.6;ctx.strokeStyle='#96f4ff';
    for(const {x,z} of THERMALS){
      if((position.x>650)!==(x>650))continue;
      const u=mx(x),v=my(z);
      ctx.beginPath();ctx.arc(u,v,5,.24,5.6);ctx.stroke();
      ctx.beginPath();ctx.moveTo(u-2,v+1);ctx.lineTo(u,v-2);ctx.lineTo(u+2,v+1);ctx.stroke();
    }
    ctx.restore();
    if(position.x<650&&harbor){
      ctx.save();ctx.strokeStyle='#ffdc9c';ctx.lineWidth=2.3;
      ctx.beginPath();ctx.moveTo(mx(45),my(73));ctx.lineTo(mx(66),my(107));
      ctx.moveTo(mx(43),my(123));ctx.lineTo(mx(75),my(103));ctx.stroke();
      ctx.fillStyle='#ffcb69';
      for(const {pose} of harbor.launches){
        ctx.fillRect(mx(pose.x)-2.5,my(pose.z)-2.5,5,5);
      }
      for(const {pose,route} of harbor.boats){
        ctx.save();ctx.translate(mx(pose.x),my(pose.z));ctx.rotate(-pose.yaw);
        ctx.fillStyle=route.color===0x315d9c?'#79caff':'#fff6cc';
        ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-2,-2);ctx.lineTo(2,-2);ctx.closePath();ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    if(position.x>650&&mountain){
      if(!mountain.trial?.active){
        ctx.strokeStyle='#84f5ea';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(mx(MOUNTAIN_EXIT.x),my(MOUNTAIN_EXIT.z),5,0,Math.PI*2);ctx.stroke();
      }
      // Mark both mouths without replacing the current mission target.
      ctx.save();
      for(const [i,pass] of (mountain.passes??[]).entries()){
        const highlighted=mountain.trial?.active&&mountain.trial.leg.pass===pass;
        const done=!highlighted&&mountain.wildlife?.survey.crossed[i];
        ctx.strokeStyle=done?'#9ab9b3':pass.ink;ctx.lineWidth=done?1:2;
        ctx.globalAlpha=done?.55:1;
        ctx.beginPath();ctx.moveTo(mx(pass.west),my(pass.z));ctx.lineTo(mx(pass.east),my(pass.z));ctx.stroke();
        for(const end of [pass.west,pass.east]){
          ctx.beginPath();ctx.arc(mx(end),my(pass.z),3,0,Math.PI*2);ctx.stroke();
        }
      }
      ctx.globalAlpha=1;
      const wildlife=mountain.wildlife;
      if(wildlife){
        wildlife.leaders.forEach(({x,z,yaw},i)=>{
          ctx.save();ctx.translate(mx(x),my(z));ctx.rotate(-yaw);
          ctx.strokeStyle=FLOCKS[i].ink;ctx.lineWidth=2.4;
          if(wildlife.survey.flocks[i])ctx.globalAlpha=.4;
          ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(0,-3);ctx.lineTo(5,3);ctx.stroke();
          ctx.restore();
        });
        wildlife.nests.forEach(({x,z},i)=>{
          const seen=wildlife.survey.nests[i];
          if(!seen&&Math.hypot(position.x-x,position.z-z)>REVEAL_RADIUS)return;
          ctx.strokeStyle=seen?'#a3d7bd':'#ffdf86';ctx.lineWidth=2;
          ctx.beginPath();ctx.arc(mx(x),my(z),seen?2:4,0,Math.PI*2);ctx.stroke();
        });
      }
      ctx.restore();
      ctx.fillStyle='#ffb5a6';mountain.boats.forEach((boat,i)=>{if(expedition?.boatHealth[i]<=0)return;ctx.fillRect(mx(boat.position.x)-4,my(boat.position.z)-2,8,4);});
      if(expedition?.phase==='boss'){ctx.fillStyle='#ff618f';ctx.beginPath();ctx.arc(mx(mountain.boss.position.x),my(mountain.boss.position.z),7,0,Math.PI*2);ctx.fill();}
    }
    if(position.x<650){ctx.fillStyle='#82eeff';const gx=mx(MOUNTAIN_PORTAL.x),gz=my(MOUNTAIN_PORTAL.z);if(gx>=0&&gx<=W&&gz>=0&&gz<=H){ctx.strokeStyle='#a4f8ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(gx,gz,5,0,Math.PI*2);ctx.stroke();}}
    if(position.x<650&&missions.stage===4){ctx.fillStyle='#f68bab';for(const e of enemies.alive){ctx.beginPath();ctx.arc(mx(e.position.x),my(e.position.z),3.5,0,Math.PI*2);ctx.fill();}}
    if(position.x<650&&missions.stage===5){ctx.fillStyle='#a0ffd2';for(const baby of missions.hatchlings.filter((b,i)=>!b.userData.rescued&&i!==missions.carriedIndex)){ctx.beginPath();ctx.arc(mx(baby.position.x),my(baby.position.z),3.1,0,Math.PI*2);ctx.fill();}}
    if(position.x<650&&missions.stage===5&&missions.carriedIndex>=0){const refuge=missions.nest.position;ctx.strokeStyle='#ffe38b';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(mx(refuge.x),my(refuge.z),6,0,Math.PI*2);ctx.stroke();}
    if(position.x<650)for(let i=0;i<LANDMARKS.length;i++){ 
      if(discovery.found[i])continue;
      const lm=LANDMARKS[i];const x=mx(lm.x),y=my(lm.z);
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle='#9df8e3';ctx.fillRect(-2.8,-2.8,5.6,5.6);ctx.restore();
    }
    if(position.x<650)for(const wild of wildDragons.remaining){
      const x=mx(wild.group.position.x),y=my(wild.group.position.z);
      ctx.fillStyle='#f4aeff';ctx.strokeStyle='#50235f';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    if(position.x<650)for(const npc of villagers.npcs){ctx.fillStyle='#ffcf82';ctx.fillRect(mx(npc.root.position.x)-2,my(npc.root.position.z)-2,4,4);}
    if(position.x<650)for(const m of villagers.markers){if(!m.group.visible)continue;ctx.fillStyle=m.id==='correio'?'#f3c88a':'#89ffc3';ctx.beginPath();ctx.arc(mx(m.group.position.x),my(m.group.position.z),3,0,Math.PI*2);ctx.fill();}
    // Remaining fragments stay visible on the radar even when the story
    // objective is elsewhere. Drawn by Canvas2D, never a GPU draw call.
    if(position.x<650&&frontier){
      for(const record of frontier.markers.values()){
        const c=record.zone.id==='crystal'?'#83f3ff':'#ffae7b';
        for(const point of record.points){
          if(frontier.found.has(point.id))continue;
          const x=mx(point.x),y=my(point.z);
          if(x<0||x>W||y<0||y>H)continue;
          ctx.strokeStyle=c;ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);
          ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();ctx.stroke();
        }
      }
      for(const guard of frontier.activeGuardians){
        const x=mx(guard.position.x),y=my(guard.position.z);
        if(x<0||x>W||y<0||y>H)continue;
        ctx.strokeStyle='#ff748b';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();
      }
    }
    if(position.x<650){
      for(const chain of RIDGES)for(const [x,z,r] of chain){
        ctx.fillStyle='#657f86';ctx.beginPath();ctx.arc(mx(x),my(z),r*s,0,Math.PI*2);ctx.fill();
      }
      ctx.strokeStyle='#ec96ff';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(mx(AURORA_GATE.x),my(AURORA_GATE.z),5,0,Math.PI*2);ctx.stroke();
    }
    if(target&&(mountain||target===MOUNTAIN_PORTAL||target===AURORA_GATE)){
      ctx.save();ctx.strokeStyle=this.waypoint.style.color||'#ffe3a0';
      ctx.setLineDash([4,4]);ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(W/2,H/2);ctx.lineTo(mx(target.x),my(target.z));ctx.stroke();ctx.restore();
    }
    if(target){const tx=mx(target.x),ty=my(target.z);ctx.save();ctx.shadowColor='#ffdb8d';ctx.shadowBlur=14;ctx.fillStyle='#ffe3a0';ctx.beginPath();ctx.arc(tx,ty,5,0,Math.PI*2);ctx.fill();ctx.restore();}
    ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-yaw);ctx.fillStyle='#f3fff8';ctx.strokeStyle='#133944';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(-5,7);ctx.lineTo(0,4);ctx.lineTo(5,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.strokeStyle='rgba(255,255,255,.21)';ctx.strokeRect(.5,.5,W-1,H-1);
  }
  setFPS(fps){this.fps.textContent=fps+' FPS';}
}
