const DEV_BEACON_UUID = 'A07498CA-AD5B-474E-9D25-0C2CC7E59E57';
const PROD_BEACON_UUID = '3E8FC510-E308-476E-87C4-1D74CDD9FEB1';

const normalizeEnv = (value) => String(value || '').trim().toLowerCase();

const appEnv = normalizeEnv(process.env.APP_ENV || process.env.NODE_ENV);
const isDevelopment = appEnv === 'development' || appEnv === 'dev';
const isProduction = !isDevelopment;

export const BEACON_CONFIG = {
  appEnv: appEnv || 'development',
  isProduction,
  isDevelopment,
  devBeaconUuid: DEV_BEACON_UUID,
  prodBeaconUuid: PROD_BEACON_UUID,
  activeBeaconUuid: isProduction ? PROD_BEACON_UUID : DEV_BEACON_UUID,
};
