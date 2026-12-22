import test from 'node:test';
import assert from 'node:assert/strict';
import {MountainSurvey} from '../src/systems/MountainSurvey.js';
import {PASSES} from '../src/world/MountainCaves.js';
import {STYLES,aimStep} from '../src/systems/EnemyTactics.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';

const rider=()=>({riding:true,airborne:true,group:{position:{}}});
function fly(survey,d,pass,x,height=0){
  d.group.position={x,z:pass.z,y:pass.altitude+height};
  return survey.update(.05,d,[],[],PASSES)?.reward??0;
}

test('As três grutas rendem cinco pontos só uma vez, nos dois sentidos e após recarregar',()=>{
  const d=rider();
  let survey=new MountainSurvey(),earned=0;
  assert.equal(PASSES.length,3);
  for(const pass of PASSES){
    for(const dir of [-1,1]){
      for(let i=0;i<=pass.east-pass.west;i+=4)
        earned+=fly(survey,d,pass,dir<0?pass.east-i:pass.west+i);
      const data=normalizeSave({version:1,mission:{stage:4},progression:{},survey:survey.snapshot()});
      survey=new MountainSurvey(data.survey);
    }
  }
  assert.equal(earned,5);
  assert.deepEqual(survey.crossed,[true,true,true]);
});
test('Não completa por salto, sobrevoo, saída lateral, pouso ou tentativa incompleta salva',()=>{
  const pass=PASSES[2],d=rider();
  for(const reason of ['jump','high','side','land','save']){
    let s=new MountainSurvey();
    for(let x=pass.west;x<=pass.east;x+=4){
      if(x===pass.west+32){
        if(reason==='jump')x+=48;
        if(reason==='land')d.airborne=false;
        if(reason==='save')s=new MountainSurvey(s.snapshot());
        if(reason==='side'){
          d.group.position={x,y:pass.altitude,z:pass.z+34};
          s.update(.05,d,[],[],PASSES);
        }
      }
      assert.equal(fly(s,d,pass,x,reason==='high'?60:0),0);
      d.airborne=true;
    }
    assert.equal(s.crossed[2],false,reason);
  }
});
test('A mira precisa de um aviso contínuo e é interrompida por esquiva, dano ou distância',()=>{
  assert.equal(new Set(STYLES.map(style=>style.speed)).size,3);
  for(const style of STYLES){
    let aim=0;
    for(let tick=0;tick<12;tick++)aim=aimStep(aim,.05,style,80,.1,true);
    assert.ok(aim>0&&aim<style.windup);
    assert.equal(aimStep(aim,.05,style,80,.7,true),0);
    assert.equal(aimStep(aim,.05,style,80,0,false),0);
    assert.equal(aimStep(aim,.05,style,120,0,true),0);
    assert.equal(aimStep(0,1,style,80,.4,true),0);
    for(let tick=0;tick<9;tick++)aim=aimStep(aim,.05,style,80,0,true);
    assert.equal(aim,style.windup);
  }
});
