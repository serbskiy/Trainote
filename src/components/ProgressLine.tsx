import React,{useState} from 'react';
import {View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '@/hooks/useTheme';
export function ProgressLine({points,color}:{points:{date:string;value:number}[];color?:string}){
 const {colors}=useTheme(),[width,setWidth]=useState(0);
 if(!points.length)return <Text color="secondary">Нет сопоставимых записей за период.</Text>;
 const values=points.map(p=>p.value),min=Math.min(...values),max=Math.max(...values),span=max-min||1;
 const start=Date.parse(points[0].date),end=Date.parse(points.at(-1)!.date),w=Math.max(0,width-16),h=126;
 const coords=points.map(p=>({x:8+(end===start?w/2:(Date.parse(p.date)-start)/(end-start)*w),y:8+(max===min?h/2:(max-p.value)/span*h)}));
 return <View style={{gap:4}} accessibilityLabel={'График: '+points[0].value+' — '+points.at(-1)!.value}>
 <View style={{flexDirection:'row',gap:6}}><View style={{width:42,justifyContent:'space-between',height:142}}><Text variant="caption" color="secondary">{max}</Text><Text variant="caption" color="secondary">{min===max?'':min}</Text></View>
 <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={{flex:1,height:142,overflow:'hidden'}}>{[8,71,134].map(y=><View key={y} style={{position:'absolute',top:y,left:0,right:0,height:1,backgroundColor:colors.border}}/>)}
 {width>0?coords.slice(1).map((b,i)=>{const a=coords[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);return <View key={i} style={{position:'absolute',left:(a.x+b.x-len)/2,top:(a.y+b.y-3)/2,width:len,height:3,backgroundColor:color??colors.accent,borderRadius:2,transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>;}):null}
 {width>0?coords.map((p,i)=><View key={i} style={{position:'absolute',left:p.x-3,top:p.y-3,width:6,height:6,borderRadius:3,backgroundColor:color??colors.accent}}/>):null}
 </View></View><View style={{flexDirection:'row',justifyContent:'space-between'}}><Text variant="caption" color="secondary">{points[0].date.slice(5).split('-').reverse().join('.')}</Text><Text variant="caption" color="secondary">{points.length>1?points.at(-1)!.date.slice(5).split('-').reverse().join('.'):''}</Text></View>
 </View>;
}
