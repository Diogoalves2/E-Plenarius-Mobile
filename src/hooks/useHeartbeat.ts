import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const EVERY_MS = 60_000;

/**
 * Batimento do tablet para o monitoramento do superadmin: tablet online, versão do app,
 * atualização OTA e tela atual. A bateria entra quando o APK trouxer o expo-battery
 * (módulo nativo, não chega por OTA); o servidor já aceita { battery, charging }.
 */
export function useHeartbeat() {
  const { user } = useAuth();
  const pathname = usePathname();
  const screen = useRef(pathname);
  screen.current = pathname;

  useEffect(() => {
    if (!user) return;
    let stopped = false;
    const send = () => {
      if (stopped || AppState.currentState !== 'active') return;
      apiFetch('/monitor/heartbeat', {
        method: 'POST',
        body: JSON.stringify({
          appVersion: Constants.expoConfig?.version ?? undefined,
          updateId: Updates.updateId ?? undefined,
          screen: (screen.current || '/').slice(0, 60),
        }),
      }).catch(() => { /* sem rede: tenta no próximo minuto */ });
    };
    send();
    const t = setInterval(send, EVERY_MS);
    const sub = AppState.addEventListener('change', s => { if (s === 'active') send(); });
    return () => { stopped = true; clearInterval(t); sub.remove(); };
  }, [user?.id]);
}
