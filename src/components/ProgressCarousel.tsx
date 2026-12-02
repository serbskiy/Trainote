import React,{useRef,useState} from 'react';
import {ScrollView,View,TouchableOpacity} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {Text} from './Text';
import {ProgressLine} from './ProgressLine';
import {useTheme} from '@/hooks/useTheme';
import {LOAD_LABELS} from '@/utils/loadUnits';
import type {Achievement,Trend} from '@/utils/clientProgress';
export function ProgressCarousel({trends,records}:{trends:Trend[];records:Achievement[]}){
 const {colors}=useTheme(),[width,setWidth]=useState(0),[index,setIndex]=useState(0),[reason,setReason]=useState<string|null>(null);
 const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
 const safe=Math.min(index,Math.max(0,trends.length-1));
 const move=(n:number)=>{const next=Math.max(0,Math.min(trends.length-1,n));setIndex(next);scroll.current?.scrollTo({x:next*width,animated:true});};
 if(!trends.length)return null;
 return <View style={{gap:8}} onLayout={e=>{const w=e.nativeEvent.layout.width;if(w!==width){setWidth(w);setIndex(0);scroll.current?.scrollTo({x:0,animated:false});}}}>
 {width>0?<ScrollView ref={scroll} horizontal pagingEnabled nestedScrollEnabled directionalLockEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>setIndex(Math.max(0,Math.min(trends.length-1,Math.round(e.nativeEvent.contentOffset.x/width))))} onScroll={e=>setIndex(Math.max(0,Math.min(trends.length-1,Math.round(e.nativeEvent.contentOffset.x/width))))} scrollEventThrottle={64}>
 {trends.map(t=>{const {track,metric,reference,before,after,direction,percent,series}=t,unit=LOAD_LABELS[track.unit],tone=direction>0?'success':direction<0?'error':'secondary',color=direction>0?colors.success:direction<0?colors.error:colors.accent;
 const value=(p:typeof after)=>track.unit==='bodyweight'?p.reps+' повт.':p.load+' '+unit+' × '+p.reps;
 const record=records.find(r=>r.key===track.key);
 return <View key={track.key} style={{width,paddingRight:1}}><View style={{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:20,padding:16,gap:12}}>
 <View style={{flexDirection:'row',alignItems:'flex-start',gap:10}}><Text variant="h3" style={{flex:1,minWidth:0}}>{track.name}</Text><View style={{padding:8,borderRadius:10,backgroundColor:direction>0?colors.successLight:direction<0?colors.errorLight:colors.surfaceElevated}}><Text weight="semibold" color={tone}>{percent===null?(direction>0?'↑ Рост':direction<0?'↓ Снижение':'Без изменений'):(percent>0?'+':'')+(Math.round(percent*10)/10)+'%'}</Text></View></View>
 <Text variant="numberLarge">{value(after)}</Text><Text variant="caption" color="secondary">Было {value(before)} · {metric==='load'?reference+' повт.':reference+' '+unit}</Text>
 <ProgressLine points={series.map(p=>({date:p.date,value:metric==='load'?p.load:p.reps}))} color={color}/>
 {direction<0?<View style={{gap:6,backgroundColor:colors.errorLight,padding:10,borderRadius:10}}><TouchableOpacity accessibilityRole="button" onPress={()=>setReason(v=>v===track.key?null:track.key)} style={{flexDirection:'row',alignItems:'center',gap:8,minHeight:44}}><MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.error}/><Text color="error" weight="semibold" style={{flex:1}}>Почему результат снизился?</Text></TouchableOpacity>{reason===track.key?<Text variant="bodySmall">Сверьте оборудование, технику, отдых, самочувствие и план нагрузки. Один спад не означает потерю силы.</Text>:null}</View>:direction>0?<View style={{backgroundColor:colors.successLight,padding:10,borderRadius:10}}><Text color="success" weight="semibold">{record?'Новый личный рекорд за 7 дней':'Положительная динамика'}</Text></View>:<Text variant="caption" color="secondary">Результат сохранён</Text>}
 </View></View>;})}</ScrollView>:null}
 <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Предыдущий график" disabled={safe===0} onPress={()=>move(safe-1)} style={{padding:10,opacity:safe===0?.35:1}}><MaterialCommunityIcons name="chevron-left" color={colors.textPrimary} size={24}/></TouchableOpacity><Text color="secondary" variant="caption">{safe+1} / {trends.length} · Свайп для просмотра</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Следующий график" disabled={safe>=trends.length-1} onPress={()=>move(safe+1)} style={{padding:10,opacity:safe>=trends.length-1?.35:1}}><MaterialCommunityIcons name="chevron-right" color={colors.textPrimary} size={24}/></TouchableOpacity></View>
 </View>;
}
