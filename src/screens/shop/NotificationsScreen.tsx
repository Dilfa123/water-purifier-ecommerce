import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import {
  markNotificationAsRead,
  registerExpoPushNotifications,
  subscribeUserNotifications,
  triggerLocalNotification,
} from '../../services/notificationService';
import { AppNotification } from '../../types';

export function NotificationsScreen() {
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [pushStatus, setPushStatus] = useState<string>('Checking permissions...');

  useEffect(() => {
    if (!firebaseUser) {
      return;
    }
    void registerExpoPushNotifications(firebaseUser.uid).then((token) => {
      setPushStatus(
        token
          ? `Expo Push Token Active (${token.slice(0, 22)}...)`
          : 'Local alerts active (remote push requires physical device + EAS projectId)'
      );
    });
    return subscribeUserNotifications(firebaseUser.uid, setItems);
  }, [firebaseUser]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Notification Settings
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
          {pushStatus}
        </Text>
        <PrimaryButton
          title="Send Test Alert"
          variant="secondary"
          onPress={() =>
            void triggerLocalNotification(
              'Califnco Notification Test',
              'Order and service alerts are working properly.'
            )
          }
        />
      </View>

      {items.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
            No notifications yet. Order & service updates will appear here.
          </Text>
        </View>
      ) : (
        items.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => {
              if (!n.isRead) {
                void markNotificationAsRead(n.id);
              }
            }}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: n.isRead ? colors.border : colors.primary,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.notifTitle, { color: colors.textPrimary }]}>
                {n.title}
              </Text>
              <StatusBadge
                label={n.isRead ? n.type : 'NEW'}
                variant={n.isRead ? 'success' : 'warning'}
              />
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {n.body}
            </Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notifTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
});
