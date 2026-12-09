import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { EXECUTION, RULES, WEAPONS, altitude } from './combat.mjs';
import { BladeTrail, Glint, ImpactBurst, SwordWaves } from './BladeEffects';
import { c } from './theme';

export function Blades({ size = 27, color = c.light }) {
  return <Svg width={size} height={size} viewBox="0 0 40 40">
    <G stroke={color} strokeWidth="2.3" fill="none" strokeLinecap="round">
      <Path d="M7 34 L14 26 Q27 15 33 5 Q30 17 16 28 M10 24 L17 31 M33 34 L26 26 Q13 15 7 5 Q10 17 24 28 M23 31 L30 24"/>
    </G>
  </Svg>;
}

function phase(time,start,end) {
  const t = Math.max(0,Math.min(1,(time-start)/(end-start)));
  return t*t*(3-2*t);
}

function Fighter({ f, color, time, scene, contactGap, scaleX }) {
  const airborne = altitude(f);
  const walk = f.move && ['idle','charge'].includes(f.mode) ? Math.sin(time * 11) : 0;
  const charge = f.mode === 'charge';
  const charged = charge && f.time >= (WEAPONS[f.weapon].chargeStart ?? RULES.charge);
  const parrying = f.mode === 'parry' && f.time <= RULES.parryWindow;
  const swinging = f.mode === 'swing';
  const heavy = f.attack === 'heavy';
  const spear = f.weapon === 'spear';
  const low = f.mode === 'crouch';
  const stages = spear ? 2 : 1;
  const swing = Math.min(1, f.time / (heavy ? RULES.heavyWindup * 2 : 0.17));
  const shocked = f.mode === 'air' || f.mode === 'stun';
  const thrust = scene ? phase(scene.time,EXECUTION.approach,EXECUTION.pierce) *
    (1-phase(scene.time,EXECUTION.withdraw,EXECUTION.launch)) : 0;
  const executing = scene && f.mode === 'execute';
  const captured = scene && f.mode === 'captured';
  const bend = captured ? -9*thrust : shocked ? -18 : charge ? -8 : swinging ? 12 : 0;
  let arm = parrying ? -77 : charge ? -112 : swinging ? -84 + 155 * Math.sin(swing * Math.PI * 0.58) : -25;
  if (executing) arm = -28*(1-thrust);
  if (captured) arm = 54+19*thrust;
  if (spear && swinging && heavy) {
    const sweep=Math.min(1,(f.time%RULES.waveInterval)/RULES.waveInterval);
    arm=-48+85*sweep;
    if (f.time>(f.tier===2?4:1)*RULES.waveInterval) arm=32;
  }
  const grip = executing ? -6+37*thrust : 23;
  const bladeScale = executing ? (contactGap-15)/71 : 1;
  const bob = shocked || scene ? 0 : Math.sin(time * 3) * 1.2 + Math.abs(walk) * 2;
  const body = parrying ? c.red : color;
  const lead = 26 + walk * 12, back = -29 - walk * 10;
  return <G>
    <Ellipse cx="0" cy="2" rx={31-airborne/5} ry="3" fill={c.ink} opacity={0.22-airborne/600}/>
    <G transform={`translate(0 ${-airborne-bob}) scale(${f.face} ${low ? 0.49 : 1}) rotate(${bend} 0 -20)`}>
      {parrying && <G><Circle cy="-42" r="51" fill={c.red} opacity=".14"/><Circle cy="-42" r="43" fill="none" stroke={c.red} strokeWidth="3" opacity=".7"/></G>}
      {charged && <Ellipse cy="-46" rx="33" ry="46" fill={c.gold} opacity={.16+.08*Math.sin(time*10)}/>}
      {swinging && <BladeTrail angle={arm} progress={swing} heavy={heavy}/>}
      <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d={`M-6 -35 Q-13 -25 -19 -23 L${back} -2 l-6 1`} strokeWidth="6"/>
        <Path d={`M-4 -35 Q9 -25 15 -24 L${lead} -2 l7 1`} strokeWidth="7"/>
        <Path d="M5 -68 Q4 -51 -7 -35" strokeWidth="9"/>
        <Path d={`M5 -64 Q12 -48 ${grip+1} -54`} strokeWidth="5"/>
        <Path d={`M3 -62 Q10 -56 ${grip-1} -57`} strokeWidth="6"/>
      </G>
      <Path d="M-1 -63 Q-17 -61 -29 -67 Q-39 -72 -46 -69 Q-39 -76 -27 -72 Q-13 -66 0 -69 Z" fill={body}/>
      <Path d="M-2 -65 Q-20 -54 -34 -59 Q-18 -59 -7 -69 Z" fill={body}/>
      <Path d="M-7 -81 Q-8 -92 3 -95 Q15 -98 19 -85 Q22 -74 11 -70 Q-1 -67 -7 -81 Z" fill={body}/>
      <Path d="M-6 -85 Q4 -81 17 -85" stroke={c.light} strokeWidth="2" fill="none"/>
      <G transform={`translate(${grip} -55) rotate(${arm})`}>
        <G transform={`scale(${bladeScale} 1)`}>
          {spear ? <>
            <Path d="M-34 0 H62" stroke={c.shade} strokeWidth="3.5"/>
            <Path d="M55 0 L64 -4 L80 0 L64 4 Z" stroke={c.ink} fill={charged?c.gold:c.blade}/>
            <Path d="M60 -1 Q55 2 51 11 L57 8 L55 13 L62 2 Z" fill={c.red}/>
          </> : <Path d={f.weapon==='sword'?'M6 -2 L63 -2 L76 0 L63 2 L6 2 Z':'M6 -2 Q45 -1 71 -11 Q62 -1 10 3 Z'}
            stroke={c.ink} strokeWidth="1.4" fill={charged ? c.gold : c.blade}/>}
        </G>
        {charged && <Glint x={66} y={-9} size={.65+.23*Math.sin(time*9)}/>}
        <Path d="M-10 1 L9 0" stroke={c.ink} strokeWidth="5" strokeLinecap="round"/>
        <Path d="M6 -5 L8 5" stroke={c.gold} strokeWidth="2.6"/>
      </G>
      {charge && f.time > 0.15 && <G><Path d="M-18 -103 H22" stroke={c.shade} strokeWidth="4"/>
        <Path d={`M-18 -103 h${40*Math.min(1,f.time/(stages*RULES.charge))}`} stroke={charged ? c.red : c.gold} strokeWidth="3"/>
        {spear && [WEAPONS.spear.chargeStart,2*RULES.charge].map(t=><Circle key={t} cx={-18+40*t/(2*RULES.charge)} cy={-103} r="3" stroke={c.ink} fill={f.time>=t?c.gold:c.paper}/>)}</G>}
    </G>
    {heavy && swinging && f.weapon==='katana' && <SwordWaves time={f.time} face={f.face} scaleX={scaleX}/>}
    {heavy && swinging && spear && f.time<(f.tier===2?4:1)*RULES.waveInterval &&
      <G transform={`scale(${f.face*scaleX} 1) translate(0 -50)`} opacity={1-(f.time%RULES.waveInterval)/RULES.waveInterval}>
        <Path d="M-19 10 Q130 33 145 -5 Q156 35 -19 17 Z" fill={c.gold}/>
        <Path d="M-10 19 Q117 39 139 13" stroke={c.blade} strokeWidth="2" fill="none"/>
      </G>}
  </G>;
}

