import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiFetch } from '@/lib/api';
import { useTheme } from '@/contexts/ThemeContext';
import { BRAND_FONTS, useBrandFonts } from '@/lib/fonts';

interface Row {
  id: string; label: string; userName: string | null; online: boolean; loggedOut: boolean;
  batteryLevel: number | null; charging: boolean | null; lowBattery: boolean;
}
interface Data { summary: { total: number; online: number; lowBattery: number }; tablets: Row[] }

const GREEN = '#10B981';
const RED = '#EF4444';
const AMBER = '#F59E0B';

/** Sinal e bateria dos tablets da câmara (presidente confere antes e durante a sessão). */
export function TabletsStrip() {
  const { colors: C, isDark } = useTheme();
  const fontsOk = useBrandFonts();
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    apiFetch<Data>('/monitor/chamber').then(setData).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  if (!data || data.summary.total === 0) return null;
  const { summary } = data;
  const f = (fam: string) => (fontsOk ? { fontFamily: fam, fontWeight: 'normal' as const } : null);
  const chip = (bg: string, color: string, text: string) => (
    <View style={[s.chip, { backgroundColor: bg }]}><Text style={[s.chipText, { color }, f(BRAND_FONTS.extraBold)]}>{text}</Text></View>
  );

  return (
    <>
      <Pressable onPress={() => { load(); setOpen(true); }}
                 style={({ pressed }) => [s.strip, { backgroundColor: C.card, borderColor: C.border, opacity: pressed ? 0.8 : 1 }]}
                 accessibilityRole="button" accessibilityLabel="Ver tablets da câmara">
        <Text style={s.icon}>📱</Text>
        <Text style={[s.title, { color: C.text }, f(BRAND_FONTS.extraBold)]}>Tablets</Text>
        {chip(isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5', isDark ? '#6EE7B7' : '#047857', `${summary.online} de ${summary.total} online`)}
        {summary.lowBattery > 0 && chip(isDark ? 'rgba(239,68,68,0.18)' : '#FEF2F2', isDark ? '#FCA5A5' : '#B91C1C', `${summary.lowBattery} bateria baixa`)}
        <Text style={[s.more, { color: C.textMuted }, f(BRAND_FONTS.semiBold)]}>Ver ›</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[s.sheet, { backgroundColor: C.card }]} onPress={() => {}}>
            <View style={s.sheetHead}>
              <Text style={[s.sheetTitle, { color: C.text }, f(BRAND_FONTS.black)]}>Tablets da câmara</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityLabel="Fechar"><Text style={[s.close, { color: C.textMuted }]}>✕</Text></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 6 }}>
              {data.tablets.map(t => {
                const color = t.batteryLevel == null ? C.textMuted : t.lowBattery ? RED : t.batteryLevel <= 50 ? AMBER : GREEN;
                return (
                  <View key={t.id} style={[s.row, { borderColor: C.border }]}>
                    <View style={[s.dot, { backgroundColor: t.online ? GREEN : isDark ? '#374151' : '#CBD5E1' }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.name, { color: t.online ? C.text : C.textMuted }, f(BRAND_FONTS.extraBold)]} numberOfLines={1}>{t.userName ?? t.label}</Text>
                      <Text style={[s.sub, { color: C.textMuted }]}>
                        {t.label}{t.online ? '' : t.loggedOut ? ' · saiu da conta' : ' · sem sinal'}
                      </Text>
                    </View>
                    {t.batteryLevel != null && (
                      <View style={{ alignItems: 'flex-end', width: 92 }}>
                        <Text style={[s.pct, { color: t.lowBattery ? RED : C.text }, f(BRAND_FONTS.black)]}>
                          {t.charging ? '⚡ ' : ''}{t.batteryLevel}%
                        </Text>
                        <View style={[s.bar, { backgroundColor: isDark ? '#1F2937' : '#E2E8F0' }]}>
                          <View style={{ width: `${Math.max(4, t.batteryLevel)}%`, height: '100%', borderRadius: 4, backgroundColor: color, opacity: t.online ? 1 : 0.45 }} />
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexWrap: 'wrap' },
  icon: { fontSize: 20 },
  title: { fontSize: 18, fontWeight: '800' },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 14, fontWeight: '700' },
  more: { marginLeft: 'auto', fontSize: 15, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 620, maxHeight: '85%', borderRadius: 22, padding: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  sheetTitle: { flex: 1, fontSize: 24, fontWeight: '900' },
  close: { fontSize: 22, paddingHorizontal: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 1 },
  pct: { fontSize: 17, fontWeight: '900' },
  bar: { width: 92, height: 7, borderRadius: 4, marginTop: 4, overflow: 'hidden' },
});
