import React,{useState} from 'react';
import {View,ScrollView,TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {HelpContent} from '@/components/HelpButton';
import {useTour} from '@/components/GuidedTour';
import {HELP,type HelpId} from '@/utils/helpContent';
export default function HelpScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{start}=useTour();
 const [open,setOpen]=useState<HelpId|null>(null);
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h2" style={{flex:1,minWidth:0}}>Помощь</Text><Button title="Назад" size="sm" variant="ghost" onPress={()=>router.back()}/></View>
  <ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
   <Button title="Как пользоваться Trainote" onPress={start}/>
   <Text color="secondary" variant="caption">Повторите короткое интерактивное обучение или откройте нужную инструкцию.</Text>
   {(Object.keys(HELP) as HelpId[]).map(id=><View key={id} style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:12}}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open===id}} onPress={()=>setOpen(v=>v===id?null:id)} style={{flexDirection:'row',alignItems:'center',gap:8}}><Text weight="medium" style={{flex:1,minWidth:0}}>{HELP[id].title}</Text><MaterialCommunityIcons name={open===id?'chevron-up':'chevron-down'} size={24} color={colors.accent}/></TouchableOpacity>
    {open===id&&<HelpContent topic={id}/>}
   </View>)}
  </ScrollView>
 </SafeAreaView>;
}
