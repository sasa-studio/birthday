// 生日卡內容 ⇄ 網址編碼。內容放在 # 後面，不會送到伺服器。
// 格式：#d=<base64url(JSON {v:1,t:壽星,f:寄件人,m:祝福})>
// 瀏覽器與 Node（測試）共用。
(function (root) {
  const LIMIT = { t: 12, f: 12, m: 120 };

  // 清掉控制字元、頭尾空白，並依「字」（不是 UTF-16 單位）截斷，避免切壞表情符號
  function clean(s, max) {
    if (typeof s !== 'string') return '';
    const t = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u2028\u2029]/g, '').trim();
    return Array.from(t).slice(0, max).join('');
  }

  function toB64url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromB64url(s) {
    const b = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  }

  function encode(card) {
    const c = { v: 1, t: clean(card.t, LIMIT.t), f: clean(card.f, LIMIT.f), m: clean(card.m, LIMIT.m) };
    return toB64url(JSON.stringify(c));
  }

  // 解不開或缺欄位就回 null（顯示「邀請函破掉了」）
  function decode(s) {
    try {
      if (typeof s !== 'string' || !/^[A-Za-z0-9_-]{1,2000}$/.test(s)) return null;
      const o = JSON.parse(fromB64url(s));
      if (!o || o.v !== 1) return null;
      const c = { t: clean(o.t, LIMIT.t), f: clean(o.f, LIMIT.f), m: clean(o.m, LIMIT.m) };
      return c.t && c.f && c.m ? c : null;
    } catch (e) {
      return null;
    }
  }

  // 從 location.hash 取出 d=
  function fromHash(hash) {
    const m = /(?:^#|&)d=([^&]*)/.exec(hash || '');
    return m ? m[1] : null;
  }

  const api = { encode, decode, fromHash, clean, LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Card = api;
})(this);
