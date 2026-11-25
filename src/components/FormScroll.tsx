import React,{createContext,forwardRef,useCallback,useContext,useEffect,useImperativeHandle,useRef} from 'react';
import {Keyboard,Platform,ScrollView,TextInput,findNodeHandle,type ScrollViewProps,type LayoutChangeEvent} from 'react-native';
type ScrollViewRef=React.ComponentRef<typeof ScrollView>;
const FocusContext=createContext<()=>void>(()=>{});
export const useFormFocus=()=>useContext(FocusContext);
export const FormScroll=forwardRef<ScrollViewRef,ScrollViewProps>(function FormScroll(props,ref){
 const inner=useRef<ScrollViewRef>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useImperativeHandle(ref,()=>inner.current!,[]);
 const reveal=useCallback(()=>{
  if(Platform.OS==='web')return;
  if(timer.current)clearTimeout(timer.current);
  timer.current=setTimeout(()=>{
   const focused=TextInput.State.currentlyFocusedInput();
   const handle=focused?findNodeHandle(focused):null;
   if(typeof handle==='number')inner.current?.scrollResponderScrollNativeHandleToKeyboard(handle,24,true);
  },180);
 },[]);
 useEffect(()=>{
  const sub=Keyboard.addListener('keyboardDidShow',reveal);
  return()=>{sub.remove();if(timer.current)clearTimeout(timer.current);};
 },[reveal]);
 return <FocusContext.Provider value={reveal}><ScrollView ref={inner} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} {...props}/></FocusContext.Provider>;
});
export function useErrorScroll(){
 const scroll=useRef<ScrollViewRef>(null),positions=useRef<Record<string,number>>({});
 const anchor=(key:string)=>(event:LayoutChangeEvent)=>{positions.current[key]=event.nativeEvent.layout.y;};
 const reveal=(key:string)=>{Keyboard.dismiss();const y=positions.current[key];if(y!==undefined)scroll.current?.scrollTo({y:Math.max(0,y-16),animated:true});};
 return {scroll,anchor,reveal};
}
