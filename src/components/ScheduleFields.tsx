import React,{useRef,useState} from 'react';
import {Keyboard,Platform,ScrollView,TouchableOpacity,View} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from './Text';
import {Button} from './Button';
import {Input} from './Input';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {localDateKey} from '@/utils/calendarDate';
import {monthDays,moveMonth} from '@/utils/calendarViews';
import {validDate,minutes,clockLabel} from '@/utils/schedule';
type Props={label:string;value:string;onChangeText:(v:string)=>void;error?:string;disabled?:boolean;placeholder?:string};
const MIN='1900-01-01',MAX='2199-12-31';
const dateAllowed=(d:string)=>validDate(d)&&d>=MIN&&d<=MAX;
function Field({label,value,error,disabled,open,onPress,icon}:{label:string;value:string;error?:string;disabled?:boolean;open:boolean;onPress:()=>void;icon:'calendar-month-outline'|'clock-outline'|'timer-outline'}){
 const {colors}=useTheme();
 return <View style={{gap:4}}><Text variant="label" color="secondary">{label}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={label+', '+value} accessibilityState={{expanded:open,disabled:!!disabled}} disabled={disabled} onPress={()=>{Keyboard.dismiss();onPress();}} style={{minHeight:48,paddingHorizontal:14,paddingVertical:10,borderRadius:10,borderWidth:1,borderColor:error?colors.error:open?colors.accent:colors.borderStrong,backgroundColor:colors.surface,flexDirection:'row',alignItems:'center',gap:8}}><Text style={{flex:1,minWidth:0}}>{value}</Text><MaterialCommunityIcons name={icon} size={22} color={colors.accent}/></TouchableOpacity>{error?<Text variant="caption" color="error">{error}</Text>:null}</View>;
}
export function DateField(props:Props&{optional?:boolean}){
 const {colors}=useTheme(),[open,setOpen]=useState(false),[month,setMonth]=useState(()=>dateAllowed(props.value)?props.value:localDateKey(new Date()));
 if(Platform.OS==='web')return <Input {...props} autoCapitalize="none"/>;
 const show=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 return <View style={{gap:8}}><Field {...props} value={dateAllowed(props.value)?show(props.value):props.placeholder||'Выбрать дату'} open={open} icon="calendar-month-outline" onPress={()=>{if(!open)setMonth(dateAllowed(props.value)?props.value:localDateKey(new Date()));setOpen(v=>!v);}}/>
 {open&&!props.disabled?<View style={{backgroundColor:colors.surface,padding:8,borderRadius:12,gap:6,borderWidth:1,borderColor:colors.border}}>
 <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Button title="‹" size="sm" variant="ghost" disabled={month.slice(0,7)==='1900-01'} onPress={()=>setMonth(d=>moveMonth(d,-1))}/><Text align="center" weight="semibold" style={{flex:1,minWidth:0}}>{new Date(month+'T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</Text><Button title="›" size="sm" variant="ghost" disabled={month.slice(0,7)==='2199-12'} onPress={()=>setMonth(d=>moveMonth(d,1))}/></View>
 <View style={{flexDirection:'row'}}>{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=><View key={d} style={{flex:1}}><Text align="center" variant="caption" color="secondary">{d}</Text></View>)}</View>
 {Array.from({length:6},(_,i)=><View key={i} style={{flexDirection:'row'}}>{monthDays(month).slice(i*7,i*7+7).map(d=><TouchableOpacity key={d} accessibilityRole="button" accessibilityLabel={show(d)} accessibilityState={{selected:props.value===d,disabled:!dateAllowed(d)}} disabled={!dateAllowed(d)} onPress={()=>{props.onChangeText(d);setOpen(false);}} style={{flex:1,minWidth:0,minHeight:40,alignItems:'center',justifyContent:'center',borderRadius:8,backgroundColor:props.value===d?colors.accent:'transparent'}}><Text color={props.value===d?'inverse':d.slice(0,7)===month.slice(0,7)?'primary':'tertiary'}>{Number(d.slice(-2))}</Text></TouchableOpacity>)}</View>)}
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}><Button title="Сегодня" size="sm" variant="secondary" onPress={()=>{props.onChangeText(localDateKey(new Date()));setOpen(false);}}/>{props.optional?<Button title="Без срока" size="sm" variant="ghost" onPress={()=>{props.onChangeText('');setOpen(false);}}/>:null}<Button title="Закрыть" size="sm" variant="ghost" onPress={()=>setOpen(false)}/></View></View>:null}</View>;
}
const ROW=44;
function Wheel({label,value,max,onChange}:{label:string;value:number;max:number;onChange:(n:number)=>void}){
 const {colors}=useTheme(),scroll=useRef<React.ComponentRef<typeof ScrollView>>(null),[initial]=useState(value);
 const choose=(n:number)=>{const next=Math.max(0,Math.min(max,n));if(next!==value)onChange(next);};
 return <View style={{flex:1,minWidth:0,gap:4}}><Text variant="caption" align="center" color="secondary">{label}</Text>
 <View style={{height:ROW*3,borderRadius:10,overflow:'hidden',borderColor:colors.border,borderWidth:1}}><ScrollView ref={scroll} nestedScrollEnabled showsVerticalScrollIndicator={false} snapToInterval={ROW} decelerationRate="fast" contentOffset={{x:0,y:initial*ROW}} contentContainerStyle={{paddingVertical:ROW}} onMomentumScrollEnd={e=>choose(Math.round(e.nativeEvent.contentOffset.y/ROW))} onScrollEndDrag={e=>choose(Math.round(e.nativeEvent.contentOffset.y/ROW))}>
 {Array.from({length:max+1},(_,n)=><TouchableOpacity key={n} accessibilityRole="button" accessibilityLabel={label+' '+n} accessibilityState={{selected:value===n}} onPress={()=>{choose(n);scroll.current?.scrollTo({y:n*ROW,animated:false});}} style={{height:ROW,alignItems:'center',justifyContent:'center',backgroundColor:value===n?colors.accentLight:'transparent'}}><Text variant="h4" color={value===n?'accent':'secondary'}>{String(n).padStart(2,'0')}</Text></TouchableOpacity>)}
 </ScrollView></View></View>;
}
export function TimeField(props:Props&{duration?:boolean}){
 const {colors}=useTheme(),[open,setOpen]=useState(false);
 const raw=props.duration?Number(props.value):minutes(props.value),total=Number.isFinite(raw)?Math.max(props.duration?1:0,Math.min(props.duration?1440:1439,Math.floor(raw))):props.duration?60:600;
 const [draft,setDraft]=useState(total);
 if(Platform.OS==='web')return <Input {...props} keyboardType={props.duration?'number-pad':'default'}/>;
 const h=Math.floor(draft/60),m=draft%60;
 const set=(hh:number,mm:number)=>setDraft(Math.max(props.duration?1:0,Math.min(props.duration?1440:1439,hh*60+mm)));
 return <View style={{gap:8}}><Field {...props} value={props.duration?total+' мин':clockLabel(total)} open={open} icon={props.duration?'timer-outline':'clock-outline'} onPress={()=>{if(!open)setDraft(total);setOpen(v=>!v);}}/>
 {open&&!props.disabled?<View style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:10,borderColor:colors.border,borderWidth:1}}><Text align="center" variant="h3">{clockLabel(draft)}</Text><View style={{flexDirection:'row',gap:10}}><Wheel label="Часы" max={props.duration?24:23} value={h} onChange={n=>set(n,m)}/><Wheel label="Минуты" max={59} value={m} onChange={n=>set(h===24?23:h,n)}/></View>
 {props.duration?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{[25,30,45,55,60,90,120].map(n=><Button key={n} title={n+' мин'} size="sm" variant="secondary" onPress={()=>{props.onChangeText(String(n));setOpen(false);}}/>)}</View>:null}
 <View style={{flexDirection:'row',gap:8}}><Button title="Отмена" size="sm" variant="secondary" style={{flex:1}} onPress={()=>setOpen(false)}/><Button title="Выбрать" size="sm" style={{flex:1}} onPress={()=>{props.onChangeText(props.duration?String(draft):clockLabel(draft));setOpen(false);}}/></View></View>:null}</View>;
}
