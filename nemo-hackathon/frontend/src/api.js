import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './config';
let token = null;
export const setToken = async t => { token = t; t ? await AsyncStorage.setItem('tk', t) : await AsyncStorage.removeItem('tk'); };
export const loadToken = async () => (token = await AsyncStorage.getItem('tk'));
export async function api(path, method = 'GET', body, form) {
  const h = {}; if (token) h.Authorization = 'Bearer ' + token; if (body) h['Content-Type'] = 'application/json';
  let r; try { r = await fetch(API_URL + path, { method, headers: h, body: form || (body ? JSON.stringify(body) : undefined) }); }
  catch { throw new Error('Can’t reach the server. Check that the backend is running and API_URL is correct.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j;
}
export const fmt = n => (n < 0 ? '−' : '') + '₹' + Math.round(Math.abs(n || 0)).toLocaleString('en-IN');
