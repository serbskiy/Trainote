import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Modal, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { MOCK_CLIENTS } from '@/utils';
import { Text } from '@/components/Text';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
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

const ClientModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: any;
  isEditing: boolean;
}> = ({ visible, onClose, onSubmit, initialData, isEditing }) => {
  const { colors, spacing } = useTheme();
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
    if (!phone.trim()) newErrors.phone = 'Телефон обязателен';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        goal: goal.trim() || undefined,
        notes: notes.trim() || undefined,
        avatarColor,
        archived: 0,
        status: 'active',
      });
      onClose();
    }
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
          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Input
              label="Имя *"
              value={name}
              onChangeText={setName}
              placeholder="Иван Иванов"
              error={errors.name}
              autoCapitalize="words"
            />
            <Input
              label="Телефон *"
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBF9F5',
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
    color: '#1A1A1A',
  },
  list: {
    paddingBottom: 48,
  },
  card: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: '#E0DCD3',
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
    color: '#1A1A1A',
  },
  goal: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    letterSpacing: 0.2,
    color: '#4A4A4A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FBF9F5',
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
    borderBottomColor: '#E0DCD3',
  },
  modalTitle: {
    color: '#1A1A1A',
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
    color: '#4A4A4A',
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
    borderTopColor: '#E0DCD3',
  },
});

const ClientsScreen: React.FC = () => {
  const { spacing } = useTheme();
  const { clients, loading, addClient, editClient, archiveClient } = useClients();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClient, setEditingClient] = useState<any | null>(null);

  // Use database clients if available, otherwise fallback to mock data
  const displayClients = clients.length > 0 ? clients : MOCK_CLIENTS;

  const handleAddClient = () => {
    setEditingClient(null);
    setModalVisible(true);
  };

  const handleEditClient = (client: any) => {
    setEditingClient(client);
    setModalVisible(true);
  };

  const handleSubmit = async (data: any) => {
    try {
      if (editingClient) {
        await editClient(editingClient.id, data);
      } else {
        await addClient(data);
      }
    } catch (e) {
      console.error('Failed to save client:', e);
      alert('Ошибка сохранения: ' + (e instanceof Error ? e.message : 'Неизвестная ошибка'));
    }
  };

  const handleArchive = async (id: string) => {
    if (confirm('Архивировать клиента? Он исчезнет из списка, но данные сохранятся.')) {
      try {
        await archiveClient(id, true);
      } catch (e) {
        console.error('Failed to archive client:', e);
        alert('Ошибка архивирования');
      }
    }
  };

  const renderClientItem = ({ item }: { item: any }) => (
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
        data={displayClients}
        renderItem={renderClientItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading && clients.length === 0 && MOCK_CLIENTS.length === 0 ? <EmptyState /> : undefined}
      />
      <ClientModal
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingClient(null); }}
        onSubmit={handleSubmit}
        initialData={editingClient}
        isEditing={!!editingClient}
      />
    </SafeAreaView>
  );
};

export default ClientsScreen;