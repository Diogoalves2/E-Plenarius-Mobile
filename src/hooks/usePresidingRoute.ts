import { useEffect, useState } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

const EVERY_MS = 5_000;

type Home = '(presidente)' | '(tabs)';

/** Mesma regra do backend (mesaRank): só a Mesa Diretora pode presidir. */
function isMesa(u: { role: string; title: string | null }): boolean {
  if (u.role === 'presidente' || u.role === 'vice_presidente') return true;
  const t = (u.title ?? '').trim();
  return /^vice[\s-]*presidente/i.test(t) || /^[12]\s*[º°o.]?\s*secret/i.test(t);
}

/**
 * Controles da sessão no tablet vão para quem preside AGORA (decidido pelo backend):
 * presidente → vice-presidente → 1º secretário → 2º secretário, o primeiro presente e conectado.
 * Checa a cada 5 s: quem passa a presidir vai para a tela da presidência; quem deixa de
 * presidir volta para a tela de vereador. Sem sessão em andamento vale o perfil de sempre.
 */
export function usePresidingRoute() {
  const { user } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [home, setHome] = useState<Home | null>(null);

  const roleHome: Home | null = user
    ? (user.role === 'presidente' || user.role === 'vice_presidente' ? '(presidente)' : '(tabs)')
    : null;

  useEffect(() => {
    setHome(null);
    if (!user?.id || !user.chamberId || !isMesa(user)) return;
    let alive = true;
    const check = async () => {
      try {
        const s = await apiFetch<{ id?: string } | null>(`/sessions/active/${user.chamberId}`);
        if (!s?.id) { if (alive) setHome(roleHome); return; }
        const p = await apiFetch<{ userId: string | null }>(`/sessions/${s.id}/presiding`);
        if (!alive) return;
        // Ninguém da Mesa conectado: mantém o perfil de sempre
        setHome(p.userId === user.id ? '(presidente)' : p.userId ? '(tabs)' : roleHome);
      } catch { /* sem rede: mantém a tela atual */ }
    };
    check();
    const t = setInterval(check, EVERY_MS);
    return () => { alive = false; clearInterval(t); };
  }, [user?.id, user?.chamberId, user?.role, user?.title]);

  const group = segments[0] as string | undefined;
  useEffect(() => {
    if (!home || (group !== '(presidente)' && group !== '(tabs)')) return;
    if (group !== home) router.replace(`/${home}`);
  }, [home, group]);
}
