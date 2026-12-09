export const RULES = Object.freeze({
  width: 1000, edge: 34, speed: 190, step: 1 / 120,
  charge: 1.2, heavyWindup: 0.075, lightRange: 100, heavyRange: 135,
  lightDamage: 8, waveDamage: Object.freeze([6, 6, 8]), waveInterval: 0.1, counterDamage: 34,
  comboGap: 0.62, parryWindow: 0.36, flight: 0.63,
});
export const EXECUTION = Object.freeze({ approach: 0.18, pierce: 0.36, withdraw: 0.67, launch: 0.92 });
export const WEAPONS = {
  sword: {name:'长剑', art:'流光剑气', detail:'中距离飞行 · 可蹲避、反弹', range:340, hits:[14]},
  katana: {name:'太刀', art:'百裂斩', detail:'近身三连斩 · 末段挑飞', range:RULES.heavyRange, hits:RULES.waveDamage},
  spear: {name:'长枪', art:'回马横扫', detail:'起蓄横扫 · 满 2.4 秒四连扫', chargeStart:0.18, range:145, hits:[14], chargedHits:[8,8,8,12]},
};
function heavyHits(f) {
  return f.tier===2 ? WEAPONS.spear.chargedHits : WEAPONS[f.weapon].hits;
}
const MIN_GAP = 36;
const LIGHT_WINDUP = 0.058;
const EPS = 1e-8;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function fighter(x, face, weapon, maxHp) {
  return { x, face, weapon, maxHp, hp:maxHp, tier:0, mode: 'idle', time: 0, move: 0, vx: 0,
    combo: 0, lastHit: -10, attack: '', hitAt: 0, strikes: 0, held: false, queued: false };
}

export function createDuel({playerWeapon='katana', enemyWeapon='katana', hpPercent=100}={}) {
  const hp=clamp(Math.round(Number(hpPercent)) || 100,10,1000);
  return { fighters: [fighter(235, 1,playerWeapon,hp), fighter(765, -1,enemyWeapon,100)], time: 0, result: null,
    projectiles:[], nextProjectile:0, followup:null,
    execution: null, impact: null, ai: { thinkAt: 0, releaseAt: Infinity, walk: 0 } };
}

function enter(f, mode) {
  f.mode = mode;
  f.time = 0;
}

export function pressAttack(f) {
  if (f.mode === 'idle') {
    f.held = true;
    enter(f, 'charge');
  } else if (f.mode === 'swing' && f.attack === 'light' && f.time >= 0.13) {
    f.queued = true;
    f.held = true;
  }
}

export function cancelInput(f) {
  f.move = 0;
  f.held = f.queued = false;
  if (f.mode === 'charge' || f.mode === 'crouch') enter(f, 'idle');
}

export function crouch(f,down) {
  if (down && f.mode==='idle') enter(f,'crouch');
  if (!down && f.mode==='crouch') enter(f,'idle');
}

export function attack(game,index) {
  const f=game.fighters[index];
  if (game.execution || game.result!==null) return;
  if (game.followup?.actor===index && game.followup.until>=game.time &&
      ['idle','parry','charge','crouch'].includes(f.mode)) {
    startExecution(game,f,game.fighters[1-index]);
    return;
  }
  pressAttack(f);
}

export function releaseAttack(f) {
  f.held = false;
  if (f.mode !== 'charge') return;
  const firstNode=WEAPONS[f.weapon].chargeStart ?? RULES.charge;
  f.attack = f.time + EPS >= firstNode ? 'heavy' : 'light';
  f.tier = f.attack==='light' ? 0 : f.weapon==='spear' && f.time+EPS>=2*RULES.charge ? 2 : 1;
  // Time already spent readying the blade counts toward a normal slash's windup.
  f.hitAt = f.attack === 'heavy' ? RULES.heavyWindup : Math.max(0, LIGHT_WINDUP - f.time);
  if (f.attack === 'heavy') f.combo = 0;
  f.strikes = 0;
  enter(f, 'swing');
}

export function parry(f) {
  if (f.mode !== 'idle' && f.mode !== 'charge') return;
  f.held = f.queued = false;
  f.combo = 0;
  enter(f, 'parry');
}

function knockUp(f, direction) {
  f.vx = 268 * direction;
  f.combo = 0;
  f.held = f.queued = false;
  enter(f, 'air');
}

