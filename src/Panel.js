import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { c, mono, serif } from './theme';
import { touchEvents } from './input';
import { WEAPONS } from './combat.mjs';

export function Button({ children, onPress, small, label }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed })=>[s.button,small && s.small,pressed && { opacity:0.76 }]}>
    <Text style={[s.buttonText,small && s.smallText]}>{children}</Text>
  </Pressable>;
}

export function Health({ fighter, cpu, compact }) {
  const {hp,maxHp,weapon}=fighter;
  const color = cpu ? c.red : c.jade;
  return <View style={[s.health,{alignItems:cpu?'flex-end':'flex-start'}]}>
    <View style={[s.healthLine, cpu && {flexDirection:'row-reverse'}]}>
      <Text style={[s.tag,{backgroundColor:color}]}>{cpu?'CPU':'P1'}</Text>
      <Text style={[s.healthName,{fontSize:compact?13:18}]}>{cpu?'朱影':'墨客'} · {WEAPONS[weapon].name}</Text>
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel={cpu?'人机生命':'玩家生命'}
      accessibilityValue={{min:0,max:maxHp,now:hp}}
      style={[s.track,{alignItems:cpu?'flex-end':'flex-start'}]}>
      <View style={{backgroundColor:color,height:'100%',width:`${100*hp/maxHp}%`}}/>
    </View>
    <Text style={s.numeric}>{hp} / {maxHp}</Text>
  </View>;
}

const moves = [
  ['A  D','左右移动','调整身位'], ['左键','普通攻击','第三击挑飞'],
  ['左键 · 长按','蓄力招式','看兵器蓄力节点松手'], ['右键','振刀','红光持续 0.36 秒'],
  ['S','下蹲','避开长剑剑气'],
];
export function Guide({ narrow, touch }) {
  const labels = ['◀  ▶','轻触','按住','轻触','按住'];
  return <View style={s.guide}>
    <View style={s.guideHeading}><View style={s.dot}/><Text style={s.guideTitle}>操作手册</Text><Text style={s.latin}>FIELD MANUAL</Text></View>
    <View style={s.moves}>{moves.map(([key,name,help],i)=>
      <View key={name} style={[s.move,{width:narrow?'50%':'20%'}]}>
        <Text style={s.key}>{touch?labels[i]:key}</Text>
        <View style={{flexShrink:1}}><Text style={s.moveName}>{name}</Text><Text style={s.help}>{help}</Text></View>
      </View>)}</View>
  </View>;
}

export function TouchPad({ api }) {
  const held = React.useRef(new Set());
  function move(n,down) {
    if(down) held.current.add(n);
    else held.current.delete(n);
    api.move(Number(held.current.has(1))-Number(held.current.has(-1)));
  }
  const actions = [
    ['向左','◀',()=>move(-1,true),()=>move(-1,false),()=>move(-1,false)],
    ['向右','▶',()=>move(1,true),()=>move(1,false),()=>move(1,false)],
    ['下蹲','蹲',()=>api.crouch(true),()=>api.crouch(false),()=>api.crouch(false)],
    ['出刀','出刀',api.press,api.release,api.cancel],
    ['振刀','振刀',api.parry,()=>{},()=>{}],
  ];
  return <View style={s.pad}>{actions.map(([label,title,start,end,cancel],i)=>{
    const {style,...events} = touchEvents(start,end,cancel);
    return <View key={label} accessible accessibilityRole="button" accessibilityLabel={label}
      onAccessibilityTap={()=>{start();end();}} {...events}
      style={[s.touch,style,i===3 && {marginLeft:'auto'},i===4 && {backgroundColor:c.redDark}]}>
      <Text selectable={false} style={s.buttonText}>{title}</Text>
    </View>;
  })}</View>;
}

const s=StyleSheet.create({
  button:{backgroundColor:c.ink,paddingHorizontal:26,minHeight:46,justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:c.ink},
  small:{minHeight:30,paddingHorizontal:12,backgroundColor:c.paper},
  buttonText:{fontFamily:serif,color:c.light,fontSize:17,fontWeight:'bold',letterSpacing:2},
  smallText:{fontSize:13,color:c.ink,letterSpacing:1},
  health:{width:'35%',maxWidth:330,gap:4},
  healthLine:{flexDirection:'row',alignItems:'center',gap:8},
  tag:{fontFamily:mono,color:c.light,fontSize:10,paddingVertical:2,paddingHorizontal:5,fontWeight:'bold'},
  healthName:{fontFamily:serif,color:c.ink,fontWeight:'bold'},
  track:{width:'100%',height:7,backgroundColor:c.faint,borderColor:c.ink,borderWidth:1,padding:1},
  numeric:{fontSize:10,color:c.shade,fontFamily:mono,letterSpacing:1},
  guide:{marginTop:16,borderWidth:1,borderColor:c.faint,paddingHorizontal:17,paddingVertical:12},
  guideHeading:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:7},
  dot:{width:7,height:7,backgroundColor:c.red,transform:[{rotate:'45deg'}]},
  guideTitle:{color:c.ink,fontSize:15,fontWeight:'bold',fontFamily:serif},
  latin:{fontFamily:mono,color:c.muted,letterSpacing:1.5,fontSize:10},
  moves:{flexDirection:'row',flexWrap:'wrap'},
  move:{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:6,minHeight:38},
  key:{fontSize:11,color:c.ink,fontWeight:'bold',borderColor:c.faint,borderWidth:1,borderBottomWidth:2,paddingHorizontal:6,paddingVertical:4},
  moveName:{fontSize:13,fontWeight:'bold',color:c.ink},
  help:{fontSize:11,color:c.muted,marginTop:2},
  pad:{flexDirection:'row',gap:8,paddingTop:8},
  touch:{backgroundColor:c.ink,minWidth:44,minHeight:45,alignItems:'center',justifyContent:'center',paddingHorizontal:8},
});
