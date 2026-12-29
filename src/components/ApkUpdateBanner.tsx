import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { API_URL } from '@/lib/api';
import { BRAND_FONTS, useBrandFonts } from '@/lib/fonts';

const UPDATES = API_URL.replace(/\/api\/?$/, '/updates');

interface Latest { runtimeVersion: string; url: string; sizeMB?: number; notes?: string }

/** "1.10.0" > "1.9.2" */
export function isNewer(a: string, b: string) {
  const pa = a.split('.').map(n => parseInt(n, 10) || 0), pb = b.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}

/**
 * Aviso de APK novo (mudança nativa não chega por OTA). Lê /updates/apk/latest.json da VPS
 * e só oferece download do próprio servidor (https, mesmo host da API).
 */
export function ApkUpdateBanner() {
  const fontsOk = useBrandFonts();
  const [latest, setLatest] = useState<Latest | null>(null);

  useEffect(() => {
    let alive = true;
    const current = Updates.runtimeVersion;
    if (!current) return;
    fetch(`${UPDATES}/apk/latest.json?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-cache' } })
      .then(r => (r.ok ? r.json() : null))
      .then((d: Latest | null) => {
        if (!alive || !d || typeof d.runtimeVersion !== 'string' || typeof d.url !== 'string') return;
        const ok = d.url.startsWith(`${UPDATES}/apk/`) && /^[\w./-]+\.apk$/.test(d.url.slice(UPDATES.length + 5));
        if (ok && isNewer(d.runtimeVersion, current)) setLatest(d);
      })
      .catch(() => { /* sem rede */ });
    return () => { alive = false; };
  }, []);

  if (!latest) return null;
  const f = (fam: string) => (fontsOk ? { fontFamily: fam, fontWeight: 'normal' as const } : null);
  return (
    <View style={s.box}>
      <Text style={s.icon}>⬆️</Text>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, f(BRAND_FONTS.extraBold)]}>Nova versão do aplicativo: {latest.runtimeVersion}</Text>
        <Text style={s.text}>
          {latest.notes || 'Instale para continuar recebendo as melhorias.'}
          {latest.sizeMB ? ` (${latest.sizeMB} MB)` : ''} Seu acesso continua salvo.
        </Text>
      </View>
      <Pressable onPress={() => Linking.openURL(latest.url)} style={({ pressed }) => [s.btn, { opacity: pressed ? 0.85 : 1 }]}
                 accessibilityRole="button" accessibilityLabel={`Baixar a versão ${latest.runtimeVersion}`}>
        <Text style={[s.btnText, f(BRAND_FONTS.extraBold)]}>Baixar</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 },
  icon: { fontSize: 22 },
  title: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  text: { fontSize: 13, color: '#1E40AF', marginTop: 2 },
  btn: { backgroundColor: '#1447E6', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
