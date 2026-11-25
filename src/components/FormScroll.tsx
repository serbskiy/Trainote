import React,{createContext,forwardRef,useCallback,useContext,useEffect,useImperativeHandle,useRef} from 'react';
import {Keyboard,Platform,ScrollView,TextInput,type ScrollViewProps,type LayoutChangeEvent} from 'react-native';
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
   if(!focused||!Keyboard.isVisible())return;
   const keyboard=Keyboard.metrics();
   if(!keyboard)return;
   focused.measureInWindow((_x,y,_w,h)=>{
    if(TextInput.State.currentlyFocusedInput()!==focused||!Keyboard.isVisible()||h<=0)return;
    if(y+h>keyboard.screenY-16)inner.current?.scrollResponderScrollNativeHandleToKeyboard(focused,16,true);
   });
  },180);
 },[]);
 useEffect(()=>{
  const sub=Keyboard.addListener('keyboardDidShow',reveal);
  const hide=Keyboard.addListener('keyboardDidHide',()=>{if(timer.current)clearTimeout(timer.current);});
  return()=>{sub.remove();hide.remove();if(timer.current)clearTimeout(timer.current);};
 },[reveal]);
 return <FocusContext.Provider value={reveal}><ScrollView ref={inner} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} {...props}/></FocusContext.Provider>;
});
export function useErrorScroll(){
 const scroll=useRef<ScrollViewRef>(null),positions=useRef<Record<string,number>>({});
 const anchor=(key:string)=>(event:LayoutChangeEvent)=>{positions.current[key]=event.nativeEvent.layout.y;};
 const reveal=(key:string)=>{Keyboard.dismiss();const y=positions.current[key];if(y!==undefined)scroll.current?.scrollTo({y:Math.max(0,y-16),animated:true});};
 return {scroll,anchor,reveal};
}