function planAI(game, rng) {
  const [p, bot] = game.fighters;
  const ai = game.ai;
  if (bot.mode === 'charge' && game.time >= ai.releaseAt) releaseAttack(bot);
  if (game.time >= ai.thinkAt) {
    ai.thinkAt = game.time + 0.12 + rng() * 0.14;
    const gap = Math.abs(p.x - bot.x);
    const towards = Math.sign(p.x - bot.x);
    const sword=bot.weapon==='sword';
    ai.walk = gap > (sword?215:83) ? towards : 0;
    if (game.followup?.actor===1) {
      attack(game,1);
      if (game.execution) return;
    }
    const danger=game.projectiles.some(q=>q.owner===0 && !q.reflected &&
      Math.abs(q.x-bot.x)<165);
    if (danger && bot.mode==='idle') {
      if (rng()<0.55) parry(bot);
      else crouch(bot,true);
    } else if (!danger) crouch(bot,false);
    if (bot.mode === 'idle') {
      if (gap < RULES.heavyRange && p.mode === 'charge' && p.time > RULES.charge - 0.13 && rng() < 0.38) {
        parry(bot);
      } else if (gap < (sword?WEAPONS.sword.range:150) && rng() < (gap < 95 ? 0.76 : 0.22)) {
        const heavy = rng() < 0.29 || gap > RULES.lightRange;
        pressAttack(bot);
        const tier=heavy && bot.weapon==='spear' && rng()<0.5 ? 2 : 1;
        ai.releaseAt = game.time + (heavy ? tier*RULES.charge + 0.08 + rng() * 0.14 : 0.05);
      }
    }
  }
  bot.move = ai.walk;
}

function advance(f, dt) {
  f.time += dt;
  if (f.mode === 'air') {
    f.x += f.vx * dt;
    if (f.time >= RULES.flight) enter(f, 'idle');
  } else if (f.mode === 'idle' || f.mode === 'charge') {
    f.x += f.move * dt * RULES.speed * (f.mode === 'charge' ? 0.52 : 1);
  } else if (f.mode === 'stun' && f.time >= 0.32 || f.mode === 'parry' && f.time >= 0.66) {
    enter(f, 'idle');
  } else if (f.mode === 'swing' && f.time >= (f.attack === 'heavy' ? 0.48 : 0.265)) {
    enter(f, 'idle');
    if (f.queued) {
      f.queued = false;
      enter(f, 'charge');
      if (!f.held) releaseAttack(f);
    }
  }
  f.x = clamp(f.x, RULES.edge, RULES.width - RULES.edge);
}

function startExecution(game, striker, victim) {
  const [left,right] = game.fighters;
  const spacing = 84;
  const targetLeft = clamp((left.x+right.x-spacing)/2, RULES.edge, RULES.width-RULES.edge-spacing);
  game.execution = { actor: game.fighters.indexOf(striker), time: 0,
    from: [left.x,right.x], to: [targetLeft,targetLeft+spacing] };
  game.followup=null;
  game.projectiles.length=0;
  for (const f of game.fighters) {
    cancelInput(f);
    f.combo = 0;
    enter(f, f === striker ? 'execute' : 'captured');
  }
  game.ai.walk = 0;
  game.ai.releaseAt = Infinity;
  game.impact = {x:victim.x,time:game.time,kind:'counter',direction:striker.face};
}

function advanceExecution(game, dt) {
  const scene = game.execution;
  scene.time += dt;
  const striker = game.fighters[scene.actor], victim = game.fighters[1-scene.actor];
  if (victim.mode === 'air') {
    // A lethal execution keeps the bout alive until the knockback is visible.
    advance(victim,dt);
    if (victim.mode !== 'air') {
      game.execution = null;
      game.result = scene.actor === 0 ? 'win' : 'lose';
    }
    return;
  }
  const t = Math.min(1, scene.time/EXECUTION.approach);
  const ease = t*t*(3-2*t);
  game.fighters.forEach((f,i) => { f.x = scene.from[i]+(scene.to[i]-scene.from[i])*ease; });
  if (scene.time + EPS < EXECUTION.launch) return;
  victim.hp = Math.max(0,victim.hp-RULES.counterDamage);
  knockUp(victim,striker.face);
  enter(striker, victim.hp ? 'idle' : 'execute');
  game.impact = { x:victim.x, time:game.time, kind:'launch', direction:striker.face };
  if (victim.hp) game.execution = null;
}

