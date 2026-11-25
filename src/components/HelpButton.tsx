import React,{useState} from 'react';
import {Modal,View,ScrollView,TouchableOpacity,Keyboard} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {HELP,type HelpId} from '@/utils/helpContent';
export function HelpContent({topic}:{topic:HelpId}){
 const entry=HELP[topic];
 return <View style={{gap:12}}>
  <Text variant="h3">{entry.title}</Text>
  {entry.steps.map((step,i)=><View key={i} style={{flexDirection:'row',gap:10,alignItems:'flex-start'}}><Text weight="semibold" color="accent">{i+1}.</Text><Text style={{flex:1,minWidth:0}}>{step}</Text></View>)}
  {'note' in entry&&<Text color="warning" variant="bodySmall">{entry.note}</Text>}
 </View>;
}
export function HelpButton({topic}:{topic:HelpId}){
 const {colors,spacing}=useTheme(),[open,setOpen]=useState(false);
 return <>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Помощь: '+HELP[topic].title} onPress={()=>{Keyboard.dismiss();setOpen(true);}} style={{minWidth:40,minHeight:44,justifyContent:'center',alignItems:'center'}}>
   <MaterialCommunityIcons name="help-circle-outline" size={24} color={colors.accent}/>
  </TouchableOpacity>
  <Modal visible={open} transparent animationType="fade" onRequestClose={()=>setOpen(false)}>
   <SafeAreaView style={{flex:1,justifyContent:'center',padding:spacing.md,backgroundColor:'rgba(0,0,0,0.65)'}}>
    <View accessibilityViewIsModal style={{backgroundColor:colors.surface,borderRadius:20,padding:spacing.md,maxHeight:'90%',gap:12}}>
     <ScrollView contentContainerStyle={{paddingBottom:8}}><HelpContent topic={topic}/></ScrollView>
     <Button title="Понятно" onPress={()=>setOpen(false)}/>
    </View>
   </SafeAreaView>
  </Modal>
 </>;
}
