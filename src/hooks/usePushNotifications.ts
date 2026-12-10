import { useCallback, useEffect, useState } from 'react';
import {
  checkNativeAlarmPermission,
  isNativeIosApp,
  requestNativeAlarmPermission,
  scheduleNativeTestNotification,
} from '../lib/nativeAlarm';
import {
  getCurrentPushSubscription,
  isPushSupported,
  needsIosHomeScreenInstall,
  sendTestPushNotification,
  subscribeToPush,
  unsubscribeFromPush,
} from '../lib/pushNotifications';

export function usePushNotifications(
  userId: string | null,
  onNotify?: (msg: string) => void
) {
  const [nativeApp] = useState<boolean>(() => isNativeIosApp());
  const [supported] = useState<boolean>(() => isPushSupported());
  const [iosNeedsInstall] = useState<boolean>(() => needsIosHomeScreenInstall());
  const [subscribed, setSubscribed] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);

  const refreshStatus = useCallback(async () => {
    if (nativeApp) {
      const granted = await checkNativeAlarmPermission();
      setSubscribed(granted);
      return;
    }
    if (!supported) {
      setSubscribed(false);
      return;
    }
    try {
      const sub = await getCurrentPushSubscription();
      setSubscribed(Boolean(sub) && Notification.permission === 'granted');
    } catch {
      setSubscribed(false);
    }
  }, [nativeApp, supported]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus, userId]);

  const enablePush = useCallback(async () => {
    if (nativeApp) {
      setBusy(true);
      try {
        const granted = await requestNativeAlarmPermission();
        setSubscribed(granted);
        if (granted) {
          onNotify?.('Đã bật thông báo & chuông quân đội trên iPhone! 🔔');
        } else {
          onNotify?.(
            'Chưa cấp quyền thông báo. Vào Cài đặt iPhone → Nhắc Nè → bật Thông báo nhé.'
          );
        }
        return granted;
      } finally {
        setBusy(false);
      }
    }

    if (!userId) {
      onNotify?.('Hãy đăng nhập tài khoản trước khi bật thông báo đẩy nhé.');
      return false;
    }
    if (iosNeedsInstall) {
      onNotify?.(
        'Trên iPhone, hãy "Thêm vào Màn hình chính" trước rồi mở lại app nhé.'
      );
      return false;
    }
    setBusy(true);
    try {
      await subscribeToPush(userId);
      setSubscribed(true);
      onNotify?.('Đã bật thông báo nhắc việc trên thiết bị này!');
      return true;
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Không thể bật thông báo đẩy.'
      );
      return false;
    } finally {
      setBusy(false);
    }
  }, [nativeApp, userId, iosNeedsInstall, onNotify]);

  const disablePush = useCallback(async () => {
    if (nativeApp) {
      setSubscribed(false);
      onNotify?.(
        'Để tắt hẳn quyền thông báo trên iPhone, vào Cài đặt iPhone → Thông báo → Nhắc Nè.'
      );
      return;
    }
    setBusy(true);
    try {
      await unsubscribeFromPush();
      setSubscribed(false);
      onNotify?.('Đã tắt thông báo trên thiết bị này.');
    } catch {
      onNotify?.('Không thể tắt thông báo lúc này.');
    } finally {
      setBusy(false);
    }
  }, [nativeApp, onNotify]);

  const togglePush = useCallback(async () => {
    if (subscribed) {
      await disablePush();
    } else {
      await enablePush();
    }
  }, [subscribed, disablePush, enablePush]);

  const sendTestPush = useCallback(async () => {
    if (nativeApp) {
      setTesting(true);
      try {
        await scheduleNativeTestNotification();
        setSubscribed(true);
        onNotify?.(
          'Đã hẹn chuông quân đội sau 5 giây — hãy KHOÁ MÀN HÌNH ngay để nghe thử! 🔔'
        );
      } catch (err) {
        onNotify?.(
          err instanceof Error ? err.message : 'Chưa gửi được thông báo thử.'
        );
      } finally {
        setTesting(false);
      }
      return;
    }

    if (!userId) {
      onNotify?.('Hãy đăng nhập và bật thông báo trước khi gửi thử.');
      return;
    }
    if (!subscribed) {
      onNotify?.('Hãy gạt bật "Thông báo nhắc việc" ở trên trước nhé.');
      return;
    }
    setTesting(true);
    try {
      await sendTestPushNotification();
      onNotify?.('Đã gửi thông báo thử! Kiểm tra thanh thông báo nhé 🔔');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Chưa gửi được thông báo thử.'
      );
    } finally {
      setTesting(false);
    }
  }, [nativeApp, userId, subscribed, onNotify]);

  return {
    nativeApp,
    supported,
    iosNeedsInstall,
    subscribed,
    busy,
    testing,
    enablePush,
    disablePush,
    togglePush,
    sendTestPush,
  };
}
