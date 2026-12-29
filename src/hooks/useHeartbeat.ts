import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import * as Battery from 'expo-battery';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const EVERY_MS = 60_000;

/**
 * Batimento do tablet para o monitoramento do superadmin: tablet online, versão do app,
 * atualização OTA, tela atual e bateria (expo-battery, nativo desde o APK 1.3.0).
 */
export function useHeartbeat() {
  const { user } = useAuth();
  const pathname = usePathname();
  const screen = useRef(pathname);
  screen.current = pathname;

  useEffect(() => {
    if (!user) return;
    let stopped = false;
    const send = async () => {
      if (stopped || AppState.currentState !== 'active') return;
      const power = await readBattery();
      apiFetch('/monitor/heartbeat', {
        method: 'POST',
        body: JSON.stringify({
          appVersion: Constants.expoConfig?.version ?? undefined,
          updateId: Updates.updateId ?? undefined,
          screen: (screen.current || '/').slice(0, 60),
          ...power,
        }),
      }).catch(() => { /* sem rede: tenta no próximo minuto */ });
    };
    send();
    const t = setInterval(send, EVERY_MS);
    const sub = AppState.addEventListener('change', s => { if (s === 'active') send(); });
    return () => { stopped = true; clearInterval(t); sub.remove(); };
  }, [user?.id]);
}

/** Nível 0–1 e se está carregando; vazio se o aparelho não informar. */
async function readBattery(): Promise<{ battery?: number; charging?: boolean }> {
  try {
    const [level, state] = await Promise.all([Battery.getBatteryLevelAsync(), Battery.getBatteryStateAsync()]);
    const out: { battery?: number; charging?: boolean } = {};
    if (typeof level === 'number' && level >= 0 && level <= 1) out.battery = Math.round(level * 100) / 100;
    if (state !== Battery.BatteryState.UNKNOWN) {
      out.charging = state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL;
    }
    return out;
  } catch {
    return {};
  }
}
