/* ChoreBoard Wheel: optional parent-only account and cloud sync (Supabase).
   - Only a parent ever signs in. Kids are nickname + emoji sub-profiles inside the household record.
   - Without signing in, the app is 100% local exactly as before.
   - Uses the locally bundled vendor/supabase.js (no scripts loaded from other websites). */

/* ======================= CONFIG =======================
   Paste your Supabase project URL and PUBLIC "anon" key here (Supabase: Project Settings → API).
   ONLY the "anon public" key. NEVER the "service_role" key: this file is public on GitHub and inside the app,
   and the service_role key would give anyone full access to every family's data.
   Leave both empty to ship the app with cloud sync switched off. */
const SUPABASE_URL = 'https://gmtzukstxahicuryvrky.supabase.co';       // e.g. 'https://abcdefghijklmnop.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_BThNnjH7BUhdpmK_5eSQ2Q_T1C6Z7T8';  // the long key labelled "anon" / "public"

// Where password-reset and email-confirmation links open (the hosted web version of the app).
const WEB_APP_URL = 'https://choreboardwheel.com/';
// Deep link the Android app listens for after Google sign-in (must also be in Supabase → Auth → URL Configuration).
const NATIVE_REDIRECT = 'com.choreboardapp.choreboard://auth-callback';

