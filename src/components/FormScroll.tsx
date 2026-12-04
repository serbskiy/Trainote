import React,{createContext,forwardRef,useCallback,useContext,useEffect,useImperativeHandle,useRef} from 'react';
import {Keyboard,Platform,ScrollView,TextInput,type ScrollViewProps,type LayoutChangeEvent,type TextInputProps} from 'react-native';
type ScrollViewRef=React.ComponentRef<typeof ScrollView>;
const FocusContext=createContext<()=>void>(()=>{});
export const useFormFocus=()=>useContext(FocusContext);
// Use inside FormScroll so multiline editors participate in native keyboard reveal too.
export function FormTextInput(props:TextInputProps){
 const reveal=useFormFocus();
 return <TextInput {...props} onFocus={event=>{props.onFocus?.(event);reveal();}}/>;
}
export const FormScroll=forwardRef<ScrollViewRef,ScrollViewProps>(function FormScroll(props,ref){
 const inner=useRef<ScrollViewRef>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useImperativeHandle(ref,()=>inner.current!,[]);
 const focusedHere=useRef<ReturnType<typeof TextInput.State.currentlyFocusedInput>>(null);
 const reveal=useCallback(()=>{
  if(Platform.OS==='web')return;
  if(timer.current)clearTimeout(timer.current);
  timer.current=setTimeout(()=>{
   const focused=TextInput.State.currentlyFocusedInput();
   if(!focused||focused!==focusedHere.current||!Keyboard.isVisible())return;
   const keyboard=Keyboard.metrics();
   if(!keyboard)return;
   focused.measureInWindow((_x,y,_w,h)=>{
    if(TextInput.State.currentlyFocusedInput()!==focused||!Keyboard.isVisible()||h<=0)return;
    if(y+h>keyboard.screenY-16)inner.current?.scrollResponderScrollNativeHandleToKeyboard(focused,16,true);
   });
  },180);
 },[]);
 const focus=useCallback(()=>{if(Platform.OS==='web')return;focusedHere.current=TextInput.State.currentlyFocusedInput();reveal();},[reveal]);
 useEffect(()=>{
  const sub=Keyboard.addListener('keyboardDidShow',reveal);
  const hide=Keyboard.addListener('keyboardDidHide',()=>{if(timer.current)clearTimeout(timer.current);});
  return()=>{sub.remove();hide.remove();if(timer.current)clearTimeout(timer.current);};
 },[reveal]);
 return <FocusContext.Provider value={focus}><ScrollView ref={inner} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" {...props} style={[{flex:1},props.style]}/></FocusContext.Provider>;
});
export function useErrorScroll(){
 const scroll=useRef<ScrollViewRef>(null),positions=useRef<Record<string,number>>({});
 const pending=useRef<string|null>(null),timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 const cancel=useCallback(()=>{pending.current=null;for(const timer of timers.current)clearTimeout(timer);timers.current=[];},[]);
 const align=useCallback(()=>{
  const key=pending.current;if(key===null)return;
  const y=positions.current[key];
  if(y!==undefined&&Number.isFinite(y))scroll.current?.scrollTo({y:Math.max(0,y-16),animated:false});
 },[]);
 useEffect(()=>{
  const hide=Keyboard.addListener('keyboardDidHide',align);
  return()=>{hide.remove();cancel();};
 },[align,cancel]);
 const anchor=(key:string)=>(event:LayoutChangeEvent)=>{
  positions.current[key]=event.nativeEvent.layout.y;
  // Inline errors and collapsed/expanded sections can move the target after validation.
  if(pending.current===key)align();
 };
 const reveal=(key:string)=>{
  cancel();pending.current=key;Keyboard.dismiss();
  // React commits the inline message after the event handler. Re-read the
  // latest layout, rather than capturing an offset from the previous render.
  for(const delay of [32,140,350])timers.current.push(setTimeout(align,delay));
  timers.current.push(setTimeout(cancel,500));
 };
 return {scroll,anchor,reveal};
}
