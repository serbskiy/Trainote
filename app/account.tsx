import {FormScroll} from '@/components/FormScroll';
import React,{useEffect,useState,useRef} from 'react';
import {Keyboard,KeyboardAvoidingView,Platform,TouchableOpacity,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import type {Session} from '@supabase/supabase-js';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Input} from '@/components/Input';
import {Button} from '@/components/Button';
import {supabase,checkAuthConnection} from '@/auth/client';
import {nativeDeletionEnabled} from '@/auth/deletionFeature';
import {nativeDeletion} from '@/auth/nativeDeletion';
import {Alert} from '@/utils/platformAlert';
import {beginRecovery,finishRecovery} from '@/auth/recoveryState';
import {authMessage,validEmail,validOtp,validPassword} from '@/auth/validation';
type Mode='login'|'register'|'confirm'|'recover'|'recoverCode'|'newPassword';
// Prevent duplicate SDK mutations while an earlier request is still pending, even after navigation.
let pendingAuth=false;
export default function AccountScreen({standalone=false,recoveryRequired=false,onOpenWorkspace}:{standalone?:boolean;recoveryRequired?:boolean;onOpenWorkspace?:(session:Session)=>void}={}){
 const {colors}=useTheme(),router=useRouter();
 const [mode,setMode]=useState<Mode>(recoveryRequired?'newPassword':'login'),[session,setSession]=useState<Session|null>(null);
 const [recovering,setRecovering]=useState(recoveryRequired);
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[password,setPassword]=useState(''),[passwordConfirm,setPasswordConfirm]=useState(''),[code,setCode]=useState('');
 const [busy,setBusy]=useState(false),[ready,setReady]=useState(!supabase),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [stalled,setStalled]=useState(false),[diagnosing,setDiagnosing]=useState(false),[diagnostic,setDiagnostic]=useState('');
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{
  const client=supabase;if(!client)return;
  let initialized=false;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,s)=>{initialized=true;setSession(s);setReady(true);});
  const initTimer=setTimeout(()=>{if(!initialized){setReady(true);setError('Если сессия не загрузилась, проверьте связь с сервером.');}},15000);
  return()=>{clearTimeout(initTimer);subscription.unsubscribe();};
 },[]);
 function change(m:Mode){setMode(m);setError('');setNotice('');setPassword('');setPasswordConfirm('');setCode('');}
 async function diagnose(){
  if(diagnosing)return;setDiagnosing(true);setDiagnostic('');
  try{await checkAuthConnection();if(alive.current)setDiagnostic('API авторизации доступен из приложения.');}
  catch(e){if(alive.current)setDiagnostic(e instanceof Error&&/^Health HTTP \d+$/.test(e.message)?'API ответил: '+e.message.replace('Health ',''):'Приложение не получило ответ API. Проверьте Wi-Fi, разрешение локальной сети и запуск сервера.');}
  finally{if(alive.current)setDiagnosing(false);}
 }
 async function run(action:'submit'|'resend'|'logout'='submit'){
  const client=supabase;if(!client||busy)return;
  if(pendingAuth){setError('Предыдущий запрос ещё выполняется. Проверьте связь и перезапустите приложение, если он не завершится.');return;}
  setError('');setNotice('');
  const address=email.trim().toLowerCase();
  if(action!=='logout'&&mode!=='newPassword'&&!validEmail(address)){setError('Введите корректную электронную почту.');return;}
  if(action==='submit'&&(mode==='register'||mode==='newPassword')&&!validPassword(password)){setError('Пароль должен содержать от 8 до 72 символов.');return;}
  if(action==='submit'&&(mode==='newPassword'||mode==='register')&&password!==passwordConfirm){setError('Пароли не совпадают.');return;}
  if(action==='submit'&&mode==='newPassword'&&!session){setError('Сессия восстановления отсутствует. Запросите новый код.');return;}
  if(action==='submit'&&mode==='login'&&!password){setError('Введите пароль.');return;}
  if(action==='submit'&&(mode==='confirm'||mode==='recoverCode')&&!validOtp(code)){setError('Введите шесть цифр из письма.');return;}
  Keyboard.dismiss();pendingAuth=true;setBusy(true);setStalled(false);
  const watchdog=setTimeout(()=>{if(alive.current){setBusy(false);setStalled(true);setError('Сервер не ответил вовремя. Проверьте связь. Если запрос не завершится, перезапустите приложение. Не отправляйте регистрацию повторно, пока не проверите почту.');}},25000);
  try{
   if(action==='logout'){const {error:e}=await client.auth.signOut({scope:'local'});if(e)throw e;await finishRecovery();setRecovering(false);change('login');setEmail('');return;}
   if(action==='resend'){
    const {error:e}=mode==='recoverCode'?await client.auth.resetPasswordForEmail(address):await client.auth.resend({type:'signup',email:address});if(e)throw e;setNotice('Письмо запрошено повторно.');return;
   }
   if(mode==='register'){
    if(!name.trim()){setError('Введите имя.');return;}
    const {data,error:e}=await client.auth.signUp({email:address,password,options:{data:{display_name:name.trim()}}});if(e)throw e;
    change(data.session?'login':'confirm');if(!data.session)setNotice('Проверьте почту. В тестовой среде письмо находится в Mailpit.');
   }else if(mode==='login'){
    const {error:e}=await client.auth.signInWithPassword({email:address,password});if(e){if(e.code==='email_not_confirmed'){change('confirm');setNotice('Подтвердите почту или запросите новый код.');return;}throw e;}await finishRecovery();setRecovering(false);setPassword('');
   }else if(mode==='confirm'||mode==='recoverCode'){
    if(mode==='recoverCode'){await beginRecovery();setRecovering(true);}
    const {data,error:e}=await client.auth.verifyOtp({email:address,token:code,type:mode==='confirm'?'email':'recovery'});if(e)throw e;if(!data.session)throw Error('No session');
    change(mode==='recoverCode'?'newPassword':'login');
   }else if(mode==='recover'){
    const {error:e}=await client.auth.resetPasswordForEmail(address);if(e)throw e;change('recoverCode');setNotice('Если аккаунт существует, письмо будет отправлено.');
   }else{
    const {error:e}=await client.auth.updateUser({password});if(e)throw e;if(recovering){await finishRecovery();setRecovering(false);}change('login');setNotice('Пароль изменён.');
   }
  }catch(e){if(alive.current)setError(authMessage(e));}finally{clearTimeout(watchdog);pendingAuth=false;if(alive.current){setBusy(false);setStalled(false);}}
 }
 async function queueDeletion(){
  if(!alive.current||pendingAuth||busy)return;
  pendingAuth=true;setBusy(true);setError('');setNotice('');
  try{await nativeDeletion().queue();if(alive.current)setNotice('Запрос сохранён. Полностью закройте приложение и откройте снова для подтверждения. Аккаунт ещё не удалён.');}
  catch{if(alive.current)setError('Не удалось подготовить удаление. Проверьте аккаунт, связь и отсутствие незавершённого обслуживания.');}
  finally{pendingAuth=false;if(alive.current)setBusy(false);}
 }
 const signedIn=Boolean(session)&&!recovering&&mode!=='newPassword'&&mode!=='recoverCode';
 const headings:Record<Mode,string>={login:'Вход',register:'Создание аккаунта',confirm:'Подтверждение почты',recover:'Восстановление пароля',recoverCode:'Код восстановления',newPassword:'Новый пароль'};
 const codeMode=mode==='confirm'||mode==='recoverCode';
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom','left','right']}>
  {!standalone?<View style={{paddingHorizontal:16,paddingTop:4,paddingBottom:4,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:colors.border}}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Назад" accessibilityState={{disabled:busy}} disabled={busy} onPress={()=>router.canGoBack()?router.back():router.replace('/settings')} style={{flexDirection:'row',alignItems:'center',gap:4,minHeight:44,paddingRight:12,opacity:busy?0.5:1}}><MaterialCommunityIcons name="chevron-left" size={26} color={colors.accent}/><Text color="accent" weight="medium">Назад</Text></TouchableOpacity>
  </View>:null}
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
  <FormScroll style={{flex:1}} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} contentContainerStyle={{padding:20,paddingBottom:36,gap:12,width:'100%',maxWidth:520,alignSelf:'center',flexGrow:1}}>
   <View style={{alignItems:'center',gap:8,paddingVertical:8}}><View style={{backgroundColor:colors.accent,borderRadius:18,padding:14}}><MaterialCommunityIcons name="dumbbell" size={34} color={colors.textInverse}/></View><Text variant="h1">Trainote</Text><Text color="secondary">Аккаунт тренера</Text></View>
   <View style={{padding:20,borderRadius:20,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,gap:14}}>
    {!supabase?<><Text variant="h3">Сервер не настроен</Text><Text color="secondary">Укажите адрес и публичный ключ в локальной конфигурации. Планер продолжает работать без аккаунта.</Text></>:!ready?<Text>Загрузка сессии…</Text>:signedIn?<><Text variant="h2">Аккаунт</Text><Text>{session?.user.email??'Электронная почта подтверждена'}</Text><Text color="secondary">Вход выполнен. Рабочее пространство аккаунта хранится отдельно на этом устройстве. Синхронизация ещё не подключена.</Text>{standalone&&session&&onOpenWorkspace?<Button title="Открыть планер" disabled={busy||stalled} onPress={()=>onOpenWorkspace(session)}/>:null}<Button title="Изменить пароль" variant="secondary" disabled={busy||stalled} onPress={()=>change('newPassword')}/>{!standalone?<Button title="Перенос и резервные копии" variant="secondary" disabled={busy} onPress={()=>router.push('/backup')}/>:null}<Button title="Выйти из аккаунта" variant="secondary" loading={busy} disabled={stalled} onPress={()=>void run('logout')}/>{nativeDeletionEnabled&&!standalone?<Button title="Удалить тестовый аккаунт" variant="danger" disabled={busy||stalled} onPress={()=>Alert.alert('Подготовить удаление?','Сначала сохраните нужные данные. Удаление потребует перезапуска и повторного ввода пароля.',[{text:'Отмена',style:'cancel'},{text:'Продолжить',style:'destructive',onPress:()=>void queueDeletion()}])}/>:null}</>:<>
     <Text variant="h2">{headings[mode]}</Text>
     {mode==='register'?<Input label="Имя" value={name} onChangeText={setName} disabled={busy}/>:null}
     {mode!=='newPassword'?<Input label="Электронная почта" placeholder="trainer@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} disabled={busy||stalled}/>:null}
     {mode==='login'||mode==='register'||mode==='newPassword'?<Input label={mode==='newPassword'?'Новый пароль':'Пароль'} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} disabled={busy}/>:null}
     {mode==='register'||mode==='newPassword'?<Input label="Повторите пароль" value={passwordConfirm} onChangeText={setPasswordConfirm} secureTextEntry autoCapitalize="none" autoCorrect={false} disabled={busy||stalled}/>:null}
     {codeMode?<Input label="Код из письма" placeholder="000000" value={code} onChangeText={v=>setCode(v.replace(/\D/g,'').slice(0,6))} keyboardType="number-pad" disabled={busy}/>:null}
     <Button title={mode==='login'?'Войти':mode==='register'?'Зарегистрироваться':mode==='recover'?'Отправить код':mode==='newPassword'?'Сохранить пароль':'Подтвердить код'} loading={busy} disabled={stalled} onPress={()=>void run()}/>
     {codeMode?<Button title="Отправить код повторно" variant="outline" disabled={busy||stalled} onPress={()=>void run('resend')}/>:null}
     {mode==='login'?<><Button title="Создать аккаунт" variant="secondary" disabled={busy} onPress={()=>change('register')}/><Button title="Забыли пароль?" variant="ghost" disabled={busy} onPress={()=>change('recover')}/><Button title="Уже есть код подтверждения" variant="ghost" disabled={busy} onPress={()=>change('confirm')}/></>:mode==='newPassword'?<Button title={recovering?'Отменить восстановление и выйти':'Отмена'} variant="ghost" disabled={busy||stalled} onPress={()=>recovering?void run('logout'):change('login')}/>:<Button title="Вернуться ко входу" variant="ghost" disabled={busy||stalled} onPress={()=>recovering?void run('logout'):change('login')}/>}
    </>}
    {error?<Text color="error">{error}</Text>:null}{notice?<Text color="secondary">{notice}</Text>:null}
   </View>
   {supabase?<><Button title="Проверить связь с сервером" variant="outline" loading={diagnosing} onPress={()=>void diagnose()}/>{diagnostic?<Text color="secondary">{diagnostic}</Text>:null}</>:null}
   <Text color="secondary" variant="caption">Тестовый этап. Существующая старая база сохранена отдельно. Для переноса используйте свою резервную копию и пустое рабочее пространство. Автоматическая синхронизация ещё не включена. Используйте вымышленные данные.</Text>
  </FormScroll>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
