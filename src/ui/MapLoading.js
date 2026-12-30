// Let the browser paint the dialog before importing or building the destination.
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export class MapLoading {
  constructor(){
    this.screen=document.getElementById('map-loading');
    this.title=this.screen.querySelector('h2');
    this.status=this.screen.querySelector('[role="status"]');
    this.progress=this.screen.querySelector('progress');
    this.screen.addEventListener('cancel',event=>event.preventDefault());
  }
  async open(mountains){
    this.screen.classList.toggle('to-mountains',mountains===true);
    this.screen.classList.toggle('to-aurora',mountains==='aurora');
    this.title.textContent=mountains==='aurora'?'Caldeira da Aurora':mountains?'Montanhas da Sombra':'Arquipélago de Brumária';
    this.step(1,mountains?'Abrindo a passagem…':'Retornando ao arquipélago…');
    this.screen.showModal();
    this.openedAt=performance.now();
    await frame();
    await frame();
  }
  step(value,text){
    this.status.textContent=text;
    this.progress.value=value;
  }
  async finish(){
    this.step(5,'Passagem aberta');
    // Avoid a single-frame flash on fast returns or cached crossings.
    const remaining=450-(performance.now()-this.openedAt);
    if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining));
    await frame();
    await frame();
  }
  close(){this.screen.close();}
}
