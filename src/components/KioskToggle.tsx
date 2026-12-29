import React, { useEffect, useState } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { getKioskPref, kioskSupported, setKioskPref } from '@/lib/kiosk';

/** Liga/desliga o modo quiosque deste tablet (app fixado na tela). */
export function KioskToggle() {
  const { colors: C } = useTheme();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { getKioskPref().then(setOn); }, []);

  if (!kioskSupported) return null;

  async function toggle(v: boolean) {
    setBusy(true);
    setOn(v);
    try { await setKioskPref(v); } finally { setBusy(false); }
  }

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: C.textMuted }]}>MODO QUIOSQUE</Text>
      <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.label, { color: C.text }]}>Fixar o E-Plenarius na tela</Text>
          <Text style={[styles.hint, { color: C.textMuted }]}>
            Impede sair do app durante a sessão. Liga sozinho ao entrar e desliga ao sair da conta.
            Para liberar manualmente, segure os botões Voltar e Visão geral.
          </Text>
        </View>
        <Switch
          value={on}
          onValueChange={toggle}
          disabled={busy}
          trackColor={{ false: C.border, true: C.primary }}
          thumbColor="#FFFFFF"
          accessibilityLabel="Modo quiosque"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { width: '100%', gap: 10 },
  title: { fontSize: 13, fontWeight: '700', letterSpacing: 0.8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 18, borderWidth: 1 },
  label: { fontSize: 17, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 20 },
});