export function Actors({ duel, width, height, menu }) {
  const ground = height * 0.822;
  const screenX = x => x * width / RULES.width;
  const scale = Math.min(height/240,width/RULES.width);
  const impact = duel.impact;
  const age = impact ? duel.time - impact.time : Infinity;
  const scene = duel.execution && duel.execution.time<EXECUTION.launch ? duel.execution : null;
  const order = scene ? [1-scene.actor,scene.actor] : [0,1];
  const scaleX = width/RULES.width/scale;
  const contactGap = scene ? (scene.to[1]-scene.to[0])*scaleX : 0;
  const victim = scene && duel.fighters[1-scene.actor];
  const pierceAge = scene ? scene.time-EXECUTION.pierce : -1;
  return <Svg width={width} height={height} pointerEvents="none">
    {scene && <Rect width={width} height={height} fill={c.ink} opacity={.34*Math.min(1,scene.time/.12,(EXECUTION.launch-scene.time)/.16)}/>}
    {order.map(i=>{
      const f = duel.fighters[i];
      return <G key={i} transform={`translate(${screenX(f.x)} ${ground}) scale(${scale})`}>
        <Fighter f={f} color={i ? c.redDark : c.jade} time={duel.time+i} scene={scene} contactGap={contactGap} scaleX={scaleX}/>
      </G>;
    })}
    {duel.projectiles.map(q=><G key={q.id} transform={`translate(${screenX(q.x)} ${ground-66*scale}) scale(${q.direction*scale} ${scale})`}>
      <Path d="M-50 -6 Q-19 -6 0 0 Q-24 7 -58 5 L-29 1 Z" stroke={q.reflected?c.red:c.jadeSoft} strokeWidth="2" fill={q.reflected?c.gold:c.blade}/>
      <Path d="M-66 1 L-24 -1 L-3 0" stroke={c.light} strokeWidth="1.6" fill="none"/>
    </G>)}
    {pierceAge>=0 && pierceAge<.23 && <G transform={`translate(${screenX(victim.x)} ${ground-61*scale}) scale(${scale})`}>
      <ImpactBurst progress={pierceAge/.23} strong/>
    </G>}
    {!menu && age < 0.23 && <G transform={`translate(${screenX(impact.x)} ${ground-52*scale}) scale(${scale})`}>
      <ImpactBurst progress={age/.23} strong={impact.kind!=='light'}/>
    </G>}
  </Svg>;
}
