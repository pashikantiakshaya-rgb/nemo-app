import React from 'react';
import { Text, TextInput, TouchableOpacity, View, StyleSheet } from 'react-native';
export const c = { bg: '#F1F8F6', card: '#fff', ink: '#10282B', mut: '#5F7B7B', mint: '#2BC9A5', mintd: '#0E8F73', sun: '#FFC94A', red: '#E8604A', line: '#DCEBE8' };
export const s = StyleSheet.create({
  scr: { padding: 18, paddingBottom: 40 }, card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, sp: { justifyContent: 'space-between' }, h1: { fontSize: 28, fontWeight: '800', color: c.ink }, h2: { fontSize: 19, fontWeight: '800', color: c.ink },
  mut: { color: c.mut, fontSize: 13 }, t: { color: c.ink, fontSize: 15 }, big: { fontSize: 32, fontWeight: '800', color: c.ink }, err: { color: c.red, marginBottom: 8 },
  input: { borderWidth: 1.5, borderColor: c.line, borderRadius: 12, padding: 12, marginVertical: 5, color: c.ink, backgroundColor: '#fff', fontSize: 15 },
  btn: { backgroundColor: c.mint, borderRadius: 14, padding: 14, alignItems: 'center', marginVertical: 4 }, btnT: { fontWeight: '700', color: '#06312A', fontSize: 15 },
  bar: { height: 9, borderRadius: 9, backgroundColor: c.line, overflow: 'hidden', marginVertical: 6 }, chip: { borderWidth: 1.5, borderColor: c.line, backgroundColor: '#fff', borderRadius: 18, paddingVertical: 7, paddingHorizontal: 13, margin: 3 },
  bub: { maxWidth: '84%', padding: 11, borderRadius: 16, marginVertical: 5 },
});
export const Btn = ({ t, onPress, ghost, small, danger }) => <TouchableOpacity accessibilityRole="button" onPress={onPress} style={[s.btn, ghost && { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: c.line }, small && { padding: 8, paddingHorizontal: 14, alignSelf: 'flex-start' }]}><Text style={[s.btnT, ghost && { color: danger ? c.red : c.mintd }]}>{t}</Text></TouchableOpacity>;
export const Chip = ({ t, on, onPress }) => <TouchableOpacity onPress={onPress} style={[s.chip, on && { backgroundColor: c.mint, borderColor: c.mint }]}><Text style={{ color: on ? '#06312A' : c.ink, fontWeight: '600' }}>{t}</Text></TouchableOpacity>;
export const Field = p => <TextInput placeholderTextColor={c.mut} {...p} style={[s.input, p.style]} />;
export const Bar = ({ v, over, col }) => <View style={s.bar}><View style={{ height: '100%', width: Math.min(100, Math.max(0, v)) + '%', backgroundColor: over ? c.red : col || c.mint, borderRadius: 9 }} /></View>;
