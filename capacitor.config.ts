import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'vn.nhacne.app',
  appName: 'Nhắc Nè',
  webDir: 'dist',
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#F6F5FB',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#5B4FE0',
      sound: 'military-alarm.wav',
    },
  },
};

export default config;
