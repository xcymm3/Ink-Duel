import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Actors, Blades } from './src/Artwork';
import { Button, Guide, Health, TouchPad } from './src/Panel';
import { attack, cancelInput, createDuel, crouch, parry, releaseAttack, RULES, step, WEAPONS } from './src/combat.mjs';
import { Loadout } from './src/Loadout';
import { useControls, useTouchControls } from './src/input';
import { c, mono, serif } from './src/theme';

const titles = {menu:'墨 刃', pause:'暂 歇', win:'胜 出', lose:'惜 败', draw:'平 手'};
const subtitles = {menu:'I N K   D U E L',pause:'P A U S E D',win:'V I C T O R Y',lose:'D E F E A T',draw:'D R A W'};
const messages = {third:'三连击 · 挑飞', counter:'振刀 · 处决', sword:'流光剑气', reflect:'振刀 · 剑气反弹', returned:'剑气反噬'};

function Arena({ width, height, compact, short, touch }) {
  const duel = useRef(null);
  if (duel.current === null) duel.current = createDuel();
  const [mode, setMode] = useState('menu');
  const [loadout,setLoadout]=useState({playerWeapon:'katana',enemyWeapon:'random',hpPercent:100});
  const live = useRef(mode);
  const [, paint] = useReducer(n=>n+1,0);
  const change = useCallback(next => { live.current=next; setMode(next); }, []);
  const start = settings => {
    const ids=Object.keys(WEAPONS);
    const enemyWeapon=settings.enemyWeapon==='random'?ids[Math.floor(Math.random()*ids.length)]:settings.enemyWeapon;
    duel.current=createDuel({...settings,enemyWeapon});
    setLoadout(settings);
    change('play');
  };
  const api = useMemo(()=>{
    const player = () => duel.current.fighters[0];
    const canAct = () => live.current === 'play' && !duel.current.execution;
    return {
      move: n=>{ if(canAct()) player().move=n; },
      press: ()=>{ if(canAct()) attack(duel.current,0); },
      crouch: down=>{ if(canAct()) crouch(player(),down); },
      release: ()=>{ if(canAct()) releaseAttack(player()); },
      parry: ()=>{ if(canAct()) parry(player()); },
      cancel: ()=>cancelInput(player()),
      pause: ()=>{ if(live.current==='play') { cancelInput(player()); change('pause'); } },
    };
  },[change]);
  useControls(mode,api);
  useEffect(()=>{
    if (mode!=='play') return;
    let frame, last=null, carry=0;
    function draw(now) {
      if(live.current!=='play') return;
      if(last!==null) carry+=Math.min((now-last)/1000,0.1);
      last=now;
      while(carry>=RULES.step && duel.current.result===null) {
        step(duel.current);
        carry-=RULES.step;
      }
      if(duel.current.result!==null) {change(duel.current.result);return;}
      paint();
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(frame);
  },[mode,change]);
  const g=duel.current;
  const play=mode==='play';
  const secondary=mode!=='menu' && !play;
  const impact=g.impact;
  const message=g.execution ? messages.counter : g.followup?.actor===0 ? '按攻击接处决' :
    impact && g.time-impact.time<0.65 ? impact.label || messages[impact.kind] : '';
  const resetMenu=()=>{duel.current=createDuel();change('menu');};
  if(mode==='loadout') return <View style={s.frame}><Loadout initial={loadout} onStart={start} onBack={resetMenu}/></View>;
  return <>
    <View style={s.frame}>
      <View nativeID="duel-field" style={[s.stage,{height}]} collapsable={false}>
        <Image accessible={false} source={require('./assets/ridge.jpg')} resizeMode="stretch" style={s.fill}/>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Actors duel={g} width={width-2} height={height} menu={mode==='menu'}/>
        </View>
        <View pointerEvents="none" style={[s.hud,{top:compact?12:19,left:compact?12:23,right:compact?12:23}]}>
          <Health fighter={g.fighters[0]} compact={compact}/>
          <Text style={s.versus}>决</Text>
          <Health fighter={g.fighters[1]} cpu compact={compact}/>
        </View>
        {!play && <View style={[s.menu,{top:short?'20%':'24%'}]} pointerEvents="box-none">
          <View style={s.titleRow}>
            <Text accessibilityRole="header" style={[s.title,{fontSize:short?38:compact?55:76}]}>{titles[mode]}</Text>
            {mode==='menu' && <View style={s.seal}><Text style={s.sealText}>刀{ '\n' }譜</Text></View>}
          </View>
          <Text style={s.subtitle}>{subtitles[mode]}</Text>
          <View style={[s.actions,{marginTop:short?7:compact?12:18}]}>
            <Button onPress={()=>change(mode==='pause'?'play':'loadout')} label={mode==='menu'?'选择兵器':mode==='pause'?'继续对决':'再战一局'}>
              {mode==='menu'?'选择兵器':mode==='pause'?'继续对决':'再战一局'}  ›
            </Button>
            {secondary && <Pressable accessibilityRole="button" onPress={resetMenu} style={s.back}>
              <Text style={s.backText}>返回菜单</Text>
            </Pressable>}
          </View>
        </View>}
        {play && !!message && <View pointerEvents="none" style={s.callout}><Text style={s.impact}>{message}</Text></View>}
      </View>
      <View style={[s.stageFoot,{paddingHorizontal:compact?12:20}]}>
        <View style={s.inline}><View style={s.diamond}/><Text style={s.location}>落日松岭</Text>
          {!compact && <Text style={s.micro}>PINE RIDGE</Text>}</View>
        {play ? <Button small onPress={api.pause}>Ⅱ  暂停</Button> :
          <Text style={s.micro}>{mode==='menu'?'待开战':mode==='pause'?'已暂停':'对决结束'}</Text>}
      </View>
    </View>
    {touch && play && <View pointerEvents={g.execution ? 'none' : 'auto'} style={{opacity:g.execution ? 0.5 : 1}}>
      <TouchPad key={g.execution?'locked':'active'} api={api}/>
    </View>}
  </>;
}

function Screen() {
  const {width:w,height:h}=useWindowDimensions();
  const touch=useTouchControls();
  const compact=w<650;
  const short=h<500 && w>h;
  const pad=compact?12:short?16:Math.min(58,w*0.045);
  const width=Math.min(1330,w-2*pad);
  const height=short?Math.max(175,h-(touch?150:105)):compact?Math.min(430,Math.max(320,h*0.49)):Math.max(305,Math.min(width*0.43,h-250,570));
  return <SafeAreaView style={s.screen}>
    <StatusBar barStyle="dark-content" backgroundColor={c.paper}/>
    <Image accessible={false} resizeMode="repeat" source={require('./assets/paper.jpg')} style={s.fill}/>
    <ScrollView style={s.scroll} contentContainerStyle={[s.page,{paddingHorizontal:pad,paddingTop:short?4:compact?12:20,paddingBottom:short?6:22}]}
      keyboardShouldPersistTaps="handled">
      <View style={{width,maxWidth:'100%'}}>
        <View style={[s.header,{marginBottom:short?6:14,paddingBottom:short?4:12}]}>
          <View style={s.inline}><View style={[s.logo,short&&{width:28,height:28}]}><Blades size={short?22:30}/></View>
            <Text style={[s.brand,{fontSize:short?20:25}]}>墨刃</Text><Text style={s.brandEn}>INK DUEL</Text></View>
          <View style={s.inline}><View style={s.online}/><Text style={s.mode}>玩家 vs 人机</Text></View>
        </View>
        <Arena width={width} height={height} compact={compact} short={short} touch={touch}/>
        <Guide narrow={w<825} touch={touch}/>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><Screen/></SafeAreaProvider>;}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:c.paper},scroll:{flex:1},page:{alignItems:'center'},
  fill:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomColor:c.faint,borderBottomWidth:1},
  inline:{flexDirection:'row',alignItems:'center',gap:9},
  logo:{width:35,height:35,backgroundColor:c.red,alignItems:'center',justifyContent:'center',transform:[{rotate:'-3deg'}]},
  brand:{fontFamily:serif,color:c.ink,fontWeight:'bold',letterSpacing:2},
  brandEn:{fontFamily:mono,color:c.muted,letterSpacing:2,fontSize:11,fontWeight:'bold'},
  mode:{fontSize:12,color:c.shade},online:{width:6,height:6,backgroundColor:c.jade,borderRadius:3},
  frame:{borderColor:c.ink,borderWidth:1,backgroundColor:c.light},
  stage:{overflow:'hidden',backgroundColor:c.paper,...Platform.select({web:{userSelect:'none'},default:{}})},
  hud:{position:'absolute',flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},
  versus:{fontFamily:serif,fontSize:20,color:c.shade,borderColor:c.faint,borderWidth:1,paddingHorizontal:7,paddingBottom:2},
  menu:{position:'absolute',left:0,right:0,alignItems:'center'},
  titleRow:{flexDirection:'row',alignItems:'center'},
  title:{fontFamily:serif,color:c.ink,fontWeight:'bold',includeFontPadding:false},
  seal:{marginLeft:4,paddingHorizontal:2,paddingVertical:2,borderColor:c.red,borderWidth:1,transform:[{rotate:'5deg'}]},
  sealText:{fontFamily:serif,color:c.red,fontSize:11,fontWeight:'bold',lineHeight:12},
  subtitle:{fontFamily:mono,fontWeight:'bold',fontSize:11,letterSpacing:2,color:c.shade,marginTop:2},
  actions:{alignItems:'center',flexDirection:'row',gap:9},
  back:{backgroundColor:c.paper,padding:10},backText:{color:c.ink,fontFamily:serif,fontSize:14},
  callout:{position:'absolute',top:'30%',alignSelf:'center',backgroundColor:c.paper,paddingHorizontal:11,paddingVertical:4},
  impact:{fontFamily:serif,fontSize:22,fontWeight:'bold',color:c.redDark},
  stageFoot:{minHeight:36,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,borderColor:c.ink},
  diamond:{backgroundColor:c.red,width:7,height:7,transform:[{rotate:'45deg'}]},
  location:{fontFamily:serif,fontSize:14,fontWeight:'bold',color:c.ink,letterSpacing:2},
  micro:{fontFamily:mono,fontSize:10,color:c.muted,letterSpacing:1},
});
