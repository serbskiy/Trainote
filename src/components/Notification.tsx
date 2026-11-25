/**
 * Notification Component
 * Display notification items with icons and actions
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { Badge } from './Badge';

export type NotificationType = 'expiry' | 'debt' | 'reminder';

interface NotificationProps {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  onPress?: () => void;
  onDismiss?: () => void;
  testID?: string;
}

const Notification: React.FC<NotificationProps> = ({
  id,
  type,
  title,
  message,
  date,
  isRead,
  onPress,
  onDismiss,
  testID,
}) => {
  const { colors, spacing, typography } = useTheme();

  const typeConfig: Record<NotificationType, { icon: string; color: string; bg: string }> = {
    expiry: { icon: 'alert-circle-outline', color: colors.warning, bg: colors.warningLight },
    debt: { icon: 'currency-usd-off', color: colors.error, bg: colors.errorLight },
    reminder: { icon: 'bell-outline', color: colors.accent, bg: colors.accentLight },
  };

  const config = typeConfig[type];

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: isRead ? colors.surface : colors.accentLight,
          borderLeftColor: config.color,
          padding: spacing.md,
          borderRadius: spacing.radius.md,
          gap: spacing.md,
          marginBottom: spacing.sm,
        },
      ]}
      onPress={onPress}
      testID={testID}
    >
      <View style={styles.iconWrapper}>
        <Badge variant={type === 'expiry' ? 'warning' : type === 'debt' ? 'error' : 'accent'} size="sm" style={styles.badge}>
          <Text>{type === 'expiry' ? '⏰' : type === 'debt' ? '💰' : '🔔'}</Text>
        </Badge>
      </View>
      <View style={styles.content}>
        <View style={[styles.header, { marginBottom: spacing.xs }]}>
          <Text style={[{ ...typography.styles.label, color: colors.textPrimary }, isRead && { fontWeight: typography.fontWeights.regular }]}>
            {title}
          </Text>
          <Text style={[styles.date, { color: colors.textTertiary }]}>{date}</Text>
        </View>
        <Text style={[{ ...typography.styles.caption, color: colors.textSecondary }, isRead && { opacity: 0.8 }]}>
          {message}
        </Text>
      </View>
      {onDismiss && (
        <TouchableOpacity style={[styles.dismiss, { padding: spacing.xs }]} onPress={onDismiss} accessibilityLabel="Dismiss">
          <Text style={{ ...typography.styles.caption, color: colors.textTertiary }}>✕</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

Notification.displayName = 'Notification';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
  },
  iconWrapper: {
    flexShrink: 0,
  },
  badge: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  date: {
    // Uses typography.styles.caption
  },
  dismiss: {
    alignSelf: 'flex-start',
  },
});

export { Notification };