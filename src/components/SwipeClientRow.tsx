import React,{useMemo,useRef,type ReactNode} from 'react';
import {Animated,PanResponder,View} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
export function SwipeClientRow({children,onRight,onLeft,rightLabel}:{children:ReactNode;onRight:()=>void;onLeft:()=>void;rightLabel:string}){
 const {colors}=useTheme(),x=useRef(new Animated.Value(0)).current;
 const callbacks=useRef({onRight,onLeft});callbacks.current={onRight,onLeft};
 const responder=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponderCapture:(_,g)=>Math.abs(g.dx)>16&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,
  onPanResponderMove:(_,g)=>x.setValue(Math.max(-110,Math.min(110,g.dx))),
  onPanResponderRelease:(_,g)=>{Animated.spring(x,{toValue:0,useNativeDriver:false}).start();if(g.dx>80)callbacks.current.onRight();else if(g.dx< -80)callbacks.current.onLeft();},
  onPanResponderTerminate:()=>{Animated.spring(x,{toValue:0,useNativeDriver:false}).start();},
  onPanResponderTerminationRequest:()=>true,
 }),[x]);
 return <View style={{marginBottom:16,borderRadius:20,overflow:'hidden',backgroundColor:colors.surface}}>
  <View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,width:110,backgroundColor:colors.accent,justifyContent:'center',padding:12}}><Text color="inverse" weight="semibold">{rightLabel}</Text></View>
  <View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,right:0,width:110,backgroundColor:colors.error,justifyContent:'center',alignItems:'flex-end',padding:12}}><Text color="inverse" weight="semibold">Удалить</Text></View>
  <Animated.View {...responder.panHandlers} style={{transform:[{translateX:x}]}}>{children}</Animated.View>
 </View>;
}
