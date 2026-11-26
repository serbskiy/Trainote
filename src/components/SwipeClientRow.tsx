import React,{useMemo,useState,type ReactNode} from 'react';
import {Animated,PanResponder,View} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
export function SwipeClientRow({children,onRight,onLeft,rightLabel}:{children:ReactNode;onRight:()=>void;onLeft:()=>void;rightLabel:string}){
 const {colors}=useTheme(),[x]=useState(()=>new Animated.Value(0));
 const leftOpacity=x.interpolate({inputRange:[0,20,90],outputRange:[0,0,1],extrapolate:'clamp'});
 const rightOpacity=x.interpolate({inputRange:[-90,-20,0],outputRange:[1,0,0],extrapolate:'clamp'});
 const responder=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponderCapture:(_,g)=>Math.abs(g.dx)>16&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,
  onPanResponderMove:(_,g)=>x.setValue(Math.max(-110,Math.min(110,g.dx))),
  onPanResponderRelease:(_,g)=>{Animated.spring(x,{toValue:0,useNativeDriver:false}).start();if(g.dx>80)onRight();else if(g.dx< -80)onLeft();},
  onPanResponderTerminate:()=>{Animated.spring(x,{toValue:0,useNativeDriver:false}).start();},
  onPanResponderTerminationRequest:()=>true,
 }),[x,onRight,onLeft]);
 return <View style={{marginBottom:16,borderRadius:20,overflow:'hidden',backgroundColor:colors.surface}}>
  <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{opacity:leftOpacity,position:'absolute',top:0,bottom:0,left:0,width:110,backgroundColor:colors.accent,justifyContent:'center',padding:12}}><Text color="inverse" weight="semibold">{rightLabel}</Text></Animated.View>
  <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{opacity:rightOpacity,position:'absolute',top:0,bottom:0,right:0,width:110,backgroundColor:colors.error,justifyContent:'center',alignItems:'flex-end',padding:12}}><Text color="inverse" weight="semibold">Удалить</Text></Animated.View>
  <Animated.View {...responder.panHandlers} style={{backgroundColor:colors.surface,borderRadius:20,transform:[{translateX:x}]}}>{children}</Animated.View>
 </View>;
}
