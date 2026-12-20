export interface NabdaCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime: boolean;
  server: {
    androidScheme: 'https' | 'http';
  };
}

const config: NabdaCapacitorConfig = {
  appId: 'org.nabda.bme',
  appName: 'نبضة',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
};

export default config;
