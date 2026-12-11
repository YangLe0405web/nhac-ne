import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'vn.nhacne.app',
  appName: 'Nhắc Nè',
  webDir: 'dist',
  server: {
    // Tự động tải giao diện mới nhất từ Vercel -> thêm tính năng mới không cần build/cài lại .ipa
    url: 'https://nhac-ne.vercel.app',
    cleartext: false,
    allowNavigation: [
      'nhac-ne.vercel.app',
      'anblaunpnfgiawpiibqm.supabase.co',
      'accounts.google.com',
      '*.google.com',
      '*.googleusercontent.com',
    ],
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#121119',
    allowsLinkPreview: false,
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#5B4FE0',
    },
  },
};

export default config;
