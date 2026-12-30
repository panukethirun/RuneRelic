export const SIZE = 6;
export const RUNES = [
  {id:'fire', name:'ไฟ', glyph:'✦', color:'#ff7951', role:'โจมตี'},
  {id:'water', name:'น้ำ', glyph:'✚', color:'#55d9d4', role:'ฟื้น HP'},
  {id:'stone', name:'หิน', glyph:'⬡', color:'#f6c368', role:'โล่'},
  {id:'wind', name:'ลม', glyph:'➤', color:'#a8d979', role:'พลังสกิล'},
  {id:'void', name:'เงา', glyph:'✧', color:'#bc94f5', role:'โจมตี'}
];
export const ENEMIES = [
  {name:'Mossling', thai:'ผู้เฝ้าป่ามอส', hp:88, attack:[9,11,15], icon:'🍄', region:'ป่ามอส'},
  {name:'Ember Warden', thai:'ผู้พิทักษ์เพลิง', hp:120, attack:[13,16,21], icon:'🐲', region:'วิหารเพลิง'},
  {name:'The Hollow King', thai:'ราชันย์เงา', hp:165, attack:[17,22,28], icon:'👑', region:'ปราสาทรัตติกาล'}
];
export const PERKS = [
  {id:'blade',title:'ดาบเพลิง',desc:'รูนไฟสร้างความเสียหายเพิ่ม 2 ต่อชิ้น'},
  {id:'spring',title:'น้ำพุรักษา',desc:'รูนน้ำฟื้น HP เพิ่ม 2 ต่อชิ้น'},
  {id:'armor',title:'เกราะผู้พิทักษ์',desc:'รูนหินให้โล่เพิ่ม 2 ต่อชิ้น'},
  {id:'storm',title:'สายลมแห่งเวท',desc:'รูนลมสะสมพลังเพิ่ม 1 ต่อชิ้น'},
  {id:'shadow',title:'พรแห่งรัตติกาล',desc:'รูนเงาสร้างความเสียหายเพิ่ม 2 ต่อชิ้น'},
  {id:'vital',title:'หัวใจแห่งป่า',desc:'เพิ่ม HP สูงสุด 20 และฟื้น HP 20'}
];
const at = (r,c)=>r*SIZE+c;
const adj = (a,b)=>a!==b && Math.abs(Math.floor(a/SIZE)-Math.floor(b/SIZE))+Math.abs(a%SIZE-b%SIZE)===1;
export function adjacent(a,b){
  return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<SIZE*SIZE&&b<SIZE*SIZE&&adj(a,b);
}
export function matches(board){
  const found=new Set();
  for(let r=0;r<SIZE;r++){
    for(let c=0;c<SIZE;c++){
      const v=board[at(r,c)];
      if(v<0) continue;
      if(c+2<SIZE && board[at(r,c+1)]===v && board[at(r,c+2)]===v){
        let x=c; while(x<SIZE&&board[at(r,x)]===v)found.add(at(r,x++));
      }
      if(r+2<SIZE && board[at(r+1,c)]===v && board[at(r+2,c)]===v){
        let y=r; while(y<SIZE&&board[at(y,c)]===v)found.add(at(y++,c));
      }
    }
  }
  return [...found].sort((a,b)=>a-b);
}
export function swap(board,a,b){
  const copy=board.slice(); [copy[a],copy[b]]=[copy[b],copy[a]]; return copy;
}
export function findMove(board){
  for(let a=0;a<board.length;a++){
    for(const b of [a+1,a+SIZE]){
      if(adjacent(a,b)&&board[a]!==board[b]&&matches(swap(board,a,b)).length)return [a,b];
    }
  }
  return null;
}
export function newBoard(rng=Math.random){
  for(let attempt=0;attempt<500;attempt++){
    const b=[];
    for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++){
      let choices=[0,1,2,3,4];
      if(c>=2&&b[at(r,c-1)]===b[at(r,c-2)]) choices=choices.filter(x=>x!==b[at(r,c-1)]);
      if(r>=2&&b[at(r-1,c)]===b[at(r-2,c)]) choices=choices.filter(x=>x!==b[at(r-1,c)]);
      b.push(choices[Math.floor(rng()*choices.length)]);
    }
    if(findMove(b)) return b;
  }
  throw new Error('Board generation failed');
}
export function collapse(board, removed, rng=Math.random){
  const out=board.slice(), set=new Set(removed);
  for(let c=0;c<SIZE;c++){
    let write=SIZE-1;
    for(let r=SIZE-1;r>=0;r--){
      const p=at(r,c); if(!set.has(p))out[at(write--,c)]=board[p];
    }
    while(write>=0)out[at(write--,c)]=Math.floor(rng()*RUNES.length);
  }
  return out;
}
export function createGame(rng=Math.random){
  return {board:newBoard(rng), stage:0, enemyHP:ENEMIES[0].hp, hp:100,maxHP:100,shield:0,energy:0,turn:0,stageTurn:0,perks:[],choices:[],phase:'play',message:'จับคู่รูน 3 ชิ้นขึ้นไปเพื่อใช้พลัง',bestCombo:0};
}
export function enemyIntent(game){
  const e=ENEMIES[game.stage]; return e.attack[game.stageTurn%e.attack.length];
}
function perk(game,id){return game.perks.filter(p=>p===id).length;}
function rewardChoices(game,rng){
  const pool=PERKS.filter(p=>!game.perks.includes(p.id)).slice();
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,3).map(p=>p.id);
}
function finishAttack(g, damage, rng){
  g.enemyHP=Math.max(0,g.enemyHP-damage);
  if(g.enemyHP!==0)return;
  if(g.stage===ENEMIES.length-1){g.phase='won'; g.message='พิชิตปราสาทรัตติกาลสำเร็จ!';}
  else {g.phase='reward';g.choices=rewardChoices(g,rng);g.message='ชนะการต่อสู้! เลือกพรหนึ่งอย่าง';}
}
function applyCounter(g){
  const attack=enemyIntent(g), absorbed=Math.min(g.shield,attack);
  g.shield-=absorbed;g.hp=Math.max(0,g.hp-(attack-absorbed));g.stageTurn++;
  if(!g.hp){g.phase='lost';g.message='การผจญภัยสิ้นสุด ลองสร้าง Build ใหม่!';}
  return {attack,absorbed};
}
export function move(game,a,b,rng=Math.random){
  if(game.phase!=='play'||!adjacent(a,b))return {ok:false,reason:'invalid',game};
  let board=swap(game.board,a,b), found=matches(board);
  if(!found.length)return {ok:false,reason:'no_match',game};
  const g={...game,board,perks:[...game.perks],turn:game.turn+1};
  const totals=[0,0,0,0,0], frames=[];
  for(let cascade=0;found.length&&cascade<35;cascade++){
    found.forEach(i=>totals[board[i]]++);
    const next=collapse(board,found,rng);
    frames.push({before:board,removed:found,after:next});
    board=next;found=matches(board);
  }
  const shuffled=matches(board).length>0||!findMove(board);
  g.board=shuffled?newBoard(rng):board;
  const combo=frames.length;
  g.bestCombo=Math.max(g.bestCombo,combo);
  const damage=Math.round((totals[0]*(5+2*perk(g,'blade'))+totals[4]*(4+2*perk(g,'shadow')))*(1+0.15*(combo-1)));
  const heal=totals[1]*(4+2*perk(g,'spring'));
  g.hp=Math.min(g.maxHP,g.hp+heal);
  g.shield=Math.min(45,g.shield+totals[2]*(4+2*perk(g,'armor')));
  g.energy=Math.min(12,g.energy+totals[3]*(1+perk(g,'storm')));
  finishAttack(g,damage,rng);
  let counter=null;
  if(g.phase==='play') {counter=applyCounter(g); if(g.phase==='play')g.message=[damage&&'โจมตี '+damage,heal&&'ฟื้น '+heal,totals[2]&&'สร้างโล่',totals[3]&&'เพิ่มพลังเวท',combo>1&&'คอมโบ ×'+combo,shuffled&&'สับกระดาน'].filter(Boolean).join(' · ');}
  return {ok:true,game:g,frames,damage,heal,combo,counter,shuffled};
}
export function cast(game,rng=Math.random){
  if(game.phase!=='play'||game.energy<12)return {ok:false,game};
  const g={...game,energy:0,turn:game.turn+1};
  const damage=38;finishAttack(g,damage,rng);
  let counter=null;
  if(g.phase==='play'){counter=applyCounter(g);if(g.phase==='play')g.message='ระเบิดเวท 38 หน่วย';}
  return {ok:true,game:g,damage,counter};
}
export function choosePerk(game,id,rng=Math.random){
  if(game.phase!=='reward'||!game.choices.includes(id))return game;
  const g={...game,perks:[...game.perks,id],stage:game.stage+1,stageTurn:0,shield:0,choices:[],phase:'play'};
  if(id==='vital'){g.maxHP+=20;g.hp+=20;}
  g.hp=Math.min(g.maxHP,g.hp+22);
  g.enemyHP=ENEMIES[g.stage].hp;g.board=newBoard(rng);
  g.message='ได้รับพรแล้ว · ฟื้น HP 22';
  return g;
}
