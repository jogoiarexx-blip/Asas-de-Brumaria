import {CIRCUITS} from '../systems/TrainingConfig.js';

// The sixth and eighth gates sit in the openings. Each stratum has its
// own vertical extent so the camera and dragon can pass under the crown.
export function refugeCoast(){
  const pieces=[];
  function piece(x,z,bottom,top,radius,kind='cliff',grass=false){
    pieces.push({x,z,bottom,top,radius,kind,grass});
  }
  const gates=CIRCUITS.coast.checkpoints;
  for(const index of [5,7]){
    const [x,y,z]=gates[index];
    const [px,,pz]=gates[index-1];
    const [nx,,nz]=gates[index+1]??gates[index];
    const length=Math.hypot(nx-px,nz-pz);
    const acrossX=(nz-pz)/length,acrossZ=(px-nx)/length;
    const at=(s,b,t,r,cap=false)=>piece(x+s*acrossX,z+s*acrossZ,b,t,r,'arch',cap);
    for(const side of [-1,1]){
      const tall=side===(index===5?1:-1);
      at(side*25,-4,y+6,10.5);
      at(side*25,y+5,y+(tall?32:23),8.8,true);
      at(side*17,y+10,y+21,6.6);
      at(side*10,y+14,y+23,5.9,true);
    }
    at(0,y+17,y+24,6.4,true);
  }
  // Broken headlands outside the east turn and beyond the western pass.
  for(const [x,z,r,h] of [[184,9,14,38],[188,30,17,59],[182,50,12,31],
    [170,66,9,16],[-145,-28,15,46],[-142,-6,12,28],[-135,7,8,14]]){
    piece(x,z,-4,h*.48,r);
    piece(x,z,h*.48-.5,h*.83,r*.88);
    piece(x,z,h*.83-.5,h,r*.72,'cliff',true);
  }
  // The harbour lantern marks the eastern side of the pier.
  piece(77,87,-4,5,6,'reef');
  piece(77,87,5,22,3.4,'beacon');
  return pieces;
}
