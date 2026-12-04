import type { CapacitorConfig } from '@capacitor/cli';

// Provisional bundle id (decision D8): to confirm before creating the store listings.
const config: CapacitorConfig = {
  appId: 'com.layjou.buzz',
  appName: 'Layjou Galaxy',
  webDir: 'dist',
  backgroundColor: '#1d2350',
  android: {
    backgroundColor: '#1d2350',
  },
  ios: {
    contentInset: 'never',
  },
};

export default config;
