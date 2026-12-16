import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useTheme } from '@/contexts/ThemeContext';
import { useIsPhone } from '@/hooks/useIsPhone';
import { API_URL, apiFetch } from '@/lib/api';
import { BackButton } from '@/components/BackButton';
import { leitorHref } from '@/lib/leitor';
import { BRAND_FONTS } from '@/lib/fonts';

interface AgendaItem {
  id: string;
  number: string;
  type: string;
  title: string;
  description?: string;
  authorName: string;
  votingType: string;
  quorumMinimum: number;
  status: string;
  orderIndex: number;
  pdfUrl?: string | null;
}

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

export default function PautaScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const isPhone = useIsPhone();
  const { session, loading: sessionLoading } = useActiveSession();
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Leitura no telão: presidente, vice ou 1º secretário escolhem a matéria exibida
  const [me, setMe] = useState<{ role: string; title: string | null } | null>(null);
  const [presentedId, setPresentedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    apiFetch<{ role: string; title?: string | null }>('/users/me')
      .then(u => setMe({ role: u.role, title: u.title ?? null }))
      .catch(() => {});
  }, []);
  const canPresent = !!me && (me.role === 'presidente' || me.role === 'vice_presidente'
    || (me.role === 'vereador' && /^1º\s*secret/i.test(me.title ?? '')));

  const loadPresented = useCallback(async () => {
    if (!session) return;
    try {
      const r = await fetch(`${API_URL}/voting/present/session/${session.id}`);
      const t = r.ok ? await r.text() : '';
      setPresentedId(t ? JSON.parse(t)?.item?.id ?? null : null);
    } catch { /* tenta de novo */ }
  }, [session?.id]);
  useEffect(() => {
    if (!canPresent) return;
    loadPresented();
    const id = setInterval(loadPresented, 8000);
    return () => clearInterval(id);
  }, [canPresent, loadPresented]);

  async function showOnTelao(item: AgendaItem, toggle = false) {
    if (!session || busy) return;
    if (presentedId === item.id && !toggle) return;
    setBusy(item.id);
    try {
      if (presentedId === item.id) {
        await apiFetch(`/voting/present/session/${session.id}`, { method: 'DELETE' });
        setPresentedId(null);
      } else {
        await apiFetch(`/voting/present/${item.id}`, { method: 'PATCH' });
        setPresentedId(item.id);
      }
    } catch (e: any) {
      Alert.alert('Telão', e?.message || 'Não foi possível exibir no telão.');
    } finally {
      setBusy(null);
    }
  }

  const STATUS_COLOR: Record<string, string> = useMemo(() => ({
    pendente:   C.textMuted,
    em_votacao: C.primary,
    aprovado:   C.success,
    rejeitado:  C.danger,
    retirado:   C.warning,
  }), [C]);

  const STATUS_LABEL: Record<string, string> = {
    pendente:   'Pendente',
    em_votacao: 'Em votação',
    aprovado:   'Aprovado',
    rejeitado:  'Reprovado',
    retirado:   'Retirado',
  };

  const s = useMemo(() => StyleSheet.create({
    root: { flex: 1, backgroundColor: C.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingHorizontal: 16, paddingVertical: 14,
      borderBottomWidth: 1, borderBottomColor: C.border,
    },
    headerTitle: { color: C.text, fontSize: isPhone ? 18 : 28, fontFamily: BRAND_FONTS.black, fontWeight: 'normal', letterSpacing: -0.5, flexShrink: 1 },
    scroll: { padding: 16, gap: 14 },
    card: {
      backgroundColor: C.card, borderRadius: 18, padding: 20,
      borderWidth: 1, borderColor: C.border, gap: 12,
    },
    cardRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    indexBadge: {
      width: 42, height: 42, borderRadius: 12,
      backgroundColor: C.primary + '20', alignItems: 'center', justifyContent: 'center',
    },
    indexText: { color: C.primary, fontSize: 20, fontWeight: '800' },
    itemNumber: { color: C.text, fontSize: 18, fontWeight: '700' },
    itemType:   { color: C.textMuted, fontSize: 18, marginTop: 2 },
    statusBadge: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
    statusText: { fontSize: 18, fontWeight: '700' },
    itemTitle: { color: C.text, fontSize: isPhone ? 24 : 26, fontWeight: '700', lineHeight: isPhone ? 30 : 33, letterSpacing: -0.3 },
    pairRow: { flexDirection: 'row', gap: 14, alignItems: 'stretch' },
    cardActions: { marginTop: 'auto', gap: 10 },
    itemDesc:  { color: C.textMuted, fontSize: 17, lineHeight: 24 },
    itemAuthor:{ color: C.textMuted, fontSize: 20 },
    metaRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    metaTag: {
      backgroundColor: C.surface, borderRadius: 10,
      paddingHorizontal: 14, paddingVertical: 7,
    },
    metaTagText: { color: C.textMuted, fontSize: 18, fontWeight: '500' },
    pdfBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 10, backgroundColor: C.primary, borderRadius: 14,
      paddingVertical: 18,
      shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
    },
    pdfBtnIcon: { fontSize: 22 },
    pdfBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
    telaoBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      borderRadius: 14, paddingVertical: 16, borderWidth: 1.5,
    },
    telaoBtnText: { fontSize: 17, fontWeight: '800' },
    onTelao: {
      alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: C.primary, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
    },
    onTelaoText: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
    hint: { color: C.textMuted, fontSize: 15, marginBottom: 2 },
    emptyTitle: { color: C.text, fontSize: 20, fontWeight: '700', marginBottom: 8 },
    emptyText:  { color: C.textMuted, fontSize: 16, textAlign: 'center', lineHeight: 22 },
  }), [C, isPhone]);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    apiFetch<AgendaItem[]>(`/agenda/session/${session.id}`)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.id]);

  // Abre dentro do próprio app (leitor interno), sem mandar o vereador para outro aplicativo
  function openPdf(pdfUrl: string, titulo: string) {
    router.push(leitorHref(pdfUrl, titulo));
  }

  return (
    <SafeAreaView style={s.root}>
      <View style={s.header}>
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} />
        <Text style={s.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Ordem do Dia</Text>
      </View>

      {sessionLoading || loading ? (
        <View style={s.center}><ActivityIndicator color={C.primary} size="large" /></View>
      ) : !session ? (
        <View style={s.center}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>📋</Text>
          <Text style={s.emptyTitle}>Nenhuma sessão ativa</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={s.center}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>📭</Text>
          <Text style={s.emptyTitle}>Pauta vazia</Text>
          <Text style={s.emptyText}>Nenhum projeto cadastrado nesta sessão.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {canPresent && (
            <Text style={s.hint}>📺 Toque em um projeto para exibi-lo no telão para leitura.</Text>
          )}
          {chunk([...items].sort((a, b) => a.orderIndex - b.orderIndex), isPhone ? 1 : 2).map((pair, ri) => (
          <View key={ri} style={s.pairRow}>
          {pair.map((item, j) => {
            const i = ri * (isPhone ? 1 : 2) + j;
            const color = STATUS_COLOR[item.status] ?? C.textMuted;
            const onTelao = presentedId === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={canPresent ? 0.85 : 1}
                disabled={!canPresent}
                onPress={() => showOnTelao(item)}
                style={[s.card, { flex: 1 }, onTelao && { borderColor: C.primary, borderWidth: 2 }]}
              >
                {onTelao && (
                  <View style={s.onTelao}><Text style={s.onTelaoText}>📺  NO TELÃO</Text></View>
                )}
                <View style={s.cardRow}>
                  <View style={s.indexBadge}>
                    <Text style={s.indexText}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemNumber}>{item.number}</Text>
                    <Text style={s.itemType}>{item.type}</Text>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: color + '20', borderColor: color + '40' }]}>
                    <Text style={[s.statusText, { color }]}>{STATUS_LABEL[item.status] ?? item.status}</Text>
                  </View>
                </View>
                <Text style={s.itemTitle}>{item.title}</Text>
                {item.description ? <Text style={s.itemDesc} numberOfLines={isPhone ? undefined : 4}>{item.description}</Text> : null}
                <Text style={s.itemAuthor}>
                  Autoria: <Text style={{ color: C.text, fontWeight: '700' }}>{item.authorName}</Text>
                </Text>
                <View style={s.metaRow}>
                  <View style={s.metaTag}>
                    <Text style={s.metaTagText}>
                      {item.votingType === 'aberta' ? '🔓 Aberta' : '🔒 Secreta'}
                    </Text>
                  </View>
                  <View style={s.metaTag}>
                    <Text style={s.metaTagText}>Quórum: {item.quorumMinimum}</Text>
                  </View>
                </View>
                <View style={s.cardActions}>
                {canPresent && (
                  <TouchableOpacity
                    style={[s.telaoBtn, onTelao
                      ? { borderColor: C.danger + '70', backgroundColor: C.danger + '12' }
                      : { borderColor: C.primary + '70', backgroundColor: C.primary + '12' }]}
                    onPress={() => showOnTelao(item, true)}
                    disabled={busy === item.id}
                    activeOpacity={0.85}
                  >
                    {busy === item.id ? <ActivityIndicator color={onTelao ? C.danger : C.primary} /> : (
                      <Text style={[s.telaoBtnText, { color: onTelao ? C.danger : C.primary }]}>
                        {onTelao ? '✕  Tirar do telão' : '📺  Exibir no telão'}
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
                {item.pdfUrl ? (
                  <TouchableOpacity style={s.pdfBtn} onPress={() => openPdf(item.pdfUrl!, `${item.number} — ${item.title}`)} activeOpacity={0.85}>
                    <Text style={s.pdfBtnIcon}>📄</Text>
                    <Text style={s.pdfBtnText}>Abrir documento PDF</Text>
                  </TouchableOpacity>
                ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
          {pair.length < (isPhone ? 1 : 2) && <View style={{ flex: 1 }} />}
          </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
