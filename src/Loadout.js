import React, {useState} from 'react';
import {View, Text, Pressable, TextInput, StyleSheet} from 'react-native';
import {WEAPONS} from './combat.mjs';
import {c, serif} from './theme';

function Choices({title,value,onChange,enemy}) {
  const ids=enemy?['random',...Object.keys(WEAPONS)]:Object.keys(WEAPONS);
  return <View style={s.group}>
    <Text style={s.heading}>{title}</Text>
    <View style={s.row}>{ids.map(id=>{
      const selected=value===id;
      const name=WEAPONS[id]?.name ?? '随机';
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={title+' · '+name}
        accessibilityState={{selected}} onPress={()=>onChange(id)} style={[s.choice,selected&&s.selected]}>
        <Text style={[s.choiceName,selected&&s.inverse]}>{name}</Text>
      </Pressable>;
    })}</View>
    <Text style={s.detail}>{value==='random'?'人机在开局时随机选取一件兵器':WEAPONS[value].art+'  ·  '+WEAPONS[value].detail}</Text>
  </View>;
}

export function Loadout({initial,onStart,onBack}) {
  const [player,setPlayer]=useState(initial.playerWeapon);
  const [enemy,setEnemy]=useState(initial.enemyWeapon);
  const [health,setHealth]=useState(String(initial.hpPercent));
  const hp=Number(health);
  const valid=/^\d+$/.test(health) && hp>=10 && hp<=1000;
  return <View style={s.panel}>
    <Text accessibilityRole="header" style={s.title}>战前整备</Text>
    <Choices title="玩家兵器" value={player} onChange={setPlayer}/>
    <Choices title="人机兵器" value={enemy} onChange={setEnemy} enemy/>
    <Text style={s.heading} nativeID="hp-label">玩家血量倍率（%）</Text>
    <View style={s.row}>
      <TextInput accessibilityLabel="玩家血量倍率（%）" accessibilityLabelledBy="hp-label" value={health}
        onChangeText={setHealth} keyboardType="number-pad" selectTextOnFocus style={s.input}/>
      {[10,100,500,1000].map(n=><Pressable key={n} accessibilityRole="button" accessibilityLabel={'设为 '+n+'%'}
        onPress={()=>setHealth(String(n))} style={s.preset}><Text style={s.detail}>{n}%</Text></Pressable>)}
    </View>
    <Text style={[s.detail,!valid&&{color:c.redDark}]}>{valid?'玩家 '+hp+' 生命  /  人机 100 生命':'请输入 10 至 1000 的整数'}</Text>
    <View style={[s.row,{marginTop:10}]}>
      <Pressable accessibilityRole="button" disabled={!valid} onPress={()=>onStart({playerWeapon:player,enemyWeapon:enemy,hpPercent:hp})}
        style={[s.choice,s.selected,!valid&&{opacity:.5}]}><Text style={[s.choiceName,s.inverse]}>开始对决  ›</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={onBack} style={s.preset}><Text style={s.detail}>返回菜单</Text></Pressable>
    </View>
  </View>;
}

const s=StyleSheet.create({
  panel:{width:'100%',maxWidth:620,alignSelf:'center',padding:18,gap:7},
  title:{fontFamily:serif,fontWeight:'bold',fontSize:25,color:c.ink},
  group:{gap:6,marginBottom:3},heading:{fontSize:14,fontWeight:'bold',color:c.ink},
  row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6},
  choice:{paddingHorizontal:16,minHeight:39,justifyContent:'center',borderWidth:1,borderColor:c.faint},
  selected:{backgroundColor:c.jade,borderColor:c.jade},choiceName:{fontFamily:serif,fontWeight:'bold',fontSize:16,color:c.ink},
  inverse:{color:c.light},detail:{fontSize:12,color:c.muted},
  preset:{minHeight:35,paddingHorizontal:7,justifyContent:'center'},input:{width:78,minHeight:38,paddingHorizontal:8,borderWidth:1,borderColor:c.muted,color:c.ink},
});
