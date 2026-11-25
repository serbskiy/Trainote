import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {View,StyleSheet,type ViewStyle,type StyleProp,ScrollView,AccessibilityInfo} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {usePathname,useRouter} from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
const KEY='trainote.tour.v1';
const STEPS=[
 {id:'workday',path:'/home',route:'/(tabs)/home',title:'Ваш рабочий день',body:'Здесь видно расписание, сколько занятий запланировано и сколько времени займёт работа.'},
 {id:'controls',path:'/home',route:'/(tabs)/home',title:'Уведомления и настройки',body:'Колокольчик открывает уведомления, шестерёнка — тему, импорт, помощь и настройки напоминаний.'},
 {id:'calendar',path:'/calendar',route:'/(tabs)/calendar',title:'Планируйте занятия',body:'Нажмите «+ Событие», чтобы добавить персональную, сплит, группу или личное дело. Выбирайте день или неделю.'},
 {id:'clients',path:'/clients',route:'/(tabs)/clients',title:'Ваши подопечные',body:'Добавляйте карточки и контакты, возвращайте клиентов из архива. Нажмите карточку для редактирования.'},
 {id:'journal',path:'/progress',route:'/(tabs)/progress',title:'История тренировок',body:'В дневнике можно импортировать заметки и просматривать историю упражнений. Аналитика ещё разрабатывается.'},
] as const;
type Rect={x:number;y:number;width:number;height:number};
type AnchorNode=React.ComponentRef<typeof View>;
type Context={register:(id:string,node:AnchorNode|null)=>void;start:()=>void};
const TourContext=createContext<Context|null>(null);
export function useTour(){const value=useContext(TourContext);if(!value)throw new Error('TourProvider missing');return value;}
export function TourAnchor({id,children,style}:{id:string;children:ReactNode;style?:StyleProp<ViewStyle>}){
 const {register}=useTour();
 const ref=useCallback((node:AnchorNode|null)=>{register(id,node);},[id,register]);
 return <View ref={ref} collapsable={false} style={style}>{children}</View>;
}
export function TourProvider({children}:{children:ReactNode}){
 const router=useRouter(),path=usePathname(),{colors}=useTheme(),insets=useSafeAreaInsets();
 const root=useRef<AnchorNode>(null),anchors=useRef(new Map<string,AnchorNode>()),offered=useRef(false);
 const [step,setStep]=useState(-1),[size,setSize]=useState({width:0,height:0});
 const [measured,setMeasured]=useState<{id:string;rect:Rect}|null>(null);
 const current=step>=0?STEPS[step]:undefined;
 const register=useCallback((id:string,node:AnchorNode|null)=>{if(node)anchors.current.set(id,node);else anchors.current.delete(id);},[]);
 const start=useCallback(()=>{offered.current=true;setStep(0);if(path!=='/home')router.navigate('/(tabs)/home');},[path,router]);
 useEffect(()=>{
  if(path!=='/home'||offered.current)return;
  offered.current=true;
  let active=true;
  void AsyncStorage.getItem(KEY).then(value=>{if(active&&value!=='done')setStep(s=>s<0?0:s);},()=>{});
  return()=>{active=false;};
 },[path]);
 const finish=()=>{setStep(-1);void AsyncStorage.setItem(KEY,'done').catch(()=>{});};
 const move=(next:number)=>{
  if(next>=STEPS.length){finish();return;}
  setStep(next);
  if(path!==STEPS[next].path)router.navigate(STEPS[next].route);
 };
 useEffect(()=>{
  if(!current||path!==current.path)return;
  let active=true;
  const measure=()=>{
   const node=anchors.current.get(current.id);
   if(!node||!root.current)return;
   root.current.measureInWindow((rx:number,ry:number)=>{
    if(!active)return;
    node.measureInWindow((x:number,y:number,width:number,height:number)=>{
     if(!active||width<=0||height<=0)return;
     const left=x-rx,top=y-ry;
     if(left< -4||top< -4||left+width>size.width+4||top+height>size.height+4)return;
     const rect={x:Math.max(0,left-4),y:Math.max(0,top-4),width:Math.min(size.width-Math.max(0,left-4),width+8),height:Math.min(size.height-Math.max(0,top-4),height+8)};
     setMeasured(old=>old?.id===current.id&&Object.keys(rect).every(k=>Math.abs(old.rect[k as keyof Rect]-rect[k as keyof Rect])<1)?old:{id:current.id,rect});
    });
   });
  };
  const timer=setInterval(measure,200);
  measure();
  return()=>{active=false;clearInterval(timer);};
 },[current,path,size.width,size.height]);
 useEffect(()=>{if(current)AccessibilityInfo.announceForAccessibility?.(current.title+'. '+current.body);},[current]);
 const value=useMemo(()=>({register,start}),[register,start]);
 const rect=current&&current.path===path&&measured?.id===current.id?measured.rect:null;
 const shade='rgba(0,0,0,0.76)';
 const cardAtTop=rect&&rect.y+rect.height/2>size.height*0.56;
 const available=rect?cardAtTop?rect.y-insets.top-20:size.height-insets.bottom-rect.y-rect.height-20:size.height-insets.top-insets.bottom-32;
 const cardHeight=Math.max(120,Math.min(available,320));
 return <TourContext.Provider value={value}>
  <View ref={root} collapsable={false} style={{flex:1}} onLayout={e=>setSize({width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height})}>
   <View style={{flex:1}} accessibilityElementsHidden={!!current} importantForAccessibility={current?'no-hide-descendants':'auto'}>{children}</View>
   {current&&<View style={[StyleSheet.absoluteFill,{zIndex:100,elevation:100}]} accessibilityViewIsModal onStartShouldSetResponder={()=>true}>
    {rect?<>
     <View pointerEvents="none" style={{position:'absolute',left:0,top:0,right:0,height:rect.y,backgroundColor:shade}}/>
     <View pointerEvents="none" style={{position:'absolute',left:0,top:rect.y,width:rect.x,height:rect.height,backgroundColor:shade}}/>
     <View pointerEvents="none" style={{position:'absolute',left:rect.x+rect.width,top:rect.y,right:0,height:rect.height,backgroundColor:shade}}/>
     <View pointerEvents="none" style={{position:'absolute',left:0,top:rect.y+rect.height,right:0,bottom:0,backgroundColor:shade}}/>
     <View pointerEvents="none" style={{position:'absolute',left:rect.x,top:rect.y,width:rect.width,height:rect.height,borderWidth:2,borderColor:colors.accent,borderRadius:14}}/>
    </>:<View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:shade}]}/>}
    <View style={{position:'absolute',left:16,right:16,maxWidth:520,alignSelf:'center',...(cardAtTop?{top:insets.top+12}:{bottom:insets.bottom+12}),maxHeight:cardHeight,backgroundColor:colors.surface,borderRadius:18,padding:12,gap:8}}>
     <ScrollView contentContainerStyle={{gap:6}}><Text color="accent" variant="caption">Шаг {step+1} из {STEPS.length}</Text><Text variant="h3">{current.title}</Text><Text>{current.body}</Text></ScrollView>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,justifyContent:'space-between'}}>
      <Button size="sm" variant="ghost" title="Пропустить" onPress={finish}/>
      {step>0&&<Button size="sm" variant="secondary" title="Назад" onPress={()=>move(step-1)}/>}
      <Button size="sm" title={step===STEPS.length-1?'Готово':'Далее'} onPress={()=>move(step+1)}/>
     </View>
    </View>
   </View>}
  </View>
 </TourContext.Provider>;
}
