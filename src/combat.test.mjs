import test from 'node:test';
import assert from 'node:assert/strict';
import { createDuel, cancelInput, pressAttack, releaseAttack, parry, step, attack, crouch, RULES, EXECUTION } from './combat.mjs';

function advance(game, seconds) {
  for(let i=0;i<Math.round(seconds/RULES.step);i++) step(game,RULES.step,()=>0.5,false);
}
function close(gap=75) {
  const game=createDuel();
  game.fighters[1].x=game.fighters[0].x+gap;
  return game;
}
function tap(f) {pressAttack(f);releaseAttack(f);}

function duelWith(weapon,gap,hpPercent=100) {
  const game=createDuel({playerWeapon:weapon,enemyWeapon:'katana',hpPercent});
  game.fighters[1].x=game.fighters[0].x+gap;
  return game;
}
function chargedAttack(game,seconds=RULES.charge) {
  const f=game.fighters[0];
  pressAttack(f);advance(game,seconds);releaseAttack(f);
}

test('血量倍率按玩家选值建立生命上限，对手固定 100',()=>{
  for(const n of [10,37,100,999,1000]){
    const [a,b]=duelWith('spear',100,n).fighters;
    assert.equal(a.maxHp,n);assert.equal(a.hp,n);
    assert.equal(b.maxHp,100);assert.equal(b.weapon,'katana');
  }
});
test('长剑剑气逐帧飞行，中距离命中，极限外落空，蹲避后继续飞行',()=>{
  for(const [gap,duck,hp] of [[240,false,86],[340,false,86],[341,false,100],[150,true,100]]){
    const g=duelWith('sword',gap),[,enemy]=g.fighters;
    chargedAttack(g);crouch(enemy,duck);advance(g,.1);
    assert.equal(enemy.hp,100);assert.equal(g.projectiles.length,1);
    advance(g,.7);assert.equal(enemy.hp,hp);assert.equal(g.projectiles.length,0);
  }
});
test('剑气振刀后实际飞回，反伤后可以主动接处决或放弃',()=>{
  for(const follow of [true,false]){
    const g=duelWith('sword',180),[a,b]=g.fighters;
    chargedAttack(g);advance(g,.2);parry(b);advance(g,.17);
    assert.equal(g.projectiles[0]?.reflected,true);
    assert.equal(a.hp,100);assert.equal(b.hp,100);
    advance(g,.4);assert.equal(a.hp,86);assert.equal(g.followup.actor,1);
    if(follow){
      attack(g,1);assert.equal(g.execution.actor,1);
      advance(g,EXECUTION.launch+RULES.step);assert.equal(a.hp,52);
    } else {
      advance(g,.8);attack(g,1);assert.equal(g.execution,null);assert.equal(a.hp,86);
    }
  }
});
test('长枪在两个节点切换，首段横扫及二段连扫逐击结算',()=>{
  for(const [seconds,tier,damage] of [[.1,0,[]],[.2,1,[14]],[1.2,1,[14]],[2.4-RULES.step,1,[14]],[2.4,2,[8,8,8,12]]]){
    const g=duelWith('spear',143),[a,b]=g.fighters;
    chargedAttack(g,seconds);assert.equal(a.tier,tier);
    advance(g,RULES.heavyWindup);
    let hp=100;
    for(const [i,n] of damage.entries()){
      if(i)advance(g,RULES.waveInterval);
      hp-=n;assert.equal(b.hp,hp);
    }
    assert.equal(b.mode,tier?'air':'idle');advance(g,.6);assert.equal(b.hp,hp);
  }
});

test('无输入时对手靠近并贴身，静止角色保持原位',()=>{
  for(const stationary of [0,1]){
    const g=close(80);
    const target=g.fighters[stationary], walker=g.fighters[1-stationary];
    const start=target.x;
    walker.move=walker.face;
    advance(g,1);
    assert.equal(target.x,start);
    assert.equal(Math.abs(walker.x-target.x),36);
    walker.move=0;
    const stop=walker.x;
    advance(g,.5);
    assert.equal(walker.x,stop);
  }
});
test('双方迎面走到接触点后停住，其中一方后撤可拉开距离',()=>{
  const g=close(80),[a,b]=g.fighters;
  const midpoint=(a.x+b.x)/2;
  a.move=1;b.move=-1;advance(g,1);
  assert.ok(Math.abs(a.x-(midpoint-18))<1e-8);
  assert.equal(b.x-a.x,36);
  b.move=0;a.move=-1;advance(g,.2);
  assert.ok(b.x-a.x>36);
});
test('半蓄松手在下一步按普攻距离命中，只结算一刀',()=>{
  for(const gap of [RULES.lightRange,RULES.lightRange+1]){
    const g=close(gap),[a,b]=g.fighters;
    pressAttack(a);advance(g,RULES.charge/2);
    releaseAttack(a);
    assert.equal(a.attack,'light');
    advance(g,RULES.step);
    const hit=gap===RULES.lightRange;
    assert.equal(b.hp,hit?92:100);
    assert.equal(b.mode,hit?'stun':'idle');
    advance(g,.3);assert.equal(b.hp,hit?92:100);
  }
});
test('振刀在延长窗口内接住重斩，超出一帧即失效',()=>{
  const lastParryTick=Math.floor(RULES.parryWindow/RULES.step);
  const windupTicks=Math.round(RULES.heavyWindup/RULES.step);
  for(const lateTicks of [0,1]){
    const g=close(),[a,b]=g.fighters;
    pressAttack(a);advance(g,RULES.charge);parry(b);
    advance(g,(lastParryTick-windupTicks+lateTicks)*RULES.step);
    releaseAttack(a);advance(g,RULES.heavyWindup);
    assert.equal(g.impact.kind,lateTicks===0?'counter':'heavy');
  }
});

