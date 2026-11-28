import {FormScroll,useErrorScroll} from '@/components/FormScroll';
import React, { useCallback,useState } from 'react';
import { View, FlatList, StyleSheet, Modal, KeyboardAvoidingView, Platform, TouchableOpacity, Linking,useWindowDimensions } from 'react-native';
import {Alert} from '@/utils/platformAlert';
import { SafeAreaProvider,SafeAreaView } from 'react-native-safe-area-context';
import { isTelegramUsername, normalizeTelegram } from '@/utils/contacts';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import type { Client } from '@/db/database';
import { useClients } from '@/hooks/useClients';
import { HelpButton } from '@/components/HelpButton';
import { useFocusEffect,useRouter } from 'expo-router';
import { TourAnchor } from '@/components/GuidedTour';
import { SwipeClientRow } from '@/components/SwipeClientRow';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {getTrainingBlocks,type TrainingBlock} from '@/db/blocks';
import {localDateKey} from '@/utils/calendarDate';

const EmptyState: React.FC = () => {
  const { spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingTop: spacing['3xl'] }}>
      <Text variant="body" color="tertiary">Подопечных пока нет</Text>
      <Text variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
        Нажмите «+ Добавить», чтобы создать первого
      </Text>
    </View>
  );
};

const AVATAR_COLORS = ['#5A8A8A', '#C4A35A', '#B86A6A', '#6A9C6A', '#A8C8C8', '#7AB8B8', '#D4B87A', '#D08A8A', '#8AC08A', '#9AD0D0'];

type ClientForm = Pick<Client, 'name' | 'phone' | 'telegram' | 'email' | 'goal' | 'notes' | 'avatarColor' | 'trainingFormat'>;

const ClientModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: ClientForm) => Promise<void>;
  initialData?: Client | null;
  isEditing: boolean;
  onDelete?: () => Promise<boolean>;
}> = ({ visible, onClose, onSubmit, initialData, isEditing, onDelete }) => {
  const { colors, spacing } = useTheme();
  const styles = makeStyles(colors);
  const {scroll,anchor,reveal}=useErrorScroll();
  const [trainingFormat,setTrainingFormat]=useState<Client['trainingFormat']>(initialData?.trainingFormat??'unspecified');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [telegram, setTelegram] = useState(initialData?.telegram || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [goal, setGoal] = useState(initialData?.goal || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [avatarColor, setAvatarColor] = useState(initialData?.avatarColor || AVATAR_COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Имя обязательно';
    if (telegram.trim() && !isTelegramUsername(normalizeTelegram(telegram))) newErrors.telegram = 'Введите имя пользователя Telegram, например @trainer';
    if (!isEditing && (!trainingFormat || trainingFormat==='unspecified')) newErrors.trainingFormat='Выберите формат занятий';
    setErrors(newErrors);
    const first=['name','trainingFormat','telegram'].find(k=>newErrors[k]);if(first)reveal(first);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        telegram: normalizeTelegram(telegram),
        email: email.trim(),
        goal: goal.trim(),
        notes: notes.trim(),
        avatarColor,
        trainingFormat,
      });
      onClose();
    } catch (e) {
      Alert.alert('Ошибка сохранения', e instanceof Error ? e.message : 'Неизвестная ошибка');
    } finally { setSaving(false); }
  };

  const confirmDelete = () => {
    if (!onDelete || saving) return;
    Alert.alert('Удалить подопечного навсегда?', 'Карточка, история тренировок, блоки и индивидуальные занятия без других участников будут удалены. Общие занятия останутся, а сплит с одним оставшимся участником станет персональным. Восстановить удалённое нельзя.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: async () => {
        setSaving(true);
        try { if (await onDelete()) onClose(); else Alert.alert('Подопечный не найден'); }
        catch (e) { Alert.alert('Ошибка удаления', e instanceof Error ? e.message : 'Не удалось удалить'); }
        finally { setSaving(false); }
      } },
    ]);
  };

  const renderColorOption = (color: string) => (
    <TouchableOpacity
      key={color}
      onPress={() => setAvatarColor(color)}
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: color,
        borderWidth: avatarColor === color ? 3 : 0,
        borderColor: colors.textPrimary,
        marginRight: spacing.sm,
      }}
    />
  );

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" statusBarTranslucent={false} onRequestClose={()=>{if(!saving)onClose();}}>
      <SafeAreaProvider style={{flex:1,backgroundColor:colors.background}}><SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <View style={styles.modalHeader}>
            <Text variant="h3" style={styles.modalTitle}>
              {isEditing ? 'Редактировать клиента' : 'Новый подопечный'}
            </Text>
            <Button variant="ghost" size="sm" title="Отмена" disabled={saving} onPress={onClose} />
          </View>
          <FormScroll ref={scroll} style={{flex:1}} contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View onLayout={anchor('name')}><Input
              label="Имя *"
              value={name}
              onChangeText={setName}
              placeholder="Иван Иванов"
              error={errors.name}
              autoCapitalize="words"
            /></View>
            <View onLayout={anchor('trainingFormat')} style={{gap:8}}><Text variant="label">Формат занятий *</Text><View style={{flexDirection:'row',gap:8}}>{(['offline','online'] as const).map(format=><Button key={format} title={format==='online'?'Онлайн':'Офлайн'} variant={trainingFormat===format?'primary':'secondary'} size="sm" onPress={()=>setTrainingFormat(format)}/>)}</View>{errors.trainingFormat?<Text color="error">{errors.trainingFormat}</Text>:null}</View>
            <Input
              label="Телефон"
              value={phone}
              onChangeText={setPhone}
              placeholder="+7 (999) 123-45-67"
              keyboardType="phone-pad"
              error={errors.phone}
            />
            <View onLayout={anchor('telegram')}><Input
              label="Telegram"
              value={telegram}
              onChangeText={setTelegram}
              placeholder="@username"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.telegram}
            /></View>
            {initialData?.telegram && isTelegramUsername(initialData.telegram) ? (
              <Button variant="outline" size="sm" title="Открыть Telegram" onPress={() => {
                void Linking.openURL('https://t.me/' + initialData.telegram).catch(() => Alert.alert('Не удалось открыть Telegram'));
              }} />
            ) : null}
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="ivan@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Цель"
              value={goal}
              onChangeText={setGoal}
              placeholder="Набор массы, похудение, марафон..."
              autoCapitalize="sentences"
            />
            <Input
              label="Заметки"
              value={notes}
              onChangeText={setNotes}
              placeholder="Травмы, предпочтения, особенности..."
              autoCapitalize="sentences"
            />
            <View style={styles.colorSection}>
              <Text variant="label" style={styles.colorLabel}>Цвет аватара</Text>
              <View style={styles.colorPicker}>
                {AVATAR_COLORS.map(renderColorOption)}
              </View>
            </View>
            {isEditing && onDelete && <Button title="Удалить навсегда" variant="danger" disabled={saving} onPress={confirmDelete} />}
          </FormScroll>
          <View style={styles.modalFooter}>
            <Button variant="secondary" title="Отмена" onPress={onClose} />
            <Button variant="primary" loading={saving} title={isEditing ? 'Сохранить' : 'Создать'} onPress={handleSubmit} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  );
};

const makeStyles = (colors: ReturnType<typeof useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    width:'100%',maxWidth:1100,alignSelf:'center',
  },
  header: {
    marginBottom: 16,
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  list: {
    paddingBottom: 48,
  },
  card: {
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    marginLeft: 12,
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: colors.textPrimary,
  },
  goal: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    flex: 1,
    minWidth: 0,
    color: colors.textPrimary,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
  },
  modalContent: {
    padding: 20,
    gap: 16,
  },
  colorSection: {
    marginTop: 8,
  },
  colorLabel: {
    marginBottom: 12,
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    padding: 20,
    paddingBottom: 12,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
});

