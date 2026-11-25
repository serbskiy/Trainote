import React,{useEffect,useState} from 'react';
import {AppState,Platform,ScrollView,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import type {Session} from '@supabase/supabase-js';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Input} from '@/components/Input';
import {Button} from '@/components/Button';
import {supabase} from '@/auth/client';
import {authMessage,validEmail,validOtp,validPassword} from '@/auth/validation';
type Mode='login'|'register'|'confirm'|'recover'|'recoverCode'|'newPassword';
export default function AccountScreen(){
 const {colors}=useTheme(),router=useRouter();
 const [mode,setMode]=useState<Mode>('login'),[session,setSession]=useState<Session|null>(null);
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[password,setPassword]=useState(''),[code,setCode]=useState('');
 const [busy,setBusy]=useState(false),[ready,setReady]=useState(!supabase),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  const client=supabase;if(!client)return;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,s)=>{setSession(s);setReady(true);});
  const app=Platform.OS==='web'?null:AppState.addEventListener('change',state=>{if(state==='active')client.auth.startAutoRefresh();else client.auth.stopAutoRefresh();});
  return()=>{subscription.unsubscribe();app?.remove();};
 },[]);
 function change(m:Mode){setMode(m);setError('');setNotice('');setPassword('');setCode('');}
 async function run(action:'submit'|'resend'|'logout'='submit'){
  const client=supabase;if(!client||busy)return;
  setError('');setNotice('');
  const address=email.trim().toLowerCase();
  if(action!=='logout'&&mode!=='newPassword'&&!validEmail(address)){setError('Введите корректную электронную почту.');return;}
  if(action==='submit'&&(mode==='register'||mode==='newPassword')&&!validPassword(password)){setError('Пароль должен содержать от 8 до 72 символов.');return;}
  if(action==='submit'&&mode==='login'&&!password){setError('Введите пароль.');return;}
  if(action==='submit'&&(mode==='confirm'||mode==='recoverCode')&&!validOtp(code)){setError('Введите шесть цифр из письма.');return;}
  setBusy(true);
  try{
   if(action==='logout'){const {error:e}=await client.auth.signOut({scope:'local'});if(e)throw e;change('login');setEmail('');return;}
   if(action==='resend'){
    const {error:e}=mode==='recoverCode'?await client.auth.resetPasswordForEmail(address):await client.auth.resend({type:'signup',email:address});if(e)throw e;setNotice('Письмо запрошено повторно.');return;
   }
   if(mode==='register'){
    if(!name.trim()){setError('Введите имя.');return;}
    const {data,error:e}=await client.auth.signUp({email:address,password,options:{data:{display_name:name.trim()}}});if(e)throw e;
    change(data.session?'login':'confirm');if(!data.session)setNotice('Проверьте почту. В тестовой среде письмо находится в Mailpit.');
   }else if(mode==='login'){
    const {error:e}=await client.auth.signInWithPassword({email:address,password});if(e){if(e.code==='email_not_confirmed'){change('confirm');setNotice('Подтвердите почту или запросите новый код.');return;}throw e;}setPassword('');
   }else if(mode==='confirm'||mode==='recoverCode'){
    const {data,error:e}=await client.auth.verifyOtp({email:address,token:code,type:mode==='confirm'?'email':'recovery'});if(e)throw e;if(!data.session)throw Error('No session');
    change(mode==='recoverCode'?'newPassword':'login');
   }else if(mode==='recover'){
    const {error:e}=await client.auth.resetPasswordForEmail(address);if(e)throw e;change('recoverCode');setNotice('Если аккаунт существует, письмо будет отправлено.');
   }else{
    const {error:e}=await client.auth.updateUser({password});if(e)throw e;change('login');setNotice('Пароль изменён.');
   }
  }catch(e){setError(authMessage(e));}finally{setBusy(false);}
 }
 const signedIn=Boolean(session)&&mode!=='newPassword'&&mode!=='recoverCode';
 const headings:Record<Mode,string>={login:'Вход',register:'Создание аккаунта',confirm:'Подтверждение почты',recover:'Восстановление пароля',recoverCode:'Код восстановления',newPassword:'Новый пароль'};
 const codeMode=mode==='confirm'||mode==='recoverCode';
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom','left','right']}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,gap:16,width:'100%',maxWidth:520,alignSelf:'center'}}>
   <Button title="Назад" variant="ghost" onPress={()=>router.canGoBack()?router.back():router.replace('/settings')} disabled={busy}/>
   <View style={{alignItems:'center',gap:8,paddingVertical:16}}><View style={{backgroundColor:colors.accent,borderRadius:18,padding:14}}><MaterialCommunityIcons name="dumbbell" size={34} color={colors.textInverse}/></View><Text variant="h1">Trainote</Text><Text color="secondary">Аккаунт тренера</Text></View>
   <View style={{padding:20,borderRadius:20,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,gap:14}}>
    {!supabase?<><Text variant="h3">Сервер не настроен</Text><Text color="secondary">Укажите адрес и публичный ключ в локальной конфигурации. Планер продолжает работать без аккаунта.</Text></>:!ready?<Text>Загрузка сессии…</Text>:signedIn?<><Text variant="h2">Аккаунт</Text><Text>{session?.user.email??'Электронная почта подтверждена'}</Text><Text color="secondary">Вход выполнен. Данные планера пока хранятся в прежней локальной базе и не связаны с аккаунтом.</Text><Button title="Выйти из аккаунта" variant="secondary" loading={busy} onPress={()=>void run('logout')}/></>:<>
     <Text variant="h2">{headings[mode]}</Text>
     {mode==='register'?<Input label="Имя" value={name} onChangeText={setName} disabled={busy}/>:null}
     {mode!=='newPassword'?<Input label="Электронная почта" placeholder="trainer@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} disabled={busy||codeMode}/>:null}
     {mode==='login'||mode==='register'||mode==='newPassword'?<Input label={mode==='newPassword'?'Новый пароль':'Пароль'} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} disabled={busy}/>:null}
     {codeMode?<Input label="Код из письма" placeholder="000000" value={code} onChangeText={v=>setCode(v.replace(/\D/g,'').slice(0,6))} keyboardType="number-pad" disabled={busy}/>:null}
     <Button title={mode==='login'?'Войти':mode==='register'?'Зарегистрироваться':mode==='recover'?'Отправить код':mode==='newPassword'?'Сохранить пароль':'Подтвердить код'} loading={busy} onPress={()=>void run()}/>
     {codeMode?<Button title="Отправить код повторно" variant="outline" disabled={busy} onPress={()=>void run('resend')}/>:null}
     {mode==='login'?<><Button title="Создать аккаунт" variant="secondary" disabled={busy} onPress={()=>change('register')}/><Button title="Забыли пароль?" variant="ghost" disabled={busy} onPress={()=>change('recover')}/><Button title="Уже есть код подтверждения" variant="ghost" disabled={busy} onPress={()=>change('confirm')}/></>:mode==='newPassword'?null:<Button title="Вернуться ко входу" variant="ghost" disabled={busy} onPress={()=>change('login')}/>}
    </>}
    {error?<Text color="error">{error}</Text>:null}{notice?<Text color="secondary">{notice}</Text>:null}
   </View>
   <Text color="secondary" variant="caption">Тестовый этап авторизации. Синхронизация и разделение локальных рабочих пространств ещё не включены. Используйте вымышленные данные.</Text>
  </ScrollView>
 </SafeAreaView>;
}
