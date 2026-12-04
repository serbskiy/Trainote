import React,{useCallback,useState} from 'react';
import {View,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useFocusEffect} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {FormScroll} from '@/components/FormScroll';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {ExercisePicker} from '@/components/ExercisePicker';
import {getCustomExercises} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
export default function ExerciseCatalogue(){
 const {colors,spacing}=useTheme(),router=useRouter();
 const [custom,setCustom]=useState<CatalogExercise[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useFocusEffect(useCallback(()=>{let active=true;void getCustomExercises().then(v=>{if(active){setCustom(v);setError('');}},()=>{if(active)setError('Не удалось загрузить свои упражнения');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]));
 const close=()=>router.canGoBack()?router.back():router.replace('/settings');
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:12}}>
 <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h2" style={{flex:1}}>Упражнения</Text><Button title="Назад" variant="ghost" size="sm" onPress={close}/></View>
 <Text color="secondary">Управляйте своими упражнениями и синонимами без создания тренировки. Исторические записи сохраняются при переименовании и удалении.</Text>
 {loading?<Text color="secondary">Загрузка…</Text>:error?<Text color="error">{error}</Text>:<ExercisePicker custom={custom} onCustomChange={setCustom} onClose={close}/>}
 </FormScroll></KeyboardAvoidingView></SafeAreaView>;
}