const ClientsScreen: React.FC = () => {
  const { spacing, colors } = useTheme();
  const router=useRouter();
  const styles = makeStyles(colors);
  const { clients, archivedClients, loading, error, refresh, addClient, editClient, archiveClient, deleteClient } = useClients();
  const [blockState,setBlockState]=useState<{rows:TrainingBlock[];error:boolean}|null>(null);
  useFocusEffect(useCallback(()=>{let active=true;const refreshBlocks=()=>{void getTrainingBlocks().then(rows=>{if(active)setBlockState({rows,error:false});},()=>{if(active)setBlockState({rows:[],error:true});});};refreshBlocks();const timer=setInterval(refreshBlocks,60000);return()=>{active=false;clearInterval(timer);};},[]));
  const today=localDateKey(new Date());
  const [showArchive, setShowArchive] = useState(false);
  const [query,setQuery]=useState('');
  const {width}=useWindowDimensions();
  const allVisible=showArchive?archivedClients:clients;
  const filtered=allVisible.filter(c=>c.name.toLocaleLowerCase('ru-RU').includes(query.trim().toLocaleLowerCase('ru-RU')));
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);


  const handleAddClient = () => {
    setShowArchive(false);
    setEditingClient(null);
    setModalVisible(true);
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    setModalVisible(true);
  };

  const handleSubmit = async (data: ClientForm) => {
    if (editingClient) {
      if (!(await editClient(editingClient.id, data))) throw new Error('Подопечный не найден');
    } else {
      await addClient({ ...data, archived: 0, status: 'active' });
      setQuery('');
    }
  };

  const handleArchive = (id: string) => {
    Alert.alert('Архивировать подопечного?', 'История сохранится.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Архивировать', onPress: async () => {
        try { await archiveClient(id, true); }
        catch { Alert.alert('Ошибка архивирования'); }
      }},
    ]);
  };

  const handleRestore = async (id: string) => {
    try { if (!(await archiveClient(id, false))) Alert.alert('Подопечный не найден'); }
    catch { Alert.alert('Ошибка восстановления'); }
  };

  const handleDelete = (item:Client) => Alert.alert('Удалить '+item.name+' навсегда?', 'Карточка, история и блоки будут удалены. Это действие необратимо.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:async()=>{try{await deleteClient(item.id);}catch{Alert.alert('Ошибка удаления');}}}]);
  const handlePin=async(item:Client)=>{try{await editClient(item.id,{pinned:item.pinned?0:1});}catch{Alert.alert('Не удалось изменить закрепление');}};
  const renderClientItem = ({ item }: { item: Client }) => {
    const activeBlocks=blockState?.rows.filter(b=>b.client_id===item.id&&!b.closed&&b.start_date<=today&&(!b.end_date||b.end_date>=today))??[];
    return (
    <SwipeClientRow rightLabel={item.archived?'Вернуть':'Архив'} onRight={()=>item.archived?void handleRestore(item.id):handleArchive(item.id)} onLeft={()=>handleDelete(item)}><View style={styles.card}><TouchableOpacity
      onPress={() => handleEditClient(item)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Редактировать ${item.name}`}
    >
      <View style={styles.row}>
        <Avatar name={item.name} size="md" color={item.avatarColor} />
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginVertical:4}}><Badge variant={item.trainingFormat==='online'?'accent':item.trainingFormat==='offline'?'success':'default'}>{item.trainingFormat==='online'?'Онлайн':item.trainingFormat==='offline'?'Офлайн':'Формат не указан'}</Badge>{item.pinned?<Badge>Закреплён</Badge>:null}</View>
          <Text style={styles.goal} numberOfLines={1}>{item.goal || 'Цель не указана'}</Text>
          {!item.archived?<Text variant="bodySmall" weight={activeBlocks.length?'semibold':'regular'} color={activeBlocks.length?'accent':'secondary'}>{!blockState?'Блоки: загрузка…':blockState.error?'Блоки недоступны':activeBlocks.length?'Осталось '+activeBlocks.reduce((n,b)=>n+Math.max(0,b.total-b.used),0)+' из '+activeBlocks.reduce((n,b)=>n+b.total,0)+' занятий':'Нет активного блока'}</Text>:null}
          {item.telegram ? <Text variant="caption" color="accent" numberOfLines={1}>@{item.telegram}</Text> : null}
        </View>
      </View>
    </TouchableOpacity>
      <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6,marginTop:12,borderTopWidth:1,borderTopColor:colors.divider,paddingTop:8}}>
       <Button title="Дневник" size="sm" variant="secondary" style={{flex:1}} onPress={()=>router.push({pathname:'/training-notes',params:{clientId:item.id}})}/>
       <Button title="Блоки" size="sm" variant="secondary" onPress={()=>router.push({pathname:'/training-blocks',params:{clientId:item.id}})}/>
       <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.pinned?'Открепить':'Закрепить'} onPress={()=>void handlePin(item)} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name={item.pinned?'pin':'pin-outline'} size={21} color={item.pinned?colors.accent:colors.textSecondary}/></TouchableOpacity>
       <Button title={item.archived?'Вернуть':'Архив'} size="sm" variant="ghost" onPress={()=>{if(item.archived)void handleRestore(item.id);else handleArchive(item.id);}}/>
      </View>
    </View></SwipeClientRow>
  );};

  return (
    <SafeAreaView style={styles.container} edges={['bottom','left','right']}>
      <TourAnchor id="clients" style={styles.header}>
        <Text variant="h1" style={[styles.title,width<360?{fontSize:19,lineHeight:25}:undefined]}>Подопечные</Text>
        <HelpButton topic="clients"/>
        <Button
          variant="primary"
          size="sm"
          title="+ Добавить"
          onPress={handleAddClient}
        />
      </TourAnchor>
      <View style={{flexDirection:'row',gap:8,marginBottom:16}}>
        <Button size="sm" variant={showArchive ? 'secondary' : 'primary'} title={`Активные (${clients.length})`} onPress={() => setShowArchive(false)} />
        <Button size="sm" variant={showArchive ? 'primary' : 'secondary'} title={`Архив (${archivedClients.length})`} onPress={() => setShowArchive(true)} />
      </View>
      <Button title="Блоки тренировок" size="sm" variant="secondary" onPress={()=>router.push('/training-blocks')} style={{marginBottom:12}}/>
      {allVisible.length>5||query?<View style={{marginBottom:8}}><Input value={query} onChangeText={setQuery} placeholder="Поиск подопечного" autoCorrect={false}/></View>:null}
      <Text variant="caption" color="secondary" style={{marginBottom:8}}>Свайп вправо — архив или возврат, влево — удаление. Булавка закрепляет карточку.</Text>
      <FlatList
        data={filtered}
        renderItem={renderClientItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={error ? <View style={{gap:8}}><Text color="error">Не удалось загрузить подопечных</Text><Text variant="caption" color="secondary">{error}</Text><Button title="Повторить загрузку" variant="secondary" onPress={()=>void refresh()}/></View> : loading ? <Text>Загрузка…</Text> : query.trim()&&allVisible.length ? <Text color="secondary">Никого не найдено</Text> : showArchive ? <Text color="secondary" align="center">Архив пуст</Text> : <EmptyState />}
      />
      {modalVisible && <ClientModal
        key={editingClient?.id ?? 'new'}
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingClient(null); }}
        onSubmit={handleSubmit}
        initialData={editingClient}
        isEditing={!!editingClient}
        onDelete={editingClient ? () => deleteClient(editingClient.id) : undefined}
      />}
    </SafeAreaView>
  );
};

export default ClientsScreen;