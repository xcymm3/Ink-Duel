import React from 'react';
import { G, Path, Ellipse, Circle } from 'react-native-svg';
import { RULES } from './combat.mjs';
import { c } from './theme';

export function Glint({ x, y, size, color = c.blade }) {
  return <G transform={`translate(${x} ${y}) scale(${size})`}>
    <Path d="M-13 0 L-2 -2 L0 -9 L2 -2 L13 0 L2 2 L0 9 L-2 2 Z" fill={color}/>
    <Circle r="1.8" fill={c.light}/>
  </G>;
}

export function BladeTrail({ angle, progress, heavy }) {
  const fade = Math.sin(Math.PI * progress);
  if (fade <= 0) return null;
  return <G transform={`translate(23 -55) rotate(${angle})`} opacity={fade}>
    <Path d="M70 -11 Q52 -56 10 -70 Q57 -65 75 -13 Z" fill={heavy?c.gold:c.jadeSoft} opacity=".64"/>
    <Path d="M73 -10 Q54 -65 3 -75 Q54 -70 77 -11 Z" fill={c.blade}/>
    <Path d="M79 -17 Q69 -50 40 -66 M57 -56 Q36 -71 19 -73" fill="none" stroke={c.gold} strokeWidth="1.4"/>
    <Glint x={73} y={-11} size={0.55 + fade*.72}/>
  </G>;
}

// Each crescent travels from the blade to the outside of melee range on its hit tick.
export function SwordWaves({ time, face, scaleX }) {
  return <G transform={`scale(${face*scaleX} 1)`}>{RULES.waveDamage.map((_,index)=>{
    const age = time-index*RULES.waveInterval;
    const life = RULES.heavyWindup+0.095;
    if (age < 0 || age >= life) return null;
    const travel = Math.min(1,age/RULES.heavyWindup);
    const x = 34+(RULES.heavyRange-34)*travel;
    const opacity = age <= RULES.heavyWindup ? .45+.55*travel : (life-age)/(life-RULES.heavyWindup);
    const tilt = [-19,15,-5][index];
    return <G key={index} transform={`translate(${x} -50) rotate(${tilt}) scale(${.8+travel*.2} ${.72+index*.18})`} opacity={opacity}>
      <Path d="M-34 -51 Q16 -16 1 9 Q-6 30 -39 52 Q-10 21 -10 2 Q-8 -21 -34 -51 Z" fill={c.gold} opacity=".56"/>
      <Path d="M-27 -48 Q14 -11 0 13 Q-9 32 -33 47 Q-6 19 -5 3 Q-2 -16 -27 -48 Z" fill={c.blade} stroke={c.gold} strokeWidth="1.2"/>
      <Path d="M-47 -43 Q-24 -27 -18 -13 M-45 35 Q-29 25 -19 10 M-49 -7 L-24 -4" stroke={c.blade} strokeWidth="2" fill="none"/>
    </G>;
  })}</G>;
}

export function ImpactBurst({ progress, strong }) {
  const rays = strong ? 10 : 6;
  return <G opacity={1-progress}>
    <Ellipse rx={5+progress*29} ry={4+progress*18} fill="none" stroke={c.gold} strokeWidth={2*(1-progress)}/>
    {Array.from({length:rays},(_,i)=>{
      const angle = i*360/rays + (i%2)*11;
      const travel = (strong?42:26)*progress + i%3*2;
      return <G key={i} transform={`rotate(${angle}) translate(${5+travel} 0)`}>
        <Path d="M0 0 L9 -1.6 L15 0 L7 1.3 Z" fill={i%3===0?c.gold:c.blade}/>
      </G>;
    })}
    <Glint x={0} y={0} size={(strong?1.7:1)*(1-progress)}/>
  </G>;
}