window.CloudSync = (() => {
  const Cap = window.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const P = (Cap && Cap.Plugins) || {};
  const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase && window.supabase.createClient);

  const PINRESET_KEY = 'choreBoard.pinResetGoogle.v1';
  const DEVICE_KEY = 'choreBoard.deviceId.v1', LINKED_KEY = 'choreBoard.linkedUser.v1', DIRTY_KEY = 'choreBoard.syncDirty.v1', SYNCED_AT_KEY = 'choreBoard.syncedAt.v1';
  let sb = null, user = null, H = null, channel = null, pushTimer = null, pending = null, pendingTimer = null;
  // BASE = the copy of the household this device last synced with the cloud, and the cloud's updated_at for it.
  // Saves only succeed if the cloud still holds that version; otherwise this device merges its own changes into the newer cloud copy.
  const BASE_KEY = 'choreBoard.syncBase.v1', BASEAT_KEY = 'choreBoard.syncBaseAt.v1';
  let state = 'off', linking = false, recoveryMode = false, readyResolve, armed = false, pushing = false, pushAgain = false;
  const ready = new Promise(r => { readyResolve = r; });

  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  let deviceId = ls.get(DEVICE_KEY);
  if (!deviceId) { deviceId = 'dev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); ls.set(DEVICE_KEY, deviceId); }

  const $ = id => document.getElementById(id);
  const msg = t => { const m = $('acctMsg'); if (m) m.textContent = t || ''; };
  const toast = t => { if (H && H.toast) H.toast(t); };

  /* ---------- household helpers ---------- */
  function isPristine(h) {
    return !(h.history || []).length && (h.kids || []).length <= 1 && !(h.kids || []).some(k => Number(k.points) > 0);
  }
  function sameData(a, b) {
    const pick = h => JSON.stringify([h.kids, h.chores, h.prizes, h.history]);
    return pick(a) === pick(b);
  }
  function unionById(cloud, local) {
    const m = new Map();
    (cloud || []).forEach(x => m.set(String(x.id), x));
    (local || []).forEach(x => { if (!m.has(String(x.id))) m.set(String(x.id), x); });
    return [...m.values()];
  }
  const nameKey = x => String((x && x.name) || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const eventKey = e => [e.type, e.kidId, e.date, e.choreId || '', e.prizeId || e.prizeName || ''].join('|');
  // The same player, chore or prize set up separately on two devices has two different ids. Pair them by name
  // and give this device's copy the account's id everywhere, so combining doesn't create doubles.
  function alignIds(cloud, local) {
    const map = new Map();
    ['kids', 'chores', 'prizes'].forEach(list => {
      const c = cloud[list] || [], l = local[list] || [];
      const cIds = new Set(c.map(x => String(x.id))), taken = new Set(l.map(x => String(x.id)).filter(id => cIds.has(id)));
      l.forEach(x => {
        if (cIds.has(String(x.id)) || !nameKey(x)) return;
        const m = c.find(y => !taken.has(String(y.id)) && nameKey(y) === nameKey(x));
        if (m) { taken.add(String(m.id)); map.set(String(x.id), String(m.id)); }
      });
    });
    if (!map.size) return { local, map };
    const id = v => String(v).split('|').map(part => map.get(part) || part).join('|');   // some keys are "chore|player"
    const walk = v => Array.isArray(v) ? v.map(walk)
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [id(k), walk(x)]))
      : typeof v === 'string' ? id(v) : v;
    const out = { ...local, kids: walk(local.kids || []), chores: walk(local.chores || []), prizes: walk(local.prizes || []), history: walk(local.history || []), extras: {} };
    Object.entries(local.extras || {}).forEach(([k, raw]) => { try { out.extras[k] = JSON.stringify(walk(JSON.parse(raw))); } catch (e) { out.extras[k] = raw; } });
    return { local: out, map };
  }
  // What this device's own history did to one player's points (entries the account has never seen).
  function deviceActivity(kidId, local, seen) {
    let points = 0, done = 0;
    const all = local.history || [], num = v => Number(v) || 0;
    all.forEach(e => {
      if (seen.has(eventKey(e))) return;
      if (e.type === 'familyPrize' && e.action === 'remove') {            // removing a family prize gives the points back
        const last = all.filter(x => x.type === 'familyPrize' && x.action === 'redeem' && x.fpId === e.fpId).map(x => String(x.date)).sort().pop() || '';
        all.forEach(x => { if (x.type === 'familyGive' && x.fpId === e.fpId && x.kidId === kidId && String(x.date) > last) points += num(x.points); });
      }
      if (e.kidId !== kidId) return;
      if (e.type === 'chore') { points += num(e.points); done++; }
      else if (e.type === 'penalty') points += num(e.points);
      else if (e.type === 'prize') points -= num(e.cost);
      else if (e.type === 'familyGive') points -= num(e.points);
    });
    return { points, done };
  }
  // First sign-in, "Combine both". Where something is on both sides the account's name and settings are kept,
  // and what was earned or spent on this device is added to that player's points.
  function merge(cloud, device) {
    const { local, map } = alignIds(cloud, device);
    const seen = new Set((cloud.history || []).map(eventKey)), joined = new Set(map.values());
    const lk = new Map((local.kids || []).map(k => [String(k.id), k]));
    const out = { ...local, ...cloud };
    out.kids = unionById(cloud.kids, local.kids).map(k => {
      const l = lk.get(String(k.id));
      if (!l || l === k) return k;
      const add = joined.has(String(k.id)) ? { points: Number(l.points) || 0, done: Number(l.completed) || 0 } : deviceActivity(String(k.id), local, seen);
      return { ...l, ...k, points: Math.max(0, (Number(k.points) || 0) + add.points), completed: Math.max(0, (Number(k.completed) || 0) + add.done),
        completedChores: [...new Set([...(k.completedChores || []), ...(l.completedChores || [])])] };
    });
    out.chores = unionById(cloud.chores, local.chores);
    out.prizes = unionById(cloud.prizes, local.prizes);
    const hm = new Map();
    [...(local.history || []), ...(cloud.history || [])].forEach(e => hm.set(eventKey(e), e));
    out.history = [...hm.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    out.parent_pin = cloud.parent_pin || local.parent_pin || '';
    out.is_premium = !!(cloud.is_premium || local.is_premium);
    const ex = {}, ce = cloud.extras || {}, le = local.extras || {};
    new Set([...Object.keys(ce), ...Object.keys(le)]).forEach(k => {
      let c = null, l = null;
      try { c = JSON.parse(ce[k]); } catch (e) {}
      try { l = JSON.parse(le[k]); } catch (e) {}
      if (c && l && typeof c === 'object' && typeof l === 'object' && !Array.isArray(c) && !Array.isArray(l)) ex[k] = JSON.stringify({ ...l, ...c });
      else ex[k] = ce[k] != null ? ce[k] : le[k];
    });
    out.extras = ex;
    return out;
  }

  /* ---------- status ---------- */
  function setState(s) {
    state = s;
    const sum = $('syncSummary');
    let text = 'Not signed in. Everything is saved on this device only.';
    if (!configured) text = 'Cloud sync is not set up in this version. Everything is saved on this device.';
    else if (user) {
      const at = ls.get(SYNCED_AT_KEY);
      const when = at ? new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
      text = s === 'offline' ? 'Signed in. Changes will sync when you are back online.'
        : s === 'syncing' ? 'Signed in. Syncing…'
        : 'Signed in. Synced across your devices' + (when ? ' (last ' + when + ')' : '') + '.';
    }
    if (sum) sum.textContent = text;
    const st = $('acctStatus'); if (st) st.textContent = text;
  }

  /* ---------- three-way merge (base = last synced copy, local = this device, remote = cloud) ---------- */
  const J = x => JSON.stringify(x === undefined ? null : x);
  const strip = d => { const c = { ...(d || {}) }; delete c.device; delete c.format; return c; };
  function getBase() { try { return JSON.parse(ls.get(BASE_KEY)); } catch (e) { return null; } }
  function setBase(data, at) { ls.set(BASE_KEY, JSON.stringify(strip(data))); if (at) ls.set(BASEAT_KEY, at); }
  function clearBase() { ls.del(BASE_KEY); ls.del(BASEAT_KEY); }
  function mergeFields(b, l, r) {
    b = b || {}; l = l || {}; const out = { ...(r || {}) };
    new Set([...Object.keys(b), ...Object.keys(l)]).forEach(k => {
      if (J(l[k]) !== J(b[k])) { if (k in l) out[k] = l[k]; else delete out[k]; }
    });
    return out;
  }
  function mergeKid(b, l, r) {
    const o = mergeFields(b, l, r);
    o.points = Number(r.points || 0) + (Number(l.points || 0) - Number(b.points || 0));
    o.completed = Math.max(0, Number(r.completed || 0) + (Number(l.completed || 0) - Number(b.completed || 0)));
    const bs = new Set(b.completedChores || []), lset = new Set(l.completedChores || []), cc = new Set(r.completedChores || []);
    (l.completedChores || []).forEach(id => { if (!bs.has(id)) cc.add(id); });
    (b.completedChores || []).forEach(id => { if (!lset.has(id)) cc.delete(id); });
    o.completedChores = [...cc];
    return o;
  }
  function mergeList(b, l, r, kids) {
    const idx = a => new Map((a || []).map(x => [String(x.id), x]));
    const B = idx(b), L = idx(l), R = idx(r), out = [];
    (r || []).forEach(x => {
      const id = String(x.id);
      if (B.has(id) && !L.has(id)) return;                                     // deleted on this device
      if (B.has(id) && L.has(id) && J(L.get(id)) !== J(B.get(id)))             // changed on this device
        out.push(kids ? mergeKid(B.get(id), L.get(id), x) : mergeFields(B.get(id), L.get(id), x));
      else out.push(x);                                                        // unchanged here: keep the cloud's version
    });
    (l || []).forEach(x => { const id = String(x.id); if (!B.has(id) && !R.has(id)) out.push(x); });   // added on this device
    return out;
  }
  function threeWay(base, local, remote) {
    const b = strip(base), l = strip(local), r = strip(remote), out = { ...r };
    out.kids = mergeList(b.kids, l.kids, r.kids, true);
    out.chores = mergeList(b.chores, l.chores, r.chores, false);
    out.prizes = mergeList(b.prizes, l.prizes, r.prizes, false);
    const hk = e => [e.type, e.kidId, e.date, e.choreId || '', e.prizeId || e.prizeName || ''].join('|');
    const bh = new Set((b.history || []).map(hk)), rh = new Set((r.history || []).map(hk));
    out.history = [...(r.history || []), ...(l.history || []).filter(e => !bh.has(hk(e)) && !rh.has(hk(e)))]
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));
    ['parent_pin', 'is_premium', 'default_points', 'household_id'].forEach(k => { out[k] = J(l[k]) !== J(b[k]) ? l[k] : r[k]; });
    const be = b.extras || {}, le = l.extras || {}, re = r.extras || {}, ex = { ...re };
    new Set([...Object.keys(be), ...Object.keys(le)]).forEach(k => {
      if (le[k] === be[k]) return;                                             // not changed on this device
      let bo = null, lo = null, ro = null;
      try { bo = JSON.parse(be[k]); lo = JSON.parse(le[k]); ro = JSON.parse(re[k]); } catch (e) {}
      const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
      if (isObj(lo) && isObj(ro)) ex[k] = JSON.stringify(mergeFields(isObj(bo) ? bo : {}, lo, ro));
      else if (k in le) ex[k] = le[k]; else delete ex[k];
    });
    out.extras = ex;
    return out;
  }

  /* ---------- cloud reads/writes ---------- */
  async function fetchRow() {
    const { data, error } = await sb.from('households').select('data,updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function push() {
    clearTimeout(pushTimer); pushTimer = null;
    if (!user || linking) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true; setState('syncing');
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const snap = H.adapter.toHousehold(); snap.format = 1; snap.device = deviceId;
        const baseAt = ls.get(BASEAT_KEY);
        const res = baseAt
          // Only overwrite the version this device last saw. If another device saved since, nothing is written.
          ? await sb.from('households').update({ data: snap }).eq('user_id', user.id).eq('updated_at', baseAt).select('updated_at')
          : await sb.from('households').insert({ user_id: user.id, data: snap }).select('updated_at');
        if (res.error && res.error.code !== '23505') throw res.error;
        const rows = res.data || [];
        if (!res.error && rows.length) {
          setBase(snap, rows[0].updated_at); ls.del(DIRTY_KEY); ls.set(SYNCED_AT_KEY, new Date().toISOString());
          setState('synced'); return;
        }
        // Another device saved first: combine this device's changes into the newer cloud copy, then try again.
        const row = await fetchRow();
        if (!row) { clearBase(); continue; }
        if (!H.canApply()) { ls.set(DIRTY_KEY, '1'); clearTimeout(pushTimer); pushTimer = setTimeout(push, 2500); setState('syncing'); return; }
        const base = getBase();
        const merged = base ? threeWay(base, snap, row.data) : strip(row.data);   // no saved base (first run after update): the cloud copy wins
        H.adapter.fromHousehold(merged); H.reload();
        setBase(row.data, row.updated_at);
        if (!base) { ls.del(DIRTY_KEY); setState('synced'); return; }
      }
      throw new Error('Too many save conflicts');
    } catch (e) { ls.set(DIRTY_KEY, '1'); setState('offline'); console.warn('ChoreBoard sync push', e); }
    finally { pushing = false; if (pushAgain) { pushAgain = false; schedulePush(); } }
  }
  function schedulePush() {
    if (!user || !armed) return;               // ignore saves made while the app is still starting up / linking
    ls.set(DIRTY_KEY, '1');
    clearTimeout(pushTimer); pushTimer = setTimeout(push, 600);
  }
  function applyRow(row, force) {
    if (!row || !row.data) return;
    if (!force && ls.get(DIRTY_KEY) === '1') return;               // this device has unsaved changes; push() will merge them
    if (!force && row.updated_at && row.updated_at === ls.get(BASEAT_KEY)) return;   // already have this version
    if (!force && !H.canApply()) {                                 // mid-spin or Configure open: try again shortly
      pending = row; clearTimeout(pendingTimer);
      pendingTimer = setTimeout(() => { const r = pending; pending = null; applyRow(r, force); }, 2000);
      return;
    }
    H.adapter.fromHousehold(row.data);
    H.reload();
    setBase(row.data, row.updated_at);
    ls.set(SYNCED_AT_KEY, new Date().toISOString());
    setState('synced');
  }
  async function pull() {
    if (!user || linking) return;
    if (ls.get(DIRTY_KEY) === '1') { await push(); return; }
    try { const row = await fetchRow(); if (row) applyRow(row); else { clearBase(); await push(); } setState('synced'); }
    catch (e) { setState('offline'); }
  }
  function subscribe() {
    if (channel) { try { sb.removeChannel(channel); } catch (e) {} channel = null; }
    if (!user) return;
    channel = sb.channel('household-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'households', filter: 'user_id=eq.' + user.id }, p => {
        if (p.eventType === 'DELETE') return;
        const row = p.new;
        if (row && row.data && row.data.device === deviceId) return; // our own change
        applyRow(row);
      })
      .subscribe();
  }

  /* ---------- first sign-in on this device ---------- */
  function describe(h) {
    const kids = (h.kids || []).map(k => (k.name || 'Player') + ' ' + (Number(k.points) || 0) + ' pts');
    return kids.length > 4 ? kids.slice(0, 4).join(', ') + ' and ' + (kids.length - 4) + ' more' : kids.join(', ') || 'No players';
  }
  function askMerge(local, row) {
    return new Promise(resolve => {
      let done = false;
      const finish = v => { if (done) return; done = true; clearInterval(watch); H.close('mergeBackdrop'); resolve(v); };
      $('mergeDeviceInfo').textContent = describe(local);
      $('mergeAccountInfo').textContent = describe(row.data || {});
      $('mergeCombine').onclick = () => finish('merge');
      $('mergeCloud').onclick = () => finish('cloud');
      $('mergeDevice').onclick = () => { if (confirm('Replace everything in your parent account with what is on this device? Your other signed-in devices will change too. This can\'t be undone.')) finish('device'); };
      $('mergeCancel').onclick = () => finish('cancel');
      H.open('mergeBackdrop');
      // Closed with Back, Escape or a tap outside: never pick for the parent.
      const watch = setInterval(() => { if ($('mergeBackdrop').style.display !== 'flex') finish('cancel'); }, 300);
    });
  }
  async function linkDevice() {
    linking = true; setState('syncing');
    try {
      const row = await fetchRow();
      const local = H.adapter.toHousehold();
      if (ls.get(LINKED_KEY) === user.id) {
        linking = false;
        if (!row) { clearBase(); await push(); }
        else if (ls.get(DIRTY_KEY) === '1') await push();      // safe: merges with the newer cloud copy instead of overwriting it
        else applyRow(row, true);
      } else if (!row) {
        linking = false; ls.set(LINKED_KEY, user.id); clearBase(); await push();
        toast('Your household is now saved to your parent account.');
      } else if (isPristine(local) || sameData(local, row.data || {})) {
        ls.set(LINKED_KEY, user.id); linking = false; ls.del(DIRTY_KEY); applyRow(row, true);
        toast('Your household was loaded from your parent account.');
      } else {
        const choice = await askMerge(local, row);
        if (choice === 'cancel') {
          linking = false; await sb.auth.signOut({ scope: 'local' });
          toast('Nothing was changed. This device is signed out.'); return;
        }
        ls.set(LINKED_KEY, user.id); linking = false; ls.del(DIRTY_KEY);
        setBase(row.data, row.updated_at);
        if (choice === 'merge') {
          H.adapter.fromHousehold(merge(row.data || {}, local)); H.reload(); await push();
          toast('Combined. This device and your account now match.');
        } else if (choice === 'device') {
          await push(); toast(state === 'synced' ? 'Your account now uses this device\u2019s data.' : 'Your account will update when you are back online.');
        } else { applyRow(row, true); toast('This device now uses your parent account’s household.'); }
      }
      armed = true; subscribe(); setState('synced');
    } catch (e) { linking = false; armed = true; setState('offline'); console.warn('ChoreBoard link', e); }
  }

  async function startGoogle() {
    if (isNative) {
      if (!P.Browser) throw new Error('Google sign-in needs the Browser add-on in this build (npm install @capacitor/browser).');
      const { data, error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true } });
      if (error) throw error;
      await P.Browser.open({ url: data.url });
    } else {
      const back = location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : WEB_APP_URL;
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
      if (error) throw error;
    }
  }
  const providers = () => ((user && user.app_metadata && user.app_metadata.providers) || (user && user.app_metadata && user.app_metadata.provider ? [user.app_metadata.provider] : []));

  /* ---------- Forgot PIN: the parent proves it's them with their account ---------- */
  async function confirmPassword(pw) {
    if (!user || !user.email) return 'Not signed in.';
    const { data, error } = await sb.auth.signInWithPassword({ email: user.email, password: pw });
    if (error) return error.message || 'Incorrect password.';
    if (!data || !data.user || data.user.id !== user.id) return 'That is a different account.';
    return null;
  }
  async function confirmWithGoogle() {
    if (!user) return 'Not signed in.';
    ls.set(PINRESET_KEY, String(Date.now()));
    try { await startGoogle(); return null; } catch (e) { ls.del(PINRESET_KEY); return e.message || 'Google sign-in did not start.'; }
  }

  /* ---------- account screen ---------- */
  function show(section) {
    ['acctOff', 'acctOut', 'acctIn', 'acctReset'].forEach(id => { const el = $(id); if (el) el.hidden = id !== section; });
  }
  function renderAccount() {
    msg('');
    if (!configured) return show('acctOff');
    if (recoveryMode) return show('acctReset');
    if (user) { $('acctWho').textContent = 'Signed in as ' + (user.email || 'parent'); show('acctIn'); setState(state === 'off' ? 'synced' : state); }
    else show('acctOut');
  }
  function openAccount() { renderAccount(); H.open('accountBackdrop'); }
  const creds = () => ({ email: ($('acctEmail').value || '').trim(), password: $('acctPass').value || '' });
  async function guard(fn) { try { await fn(); } catch (e) { msg(e && e.message ? e.message : 'Something went wrong. Please try again.'); } }

  function wireUI() {
    $('acctSignIn').onclick = () => guard(async () => {
      const c = creds(); if (!c.email || !c.password) return msg('Enter your email and password.');
      msg('Signing in…');
      const { error } = await sb.auth.signInWithPassword(c); if (error) throw error;
      msg('');
    });
    $('acctSignUp').onclick = () => guard(async () => {
      if (!$('acctAdult').checked) return msg('Only a parent or guardian (18 or older) can create an account. Tick the box above to confirm.');
      const c = creds(); if (!c.email || c.password.length < 8) return msg('Enter your email and a password of at least 8 characters.');
      msg('Creating your parent account…');
      const { data, error } = await sb.auth.signUp({ ...c, options: { emailRedirectTo: WEB_APP_URL } }); if (error) throw error;
      msg(data.session ? '' : 'Check your email and tap the confirmation link, then come back and sign in here.');
    });
    $('acctForgot').onclick = () => guard(async () => {
      const email = ($('acctEmail').value || '').trim(); if (!email) return msg('Type your email above first.');
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: WEB_APP_URL }); if (error) throw error;
      msg('If that email has an account, a reset link is on its way. Open it on any device to choose a new password.');
    });
    $('acctGoogle').onclick = () => guard(async () => {
      if (!$('acctAdult').checked) return msg('Only a parent or guardian (18 or older) can use a parent account. Tick the box above to confirm.');
      await startGoogle();
    });
    $('acctSyncNow').onclick = () => guard(async () => { msg('Syncing…'); await pull(); msg('Up to date.'); });
    $('acctSignOut').onclick = () => guard(async () => {
      if (ls.get(DIRTY_KEY) === '1') await push();
      await sb.auth.signOut({ scope: 'local' }); msg('Signed out. This device keeps a copy and works offline.');
    });
    $('acctDelete').onclick = () => guard(async () => {
      if (($('acctDeleteConfirm').value || '').trim().toUpperCase() !== 'DELETE') return msg('Type DELETE in the box to confirm.');
      msg('Deleting your account…');
      const { error } = await sb.rpc('delete_my_account'); if (error) throw error;
      ls.del(LINKED_KEY); ls.del(DIRTY_KEY); ls.del(SYNCED_AT_KEY); clearBase();
      await sb.auth.signOut();
      $('acctDeleteConfirm').value = '';
      msg('Your parent account and cloud data were deleted. This device still has its local copy.');
    });
    $('acctSetPass').onclick = () => guard(async () => {
      const pw = $('acctNewPass').value || ''; if (pw.length < 8) return msg('Use at least 8 characters.');
      const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw error;
      recoveryMode = false; $('acctNewPass').value = ''; renderAccount(); msg('Password changed.');
      if (user && !channel) await linkDevice();
    });
  }

  /* ---------- auth state ---------- */
  async function onAuth(event, session) {
    const next = session && session.user ? session.user : null;
    if (event === 'SIGNED_IN' && next) {
      const t = Number(ls.get(PINRESET_KEY) || 0);
      if (t && Date.now() - t < 10 * 60000 && next.id === ls.get(LINKED_KEY)) {
        ls.del(PINRESET_KEY);
        setTimeout(() => { if (H && H.pinResetVerified) H.pinResetVerified(); }, 400);
      }
    }
    if (event === 'PASSWORD_RECOVERY') { recoveryMode = true; user = next; openAccount(); return; }
    const changed = (next && next.id) !== (user && user.id);
    user = next;
    if (!user) {
      if (channel) { try { sb.removeChannel(channel); } catch (e) {} channel = null; }
      armed = false; ls.del(LINKED_KEY); clearBase(); setState('off');
    } else if (changed) {
      await linkDevice();
    }
    if ($('accountBackdrop') && $('accountBackdrop').style.display === 'flex') renderAccount();
    if (event === 'INITIAL_SESSION') {
      // Startup: the first pull is done, so the midnight-reset check can run on fresh data.
      if (location.hash && /access_token|error_description/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
      readyResolve();
    }
  }

  function init(hooks) {
    H = hooks;
    setState('off');
    if (!configured) { readyResolve(); return; }
    wireUI();
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isNative }
    });
    H.adapter.onChange(schedulePush);

    // Android: Google sign-in comes back through the deep link with the tokens in the URL.
    if (isNative && P.App && P.App.addListener) {
      P.App.addListener('appUrlOpen', async ({ url }) => {
        if (!url || url.indexOf(NATIVE_REDIRECT) !== 0) return;
        try { if (P.Browser && P.Browser.close) await P.Browser.close(); } catch (e) {}
        const u = new URL(url), q = new URLSearchParams((u.hash || '').replace(/^#/, '') || u.search.slice(1));
        if (q.get('error_description')) { toast(q.get('error_description')); return; }
        const access_token = q.get('access_token'), refresh_token = q.get('refresh_token');
        if (access_token && refresh_token) {
          const { error } = await sb.auth.setSession({ access_token, refresh_token });
          if (error) toast('Google sign-in did not finish. Please try again.');
        }
      });
    }
    sb.auth.onAuthStateChange((event, session) => { setTimeout(() => onAuth(event, session), 0); });

    // Keep devices current when the app comes back to the front or the network returns.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); else if (pushTimer) push(); });
    window.addEventListener('pagehide', () => { if (pushTimer) push(); });
    window.addEventListener('online', () => pull());
    setInterval(() => { if (user && !document.hidden) pull(); }, 60000);

    setTimeout(readyResolve, 8000); // never block the app for long when offline
  }

  return {
    init, openAccount,
    whenReady: () => ready,
    isConfigured: () => configured,
    isSignedIn: () => !!user,
    // Signed in AND this device is linked to that parent's household (required for Forgot PIN).
    isLinkedSignedIn: () => !!(user && ls.get(LINKED_KEY) === user.id),
    currentEmail: () => (user && user.email) || '',
    usesGoogle: () => providers().indexOf('google') >= 0,
    usesPassword: () => providers().indexOf('email') >= 0 || !providers().length,
    confirmPassword, confirmWithGoogle
  };
})();
