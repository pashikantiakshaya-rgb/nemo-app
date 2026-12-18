import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, SafeAreaView, StatusBar, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Notifications from 'expo-notifications';
import { api, setToken, loadToken, fmt } from './src/api';
import Nemo from './src/Nemo';
import { c, s, Btn, Chip, Field } from './src/ui';
import { Home, Money, Chat, Settings } from './src/Screens';
import { onReact, react } from './src/toast';

function ToastHost() {
  const [t, setT] = useState(null);
  useEffect(() => onReact(x => { setT(x); clearTimeout(ToastHost.tm); ToastHost.tm = setTimeout(() => setT(null), 3000); }), []);
  if (!t) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 84, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1.5, borderColor: c.mint, padding: 10, elevation: 6 }}><Nemo size={46} mood={t.mood} /><Text style={[s.t, { flex: 1 }]}>{t.msg}</Text></View>;
}

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }) });
const Q = [{ k: 'name', q: 'Hi! I’m Nemo. What should I call you?' }, { k: 'age', q: 'How old are you?', n: 1 }, { k: 'job', q: 'What do you do for work?', ch: ['Employed', 'Self-employed', 'Student', 'Other'] },
  { k: 'income', q: 'What’s your monthly take-home pay (₹)?', n: 1 }, { k: 'freq', q: 'How often are you paid?', ch: ['monthly', 'biweekly', 'weekly'] }, { k: 'Housing', q: 'Monthly rent or housing (₹)?', n: 1 },
  { k: 'Groceries', q: 'Groceries each month (₹)?', n: 1 }, { k: 'Transport', q: 'Transport each month (₹)?', n: 1 }, { k: 'Bills', q: 'Utilities and bills each month (₹)?', n: 1 },
  { k: 'Subscriptions', q: 'Subscriptions each month (₹)?', n: 1 }, { k: 'savings', q: 'How much have you saved so far (₹)?', n: 1 }, { k: 'goal', q: 'What’s your main goal?', ch: ['Build savings', 'Reduce unnecessary spending', 'Reduce debt', 'Save for a major purchase'] }];

function Auth({ onDone }) {
  const [su, setSu] = useState(true), [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => { setErr(''); setBusy(true); try { const r = await api(su ? '/auth/signup' : '/auth/login', 'POST', f); await setToken(r.token); if (!su) react('cheer', 'Welcome back!'); onDone(); } catch (e) { setErr(e.message); } setBusy(false); };
  return <ScrollView contentContainerStyle={s.scr} keyboardShouldPersistTaps="handled"><View style={s.row}><Nemo size={64} /><View style={{ flex: 1 }}><Text style={s.h1}>{su ? 'Create your account' : 'Welcome back'}</Text></View></View><View style={{ height: 16 }} />
    {su && <Field placeholder="Name" value={f.name} onChangeText={v => setF({ ...f, name: v })} />}<Field placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={f.email} onChangeText={v => setF({ ...f, email: v })} />
    <Field placeholder="Password (6+ characters)" secureTextEntry value={f.password} onChangeText={v => setF({ ...f, password: v })} />{!!err && <Text style={s.err}>{err}</Text>}
    {busy ? <ActivityIndicator color={c.mint} /> : <Btn t={su ? 'Create account' : 'Log in'} onPress={go} />}<Btn ghost t={su ? 'I already have an account' : 'New here? Sign up'} onPress={() => { setSu(!su); setErr(''); }} /></ScrollView>;
}

function Onboarding({ name, redo, onDone, onCancel }) {
  const QS = redo ? Q.slice(3, 10) : Q;
  const [i, setI] = useState(0), [A, setA] = useState(redo ? {} : { name }), [v, setV] = useState(redo ? '' : name || ''), [err, setErr] = useState(''), [up, setUp] = useState(false), [items, setItems] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const q = QS[i];
  useEffect(() => { if (redo) api('/onboarding').then(d => { setA(d); setV(String(d[QS[0].k] ?? '')); }).catch(() => {}); }, []);
  const next = async val => { val = (val ?? v).toString().trim(); if (!val || (q.n && isNaN(+val))) return setErr(q.n ? 'Enter a number, like 25000.' : 'Please add an answer.'); setErr(''); const B = { ...A, [q.k]: val }; setA(B);
    if (i < QS.length - 1) { setI(i + 1); setV(B[QS[i + 1].k] || ''); } else { setBusy(true); try { await api('/onboarding', 'POST', { ...B, redo: !!redo }); onDone(); } catch (e) { setErr(e.message); setBusy(false); } } };
  const pick = async () => { setMsg('Uploading…'); setErr(''); try { const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'text/csv', 'text/plain', '*/*'] }); if (r.canceled) return setMsg(''); const a = r.assets[0], fd = new FormData(); fd.append('file', { uri: a.uri, name: a.name, type: a.mimeType || 'application/octet-stream' }); setMsg('Processing ' + a.name + '…'); const out = await api('/statement', 'POST', null, fd); setItems(out.items); setMsg(`Found ${out.items.length} transactions. Remove any that look wrong, then confirm.`); } catch (e) { setItems(null); setMsg(''); setErr(e.message); } };
  const confirm = async () => { setBusy(true); try { await api('/import', 'POST', { items }); setUp(false); setItems(null); setMsg(''); } catch (e) { setErr(e.message); } setBusy(false); };
  if (up) return <ScrollView contentContainerStyle={s.scr}><View style={s.row}><Nemo size={60} mood="think" /><Text style={[s.h2, { flex: 1 }]}>Got a bank statement?</Text></View><Text style={[s.mut, { marginVertical: 10 }]}>Upload a PDF or CSV. I’ll extract dates, descriptions and amounts, and you can review them.</Text>
    <Btn t="Choose a statement" onPress={pick} />{!!msg && <Text style={s.t}>{msg}</Text>}{!!err && <Text style={s.err}>{err}</Text>}
    {items && <View style={s.card}>{items.slice(0, 30).map((x, k) => <View key={k} style={[s.row, s.sp, { paddingVertical: 5 }]}><Text style={[s.t, { flex: 1 }]} numberOfLines={1}>{x.date} · {x.desc || x.cat}</Text><Text style={s.t}>{x.type == 'income' ? '+' : '−'}{fmt(x.amt)}</Text><TouchableOpacity onPress={() => setItems(items.filter((_, j) => j != k))}><Text style={{ color: c.mut, fontSize: 20 }}> ×</Text></TouchableOpacity></View>)}{busy ? <ActivityIndicator /> : <Btn t="Import these" onPress={confirm} />}</View>}
    <Btn ghost t="Back to questions" onPress={() => setUp(false)} /></ScrollView>;
  return <ScrollView contentContainerStyle={s.scr} keyboardShouldPersistTaps="handled"><View style={s.bar}><View style={{ height: '100%', width: ((i + 1) / QS.length) * 100 + '%', backgroundColor: c.mint, borderRadius: 9 }} /></View><View style={{ height: 16 }} />
    <View style={[s.row, { alignItems: 'flex-start' }]}><Nemo size={64} /><View style={[s.card, { flex: 1, marginBottom: 0 }]}><Text style={s.t}>{q.q}</Text></View></View><View style={{ height: 16 }} />
    {q.ch ? <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{q.ch.map(x => <Chip key={x} t={x} on={A[q.k] == x} onPress={() => next(x)} />)}</View> : <><Field value={v} onChangeText={setV} keyboardType={q.n ? 'numeric' : 'default'} placeholder="Type your answer" onSubmitEditing={() => next()} />{!!err && <Text style={s.err}>{err}</Text>}{busy ? <ActivityIndicator color={c.mint} /> : <Btn t={i == QS.length - 1 ? 'Finish' : 'Next'} onPress={() => next()} />}</>}
    {q.ch && !!err && <Text style={s.err}>{err}</Text>}{i > 0 && <Btn ghost t="Back" onPress={() => { setI(i - 1); setV(A[QS[i - 1].k] || ''); setErr(''); }} />}{i == 0 && <Btn ghost t="Upload a bank statement" onPress={() => setUp(true)} />}{i == 0 && redo && <Btn ghost t="Cancel" onPress={onCancel} />}</ScrollView>;
}

