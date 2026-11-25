import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Modal, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import type { Client } from '@/db/database';
import { useClients } from '@/hooks/useClients';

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

type ClientForm = Pick<Client, 'name' | 'phone' | 'email' | 'goal' | 'notes' | 'avatarColor'>;

const ClientModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: ClientForm) => Promise<void>;
  initialData?: Client | null;
  isEditing: boolean;
}> = ({ visible, onClose, onSubmit, initialData, isEditing }) => {
  const { colors, spacing } = useTheme();
  const styles = makeStyles(colors);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [goal, setGoal] = useState(initialData?.goal || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [avatarColor, setAvatarColor] = useState(initialData?.avatarColor || AVATAR_COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Имя обязательно';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        goal: goal.trim(),
        notes: notes.trim(),
        avatarColor,
      });
      onClose();
    } catch (e) {
      Alert.alert('Ошибка сохранения', e instanceof Error ? e.message : 'Неизвестная ошибка');
    } finally { setSaving(false); }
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
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <TouchableOpacity onPress={onClose} style={styles.modalOverlay} accessible={false}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
          keyboardVerticalOffset={spacing.md}
        >
          <View style={styles.modalHeader}>
            <Text variant="h3" style={styles.modalTitle}>
              {isEditing ? 'Редактировать клиента' : 'Новый подопечный'}
            </Text>
            <Button variant="ghost" size="sm" title="Отмена" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Input
              label="Имя *"
              value={name}
              onChangeText={setName}
              placeholder="Иван Иванов"
              error={errors.name}
              autoCapitalize="words"
            />
            <Input
              label="Телефон"
              value={phone}
              onChangeText={setPhone}
              placeholder="+7 (999) 123-45-67"
              keyboardType="phone-pad"
              error={errors.phone}
            />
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
          </ScrollView>
          <View style={styles.modalFooter}>
            <Button variant="secondary" title="Отмена" onPress={onClose} />
            <Button variant="primary" title={isEditing ? 'Сохранить' : 'Создать'} onPress={handleSubmit} />
          </View>
        </KeyboardAvoidingView>
      </TouchableOpacity>
    </Modal>
  );
};

const makeStyles = (colors: ReturnType<typeof useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 24,
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    lineHeight: 41,
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  list: {
    paddingBottom: 48,
  },
  card: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    marginLeft: 16,
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '400',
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
    maxHeight: '90%',
    width: '100%',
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
    color: colors.textPrimary,
    fontSize: 20,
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
    paddingBottom: 30,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
});

const ClientsScreen: React.FC = () => {
  const { spacing, colors } = useTheme();
  const styles = makeStyles(colors);
  const { clients, loading, error, addClient, editClient, archiveClient } = useClients();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);


  const handleAddClient = () => {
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

  const renderClientItem = ({ item }: { item: Client }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleEditClient(item)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Редактировать ${item.name}`}
    >
      <View style={styles.row}>
        <Avatar name={item.name} size="md" color={item.avatarColor} />
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.goal} numberOfLines={1}>{item.goal || 'Цель не указана'}</Text>
        </View>
        <TouchableOpacity
          onPress={() => handleArchive(item.id)}
          style={{ padding: spacing.sm }}
          accessibilityLabel={`Архивировать ${item.name}`}
        >
          <Text variant="caption" color="tertiary">Архив</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text variant="h1" style={styles.title}>Подопечные</Text>
        <Button
          variant="primary"
          size="sm"
          title="+ Добавить"
          onPress={handleAddClient}
        />
      </View>
      <FlatList
        data={clients}
        renderItem={renderClientItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={error ? <Text color="error">Не удалось загрузить подопечных</Text> : loading ? <Text>Загрузка…</Text> : <EmptyState />}
      />
      {modalVisible && <ClientModal
        key={editingClient?.id ?? 'new'}
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingClient(null); }}
        onSubmit={handleSubmit}
        initialData={editingClient}
        isEditing={!!editingClient}
      />}
    </SafeAreaView>
  );
};

export default ClientsScreen;