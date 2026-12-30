// Presentation timing only. Nothing here decides damage, healing or turns: engine.js has
// already resolved the whole turn before the first animation starts.
import { SIZE } from './engine.js';
export const TIMING = {
  swap:150, reject:110, clear:180, fallBase:120, fallPerRow:45, settle:40, shuffle:170,
  orb:320, impact:300, windup:320, strike:180, recoil:380, defeat:560
};
// Later cascades play faster so a long chain never feels like waiting.
export function cascadePace(index){ return Math.max(.6,1-.1*index); }
// For every cell after gravity, how many rows its rune fell to get there.
// Same column rule as collapse(): survivors keep their order, new runes enter from above.
export function fallDistances(removed){
  const gone=new Set(removed), out=Array(SIZE*SIZE).fill(0);
  for(let c=0;c<SIZE;c++){
    let write=SIZE-1;
    for(let r=SIZE-1;r>=0;r--){
      if(gone.has(r*SIZE+c))continue;
      out[write*SIZE+c]=write-r; write--;
    }
    const fresh=write+1;
    for(let r=0;r<fresh;r++)out[r*SIZE+c]=fresh;
  }
  return out;
}
// The turn as it stood after the player's action and before the enemy answered, so the
// two halves can be shown one after the other. Applying result.counter gives result.game.
export function beforeCounter(prev,result){
  const {counter,game}=result;
  if(!counter)return {...game,phase:'play'};
  return {...game,phase:'play',stageTurn:prev.stageTurn,
    hp:Math.min(prev.maxHP,prev.hp+(result.heal||0)),
    shield:game.shield+counter.absorbed};
}
export function counterText(counter){
  if(!counter)return '';
  const taken=counter.attack-counter.absorbed;
  if(!taken)return 'โล่กันหมด '+counter.absorbed;
  return 'โดน '+taken+(counter.absorbed?' (โล่กัน '+counter.absorbed+')':'');
}
