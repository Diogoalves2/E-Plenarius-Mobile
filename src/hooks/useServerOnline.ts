import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { API_URL } from '@/lib/api';

/**
 * O tablet alcança o servidor? Checagem leve em /health a cada 20 s e ao voltar para o app.
 * Independe de haver sessão aberta (a conexão ao vivo só existe durante a sessão).
 * null = ainda verificando.
 */
export function useServerOnline(intervalMs = 20_000): boolean | null {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      try {
        const res = await fetch(`${API_URL}/health`, { signal: ctrl.signal });
        if (alive) setOnline(res.ok);
      } catch {
        if (alive) setOnline(false);
      } finally {
        clearTimeout(timer);
      }
    };
    check();
    const id = setInterval(check, intervalMs);
    const sub = AppState.addEventListener('change', s => { if (s === 'active') check(); });
    return () => { alive = false; clearInterval(id); sub.remove(); };
  }, [intervalMs]);

  return online;
}