function connect(game, striker, victim, heavy, index) {
  const direction = striker.face;
  const damage = heavy ? heavyHits(striker)[index] : RULES.lightDamage;
  victim.hp = Math.max(0, victim.hp - damage);
  if (!heavy) {
    striker.combo = striker.combo + 1;
    striker.lastHit = game.time;
  }
  const finish = striker.combo === 3;
  if ((heavy && index === heavyHits(striker).length-1) || finish) {
    knockUp(victim, direction);
    striker.combo = 0;
  } else if (victim.mode !== 'charge') {
    victim.combo = 0;
    victim.queued = victim.held = false;
    enter(victim, 'stun');
  }
  game.impact = { x: victim.x, time: game.time, kind: heavy ? 'heavy' : finish ? 'third' : 'light', direction,
    label: heavy ? WEAPONS[striker.weapon].art : null };
}

function advanceProjectiles(game,dt) {
  game.projectiles=game.projectiles.filter(q=>{
    const target=game.fighters[1-q.owner];
    const distance=(target.x-q.x)*q.direction;
    const travel=Math.min(q.remaining,580*dt);
    q.x+=travel*q.direction;
    q.remaining-=travel;
    if (q.missed || distance>travel+EPS || distance< -6) return q.remaining>EPS;
    if (!q.reflected && (target.mode==='crouch' || target.mode==='air')) {
      q.missed=true;
      return q.remaining>EPS;
    }
    if (!q.reflected && target.mode==='parry' && target.time<=RULES.parryWindow+EPS) {
      q.owner=1-q.owner;
      q.direction*=-1;
      q.reflected=true;
      q.x=target.x;
      q.remaining=RULES.width;
      game.impact={x:target.x,time:game.time,kind:'reflect'};
      return true;
    }
    target.hp=Math.max(0,target.hp-WEAPONS.sword.hits[0]);
    if (q.reflected || target.mode!=='charge') {
      cancelInput(target);
      target.combo=0;
      enter(target,'stun');
    }
    game.impact={x:target.x,time:game.time,kind:q.reflected?'returned':'sword'};
    if (q.reflected && target.hp) game.followup={actor:q.owner,until:game.time+0.7};
    return false;
  });
}

// One fixed simulation tick. Both strikes are sampled before either hit is applied.
export function step(game, dt = RULES.step, rng = Math.random, withAI = true) {
  if (game.result !== null) return;
  game.time += dt;
  if (game.execution) {
    advanceExecution(game,dt);
    return;
  }
  if (game.followup && game.time>game.followup.until) game.followup=null;
  if (withAI) planAI(game, rng);
  if (game.execution) return;
  const [a, b] = game.fighters;
  const previousLeft = a.x;
  const previousRight = b.x;
  for (const f of game.fighters) {
    if (game.time - f.lastHit > RULES.comboGap) f.combo = 0;
    advance(f, dt);
  }
  const gap = b.x - a.x;
  if (gap < MIN_GAP) {
    if (a.x <= previousLeft) {
      b.x = a.x + MIN_GAP;
    } else if (b.x >= previousRight) {
      a.x = b.x - MIN_GAP;
    } else {
      // Both advanced: stop each at the instant their paths first touched.
      const closingDistance = (a.x - previousLeft) + (previousRight - b.x);
      const contactFraction = (previousRight - previousLeft - MIN_GAP) / closingDistance;
      a.x = previousLeft + (a.x - previousLeft) * contactFraction;
      b.x = a.x + MIN_GAP;
    }
  }
  const hits = [];
  for (const [s, v] of [[a, b], [b, a]]) {
    if (s.mode !== 'swing') continue;
    const heavy = s.attack === 'heavy';
    const index = s.strikes;
    if (index >= (heavy ? heavyHits(s).length : 1)) continue;
    if (s.time + EPS < s.hitAt + index*RULES.waveInterval) continue;
    s.strikes++;
    if (heavy && s.weapon==='sword') {
      game.projectiles.push({id:game.nextProjectile++,owner:game.fighters.indexOf(s),
        direction:s.face,x:s.x+24*s.face,remaining:WEAPONS.sword.range-24,reflected:false});
      continue;
    }
    if (v.mode === 'air' || Math.abs(v.x - s.x) > (heavy ? WEAPONS[s.weapon].range : RULES.lightRange)) {
      s.combo = 0;
      continue;
    }
    const counter = heavy && v.mode === 'parry' && v.time <= RULES.parryWindow + EPS;
    if (counter) {
      startExecution(game,v,s);
      return;
    }
    hits.push([s, v, heavy, index]);
  }
  for (const hit of hits) connect(game, ...hit);
  if (game.projectiles.length) advanceProjectiles(game,dt);
  if (!a.hp || !b.hp) game.result = a.hp === b.hp ? 'draw' : a.hp ? 'win' : 'lose';
}

export function altitude(f) {
  return f.mode === 'air' ? Math.sin(Math.PI * Math.min(1, f.time / RULES.flight)) * 65 : 0;
}
