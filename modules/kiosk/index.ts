import { requireOptionalNativeModule } from 'expo';

type KioskNative = {
  isActive(): boolean;
  start(): boolean;
  stop(): boolean;
};

/** null em APKs antigos (sem o módulo) e fora do Android. */
export const KioskNative = requireOptionalNativeModule<KioskNative>('Kiosk');