test('连续三次命中后击飞，浮空期间不能接第四刀',()=>{
  const g=close(), [a,b]=g.fighters;
  for(let i=1;i<=3;i++){
    tap(a);advance(g,0.07);
    assert.equal(b.mode,i===3?'air':'stun');
    assert.equal(b.hp,100-i*RULES.lightDamage);
    advance(g,0.21);
  }
  b.x=a.x+60;
  tap(a);advance(g,0.07);
  assert.equal(b.hp,76);
  assert.equal(a.combo,0);
});
test('普攻挥空或超过连击时间都会断连',()=>{
  const g=close(),[a,b]=g.fighters;
  tap(a);advance(g,0.28);assert.equal(a.combo,1);
  b.x+=200;tap(a);advance(g,0.28);
  assert.equal(a.combo,0);assert.equal(b.hp,92);
  b.x=a.x+80;tap(a);advance(g,.75);assert.equal(a.combo,0);
});
test('满蓄三段刀气按 75、175、275 毫秒命中，末段击飞',()=>{
  for(const time of [1.2-RULES.step,1.2]){
    const g=close(128),[a,b]=g.fighters;
    pressAttack(a);advance(g,time);releaseAttack(a);advance(g,.075-RULES.step);
    assert.equal(b.hp,100);
    const full=time===1.2;
    for(const [i,hp] of [94,88,80].entries()){
      advance(g,RULES.step);
      assert.equal(b.hp,full?hp:100);
      assert.equal(b.mode,full?(i===2?'air':'stun'):'idle');
      advance(g,RULES.waveInterval-RULES.step);
      assert.equal(b.hp,full?hp:100);
    }
    advance(g,.4);assert.equal(b.hp,full?80:100);
  }
  const g=close(RULES.heavyRange+1);
  pressAttack(g.fighters[0]);advance(g,RULES.charge);releaseAttack(g.fighters[0]);advance(g,0.2);
  assert.equal(g.fighters[1].hp,100);
});
test('蓄力受普攻仍掉血并保持蓄力进度',()=>{
  const g=close(),[a,b]=g.fighters;
  pressAttack(b);advance(g,.8);tap(a);advance(g,.7);
  assert.equal(b.mode,'charge');assert.equal(b.hp,92);
  releaseAttack(b);advance(g,.28);
  assert.equal(a.hp,80);assert.equal(a.mode,'air');
});
test('双方均可振刀，在有效窗口内反制重斩',()=>{
  for(const index of [0,1]){
    const g=close(),a=g.fighters[index],b=g.fighters[1-index];
    pressAttack(a);advance(g,RULES.charge);releaseAttack(a);parry(b);advance(g,.14);
    assert.equal(b.hp,100);assert.equal(a.hp,100);assert.equal(a.mode,'captured');
    assert.equal(g.impact.kind,'counter');
    assert.equal(b.mode,'execute');
    advance(g,EXECUTION.launch);
    assert.equal(a.hp,66);assert.equal(a.mode,'air');
    assert.equal(b.mode,'idle');
  }
});
test('提前蓄力可以扛住两次普攻，在第三刀前打出重斩',()=>{
  const g=close(),[a,b]=g.fighters;
  pressAttack(a);advance(g,.75);
  tap(b);advance(g,.275);tap(b);advance(g,.175);
  assert.equal(a.hp,84);
  assert.equal(b.combo,2);
  releaseAttack(a);advance(g,RULES.heavyWindup);
  assert.equal(b.mode,'stun');
  advance(g,2*RULES.waveInterval);
  assert.equal(b.mode,'air');assert.equal(g.impact.kind,'heavy');
});
test('人机蓄满亮金光时振刀，可接住最早与最晚的出刀',()=>{
  for(const delayRoll of [0,.999]){
    const g=close(),[player,bot]=g.fighters;
    const rolls=[0,0,0,delayRoll];
    const rng=()=>rolls.shift()??.5;
    step(g,RULES.step,rng);
    assert.equal(bot.mode,'charge');
    while(bot.time<RULES.charge && bot.mode==='charge') step(g,RULES.step,rng);
    assert.equal(bot.mode,'charge');
    parry(player);
    for(let i=0;i<44 && !g.impact;i++) step(g,RULES.step,rng);
    assert.equal(g.impact?.kind,'counter');
  }
});
test('普通斩不会触发处决，过早振刀挡不住重斩',()=>{
  const g=close(),[a,b]=g.fighters;
  parry(b);tap(a);advance(g,.1);assert.equal(b.hp,92);assert.equal(a.hp,100);
  advance(g,1);pressAttack(a);advance(g,RULES.charge);parry(b);advance(g,RULES.parryWindow);
  releaseAttack(a);advance(g,.28);assert.equal(b.hp,72);assert.equal(a.hp,100);
});
test('取消输入清除蓄力不出刀，恢复后仍可重新攻击',()=>{
  const g=close(),[a,b]=g.fighters;
  a.move=1;pressAttack(a);advance(g,1.6);cancelInput(a);releaseAttack(a);
  assert.equal(a.mode,'idle');assert.equal(a.move,0);assert.equal(b.hp,100);
  tap(a);advance(g,.08);assert.equal(b.hp,92);
});
test('人机能自行走近并赢下无人操作的回合，结算时冻结状态',()=>{
  const g=createDuel();let seed=456;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<120*90 && !g.result;i++) step(g,RULES.step,rng);
  assert.equal(g.result,'lose');
  const end=g.time;step(g);assert.equal(g.time,end);
  assert.equal(createDuel().fighters[0].hp,100);
});
test('双方同时致命命中可平局',()=>{
  const g=close();for(const f of g.fighters){f.hp=8;tap(f);}
  advance(g,.1);assert.equal(g.result,'draw');
});