export default function App() {
  const [st, setSt] = useState('splash'), [prof, setProf] = useState({}), [tab, setTab] = useState('home'), [tick, setTick] = useState(0), [redo, setRedo] = useState(false), [msub, setMsub] = useState(null);
  const boot = async () => { try { if (!(await loadToken())) return setSt('auth'); const p = await api('/profile'); setProf(p); setSt(p.onboarded ? 'app' : 'onb'); } catch (e) { setSt('auth'); } };
  useEffect(() => { const t = setTimeout(boot, 1800); const sub = Notifications.addNotificationResponseReceivedListener(r => { const x = r.notification.request.content.data?.tab; if (x) setTab(x); }); return () => { clearTimeout(t); sub.remove(); }; }, []);
  const logout = async () => { await setToken(null); setTab('home'); setSt('auth'); };
  let body;
  if (st === 'splash') body = <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}><Nemo size={150} mood="cheer" /><Text style={[s.h1, { fontSize: 44, marginTop: 24 }]}>Nemo</Text><Text style={[s.mut, { textAlign: 'center', fontSize: 16, marginTop: 8 }]}>Your paycheck, explained. A friendly companion that knows your numbers.</Text></View>;
  else if (st === 'auth') body = <Auth onDone={boot} />;
  else if (st === 'onb') body = <Onboarding name={prof.name} redo={redo} onDone={() => { setRedo(false); boot(); }} onCancel={() => { setRedo(false); setSt('app'); }} />;
  else body = <View style={{ flex: 1 }}><View style={{ flex: 1 }}>{tab == 'home' ? <Home tick={tick} name={prof.name} go={(t, sb) => { setMsub(sb || null); setTab(t); setTick(x => x + 1); }} /> : tab == 'money' ? <Money sub0={msub} /> : tab == 'chat' ? <Chat name={prof.name} /> : <Settings prof={prof} reload={boot} logout={logout} redo={() => { setRedo(true); setSt('onb'); }} />}</View>
    <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, backgroundColor: '#fff' }}>{[['home', 'Home'], ['money', 'Money'], ['chat', 'Nemo'], ['set', 'Settings']].map(([k, l]) => <TouchableOpacity key={k} style={{ flex: 1, padding: 14, alignItems: 'center' }} onPress={() => { setMsub(null); setTab(k); setTick(tick + 1); }}><Text style={{ color: tab == k ? c.mintd : c.mut, fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}</View></View>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, paddingTop: Platform.OS == 'android' ? StatusBar.currentHeight : 0 }}><StatusBar barStyle="dark-content" />{body}<ToastHost /></SafeAreaView>;
}
