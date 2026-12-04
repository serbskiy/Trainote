import React from 'react';
import {View,ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {HelpButton} from '@/components/HelpButton';
import {Button} from '@/components/Button';
export default function ImportDataScreen(){
 const {colors,spacing}=useTheme(),router=useRouter();
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h2" style={{flex:1,minWidth:0}}>Импорт данных</Text><HelpButton topic="sources"/><Button variant="ghost" size="sm" title="Назад" onPress={()=>router.back()}/></View>
  <ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
   <Text color="secondary">Выберите источник. Проверьте распознанные записи перед сохранением.</Text>
   <View style={{backgroundColor:colors.surface,borderRadius:16,padding:16,gap:12}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}><MaterialCommunityIcons name="note-text-outline" size={28} color={colors.accent}/><Text variant="h4">Из текста</Text></View>
    <Text color="secondary">Тренировочные заметки с датами и упражнениями: вставка текста или TXT/MD. Исходные записи сохраняются.</Text>
    <Button title="Вставить заметку" onPress={()=>router.push({pathname:'/training-notes',params:{mode:'import'}})}/>
   </View>
   <View style={{backgroundColor:colors.surface,borderRadius:16,padding:16,gap:12}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}><MaterialCommunityIcons name="file-table-outline" size={28} color={colors.success}/><Text variant="h4">Из таблицы</Text></View>
    <Text color="secondary">Ссылка Google Таблиц, Excel XLSX, CSV/TSV/TXT, календарь ICS или скопированные ячейки. Определение знакомой структуры автоматически.</Text>
    <Button title="Импортировать таблицу" onPress={()=>router.push('/import-table')}/>
   </View>
  </ScrollView>
 </SafeAreaView>;
}