test('首段挥空后进入射程，第二段仍可被振刀且剩余刀气立即消散',()=>{
  const g=close(RULES.heavyRange+4),[a,b]=g.fighters;
  pressAttack(a);advance(g,RULES.charge);releaseAttack(a);
  advance(g,RULES.heavyWindup);
  assert.equal(g.impact,null);
  b.move=-1;advance(g,.05);b.move=0;parry(b);advance(g,.05);
  assert.equal(b.mode,'execute');
  advance(g,.3);
  assert.equal(b.hp,100);
  assert.equal(g.impact.kind,'counter');
});

test('处决期间双方输入和人机决策被锁定，拔刀后才扣血、击飞并解锁',()=>{
  const g=close(),[a,b]=g.fighters;
  pressAttack(a);advance(g,RULES.charge);releaseAttack(a);parry(b);
  advance(g,RULES.heavyWindup);
  const ticks=Math.ceil(EXECUTION.launch/RULES.step);
  for(let i=1;i<ticks;i++){
    for(const f of [a,b]){pressAttack(f);releaseAttack(f);parry(f);}
    step(g,RULES.step,()=>assert.fail('处决中人机不应决策'));
    assert.equal(a.mode,'captured');assert.equal(b.mode,'execute');
    assert.equal(a.hp,100);assert.equal(b.hp,100);
    assert.equal(a.queued||b.queued,false);
  }
  step(g,RULES.step);
  assert.equal(g.execution,null);
  assert.equal(a.hp,66);assert.equal(a.mode,'air');
  const launchX=a.x;
  pressAttack(b);
  advance(g,.05);
  assert.equal(b.mode,'charge');assert.ok(a.x<launchX);
  assert.equal(a.hp,66);
});

test('场边致命处决仍播完击飞，两种朝向都能落地结算',()=>{
  for(const i of [0,1]){
    const g=createDuel(),victim=g.fighters[i],actor=g.fighters[1-i];
    g.fighters[0].x=i===0?RULES.edge:RULES.width-RULES.edge-36;
    g.fighters[1].x=g.fighters[0].x+36;
    victim.hp=15;
    pressAttack(victim);advance(g,RULES.charge);releaseAttack(victim);parry(actor);
    advance(g,RULES.heavyWindup+EXECUTION.launch+RULES.step);
    assert.equal(victim.hp,0);assert.equal(g.result,null);assert.equal(victim.mode,'air');
    advance(g,RULES.flight+.02);
    assert.equal(g.result,i===0?'lose':'win');
    assert.ok(g.fighters.every(f=>f.x>=RULES.edge && f.x<=RULES.width-RULES.edge));
    assert.equal(g.execution,null);
  }
});
