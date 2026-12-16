import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

export interface ChamberBienio {
  bienioInicio?: number | null;
  bienioFim?: number | null;
  anoBienio?: number | null;
}

const TYPE_LABEL: Record<string, string> = {
  ordinaria: 'Ordinária',
  extraordinaria: 'Extraordinária',
  solene: 'Solene',
  especial: 'Especial',
};

/** "8ª Sessão Ordinária do 2º Ano do Biênio 2025–2026" (sem biênio configurado: só "8ª Sessão Ordinária"). */
export function fullSessionTitle(number: number, type: string, ch?: ChamberBienio | null): string {
  const base = `${number}ª Sessão ${TYPE_LABEL[type] ?? type}`;
  if (!ch?.bienioInicio || !ch?.bienioFim || !ch?.anoBienio) return base;
  const ord = ch.anoBienio === 1 ? '1º' : '2º';
  return `${base} do ${ord} Ano do Biênio ${ch.bienioInicio}–${ch.bienioFim}`;
}

// Uma busca por câmara enquanto o app está aberto (o biênio quase nunca muda)
const cache = new Map<string, Promise<ChamberBienio | null>>();

/** Biênio da câmara do usuário logado, para compor o nome completo da sessão. */
export function useChamberBienio(): ChamberBienio | null {
  const { user } = useAuth();
  const id = user?.chamberId ?? null;
  const [ch, setCh] = useState<ChamberBienio | null>(null);
  useEffect(() => {
    if (!id) { setCh(null); return; }
    if (!cache.has(id)) {
      cache.set(id, apiFetch<ChamberBienio>(`/chambers/${id}`).catch(() => { cache.delete(id); return null; }));
    }
    let alive = true;
    cache.get(id)!.then(c => { if (alive) setCh(c); });
    return () => { alive = false; };
  }, [id]);
  return ch;
}
