import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationPermissionModal } from './NotificationPermissionModal';
import { NotificationService } from '../services/notifications';

const NOTIFICATION_PERMISSION_DECISION_KEY = '@gymbros_notification_permission_decision';

export const NotificationPermissionGate: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let mounted = true;

    const prepare = async () => {
      if (Platform.OS === 'web') return;

      await NotificationService.init();
      const decision = await AsyncStorage.getItem(NOTIFICATION_PERMISSION_DECISION_KEY);
      if (mounted && decision === null) setVisible(true);
    };

    prepare();
    return () => {
      mounted = false;
    };
  }, []);

  const accept = async () => {
    setVisible(false);
    await AsyncStorage.setItem(NOTIFICATION_PERMISSION_DECISION_KEY, 'accepted');
    await NotificationService.requestPermission();
  };

  const decline = async () => {
    setVisible(false);
    await AsyncStorage.setItem(NOTIFICATION_PERMISSION_DECISION_KEY, 'declined');
  };

  return (
    <NotificationPermissionModal
      visible={visible}
      onAccept={accept}
      onDecline={decline}
    />
  );
};
