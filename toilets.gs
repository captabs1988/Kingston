/**
 * Terminal Kingston: TOILET REPORTS (separate small script)
 * Customers scan the QR code in a toilet, rate it, and the report lands here.
 * It writes to the "Toilet Reports" tab of the Kingston Checklist Google Sheet.
 * It ONLY accepts toilet reports, so its link can safely sit in the public page.
 *
 * Setup: script.google.com > New project > paste this > Save >
 *        Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone > Deploy.
 */
const SHEET_ID = '10W2RWifiBdDLtwJLI3hvv9FcyCwvlSaCt4m3GpWkyMc';   // Kingston Checklist sheet
const TAB = 'Toilet Reports';
const TZ = 'Europe/London';
const EMAIL_ON_BAD = true;          // email you when a toilet is reported Dirty or Very bad
const TOILETS = {   // code in the QR link -> the exact spot staff see (customers only see Ladies, Gents or Accessible)
  l1: 'Ladies left cubicle', l2: 'Ladies right cubicle', lm: 'Ladies mirror',
  g1: 'Gents left cubicle',  g2: 'Gents right cubicle',  gm: 'Gents mirror',
  a: 'Accessible',
  ladies: 'Ladies', gents: 'Gents', accessible: 'Accessible'   // the first 3 QR codes still work
};
const RATINGS = { clean: 'Clean', ok: 'OK', dirty: 'Dirty', bad: 'Very bad' };
const ISSUES = ['No toilet paper', 'No soap', 'No hand towels', 'Wet floor', 'Blocked toilet', 'Bad smell', 'Bin full', 'Dirty seat or floor', 'Dirty sink or mirror', 'Lock broken', 'Something broken'];
const HEAD = ['ID', 'Date', 'Time', 'Toilet', 'Rating', 'Issues', 'Comment', 'Status', 'Cleaned by', 'Cleaned at', 'Minutes to fix'];

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.action === 'report') return json(report(p));
    if (p.action === 'done')   return json(done(p));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) { return json({ ok: false, error: String(err) }); }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'open') return json({ ok: true, now: stamp().iso, reports: rows(2).filter(r => r.status === 'OPEN') });
    if (p.action === 'list') return json({ ok: true, now: stamp().iso, reports: rows(Math.min(Number(p.days) || 30, 120)) });
    return json({ ok: true, msg: 'Terminal Kingston toilet reports are running' });
  } catch (err) { return json({ ok: false, error: String(err) }); }
}

/* ---------- a customer report ---------- */
function report(p) {
  const toilet = TOILETS[p.toilet], rating = RATINGS[p.rating];
  if (!toilet || !rating) return { ok: false, error: 'bad toilet or rating' };
  const issues = (Array.isArray(p.issues) ? p.issues : []).filter(i => ISSUES.indexOf(i) >= 0);
  const comment = safe(String(p.comment || '').slice(0, 300));
  const bad = p.rating === 'dirty' || p.rating === 'bad';

  // spam guards: one report per phone per toilet every 3 minutes, max 20 per toilet per 10 minutes
  const cache = CacheService.getScriptCache();
  const dKey = 'd:' + String(p.device || '').slice(0, 12) + ':' + p.toilet;
  if (p.device && cache.get(dKey)) return { ok: true, skipped: true };
  const nKey = 'n:' + p.toilet, n = Number(cache.get(nKey) || 0);
  if (n >= 20) return { ok: true, skipped: true };
  cache.put(dKey, '1', 180); cache.put(nKey, String(n + 1), 600);

  const t = stamp(), id = 'L' + Date.now().toString(36);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { sheet().appendRow([id, t.date, t.time, toilet, rating, issues.join(', '), comment, bad ? 'OPEN' : '', '', '', '']); }
  finally { lock.releaseLock(); }

  if (bad && EMAIL_ON_BAD && !cache.get('mail:' + p.toilet)) {
    cache.put('mail:' + p.toilet, '1', 600);   // at most one email per toilet every 10 minutes
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
        'Toilet report: ' + toilet + ' is ' + rating.toUpperCase(),
        toilet + ' reported ' + rating + ' at ' + t.time + '.\n' +
        (issues.length ? 'Problems: ' + issues.join(', ') + '\n' : '') +
        (comment ? 'Customer says: ' + comment + '\n' : '') +
        '\nIt shows on the checklist app until a staff member taps Cleaned.');
    } catch (err) {}
  }
  return { ok: true, id: id };
}

/* ---------- staff tap "Cleaned" in the checklist app ---------- */
function done(p) {
  const toilet = TOILETS[p.toilet]; if (!toilet) return { ok: false, error: 'bad toilet' };
  const who = safe(String(p.name || 'Staff').slice(0, 40)), t = stamp(), sh = sheet();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let n = 0;
  try {
    const v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (v[i][3] === toilet && v[i][7] === 'OPEN') {
        const mins = Math.max(0, Math.round((Date.now() - when(txt(v[i][1], 'yyyy-MM-dd'), txt(v[i][2], 'HH:mm'))) / 60000));
        sh.getRange(i + 1, 8, 1, 4).setValues([['DONE', who, t.date + ' ' + t.time, mins]]); n++;
      }
    }
  } finally { lock.releaseLock(); }
  return { ok: true, cleared: n };
}

/* ---------- helpers ---------- */
function rows(days) {
  const v = sheet().getDataRange().getValues(), from = Utilities.formatDate(new Date(Date.now() - (days - 1) * 864e5), TZ, 'yyyy-MM-dd');
  return v.slice(1).map(r => { r[1] = txt(r[1], 'yyyy-MM-dd'); r[2] = txt(r[2], 'HH:mm'); return r; }).filter(r => r[1] >= from).map(r => ({
    id: String(r[0]), date: r[1], time: r[2], toilet: String(r[3]), rating: String(r[4]),
    issues: String(r[5]), comment: String(r[6]), status: String(r[7]), doneBy: String(r[8]), doneAt: String(r[9]), mins: r[10] === '' ? null : Number(r[10])
  }));
}
function sheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#1F3D33').setFontColor('#ffffff');
    sh.getRange('A:J').setNumberFormat('@');   // keep dates and times as plain text
    sh.setFrozenRows(1);
  }
  return sh;
}
function stamp() { const d = new Date(); return { date: Utilities.formatDate(d, TZ, 'yyyy-MM-dd'), time: Utilities.formatDate(d, TZ, 'HH:mm'), iso: Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm:ss") }; }
function when(date, time) {   // a London date + time as a real moment
  const off = Utilities.formatDate(new Date(), TZ, 'XXX');
  return new Date(String(date) + 'T' + String(time) + ':00' + off).getTime();
}
function txt(x, fmt) { return x instanceof Date ? Utilities.formatDate(x, TZ, fmt) : String(x); }   // in case the Sheet turned text into a date
function safe(s) { s = s.replace(/[\u0000-\u001f]/g, ' ').trim(); return /^[=+\-@]/.test(s) ? "'" + s : s; }   // stops a comment acting as a formula
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Run once from the editor (▷ Run) to create the tab and allow email. */
function setup() { sheet(); Logger.log('Ready: ' + Session.getEffectiveUser().getEmail()); }
