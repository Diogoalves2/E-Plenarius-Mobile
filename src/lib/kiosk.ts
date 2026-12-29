import * as SecureStore from 'expo-secure-store';
import { KioskNative } from '../../modules/kiosk';

const PREF_KEY = 'kiosk_mode';

/** O APK instalado tem o módulo nativo de quiosque (1.4.0+). */
export const kioskSupported = KioskNative != null;

export async function getKioskPref(): Promise<boolean> {
  try { return (await SecureStore.getItemAsync(PREF_KEY)) === '1'; } catch { return false; }
}

export async function setKioskPref(on: boolean): Promise<void> {
  await SecureStore.setItemAsync(PREF_KEY, on ? '1' : '0');
  if (on) startKiosk(); else stopKiosk();
}

export function kioskActive(): boolean {
  try { return KioskNative?.isActive() ?? false; } catch { return false; }
}

export function startKiosk(): void {
  try { KioskNative?.start(); } catch { /* ignora */ }
}

export function stopKiosk(): void {
  try { KioskNative?.stop(); } catch { /* ignora */ }
}

/** Liga o quiosque se o tablet estiver configurado para isso (chamado ao entrar). */
export async function applyKioskPref(): Promise<void> {
  if (kioskSupported && await getKioskPref()) startKiosk();
}
