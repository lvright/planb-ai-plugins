/*! Bundled by fabbox-office · includes @office-kit/pptx (MIT) and fflate (MIT). See THIRD_PARTY_NOTICES.md. */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// plugins/fabbox/fabbox-office/host/pptx/render.js
var render_exports = {};
__export(render_exports, {
  SLIDE_H: () => SLIDE_H,
  SLIDE_W: () => SLIDE_W,
  THEMES: () => THEMES,
  renderDeck: () => renderDeck
});
module.exports = __toCommonJS(render_exports);

// node_modules/fflate/esm/index.mjs
var import_module = require("module");
var require2 = (0, import_module.createRequire)("/");
var _a;
var Worker;
var isMarkedAsUntransferable;
try {
  _a = require2("worker_threads"), Worker = _a.Worker, isMarkedAsUntransferable = _a.isMarkedAsUntransferable;
} catch (e) {
}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i = 0; i < 31; ++i) {
    b[i] = start += 1 << eb[i - 1];
  }
  var r = new i32(b[30]);
  for (var i = 1; i < 30; ++i) {
    for (var j = b[i]; j < b[i + 1]; ++j) {
      r[j] = j - b[i] << 5 | i;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i = 0;
  var l = new u16(mb);
  for (; i < s; ++i) {
    if (cd[i])
      ++l[cd[i] - 1];
  }
  var le = new u16(mb);
  for (i = 1; i < mb; ++i) {
    le[i] = le[i - 1] + l[i - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        var sv = i << 4 | cd[i];
        var r_1 = mb - cd[i];
        var v = le[cd[i] - 1]++ << r_1;
        for (var m2 = v | (1 << r_1) - 1; v <= m2; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m2 = a[0];
  for (var i = 1; i < a.length; ++i) {
    if (a[i] > m2)
      m2 = a[i];
  }
  return m2;
};
var bits = function(d, p, m2) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m2;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0;
  if (!sl || st.f && !st.l)
    return buf || new u8(0);
  var noBuf = !buf;
  var resize = noBuf || st.i != 2;
  var noSt = st.i;
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  var tbts = sl * 8;
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, t), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i = 0; i < hcLen; ++i) {
          clt[clim[i]] = bits(dat, pos + i * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i = 0; i < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i = sym - 257, b = fleb[i];
          add = bits(dat, pos, (1 << b) - 1) + fl[i];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final);
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i = 0; i < d.length; ++i) {
    if (d[i])
      t.push({ s: i, f: d[i] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (!s)
    return { t: et, l: 0 };
  if (s == 1) {
    var v = new u8(t[0].s + 1);
    v[t[0].s] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i2].f ? i0++ : i2++];
    r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i = 1; i < s; ++i) {
    if (t2[i].s > maxSym)
      maxSym = t2[i].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i < s; ++i) {
      var i2_1 = t2[i].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i;
    }
    for (; i >= 0 && dt; --i) {
      var i2_3 = t2[i].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i = 1; i <= s; ++i) {
    if (c[i] == cln && i != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i = 0; i < cl.length; ++i)
    l += cf[i] * cl[i];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s & 255;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i = 0; i < s; ++i)
    out[o + i + 4] = dat[i];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i = 0; i < lclt.length; ++i)
    ++lcfreq[lclt[i] & 31];
  for (var i = 0; i < lcdt.length; ++i)
    ++lcfreq[lcdt[i] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i = 0; i < nlcc; ++i)
      wbits(out, p + 3 * i, lct[clim[i]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i = 0; i < clct.length; ++i) {
        var len = clct[i] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i = 0; i < li; ++i) {
    var sym = syms[i];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z || dat.length;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i2) {
      return (dat[i2] ^ dat[i2 + 1] << bs1_1 ^ dat[i2 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
    for (; i + 2 < s; ++i) {
      var hv = hsh(i);
      var imod = i & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i) {
        var rem = s - i;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
          li = lc_1 = eb = 0, bs = i;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i + l] == dat[i + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i];
          ++lf[dat[i]];
        }
      }
    }
    for (i = Math.max(i, wi); i < s; ++i) {
      syms[li++] = dat[i];
      ++lf[dat[i]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i, st.w = wi;
    }
  } else {
    for (var i = st.w || 0; i < s + lst; i += 65535) {
      var e = i + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ (function() {
  var t = new Int32Array(256);
  for (var i = 0; i < 256; ++i) {
    var c = i, k = 9;
    while (--k)
      c = (c & 1 && -306674912) ^ c >>> 1;
    t[i] = c;
  }
  return t;
})();
var crc = function() {
  var c = -1;
  return {
    p: function(d) {
      var cr = c;
      for (var i = 0; i < d.length; ++i)
        cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
      c = cr;
    },
    d: function() {
      return ~c;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
  var o = {};
  for (var k in a)
    o[k] = a[k];
  for (var k in b)
    o[k] = b[k];
  return o;
};
var wbytes = function(d, b, v) {
  for (; v; ++b)
    d[b] = v, v >>>= 8;
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
var Inflate = /* @__PURE__ */ (function() {
  function Inflate2(opts, cb) {
    if (typeof opts == "function")
      cb = opts, opts = {};
    this.ondata = cb;
    var dict = opts && opts.dictionary && opts.dictionary.subarray(-32768);
    this.s = { i: 0, b: dict ? dict.length : 0 };
    this.o = new u8(32768);
    this.p = new u8(0);
    if (dict)
      this.o.set(dict);
  }
  Inflate2.prototype.e = function(c) {
    if (!this.ondata)
      err(5);
    if (this.d)
      err(4);
    if (!this.p.length)
      this.p = c;
    else if (c.length) {
      var n = new u8(this.p.length + c.length);
      n.set(this.p), n.set(c, this.p.length), this.p = n;
    }
  };
  Inflate2.prototype.c = function(final) {
    this.s.i = +(this.d = final || false);
    var bts = this.s.b;
    var dt = inflt(this.p, this.s, this.o);
    this.ondata(slc(dt, bts, this.s.b), this.d);
    this.o = slc(dt, this.s.b - 32768), this.s.b = this.o.length;
    this.p = slc(this.p, this.s.p / 8 | 0), this.s.p &= 7;
  };
  Inflate2.prototype.push = function(chunk, final) {
    this.e(chunk), this.c(final);
  };
  return Inflate2;
})();
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var fltn = function(d, p, t, o) {
  for (var k in d) {
    var val = d[k], n = p + k, op = o;
    if (Array.isArray(val))
      op = mrg(o, val[1]), val = val[0];
    if (ArrayBuffer.isView(val))
      t[n] = [val, op];
    else {
      t[n += "/"] = [new u8(0), op];
      fltn(val, n, t, o);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i = 0; ; ) {
    var c = d[i++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i + eb > d.length)
      return { s: r, r: slc(d, i - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i++] & 63) << 12 | (d[i++] & 63) << 6 | d[i++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i++] & 63) << 6 | d[i++] & 63);
  }
};
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i = 0; i < str.length; ++i)
      ar_1[i] = str.charCodeAt(i);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i = 0; i < l; ++i) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i = 0; i < dat.length; i += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i, i + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var exfl = function(ex) {
  var le = 0;
  if (ex) {
    for (var k in ex) {
      var l = ex[k].length;
      if (l > 65535)
        err(9);
      le += l + 4;
    }
  }
  return le;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
  var fl2 = fn.length, ex = f.extra, col = co && co.length;
  var exl = exfl(ex);
  wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
  if (ce != null)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c != -1) {
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c < 0 ? -c - 2 : c);
    wbytes(d, b + 8, f.size);
  }
  wbytes(d, b + 12, fl2);
  wbytes(d, b + 14, exl), b += 16;
  if (ce != null) {
    wbytes(d, b, col);
    wbytes(d, b + 6, f.attrs);
    wbytes(d, b + 10, ce), b += 14;
  }
  d.set(fn, b);
  b += fl2;
  if (exl) {
    for (var k in ex) {
      var exf = ex[k], l = exf.length;
      wbytes(d, b, +k);
      wbytes(d, b + 2, l);
      d.set(exf, b + 4), b += 4 + l;
    }
  }
  if (col)
    d.set(co, b), b += col;
  return b;
};
var wzf = function(o, b, c, d, e) {
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c);
  wbytes(o, b + 10, c);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r = {};
  var files = [];
  fltn(data, "", r, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r) {
    var _a2 = r[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m2 = com && strToU8(com), ms = m2 && m2.length;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c = crc();
    c.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c.d(),
      c: d,
      f,
      m: m2,
      u: s != fn.length || m2 && com.length != ms,
      o,
      compression
    }));
    o += 30 + s + exl + l;
    tot += 76 + 2 * (s + exl) + (ms || 0) + l;
  }
  var out = new u8(tot + 22), oe = o, cdl = tot - o;
  for (var i = 0; i < files.length; ++i) {
    var f = files[i];
    wzh(out, f.o, f, f.f, f.u, f.c.length);
    var badd = 30 + f.f.length + exfl(f.extra);
    out.set(f.c, f.o + badd);
    wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m), o += 16 + badd + (f.m ? f.m.length : 0);
  }
  wzf(out, o, files.length, cdl, oe);
  return out;
}

// node_modules/@office-kit/pptx/dist/api-B5-Bdn3_.js
var EMU_PER_INCH = 914400;
var inches = (n) => Math.round(n * EMU_PER_INCH);
var emu = (n) => Math.round(n);
var OFFICE_DOC = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
var PACKAGE = "http://schemas.openxmlformats.org/package/2006/relationships";
var MS_2007 = "http://schemas.microsoft.com/office/2007/relationships";
var MS_2018_10 = "http://schemas.microsoft.com/office/2018/10/relationships";
var REL_TYPES = {
  officeDocument: `${OFFICE_DOC}/officeDocument`,
  coreProperties: `${PACKAGE}/metadata/core-properties`,
  extendedProperties: `${OFFICE_DOC}/extended-properties`,
  customProperties: `${OFFICE_DOC}/custom-properties`,
  slideMaster: `${OFFICE_DOC}/slideMaster`,
  notesMaster: `${OFFICE_DOC}/notesMaster`,
  handoutMaster: `${OFFICE_DOC}/handoutMaster`,
  slide: `${OFFICE_DOC}/slide`,
  presProps: `${OFFICE_DOC}/presProps`,
  viewProps: `${OFFICE_DOC}/viewProps`,
  theme: `${OFFICE_DOC}/theme`,
  tableStyles: `${OFFICE_DOC}/tableStyles`,
  customXmlProps: `${OFFICE_DOC}/customXmlProps`,
  customXml: `${OFFICE_DOC}/customXml`,
  thumbnail: `${PACKAGE}/metadata/thumbnail`,
  slideLayout: `${OFFICE_DOC}/slideLayout`,
  notesSlide: `${OFFICE_DOC}/notesSlide`,
  hyperlink: `${OFFICE_DOC}/hyperlink`,
  image: `${OFFICE_DOC}/image`,
  chart: `${OFFICE_DOC}/chart`,
  oleObject: `${OFFICE_DOC}/oleObject`,
  package: `${OFFICE_DOC}/package`,
  diagramData: `${OFFICE_DOC}/diagramData`,
  diagramLayout: `${OFFICE_DOC}/diagramLayout`,
  diagramQuickStyle: `${OFFICE_DOC}/diagramQuickStyle`,
  diagramColors: `${OFFICE_DOC}/diagramColors`,
  media: `${MS_2007}/media`,
  video: `${OFFICE_DOC}/video`,
  audio: `${OFFICE_DOC}/audio`,
  font: `${OFFICE_DOC}/font`,
  authors: `${MS_2018_10}/authors`,
  modernComment: `${MS_2018_10}/comments`,
  comments: `${OFFICE_DOC}/comments`,
  commentAuthors: `${OFFICE_DOC}/commentAuthors`
};
var qname = (prefix, localName, namespaceURI) => ({
  prefix,
  localName,
  namespaceURI
});
var attr = (name2, value) => ({
  name: name2,
  value
});
var elem = (name2, init = {}) => ({
  kind: "element",
  name: name2,
  attrs: init.attrs ?? [],
  prefixDecls: init.prefixDecls ?? /* @__PURE__ */ new Map(),
  children: init.children ?? []
});
var text = (data) => ({
  kind: "text",
  data
});
var cdata = (data) => ({
  kind: "cdata",
  data
});
var comment = (data) => ({
  kind: "comment",
  data
});
var pi = (target, data) => ({
  kind: "pi",
  target,
  data
});
var qnameEquals = (a, b) => a.localName === b.localName && a.namespaceURI === b.namespaceURI;
var insertChildByRank = (parent, element, rankOf) => {
  const rank = rankOf(element);
  let idx = parent.children.length;
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child?.kind !== "element") continue;
    if (rankOf(child) > rank) {
      idx = i;
      break;
    }
  }
  parent.children.splice(idx, 0, element);
};
var cloneElement$1 = (el) => elem(el.name, {
  attrs: el.attrs.map((a) => attr(a.name, a.value)),
  prefixDecls: new Map(el.prefixDecls),
  children: el.children.map(cloneNode$1)
});
var cloneNode$1 = (node) => node.kind === "element" ? cloneElement$1(node) : { ...node };
var NS = {
  contentTypes: "http://schemas.openxmlformats.org/package/2006/content-types",
  relationships: "http://schemas.openxmlformats.org/package/2006/relationships",
  officeDocRels: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
  pml: "http://schemas.openxmlformats.org/presentationml/2006/main",
  dml: "http://schemas.openxmlformats.org/drawingml/2006/main",
  diagram: "http://schemas.openxmlformats.org/drawingml/2006/diagram",
  chart: "http://schemas.openxmlformats.org/drawingml/2006/chart",
  chartDrawing: "http://schemas.openxmlformats.org/drawingml/2006/chartDrawing",
  sml: "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
  wml: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  math: "http://schemas.openxmlformats.org/officeDocument/2006/math",
  mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
  a14: "http://schemas.microsoft.com/office/drawing/2010/main",
  a15: "http://schemas.microsoft.com/office/drawing/2012/main",
  a16: "http://schemas.microsoft.com/office/drawing/2014/main",
  p14: "http://schemas.microsoft.com/office/powerpoint/2010/main",
  p15: "http://schemas.microsoft.com/office/powerpoint/2012/main",
  p16: "http://schemas.microsoft.com/office/powerpoint/2015/main",
  p159: "http://schemas.microsoft.com/office/powerpoint/2015/09/main",
  xml: "http://www.w3.org/XML/1998/namespace",
  xmlns: "http://www.w3.org/2000/xmlns/"
};
NS.contentTypes, NS.relationships, NS.officeDocRels, NS.pml, NS.dml, NS.diagram, NS.chart, NS.chartDrawing, NS.sml, NS.wml, NS.math, NS.mc, NS.a14, NS.a15, NS.a16, NS.p14, NS.p15, NS.p16, NS.p159, NS.xml;
var isElement = (n) => n.kind === "element";
var firstChildElement = (e, name2) => {
  for (const c of e.children) if (isElement(c) && qnameEquals(c.name, name2)) return c;
  return null;
};
var allChildElements = (e, name2) => {
  const out = [];
  for (const c of e.children) if (isElement(c) && qnameEquals(c.name, name2)) out.push(c);
  return out;
};
var getAttr = (e, name2) => {
  for (const a of e.attrs) if (qnameEquals(a.name, name2)) return a;
  return null;
};
var getAttrValue = (e, name2) => getAttr(e, name2)?.value ?? null;
var textContent = (e) => {
  let out = "";
  for (const c of e.children) if (c.kind === "text") out += c.data;
  else if (c.kind === "cdata") out += c.data;
  else if (c.kind === "element") out += textContent(c);
  return out;
};
var ATTR_REQUIRES$2 = qname("", "Requires", "");
var isAlternateContent = (el) => el.name.namespaceURI === NS.mc && el.name.localName === "AlternateContent";
var withPrefixDecls = (scope, el) => el.prefixDecls.size === 0 ? scope : new Map([...scope, ...el.prefixDecls]);
var selectAlternateContentBranch = (alternateContent, understood, scope) => {
  const outer = withPrefixDecls(scope, alternateContent);
  for (const branch of alternateContent.children) {
    if (branch.kind !== "element" || branch.name.namespaceURI !== NS.mc) continue;
    if (branch.name.localName === "Fallback") return branch;
    if (branch.name.localName !== "Choice") continue;
    const inner = withPrefixDecls(outer, branch);
    if ((getAttrValue(branch, ATTR_REQUIRES$2) ?? "").split(/\s+/).filter(Boolean).every((prefix) => understood.has(inner.get(prefix) ?? ""))) return branch;
  }
  return null;
};
var XmlParseError = class extends Error {
  offset;
  line;
  column;
  constructor(message, offset, line, column) {
    super(`${message} at line ${line}:${column} (offset ${offset})`);
    this.offset = offset;
    this.line = line;
    this.column = column;
    this.name = "XmlParseError";
  }
};
var isNameStartChar = (c) => {
  const code = c.charCodeAt(0);
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 58;
};
var isNameChar = (c) => {
  if (isNameStartChar(c)) return true;
  const code = c.charCodeAt(0);
  return code >= 48 && code <= 57 || code === 45 || code === 46;
};
var isWhitespace = (c) => c === " " || c === "	" || c === "\n" || c === "\r";
var lineColOf = (src, pos) => {
  let line = 1;
  let column = 1;
  for (let i = 0; i < pos && i < src.length; i++) if (src.charCodeAt(i) === 10) {
    line++;
    column = 1;
  } else column++;
  return {
    line,
    column
  };
};
var fail = (cur, message) => {
  const { line, column } = lineColOf(cur.src, cur.pos);
  throw new XmlParseError(message, cur.pos, line, column);
};
var expect = (cur, literal) => {
  if (cur.src.slice(cur.pos, cur.pos + literal.length) !== literal) fail(cur, `expected "${literal}"`);
  cur.pos += literal.length;
};
var accept = (cur, literal) => {
  if (cur.src.slice(cur.pos, cur.pos + literal.length) !== literal) return false;
  cur.pos += literal.length;
  return true;
};
var skipWhitespace = (cur) => {
  while (cur.pos < cur.src.length && isWhitespace(cur.src[cur.pos] ?? "")) cur.pos++;
};
var readName = (cur) => {
  const start = cur.pos;
  if (cur.pos >= cur.src.length || !isNameStartChar(cur.src[cur.pos] ?? "")) fail(cur, "expected XML name");
  cur.pos++;
  while (cur.pos < cur.src.length && isNameChar(cur.src[cur.pos] ?? "")) cur.pos++;
  return cur.src.slice(start, cur.pos);
};
var splitQName = (raw) => {
  const idx = raw.indexOf(":");
  if (idx < 0) return {
    prefix: "",
    localName: raw
  };
  return {
    prefix: raw.slice(0, idx),
    localName: raw.slice(idx + 1)
  };
};
var decodeRefs = (cur, raw) => {
  let out = "";
  let i = 0;
  while (i < raw.length) {
    if (raw.charCodeAt(i) !== 38) {
      out += raw[i];
      i++;
      continue;
    }
    const end = raw.indexOf(";", i + 1);
    if (end < 0) {
      cur.pos -= raw.length - i;
      fail(cur, "unterminated entity reference");
    }
    const ref = raw.slice(i + 1, end);
    if (ref === "amp") out += "&";
    else if (ref === "lt") out += "<";
    else if (ref === "gt") out += ">";
    else if (ref === "quot") out += '"';
    else if (ref === "apos") out += "'";
    else if (ref.startsWith("#x") || ref.startsWith("#X")) {
      const code = Number.parseInt(ref.slice(2), 16);
      if (!Number.isFinite(code)) fail(cur, `invalid hex numeric reference: &${ref};`);
      out += String.fromCodePoint(code);
    } else if (ref.startsWith("#")) {
      const code = Number.parseInt(ref.slice(1), 10);
      if (!Number.isFinite(code)) fail(cur, `invalid decimal numeric reference: &${ref};`);
      out += String.fromCodePoint(code);
    } else fail(cur, `unknown entity reference: &${ref};`);
    i = end + 1;
  }
  return out;
};
var readAttrValue = (cur) => {
  const quote = cur.src[cur.pos];
  if (quote !== '"' && quote !== "'") fail(cur, "expected attribute value");
  cur.pos++;
  const start = cur.pos;
  while (cur.pos < cur.src.length && cur.src[cur.pos] !== quote) {
    if (cur.src.charCodeAt(cur.pos) === 60) fail(cur, '"<" is not allowed inside an attribute value');
    cur.pos++;
  }
  if (cur.pos >= cur.src.length) fail(cur, "unterminated attribute value");
  const raw = cur.src.slice(start, cur.pos);
  cur.pos++;
  return decodeRefs(cur, raw);
};
var xmlScope = {
  parent: null,
  bindings: /* @__PURE__ */ new Map([["xml", NS.xml]])
};
var resolvePrefix = (scope, prefix) => {
  let cursor = scope;
  while (cursor) {
    const found = cursor.bindings.get(prefix);
    if (found !== void 0) return found;
    cursor = cursor.parent;
  }
  return null;
};
var resolveQName = (cur, scope, raw, isAttribute) => {
  const { prefix, localName } = splitQName(raw);
  let namespaceURI = "";
  if (prefix !== "") {
    const found = resolvePrefix(scope, prefix);
    if (found === null) return fail(cur, `unbound namespace prefix "${prefix}"`);
    namespaceURI = found;
  } else if (!isAttribute) namespaceURI = resolvePrefix(scope, "") ?? "";
  return qname(prefix, localName, namespaceURI);
};
var parseDeclaration = (cur) => {
  if (!accept(cur, "<?xml")) return null;
  const end = cur.src.indexOf("?>", cur.pos);
  if (end < 0) fail(cur, "unterminated XML declaration");
  const body = cur.src.slice(cur.pos, end);
  cur.pos = end + 2;
  const get = (key) => {
    return body.match(new RegExp(`\\b${key}\\s*=\\s*(['"])(.*?)\\1`))?.[2];
  };
  const version = get("version");
  if (version === void 0) return fail(cur, 'XML declaration missing "version"');
  const encoding = get("encoding");
  const standaloneRaw = get("standalone");
  let standalone;
  if (standaloneRaw === "yes" || standaloneRaw === "no") standalone = standaloneRaw;
  else if (standaloneRaw !== void 0) return fail(cur, `invalid standalone value "${standaloneRaw}"`);
  return {
    version,
    ...encoding !== void 0 ? { encoding } : {},
    ...standalone !== void 0 ? { standalone } : {}
  };
};
var parseComment = (cur) => {
  expect(cur, "<!--");
  const end = cur.src.indexOf("-->", cur.pos);
  if (end < 0) fail(cur, "unterminated comment");
  const data = cur.src.slice(cur.pos, end);
  if (data.includes("--")) fail(cur, '"--" is not allowed inside an XML comment');
  cur.pos = end + 3;
  return comment(data);
};
var parsePI = (cur) => {
  expect(cur, "<?");
  const targetStart = cur.pos;
  while (cur.pos < cur.src.length && !isWhitespace(cur.src[cur.pos] ?? "") && cur.src.slice(cur.pos, cur.pos + 2) !== "?>") cur.pos++;
  const target = cur.src.slice(targetStart, cur.pos);
  if (target.toLowerCase() === "xml") fail(cur, 'PI target may not be "xml"');
  skipWhitespace(cur);
  const end = cur.src.indexOf("?>", cur.pos);
  if (end < 0) fail(cur, "unterminated processing instruction");
  const data = cur.src.slice(cur.pos, end);
  cur.pos = end + 2;
  return pi(target, data);
};
var parseCData = (cur) => {
  expect(cur, "<![CDATA[");
  const end = cur.src.indexOf("]]>", cur.pos);
  if (end < 0) fail(cur, "unterminated CDATA section");
  const data = cur.src.slice(cur.pos, end);
  cur.pos = end + 3;
  return cdata(data);
};
var skipDoctype = (cur) => {
  expect(cur, "<!DOCTYPE");
  while (cur.pos < cur.src.length) {
    const c = cur.src[cur.pos];
    if (c === "[") fail(cur, "DOCTYPE internal subset is not supported");
    if (c === ">") {
      cur.pos++;
      return;
    }
    cur.pos++;
  }
  fail(cur, "unterminated DOCTYPE");
};
var parseStartOrEmptyTag = (cur, parentScope) => {
  expect(cur, "<");
  const rawName2 = readName(cur);
  const ownAttrs = [];
  const prefixDecls = /* @__PURE__ */ new Map();
  let empty = false;
  while (true) {
    const wsStart = cur.pos;
    skipWhitespace(cur);
    if (cur.pos === wsStart && cur.src[cur.pos] !== "/" && cur.src[cur.pos] !== ">") fail(cur, "expected whitespace before next attribute");
    if (accept(cur, "/>")) {
      empty = true;
      break;
    }
    if (accept(cur, ">")) break;
    const attrRawName = readName(cur);
    skipWhitespace(cur);
    expect(cur, "=");
    skipWhitespace(cur);
    const value = readAttrValue(cur);
    if (attrRawName === "xmlns") prefixDecls.set("", value);
    else if (attrRawName.startsWith("xmlns:")) {
      const p = attrRawName.slice(6);
      if (p === "") fail(cur, "empty namespace prefix in xmlns:");
      if (p === "xmlns") fail(cur, 'prefix "xmlns" cannot be redeclared');
      prefixDecls.set(p, value);
    } else ownAttrs.push({
      raw: attrRawName,
      rawValue: value
    });
  }
  const scope = {
    parent: parentScope,
    bindings: new Map(prefixDecls)
  };
  return {
    element: elem(resolveQName(cur, scope, rawName2, false), {
      attrs: ownAttrs.map(({ raw, rawValue }) => attr(resolveQName(cur, scope, raw, true), rawValue)),
      prefixDecls,
      children: []
    }),
    scope,
    empty
  };
};
var parseEndTag = (cur) => {
  expect(cur, "</");
  const name2 = readName(cur);
  skipWhitespace(cur);
  expect(cur, ">");
  return name2;
};
var parseTextContent = (cur) => {
  const start = cur.pos;
  while (cur.pos < cur.src.length && cur.src.charCodeAt(cur.pos) !== 60) cur.pos++;
  return decodeRefs(cur, cur.src.slice(start, cur.pos));
};
var parseElement = (cur, parentScope) => {
  const { element, scope, empty } = parseStartOrEmptyTag(cur, parentScope);
  if (empty) return element;
  while (cur.pos < cur.src.length) if (cur.src.charCodeAt(cur.pos) === 60) {
    if (cur.src.startsWith("</", cur.pos)) {
      const closingRaw = parseEndTag(cur);
      const expectedRaw = element.name.prefix === "" ? element.name.localName : `${element.name.prefix}:${element.name.localName}`;
      if (closingRaw !== expectedRaw) fail(cur, `mismatched closing tag: expected </${expectedRaw}>, got </${closingRaw}>`);
      return element;
    }
    if (cur.src.startsWith("<![CDATA[", cur.pos)) element.children.push(parseCData(cur));
    else if (cur.src.startsWith("<!--", cur.pos)) element.children.push(parseComment(cur));
    else if (cur.src.startsWith("<?", cur.pos)) element.children.push(parsePI(cur));
    else element.children.push(parseElement(cur, scope));
  } else {
    const t = parseTextContent(cur);
    if (t.length > 0) element.children.push(text(t));
  }
  return fail(cur, `unterminated element <${element.name.localName}>`);
};
var parseXml = (src) => {
  const cur = {
    src: (src.charCodeAt(0) === 65279 ? src.slice(1) : src).replace(/\r\n?/g, "\n"),
    pos: 0
  };
  const decl = parseDeclaration(cur);
  skipWhitespace(cur);
  const prolog = [];
  while (cur.pos < cur.src.length) {
    skipWhitespace(cur);
    if (cur.src.startsWith("<!--", cur.pos)) prolog.push(parseComment(cur));
    else if (cur.src.startsWith("<!DOCTYPE", cur.pos)) skipDoctype(cur);
    else if (cur.src.startsWith("<?", cur.pos)) prolog.push(parsePI(cur));
    else break;
  }
  skipWhitespace(cur);
  if (cur.pos >= cur.src.length || cur.src[cur.pos] !== "<") fail(cur, "expected root element");
  const root = parseElement(cur, xmlScope);
  const epilog = [];
  while (cur.pos < cur.src.length) {
    skipWhitespace(cur);
    if (cur.pos >= cur.src.length) break;
    if (cur.src.startsWith("<!--", cur.pos)) epilog.push(parseComment(cur));
    else if (cur.src.startsWith("<?", cur.pos)) epilog.push(parsePI(cur));
    else fail(cur, "unexpected content after root element");
  }
  return {
    kind: "document",
    decl,
    prolog,
    root,
    epilog
  };
};
var rejectForbiddenChar = (c) => {
  const control = c < 32 && c !== 9 && c !== 10 && c !== 13;
  if (control || c >= 55296 && c <= 57343 || c === 65534 || c === 65535) {
    const hex = c.toString(16).toUpperCase().padStart(4, "0");
    throw new Error(`XML-illegal ${control ? "control character" : "character"} U+${hex} in text; strip ${control ? "control" : "illegal"} characters before authoring`);
  }
};
var escapeAttr$1 = (s) => {
  let out = "";
  for (const char of s) {
    const c = char.codePointAt(0);
    rejectForbiddenChar(c);
    if (c === 38) out += "&amp;";
    else if (c === 60) out += "&lt;";
    else if (c === 62) out += "&gt;";
    else if (c === 34) out += "&quot;";
    else if (c === 9) out += "&#9;";
    else if (c === 10) out += "&#10;";
    else if (c === 13) out += "&#13;";
    else out += char;
  }
  return out;
};
var escapeText$1 = (s) => {
  let out = "";
  for (const char of s) {
    const c = char.codePointAt(0);
    rejectForbiddenChar(c);
    if (c === 38) out += "&amp;";
    else if (c === 60) out += "&lt;";
    else if (c === 62) out += "&gt;";
    else if (c === 13) out += "&#13;";
    else out += char;
  }
  return out;
};
var rawName = (prefix, localName) => prefix === "" ? localName : `${prefix}:${localName}`;
var writeAttr = (a) => {
  return ` ${rawName(a.name.prefix, a.name.localName)}="${escapeAttr$1(a.value)}"`;
};
var DOCUMENT_SCOPE = /* @__PURE__ */ new Map([["xml", NS.xml]]);
var missingDecls = (e, scope) => {
  let added = null;
  for (let i = -1; i < e.attrs.length; i++) {
    const name2 = i < 0 ? e.name : e.attrs[i].name;
    if (i >= 0 && name2.prefix === "") continue;
    const own = e.prefixDecls.get(name2.prefix) ?? added?.get(name2.prefix);
    if (own === void 0) {
      if ((scope.get(name2.prefix) ?? "") === name2.namespaceURI) continue;
      added ??= /* @__PURE__ */ new Map();
      added.set(name2.prefix, name2.namespaceURI);
    } else if (own !== name2.namespaceURI) throw new Error(`prefix "${name2.prefix}" on <${rawName(e.name.prefix, e.name.localName)}> is bound to both ${own} and ${name2.namespaceURI}`);
  }
  return added;
};
var writeDecls = (decls, parts) => {
  for (const [prefix, uri] of decls) {
    const decl = prefix === "" ? "xmlns" : `xmlns:${prefix}`;
    parts.push(` ${decl}="${escapeAttr$1(uri)}"`);
  }
};
var withDecls = (scope, decls) => {
  if (decls.size === 0) return scope;
  const next = new Map(scope);
  for (const [prefix, uri] of decls) next.set(prefix, uri);
  return next;
};
var writeElement = (e, parts, scope) => {
  const name2 = rawName(e.name.prefix, e.name.localName);
  parts.push("<");
  parts.push(name2);
  writeDecls(e.prefixDecls, parts);
  let childScope = scope;
  if (scope) {
    const added = missingDecls(e, scope);
    childScope = withDecls(scope, e.prefixDecls);
    if (added) {
      writeDecls(added, parts);
      childScope = withDecls(childScope, added);
    }
  }
  for (const a of e.attrs) parts.push(writeAttr(a));
  if (e.children.length === 0) {
    parts.push("/>");
    return;
  }
  parts.push(">");
  for (const child of e.children) writeNode(child, parts, childScope);
  parts.push("</");
  parts.push(name2);
  parts.push(">");
};
var writeNode = (n, parts, scope) => {
  switch (n.kind) {
    case "element":
      writeElement(n, parts, scope);
      return;
    case "text":
      parts.push(escapeText$1(n.data));
      return;
    case "cdata":
      parts.push("<![CDATA[");
      parts.push(n.data.split("]]>").join("]]]]><![CDATA[>"));
      parts.push("]]>");
      return;
    case "comment":
      parts.push("<!--");
      parts.push(n.data);
      parts.push("-->");
      return;
    case "pi":
      parts.push("<?");
      parts.push(n.target);
      if (n.data.length > 0) {
        parts.push(" ");
        parts.push(n.data);
      }
      parts.push("?>");
      return;
  }
};
var XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
var writeDeclaration = (doc, parts) => {
  if (!doc.decl) return;
  parts.push('<?xml version="');
  parts.push(escapeAttr$1(doc.decl.version));
  parts.push('"');
  if (doc.decl.encoding !== void 0) {
    parts.push(' encoding="');
    parts.push(escapeAttr$1(doc.decl.encoding));
    parts.push('"');
  }
  if (doc.decl.standalone !== void 0) {
    parts.push(' standalone="');
    parts.push(doc.decl.standalone);
    parts.push('"');
  }
  parts.push("?>");
};
var serializeXml = (doc, options = {}) => {
  const parts = [];
  if (doc.decl) writeDeclaration(doc, parts);
  else if (options.standaloneDeclaration ?? true) parts.push(XML_DECLARATION);
  for (const p of doc.prolog) writeNode(p, parts, null);
  writeElement(doc.root, parts, DOCUMENT_SCOPE);
  for (const e of doc.epilog) writeNode(e, parts, null);
  return parts.join("");
};
var serializeFragment = (element) => {
  const parts = [];
  writeElement(element, parts, null);
  return parts.join("");
};
var NAME_PRESENTATION$1 = qname("p", "presentation", NS.pml);
var NAME_SLD_MASTER_ID_LST$1 = qname("p", "sldMasterIdLst", NS.pml);
var NAME_SLD_MASTER_ID$1 = qname("p", "sldMasterId", NS.pml);
var NAME_SLD_ID_LST$2 = qname("p", "sldIdLst", NS.pml);
var NAME_SLD_ID$2 = qname("p", "sldId", NS.pml);
var NAME_NOTES_MASTER_ID_LST = qname("p", "notesMasterIdLst", NS.pml);
var NAME_NOTES_MASTER_ID = qname("p", "notesMasterId", NS.pml);
var NAME_SLD_SZ = qname("p", "sldSz", NS.pml);
var NAME_NOTES_SZ$1 = qname("p", "notesSz", NS.pml);
var ATTR_ID$20 = qname("", "id", "");
var ATTR_R_ID$4 = qname("r", "id", NS.officeDocRels);
var ATTR_CX$10 = qname("", "cx", "");
var ATTR_CY$10 = qname("", "cy", "");
var ATTR_TYPE$8 = qname("", "type", "");
var requireRId = (element, context) => {
  const value = getAttrValue(element, ATTR_R_ID$4);
  if (value === null) throw new Error(`${context}: missing r:id attribute`);
  return value;
};
var readSize$1 = (parent, name2) => {
  const el = firstChildElement(parent, name2);
  if (el === null) return null;
  const cxRaw = getAttrValue(el, ATTR_CX$10);
  const cyRaw = getAttrValue(el, ATTR_CY$10);
  if (cxRaw === null || cyRaw === null) throw new Error(`<${name2.localName}>: missing cx/cy attribute`);
  const type = getAttrValue(el, ATTR_TYPE$8);
  return {
    cx: Number.parseInt(cxRaw, 10),
    cy: Number.parseInt(cyRaw, 10),
    ...type !== null ? { type } : {}
  };
};
var readPresentationPart = (root) => {
  if (root.name.namespaceURI !== NAME_PRESENTATION$1.namespaceURI || root.name.localName !== "presentation") throw new Error(`expected <p:presentation>, got <${root.name.prefix}:${root.name.localName}>`);
  const sldMasters = [];
  const sldMasterLst = firstChildElement(root, NAME_SLD_MASTER_ID_LST$1);
  if (sldMasterLst !== null) for (const item of allChildElements(sldMasterLst, NAME_SLD_MASTER_ID$1)) {
    const idRaw = getAttrValue(item, ATTR_ID$20);
    if (idRaw === null) throw new Error("<p:sldMasterId>: missing id attribute");
    sldMasters.push({
      id: Number.parseInt(idRaw, 10),
      rId: requireRId(item, "<p:sldMasterId>")
    });
  }
  const slides = [];
  const sldLst = firstChildElement(root, NAME_SLD_ID_LST$2);
  if (sldLst !== null) for (const item of allChildElements(sldLst, NAME_SLD_ID$2)) {
    const idRaw = getAttrValue(item, ATTR_ID$20);
    if (idRaw === null) throw new Error("<p:sldId>: missing id attribute");
    slides.push({
      id: Number.parseInt(idRaw, 10),
      rId: requireRId(item, "<p:sldId>")
    });
  }
  let notesMaster = null;
  const notesMasterLst = firstChildElement(root, NAME_NOTES_MASTER_ID_LST);
  if (notesMasterLst !== null) {
    const item = firstChildElement(notesMasterLst, NAME_NOTES_MASTER_ID);
    if (item !== null) notesMaster = { rId: requireRId(item, "<p:notesMasterId>") };
  }
  return {
    slideMasters: sldMasters,
    slides,
    notesMaster,
    slideSize: readSize$1(root, NAME_SLD_SZ),
    notesSize: readSize$1(root, NAME_NOTES_SZ$1)
  };
};
var NAME_P$6 = qname("a", "p", NS.dml);
NS.dml;
var NAME_T$6 = qname("a", "t", NS.dml);
var paragraphText = (paragraph) => {
  let out = "";
  for (const child of paragraph.children) {
    if (child.kind !== "element") continue;
    if (child.name.namespaceURI !== NS.dml) continue;
    switch (child.name.localName) {
      case "r":
      case "fld": {
        const t = allChildElements(child, NAME_T$6)[0];
        if (t) out += textContent(t);
        break;
      }
      case "br":
        out += "\n";
        break;
      default:
        break;
    }
  }
  return out;
};
var textBodyText = (txBody) => {
  const parts = [];
  for (const p of allChildElements(txBody, NAME_P$6)) parts.push(paragraphText(p));
  return parts.join("\n");
};
var paragraphsOf$1 = (txBody) => allChildElements(txBody, NAME_P$6);
var NAME_A_RPR$4 = qname("a", "rPr", NS.dml);
var isMath$1 = (el, localName) => el.name.namespaceURI === NS.math && el.name.localName === localName;
var runProperties = (run2) => {
  const existing = firstChildElement(run2, NAME_A_RPR$4);
  if (existing) return existing;
  const rPr = elem(NAME_A_RPR$4);
  const first = run2.children[0];
  const afterMathProps = first?.kind === "element" && isMath$1(first, "rPr") ? 1 : 0;
  run2.children.splice(afterMathProps, 0, rPr);
  return rPr;
};
var collectMathRuns = (el, out) => {
  for (const child of el.children) {
    if (child.kind !== "element") continue;
    if (isMath$1(child, "r")) out.push(runProperties(child));
    else collectMathRuns(child, out);
  }
};
var isZone = (el) => el.name.namespaceURI === NS.a14 && el.name.localName === "m";
var equationRunProperties = (paragraph) => {
  const math = [];
  const fallback = [];
  for (const child of paragraph.children) {
    if (child.kind !== "element") continue;
    if (isZone(child)) {
      collectMathRuns(child, math);
      continue;
    }
    if (child.name.namespaceURI !== NS.mc || child.name.localName !== "AlternateContent") continue;
    const branches = child.children.filter((branch) => branch.kind === "element" && branch.name.namespaceURI === NS.mc);
    const choice = branches.find((branch) => branch.name.localName === "Choice" && branch.children.some((zone) => zone.kind === "element" && isZone(zone)));
    if (!choice) continue;
    collectMathRuns(choice, math);
    for (const branch of branches) {
      if (branch.name.localName !== "Fallback") continue;
      for (const run2 of branch.children) if (run2.kind === "element" && run2.name.namespaceURI === NS.dml && run2.name.localName === "r") fallback.push(runProperties(run2));
    }
  }
  return {
    math,
    fallback
  };
};
var SHAPE_PRESETS = [
  "line",
  "lineInv",
  "triangle",
  "rtTriangle",
  "rect",
  "diamond",
  "parallelogram",
  "trapezoid",
  "nonIsoscelesTrapezoid",
  "pentagon",
  "hexagon",
  "heptagon",
  "octagon",
  "decagon",
  "dodecagon",
  "star4",
  "star5",
  "star6",
  "star7",
  "star8",
  "star10",
  "star12",
  "star16",
  "star24",
  "star32",
  "roundRect",
  "round1Rect",
  "round2SameRect",
  "round2DiagRect",
  "snipRoundRect",
  "snip1Rect",
  "snip2SameRect",
  "snip2DiagRect",
  "plaque",
  "ellipse",
  "teardrop",
  "homePlate",
  "chevron",
  "pieWedge",
  "pie",
  "blockArc",
  "donut",
  "noSmoking",
  "rightArrow",
  "leftArrow",
  "upArrow",
  "downArrow",
  "stripedRightArrow",
  "notchedRightArrow",
  "bentUpArrow",
  "leftRightArrow",
  "upDownArrow",
  "leftUpArrow",
  "leftRightUpArrow",
  "quadArrow",
  "leftArrowCallout",
  "rightArrowCallout",
  "upArrowCallout",
  "downArrowCallout",
  "leftRightArrowCallout",
  "upDownArrowCallout",
  "quadArrowCallout",
  "bentArrow",
  "uturnArrow",
  "circularArrow",
  "leftCircularArrow",
  "leftRightCircularArrow",
  "curvedRightArrow",
  "curvedLeftArrow",
  "curvedUpArrow",
  "curvedDownArrow",
  "swooshArrow",
  "cube",
  "can",
  "lightningBolt",
  "heart",
  "sun",
  "moon",
  "smileyFace",
  "irregularSeal1",
  "irregularSeal2",
  "foldedCorner",
  "bevel",
  "frame",
  "halfFrame",
  "corner",
  "diagStripe",
  "chord",
  "arc",
  "leftBracket",
  "rightBracket",
  "leftBrace",
  "rightBrace",
  "bracketPair",
  "bracePair",
  "straightConnector1",
  "bentConnector2",
  "bentConnector3",
  "bentConnector4",
  "bentConnector5",
  "curvedConnector2",
  "curvedConnector3",
  "curvedConnector4",
  "curvedConnector5",
  "callout1",
  "callout2",
  "callout3",
  "accentCallout1",
  "accentCallout2",
  "accentCallout3",
  "borderCallout1",
  "borderCallout2",
  "borderCallout3",
  "accentBorderCallout1",
  "accentBorderCallout2",
  "accentBorderCallout3",
  "wedgeRectCallout",
  "wedgeRoundRectCallout",
  "wedgeEllipseCallout",
  "cloudCallout",
  "cloud",
  "ribbon",
  "ribbon2",
  "ellipseRibbon",
  "ellipseRibbon2",
  "leftRightRibbon",
  "verticalScroll",
  "horizontalScroll",
  "wave",
  "doubleWave",
  "plus",
  "flowChartProcess",
  "flowChartDecision",
  "flowChartInputOutput",
  "flowChartPredefinedProcess",
  "flowChartInternalStorage",
  "flowChartDocument",
  "flowChartMultidocument",
  "flowChartTerminator",
  "flowChartPreparation",
  "flowChartManualInput",
  "flowChartManualOperation",
  "flowChartConnector",
  "flowChartPunchedCard",
  "flowChartPunchedTape",
  "flowChartSummingJunction",
  "flowChartOr",
  "flowChartCollate",
  "flowChartSort",
  "flowChartExtract",
  "flowChartMerge",
  "flowChartOfflineStorage",
  "flowChartOnlineStorage",
  "flowChartMagneticTape",
  "flowChartMagneticDisk",
  "flowChartMagneticDrum",
  "flowChartDisplay",
  "flowChartDelay",
  "flowChartAlternateProcess",
  "flowChartOffpageConnector",
  "actionButtonBlank",
  "actionButtonHome",
  "actionButtonHelp",
  "actionButtonInformation",
  "actionButtonForwardNext",
  "actionButtonBackPrevious",
  "actionButtonEnd",
  "actionButtonBeginning",
  "actionButtonReturn",
  "actionButtonDocument",
  "actionButtonSound",
  "actionButtonMovie",
  "gear6",
  "gear9",
  "funnel",
  "mathPlus",
  "mathMinus",
  "mathMultiply",
  "mathDivide",
  "mathEqual",
  "mathNotEqual",
  "cornerTabs",
  "squareTabs",
  "plaqueTabs",
  "chartX",
  "chartStar",
  "chartPlus"
];
var LINE_DASHES = [
  "solid",
  "dot",
  "dash",
  "lgDash",
  "dashDot",
  "lgDashDot",
  "lgDashDotDot",
  "sysDash",
  "sysDot",
  "sysDashDot",
  "sysDashDotDot"
];
var AUTO_NUMBER_SCHEMES = [
  "alphaLcParenBoth",
  "alphaUcParenBoth",
  "alphaLcParenR",
  "alphaUcParenR",
  "alphaLcPeriod",
  "alphaUcPeriod",
  "arabicParenBoth",
  "arabicParenR",
  "arabicPeriod",
  "arabicPlain",
  "romanLcParenBoth",
  "romanUcParenBoth",
  "romanLcParenR",
  "romanUcParenR",
  "romanLcPeriod",
  "romanUcPeriod",
  "circleNumDbPlain",
  "circleNumWdBlackPlain",
  "circleNumWdWhitePlain",
  "arabicDbPeriod",
  "arabicDbPlain",
  "ea1ChsPeriod",
  "ea1ChsPlain",
  "ea1ChtPeriod",
  "ea1ChtPlain",
  "ea1JpnChsDbPeriod",
  "ea1JpnKorPlain",
  "ea1JpnKorPeriod",
  "arabic1Minus",
  "arabic2Minus",
  "hebrew2Minus",
  "thaiAlphaPeriod",
  "thaiAlphaParenR",
  "thaiAlphaParenBoth",
  "thaiNumPeriod",
  "thaiNumParenR",
  "thaiNumParenBoth",
  "hindiAlphaPeriod",
  "hindiNumPeriod",
  "hindiNumParenR",
  "hindiAlpha1Period"
];
var UNDERLINES = [
  "none",
  "words",
  "sng",
  "dbl",
  "heavy",
  "dotted",
  "dottedHeavy",
  "dash",
  "dashHeavy",
  "dashLong",
  "dashLongHeavy",
  "dotDash",
  "dotDashHeavy",
  "dotDotDash",
  "dotDotDashHeavy",
  "wavy",
  "wavyHeavy",
  "wavyDbl"
];
var STRIKES = [
  "noStrike",
  "sngStrike",
  "dblStrike"
];
var TEXT_ANCHORS = {
  top: "t",
  center: "ctr",
  bottom: "b"
};
var RANGES = {
  coordinate: [-27273042329600, 27273042316900],
  positiveCoordinate: [0, 27273042316900],
  coordinate32: [-2147483648, 2147483647],
  positiveCoordinate32: [0, 2147483647],
  slideSize: [914400, 51206400],
  lineWidth: [0, 20116800],
  angle: [-2147483648, 2147483647],
  fontSize: [100, 4e5],
  textNonNegativePoint: [0, 4e5],
  textMargin: [0, 51206400],
  textIndent: [-51206400, 51206400],
  textPoint: [-4e5, 4e5],
  textSpacingPoint: [0, 158400],
  unsignedInt: [0, 4294967295],
  columnCount: [1, 16],
  overlap: [-100, 100],
  gapAmount: [0, 500],
  holeSize: [1, 90],
  firstSliceAng: [0, 360],
  rotX: [-90, 90],
  rotY: [0, 360],
  perspective: [0, 240],
  depthPercent: [20, 2e3],
  heightPercent: [5, 500],
  secondPieSize: [5, 200],
  bubbleScale: [0, 300],
  percent100000: [0, 1e5]
};
var boundedInt = (value, key, field) => {
  if (!Number.isFinite(value)) throw new RangeError(`${field}: expected a finite number, got ${value}`);
  const n = Math.round(value);
  const [min, max2] = RANGES[key];
  if (n < min || n > max2) throw new RangeError(`${field}: ${value} is out of range for ${key} (${min}..${max2})`);
  return n;
};
var emuCoordinate = (v, field) => boundedInt(v, "coordinate", field);
var emuExtent = (v, field) => boundedInt(v, "positiveCoordinate", field);
var emuCoordinate32 = (v, field) => boundedInt(v, "coordinate32", field);
var lineWidthEmu = (v, field) => boundedInt(v, "lineWidth", field);
var fontSizeHundredthPt = (v, field) => boundedInt(v, "fontSize", field);
var textPointSpacing = (v, field) => boundedInt(v, "textPoint", field);
var GUID_RE = /^\{[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}\}$/;
var normalizeGuid = (value, field) => {
  if (!GUID_RE.test(value)) throw new RangeError(`${field}: ${JSON.stringify(value)} is not a GUID of the form {XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}`);
  return value.toUpperCase();
};
var oneOf = (value, allowed, field) => {
  if (!allowed.includes(value)) throw new RangeError(`${field}: ${JSON.stringify(value)} is not one of: ${allowed.join(", ")}`);
  return value;
};
var NAME_SRGB_CLR$4 = qname("a", "srgbClr", NS.dml);
var NAME_SCHEME_CLR$2 = qname("a", "schemeClr", NS.dml);
var ATTR_VAL$13 = qname("", "val", "");
var SCHEME_TOKENS = /* @__PURE__ */ new Set([
  "bg1",
  "tx1",
  "bg2",
  "tx2",
  "accent1",
  "accent2",
  "accent3",
  "accent4",
  "accent5",
  "accent6",
  "hlink",
  "folHlink",
  "phClr",
  "lt1",
  "dk1",
  "lt2",
  "dk2"
]);
var normalizeSrgbHex = (value) => {
  const hex = value.startsWith("#") ? value.slice(1) : value;
  if (/^[0-9A-Fa-f]{6}$/.test(hex)) return hex.toUpperCase();
  if (/^[0-9A-Fa-f]{3}$/.test(hex)) return Array.from(hex, (ch) => ch + ch).join("").toUpperCase();
  return null;
};
var parseColor = (value) => {
  const token = value.startsWith("scheme:") ? value.slice(7) : value;
  if (SCHEME_TOKENS.has(token)) return {
    kind: "scheme",
    token
  };
  if (value !== token) return null;
  const hex = normalizeSrgbHex(value);
  return hex === null ? null : {
    kind: "srgb",
    hex
  };
};
var buildColorElement = (value) => {
  const parsed = parseColor(value);
  if (parsed === null) throw new Error(`unrecognized color: ${value}`);
  return parsed.kind === "srgb" ? elem(NAME_SRGB_CLR$4, { attrs: [attr(ATTR_VAL$13, parsed.hex)] }) : elem(NAME_SCHEME_CLR$2, { attrs: [attr(ATTR_VAL$13, parsed.token)] });
};
var asColor = (value) => parseColor(value) === null ? null : value;
var editSolidColor = (previous, options) => {
  if (options.opacity !== void 0 && (!Number.isFinite(options.opacity) || options.opacity < 0 || options.opacity > 1)) throw new RangeError("opacity must be a finite number from 0 to 1");
  if (options.color === void 0 && !previous) throw new Error("opacity editing requires a solid color");
  const isAlpha = (element) => element.name.namespaceURI === NS.dml && [
    "alpha",
    "alphaMod",
    "alphaOff"
  ].includes(element.name.localName);
  const color2 = options.color === void 0 ? {
    ...previous,
    children: [...previous.children]
  } : buildColorElement(options.color);
  if (options.color !== void 0 && previous) color2.children = previous.children.filter((child) => child.kind === "element" && isAlpha(child));
  if (options.opacity !== void 0) {
    color2.children = color2.children.filter((child) => child.kind !== "element" || !isAlpha(child));
    color2.children.push(elem(qname("a", "alpha", NS.dml), { attrs: [attr(ATTR_VAL$13, String(Math.round(options.opacity * 1e5)))] }));
  }
  return color2;
};
var flags = /* @__PURE__ */ new Set([
  "comp",
  "inv",
  "gray",
  "gamma",
  "invGamma"
]);
var values = /* @__PURE__ */ new Set([
  "tint",
  "shade",
  "alpha",
  "alphaOff",
  "alphaMod",
  "hue",
  "hueOff",
  "hueMod",
  "sat",
  "satOff",
  "satMod",
  "lum",
  "lumOff",
  "lumMod",
  "red",
  "redOff",
  "redMod",
  "green",
  "greenOff",
  "greenMod",
  "blue",
  "blueOff",
  "blueMod"
]);
var percentageScale = 1e5;
var angleScale = 6e4;
var fullTurn = 360;
var minInt32 = -(2 ** 31);
var maxInt32 = 2 ** 31 - 1;
function buildColorTransforms(transforms) {
  return transforms.map((transform) => {
    if (!("value" in transform)) {
      if (!flags.has(transform.kind)) throw new RangeError("unknown color transform");
      return elem(qname("a", transform.kind, NS.dml));
    }
    const { kind, value } = transform;
    const wire = Math.round(value * (kind === "hue" || kind === "hueOff" ? angleScale : percentageScale));
    if (!values.has(kind) || !Number.isFinite(value) || wire < minInt32 || wire > maxInt32 || [
      "tint",
      "shade",
      "alpha"
    ].includes(kind) && (value < 0 || value > 1) || kind === "alphaOff" && (value < -1 || value > 1) || ["alphaMod", "hueMod"].includes(kind) && value < 0 || kind === "hue" && (value < 0 || wire >= fullTurn * angleScale)) throw new RangeError(`invalid ${kind} color transform: ${value}`);
    return elem(qname("a", kind, NS.dml), { attrs: [attr(qname("", "val", ""), String(wire))] });
  });
}
function colorTransformBrightness(transforms) {
  const mod = transforms.find((transform) => transform.kind === "lumMod");
  const off = transforms.find((transform) => transform.kind === "lumOff");
  if (!mod || !("value" in mod)) return void 0;
  const offValue = off && "value" in off ? off.value : 0;
  if (offValue > 0 && Math.round((mod.value + offValue) * percentageScale) === percentageScale) return offValue;
  if (offValue === 0 && mod.value >= 0 && mod.value <= 1) return mod.value - 1;
}
function colorTransformOpacity(transforms) {
  let value = 1;
  for (const transform of transforms) {
    if (!("value" in transform)) continue;
    if (transform.kind === "alpha") value = transform.value;
    else if (transform.kind === "alphaMod") value *= transform.value;
    else if (transform.kind === "alphaOff") value += transform.value;
  }
  return Math.max(0, Math.min(1, value));
}
var NAME_EFFECT_LST = qname("a", "effectLst", NS.dml);
var NAME_OUTER_SHDW = qname("a", "outerShdw", NS.dml);
var NAME_INNER_SHDW = qname("a", "innerShdw", NS.dml);
var NAME_GLOW = qname("a", "glow", NS.dml);
var NAME_REFLECTION = qname("a", "reflection", NS.dml);
var NAME_SOFT_EDGE = qname("a", "softEdge", NS.dml);
var NAME_ALPHA = qname("a", "alpha", NS.dml);
var ATTR_BLUR_RAD = qname("", "blurRad", "");
var ATTR_DIST = qname("", "dist", "");
var ATTR_DIR$1 = qname("", "dir", "");
var ATTR_ALGN$1 = qname("", "algn", "");
var ATTR_ROT_WITH_SHAPE$1 = qname("", "rotWithShape", "");
var ATTR_RAD = qname("", "rad", "");
var ATTR_ST_A = qname("", "stA", "");
var ATTR_ST_POS = qname("", "stPos", "");
var ATTR_END_A = qname("", "endA", "");
var ATTR_END_POS = qname("", "endPos", "");
var ATTR_FADE_DIR = qname("", "fadeDir", "");
var ATTR_SX = qname("", "sx", "");
var ATTR_SY = qname("", "sy", "");
var ATTR_KX = qname("", "kx", "");
var ATTR_KY = qname("", "ky", "");
var ATTR_VAL$12 = qname("", "val", "");
var PERCENTAGE_UNITS = 1e5;
var ALPHA_TRANSFORMS = /* @__PURE__ */ new Set([
  "alpha",
  "alphaMod",
  "alphaOff"
]);
var ANGLE_UNITS_PER_DEGREE$1 = 6e4;
var FULL_TURN_DEGREES$1 = 360;
var FULL_TURN_UNITS$1 = FULL_TURN_DEGREES$1 * ANGLE_UNITS_PER_DEGREE$1;
var RIGHT_ANGLE_UNITS = 90 * ANGLE_UNITS_PER_DEGREE$1;
var SIGNED_INT_MIN = -2147483648;
var SIGNED_INT_MAX = 2147483647;
var scalePercentage = (value, field) => {
  if (value === void 0) return void 0;
  if (!Number.isFinite(value)) throw new RangeError(`${field} must be finite`);
  const units = Math.round(value * PERCENTAGE_UNITS);
  if (!Number.isSafeInteger(units) || units < SIGNED_INT_MIN || units > SIGNED_INT_MAX) throw new RangeError(`${field} must fit an OOXML percentage integer`);
  return String(units);
};
var fixedAngle = (value, field) => {
  if (value === void 0) return void 0;
  if (!Number.isFinite(value)) throw new RangeError(`${field} must be finite`);
  const units = Math.round(value * ANGLE_UNITS_PER_DEGREE$1);
  if (units <= -54e5 || units >= RIGHT_ANGLE_UNITS) throw new RangeError(`${field} must be strictly between -90 and 90 degrees`);
  return String(units);
};
var optionalAttr = (name2, value) => value === void 0 ? [] : [attr(name2, value)];
var effectInsertionIndex = (host) => {
  for (let i = 0; i < host.children.length; i++) {
    const c = host.children[i];
    if (c?.kind !== "element" || c.name.namespaceURI !== NS.dml) continue;
    if (c.name.localName === "scene3d" || c.name.localName === "sp3d") return i;
    if (c.name.localName === "extLst") return i;
  }
  return host.children.length;
};
var removeEffectLst = (host) => {
  host.children = host.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "effectLst"));
};
var EFFECT_ORDER = [
  "blur",
  "fillOverlay",
  "glow",
  "innerShdw",
  "outerShdw",
  "prstShdw",
  "reflection",
  "softEdge"
];
var effectLstOf = (host) => {
  for (const c of host.children) if (c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "effectLst") return c;
  return null;
};
var putEffect = (host, effect, place = effectInsertionIndex) => {
  let list = effectLstOf(host);
  if (list === null) {
    list = elem(NAME_EFFECT_LST, { children: [] });
    host.children.splice(place(host), 0, list);
  }
  const rank = (name2) => {
    const index = EFFECT_ORDER.indexOf(name2);
    return index === -1 ? EFFECT_ORDER.length : index;
  };
  const own = rank(effect.name.localName);
  const kept = list.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === effect.name.localName));
  let at = kept.length;
  for (let i = 0; i < kept.length; i++) {
    const c = kept[i];
    if (c?.kind !== "element" || c.name.namespaceURI !== NS.dml) continue;
    if (rank(c.name.localName) > own) {
      at = i;
      break;
    }
  }
  kept.splice(at, 0, effect);
  list.children = kept;
};
var effectColor = (options, caller) => {
  const { color: color2, colorTransforms, opacity } = options;
  if (colorTransforms !== void 0 && color2 === void 0) throw new Error(`${caller}: colorTransforms requires color`);
  const base = buildColorElement(color2 ?? "#000000");
  const transforms = colorTransforms ?? [];
  base.children = buildColorTransforms(transforms);
  if (opacity !== void 0 && (colorTransforms === void 0 || opacity !== colorTransformOpacity(transforms))) {
    base.children = base.children.filter((c) => !(c.kind === "element" && ALPHA_TRANSFORMS.has(c.name.localName)));
    if (opacity >= 0 && opacity < 1) base.children.push(elem(NAME_ALPHA, { attrs: [attr(ATTR_VAL$12, String(Math.round(opacity * PERCENTAGE_UNITS)))] }));
  }
  return base;
};
var setShadow = (host, options = {}, place) => {
  const blur = emuExtent(options.blurEmu ?? 50800, "setShapeShadow: blurEmu");
  const dist = emuExtent(options.offsetEmu ?? 38100, "setShapeShadow: offsetEmu");
  const angleDeg = options.angleDeg ?? 45;
  const dir = String(Math.round((angleDeg % 360 + 360) % 360 * 6e4));
  putEffect(host, elem(NAME_OUTER_SHDW, {
    attrs: [
      attr(ATTR_BLUR_RAD, String(blur)),
      attr(ATTR_DIST, String(dist)),
      attr(ATTR_DIR$1, dir),
      ...optionalAttr(ATTR_SX, scalePercentage(options.scaleX, "setShapeShadow: scaleX")),
      ...optionalAttr(ATTR_SY, scalePercentage(options.scaleY, "setShapeShadow: scaleY")),
      ...optionalAttr(ATTR_KX, fixedAngle(options.skewX, "setShapeShadow: skewX")),
      ...optionalAttr(ATTR_KY, fixedAngle(options.skewY, "setShapeShadow: skewY")),
      attr(ATTR_ALGN$1, options.alignment ?? "tl"),
      attr(ATTR_ROT_WITH_SHAPE$1, options.rotateWithShape === true ? "1" : "0")
    ],
    children: [effectColor(options, "setShapeShadow")]
  }), place);
};
var setInnerShadow = (host, options = {}, place) => {
  const blur = emuExtent(options.blurEmu ?? 50800, "setInnerShadow: blurEmu");
  const dist = emuExtent(options.offsetEmu ?? 38100, "setInnerShadow: offsetEmu");
  const angleDeg = options.angleDeg ?? 45;
  if (!Number.isFinite(angleDeg)) throw new RangeError("setInnerShadow: angleDeg must be finite");
  const opacity = options.opacity;
  if (opacity !== void 0 && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)) throw new RangeError("setInnerShadow: opacity must be in [0, 1]");
  const dir = String(Math.round((angleDeg % FULL_TURN_DEGREES$1 + FULL_TURN_DEGREES$1) % FULL_TURN_DEGREES$1 * ANGLE_UNITS_PER_DEGREE$1) % FULL_TURN_UNITS$1);
  putEffect(host, elem(NAME_INNER_SHDW, {
    attrs: [
      attr(ATTR_BLUR_RAD, String(blur)),
      attr(ATTR_DIST, String(dist)),
      attr(ATTR_DIR$1, dir)
    ],
    children: [effectColor(options, "setInnerShadow")]
  }), place);
};
var setGlow = (host, options, place) => {
  putEffect(host, elem(NAME_GLOW, {
    attrs: [attr(ATTR_RAD, String(emuExtent(options.radiusEmu ?? 63500, "setShapeGlow: radiusEmu")))],
    children: [effectColor(options, "setShapeGlow")]
  }), place);
};
var setReflection = (host, options = {}, place) => {
  const blur = emuExtent(options.blurEmu ?? 0, "setReflection: blurEmu");
  const dist = emuExtent(options.offsetEmu ?? 0, "setReflection: offsetEmu");
  const angleDeg = options.angleDeg ?? 0;
  if (!Number.isFinite(angleDeg)) throw new RangeError("setReflection: angleDeg must be finite");
  const fraction = (value, field) => {
    if (value === void 0) return void 0;
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError(`${field} must be in [0, 1]`);
    return String(Math.round(value * PERCENTAGE_UNITS));
  };
  const direction = Math.round((angleDeg % FULL_TURN_DEGREES$1 + FULL_TURN_DEGREES$1) % FULL_TURN_DEGREES$1 * ANGLE_UNITS_PER_DEGREE$1) % FULL_TURN_UNITS$1;
  const positiveAngle = (value, field) => {
    if (value === void 0) return void 0;
    if (!Number.isFinite(value)) throw new RangeError(`${field} must be finite`);
    return String(Math.round((value % FULL_TURN_DEGREES$1 + FULL_TURN_DEGREES$1) % FULL_TURN_DEGREES$1 * ANGLE_UNITS_PER_DEGREE$1) % FULL_TURN_UNITS$1);
  };
  putEffect(host, elem(NAME_REFLECTION, { attrs: [
    attr(ATTR_BLUR_RAD, String(blur)),
    attr(ATTR_DIST, String(dist)),
    attr(ATTR_DIR$1, String(direction)),
    attr(ATTR_ALGN$1, options.alignment ?? "b"),
    attr(ATTR_ROT_WITH_SHAPE$1, options.rotateWithShape === false ? "0" : "1"),
    ...optionalAttr(ATTR_ST_A, fraction(options.startOpacity, "setReflection: startOpacity")),
    ...optionalAttr(ATTR_ST_POS, fraction(options.startPosition, "setReflection: startPosition")),
    ...optionalAttr(ATTR_END_A, fraction(options.opacity, "setReflection: opacity")),
    ...optionalAttr(ATTR_END_POS, fraction(options.endPosition, "setReflection: endPosition")),
    ...optionalAttr(ATTR_FADE_DIR, positiveAngle(options.fadeDirection, "setReflection: fadeDirection")),
    ...optionalAttr(ATTR_SX, scalePercentage(options.scaleX, "setReflection: scaleX")),
    ...optionalAttr(ATTR_SY, scalePercentage(options.scaleY, "setReflection: scaleY")),
    ...optionalAttr(ATTR_KX, fixedAngle(options.skewX, "setReflection: skewX")),
    ...optionalAttr(ATTR_KY, fixedAngle(options.skewY, "setReflection: skewY"))
  ] }), place);
};
var removeEffect = (host, localName) => {
  const list = effectLstOf(host);
  if (list === null) return;
  list.children = list.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === localName));
  if (list.children.length === 0) removeEffectLst(host);
};
var NAME_SOLID_FILL$6 = qname("a", "solidFill", NS.dml);
var NAME_NO_FILL$3 = qname("a", "noFill", NS.dml);
var NAME_GRAD_FILL = qname("a", "gradFill", NS.dml);
var NAME_GS_LST = qname("a", "gsLst", NS.dml);
var NAME_GS = qname("a", "gs", NS.dml);
var NAME_LIN = qname("a", "lin", NS.dml);
var NAME_PATH = qname("a", "path", NS.dml);
var NAME_FILL_TO_RECT = qname("a", "fillToRect", NS.dml);
var ATTR_PATH = qname("", "path", "");
var ATTR_POS = qname("", "pos", "");
var ATTR_ANG = qname("", "ang", "");
var ATTR_SCALED = qname("", "scaled", "");
var ATTR_FLIP = qname("", "flip", "");
var ATTR_ROT_WITH_SHAPE = qname("", "rotWithShape", "");
var FILL_CHOICE_LOCAL_NAMES = /* @__PURE__ */ new Set([
  "noFill",
  "solidFill",
  "gradFill",
  "blipFill",
  "pattFill",
  "grpFill"
]);
var removeAnyFill = (host) => {
  host.children = host.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && FILL_CHOICE_LOCAL_NAMES.has(c.name.localName)));
};
var fillInsertionIndex = (host) => {
  for (let i = 0; i < host.children.length; i++) {
    const c = host.children[i];
    if (c?.kind !== "element" || c.name.namespaceURI !== NS.dml) continue;
    if (c.name.localName === "ln") return i;
    if (c.name.localName === "effectLst" || c.name.localName === "effectDag") return i;
    if (c.name.localName === "scene3d" || c.name.localName === "sp3d") return i;
    if (c.name.localName === "extLst") return i;
  }
  return host.children.length;
};
var setSolidFill$1 = (host, color2) => {
  const previous = firstChildElement(host, NAME_SOLID_FILL$6)?.children.find((child) => child.kind === "element");
  const edited = typeof color2 === "string" ? buildColorElement(color2) : editSolidColor(previous, color2);
  removeAnyFill(host);
  const fill = elem(NAME_SOLID_FILL$6, { children: [edited] });
  host.children.splice(fillInsertionIndex(host), 0, fill);
};
var PATTERN_PRESETS = [
  "pct5",
  "pct10",
  "pct20",
  "pct25",
  "pct30",
  "pct40",
  "pct50",
  "pct60",
  "pct70",
  "pct75",
  "pct80",
  "pct90",
  "horz",
  "vert",
  "ltHorz",
  "ltVert",
  "dkHorz",
  "dkVert",
  "narHorz",
  "narVert",
  "dashHorz",
  "dashVert",
  "cross",
  "dnDiag",
  "upDiag",
  "ltDnDiag",
  "ltUpDiag",
  "dkDnDiag",
  "dkUpDiag",
  "wdDnDiag",
  "wdUpDiag",
  "dashDnDiag",
  "dashUpDiag",
  "diagCross",
  "smCheck",
  "lgCheck",
  "smGrid",
  "lgGrid",
  "dotGrid",
  "smConfetti",
  "lgConfetti",
  "horzBrick",
  "diagBrick",
  "solidDmnd",
  "openDmnd",
  "dotDmnd",
  "plaid",
  "sphere",
  "weave",
  "divot",
  "shingle",
  "wave",
  "trellis",
  "zigZag"
];
var validateGradientFillOptions = (options, caller) => {
  if (options.path !== void 0) oneOf(options.path, [
    "linear",
    "circle",
    "rect",
    "shape"
  ], `${caller}: path`);
  if (options.stops.length < 2) throw new Error("gradient fill requires at least two stops");
  for (const stop of options.stops) {
    if (!Number.isFinite(stop.offset) || stop.offset < 0 || stop.offset > 1) throw new RangeError(`gradient stop offset must be in [0, 1], got ${stop.offset}`);
    buildColorElement(stop.color);
    buildColorTransforms(stop.colorTransforms ?? []);
    if (stop.opacity !== void 0 && (!Number.isFinite(stop.opacity) || stop.opacity < 0 || stop.opacity > 1)) throw new RangeError("gradient stop opacity must be in [0, 1]");
    if (stop.brightness !== void 0 && (!Number.isFinite(stop.brightness) || stop.brightness < -1 || stop.brightness > 1)) throw new RangeError("gradient stop brightness must be in [-1, 1]");
  }
  if (options.angleDeg !== void 0 && !Number.isFinite(options.angleDeg)) throw new RangeError("gradient angle must be finite");
  const checkRect = (rect, label) => {
    if (rect === void 0) return;
    for (const value of Object.values(rect)) {
      const wire = Math.round(value * 1e5);
      if (!Number.isFinite(value) || !Number.isFinite(wire) || wire < -(2 ** 31) || wire > 2 ** 31 - 1) throw new RangeError(`${label} inset must fit an OOXML percentage`);
    }
  };
  checkRect(options.focus, "gradient focus");
  checkRect(options.tileRect, "gradient tile");
};
var validatePatternFillOptions = (options, caller) => {
  oneOf(options.preset, PATTERN_PRESETS, `${caller}: preset`);
  buildColorElement(options.foreground);
  buildColorElement(options.background);
  buildColorTransforms(options.foregroundTransforms ?? []);
  buildColorTransforms(options.backgroundTransforms ?? []);
};
var NAME_PATT_FILL = qname("a", "pattFill", NS.dml);
var NAME_FG_CLR = qname("a", "fgClr", NS.dml);
var NAME_BG_CLR = qname("a", "bgClr", NS.dml);
var ATTR_PRST$5 = qname("", "prst", "");
var setPatternFill = (host, options) => {
  const previous = firstChildElement(host, NAME_PATT_FILL);
  const pattFill = previous ? cloneElement$1(previous) : elem(NAME_PATT_FILL, { attrs: [attr(ATTR_PRST$5, "pct5")] });
  if (options.preset !== void 0) {
    const preset = oneOf(options.preset, PATTERN_PRESETS, "setShapePatternFill: preset");
    pattFill.attrs = pattFill.attrs.filter((a) => a.name.localName !== "prst" || a.name.namespaceURI !== "");
    pattFill.attrs.push(attr(ATTR_PRST$5, preset));
  }
  for (const [name2, color2, fallback, transforms] of [[
    NAME_FG_CLR,
    options.foreground,
    "accent1",
    options.foregroundTransforms
  ], [
    NAME_BG_CLR,
    options.background,
    "bg1",
    options.backgroundTransforms
  ]]) {
    const current = firstChildElement(pattFill, name2);
    if (color2 === void 0 && transforms === void 0 && previous) continue;
    const currentColor = current?.children.find((child) => child.kind === "element" && child.name.namespaceURI === NS.dml);
    const colorElement = color2 === void 0 && currentColor?.kind === "element" ? cloneElement$1(currentColor) : buildColorElement(color2 ?? fallback);
    if (transforms !== void 0) colorElement.children = buildColorTransforms(transforms);
    const replacement = elem(name2, { children: [colorElement] });
    if (current) pattFill.children.splice(pattFill.children.indexOf(current), 1, replacement);
    else pattFill.children.splice(name2 === NAME_FG_CLR ? 0 : pattFill.children.length, 0, replacement);
  }
  removeAnyFill(host);
  host.children.splice(fillInsertionIndex(host), 0, pattFill);
};
var setGradientFill = (host, options) => {
  const grad = buildGradientFill(options, "setShapeGradientFill");
  removeAnyFill(host);
  host.children.splice(fillInsertionIndex(host), 0, grad);
};
var buildGradientFill = (options, caller) => {
  validateGradientFillOptions(options, caller);
  if (options.stops.length < 2) throw new Error("gradient fill requires at least two stops");
  const stops = options.stops.map((s) => {
    if (!Number.isFinite(s.offset) || s.offset < 0 || s.offset > 1) throw new RangeError(`gradient stop offset must be in [0, 1], got ${s.offset}`);
    let color2 = buildColorElement(s.color);
    const transforms = s.colorTransforms ?? [];
    color2.children = buildColorTransforms(transforms);
    if (s.opacity !== void 0) {
      if (!Number.isFinite(s.opacity) || s.opacity < 0 || s.opacity > 1) throw new RangeError("gradient stop opacity must be in [0, 1]");
      if (!s.colorTransforms || s.opacity !== colorTransformOpacity(transforms)) color2 = editSolidColor(color2, { opacity: s.opacity });
    }
    if (s.brightness !== void 0) {
      if (!Number.isFinite(s.brightness) || s.brightness < -1 || s.brightness > 1) throw new RangeError("gradient stop brightness must be in [-1, 1]");
      if (s.brightness !== colorTransformBrightness(transforms)) {
        color2.children = color2.children.filter((child) => !(child.kind === "element" && child.name.namespaceURI === NS.dml && ["lumMod", "lumOff"].includes(child.name.localName)));
        color2.children.push(elem(qname("a", "lumMod", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round((1 - Math.abs(s.brightness)) * 1e5)))] }));
        if (s.brightness > 0) color2.children.push(elem(qname("a", "lumOff", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round(s.brightness * 1e5)))] }));
      }
    }
    return elem(NAME_GS, {
      attrs: [attr(ATTR_POS, String(Math.round(s.offset * 1e5)))],
      children: [color2]
    });
  });
  const pct = (n) => String(Math.round(n * 1e5));
  const directionEl = options.path === void 0 || options.path === "linear" ? (() => {
    const angleDeg = options.angleDeg ?? 90;
    if (!Number.isFinite(angleDeg)) throw new RangeError("gradient angle must be finite");
    const norm = (angleDeg % 360 + 360) % 360;
    return elem(NAME_LIN, { attrs: [attr(ATTR_ANG, String(Math.round(norm * 6e4) % 216e5)), attr(ATTR_SCALED, options.scaled ? "1" : "0")] });
  })() : elem(NAME_PATH, {
    attrs: [attr(ATTR_PATH, options.path)],
    children: options.focus === void 0 ? [] : [elem(NAME_FILL_TO_RECT, { attrs: [
      attr(qname("", "l", ""), pct(options.focus.left)),
      attr(qname("", "t", ""), pct(options.focus.top)),
      attr(qname("", "r", ""), pct(options.focus.right)),
      attr(qname("", "b", ""), pct(options.focus.bottom))
    ] })]
  });
  const tileRect = options.tileRect === void 0 ? [] : [elem(qname("a", "tileRect", NS.dml), { attrs: [
    "left",
    "top",
    "right",
    "bottom"
  ].map((edge, index) => {
    const value = Math.round(options.tileRect[edge] * 1e5);
    if (!Number.isFinite(value) || value < -(2 ** 31) || value > 2 ** 31 - 1) throw new RangeError("gradient tile inset must fit an OOXML percentage");
    return attr(qname("", [
      "l",
      "t",
      "r",
      "b"
    ][index], ""), String(value));
  }) })];
  return elem(NAME_GRAD_FILL, {
    attrs: [attr(ATTR_FLIP, "none"), attr(ATTR_ROT_WITH_SHAPE, options.rotateWithShape === false ? "0" : "1")],
    children: [
      elem(NAME_GS_LST, { children: stops }),
      directionEl,
      ...tileRect
    ]
  });
};
var NAME_LN$2 = qname("a", "ln", NS.dml);
var NAME_SOLID_FILL$5 = qname("a", "solidFill", NS.dml);
var NAME_NO_FILL$2 = qname("a", "noFill", NS.dml);
var ATTR_W$3 = qname("", "w", "");
var FILL_LOCALS = /* @__PURE__ */ new Set([
  "noFill",
  "solidFill",
  "gradFill",
  "pattFill"
]);
var LN_CHILD_RANK = {
  noFill: 0,
  solidFill: 0,
  gradFill: 0,
  pattFill: 0,
  prstDash: 1,
  custDash: 1,
  round: 2,
  bevel: 2,
  miter: 2,
  headEnd: 3,
  tailEnd: 4,
  extLst: 5
};
var lnChildRank = (el) => el.name.namespaceURI === NS.dml ? LN_CHILD_RANK[el.name.localName] ?? 99 : 99;
var insertLnChild = (ln2, el) => insertChildByRank(ln2, el, lnChildRank);
var removeChildrenIn = (host, names) => {
  host.children = host.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && names.has(c.name.localName)));
};
var ensureLn = (spPr) => firstChildElement(spPr, NAME_LN$2) ?? insertLn(spPr, elem(NAME_LN$2));
var insertLn = (spPr, ln2) => {
  const afterLn = /* @__PURE__ */ new Set([
    "effectLst",
    "effectDag",
    "scene3d",
    "sp3d",
    "extLst"
  ]);
  for (let i = 0; i < spPr.children.length; i++) {
    const c = spPr.children[i];
    if (c?.kind === "element" && c.name.namespaceURI === NS.dml && afterLn.has(c.name.localName)) {
      spPr.children.splice(i, 0, ln2);
      return ln2;
    }
  }
  spPr.children.push(ln2);
  return ln2;
};
var validateStrokeFill = (options, caller) => {
  if (options.fill === void 0) return;
  if (options.color !== void 0 || options.opacity !== void 0) throw new Error(`${caller}: fill is exclusive with color and opacity; pass one`);
  oneOf(options.fill.kind, ["gradient"], `${caller}: fill.kind`);
  validateGradientFillOptions(options.fill, `${caller}: fill`);
};
var applyStroke = (ln2, options, caller = "setShapeStroke") => {
  validateStrokeFill(options, caller);
  const previous = firstChildElement(ln2, NAME_SOLID_FILL$5)?.children.find((child) => child.kind === "element");
  const paint = options.fill !== void 0 ? buildGradientFill(options.fill, `${caller}: fill`) : options.color !== void 0 || options.opacity !== void 0 ? elem(NAME_SOLID_FILL$5, { children: [editSolidColor(previous, options)] }) : void 0;
  if (options.widthEmu !== void 0) {
    const width = lineWidthEmu(options.widthEmu, `${caller}: widthEmu`);
    ln2.attrs = ln2.attrs.filter((a) => a.name.localName !== "w");
    ln2.attrs.push(attr(ATTR_W$3, String(width)));
  }
  if (paint) {
    removeChildrenIn(ln2, FILL_LOCALS);
    insertLnChild(ln2, paint);
  }
};
var setNoStroke = (spPr) => {
  const ln2 = ensureLn(spPr);
  removeChildrenIn(ln2, FILL_LOCALS);
  insertLnChild(ln2, elem(NAME_NO_FILL$2));
};
var NAME_PRST_DASH = qname("a", "prstDash", NS.dml);
var ATTR_VAL$11 = qname("", "val", "");
var ATTR_TYPE$7 = qname("", "type", "");
var ATTR_LEN = qname("", "len", "");
var NS_ASK = "http://schemas.microsoft.com/office/drawing/2018/sketchyshapes";
var NAME_EXT_LST$5 = qname("a", "extLst", NS.dml);
var NAME_EXT$14 = qname("a", "ext", NS.dml);
var ATTR_URI$5 = qname("", "uri", "");
var ATTR_SD = qname("", "sd", "");
var NAME_SKETCH_PROPS = qname("ask", "lineSketchStyleProps", NS_ASK);
var NAME_SKETCH_TYPE = qname("ask", "type", NS_ASK);
NS.dml;
var NAME_RPR$7 = qname("a", "rPr", NS.dml);
var NAME_LN$1 = qname("a", "ln", NS.dml);
var NAME_LATIN = qname("a", "latin", NS.dml);
var NAME_EA = qname("a", "ea", NS.dml);
var NAME_CS = qname("a", "cs", NS.dml);
var NAME_SOLID_FILL$4 = qname("a", "solidFill", NS.dml);
var NAME_U_FILL_TX = qname("a", "uFillTx", NS.dml);
var NAME_U_FILL = qname("a", "uFill", NS.dml);
var NAME_SRGB_CLR$3 = qname("a", "srgbClr", NS.dml);
var NAME_SCHEME_CLR$1 = qname("a", "schemeClr", NS.dml);
var ATTR_SZ = qname("", "sz", "");
var ATTR_B$1 = qname("", "b", "");
var ATTR_I = qname("", "i", "");
var ATTR_U = qname("", "u", "");
var ATTR_STRIKE = qname("", "strike", "");
var ATTR_SPC = qname("", "spc", "");
var ATTR_KERN = qname("", "kern", "");
var ATTR_NORMALIZE_H = qname("", "normalizeH", "");
var ATTR_BASELINE = qname("", "baseline", "");
var ATTR_CAP = qname("", "cap", "");
var ATTR_TYPEFACE$3 = qname("", "typeface", "");
var ATTR_VAL$10 = qname("", "val", "");
var NAME_HIGHLIGHT = qname("a", "highlight", NS.dml);
var NAME_NO_FILL$1 = qname("a", "noFill", NS.dml);
var NAME_BLIP_FILL$2 = qname("a", "blipFill", NS.dml);
var RPR_CHILD_RANK = {
  ln: 0,
  noFill: 1,
  solidFill: 1,
  gradFill: 1,
  blipFill: 1,
  pattFill: 1,
  grpFill: 1,
  effectLst: 2,
  effectDag: 2,
  highlight: 3,
  uLnTx: 4,
  uLn: 4,
  uFillTx: 5,
  uFill: 5,
  latin: 6,
  ea: 7,
  cs: 8,
  sym: 9,
  hlinkClick: 10,
  hlinkMouseOver: 11,
  rtl: 12,
  extLst: 13
};
var rprChildRank = (el) => el.name.namespaceURI === NS.dml ? RPR_CHILD_RANK[el.name.localName] ?? 99 : 99;
var setOrRemoveAttr = (attrs, name2, value) => {
  const filtered = attrs.filter((a) => a.name.localName !== name2.localName);
  if (value !== null) filtered.push(attr(name2, value));
  return filtered;
};
var setSolidFill = (rPr, value, transforms) => {
  if (value === null) {
    removeAnyFill(rPr);
    return;
  }
  const parsed = parseColor(value);
  if (parsed === null) throw new Error(`unrecognized color: ${value}`);
  removeAnyFill(rPr);
  const inner = parsed.kind === "srgb" ? elem(NAME_SRGB_CLR$3, { attrs: [attr(ATTR_VAL$10, parsed.hex)] }) : elem(NAME_SCHEME_CLR$1, { attrs: [attr(ATTR_VAL$10, parsed.token)] });
  if (transforms !== void 0) inner.children = buildColorTransforms(transforms);
  insertChildByRank(rPr, elem(NAME_SOLID_FILL$4, { children: [inner] }), rprChildRank);
};
var setTextFill = (rPr, fill, images) => {
  if (fill.kind === "gradient") setGradientFill(rPr, fill);
  else if (fill.kind === "pattern") setPatternFill(rPr, fill);
  else if (fill.kind === "none") {
    removeAnyFill(rPr);
    rPr.children.push(elem(NAME_NO_FILL$1));
  } else {
    const relationshipId = images.embed(fill.bytes);
    removeAnyFill(rPr);
    rPr.children.push(elem(NAME_BLIP_FILL$2, {
      attrs: [attr(qname("", "rotWithShape", ""), "1")],
      children: [elem(qname("a", "blip", NS.dml), { attrs: [attr(qname("r", "embed", NS.officeDocRels), relationshipId)] }), elem(qname("a", "stretch", NS.dml), { children: [elem(qname("a", "fillRect", NS.dml))] })]
    }));
  }
  const chosen = rPr.children.find((child) => child.kind === "element" && child.name.namespaceURI === NS.dml && [
    "noFill",
    "solidFill",
    "gradFill",
    "blipFill",
    "pattFill",
    "grpFill"
  ].includes(child.name.localName));
  if (chosen?.kind === "element") {
    rPr.children = rPr.children.filter((child) => child !== chosen);
    insertChildByRank(rPr, chosen, rprChildRank);
  }
};
var setUnderlineFill = (rPr, value) => {
  rPr.children = rPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && (c.name.localName === "uFillTx" || c.name.localName === "uFill")));
  insertChildByRank(rPr, value === null ? elem(NAME_U_FILL_TX) : (() => {
    const parsed = parseColor(value);
    if (parsed === null) throw new Error(`unrecognized underline color: ${value}`);
    return elem(NAME_U_FILL, { children: [elem(NAME_SOLID_FILL$4, { children: [parsed.kind === "srgb" ? elem(NAME_SRGB_CLR$3, { attrs: [attr(ATTR_VAL$10, parsed.hex)] }) : elem(NAME_SCHEME_CLR$1, { attrs: [attr(ATTR_VAL$10, parsed.token)] })] })] });
  })(), rprChildRank);
};
var setLatin = (rPr, font) => {
  rPr.children = rPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "latin"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_LATIN, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setEastAsian = (rPr, font) => {
  rPr.children = rPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "ea"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_EA, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setComplexScript = (rPr, font) => {
  rPr.children = rPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "cs"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_CS, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setHighlight = (rPr, value) => {
  rPr.children = rPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "highlight"));
  if (value === null) return;
  const parsed = parseColor(value);
  if (parsed === null) throw new Error(`unrecognized highlight color: ${value}`);
  insertChildByRank(rPr, elem(NAME_HIGHLIGHT, { children: [parsed.kind === "srgb" ? elem(NAME_SRGB_CLR$3, { attrs: [attr(ATTR_VAL$10, parsed.hex)] }) : elem(NAME_SCHEME_CLR$1, { attrs: [attr(ATTR_VAL$10, parsed.token)] })] }), rprChildRank);
};
var validateFormatEnums = (format, caller, images) => {
  if (format.underline != null && typeof format.underline !== "boolean") oneOf(format.underline, UNDERLINES, `${caller}: underline`);
  if (format.strike != null && typeof format.strike !== "boolean") oneOf(format.strike, STRIKES, `${caller}: strike`);
  if (format.cap != null) oneOf(format.cap, [
    "none",
    "small",
    "all"
  ], `${caller}: cap`);
  if (format.colorTransforms !== void 0) {
    if (format.color == null) throw new Error(`${caller}: colorTransforms requires color`);
    buildColorTransforms(format.colorTransforms);
  }
  const effectColors = [
    ["outline", format.outline],
    ["shadow", format.shadow],
    ["innerShadow", format.innerShadow],
    ["glow", format.glow]
  ];
  for (const [field, value] of effectColors) {
    if (value?.colorTransforms === void 0) continue;
    if (value.color === void 0) throw new Error(`${caller}: ${field}.colorTransforms requires ${field}.color`);
    buildColorTransforms(value.colorTransforms);
  }
  if (format.textFill !== void 0) {
    if (format.color !== void 0) throw new Error(`${caller}: color and textFill are mutually exclusive; pass one`);
    validateTextFill(format.textFill, `${caller}: textFill`, images);
  }
  if (format.outline) validateStrokeFill(format.outline, `${caller}: outline`);
};
var validateTextFill = (fill, caller, images) => {
  switch (fill.kind) {
    case "pattern":
      validatePatternFillOptions(fill, caller);
      return;
    case "gradient":
      validateGradientFillOptions(fill, caller);
      return;
    case "none":
      return;
    case "image":
      if (!images) throw new Error(`${caller}: a picture fill needs a slide or notes text body`);
      images.check(fill.bytes);
      return;
    default:
      throw new Error(`${caller}: unknown fill kind ${JSON.stringify(fill)}`);
  }
};
var applyRunFormat = (rPr, format, caller = "setShapeRunFormat", images) => {
  validateFormatEnums(format, caller, images);
  applyValidatedRunFormat(rPr, format, images);
};
var applyValidatedRunFormat = (rPr, format, images) => {
  let attrs = rPr.attrs;
  if (format.size !== void 0) {
    const sz = fontSizeHundredthPt(format.size * 100, "setShapeRunFormat: size");
    attrs = setOrRemoveAttr(attrs, ATTR_SZ, String(sz));
  }
  if (format.bold !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_B$1, format.bold === null ? null : format.bold ? "1" : "0");
  if (format.italic !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_I, format.italic ? "1" : "0");
  if (format.underline !== void 0) {
    const value = format.underline === false ? "none" : format.underline === true ? "sng" : format.underline;
    attrs = setOrRemoveAttr(attrs, ATTR_U, value);
  }
  if (format.strike !== void 0) {
    const value = format.strike === false ? "noStrike" : format.strike === true ? "sngStrike" : format.strike;
    attrs = setOrRemoveAttr(attrs, ATTR_STRIKE, value);
  }
  if (format.spc !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_SPC, format.spc === null ? null : String(textPointSpacing(format.spc, "setShapeRunFormat: spc")));
  if (format.kern !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_KERN, String(Math.round(format.kern)));
  if (format.normalizeHeight !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_NORMALIZE_H, format.normalizeHeight ? "1" : "0");
  if (format.baseline !== void 0) {
    const pct = Math.round(format.baseline * 1e5);
    attrs = setOrRemoveAttr(attrs, ATTR_BASELINE, String(pct));
  }
  if (format.cap !== void 0) attrs = setOrRemoveAttr(attrs, ATTR_CAP, format.cap);
  rPr.attrs = attrs;
  if (format.font !== void 0) setLatin(rPr, format.font);
  if (format.fontEastAsian !== void 0) setEastAsian(rPr, format.fontEastAsian);
  if (format.fontComplexScript !== void 0) setComplexScript(rPr, format.fontComplexScript);
  if (format.textFill !== void 0) setTextFill(rPr, format.textFill, images);
  else if (format.color !== void 0) setSolidFill(rPr, format.color, format.colorTransforms);
  if (format.underlineColor !== void 0) setUnderlineFill(rPr, format.underlineColor);
  if (format.highlight !== void 0) setHighlight(rPr, format.highlight);
  if (format.outline !== void 0) setRunOutline(rPr, format.outline);
  if (format.shadow !== void 0) if (format.shadow === null) removeEffect(rPr, "outerShdw");
  else setShadow(rPr, format.shadow, rPrEffectPlacement);
  if (format.innerShadow !== void 0) if (format.innerShadow === null) removeEffect(rPr, "innerShdw");
  else setInnerShadow(rPr, format.innerShadow, rPrEffectPlacement);
  if (format.glow !== void 0) if (format.glow === null) removeEffect(rPr, "glow");
  else setGlow(rPr, format.glow, rPrEffectPlacement);
  if (format.reflection !== void 0) if (format.reflection === null) removeEffect(rPr, "reflection");
  else setReflection(rPr, format.reflection, rPrEffectPlacement);
};
var rPrEffectPlacement = (rPr) => {
  const own = RPR_CHILD_RANK.effectLst;
  for (let i = 0; i < rPr.children.length; i++) {
    const c = rPr.children[i];
    if (c?.kind === "element" && rprChildRank(c) > own) return i;
  }
  return rPr.children.length;
};
var setRunOutline = (rPr, outline) => {
  const existing = firstChildElement(rPr, NAME_LN$1);
  if (outline === null) {
    if (existing) rPr.children = rPr.children.filter((c) => c !== existing);
    return;
  }
  const ln2 = existing ?? elem(NAME_LN$1);
  applyStroke(ln2, outline, "setShapeRunFormat: outline");
  if (outline.colorTransforms !== void 0) {
    const color2 = firstChildElement(ln2, NAME_SOLID_FILL$4)?.children.find((child) => child.kind === "element");
    if (color2?.kind === "element") color2.children = buildColorTransforms(outline.colorTransforms);
  }
  if (!existing) insertChildByRank(rPr, ln2, rprChildRank);
};
var VISUAL_RUN_ATTRIBUTES = /* @__PURE__ */ new Set([
  "kumimoji",
  "sz",
  "b",
  "i",
  "u",
  "strike",
  "kern",
  "cap",
  "spc",
  "normalizeH",
  "baseline"
]);
var VISUAL_RUN_CHILDREN = /* @__PURE__ */ new Set([
  "ln",
  "noFill",
  "solidFill",
  "gradFill",
  "blipFill",
  "pattFill",
  "grpFill",
  "effectLst",
  "effectDag",
  "highlight",
  "uLnTx",
  "uLn",
  "uFillTx",
  "uFill",
  "latin",
  "ea",
  "cs",
  "sym"
]);
var resetRunFormat = (properties) => {
  properties.attrs = properties.attrs.filter((a) => a.name.namespaceURI !== "" || !VISUAL_RUN_ATTRIBUTES.has(a.name.localName));
  properties.children = properties.children.filter((c) => c.kind !== "element" || c.name.namespaceURI !== NS.dml || !VISUAL_RUN_CHILDREN.has(c.name.localName));
};
var resetTextBodyRunFormats = (node) => {
  if (node.name.namespaceURI === NS.dml && [
    "rPr",
    "defRPr",
    "endParaRPr"
  ].includes(node.name.localName)) {
    resetRunFormat(node);
    return;
  }
  for (const child of node.children) if (child.kind === "element" && child.name.namespaceURI === NS.dml && child.name.localName !== "extLst") resetTextBodyRunFormats(child);
};
var applyFormatToAllRuns = (txBody, format, caller = "setShapeTextFormat", reset = false, images) => {
  validateFormatEnums(format, caller, images);
  applyValidatedFormatToAllRuns(txBody, format, reset, images);
};
var applyValidatedFormatToAllRuns = (txBody, format, reset = false, images) => {
  if (reset) {
    applyValidatedRunFormat(elem(NAME_RPR$7), format, images);
    resetTextBodyRunFormats(txBody);
  }
  for (const p of txBody.children) {
    if (p.kind !== "element" || p.name.namespaceURI !== NS.dml || p.name.localName !== "p") continue;
    const existingEnd = firstChildElement(p, qname("a", "endParaRPr", NS.dml));
    const end = existingEnd ?? elem(qname("a", "endParaRPr", NS.dml));
    applyValidatedRunFormat(end, format, images);
    if (!existingEnd && (end.attrs.length || end.children.length)) p.children.push(end);
    for (const r of p.children) {
      if (r.kind !== "element" || r.name.namespaceURI !== NS.dml || r.name.localName !== "r") continue;
      let rPr = firstChildElement(r, NAME_RPR$7);
      if (rPr === null) {
        rPr = elem(NAME_RPR$7);
        r.children.unshift(rPr);
      }
      applyValidatedRunFormat(rPr, format, images);
    }
    const equation = equationRunProperties(p);
    if (equation.math.length > 0) {
      const { font: _font, fontEastAsian: _ea, fontComplexScript: _cs, ...mathFormat } = format;
      for (const rPr of equation.math) applyValidatedRunFormat(rPr, mathFormat, images);
      for (const rPr of equation.fallback) applyValidatedRunFormat(rPr, format, images);
    }
  }
};
var m$1 = (localName) => qname("m", localName, NS.math);
var NAME_VAL$2 = m$1("val");
var NAME_A_RPR$3 = qname("a", "rPr", NS.dml);
var NAME_A_R$1 = qname("a", "r", NS.dml);
var NAME_A_T$1 = qname("a", "t", NS.dml);
var NAME_A14_M = qname("a14", "m", NS.a14);
var NAME_ALTERNATE_CONTENT$1 = qname("mc", "AlternateContent", NS.mc);
var NAME_CHOICE$1 = qname("mc", "Choice", NS.mc);
var NAME_FALLBACK$1 = qname("mc", "Fallback", NS.mc);
var ATTR_REQUIRES$1 = qname("", "Requires", "");
var ATTR_XML_SPACE = qname("xml", "space", NS.xml);
var NAME_BU_CHAR = qname("a", "buChar", NS.dml);
var NAME_BU_AUTO_NUM = qname("a", "buAutoNum", NS.dml);
var NAME_BU_NONE$1 = qname("a", "buNone", NS.dml);
var NAME_BU_FONT = qname("a", "buFont", NS.dml);
var ATTR_CHAR = qname("", "char", "");
var ATTR_BU_TYPE = qname("", "type", "");
var ATTR_TYPEFACE$2 = qname("", "typeface", "");
var NAME_P$5 = qname("a", "p", NS.dml);
var NAME_R$4 = qname("a", "r", NS.dml);
var NAME_T$5 = qname("a", "t", NS.dml);
var NAME_RPR$6 = qname("a", "rPr", NS.dml);
var NAME_PPR$1 = qname("a", "pPr", NS.dml);
var NAME_END_PARA_RPR = qname("a", "endParaRPr", NS.dml);
var NAME_BR = qname("a", "br", NS.dml);
NS.xml;
var cloneAttrs = (attrs) => attrs.map((a) => attr(a.name, a.value));
var cloneElement = (e) => elem(e.name, {
  attrs: cloneAttrs(e.attrs),
  prefixDecls: new Map(e.prefixDecls),
  children: e.children.map(cloneNode)
});
var cloneNode = (n) => {
  switch (n.kind) {
    case "element":
      return cloneElement(n);
    case "text":
      return {
        kind: "text",
        data: n.data
      };
    case "cdata":
      return {
        kind: "cdata",
        data: n.data
      };
    case "comment":
      return {
        kind: "comment",
        data: n.data
      };
    case "pi":
      return {
        kind: "pi",
        target: n.target,
        data: n.data
      };
  }
};
var findFirstRunProperties = (txBody) => {
  const firstP = firstChildElement(txBody, NAME_P$5);
  if (firstP === null) return null;
  const firstR = firstChildElement(firstP, NAME_R$4);
  if (firstR === null) return null;
  return firstChildElement(firstR, NAME_RPR$6);
};
var findFirstParagraphProperties = (txBody) => {
  const firstP = firstChildElement(txBody, NAME_P$5);
  if (firstP === null) return null;
  return firstChildElement(firstP, NAME_PPR$1);
};
var removeAllParagraphs = (txBody) => {
  txBody.children = txBody.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "p"));
};
var normalizeBulletStyle = (s, caller) => {
  if (typeof s === "string") oneOf(s, [
    "bullet",
    "number",
    "none"
  ], `${caller}: bullets`);
  if (s === "bullet") return {
    kind: "char",
    char: "\u2022"
  };
  if (s === "number") return {
    kind: "autoNum",
    type: "arabicPeriod"
  };
  if (s === "none") return { kind: "none" };
  if ("char" in s) return {
    kind: "char",
    char: s.char
  };
  return {
    kind: "autoNum",
    type: oneOf(s.autoNum, AUTO_NUMBER_SCHEMES, `${caller}: bullets.autoNum`)
  };
};
var buildBulletElement = (n) => {
  switch (n.kind) {
    case "char":
      return elem(NAME_BU_CHAR, { attrs: [attr(ATTR_CHAR, n.char)] });
    case "autoNum":
      return elem(NAME_BU_AUTO_NUM, { attrs: [attr(ATTR_BU_TYPE, n.type)] });
    case "none":
      return elem(NAME_BU_NONE$1);
  }
};
var NAME_PPR_FOR_BULLET = qname("a", "pPr", NS.dml);
var NAME_P_FOR_BULLET = qname("a", "p", NS.dml);
var alignToken = (a, caller) => {
  oneOf(a, [
    "left",
    "center",
    "right",
    "justify",
    "distribute",
    "l",
    "ctr",
    "r",
    "just",
    "dist",
    "justLow",
    "thaiDist"
  ], `${caller}: align`);
  switch (a) {
    case "left":
    case "l":
      return "l";
    case "center":
    case "ctr":
      return "ctr";
    case "right":
    case "r":
      return "r";
    case "justify":
    case "just":
      return "just";
    case "distribute":
    case "dist":
      return "dist";
    default:
      return a;
  }
};
var ATTR_ALGN = qname("", "algn", "");
var applyAlignmentTokenToAllParagraphs = (txBody, token) => {
  for (const p of txBody.children) {
    if (p.kind !== "element" || p.name.namespaceURI !== NAME_P_FOR_BULLET.namespaceURI || p.name.localName !== "p") continue;
    let pPr = firstChildElement(p, NAME_PPR_FOR_BULLET);
    if (pPr === null) {
      pPr = elem(NAME_PPR_FOR_BULLET);
      p.children.unshift(pPr);
    }
    pPr.attrs = pPr.attrs.filter((a) => a.name.localName !== "algn");
    pPr.attrs.push(attr(ATTR_ALGN, token));
  }
};
var BULLET_INDENT_BY_LEVEL = [
  {
    marL: 342900,
    indent: -342900
  },
  {
    marL: 742950,
    indent: -285750
  },
  {
    marL: 1143e3,
    indent: -228600
  },
  {
    marL: 1600200,
    indent: -228600
  },
  {
    marL: 2057400,
    indent: -228600
  }
];
var BULLET_INDENT_BASE_PT = 18;
var HUNDREDTHS_PER_PT = 100;
var paragraphSizePt = (paragraph) => {
  for (const child of paragraph.children) {
    if (child.kind !== "element" || child.name.namespaceURI !== NS.dml) continue;
    const sz = (child.name.localName === "r" || child.name.localName === "fld" ? firstChildElement(child, NAME_RPR$6) : child.name.localName === "endParaRPr" ? child : null)?.attrs.find((a) => a.name.namespaceURI === "" && a.name.localName === "sz");
    if (sz !== void 0) return Number(sz.value) / HUNDREDTHS_PER_PT;
  }
  return BULLET_INDENT_BASE_PT;
};
var bulletIndentForLevel = (lvl, sizePt) => {
  const base = BULLET_INDENT_BY_LEVEL[Math.min(lvl, BULLET_INDENT_BY_LEVEL.length - 1)];
  const scale = sizePt / BULLET_INDENT_BASE_PT;
  return {
    marL: Math.round(base.marL * scale),
    indent: Math.round(base.indent * scale)
  };
};
var ATTR_MAR_L$1 = qname("", "marL", "");
var ATTR_INDENT$1 = qname("", "indent", "");
var hasAttr = (el, local) => el.attrs.some((a) => a.name.namespaceURI === "" && a.name.localName === local);
var applyNormalizedBullet = (paragraph, style) => {
  let pPr = firstChildElement(paragraph, NAME_PPR_FOR_BULLET);
  if (pPr === null) {
    pPr = elem(NAME_PPR_FOR_BULLET);
    paragraph.children.unshift(pPr);
  }
  pPr.children = pPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && (c.name.localName === "buChar" || c.name.localName === "buAutoNum" || c.name.localName === "buNone" || c.name.localName === "buFont")));
  if (style.kind !== "none") {
    const lvl = Number.parseInt(pPr.attrs.find((a) => a.name.localName === "lvl")?.value ?? "0", 10);
    const { marL, indent } = bulletIndentForLevel(Number.isFinite(lvl) ? lvl : 0, paragraphSizePt(paragraph));
    if (!hasAttr(pPr, "marL")) pPr.attrs.push(attr(ATTR_MAR_L$1, String(marL)));
    if (!hasAttr(pPr, "indent")) pPr.attrs.push(attr(ATTR_INDENT$1, String(indent)));
  }
  if (style.kind === "autoNum") pPr.children.push(elem(NAME_BU_FONT, { attrs: [attr(ATTR_TYPEFACE$2, "+mj-lt")] }));
  pPr.children.push(buildBulletElement(style));
};
var applyBulletToAllParagraphs = (txBody, style) => {
  const normalized = normalizeBulletStyle(style, "setShapeBulletStyle");
  for (const p of txBody.children) {
    if (p.kind !== "element" || p.name.namespaceURI !== NAME_P_FOR_BULLET.namespaceURI || p.name.localName !== "p") continue;
    applyNormalizedBullet(p, normalized);
  }
};
var setTextBody = (txBody, value, bullets, newlines = "paragraph") => {
  const normalized = bullets === void 0 ? void 0 : normalizeBulletStyle(bullets, "setShapeText");
  const rPrTemplate = findFirstRunProperties(txBody);
  const pPrTemplate = findFirstParagraphProperties(txBody);
  removeAllParagraphs(txBody);
  const lines = newlines === "break" ? [value] : value.split("\n");
  for (const line of lines) {
    const runs = line.split("\n").flatMap((part, index) => [...index ? [elem(qname("a", "br", NS.dml), { children: rPrTemplate ? [cloneElement(rPrTemplate)] : [] })] : [], ...part || !line ? [elem(NAME_R$4, { children: [...rPrTemplate ? [cloneElement(rPrTemplate)] : [], elem(NAME_T$5, { children: part ? [text(part)] : [] })] })] : []]);
    const p = elem(NAME_P$5, { children: [...pPrTemplate ? [cloneElement(pPrTemplate)] : [], ...runs] });
    if (normalized !== void 0) applyNormalizedBullet(p, normalized);
    txBody.children.push(p);
  }
};
var dml = (local) => qname("a", local, NS.dml);
var NAME_SCENE_3D = dml("scene3d");
var NAME_SP_3D = dml("sp3d");
var NAME_CAMERA = dml("camera");
var NAME_LIGHT_RIG = dml("lightRig");
var NAME_ROT = dml("rot");
var NAME_BEVEL_T = dml("bevelT");
var NAME_BEVEL_B = dml("bevelB");
var NAME_EXTRUSION_CLR = dml("extrusionClr");
var NAME_CONTOUR_CLR = dml("contourClr");
var ANGLE_UNITS_PER_DEGREE = 6e4;
var FULL_TURN_DEGREES = 360;
var FULL_TURN_UNITS = FULL_TURN_DEGREES * ANGLE_UNITS_PER_DEGREE;
var BODY_PR_CHILD_RANK = {
  prstTxWarp: 0,
  noAutofit: 1,
  normAutofit: 1,
  spAutoFit: 1,
  scene3d: 2,
  sp3d: 3,
  flatTx: 3,
  extLst: 4
};
var bodyPrChildRank = (el) => el.name.namespaceURI === NS.dml ? BODY_PR_CHILD_RANK[el.name.localName] ?? 99 : 99;
var ATTR_NAME$18 = qname("", "name", "");
var ATTR_FMLA$1 = qname("", "fmla", "");
var ATTR_X$11 = qname("", "x", "");
var ATTR_Y$11 = qname("", "y", "");
var ATTR_W$2 = qname("", "w", "");
var ATTR_H$1 = qname("", "h", "");
var ATTR_WR = qname("", "wR", "");
var ATTR_HR = qname("", "hR", "");
var ATTR_ST_ANG = qname("", "stAng", "");
var ATTR_SW_ANG = qname("", "swAng", "");
var ATTR_FILL$5 = qname("", "fill", "");
var ATTR_STROKE = qname("", "stroke", "");
var ATTR_L = qname("", "l", "");
var ATTR_T = qname("", "t", "");
var ATTR_R = qname("", "r", "");
var ATTR_B = qname("", "b", "");
var NAME_AV_LST$5 = qname("a", "avLst", NS.dml);
var NAME_GD_LST = qname("a", "gdLst", NS.dml);
var NAME_PATH_LST = qname("a", "pathLst", NS.dml);
var NAME_RECT = qname("a", "rect", NS.dml);
NS.dml;
var NAME_RPR$5 = qname("a", "rPr", NS.dml);
var NAME_HLINK_CLICK$1 = qname("a", "hlinkClick", NS.dml);
var ATTR_R_ID$3 = qname("r", "id", NS.officeDocRels);
var NAME_BLIP_FILL$1 = qname("p", "blipFill", NS.pml);
var NAME_BLIP$1 = qname("a", "blip", NS.dml);
var ATTR_R_EMBED$2 = qname("r", "embed", NS.officeDocRels);
var BUILTIN_PICTURE_STYLES = [
  "Simple Frame, White",
  "Beveled Matte, White",
  "Metal Frame",
  "Drop Shadow Rectangle",
  "Reflected Rounded Rectangle",
  "Soft Edge Rectangle",
  "Double Frame, Black",
  "Thick Matte, Black",
  "Simple Frame, Black",
  "Beveled Oval, Black",
  "Compound Frame, Black",
  "Moderate Frame, Black",
  "Center Shadow Rectangle",
  "Rounded Diagonal Corner, White",
  "Snip Diagonal Corner, White",
  "Moderate Frame, White",
  "Rotated, White",
  "Perspective Shadow, White",
  "Relaxed Perspective, White",
  "Soft Edge Oval",
  "Bevel Rectangle",
  "Bevel Perspective",
  "Reflected Perspective Right",
  "Bevel Perspective Left, White",
  "Reflected Bevel, Black",
  "Reflected Bevel, White",
  "Metal Rounded Rectangle",
  "Metal Oval"
];
var styleIndex = new Map(BUILTIN_PICTURE_STYLES.map((name2, i) => [name2, i]));
var NAME_SP_PR$8 = qname("p", "spPr", NS.pml);
var NAME_GRP_SP_PR$4 = qname("p", "grpSpPr", NS.pml);
var NAME_A_XFRM$6 = qname("a", "xfrm", NS.dml);
var NAME_P_XFRM$2 = qname("p", "xfrm", NS.pml);
var NAME_OFF$9 = qname("a", "off", NS.dml);
var NAME_EXT$13 = qname("a", "ext", NS.dml);
var ATTR_X$10 = qname("", "x", "");
var ATTR_Y$10 = qname("", "y", "");
var ATTR_CX$9 = qname("", "cx", "");
var ATTR_CY$9 = qname("", "cy", "");
var ATTR_ROT_R = qname("", "rot", "");
var ATTR_FLIP_H_R = qname("", "flipH", "");
var ATTR_FLIP_V_R = qname("", "flipV", "");
var NAME_SP_PR$7 = qname("p", "spPr", NS.pml);
var NAME_GRP_SP_PR$3 = qname("p", "grpSpPr", NS.pml);
var NAME_A_XFRM$5 = qname("a", "xfrm", NS.dml);
var NAME_P_XFRM$1 = qname("p", "xfrm", NS.pml);
var NAME_OFF$8 = qname("a", "off", NS.dml);
var NAME_EXT$12 = qname("a", "ext", NS.dml);
var ATTR_X$9 = qname("", "x", "");
var ATTR_Y$9 = qname("", "y", "");
var ATTR_CX$8 = qname("", "cx", "");
var ATTR_CY$8 = qname("", "cy", "");
var ATTR_ROT = qname("", "rot", "");
var ATTR_FLIP_H$1 = qname("", "flipH", "");
var ATTR_FLIP_V$1 = qname("", "flipV", "");
var NAME_PRST_GEOM$4 = qname("a", "prstGeom", NS.dml);
var NAME_AV_LST$4 = qname("a", "avLst", NS.dml);
var NAME_GD = qname("a", "gd", NS.dml);
var ATTR_NAME$17 = qname("", "name", "");
var ATTR_FMLA = qname("", "fmla", "");
var NAME_CSLD$4 = qname("p", "cSld", NS.pml);
var NAME_SP_TREE$3 = qname("p", "spTree", NS.pml);
var NAME_NV_SP_PR$5 = qname("p", "nvSpPr", NS.pml);
var NAME_NV_PIC_PR$3 = qname("p", "nvPicPr", NS.pml);
var NAME_NV_GRP_SP_PR$3 = qname("p", "nvGrpSpPr", NS.pml);
var NAME_NV_GRAPHIC_FRAME_PR$2 = qname("p", "nvGraphicFramePr", NS.pml);
var NAME_NV_CXN_SP_PR$1 = qname("p", "nvCxnSpPr", NS.pml);
var NAME_C_NV_PR$9 = qname("p", "cNvPr", NS.pml);
var NAME_NV_PR$12 = qname("p", "nvPr", NS.pml);
var NAME_PH$3 = qname("p", "ph", NS.pml);
var NAME_TX_BODY$11 = qname("p", "txBody", NS.pml);
var ATTR_ID$19 = qname("", "id", "");
var ATTR_NAME$16 = qname("", "name", "");
var ATTR_TYPE$6 = qname("", "type", "");
var ATTR_IDX$7 = qname("", "idx", "");
var NV_BY_KIND = {
  shape: NAME_NV_SP_PR$5,
  picture: NAME_NV_PIC_PR$3,
  group: NAME_NV_GRP_SP_PR$3,
  graphicFrame: NAME_NV_GRAPHIC_FRAME_PR$2,
  connector: NAME_NV_CXN_SP_PR$1
};
var classifyShapeElement = (element) => {
  if (element.name.namespaceURI !== NS.pml) return null;
  switch (element.name.localName) {
    case "sp":
      return "shape";
    case "pic":
      return "picture";
    case "grpSp":
      return "group";
    case "graphicFrame":
      return "graphicFrame";
    case "cxnSp":
      return "connector";
    default:
      return null;
  }
};
var extractShape = (element, kind) => {
  const nvContainer = firstChildElement(element, NV_BY_KIND[kind]);
  let id2 = 0;
  let name2 = "";
  let placeholderType = null;
  let placeholderIdx = null;
  if (nvContainer !== null) {
    const cNvPr = firstChildElement(nvContainer, NAME_C_NV_PR$9);
    if (cNvPr !== null) {
      const idRaw = getAttrValue(cNvPr, ATTR_ID$19);
      if (idRaw !== null) id2 = Number.parseInt(idRaw, 10);
      const nameRaw = getAttrValue(cNvPr, ATTR_NAME$16);
      if (nameRaw !== null) name2 = nameRaw;
    }
    const nvPr = firstChildElement(nvContainer, NAME_NV_PR$12);
    if (nvPr !== null) {
      const ph = firstChildElement(nvPr, NAME_PH$3);
      if (ph !== null) {
        placeholderType = getAttrValue(ph, ATTR_TYPE$6);
        const idxRaw = getAttrValue(ph, ATTR_IDX$7);
        if (idxRaw !== null) placeholderIdx = Number.parseInt(idxRaw, 10);
      }
    }
  }
  let text2 = "";
  if (kind === "shape") {
    const txBody = firstChildElement(element, NAME_TX_BODY$11);
    if (txBody !== null) text2 = textBodyText(txBody);
  }
  return {
    kind,
    id: id2,
    name: name2,
    placeholderType,
    placeholderIdx,
    text: text2,
    element
  };
};
var UNDERSTOOD_CHOICES = /* @__PURE__ */ new Set([NS.a14]);
var collectShapes = (container, out, recurseIntoGroups, scope) => {
  for (const child of container.children) {
    if (child.kind !== "element") continue;
    if (isAlternateContent(child)) {
      const branch = selectAlternateContentBranch(child, UNDERSTOOD_CHOICES, scope);
      if (branch !== null) collectShapes(branch, out, recurseIntoGroups, withPrefixDecls(withPrefixDecls(scope, child), branch));
      continue;
    }
    const kind = classifyShapeElement(child);
    if (kind === null) continue;
    out.push(extractShape(child, kind));
    if (kind === "group" && recurseIntoGroups) collectShapes(child, out, recurseIntoGroups, withPrefixDecls(scope, child));
  }
};
var readShapeTreeFromCsldRoot = (root, expectedLocalName, options = {}) => {
  if (root.name.namespaceURI !== NS.pml || root.name.localName !== expectedLocalName) throw new Error(`expected <p:${expectedLocalName}>, got <${root.name.prefix}:${root.name.localName}>`);
  const cSld = firstChildElement(root, NAME_CSLD$4);
  if (cSld === null) throw new Error(`<p:${expectedLocalName}>: missing <p:cSld>`);
  const spTree = firstChildElement(cSld, NAME_SP_TREE$3);
  if (spTree === null) throw new Error("<p:cSld>: missing <p:spTree>");
  const shapes = [];
  const scope = withPrefixDecls(withPrefixDecls(root.prefixDecls, cSld), spTree);
  collectShapes(spTree, shapes, options.recurseIntoGroups ?? true, scope);
  return {
    shapes,
    cSld
  };
};
var readSlidePart = (root, options = {}) => {
  const { shapes } = readShapeTreeFromCsldRoot(root, "sld", options);
  return {
    shapes,
    root
  };
};
var NAME_CSLD$3 = qname("p", "cSld", NS.pml);
var ATTR_NAME$15 = qname("", "name", "");
var ATTR_TYPE$5 = qname("", "type", "");
var readSlideLayoutPart = (root, options = {}) => {
  const { shapes } = readShapeTreeFromCsldRoot(root, "sldLayout", options);
  const cSld = firstChildElement(root, NAME_CSLD$3);
  const name2 = cSld !== null ? getAttrValue(cSld, ATTR_NAME$15) : null;
  const layoutType = getAttrValue(root, ATTR_TYPE$5);
  return {
    name: name2 ?? "",
    layoutType,
    shapes,
    root
  };
};
var NAME_SLD = qname("p", "sld", NS.pml);
var NAME_CSLD$2 = qname("p", "cSld", NS.pml);
var NAME_SP_TREE$2 = qname("p", "spTree", NS.pml);
var NAME_NV_GRP_SP_PR$2 = qname("p", "nvGrpSpPr", NS.pml);
var NAME_C_NV_PR$8 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_GRP_SP_PR$2 = qname("p", "cNvGrpSpPr", NS.pml);
var NAME_NV_PR$11 = qname("p", "nvPr", NS.pml);
var NAME_GRP_SP_PR$2 = qname("p", "grpSpPr", NS.pml);
var NAME_SP$3 = qname("p", "sp", NS.pml);
var NAME_NV_SP_PR$4 = qname("p", "nvSpPr", NS.pml);
var NAME_C_NV_SP_PR$3 = qname("p", "cNvSpPr", NS.pml);
var NAME_SP_PR$6 = qname("p", "spPr", NS.pml);
var NAME_TX_BODY$10 = qname("p", "txBody", NS.pml);
var NAME_PH$2 = qname("p", "ph", NS.pml);
var NAME_BODY_PR$6 = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE$5 = qname("a", "lstStyle", NS.dml);
var NAME_P$4 = qname("a", "p", NS.dml);
var NAME_SP_LOCKS$1 = qname("a", "spLocks", NS.dml);
var ATTR_ID$18 = qname("", "id", "");
var ATTR_NAME$14 = qname("", "name", "");
var ATTR_TYPE$4 = qname("", "type", "");
var PLACEHOLDER_BINDING_ATTRIBUTES = /* @__PURE__ */ new Set([
  "type",
  "idx",
  "orient",
  "sz"
]);
var ATTR_NO_GRP$2 = qname("", "noGrp", "");
var buildSlideFromLayout = (layoutSpTree) => {
  const placeholders = [];
  for (const child of layoutSpTree.children) {
    if (child.kind !== "element") continue;
    if (child.name.namespaceURI !== NS.pml || child.name.localName !== "sp") continue;
    const nvSpPr = firstChildElement(child, NAME_NV_SP_PR$4);
    if (nvSpPr === null) continue;
    const nvPr = firstChildElement(nvSpPr, NAME_NV_PR$11);
    if (nvPr === null) continue;
    const ph = firstChildElement(nvPr, NAME_PH$2);
    if (ph === null) continue;
    placeholders.push(ph);
  }
  let nextShapeId2 = 2;
  const stubs = [];
  for (const ph of placeholders) {
    stubs.push(buildPlaceholderStub(nextShapeId2, ph));
    nextShapeId2++;
  }
  const cSld = elem(NAME_CSLD$2, { children: [elem(NAME_SP_TREE$2, { children: [
    buildNvGrpSpPr(1),
    buildGrpSpPr(),
    ...stubs
  ] })] });
  return {
    kind: "document",
    decl: {
      version: "1.0",
      encoding: "UTF-8",
      standalone: "yes"
    },
    prolog: [],
    root: elem(NAME_SLD, {
      prefixDecls: /* @__PURE__ */ new Map([
        ["a", NS.dml],
        ["r", NS.officeDocRels],
        ["p", NS.pml]
      ]),
      children: [cSld]
    }),
    epilog: []
  };
};
var buildNvGrpSpPr = (id2) => elem(NAME_NV_GRP_SP_PR$2, { children: [
  elem(NAME_C_NV_PR$8, { attrs: [attr(ATTR_ID$18, String(id2)), attr(ATTR_NAME$14, "")] }),
  elem(NAME_C_NV_GRP_SP_PR$2),
  elem(NAME_NV_PR$11)
] });
var buildGrpSpPr = () => elem(NAME_GRP_SP_PR$2);
var buildPlaceholderStub = (id2, layoutPlaceholder) => {
  const phType = getAttrValue(layoutPlaceholder, ATTR_TYPE$4);
  const nvPr = elem(NAME_NV_PR$11, { children: [elem(NAME_PH$2, { attrs: layoutPlaceholder.attrs.filter((a) => a.name.namespaceURI === "" && PLACEHOLDER_BINDING_ATTRIBUTES.has(a.name.localName)).map((a) => attr(a.name, a.value)) })] });
  const cNvSpPr = elem(NAME_C_NV_SP_PR$3, { children: [elem(NAME_SP_LOCKS$1, { attrs: [attr(ATTR_NO_GRP$2, "1")] })] });
  const name2 = inferPlaceholderName(id2, phType);
  return elem(NAME_SP$3, { children: [
    elem(NAME_NV_SP_PR$4, { children: [
      elem(NAME_C_NV_PR$8, { attrs: [attr(ATTR_ID$18, String(id2)), attr(ATTR_NAME$14, name2)] }),
      cNvSpPr,
      nvPr
    ] }),
    elem(NAME_SP_PR$6),
    elem(NAME_TX_BODY$10, { children: [
      elem(NAME_BODY_PR$6),
      elem(NAME_LST_STYLE$5),
      elem(NAME_P$4, { children: [text("")] })
    ] })
  ] });
};
var inferPlaceholderName = (id2, phType) => {
  switch (phType) {
    case "title":
      return `Title ${id2 - 1}`;
    case "ctrTitle":
      return `Centered Title ${id2 - 1}`;
    case "subTitle":
      return `Subtitle ${id2 - 1}`;
    case "body":
      return `Content Placeholder ${id2 - 1}`;
    case "pic":
      return `Picture Placeholder ${id2 - 1}`;
    case "chart":
      return `Chart Placeholder ${id2 - 1}`;
    case "tbl":
      return `Table Placeholder ${id2 - 1}`;
    case "dt":
      return `Date Placeholder ${id2 - 1}`;
    case "sldNum":
      return `Slide Number Placeholder ${id2 - 1}`;
    case "ftr":
      return `Footer Placeholder ${id2 - 1}`;
    case "hdr":
      return `Header Placeholder ${id2 - 1}`;
    default:
      return `Placeholder ${id2 - 1}`;
  }
};
var NAME_SP$2 = qname("p", "sp", NS.pml);
var NAME_NV_SP_PR$3 = qname("p", "nvSpPr", NS.pml);
var NAME_C_NV_PR$7 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_SP_PR$2 = qname("p", "cNvSpPr", NS.pml);
var NAME_NV_PR$10 = qname("p", "nvPr", NS.pml);
var NAME_SP_PR$5 = qname("p", "spPr", NS.pml);
var NAME_TX_BODY$9 = qname("p", "txBody", NS.pml);
var NAME_A_XFRM$4 = qname("a", "xfrm", NS.dml);
var NAME_OFF$7 = qname("a", "off", NS.dml);
var NAME_EXT$11 = qname("a", "ext", NS.dml);
var NAME_PRST_GEOM$3 = qname("a", "prstGeom", NS.dml);
var NAME_AV_LST$3 = qname("a", "avLst", NS.dml);
var NAME_NO_FILL = qname("a", "noFill", NS.dml);
var NAME_BODY_PR$5 = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE$4 = qname("a", "lstStyle", NS.dml);
var NAME_P$3 = qname("a", "p", NS.dml);
var NAME_R$3 = qname("a", "r", NS.dml);
var NAME_RPR$4 = qname("a", "rPr", NS.dml);
var NAME_T$4 = qname("a", "t", NS.dml);
var ATTR_ID$17 = qname("", "id", "");
var ATTR_NAME$13 = qname("", "name", "");
var ATTR_TX_BOX$1 = qname("", "txBox", "");
var ATTR_X$8 = qname("", "x", "");
var ATTR_Y$8 = qname("", "y", "");
var ATTR_CX$7 = qname("", "cx", "");
var ATTR_CY$7 = qname("", "cy", "");
var ATTR_PRST$4 = qname("", "prst", "");
var ATTR_WRAP$1 = qname("", "wrap", "");
var ATTR_RTL_COL$1 = qname("", "rtlCol", "");
var ATTR_LANG$4 = qname("", "lang", "");
NS.xml;
var buildTextBox = (opts) => {
  const name2 = opts.name ?? `TextBox ${opts.id}`;
  const nvSpPr = elem(NAME_NV_SP_PR$3, { children: [
    elem(NAME_C_NV_PR$7, { attrs: [attr(ATTR_ID$17, String(opts.id)), attr(ATTR_NAME$13, name2)] }),
    elem(NAME_C_NV_SP_PR$2, { attrs: [attr(ATTR_TX_BOX$1, "1")] }),
    elem(NAME_NV_PR$10)
  ] });
  const spPr = elem(NAME_SP_PR$5, { children: [
    elem(NAME_A_XFRM$4, { children: [elem(NAME_OFF$7, { attrs: [attr(ATTR_X$8, String(emuCoordinate(opts.x, "addSlideTextBox: x"))), attr(ATTR_Y$8, String(emuCoordinate(opts.y, "addSlideTextBox: y")))] }), elem(NAME_EXT$11, { attrs: [attr(ATTR_CX$7, String(emuExtent(opts.w, "addSlideTextBox: w"))), attr(ATTR_CY$7, String(emuExtent(opts.h, "addSlideTextBox: h")))] })] }),
    elem(NAME_PRST_GEOM$3, {
      attrs: [attr(ATTR_PRST$4, "rect")],
      children: [elem(NAME_AV_LST$3)]
    }),
    elem(NAME_NO_FILL)
  ] });
  const paragraphs = opts.text.split("\n").map((line) => {
    const t = elem(NAME_T$4, { children: line.length > 0 ? [text(line)] : [] });
    return elem(NAME_P$3, { children: [elem(NAME_R$3, { children: [elem(NAME_RPR$4, { attrs: [attr(ATTR_LANG$4, "en-US")] }), t] })] });
  });
  return elem(NAME_SP$2, { children: [
    nvSpPr,
    spPr,
    elem(NAME_TX_BODY$9, { children: [
      elem(NAME_BODY_PR$5, { attrs: [attr(ATTR_WRAP$1, "square"), attr(ATTR_RTL_COL$1, "0")] }),
      elem(NAME_LST_STYLE$4),
      ...paragraphs
    ] })
  ] });
};
var NAME_SP$1 = qname("p", "sp", NS.pml);
var NAME_NV_SP_PR$2 = qname("p", "nvSpPr", NS.pml);
var NAME_C_NV_PR$6 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_SP_PR$1 = qname("p", "cNvSpPr", NS.pml);
var NAME_NV_PR$9 = qname("p", "nvPr", NS.pml);
var NAME_SP_PR$4 = qname("p", "spPr", NS.pml);
var NAME_TX_BODY$8 = qname("p", "txBody", NS.pml);
var NAME_A_XFRM$3 = qname("a", "xfrm", NS.dml);
var NAME_OFF$6 = qname("a", "off", NS.dml);
var NAME_EXT$10 = qname("a", "ext", NS.dml);
var NAME_PRST_GEOM$2 = qname("a", "prstGeom", NS.dml);
var NAME_AV_LST$2 = qname("a", "avLst", NS.dml);
var NAME_BODY_PR$4 = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE$3 = qname("a", "lstStyle", NS.dml);
var NAME_P$2 = qname("a", "p", NS.dml);
var NAME_R$2 = qname("a", "r", NS.dml);
var NAME_RPR$3 = qname("a", "rPr", NS.dml);
var NAME_T$3 = qname("a", "t", NS.dml);
var ATTR_ID$16 = qname("", "id", "");
var ATTR_NAME$12 = qname("", "name", "");
var ATTR_X$7 = qname("", "x", "");
var ATTR_Y$7 = qname("", "y", "");
var ATTR_CX$6 = qname("", "cx", "");
var ATTR_CY$6 = qname("", "cy", "");
var ATTR_PRST$3 = qname("", "prst", "");
var ATTR_WRAP = qname("", "wrap", "");
var ATTR_RTL_COL = qname("", "rtlCol", "");
var ATTR_LANG$3 = qname("", "lang", "");
var ATTR_ANCHOR = qname("", "anchor", "");
var ATTR_ANCHOR_CTR = qname("", "anchorCtr", "");
var buildTextBody = (text$1, anchor) => {
  if (text$1 === void 0) return null;
  const bodyPrAttrs = [attr(ATTR_WRAP, "square"), attr(ATTR_RTL_COL, "0")];
  if (anchor === "ctr" || anchor === "t" || anchor === "b") bodyPrAttrs.push(attr(ATTR_ANCHOR, anchor));
  if (anchor === "ctr" || anchor === void 0) bodyPrAttrs.push(attr(ATTR_ANCHOR_CTR, "1"));
  const bodyPr = elem(NAME_BODY_PR$4, { attrs: bodyPrAttrs });
  const paragraphs = text$1.split("\n").map((line) => {
    const t = elem(NAME_T$3, { children: line.length > 0 ? [text(line)] : [] });
    return elem(NAME_P$2, { children: [elem(NAME_R$2, { children: [elem(NAME_RPR$3, { attrs: [attr(ATTR_LANG$3, "en-US")] }), t] })] });
  });
  return elem(NAME_TX_BODY$8, { children: [
    bodyPr,
    elem(NAME_LST_STYLE$3),
    ...paragraphs
  ] });
};
var buildShape = (opts) => {
  oneOf(opts.preset, SHAPE_PRESETS, "addSlideShape: preset");
  if (opts.textAnchor !== void 0) oneOf(opts.textAnchor, [
    "t",
    "ctr",
    "b"
  ], "addSlideShape: textAnchor");
  const name2 = opts.name ?? `${opts.preset} ${opts.id}`;
  const anchor = opts.textAnchor ?? "ctr";
  const children = [elem(NAME_NV_SP_PR$2, { children: [
    elem(NAME_C_NV_PR$6, { attrs: [attr(ATTR_ID$16, String(opts.id)), attr(ATTR_NAME$12, name2)] }),
    elem(NAME_C_NV_SP_PR$1),
    elem(NAME_NV_PR$9)
  ] }), elem(NAME_SP_PR$4, { children: [elem(NAME_A_XFRM$3, { children: [elem(NAME_OFF$6, { attrs: [attr(ATTR_X$7, String(emuCoordinate(opts.x, "addSlideShape: x"))), attr(ATTR_Y$7, String(emuCoordinate(opts.y, "addSlideShape: y")))] }), elem(NAME_EXT$10, { attrs: [attr(ATTR_CX$6, String(emuExtent(opts.w, "addSlideShape: w"))), attr(ATTR_CY$6, String(emuExtent(opts.h, "addSlideShape: h")))] })] }), elem(NAME_PRST_GEOM$2, {
    attrs: [attr(ATTR_PRST$3, opts.preset)],
    children: [elem(NAME_AV_LST$2)]
  })] })];
  const txBody = buildTextBody(opts.text, anchor);
  if (txBody) children.push(txBody);
  return elem(NAME_SP$1, { children });
};
var NAME_CXN_SP = qname("p", "cxnSp", NS.pml);
var NAME_NV_CXN_SP_PR = qname("p", "nvCxnSpPr", NS.pml);
var NAME_C_NV_PR$5 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_CXN_SP_PR = qname("p", "cNvCxnSpPr", NS.pml);
var NAME_NV_PR$8 = qname("p", "nvPr", NS.pml);
var NAME_SP_PR$3 = qname("p", "spPr", NS.pml);
var NAME_A_XFRM$2 = qname("a", "xfrm", NS.dml);
var NAME_OFF$5 = qname("a", "off", NS.dml);
var NAME_EXT$9 = qname("a", "ext", NS.dml);
var NAME_PRST_GEOM$1 = qname("a", "prstGeom", NS.dml);
var NAME_AV_LST$1 = qname("a", "avLst", NS.dml);
var NAME_LN = qname("a", "ln", NS.dml);
var NAME_SOLID_FILL$3 = qname("a", "solidFill", NS.dml);
var NAME_STYLE$2 = qname("p", "style", NS.pml);
var NAME_LN_REF$1 = qname("a", "lnRef", NS.dml);
var NAME_FILL_REF$1 = qname("a", "fillRef", NS.dml);
var NAME_EFFECT_REF$1 = qname("a", "effectRef", NS.dml);
var NAME_FONT_REF$1 = qname("a", "fontRef", NS.dml);
var NAME_SCHEME_CLR = qname("a", "schemeClr", NS.dml);
var ATTR_IDX$6 = qname("", "idx", "");
var ATTR_VAL$9 = qname("", "val", "");
var ATTR_ID$15 = qname("", "id", "");
var ATTR_NAME$11 = qname("", "name", "");
var ATTR_X$6 = qname("", "x", "");
var ATTR_Y$6 = qname("", "y", "");
var ATTR_CX$5 = qname("", "cx", "");
var ATTR_CY$5 = qname("", "cy", "");
var ATTR_PRST$2 = qname("", "prst", "");
var ATTR_W$1 = qname("", "w", "");
var ATTR_FLIP_H = qname("", "flipH", "");
var ATTR_FLIP_V = qname("", "flipV", "");
var buildConnector = (opts) => {
  const name2 = opts.name ?? `Straight Connector ${opts.id}`;
  const nvCxnSpPr = elem(NAME_NV_CXN_SP_PR, { children: [
    elem(NAME_C_NV_PR$5, { attrs: [attr(ATTR_ID$15, String(opts.id)), attr(ATTR_NAME$11, name2)] }),
    elem(NAME_C_NV_CXN_SP_PR),
    elem(NAME_NV_PR$8)
  ] });
  const x = Math.min(opts.from.x, opts.to.x);
  const y = Math.min(opts.from.y, opts.to.y);
  const cx = Math.abs(opts.to.x - opts.from.x);
  const cy = Math.abs(opts.to.y - opts.from.y);
  const flipH = opts.from.x > opts.to.x;
  const flipV = opts.from.y > opts.to.y;
  const xfrmAttrs = [];
  if (flipH) xfrmAttrs.push(attr(ATTR_FLIP_H, "1"));
  if (flipV) xfrmAttrs.push(attr(ATTR_FLIP_V, "1"));
  const xfrm = elem(NAME_A_XFRM$2, {
    attrs: xfrmAttrs,
    children: [elem(NAME_OFF$5, { attrs: [attr(ATTR_X$6, String(emuCoordinate(x, "addSlideLine: x"))), attr(ATTR_Y$6, String(emuCoordinate(y, "addSlideLine: y")))] }), elem(NAME_EXT$9, { attrs: [attr(ATTR_CX$5, String(emuExtent(cx, "addSlideLine: width"))), attr(ATTR_CY$5, String(emuExtent(cy, "addSlideLine: height")))] })]
  });
  const prstGeom = elem(NAME_PRST_GEOM$1, {
    attrs: [attr(ATTR_PRST$2, "line")],
    children: [elem(NAME_AV_LST$1)]
  });
  const hasExplicitLine = opts.color !== void 0 || opts.widthEmu !== void 0;
  const spPrChildren = [xfrm, prstGeom];
  if (hasExplicitLine) {
    const ln2 = elem(NAME_LN, {
      attrs: opts.widthEmu !== void 0 ? [attr(ATTR_W$1, String(lineWidthEmu(opts.widthEmu, "addSlideLine: widthEmu")))] : [],
      children: opts.color !== void 0 ? [elem(NAME_SOLID_FILL$3, { children: [buildColorElement(opts.color)] })] : []
    });
    spPrChildren.push(ln2);
  }
  const children = [nvCxnSpPr, elem(NAME_SP_PR$3, { children: spPrChildren })];
  if (!hasExplicitLine) {
    const styleRef = (name3, idx, clr) => elem(name3, {
      attrs: [attr(ATTR_IDX$6, idx)],
      children: [elem(NAME_SCHEME_CLR, { attrs: [attr(ATTR_VAL$9, clr)] })]
    });
    children.push(elem(NAME_STYLE$2, { children: [
      styleRef(NAME_LN_REF$1, "1", "accent1"),
      styleRef(NAME_FILL_REF$1, "0", "accent1"),
      styleRef(NAME_EFFECT_REF$1, "0", "accent1"),
      styleRef(NAME_FONT_REF$1, "minor", "tx1")
    ] }));
  }
  return elem(NAME_CXN_SP, { children });
};
var NAME_GRP_SP = qname("p", "grpSp", NS.pml);
var NAME_NV_GRP_SP_PR$1 = qname("p", "nvGrpSpPr", NS.pml);
var NAME_C_NV_PR$4 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_GRP_SP_PR$1 = qname("p", "cNvGrpSpPr", NS.pml);
var NAME_NV_PR$7 = qname("p", "nvPr", NS.pml);
var NAME_GRP_SP_PR$1 = qname("p", "grpSpPr", NS.pml);
var NAME_A_XFRM$1 = qname("a", "xfrm", NS.dml);
var NAME_OFF$4 = qname("a", "off", NS.dml);
var NAME_EXT$8 = qname("a", "ext", NS.dml);
var NAME_CH_OFF = qname("a", "chOff", NS.dml);
var NAME_CH_EXT = qname("a", "chExt", NS.dml);
var ATTR_ID$14 = qname("", "id", "");
var ATTR_NAME$10 = qname("", "name", "");
var ATTR_X$5 = qname("", "x", "");
var ATTR_Y$5 = qname("", "y", "");
var ATTR_CX$4 = qname("", "cx", "");
var ATTR_CY$4 = qname("", "cy", "");
var NAME_PIC = qname("p", "pic", NS.pml);
var NAME_NV_PIC_PR$2 = qname("p", "nvPicPr", NS.pml);
var NAME_C_NV_PR$3 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_PIC_PR = qname("p", "cNvPicPr", NS.pml);
var NAME_NV_PR$6 = qname("p", "nvPr", NS.pml);
var NAME_BLIP_FILL = qname("p", "blipFill", NS.pml);
var NAME_BLIP = qname("a", "blip", NS.dml);
var NAME_STRETCH = qname("a", "stretch", NS.dml);
var NAME_FILL_RECT = qname("a", "fillRect", NS.dml);
var NAME_SP_PR$2 = qname("p", "spPr", NS.pml);
var NAME_A_XFRM = qname("a", "xfrm", NS.dml);
var NAME_OFF$3 = qname("a", "off", NS.dml);
var NAME_EXT$7 = qname("a", "ext", NS.dml);
var NAME_PRST_GEOM = qname("a", "prstGeom", NS.dml);
var NAME_AV_LST = qname("a", "avLst", NS.dml);
var NAME_PIC_LOCKS = qname("a", "picLocks", NS.dml);
var ATTR_ID$13 = qname("", "id", "");
var ATTR_NAME$9 = qname("", "name", "");
var ATTR_X$4 = qname("", "x", "");
var ATTR_Y$4 = qname("", "y", "");
var ATTR_CX$3 = qname("", "cx", "");
var ATTR_CY$3 = qname("", "cy", "");
var ATTR_PRST$1 = qname("", "prst", "");
var ATTR_R_EMBED$1 = qname("r", "embed", NS.officeDocRels);
var ATTR_NO_CHANGE_ASPECT$1 = qname("", "noChangeAspect", "");
var NAME_NV_PIC_PR$1 = qname("p", "nvPicPr", NS.pml);
var NAME_C_NV_PR$2 = qname("p", "cNvPr", NS.pml);
var NAME_NV_PR$5 = qname("p", "nvPr", NS.pml);
var NAME_HLINK_CLICK = qname("a", "hlinkClick", NS.dml);
var NAME_VIDEO_FILE = qname("a", "videoFile", NS.dml);
var NAME_AUDIO_FILE = qname("a", "audioFile", NS.dml);
var NAME_EXT_LST$4 = qname("p", "extLst", NS.pml);
var NAME_EXT$6 = qname("p", "ext", NS.pml);
var NAME_P14_MEDIA$1 = qname("p14", "media", NS.p14);
var NAME_TIMING$3 = qname("p", "timing", NS.pml);
var NAME_TN_LST$2 = qname("p", "tnLst", NS.pml);
var NAME_PAR$3 = qname("p", "par", NS.pml);
var NAME_C_TN$5 = qname("p", "cTn", NS.pml);
var NAME_CHILD_TN_LST$7 = qname("p", "childTnLst", NS.pml);
var NAME_VIDEO = qname("p", "video", NS.pml);
var NAME_AUDIO = qname("p", "audio", NS.pml);
var NAME_C_MEDIA_NODE$1 = qname("p", "cMediaNode", NS.pml);
var NAME_ST_COND_LST$4 = qname("p", "stCondLst", NS.pml);
var NAME_COND$4 = qname("p", "cond", NS.pml);
var NAME_TGT_EL$3 = qname("p", "tgtEl", NS.pml);
var NAME_SP_TGT$2 = qname("p", "spTgt", NS.pml);
var ATTR_R_ID$2 = qname("r", "id", NS.officeDocRels);
var ATTR_R_LINK = qname("r", "link", NS.officeDocRels);
var ATTR_R_EMBED = qname("r", "embed", NS.officeDocRels);
var ATTR_ACTION = qname("", "action", "");
var ATTR_URI$4 = qname("", "uri", "");
var ATTR_ID$12 = qname("", "id", "");
var ATTR_DUR$2 = qname("", "dur", "");
var ATTR_RESTART$1 = qname("", "restart", "");
var ATTR_NODE_TYPE$4 = qname("", "nodeType", "");
var ATTR_VOL$1 = qname("", "vol", "");
var ATTR_FILL$4 = qname("", "fill", "");
var ATTR_DISPLAY = qname("", "display", "");
var ATTR_DELAY$4 = qname("", "delay", "");
var ATTR_SPID$4 = qname("", "spid", "");
var TABLE_URI = "http://schemas.openxmlformats.org/drawingml/2006/table";
var DEFAULT_TABLE_STYLE_ID = "{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}";
var NAME_GRAPHIC_FRAME$1 = qname("p", "graphicFrame", NS.pml);
var NAME_NV_GRAPHIC_FRAME_PR$1 = qname("p", "nvGraphicFramePr", NS.pml);
var NAME_C_NV_PR$1 = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_GRAPHIC_FRAME_PR$1 = qname("p", "cNvGraphicFramePr", NS.pml);
var NAME_GRAPHIC_FRAME_LOCKS = qname("a", "graphicFrameLocks", NS.dml);
var NAME_NV_PR$4 = qname("p", "nvPr", NS.pml);
var NAME_P_XFRM = qname("p", "xfrm", NS.pml);
var NAME_OFF$2 = qname("a", "off", NS.dml);
var NAME_EXT$5 = qname("a", "ext", NS.dml);
var NAME_GRAPHIC$1 = qname("a", "graphic", NS.dml);
var NAME_GRAPHIC_DATA$1 = qname("a", "graphicData", NS.dml);
var NAME_TBL = qname("a", "tbl", NS.dml);
var NAME_TBL_PR = qname("a", "tblPr", NS.dml);
var NAME_TABLE_STYLE_ID = qname("a", "tableStyleId", NS.dml);
var NAME_TBL_GRID = qname("a", "tblGrid", NS.dml);
var NAME_GRID_COL = qname("a", "gridCol", NS.dml);
var NAME_TR = qname("a", "tr", NS.dml);
var NAME_TC = qname("a", "tc", NS.dml);
var NAME_TC_PR = qname("a", "tcPr", NS.dml);
var NAME_TX_BODY$7 = qname("a", "txBody", NS.dml);
var NAME_BODY_PR$3 = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE$2 = qname("a", "lstStyle", NS.dml);
var NAME_P$1 = qname("a", "p", NS.dml);
var NAME_R$1 = qname("a", "r", NS.dml);
var NAME_RPR$2 = qname("a", "rPr", NS.dml);
var NAME_SOLID_FILL$2 = qname("a", "solidFill", NS.dml);
var NAME_SRGB_CLR$2 = qname("a", "srgbClr", NS.dml);
var NAME_T$2 = qname("a", "t", NS.dml);
var NAME_PPR = qname("a", "pPr", NS.dml);
var NAME_BU_NONE = qname("a", "buNone", NS.dml);
var ATTR_VAL$8 = qname("", "val", "");
var ATTR_MAR_L = qname("", "marL", "");
var ATTR_MAR_R = qname("", "marR", "");
var ATTR_MAR_T = qname("", "marT", "");
var ATTR_MAR_B = qname("", "marB", "");
var ATTR_INDENT = qname("", "indent", "");
var ATTR_ID$11 = qname("", "id", "");
var ATTR_NAME$8 = qname("", "name", "");
var ATTR_NO_GRP$1 = qname("", "noGrp", "");
var ATTR_X$3 = qname("", "x", "");
var ATTR_Y$3 = qname("", "y", "");
var ATTR_CX$2 = qname("", "cx", "");
var ATTR_CY$2 = qname("", "cy", "");
var ATTR_URI$3 = qname("", "uri", "");
var ATTR_W = qname("", "w", "");
var ATTR_H = qname("", "h", "");
var ATTR_FIRST_ROW = qname("", "firstRow", "");
var ATTR_BAND_ROW = qname("", "bandRow", "");
var ATTR_LANG$2 = qname("", "lang", "");
var buildCellRunProps = (textColorHex) => {
  const langAttr = attr(ATTR_LANG$2, "en-US");
  if (textColorHex === void 0) return elem(NAME_RPR$2, { attrs: [langAttr] });
  const solidFill = elem(NAME_SOLID_FILL$2, { children: [elem(NAME_SRGB_CLR$2, { attrs: [attr(ATTR_VAL$8, (textColorHex.startsWith("#") ? textColorHex.slice(1) : textColorHex).toUpperCase())] })] });
  return elem(NAME_RPR$2, {
    attrs: [langAttr],
    children: [solidFill]
  });
};
var buildCellParagraph = (line, textColorHex) => {
  const pPr = elem(NAME_PPR, {
    attrs: [attr(ATTR_MAR_L, "0"), attr(ATTR_INDENT, "0")],
    children: [elem(NAME_BU_NONE)]
  });
  const t = elem(NAME_T$2, { children: line.length > 0 ? [text(line)] : [] });
  return elem(NAME_P$1, { children: [pPr, elem(NAME_R$1, { children: [buildCellRunProps(textColorHex), t] })] });
};
var buildTextCellBody = (value, textColorHex) => {
  const paragraphs = (value.length === 0 ? [""] : value.split("\n")).map((line) => buildCellParagraph(line, textColorHex));
  return elem(NAME_TX_BODY$7, { children: [
    elem(NAME_BODY_PR$3),
    elem(NAME_LST_STYLE$2),
    ...paragraphs
  ] });
};
var buildCellProps = () => elem(NAME_TC_PR, { attrs: [
  attr(ATTR_MAR_L, "91440"),
  attr(ATTR_MAR_R, "91440"),
  attr(ATTR_MAR_T, "45720"),
  attr(ATTR_MAR_B, "45720")
] });
var buildTableCell = (value, textColorHex) => {
  return elem(NAME_TC, { children: [buildTextCellBody(value, textColorHex), buildCellProps()] });
};
var buildTableRow = (cells, h, textColorHex) => elem(NAME_TR, {
  attrs: [attr(ATTR_H, String(emuExtent(h, "addSlideTable: row height")))],
  children: cells.map((value) => buildTableCell(value, textColorHex))
});
var equalShares = (total, n) => {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const shares = Array.from({ length: n }, () => base);
  shares[n - 1] = base + (total - base * n);
  return shares;
};
var buildTable = (opts) => {
  const rows = opts.rows;
  if (rows.length === 0) throw new Error("addSlideTable: at least one row is required");
  const colCount = rows[0]?.length ?? 0;
  if (colCount === 0) throw new Error("addSlideTable: at least one column is required");
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r) throw new Error(`addSlideTable: row ${i} is missing`);
    if (r.length !== colCount) throw new Error(`addSlideTable: row ${i} has ${r.length} cells; expected ${colCount} to match row 0`);
  }
  const colWidths = opts.colWidths ?? equalShares(opts.w, colCount);
  if (colWidths.length !== colCount) throw new Error(`addSlideTable: colWidths has ${colWidths.length} entries; expected ${colCount}`);
  const rowHeights = opts.rowHeights ?? equalShares(opts.h, rows.length);
  if (rowHeights.length !== rows.length) throw new Error(`addSlideTable: rowHeights has ${rowHeights.length} entries; expected ${rows.length}`);
  const name2 = opts.name ?? `Table ${opts.id}`;
  const nvGraphicFramePr = elem(NAME_NV_GRAPHIC_FRAME_PR$1, { children: [
    elem(NAME_C_NV_PR$1, { attrs: [attr(ATTR_ID$11, String(opts.id)), attr(ATTR_NAME$8, name2)] }),
    elem(NAME_C_NV_GRAPHIC_FRAME_PR$1, { children: [elem(NAME_GRAPHIC_FRAME_LOCKS, { attrs: [attr(ATTR_NO_GRP$1, "1")] })] }),
    elem(NAME_NV_PR$4)
  ] });
  const xfrm = elem(NAME_P_XFRM, { children: [elem(NAME_OFF$2, { attrs: [attr(ATTR_X$3, String(emuCoordinate(opts.x, "addSlideTable: x"))), attr(ATTR_Y$3, String(emuCoordinate(opts.y, "addSlideTable: y")))] }), elem(NAME_EXT$5, { attrs: [attr(ATTR_CX$2, String(emuExtent(opts.w, "addSlideTable: w"))), attr(ATTR_CY$2, String(emuExtent(opts.h, "addSlideTable: h")))] })] });
  const tableStyleId = elem(NAME_TABLE_STYLE_ID, { children: [text(opts.styleId === void 0 ? DEFAULT_TABLE_STYLE_ID : normalizeGuid(opts.styleId, "addSlideTable: styleId"))] });
  const tbl = elem(NAME_TBL, { children: [
    elem(NAME_TBL_PR, {
      attrs: [attr(ATTR_FIRST_ROW, opts.firstRow ?? true ? "1" : "0"), attr(ATTR_BAND_ROW, opts.bandRow ?? true ? "1" : "0")],
      children: [tableStyleId]
    }),
    elem(NAME_TBL_GRID, { children: colWidths.map((w) => elem(NAME_GRID_COL, { attrs: [attr(ATTR_W, String(emuExtent(w, "addSlideTable: column width")))] })) }),
    ...rows.map((row, i) => buildTableRow(row, rowHeights[i] ?? 0, opts.textColorHex))
  ] });
  return elem(NAME_GRAPHIC_FRAME$1, { children: [
    nvGraphicFramePr,
    xfrm,
    elem(NAME_GRAPHIC$1, { children: [elem(NAME_GRAPHIC_DATA$1, {
      attrs: [attr(ATTR_URI$3, TABLE_URI)],
      children: [tbl]
    })] })
  ] });
};
var BUILTIN_TABLE_STYLES = [
  {
    id: "{2D5ABB26-0587-4C30-8999-92F81FD0307C}",
    name: "No Style, No Grid",
    category: "bestMatch"
  },
  {
    id: "{3C2FFA5D-87B4-456A-9821-1D502468CF0F}",
    name: "Themed Style 1 - Accent 1",
    category: "bestMatch"
  },
  {
    id: "{284E427A-3D55-4303-BF80-6455036E1DE7}",
    name: "Themed Style 1 - Accent 2",
    category: "bestMatch"
  },
  {
    id: "{69C7853C-536D-4A76-A0AE-DD22124D55A5}",
    name: "Themed Style 1 - Accent 3",
    category: "bestMatch"
  },
  {
    id: "{775DCB02-9BB8-47FD-8907-85C794F793BA}",
    name: "Themed Style 1 - Accent 4",
    category: "bestMatch"
  },
  {
    id: "{35758FB7-9AC5-4552-8A53-C91805E547FA}",
    name: "Themed Style 1 - Accent 5",
    category: "bestMatch"
  },
  {
    id: "{08FB837D-C827-4EFA-A057-4D05807E0F7C}",
    name: "Themed Style 1 - Accent 6",
    category: "bestMatch"
  },
  {
    id: "{5940675A-B579-460E-94D1-54222C63F5DA}",
    name: "No Style, Table Grid",
    category: "bestMatch"
  },
  {
    id: "{D113A9D2-9D6B-4929-AA2D-F23B5EE8CBE7}",
    name: "Themed Style 2 - Accent 1",
    category: "bestMatch"
  },
  {
    id: "{18603FDC-E32A-4AB5-989C-0864C3EAD2B8}",
    name: "Themed Style 2 - Accent 2",
    category: "bestMatch"
  },
  {
    id: "{306799F8-075E-4A3A-A7F6-7FBC6576F1A4}",
    name: "Themed Style 2 - Accent 3",
    category: "bestMatch"
  },
  {
    id: "{E269D01E-BC32-4049-B463-5C60D7B0CCD2}",
    name: "Themed Style 2 - Accent 4",
    category: "bestMatch"
  },
  {
    id: "{327F97BB-C833-4FB7-BDE5-3F7075034690}",
    name: "Themed Style 2 - Accent 5",
    category: "bestMatch"
  },
  {
    id: "{638B1855-1B75-4FBE-930C-398BA8C253C6}",
    name: "Themed Style 2 - Accent 6",
    category: "bestMatch"
  },
  {
    id: "{9D7B26C5-4107-4FEC-AEDC-1716B250A1EF}",
    name: "Light Style 1",
    category: "light"
  },
  {
    id: "{3B4B98B0-60AC-42C2-AFA5-B58CD77FA1E5}",
    name: "Light Style 1 - Accent 1",
    category: "light"
  },
  {
    id: "{0E3FDE45-AF77-4B5C-9715-49D594BDF05E}",
    name: "Light Style 1 - Accent 2",
    category: "light"
  },
  {
    id: "{C083E6E3-FA7D-4D7B-A595-EF9225AFEA82}",
    name: "Light Style 1 - Accent 3",
    category: "light"
  },
  {
    id: "{D27102A9-8310-4765-A935-A1911B00CA55}",
    name: "Light Style 1 - Accent 4",
    category: "light"
  },
  {
    id: "{5FD0F851-EC5A-4D38-B0AD-8093EC10F338}",
    name: "Light Style 1 - Accent 5",
    category: "light"
  },
  {
    id: "{68D230F3-CF80-4859-8CE7-A43EE81993B5}",
    name: "Light Style 1 - Accent 6",
    category: "light"
  },
  {
    id: "{7E9639D4-E3E2-4D34-9284-5A2195B3D0D7}",
    name: "Light Style 2",
    category: "light"
  },
  {
    id: "{69012ECD-51FC-41F1-AA8D-1B2483CD663E}",
    name: "Light Style 2 - Accent 1",
    category: "light"
  },
  {
    id: "{72833802-FEF1-4C79-8D5D-14CF1EAF98D9}",
    name: "Light Style 2 - Accent 2",
    category: "light"
  },
  {
    id: "{F2DE63D5-997A-4646-A377-4702673A728D}",
    name: "Light Style 2 - Accent 3",
    category: "light"
  },
  {
    id: "{17292A2E-F333-43FB-9621-5CBBE7FDCDCB}",
    name: "Light Style 2 - Accent 4",
    category: "light"
  },
  {
    id: "{5A111915-BE36-4E01-A7E5-04B1672EAD32}",
    name: "Light Style 2 - Accent 5",
    category: "light"
  },
  {
    id: "{912C8C85-51F0-491E-9774-3900AFEF0FD7}",
    name: "Light Style 2 - Accent 6",
    category: "light"
  },
  {
    id: "{616DA210-FB5B-4158-B5E0-FEB733F419BA}",
    name: "Light Style 3",
    category: "light"
  },
  {
    id: "{BC89EF96-8CEA-46FF-86C4-4CE0E7609802}",
    name: "Light Style 3 - Accent 1",
    category: "light"
  },
  {
    id: "{5DA37D80-6434-44D0-A028-1B22A696006F}",
    name: "Light Style 3 - Accent 2",
    category: "light"
  },
  {
    id: "{8799B23B-EC83-4686-B30A-512413B5E67A}",
    name: "Light Style 3 - Accent 3",
    category: "light"
  },
  {
    id: "{ED083AE6-46FA-4A59-8FB0-9F97EB10719F}",
    name: "Light Style 3 - Accent 4",
    category: "light"
  },
  {
    id: "{BDBED569-4797-4DF1-A0F4-6AAB3CD982D8}",
    name: "Light Style 3 - Accent 5",
    category: "light"
  },
  {
    id: "{E8B1032C-EA38-4F05-BA0D-38AFFFC7BED3}",
    name: "Light Style 3 - Accent 6",
    category: "light"
  },
  {
    id: "{793D81CF-94F2-401A-BA57-92F5A7B2D0C5}",
    name: "Medium Style 1",
    category: "medium"
  },
  {
    id: "{B301B821-A1FF-4177-AEE7-76D212191A09}",
    name: "Medium Style 1 - Accent 1",
    category: "medium"
  },
  {
    id: "{9DCAF9ED-07DC-4A11-8D7F-57B35C25682E}",
    name: "Medium Style 1 - Accent 2",
    category: "medium"
  },
  {
    id: "{1FECB4D8-DB02-4DC6-A0A2-4F2EBAE1DC90}",
    name: "Medium Style 1 - Accent 3",
    category: "medium"
  },
  {
    id: "{1E171933-4619-4E11-9A3F-F7608DF75F80}",
    name: "Medium Style 1 - Accent 4",
    category: "medium"
  },
  {
    id: "{FABFCF23-3B69-468F-B69F-88F6DE6A72F2}",
    name: "Medium Style 1 - Accent 5",
    category: "medium"
  },
  {
    id: "{10A1B5D5-9B99-4C35-A422-299274C87663}",
    name: "Medium Style 1 - Accent 6",
    category: "medium"
  },
  {
    id: "{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}",
    name: "Medium Style 2",
    category: "medium"
  },
  {
    id: "{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}",
    name: "Medium Style 2 - Accent 1",
    category: "medium"
  },
  {
    id: "{21E4AEA4-8DFA-4A89-87EB-49C32662AFE0}",
    name: "Medium Style 2 - Accent 2",
    category: "medium"
  },
  {
    id: "{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}",
    name: "Medium Style 2 - Accent 3",
    category: "medium"
  },
  {
    id: "{00A15C55-8517-42AA-B614-E9B94910E393}",
    name: "Medium Style 2 - Accent 4",
    category: "medium"
  },
  {
    id: "{7DF18680-E054-41AD-8BC1-D1AEF772440D}",
    name: "Medium Style 2 - Accent 5",
    category: "medium"
  },
  {
    id: "{93296810-A885-4BE3-A3E7-6D5BEEA58F35}",
    name: "Medium Style 2 - Accent 6",
    category: "medium"
  },
  {
    id: "{8EC20E35-A176-4012-BC5E-935CFFF8708E}",
    name: "Medium Style 3",
    category: "medium"
  },
  {
    id: "{6E25E649-3F16-4E02-A733-19D2CDBF48F0}",
    name: "Medium Style 3 - Accent 1",
    category: "medium"
  },
  {
    id: "{85BE263C-DBD7-4A20-BB59-AAB30ACAA65A}",
    name: "Medium Style 3 - Accent 2",
    category: "medium"
  },
  {
    id: "{EB344D84-9AFB-497E-A393-DC336BA19D2E}",
    name: "Medium Style 3 - Accent 3",
    category: "medium"
  },
  {
    id: "{EB9631B5-78F2-41C9-869B-9F39066F8104}",
    name: "Medium Style 3 - Accent 4",
    category: "medium"
  },
  {
    id: "{74C1A8A3-306A-4EB7-A6B1-4F7E0EB9C5D6}",
    name: "Medium Style 3 - Accent 5",
    category: "medium"
  },
  {
    id: "{2A488322-F2BA-4B5B-9748-0D474271808F}",
    name: "Medium Style 3 - Accent 6",
    category: "medium"
  },
  {
    id: "{D7AC3CCA-C797-4891-BE02-D94E43425B78}",
    name: "Medium Style 4",
    category: "medium"
  },
  {
    id: "{69CF1AB2-1976-4502-BF36-3FF5EA218861}",
    name: "Medium Style 4 - Accent 1",
    category: "medium"
  },
  {
    id: "{8A107856-5554-42FB-B03E-39F5DBC370BA}",
    name: "Medium Style 4 - Accent 2",
    category: "medium"
  },
  {
    id: "{0505E3EF-67EA-436B-97B2-0124C06EBD24}",
    name: "Medium Style 4 - Accent 3",
    category: "medium"
  },
  {
    id: "{C4B1156A-380E-4F78-BDF5-A606A8083BF9}",
    name: "Medium Style 4 - Accent 4",
    category: "medium"
  },
  {
    id: "{22838BEF-8BB2-4498-84A7-C5851F593DF1}",
    name: "Medium Style 4 - Accent 5",
    category: "medium"
  },
  {
    id: "{16D9F66E-5EB9-4882-86FB-DCBF35E3C3E4}",
    name: "Medium Style 4 - Accent 6",
    category: "medium"
  },
  {
    id: "{E8034E78-7F5D-4C2E-B375-FC64B27BC917}",
    name: "Dark Style 1",
    category: "dark"
  },
  {
    id: "{125E5076-3810-47DD-B79F-674D7AD40C01}",
    name: "Dark Style 1 - Accent 1",
    category: "dark"
  },
  {
    id: "{37CE84F3-28C3-443E-9E96-99CF82512B78}",
    name: "Dark Style 1 - Accent 2",
    category: "dark"
  },
  {
    id: "{D03447BB-5D67-496B-8E87-E561075AD55C}",
    name: "Dark Style 1 - Accent 3",
    category: "dark"
  },
  {
    id: "{E929F9F4-4A8F-4326-A1B4-22849713DDAB}",
    name: "Dark Style 1 - Accent 4",
    category: "dark"
  },
  {
    id: "{8FD4443E-F989-4FC4-A0C8-D5A2AF1F390B}",
    name: "Dark Style 1 - Accent 5",
    category: "dark"
  },
  {
    id: "{AF606853-7671-496A-8E4F-DF71F8EC918B}",
    name: "Dark Style 1 - Accent 6",
    category: "dark"
  },
  {
    id: "{5202B0CA-FC54-4496-8BCA-5EF66A818D29}",
    name: "Dark Style 2",
    category: "dark"
  },
  {
    id: "{0660B408-B3CF-4A94-85FC-2B1E0A45F4A2}",
    name: "Dark Style 2 - Accent 1/Accent 2",
    category: "dark"
  },
  {
    id: "{91EBBBCC-DAD2-459C-BE2E-F6DE35CF9A28}",
    name: "Dark Style 2 - Accent 3/Accent 4",
    category: "dark"
  },
  {
    id: "{46F890A9-2807-4EBB-B81D-B2AA78EC7F39}",
    name: "Dark Style 2 - Accent 5/Accent 6",
    category: "dark"
  }
];
var BUILTIN_TABLE_STYLE_BODIES = [
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl>',
  '<a:tblBg><a:fillRef idx="2"><a:schemeClr val="$A"/></a:fillRef><a:effectRef idx="1"><a:schemeClr val="$A"/></a:effectRef></a:tblBg><a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom><a:insideH><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:insideH><a:insideV><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="2"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom><a:insideH><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="2"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom><a:insideH><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="2"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="2"><a:schemeClr val="$A"/></a:lnRef></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="2"><a:schemeClr val="lt1"/></a:lnRef></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl>',
  '<a:tblBg><a:fillRef idx="3"><a:schemeClr val="$A"/></a:fillRef><a:effectRef idx="3"><a:schemeClr val="$A"/></a:effectRef></a:tblBg><a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"><a:tint val="50000"/></a:schemeClr></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"><a:tint val="50000"/></a:schemeClr></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"><a:tint val="50000"/></a:schemeClr></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"><a:tint val="50000"/></a:schemeClr></a:lnRef></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="lt1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="lt1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="2"><a:schemeClr val="lt1"/></a:lnRef></a:left></a:tcBdr></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:right><a:lnRef idx="2"><a:schemeClr val="lt1"/></a:lnRef></a:right></a:tcBdr></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:lnRef idx="2"><a:schemeClr val="lt1"/></a:lnRef></a:top></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:seCell><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:top><a:ln><a:noFill/></a:ln></a:top></a:tcBdr></a:tcStyle></a:seCell><a:swCell><a:tcStyle><a:tcBdr><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top></a:tcBdr></a:tcStyle></a:swCell><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:lnRef idx="3"><a:schemeClr val="lt1"/></a:lnRef></a:bottom></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:firstRow><a:neCell><a:tcStyle><a:tcBdr><a:bottom><a:ln><a:noFill/></a:ln></a:bottom></a:tcBdr></a:tcStyle></a:neCell>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="tx1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="tx1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr><a:top><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:bottom></a:tcBdr></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:right></a:tcBdr></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="tx1"/></a:lnRef></a:right></a:tcBdr></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top></a:tcBdr></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="bg1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fillRef idx="1"><a:schemeClr val="tx1"/></a:fillRef></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr><a:top><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:top><a:bottom><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:bottom></a:tcBdr></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right></a:tcBdr></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr><a:left><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:left><a:right><a:lnRef idx="1"><a:schemeClr val="$A"/></a:lnRef></a:right></a:tcBdr></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top></a:tcBdr></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="bg1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fillRef idx="1"><a:schemeClr val="$A"/></a:fillRef></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="tx1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="tx1"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="tx1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:alpha val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:top><a:ln w="38100" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w="38100" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:top><a:ln w="38100" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w="38100" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"/><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:seCell><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/></a:tcStyle></a:seCell><a:swCell><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/></a:tcStyle></a:swCell><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:seCell><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/></a:tcStyle></a:seCell><a:swCell><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/></a:tcStyle></a:swCell><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:left><a:right><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:right><a:top><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w="12700" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:left></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:right><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:right></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:seCell><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left></a:tcBdr></a:tcStyle></a:seCell><a:swCell><a:tcStyle><a:tcBdr><a:right><a:ln><a:noFill/></a:ln></a:right></a:tcBdr></a:tcStyle></a:swCell><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow><a:neCell><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left></a:tcBdr></a:tcStyle></a:neCell><a:nwCell><a:tcStyle><a:tcBdr><a:right><a:ln><a:noFill/></a:ln></a:right></a:tcBdr></a:tcStyle></a:nwCell>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"/></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:shade val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:shade val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:left><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:left></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:shade val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:right><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:right></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:shade val="60000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:shade val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:seCell><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left></a:tcBdr></a:tcStyle></a:seCell><a:swCell><a:tcStyle><a:tcBdr><a:right><a:ln><a:noFill/></a:ln></a:right></a:tcBdr></a:tcStyle></a:swCell><a:firstRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:bottom><a:ln w="25400" cmpd="sng"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow><a:neCell><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left></a:tcBdr></a:tcStyle></a:neCell><a:nwCell><a:tcStyle><a:tcBdr><a:right><a:ln><a:noFill/></a:ln></a:right></a:tcBdr></a:tcStyle></a:nwCell>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="dk1"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>',
  '<a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="40000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:lastCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr/></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b="on"/><a:tcStyle><a:tcBdr><a:top><a:ln w="50800" cmpd="dbl"><a:solidFill><a:schemeClr val="dk1"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="$A"><a:tint val="20000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:scrgbClr r="0" g="0" b="0"/></a:fontRef><a:schemeClr val="lt1"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val="$B"/></a:solidFill></a:fill></a:tcStyle></a:firstRow>'
];
var BUILTIN_TABLE_STYLE_DEFINITIONS = {
  "{2D5ABB26-0587-4C30-8999-92F81FD0307C}": [
    0,
    0,
    0
  ],
  "{3C2FFA5D-87B4-456A-9821-1D502468CF0F}": [
    1,
    1,
    0
  ],
  "{284E427A-3D55-4303-BF80-6455036E1DE7}": [
    1,
    2,
    0
  ],
  "{69C7853C-536D-4A76-A0AE-DD22124D55A5}": [
    1,
    3,
    0
  ],
  "{775DCB02-9BB8-47FD-8907-85C794F793BA}": [
    1,
    4,
    0
  ],
  "{35758FB7-9AC5-4552-8A53-C91805E547FA}": [
    1,
    5,
    0
  ],
  "{08FB837D-C827-4EFA-A057-4D05807E0F7C}": [
    1,
    6,
    0
  ],
  "{5940675A-B579-460E-94D1-54222C63F5DA}": [
    2,
    0,
    0
  ],
  "{D113A9D2-9D6B-4929-AA2D-F23B5EE8CBE7}": [
    3,
    1,
    0
  ],
  "{18603FDC-E32A-4AB5-989C-0864C3EAD2B8}": [
    3,
    2,
    0
  ],
  "{306799F8-075E-4A3A-A7F6-7FBC6576F1A4}": [
    3,
    3,
    0
  ],
  "{E269D01E-BC32-4049-B463-5C60D7B0CCD2}": [
    3,
    4,
    0
  ],
  "{327F97BB-C833-4FB7-BDE5-3F7075034690}": [
    3,
    5,
    0
  ],
  "{638B1855-1B75-4FBE-930C-398BA8C253C6}": [
    3,
    6,
    0
  ],
  "{9D7B26C5-4107-4FEC-AEDC-1716B250A1EF}": [
    4,
    0,
    0
  ],
  "{3B4B98B0-60AC-42C2-AFA5-B58CD77FA1E5}": [
    5,
    1,
    0
  ],
  "{0E3FDE45-AF77-4B5C-9715-49D594BDF05E}": [
    5,
    2,
    0
  ],
  "{C083E6E3-FA7D-4D7B-A595-EF9225AFEA82}": [
    5,
    3,
    0
  ],
  "{D27102A9-8310-4765-A935-A1911B00CA55}": [
    5,
    4,
    0
  ],
  "{5FD0F851-EC5A-4D38-B0AD-8093EC10F338}": [
    5,
    5,
    0
  ],
  "{68D230F3-CF80-4859-8CE7-A43EE81993B5}": [
    5,
    6,
    0
  ],
  "{7E9639D4-E3E2-4D34-9284-5A2195B3D0D7}": [
    6,
    0,
    0
  ],
  "{69012ECD-51FC-41F1-AA8D-1B2483CD663E}": [
    7,
    1,
    0
  ],
  "{72833802-FEF1-4C79-8D5D-14CF1EAF98D9}": [
    7,
    2,
    0
  ],
  "{F2DE63D5-997A-4646-A377-4702673A728D}": [
    7,
    3,
    0
  ],
  "{17292A2E-F333-43FB-9621-5CBBE7FDCDCB}": [
    7,
    4,
    0
  ],
  "{5A111915-BE36-4E01-A7E5-04B1672EAD32}": [
    7,
    5,
    0
  ],
  "{912C8C85-51F0-491E-9774-3900AFEF0FD7}": [
    7,
    6,
    0
  ],
  "{616DA210-FB5B-4158-B5E0-FEB733F419BA}": [
    8,
    0,
    0
  ],
  "{BC89EF96-8CEA-46FF-86C4-4CE0E7609802}": [
    9,
    1,
    0
  ],
  "{5DA37D80-6434-44D0-A028-1B22A696006F}": [
    9,
    2,
    0
  ],
  "{8799B23B-EC83-4686-B30A-512413B5E67A}": [
    9,
    3,
    0
  ],
  "{ED083AE6-46FA-4A59-8FB0-9F97EB10719F}": [
    9,
    4,
    0
  ],
  "{BDBED569-4797-4DF1-A0F4-6AAB3CD982D8}": [
    9,
    5,
    0
  ],
  "{E8B1032C-EA38-4F05-BA0D-38AFFFC7BED3}": [
    9,
    6,
    0
  ],
  "{793D81CF-94F2-401A-BA57-92F5A7B2D0C5}": [
    10,
    0,
    0
  ],
  "{B301B821-A1FF-4177-AEE7-76D212191A09}": [
    11,
    1,
    0
  ],
  "{9DCAF9ED-07DC-4A11-8D7F-57B35C25682E}": [
    11,
    2,
    0
  ],
  "{1FECB4D8-DB02-4DC6-A0A2-4F2EBAE1DC90}": [
    11,
    3,
    0
  ],
  "{1E171933-4619-4E11-9A3F-F7608DF75F80}": [
    11,
    4,
    0
  ],
  "{FABFCF23-3B69-468F-B69F-88F6DE6A72F2}": [
    11,
    5,
    0
  ],
  "{10A1B5D5-9B99-4C35-A422-299274C87663}": [
    11,
    6,
    0
  ],
  "{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}": [
    12,
    0,
    0
  ],
  "{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}": [
    13,
    1,
    0
  ],
  "{21E4AEA4-8DFA-4A89-87EB-49C32662AFE0}": [
    13,
    2,
    0
  ],
  "{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}": [
    13,
    3,
    0
  ],
  "{00A15C55-8517-42AA-B614-E9B94910E393}": [
    13,
    4,
    0
  ],
  "{7DF18680-E054-41AD-8BC1-D1AEF772440D}": [
    13,
    5,
    0
  ],
  "{93296810-A885-4BE3-A3E7-6D5BEEA58F35}": [
    13,
    6,
    0
  ],
  "{8EC20E35-A176-4012-BC5E-935CFFF8708E}": [
    14,
    0,
    0
  ],
  "{6E25E649-3F16-4E02-A733-19D2CDBF48F0}": [
    15,
    1,
    0
  ],
  "{85BE263C-DBD7-4A20-BB59-AAB30ACAA65A}": [
    15,
    2,
    0
  ],
  "{EB344D84-9AFB-497E-A393-DC336BA19D2E}": [
    15,
    3,
    0
  ],
  "{EB9631B5-78F2-41C9-869B-9F39066F8104}": [
    15,
    4,
    0
  ],
  "{74C1A8A3-306A-4EB7-A6B1-4F7E0EB9C5D6}": [
    15,
    5,
    0
  ],
  "{2A488322-F2BA-4B5B-9748-0D474271808F}": [
    15,
    6,
    0
  ],
  "{D7AC3CCA-C797-4891-BE02-D94E43425B78}": [
    16,
    0,
    0
  ],
  "{69CF1AB2-1976-4502-BF36-3FF5EA218861}": [
    17,
    1,
    0
  ],
  "{8A107856-5554-42FB-B03E-39F5DBC370BA}": [
    17,
    2,
    0
  ],
  "{0505E3EF-67EA-436B-97B2-0124C06EBD24}": [
    17,
    3,
    0
  ],
  "{C4B1156A-380E-4F78-BDF5-A606A8083BF9}": [
    17,
    4,
    0
  ],
  "{22838BEF-8BB2-4498-84A7-C5851F593DF1}": [
    17,
    5,
    0
  ],
  "{16D9F66E-5EB9-4882-86FB-DCBF35E3C3E4}": [
    17,
    6,
    0
  ],
  "{E8034E78-7F5D-4C2E-B375-FC64B27BC917}": [
    18,
    0,
    0
  ],
  "{125E5076-3810-47DD-B79F-674D7AD40C01}": [
    19,
    1,
    0
  ],
  "{37CE84F3-28C3-443E-9E96-99CF82512B78}": [
    19,
    2,
    0
  ],
  "{D03447BB-5D67-496B-8E87-E561075AD55C}": [
    19,
    3,
    0
  ],
  "{E929F9F4-4A8F-4326-A1B4-22849713DDAB}": [
    19,
    4,
    0
  ],
  "{8FD4443E-F989-4FC4-A0C8-D5A2AF1F390B}": [
    19,
    5,
    0
  ],
  "{AF606853-7671-496A-8E4F-DF71F8EC918B}": [
    19,
    6,
    0
  ],
  "{5202B0CA-FC54-4496-8BCA-5EF66A818D29}": [
    20,
    0,
    0
  ],
  "{0660B408-B3CF-4A94-85FC-2B1E0A45F4A2}": [
    21,
    1,
    2
  ],
  "{91EBBBCC-DAD2-459C-BE2E-F6DE35CF9A28}": [
    21,
    3,
    4
  ],
  "{46F890A9-2807-4EBB-B81D-B2AA78EC7F39}": [
    21,
    5,
    6
  ]
};
var builtinNames = new Map(BUILTIN_TABLE_STYLES.map((s) => [s.name, s.id]));
var builtinIds = new Map(BUILTIN_TABLE_STYLES.map((s) => [s.id, s.name]));
var builtinTableStyleIdByName = (name2) => builtinNames.get(name2) ?? null;
var builtinTableStyleXml = (styleId) => {
  const id2 = styleId.trim().toUpperCase();
  const definition = BUILTIN_TABLE_STYLE_DEFINITIONS[id2];
  const name2 = builtinIds.get(id2);
  if (!definition || name2 === void 0) return null;
  const [body, accentA, accentB] = definition;
  return `<a:tblStyle styleId="${id2}" styleName="${name2}">${BUILTIN_TABLE_STYLE_BODIES[body].replaceAll('val="$A"', `val="accent${accentA}"`).replaceAll('val="$B"', `val="accent${accentB}"`)}</a:tblStyle>`;
};
var NAME_NOTES_SLIDE = qname("p", "notes", NS.pml);
var NAME_CSLD$1 = qname("p", "cSld", NS.pml);
var NAME_SP_TREE$1 = qname("p", "spTree", NS.pml);
var NAME_NV_GRP_SP_PR = qname("p", "nvGrpSpPr", NS.pml);
var NAME_C_NV_PR = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_GRP_SP_PR = qname("p", "cNvGrpSpPr", NS.pml);
var NAME_C_NV_SP_PR = qname("p", "cNvSpPr", NS.pml);
var NAME_NV_PR$3 = qname("p", "nvPr", NS.pml);
var NAME_GRP_SP_PR = qname("p", "grpSpPr", NS.pml);
var NAME_SP = qname("p", "sp", NS.pml);
var NAME_NV_SP_PR$1 = qname("p", "nvSpPr", NS.pml);
var NAME_SP_PR$1 = qname("p", "spPr", NS.pml);
var NAME_PH$1 = qname("p", "ph", NS.pml);
var NAME_TX_BODY$6 = qname("p", "txBody", NS.pml);
var NAME_CLR_MAP_OVR = qname("p", "clrMapOvr", NS.pml);
var NAME_MASTER_CLR_MAPPING = qname("a", "masterClrMapping", NS.dml);
var NAME_BODY_PR$2 = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE$1 = qname("a", "lstStyle", NS.dml);
var NAME_P = qname("a", "p", NS.dml);
var NAME_R = qname("a", "r", NS.dml);
var NAME_RPR$1 = qname("a", "rPr", NS.dml);
var NAME_T$1 = qname("a", "t", NS.dml);
var NAME_SP_LOCKS = qname("a", "spLocks", NS.dml);
var ATTR_ID$10 = qname("", "id", "");
var ATTR_NAME$7 = qname("", "name", "");
var ATTR_NO_GRP = qname("", "noGrp", "");
var ATTR_NO_ROT = qname("", "noRot", "");
var ATTR_NO_CHANGE_ASPECT = qname("", "noChangeAspect", "");
var ATTR_TYPE$3 = qname("", "type", "");
var ATTR_IDX$5 = qname("", "idx", "");
var ATTR_LANG$1 = qname("", "lang", "");
var buildRootGroup = () => {
  return elem(NAME_NV_GRP_SP_PR, { children: [
    elem(NAME_C_NV_PR, { attrs: [attr(ATTR_ID$10, "1"), attr(ATTR_NAME$7, "")] }),
    elem(NAME_C_NV_GRP_SP_PR),
    elem(NAME_NV_PR$3)
  ] });
};
var buildSldImgPlaceholder = (id2) => {
  return elem(NAME_SP, { children: [elem(NAME_NV_SP_PR$1, { children: [
    elem(NAME_C_NV_PR, { attrs: [attr(ATTR_ID$10, String(id2)), attr(ATTR_NAME$7, `Slide Image Placeholder ${id2 - 1}`)] }),
    elem(NAME_C_NV_SP_PR, { children: [elem(NAME_SP_LOCKS, { attrs: [
      attr(ATTR_NO_GRP, "1"),
      attr(ATTR_NO_ROT, "1"),
      attr(ATTR_NO_CHANGE_ASPECT, "1")
    ] })] }),
    elem(NAME_NV_PR$3, { children: [elem(NAME_PH$1, { attrs: [attr(ATTR_TYPE$3, "sldImg")] })] })
  ] }), elem(NAME_SP_PR$1)] });
};
var buildNotesParagraphs = (notes) => {
  return notes.split("\n").map((line) => {
    const t = elem(NAME_T$1, { children: line.length > 0 ? [text(line)] : [] });
    return elem(NAME_P, { children: [elem(NAME_R, { children: [elem(NAME_RPR$1, { attrs: [attr(ATTR_LANG$1, "en-US")] }), t] })] });
  });
};
var buildNotesBodyPlaceholder = (id2, notes) => {
  const nvSpPr = elem(NAME_NV_SP_PR$1, { children: [
    elem(NAME_C_NV_PR, { attrs: [attr(ATTR_ID$10, String(id2)), attr(ATTR_NAME$7, `Notes Placeholder ${id2 - 1}`)] }),
    elem(NAME_C_NV_SP_PR, { children: [elem(NAME_SP_LOCKS, { attrs: [attr(ATTR_NO_GRP, "1")] })] }),
    elem(NAME_NV_PR$3, { children: [elem(NAME_PH$1, { attrs: [attr(ATTR_TYPE$3, "body"), attr(ATTR_IDX$5, "1")] })] })
  ] });
  const txBody = elem(NAME_TX_BODY$6, { children: [
    elem(NAME_BODY_PR$2),
    elem(NAME_LST_STYLE$1),
    ...buildNotesParagraphs(notes)
  ] });
  return elem(NAME_SP, { children: [
    nvSpPr,
    elem(NAME_SP_PR$1),
    txBody
  ] });
};
var buildEmptyNotesSlide = (notes) => {
  const cSld = elem(NAME_CSLD$1, { children: [elem(NAME_SP_TREE$1, { children: [
    buildRootGroup(),
    elem(NAME_GRP_SP_PR),
    buildSldImgPlaceholder(2),
    buildNotesBodyPlaceholder(3, notes)
  ] })] });
  const clrMapOvr = elem(NAME_CLR_MAP_OVR, { children: [elem(NAME_MASTER_CLR_MAPPING)] });
  return {
    kind: "document",
    decl: {
      version: "1.0",
      encoding: "UTF-8",
      standalone: "yes"
    },
    prolog: [],
    root: elem(NAME_NOTES_SLIDE, {
      prefixDecls: /* @__PURE__ */ new Map([
        ["a", NS.dml],
        ["r", NS.officeDocRels],
        ["p", NS.pml]
      ]),
      children: [cSld, clrMapOvr]
    }),
    epilog: []
  };
};
var DATE_FIELD_ID = "{0B8E6F38-1A47-4C55-9C2B-3D5A1F0E7A01}";
var SLIDE_NUMBER_FIELD_ID = "{0B8E6F38-1A47-4C55-9C2B-3D5A1F0E7A02}";
var escapeText = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var run$1 = (text2) => `<a:r><a:rPr lang="en-US"/><a:t>${escapeText(text2)}</a:t></a:r>`;
var LEVEL_PROMPTS = [
  "Click to edit Master text styles",
  "Second level",
  "Third level",
  "Fourth level",
  "Fifth level"
];
var levelParagraphs = () => LEVEL_PROMPTS.map((text2, level) => `<a:p><a:pPr lvl="${level}"/>${run$1(text2)}</a:p>`).join("");
var dateParagraph = () => `<a:p><a:fld id="${DATE_FIELD_ID}" type="datetimeFigureOut"><a:rPr lang="en-US"/></a:fld><a:endParaRPr lang="en-US"/></a:p>`;
var slideNumberParagraph = () => `<a:p><a:fld id="${SLIDE_NUMBER_FIELD_ID}" type="slidenum"><a:rPr lang="en-US"/><a:t>\u2039#\u203A</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>`;
var emptyParagraph = () => '<a:p><a:endParaRPr lang="en-US"/></a:p>';
var textParagraph = (text2) => `<a:p>${run$1(text2)}<a:endParaRPr lang="en-US"/></a:p>`;
var solidTx1 = (tint) => `<a:solidFill><a:schemeClr val="tx1">${tint === void 0 ? "" : `<a:tint val="${tint}"/>`}</a:schemeClr></a:solidFill>`;
var levels = (count, of) => Array.from({ length: count }, (_, level) => of(level)).join("");
var MARGIN_STEP = 457200;
var BODY_SIZES = [
  2800,
  2400,
  2e3,
  1800,
  1800,
  1800,
  1800,
  1800,
  1800
];
var TX_STYLES = `<p:txStyles><p:titleStyle><a:lvl1pPr algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="90000"/></a:lnSpc><a:spcBef><a:spcPct val="0"/></a:spcBef><a:buNone/><a:defRPr sz="4400" kern="1200">${solidTx1()}<a:latin typeface="+mj-lt"/><a:ea typeface="+mj-ea"/><a:cs typeface="+mj-cs"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle>${levels(9, (level) => `<a:lvl${level + 1}pPr marL="${228600 + level * MARGIN_STEP}" indent="-228600" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="90000"/></a:lnSpc><a:spcBef><a:spcPts val="${level === 0 ? 1e3 : 500}"/></a:spcBef><a:buFont typeface="Arial" panose="020B0604020202020204" pitchFamily="34" charset="0"/><a:buChar char="\u2022"/><a:defRPr sz="${BODY_SIZES[level]}" kern="1200">${solidTx1()}<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${level + 1}pPr>`)}</p:bodyStyle><p:otherStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr>${levels(9, (level) => `<a:lvl${level + 1}pPr marL="${level * MARGIN_STEP}" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200">${solidTx1()}<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${level + 1}pPr>`)}</p:otherStyle></p:txStyles>`;
var LAYOUT_FOOTERS = [
  {
    name: "Date Placeholder",
    ph: 'type="dt" sz="half" idx="10"',
    box: null,
    paragraphs: dateParagraph()
  },
  {
    name: "Footer Placeholder",
    ph: 'type="ftr" sz="quarter" idx="11"',
    box: null,
    paragraphs: emptyParagraph()
  },
  {
    name: "Slide Number Placeholder",
    ph: 'type="sldNum" sz="quarter" idx="12"',
    box: null,
    paragraphs: slideNumberParagraph()
  }
];
var LAYOUT_TITLE = {
  name: "Title",
  ph: 'type="title"',
  box: null,
  paragraphs: textParagraph("Click to edit Master title style")
};
var centeredLevels = (sizes) => levels(9, (level) => `<a:lvl${level + 1}pPr marL="${level * MARGIN_STEP}" indent="0" algn="ctr"><a:buNone/><a:defRPr sz="${sizes[Math.min(level, sizes.length - 1)]}"/></a:lvl${level + 1}pPr>`);
var plainLevels = (sizes, options = {}) => levels(9, (level) => {
  const size = sizes[Math.min(level, sizes.length - 1)];
  const indent = options.bullets ? "" : ` marL="${level * MARGIN_STEP}" indent="0"`;
  const fill = options.tint === void 0 ? "" : solidTx1(options.tint);
  const bold = options.bold ? ' b="1"' : "";
  return `<a:lvl${level + 1}pPr${indent}>${options.bullets ? "" : "<a:buNone/>"}<a:defRPr sz="${size}"${bold}${fill === "" ? "/>" : `>${fill}</a:defRPr>`}</a:lvl${level + 1}pPr>`;
});
var titleAt = (box, size, anchorBottom = false, type = "title") => ({
  name: "Title",
  ph: `type="${type}"`,
  box,
  bodyPr: anchorBottom ? '<a:bodyPr anchor="b"/>' : void 0,
  lstStyle: size === void 0 ? void 0 : `<a:lvl1pPr${type === "ctrTitle" ? ' algn="ctr"' : ""}><a:defRPr sz="${size}"/></a:lvl1pPr>`,
  paragraphs: textParagraph("Click to edit Master title style")
});
var content = (name2, ph, box, lstStyle, bodyPr) => ({
  name: name2,
  ph,
  box,
  bodyPr,
  lstStyle,
  paragraphs: levelParagraphs()
});
var CAPTION_TITLE = {
  x: 839788,
  y: 457200,
  w: 3932237,
  h: 1600200
};
var CAPTION_BODY = {
  x: 839788,
  y: 2057400,
  w: 3932237,
  h: 3811588
};
var CAPTION_RIGHT = {
  x: 5183188,
  y: 987425,
  w: 6172200,
  h: 4873625
};
var CAPTION_TEXT = plainLevels([
  1600,
  1400,
  1200,
  1e3
]);
var DEFAULT_LAYOUTS = [
  {
    name: "Title Slide",
    type: "title",
    placeholders: [titleAt({
      x: 1524e3,
      y: 1122363,
      w: 9144e3,
      h: 2387600
    }, 6e3, true, "ctrTitle"), {
      name: "Subtitle",
      ph: 'type="subTitle" idx="1"',
      box: {
        x: 1524e3,
        y: 3602038,
        w: 9144e3,
        h: 1655762
      },
      lstStyle: centeredLevels([
        2400,
        2e3,
        1800,
        1600
      ]),
      paragraphs: textParagraph("Click to edit Master subtitle style")
    }]
  },
  {
    name: "Title and Content",
    type: "obj",
    placeholders: [LAYOUT_TITLE, content("Content Placeholder", 'idx="1"', null)]
  },
  {
    name: "Section Header",
    type: "secHead",
    placeholders: [titleAt({
      x: 831850,
      y: 1709738,
      w: 10515600,
      h: 2852737
    }, 6e3, true), {
      name: "Text Placeholder",
      ph: 'type="body" idx="1"',
      box: {
        x: 831850,
        y: 4589463,
        w: 10515600,
        h: 1500187
      },
      lstStyle: plainLevels([
        2400,
        2e3,
        1800,
        1600
      ], { tint: 82e3 }),
      paragraphs: levelParagraphs()
    }]
  },
  {
    name: "Two Content",
    type: "twoObj",
    placeholders: [
      LAYOUT_TITLE,
      content("Content Placeholder", 'sz="half" idx="1"', {
        x: 838200,
        y: 1825625,
        w: 5181600,
        h: 4351338
      }),
      content("Content Placeholder", 'sz="half" idx="2"', {
        x: 6172200,
        y: 1825625,
        w: 5181600,
        h: 4351338
      })
    ]
  },
  {
    name: "Comparison",
    type: "twoTxTwoObj",
    placeholders: [
      {
        ...LAYOUT_TITLE,
        box: {
          x: 839788,
          y: 365125,
          w: 10515600,
          h: 1325563
        }
      },
      content("Text Placeholder", 'type="body" idx="1"', {
        x: 839788,
        y: 1681163,
        w: 5157787,
        h: 823912
      }, plainLevels([
        2400,
        2e3,
        1800,
        1600
      ], { bold: true }), '<a:bodyPr anchor="b"/>'),
      content("Content Placeholder", 'sz="half" idx="2"', {
        x: 839788,
        y: 2505075,
        w: 5157787,
        h: 3684588
      }),
      content("Text Placeholder", 'type="body" sz="quarter" idx="3"', {
        x: 6172200,
        y: 1681163,
        w: 5183188,
        h: 823912
      }, plainLevels([
        2400,
        2e3,
        1800,
        1600
      ], { bold: true }), '<a:bodyPr anchor="b"/>'),
      content("Content Placeholder", 'sz="quarter" idx="4"', {
        x: 6172200,
        y: 2505075,
        w: 5183188,
        h: 3684588
      })
    ]
  },
  {
    name: "Title Only",
    type: "titleOnly",
    placeholders: [LAYOUT_TITLE]
  },
  {
    name: "Blank",
    type: "blank",
    placeholders: []
  },
  {
    name: "Content with Caption",
    type: "objTx",
    placeholders: [
      titleAt(CAPTION_TITLE, 3200, true),
      content("Content Placeholder", 'idx="1"', CAPTION_RIGHT, plainLevels([
        3200,
        2800,
        2400,
        2e3
      ], { bullets: true })),
      content("Text Placeholder", 'type="body" sz="half" idx="2"', CAPTION_BODY, CAPTION_TEXT)
    ]
  },
  {
    name: "Picture with Caption",
    type: "picTx",
    placeholders: [
      titleAt(CAPTION_TITLE, 3200, true),
      {
        name: "Picture Placeholder",
        ph: 'type="pic" idx="1"',
        box: CAPTION_RIGHT,
        bodyPr: '<a:bodyPr anchor="t"/>',
        lstStyle: plainLevels([
          3200,
          2800,
          2400,
          2e3
        ]),
        paragraphs: emptyParagraph()
      },
      content("Text Placeholder", 'type="body" sz="half" idx="2"', CAPTION_BODY, CAPTION_TEXT)
    ]
  },
  {
    name: "Title and Vertical Text",
    type: "vertTx",
    placeholders: [LAYOUT_TITLE, content("Vertical Text Placeholder", 'type="body" orient="vert" idx="1"', null, void 0, '<a:bodyPr vert="eaVert"/>')]
  },
  {
    name: "Vertical Title and Text",
    type: "vertTitleAndTx",
    placeholders: [{
      name: "Vertical Title",
      ph: 'type="title" orient="vert"',
      box: {
        x: 8724900,
        y: 365125,
        w: 2628900,
        h: 5811838
      },
      bodyPr: '<a:bodyPr vert="eaVert"/>',
      paragraphs: textParagraph("Click to edit Master title style")
    }, content("Vertical Text Placeholder", 'type="body" orient="vert" idx="1"', {
      x: 838200,
      y: 365125,
      w: 7734300,
      h: 5811838
    }, void 0, '<a:bodyPr vert="eaVert"/>')]
  }
];
var NOTES_STYLE = `<p:notesStyle>${levels(9, (level) => `<a:lvl${level + 1}pPr marL="${level * MARGIN_STEP}" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200">${solidTx1()}<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${level + 1}pPr>`)}</p:notesStyle>`;
var NAME_TRANSITION = qname("p", "transition", NS.pml);
var NAME_FADE = qname("p", "fade", NS.pml);
var ATTR_SPD = qname("", "spd", "");
var ATTR_ADV_CLICK = qname("", "advClick", "");
var ATTR_ADV_TM = qname("", "advTm", "");
var ATTR_DIR = qname("", "dir", "");
var ATTR_ORIENT = qname("", "orient", "");
var ATTR_THRU_BLK = qname("", "thruBlk", "");
var ATTR_SPOKES = qname("", "spokes", "");
var ATTR_PATTERN = qname("", "pattern", "");
var ATTR_IS_CONTENT = qname("", "isContent", "");
var ATTR_IS_INVERTED = qname("", "isInverted", "");
var ATTR_HAS_BOUNCE = qname("", "hasBounce", "");
var ATTR_PRST = qname("", "prst", "");
var ATTR_INV_X = qname("", "invX", "");
var ATTR_INV_Y = qname("", "invY", "");
var ATTR_OPTION = qname("", "option", "");
var ATTR_P14_DUR = qname("p14", "dur", NS.p14);
var ATTR_REQUIRES = qname("", "Requires", "");
var NAME_ALTERNATE_CONTENT = qname("mc", "AlternateContent", NS.mc);
var NAME_CHOICE = qname("mc", "Choice", NS.mc);
var NAME_FALLBACK = qname("mc", "Fallback", NS.mc);
var ECMA_TRANSITION_EFFECTS = [
  "blinds",
  "checker",
  "circle",
  "dissolve",
  "comb",
  "cover",
  "cut",
  "diamond",
  "fade",
  "newsflash",
  "plus",
  "pull",
  "push",
  "random",
  "randomBar",
  "split",
  "strips",
  "wedge",
  "wheel",
  "wipe",
  "zoom"
];
var P14_TRANSITION_EFFECTS = [
  "conveyor",
  "doors",
  "ferris",
  "flash",
  "flip",
  "flythrough",
  "gallery",
  "glitter",
  "honeycomb",
  "pan",
  "prism",
  "reveal",
  "ripple",
  "shred",
  "switch",
  "vortex",
  "warp",
  "wheelReverse",
  "window"
];
var TRANSITION_EFFECTS = [
  ...ECMA_TRANSITION_EFFECTS,
  ...P14_TRANSITION_EFFECTS,
  "prstTrans",
  "morph"
];
var DIR_ORIENT = /* @__PURE__ */ new Set(["horz", "vert"]);
var DIR_SIDE = /* @__PURE__ */ new Set([
  "l",
  "u",
  "r",
  "d"
]);
var DIR_CORNER = /* @__PURE__ */ new Set([
  "lu",
  "ru",
  "ld",
  "rd"
]);
var DIR_EIGHT = /* @__PURE__ */ new Set([...DIR_SIDE, ...DIR_CORNER]);
var DIR_IN_OUT = /* @__PURE__ */ new Set(["in", "out"]);
var DIR_LEFT_RIGHT = /* @__PURE__ */ new Set(["l", "r"]);
var DIR_DOMAINS = {
  blinds: DIR_ORIENT,
  checker: DIR_ORIENT,
  comb: DIR_ORIENT,
  randomBar: DIR_ORIENT,
  push: DIR_SIDE,
  wipe: DIR_SIDE,
  cover: DIR_EIGHT,
  pull: DIR_EIGHT,
  strips: DIR_CORNER,
  zoom: DIR_IN_OUT,
  split: DIR_IN_OUT,
  vortex: DIR_SIDE,
  pan: DIR_SIDE,
  glitter: DIR_SIDE,
  prism: DIR_SIDE,
  switch: DIR_LEFT_RIGHT,
  flip: DIR_LEFT_RIGHT,
  ferris: DIR_LEFT_RIGHT,
  gallery: DIR_LEFT_RIGHT,
  conveyor: DIR_LEFT_RIGHT,
  reveal: DIR_LEFT_RIGHT,
  ripple: /* @__PURE__ */ new Set(["center", ...DIR_CORNER]),
  doors: DIR_ORIENT,
  window: DIR_ORIENT,
  warp: DIR_IN_OUT,
  flythrough: DIR_IN_OUT,
  shred: DIR_IN_OUT
};
var P14_EFFECTS = new Set(P14_TRANSITION_EFFECTS);
var P14 = {
  ns: NS.p14,
  prefix: "p14"
};
var P15$1 = {
  ns: NS.p15,
  prefix: "p15"
};
var P159 = {
  ns: NS.p159,
  prefix: "p159"
};
var PERCENTAGE_PER_PERCENT = 1e3;
var UNSCALED = 100 * PERCENTAGE_PER_PERCENT;
var INT32_MAX = 2 ** 31 - 1;
var COLOR_DEFAULTS = {
  fillColor: "scheme:accent2",
  fontColor: "scheme:accent2",
  lineColor: "scheme:accent2",
  brushColor: "scheme:accent2",
  objectColor: "scheme:accent2",
  growWithColor: "scheme:accent2",
  colorPulse: "scheme:bg1"
};
var OWNERS = {
  spinDirection: '"spin"',
  spinDegrees: '"spin"',
  scaleDirection: '"growShrink"',
  scalePercent: '"growShrink"',
  transparencyPercent: '"transparency"',
  color: Object.keys(COLOR_DEFAULTS).map((effect) => JSON.stringify(effect)).join(", ")
};
var NAME_CHILD_TN_LST$6 = qname("p", "childTnLst", NS.pml);
var NAME_C_BHVR$2 = qname("p", "cBhvr", NS.pml);
var NAME_ATTR_NAME_LST$2 = qname("p", "attrNameLst", NS.pml);
var NAME_ATTR_NAME$2 = qname("p", "attrName", NS.pml);
var NAME_TO$1 = qname("p", "to", NS.pml);
var NAME_BY = qname("p", "by", NS.pml);
var NAME_FROM = qname("p", "from", NS.pml);
var NAME_STR_VAL$1 = qname("p", "strVal", NS.pml);
var NAME_CLR_VAL = qname("p", "clrVal", NS.pml);
var ATTR_BY = qname("", "by", "");
var ATTR_FROM = qname("", "from", "");
var ATTR_TO = qname("", "to", "");
var ATTR_X$2 = qname("", "x", "");
var ATTR_Y$2 = qname("", "y", "");
var ATTR_VAL$7 = qname("", "val", "");
var ATTR_PR_LST = qname("", "prLst", "");
var ANIMATION_PRESET_TEMPLATES = {
  appear: [
    "entr",
    1,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m</childTnLst>'
  ],
  blindsIn: [
    "entr",
    3,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  checkerboardIn: [
    "entr",
    5,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  dissolveIn: [
    "entr",
    9,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="dissolve">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  flyIn: [
    "entr",
    2,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a<cBhvr additive="base">~hdur="500"~g/>{T}@ppt_x@~d~e[0|{X0}][100000|{X1}]~f~b~a<cBhvr additive="base">~hdur="500"~g/>{T}@ppt_y@~d~e[0|{Y0}][100000|{Y1}]~f~b</childTnLst>'
  ],
  peekIn: [
    "entr",
    12,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a<cBhvr additive="base">~hdur="500~u{T}@{A}@~d~e[0|{P0}][100000|{P1}]~f~b~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  randomBarsIn: [
    "entr",
    14,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  shapeIn: [
    "entr",
    6,
    16,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="2000~u{T}~d~k</childTnLst>'
  ],
  splitIn: [
    "entr",
    16,
    21,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  stripsIn: [
    "entr",
    18,
    12,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  wedgeIn: [
    "entr",
    20,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="wedge">~c~hdur="2000~u{T}~d~k</childTnLst>'
  ],
  wheelIn: [
    "entr",
    21,
    1,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="2000~u{T}~d~k</childTnLst>'
  ],
  wipeIn: [
    "entr",
    22,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="{F}">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  expandIn: [
    "entr",
    55,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="1000"~g/>{T}@ppt_w@~d~e[0|#ppt_w*0.70][100000|#ppt_w]~f~b~a~c~hdur="1000"~g/>{T}@ppt_h@~d~e[0|#ppt_h][100000|#ppt_h]~f~b~jin" filter="fade">~c~hdur="1000~u{T}~d~k</childTnLst>'
  ],
  fadeIn: [
    "entr",
    10,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  swivelIn: [
    "entr",
    45,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="2000~u{T}~d~k~a~c~hdur="2000"~g/>{T}@ppt_w@~d~e<tav tm="0" fmla="#ppt_w*sin(2.5*pi*$)"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~a~c~hdur="2000"~g/>{T}@ppt_h@~d~e[0|#ppt_h][100000|#ppt_h]~f~b</childTnLst>'
  ],
  zoomIn: [
    "entr",
    53,
    16,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="500"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b~jin" filter="fade">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  centerRevolveIn: [
    "entr",
    43,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="100~u{T}~d~k~a~c~hdur="400"~g/>{T}@ppt_x@~d~e[0|#ppt_x][100000|#ppt_x]~f~b~a~c~hdur="400"~g/>{T}@ppt_y@~d~e[0|#ppt_y+0.31][100000|#ppt_y+0.31]~f~b~a~c~hdur="600" decel="50000"~g>^400^~i{T}@ppt_x@~d~e[0|#ppt_x][5000|#ppt_x+0.0242][10000|#ppt_x+0.0479][15000|#ppt_x+0.0704][20000|#ppt_x+0.0911][25000|#ppt_x+0.1096][30000|#ppt_x+0.1254][35000|#ppt_x+0.1381][40000|#ppt_x+0.1474][45000|#ppt_x+0.1531][50000|#ppt_x+0.1550][55000|#ppt_x+0.1531][60000|#ppt_x+0.1474][65000|#ppt_x+0.1381][70000|#ppt_x+0.1254][75000|#ppt_x+0.1096][80000|#ppt_x+0.0911][85000|#ppt_x+0.0704][90000|#ppt_x+0.0479][95000|#ppt_x+0.0242][100000|#ppt_x]~f~b~a~c~hdur="600" decel="50000"~g>^400^~i{T}@ppt_y@~d~e[0|#ppt_y+0.31][5000|#ppt_y+0.308][10000|#ppt_y+0.3024][15000|#ppt_y+0.2931][20000|#ppt_y+0.2804][25000|#ppt_y+0.2646][30000|#ppt_y+0.2461][35000|#ppt_y+0.2253][40000|#ppt_y+0.2029][45000|#ppt_y+0.1792][50000|#ppt_y+0.155][55000|#ppt_y+0.1307][60000|#ppt_y+0.1071][65000|#ppt_y+0.0846][70000|#ppt_y+0.0639][75000|#ppt_y+0.0454][80000|#ppt_y+0.0296][85000|#ppt_y+0.0169][90000|#ppt_y+0.0076][95000|#ppt_y+0.0019][100000|#ppt_y]~f~b</childTnLst>'
  ],
  floatIn: [
    "entr",
    42,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="1000~u{T}~d~k~a~c~hdur="1000"~g/>{T}@ppt_x@~d~e[0|#ppt_x][100000|#ppt_x]~f~b~a~c~hdur="1000"~g/>{T}@ppt_y@~d~e[0|#ppt_y+.1][100000|#ppt_y]~f~b</childTnLst>'
  ],
  growTurnIn: [
    "entr",
    31,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="1000"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="1000"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b~a~c~hdur="1000"~g/>{T}@style.rotation@~d~e[0!90][100000!0]~f~b~jin" filter="fade">~c~hdur="1000~u{T}~d~k</childTnLst>'
  ],
  riseUpIn: [
    "entr",
    37,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="1000~u{T}~d~k~a~c~hdur="1000"~g/>{T}@ppt_x@~d~e[0|#ppt_x][100000|#ppt_x]~f~b~a~c~hdur="900" decel="100000"~g/>{T}@ppt_y@~d~e[0|#ppt_y+1][100000|#ppt_y-.03]~f~b~a~c~hdur="100" accel="100000"~g>^900^~i{T}@ppt_y@~d~e[0|#ppt_y-.03][100000|#ppt_y]~f~b</childTnLst>'
  ],
  spinnerIn: [
    "entr",
    49,
    0,
    'decel="100000" fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="500"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b~a~c~hdur="500"~g/>{T}@style.rotation@~d~e[0!360][100000!0]~f~b~jin" filter="fade">~c~hdur="500~u{T}~d~k</childTnLst>'
  ],
  basicZoomIn: [
    "entr",
    23,
    16,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="500"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b</childTnLst>'
  ],
  stretchIn: [
    "entr",
    17,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="500"~g/>{T}@ppt_h@~d~e[0|#ppt_h][100000|#ppt_h]~f~b</childTnLst>'
  ],
  boomerangIn: [
    "entr",
    25,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500" decel="50000"~g>^0^~i{T}@style.rotation@~d~e[0!-90][100000!0]~f~b~a~c~hdur="500" decel="50000"~g>^0^~i{T}@ppt_w@~d~e[0|#ppt_w][100000|#ppt_w*.05]~f~b~a~c~hdur="500" accel="50000"~g>^500^~i{T}@ppt_w@~d~e[0|#ppt_w*.05][100000|#ppt_w]~f~b~a~c~hdur="1000"~g/>{T}@ppt_h@~d~e[0|#ppt_h][100000|#ppt_h]~f~b~a~c~hdur="500" decel="50000"~g>^0^~i{T}@ppt_x@~d~e[0|#ppt_x+.4][100000|#ppt_x]~f~b~a~c~hdur="500" decel="50000"~g>^0^~i{T}@ppt_y@~d~e[0|#ppt_y-.2][100000|#ppt_y+.1]~f~b~a~c~hdur="500" accel="50000"~g>^500^~i{T}@ppt_y@~d~e[0|#ppt_y+.1][100000|#ppt_y]~f~b~jin" filter="fade">~c~hdur="1000" decel="50000">^0^~i{T}~d~k</childTnLst>'
  ],
  bounceIn: [
    "entr",
    26,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="wipe(down)">~c~hdur="580">^0^~i{T}~d~k~a~c~hdur="1822" tmFilter="0,0; 0.14,0.36; 0.43,0.73; 0.71,0.91; 1.0,1.0">^0^~i{T}@ppt_x@~d~e[0|#ppt_x-0.25][100000|#ppt_x]~f~b~a~c~hdur="664" tmFilter="0.0,0.0; 0.25,0.07; 0.50,0.2; 0.75,0.467; 1.0,1.0">^0^~i{T}@ppt_y@~d~e<tav tm="0" fmla="#ppt_y-sin(pi*$)/3"><val><fltVal val="0.5~u</val></tav>[100000!1]~f~b~a~c~hdur="664" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^664^~i{T}@ppt_y@~d~e<tav tm="0" fmla="#ppt_y-sin(pi*$)/9"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~a~c~hdur="332" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^1324^~i{T}@ppt_y@~d~e<tav tm="0" fmla="#ppt_y-sin(pi*$)/27"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~a~c~hdur="164" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^1656^~i{T}@ppt_y@~d~e<tav tm="0" fmla="#ppt_y-sin(pi*$)/81"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~r~c~hdur="26">^650^~i{T}~d<to x="100000" y="60000~u~s~r~c~hdur="166" decel="50000">^676^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1312^~i{T}~d<to x="100000" y="80000~u~s~r~c~hdur="166" decel="50000">^1338^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1642^~i{T}~d<to x="100000" y="90000~u~s~r~c~hdur="166" decel="50000">^1668^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1808^~i{T}~d<to x="100000" y="95000~u~s~r~c~hdur="166" decel="50000">^1834^~i{T}~d<to x="100000" y="100000~u~s</childTnLst>'
  ],
  creditsIn: [
    "entr",
    28,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="15000"~g/>{T}@ppt_x@~d~e[0|#ppt_x][100000|#ppt_x]~f~b~a~c~hdur="15000"~g/>{T}@ppt_y@~d~e[0|#ppt_y+1][100000|#ppt_y-1]~f~b</childTnLst>'
  ],
  curveUpIn: [
    "entr",
    52,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~r~c~hdur="1000" decel="50000"~g>^0^~i{T}~d<from x="250000" y="250000~u<to x="100000" y="100000~u~s<animMotion origin="layout" path="M -0.46736 0.92887  C -0.37517 0.88508  -0.02552 0.75279  0.0908 0.66613  C  0.20747 0.57948  0.21649 0.50394  0.23177 0.40825  C 0.24705 0.31256  0.22118 0.15964   0.18264 0.09152  C 0.1441 0.02341  0.03802 0.0  0.0 0.0  " pathEditMode="relative" ptsTypes="">~c~hdur="1000" decel="50000"~g>^0^~i{T}<attrNameLst><attrName>ppt_x</attrName><attrName>ppt_y</attrName></attrNameLst>~d</animMotion>~jin" filter="fade">~c~hdur="1000~u{T}~d~k</childTnLst>'
  ],
  dropIn: [
    "entr",
    38,
    0,
    'accel="50000" fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="50000~u</iterate><childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~l~c~hdur="455"~g>^0^~i{T}@style.rotation@~d<to><strVal val="-45.0~u</to>~m~a~c~hdur="455"~g>^455^~i{T}@style.rotation@~d~e[0!-45][69900!45][100000!0]~f~b~a~c~hdur="455"~g>^0^~i{T}@ppt_y@~d~e[0|#ppt_y-1][100000|#ppt_y-(0.354*#ppt_w-0.172*#ppt_h)]~f~b~a~c~hdur="156" decel="50000" autoRev="1"~g>^455^~i{T}@ppt_y@~d~e[0|#ppt_y-(0.354*#ppt_w-0.172*#ppt_h)][100000|#ppt_y-(0.354*#ppt_w-0.172*#ppt_h)-#ppt_h/2]~f~b~a~c~hdur="136"~g>^864^~i{T}@ppt_y@~d~e[0|#ppt_y-(0.354*#ppt_w-0.172*#ppt_h)][100000|#ppt_y]~f~b</childTnLst>'
  ],
  flipIn: [
    "entr",
    56,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m<anim by="(-#ppt_w*2)" calcmode="lin" valueType="num"><cBhvr rctx="PPT">~hdur="500" autoRev="1"~g>^0^~i{T}@ppt_w@~d~b<anim by="(#ppt_w*0.50)" calcmode="lin" valueType="num">~c~hdur="500" decel="50000" autoRev="1"~g>^0^~i{T}@ppt_x@~d~b<anim from="(-#ppt_h/2)" to="(#ppt_y)" calcmode="lin" valueType="num">~c~hdur="1000"~g>^0^~i{T}@ppt_y@~d~b~n21600000">~c~hdur="1000"~g>^0^~i{T}@r@~d~o</childTnLst>'
  ],
  floatingIn: [
    "entr",
    30,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="800" decel="100000~u{T}~d~k~a~c~hdur="800" decel="100000"~g/>{T}@style.rotation@~d~e[0!-90][100000!0]~f~b~a~c~hdur="800" decel="100000"~g/>{T}@ppt_x@~d~e[0|#ppt_x+0.4][100000|#ppt_x-0.05]~f~b~a~c~hdur="800" decel="100000"~g/>{T}@ppt_y@~d~e[0|#ppt_y-0.4][100000|#ppt_y+0.1]~f~b~a~c~hdur="200" accel="100000"~g>^800^~i{T}@ppt_x@~d~e[0|#ppt_x-0.05][100000|#ppt_x]~f~b~a~c~hdur="200" accel="100000"~g>^800^~i{T}@ppt_y@~d~e[0|#ppt_y+0.1][100000|#ppt_y]~f~b</childTnLst>'
  ],
  pinwheelIn: [
    "entr",
    35,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~jin" filter="fade">~c~hdur="2000~u{T}~d~k~a~c~hdur="2000"~g/>{T}@style.rotation@~d~e[0!720][100000!0]~f~b~a~c~hdur="2000"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b~a~c~hdur="2000"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b</childTnLst>'
  ],
  spiralIn: [
    "entr",
    15,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="1000"~g/>{T}@ppt_w@~d~e[0!0][100000|#ppt_w]~f~b~a~c~hdur="1000"~g/>{T}@ppt_h@~d~e[0!0][100000|#ppt_h]~f~b~a~c~hdur="1000"~g/>{T}@ppt_x@~d~e<tav tm="0" fmla="#ppt_x+(cos(-2*pi*(1-$))*-#ppt_x-sin(-2*pi*(1-$))*(1-#ppt_y))*(1-$)"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~a~c~hdur="1000"~g/>{T}@ppt_y@~d~e<tav tm="0" fmla="#ppt_y+(sin(-2*pi*(1-$))*-#ppt_x+cos(-2*pi*(1-$))*(1-#ppt_y))*(1-$)"><val><fltVal val="0~u</val></tav>[100000!1]~f~b</childTnLst>'
  ],
  basicSwivelIn: [
    "entr",
    19,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="5000"~g/>{T}@ppt_w@~d~e<tav tm="0" fmla="#ppt_w*sin(2.5*pi*$)"><val><fltVal val="0~u</val></tav>[100000!1]~f~b~a~c~hdur="5000"~g/>{T}@ppt_h@~d~e[0|#ppt_h][100000|#ppt_h]~f~b</childTnLst>'
  ],
  whipIn: [
    "entr",
    41,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="visible~u</to>~m~a~c~hdur="500"~g/>{T}@ppt_x@~d~e[0|#ppt_x][50000|#ppt_x+.1][100000|#ppt_x]~f~b~a~c~hdur="500"~g/>{T}@ppt_y@~d~e[0|#ppt_y][100000|#ppt_y]~f~b~a~c~hdur="500"~g/>{T}@ppt_h@~d~e[0|#ppt_h/10][50000|#ppt_h+.01][100000|#ppt_h]~f~b~a~c~hdur="500"~g/>{T}@ppt_w@~d~e[0|#ppt_w/10][50000|#ppt_w+.01][100000|#ppt_w]~f~b~jin" filter="fade">~c~hdur="500" tmFilter="0,0; .5, 1; 1, 1~u{T}~d~k</childTnLst>'
  ],
  blindsOut: [
    "exit",
    3,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  checkerboardOut: [
    "exit",
    5,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  disappear: [
    "exit",
    1,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~l~c~hdur="1"~g>^0^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  dissolveOut: [
    "exit",
    9,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="dissolve">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  flyOut: [
    "exit",
    2,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~a<cBhvr additive="base">~hdur="500~u{T}@ppt_x@~d~e[0|{X0}][100000|{X1}]~f~b~a<cBhvr additive="base">~hdur="500~u{T}@ppt_y@~d~e[0|{Y0}][100000|{Y1}]~f~b~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  peekOut: [
    "exit",
    12,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~a<cBhvr additive="base">~hdur="500~u{T}@{A}@~d~e[0|{P0}][100000|{P1}]~f~b~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  randomBarsOut: [
    "exit",
    14,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  shapeOut: [
    "exit",
    6,
    32,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="2000~u{T}~d~k~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  splitOut: [
    "exit",
    16,
    21,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  stripsOut: [
    "exit",
    18,
    12,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  wedgeOut: [
    "exit",
    20,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="wedge">~c~hdur="2000~u{T}~d~k~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  wheelOut: [
    "exit",
    21,
    1,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="2000~u{T}~d~k~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  wipeOut: [
    "exit",
    22,
    4,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="{F}">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  contractOut: [
    "exit",
    55,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="1000~u{T}@ppt_w@~d~e[0|ppt_w][100000|ppt_w*0.70]~f~b~a~c~hdur="1000~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~jout" filter="fade">~c~hdur="1000~u{T}~d~k~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  fadeOut: [
    "exit",
    10,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  swivelOut: [
    "exit",
    45,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="2000~u{T}~d~k~a~c~hdur="2000~u{T}@ppt_w@~d~e[0|ppt_w][5000|0.92*ppt_w][10000|0.71*ppt_w][15000|0.38*ppt_w][20000!0][25000|-0.38*ppt_w][30000|-0.71*ppt_w][35000|-0.92*ppt_w][40000|-ppt_w][45000|-0.92*ppt_w][50000|-0.71*ppt_w][55000|-0.38*ppt_w][60000!0][65000|0.38*ppt_w][70000|0.71*ppt_w][75000|0.92*ppt_w][80000|ppt_w][85000|0.92*ppt_w][90000|0.71*ppt_w][95000|0.38*ppt_w][100000!0]~f~b~a~c~hdur="2000~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  zoomOut: [
    "exit",
    53,
    32,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="500~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="500~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~jout" filter="fade">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  centerRevolveOut: [
    "exit",
    43,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="600" decel="50000">^0^~i{T}@ppt_x@~d~e[0|ppt_x][5000|ppt_x+0.0242][10000|ppt_x+0.0479][15000|ppt_x+0.0704][20000|ppt_x+0.0911][25000|ppt_x+0.1096][30000|ppt_x+0.1254][35000|ppt_x+0.1381][40000|ppt_x+0.1474][45000|ppt_x+0.1531][50000|ppt_x+0.155][55000|ppt_x+0.1531][60000|ppt_x+0.1474][65000|ppt_x+0.1381][70000|ppt_x+0.1254][75000|ppt_x+0.1096][80000|ppt_x+0.0911][85000|ppt_x+0.0704][90000|ppt_x+0.0479][95000|ppt_x+0.0242][100000|ppt_x]~f~b~a~c~hdur="400">^600^~i{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x]~f~b~a~c~hdur="600" decel="50000">^0^~i{T}@ppt_y@~d~e[0|ppt_y][5000|ppt_y+0.0019][10000|ppt_y+0.0076][15000|ppt_y+0.0169][20000|ppt_y+0.0296][25000|ppt_y+0.0454][30000|ppt_y+0.0639][35000|ppt_y+0.0846][40000|ppt_y+0.1071][45000|ppt_y+0.1307][50000|ppt_y+0.155][55000|ppt_y+0.1792][60000|ppt_y+0.2029][65000|ppt_y+0.2253][70000|ppt_y+0.2461][75000|ppt_y+0.2646][80000|ppt_y+0.2804][85000|ppt_y+0.2931][90000|ppt_y+0.3024][95000|ppt_y+0.308][100000|ppt_y+0.31]~f~b~a~c~hdur="400">^600^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y]~f~b~jout" filter="fade">~c~hdur="100">^900^~i{T}~d~k~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  collapseOut: [
    "exit",
    17,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="500~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="500~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  floatOut: [
    "exit",
    42,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="1000~u{T}~d~k~a~c~hdur="1000~u{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x]~f~b~a~c~hdur="1000~u{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+.1]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  shrinkTurnOut: [
    "exit",
    31,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="1000~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="1000~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~a~c~hdur="1000~u{T}@style.rotation@~d~e[0!0][100000!90]~f~b~jout" filter="fade">~c~hdur="1000~u{T}~d~k~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  sinkDownOut: [
    "exit",
    37,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="1000~u{T}~d~k~a~c~hdur="1000~u{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x]~f~b~a~c~hdur="100" decel="100000~u{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y-.03]~f~b~a~c~hdur="900" accel="100000">^100^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+1]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  spinnerOut: [
    "exit",
    49,
    0,
    'accel="100000" fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="500~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="500~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~a~c~hdur="500~u{T}@style.rotation@~d~e[0!0][100000!360]~f~b~jout" filter="fade">~c~hdur="500~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  basicZoomOut: [
    "exit",
    23,
    32,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="500~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="500~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  stretchyOut: [
    "exit",
    50,
    0,
    'accel="100000" fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="1000~u{T}@ppt_w@~d~e[0|ppt_w][100000|ppt_w+.3]~f~b~a~c~hdur="1000~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~jout" filter="fade">~c~hdur="1000~u{T}~d~k~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  boomerangOut: [
    "exit",
    25,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="1000" accel="50000">^0^~i{T}~d~k~a~c~hdur="500" accel="50000">^0^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+.1]~f~b~a~c~hdur="500" decel="50000">^500^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y-.1]~f~b~a~c~hdur="500" accel="50000">^500^~i{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x+.4]~f~b~a~c~hdur="1000~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~a~c~hdur="500" accel="50000">^0^~i{T}@ppt_w@~d~e[0|ppt_w][100000|ppt_w*.05]~f~b~a~c~hdur="500" decel="50000">^500^~i{T}@ppt_w@~d~e[0|ppt_w][100000|ppt_w/.05]~f~b~a~c~hdur="500" accel="50000">^500^~i{T}@style.rotation@~d~e[0!0][100000!-90]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  bounceOut: [
    "exit",
    26,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="wipe(down)">~c~hdur="180" accel="50000">^1820^~i{T}~d~k~a~c~hdur="1822" tmFilter="0,0; 0.14,0.31; 0.43,0.73; 0.71,0.91; 1.0,1.0">^0^~i{T}@ppt_x@~d~e[0|ppt_x][100000|#ppt_x+0.25]~f~b~a~c~hdur="178">^1822^~i{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x]~f~b~a~c~hdur="664" tmFilter="0.0,0.0;0.25,0.07;0.50,0.2;0.75,0.467;1.0,1.0">^0^~i{T}@ppt_y@~d~e[0|ppt_y][5000|ppt_y+0.026][10000|ppt_y+0.052][15000|ppt_y+0.078][20000|ppt_y+0.103][30000|ppt_y+0.151][40000|ppt_y+0.196][50000|ppt_y+0.236][60000|ppt_y+0.270][70000|ppt_y+0.297][80000|ppt_y+0.317][90000|ppt_y+0.329][100000|ppt_y+0.333]~f~b~a~c~hdur="664" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^664^~i{T}@ppt_y@~d~e[0|ppt_y][10000|ppt_y-0.034][20000|ppt_y-0.065][30000|ppt_y-0.090][40000|ppt_y-0.106][50000|ppt_y-0.111][60000|ppt_y-0.106][70000|ppt_y-0.090][80000|ppt_y-0.065][90000|ppt_y-0.034][100000|ppt_y]~f~b~a~c~hdur="332" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^1324^~i{T}@ppt_y@~d~e[0|ppt_y][10000|ppt_y-0.011][20000|ppt_y-0.022][30000|ppt_y-0.030][40000|ppt_y-0.035][50000|ppt_y-0.037][60000|ppt_y-0.035][70000|ppt_y-0.030][80000|ppt_y-0.022][90000|ppt_y-0.011][100000|ppt_y]~f~b~a~c~hdur="164" tmFilter="0, 0; 0.125,0.2665; 0.25,0.4; 0.375,0.465; 0.5,0.5;  0.625,0.535; 0.75,0.6; 0.875,0.7335; 1,1">^1656^~i{T}@ppt_y@~d~e[0|ppt_y][10000|ppt_y-0.004][20000|ppt_y-0.007][30000|ppt_y-0.010][40000|ppt_y-0.012][50000|ppt_y-0.0123][60000|ppt_y-0.012][70000|ppt_y-0.010][80000|ppt_y-0.007][90000|ppt_y-0.004][100000|ppt_y]~f~b~a~c~hdur="180" accel="50000">^1820^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+ppt_h]~f~b~r~c~hdur="26">^620^~i{T}~d<to x="100000" y="60000~u~s~r~c~hdur="166" decel="50000">^646^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1312^~i{T}~d<to x="100000" y="80000~u~s~r~c~hdur="166" decel="50000">^1338^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1642^~i{T}~d<to x="100000" y="90000~u~s~r~c~hdur="166" decel="50000">^1668^~i{T}~d<to x="100000" y="100000~u~s~r~c~hdur="26">^1808^~i{T}~d<to x="100000" y="95000~u~s~r~c~hdur="166" decel="50000">^1834^~i{T}~d<to x="100000" y="100000~u~s~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  creditsOut: [
    "exit",
    28,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="15000~u{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x]~f~b~a~c~hdur="15000~u{T}@ppt_y@~d~e[0|ppt_y-1][100000|ppt_y+1]~f~b~l~c~hdur="1"~g>^14999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  curveDownOut: [
    "exit",
    52,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~r~c~hdur="1000" accel="50000">^0^~i{T}~d<from x="100000" y="100000~u<to x="250000" y="250000~u~s<animMotion origin="layout" path="M 0.0000 0.0000 C 0.03802 0.0 0.1441 0.02341 0.1826 0.0915 C 0.22118 0.15964 0.24705 0.31256 0.2318 0.4083 C 0.21649 0.50394 0.20747 0.57948 0.0908 0.6661 C -0.02552 0.75279 -0.37517 0.88508 -0.4674 0.9289" pathEditMode="relative" ptsTypes="">~c~hdur="1000" accel="50000">^0^~i{T}<attrNameLst><attrName>ppt_x</attrName><attrName>ppt_y</attrName></attrNameLst>~d</animMotion>~jout" filter="fade">~c~hdur="1000~u{T}~d~k~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  dropOut: [
    "exit",
    38,
    0,
    'accel="50000" fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="50000~u</iterate><childTnLst>~a~c~hdur="1000">^0^~i{T}@style.rotation@~d~e[0!0][100000!45]~f~b~a~c~hdur="1000">^0^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+1]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  flipOut: [
    "exit",
    56,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst><anim from="(ppt_w)" to="(-ppt_w*2)" calcmode="lin" valueType="num"><cBhvr rctx="PPT">~hdur="500" autoRev="1">^0^~i{T}@ppt_w@~d~b<anim by="(ppt_w*0.50)" calcmode="lin" valueType="num">~c~hdur="500" decel="50000" autoRev="1">^0^~i{T}@ppt_x@~d~b<anim from="(ppt_y)" to="(1+ppt_h/2)" calcmode="lin" valueType="num">~c~hdur="1000">^0^~i{T}@ppt_y@~d~b~n21600000">~c~hdur="1000">^0^~i{T}@r@~d~o~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  floatingOut: [
    "exit",
    30,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="800" accel="100000">^200^~i{T}~d~k~a~c~hdur="800" accel="100000">^200^~i{T}@style.rotation@~d~e[0!0][100000!-90]~f~b~a~c~hdur="200" decel="100000~u{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x-0.05]~f~b~a~c~hdur="200" decel="100000~u{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y+0.1]~f~b~a~c~hdur="800" accel="100000">^200^~i{T}@ppt_x@~d~e[0|ppt_x][100000|ppt_x+0.4+0.05]~f~b~a~c~hdur="800" accel="100000">^200^~i{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y-0.4-0.1]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  pinwheelOut: [
    "exit",
    35,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="2000~u{T}~d~k~a~c~hdur="2000~u{T}@style.rotation@~d~e[0!0][100000!720]~f~b~a~c~hdur="2000~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~a~c~hdur="2000~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~l~c~hdur="1"~g>^1999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  spiralOut: [
    "exit",
    15,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="1000~u{T}@ppt_w@~d~e[0|ppt_w][100000!0]~f~b~a~c~hdur="1000~u{T}@ppt_h@~d~e[0|ppt_h][100000!0]~f~b~a~c~hdur="1000~u{T}@ppt_x@~d~e[0|ppt_x][5000|ppt_x+-0.0500*(ppt_x*0.9511+(1-ppt_y)*0.3090)][10000|ppt_x+-0.1000*(ppt_x*0.8090+(1-ppt_y)*0.5878)][15000|ppt_x+-0.1500*(ppt_x*0.5878+(1-ppt_y)*0.8090)][20000|ppt_x+-0.2000*(ppt_x*0.3090+(1-ppt_y)*0.9511)][25000|ppt_x+-0.2500*(ppt_x*-0.0000+(1-ppt_y)*1.0000)][30000|ppt_x+-0.3000*(ppt_x*-0.3090+(1-ppt_y)*0.9511)][35000|ppt_x+-0.3500*(ppt_x*-0.5878+(1-ppt_y)*0.8090)][40000|ppt_x+-0.4000*(ppt_x*-0.8090+(1-ppt_y)*0.5878)][45000|ppt_x+-0.4500*(ppt_x*-0.9511+(1-ppt_y)*0.3090)][50000|ppt_x+-0.5000*(ppt_x*-1.0000+(1-ppt_y)*-0.0000)][55000|ppt_x+-0.5500*(ppt_x*-0.9511+(1-ppt_y)*-0.3090)][60000|ppt_x+-0.6000*(ppt_x*-0.8090+(1-ppt_y)*-0.5878)][65000|ppt_x+-0.6500*(ppt_x*-0.5878+(1-ppt_y)*-0.8090)][70000|ppt_x+-0.7000*(ppt_x*-0.3090+(1-ppt_y)*-0.9511)][75000|ppt_x+-0.7500*(ppt_x*0.0000+(1-ppt_y)*-1.0000)][80000|ppt_x+-0.8000*(ppt_x*0.3090+(1-ppt_y)*-0.9511)][85000|ppt_x+-0.8500*(ppt_x*0.5878+(1-ppt_y)*-0.8090)][90000|ppt_x+-0.9000*(ppt_x*0.8090+(1-ppt_y)*-0.5878)][95000|ppt_x+-0.9500*(ppt_x*0.9511+(1-ppt_y)*-0.3090)][100000|ppt_x+-1.0000*(ppt_x*1.0000+(1-ppt_y)*0.0000)]~f~b~a~c~hdur="1000~u{T}@ppt_y@~d~e[0|ppt_y][5000|ppt_y+-0.0500*(ppt_x*0.3090-(1-ppt_y)*0.9511)][10000|ppt_y+-0.1000*(ppt_x*0.5878-(1-ppt_y)*0.8090)][15000|ppt_y+-0.1500*(ppt_x*0.8090-(1-ppt_y)*0.5878)][20000|ppt_y+-0.2000*(ppt_x*0.9511-(1-ppt_y)*0.3090)][25000|ppt_y+-0.2500*(ppt_x*1.0000-(1-ppt_y)*-0.0000)][30000|ppt_y+-0.3000*(ppt_x*0.9511-(1-ppt_y)*-0.3090)][35000|ppt_y+-0.3500*(ppt_x*0.8090-(1-ppt_y)*-0.5878)][40000|ppt_y+-0.4000*(ppt_x*0.5878-(1-ppt_y)*-0.8090)][45000|ppt_y+-0.4500*(ppt_x*0.3090-(1-ppt_y)*-0.9511)][50000|ppt_y+-0.5000*(ppt_x*-0.0000-(1-ppt_y)*-1.0000)][55000|ppt_y+-0.5500*(ppt_x*-0.3090-(1-ppt_y)*-0.9511)][60000|ppt_y+-0.6000*(ppt_x*-0.5878-(1-ppt_y)*-0.8090)][65000|ppt_y+-0.6500*(ppt_x*-0.8090-(1-ppt_y)*-0.5878)][70000|ppt_y+-0.7000*(ppt_x*-0.9511-(1-ppt_y)*-0.3090)][75000|ppt_y+-0.7500*(ppt_x*-1.0000-(1-ppt_y)*0.0000)][80000|ppt_y+-0.8000*(ppt_x*-0.9511-(1-ppt_y)*0.3090)][85000|ppt_y+-0.8500*(ppt_x*-0.8090-(1-ppt_y)*0.5878)][90000|ppt_y+-0.9000*(ppt_x*-0.5878-(1-ppt_y)*0.8090)][95000|ppt_y+-0.9500*(ppt_x*-0.3090-(1-ppt_y)*0.9511)][100000|ppt_y+-1.0000*(ppt_x*0.0000-(1-ppt_y)*1.0000)]~f~b~l~c~hdur="1"~g>^999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  basicSwivelOut: [
    "exit",
    19,
    10,
    'fill="hold"',
    "shape",
    '<childTnLst>~a~c~hdur="5000~u{T}@ppt_h@~d~e[0|ppt_h][100000|ppt_h]~f~b~a~c~hdur="5000~u{T}@ppt_w@~d~e[0|ppt_w][5000|0.92*ppt_w][10000|0.71*ppt_w][15000|0.38*ppt_w][20000!0][25000|-0.38*ppt_w][30000|-0.71*ppt_w][35000|-0.92*ppt_w][40000|-ppt_w][45000|-0.92*ppt_w][50000|-0.71*ppt_w][55000|-0.38*ppt_w][60000!0][65000|0.38*ppt_w][70000|0.71*ppt_w][75000|0.92*ppt_w][80000|ppt_w][85000|0.92*ppt_w][90000|0.71*ppt_w][95000|0.38*ppt_w][100000!0]~f~b~l~c~hdur="1"~g>^4999^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  whipOut: [
    "exit",
    41,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst>~a~c~hdur="500~u{T}@ppt_x@~d~e[0|ppt_x][50000|ppt_x+.1][100000|ppt_x]~f~b~a~c~hdur="500~u{T}@ppt_y@~d~e[0|ppt_y][100000|ppt_y]~f~b~a~c~hdur="500~u{T}@ppt_h@~d~e[0|ppt_h][50000|ppt_h+.01][100000|ppt_h/10]~f~b~a~c~hdur="500~u{T}@ppt_w@~d~e[0|ppt_w][50000|ppt_w+.01][100000|ppt_w/10]~f~b~jout" filter="fade">~c~hdur="500" tmFilter="0,0; .5, 0; 1, 1~u{T}~d~k~l~c~hdur="1"~g>^499^~i{T}@style.visibility@~d<to><strVal val="hidden~u</to>~m</childTnLst>'
  ],
  fillColor: [
    "emph",
    1,
    2,
    'fill="hold"',
    "none",
    '<childTnLst>~prgb" dir="cw">~c~hdur="2000"~g/>{T}@fillcolor@~d<to><a:schemeClr val="accent2~u</to>~q~l~c~hdur="2000"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m~l~c~hdur="2000"~g/>{T}@fill.on@~d<to><strVal val="true~u</to>~m</childTnLst>'
  ],
  fontColor: [
    "emph",
    3,
    2,
    'fill="hold"',
    "text",
    '<childTnLst>~prgb" dir="cw"><cBhvr override="childStyle">~hdur="2000"~g/>{T}@style.color@~d<to><a:schemeClr val="accent2~u</to>~q</childTnLst>'
  ],
  growShrink: [
    "emph",
    6,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~r~c~hdur="2000"~g/>{T}~d<by x="150000" y="150000~u~s</childTnLst>'
  ],
  lineColor: [
    "emph",
    7,
    2,
    'fill="hold"',
    "none",
    '<childTnLst>~prgb" dir="cw">~c~hdur="2000"~g/>{T}@stroke.color@~d<to><a:schemeClr val="accent2~u</to>~q~l~c~hdur="2000"~g/>{T}@stroke.on@~d<to><strVal val="true~u</to>~m</childTnLst>'
  ],
  spin: [
    "emph",
    8,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~n21600000">~c~hdur="2000"~g/>{T}@r@~d~o</childTnLst>'
  ],
  transparency: [
    "emph",
    9,
    0,
    "",
    "shape",
    '<childTnLst>~l~c~hdur="indefinite~u{T}@style.opacity@~d<to><strVal val="0.5~u</to>~m<animEffect filter="image" prLst="opacity: 0.5"><cBhvr rctx="IE">~hdur="indefinite~u{T}~d~k</childTnLst>'
  ],
  boldFlash: [
    "emph",
    10,
    0,
    'fill="hold"',
    "text",
    '<childTnLst><anim calcmode="discrete" valueType="str"><cBhvr override="childStyle">~hdur="2000"~g/>{T}@style.fontWeight@~d~e[0|normal][50000|bold][60000|normal][100000|normal]~f~b</childTnLst>'
  ],
  brushColor: [
    "emph",
    16,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="4000~u</iterate><childTnLst>~l<cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<to><clrVal><a:schemeClr val="accent2~u</clrVal></to>~m~l~c~hdur="500"~g/>{T}@fillcolor@~d<to><clrVal><a:schemeClr val="accent2~u</clrVal></to>~m~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  complementaryColor: [
    "emph",
    21,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="7200000" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="7200000" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="7200000" s="0" l="0~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  complementaryColor2: [
    "emph",
    22,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="-7200000" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="-7200000" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="-7200000" s="0" l="0~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  contrastingColor: [
    "emph",
    23,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="10842353" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="10842353" s="0" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="10842353" s="0" l="0~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  darken: [
    "emph",
    24,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="0" s="-12549" l="-25098~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="0" s="-12549" l="-25098~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="0" s="-12549" l="-25098~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  desaturate: [
    "emph",
    25,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="0" s="-70588" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="0" s="-70588" l="0~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="0" s="-70588" l="0~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  lighten: [
    "emph",
    30,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~phsl" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<by><hsl h="0" s="12549" l="25098~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<by><hsl h="0" s="12549" l="25098~u</by>~q~phsl" dir="cw">~c~hdur="500"~g/>{T}@stroke.color@~d<by><hsl h="0" s="12549" l="25098~u</by>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m</childTnLst>'
  ],
  objectColor: [
    "emph",
    19,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~prgb" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<to><a:schemeClr val="accent2~u</to>~q~prgb" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<to><a:schemeClr val="accent2~u</to>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m~l~c~hdur="500"~g/>{T}@fill.on@~d<to><strVal val="true~u</to>~m</childTnLst>'
  ],
  pulse: [
    "emph",
    26,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~jout" filter="fade">~c~hdur="500" tmFilter="0, 0; .2, .5; .8, .5; 1, 0~u{T}~d~k~r~c~hdur="250" autoRev="1"~g/>{T}~d<by x="105000" y="105000~u~s</childTnLst>'
  ],
  underline: [
    "emph",
    18,
    0,
    'fill="hold"',
    "text",
    '<iterate type="lt"><tmPct val="4000~u</iterate><childTnLst>~l<cBhvr override="childStyle">~hdur="500"~g/>{T}@style.textDecorationUnderline@~d<to><strVal val="true~u</to>~m</childTnLst>'
  ],
  colorPulse: [
    "emph",
    27,
    0,
    'fill="remove"',
    "shape",
    '<childTnLst>~prgb" dir="cw"><cBhvr override="childStyle">~hdur="250" autoRev="1" fill="remove~u{T}@style.color@~d<to><a:schemeClr val="bg1~u</to>~q~prgb" dir="cw">~c~hdur="250" autoRev="1" fill="remove~u{T}@fillcolor@~d<to><a:schemeClr val="bg1~u</to>~q~l~c~hdur="250" autoRev="1" fill="remove~u{T}@fill.type@~d<to><strVal val="solid~u</to>~m~l~c~hdur="250" autoRev="1" fill="remove~u{T}@fill.on@~d<to><strVal val="true~u</to>~m</childTnLst>'
  ],
  growWithColor: [
    "emph",
    28,
    0,
    'fill="hold"',
    "text",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst>~prgb" dir="cw"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.color@~d<to><a:schemeClr val="accent2~u</to>~q~prgb" dir="cw">~c~hdur="500"~g/>{T}@fillcolor@~d<to><a:schemeClr val="accent2~u</to>~q~l~c~hdur="500"~g/>{T}@fill.type@~d<to><strVal val="solid~u</to>~m<anim to="1.5" calcmode="lin" valueType="num"><cBhvr override="childStyle">~hdur="500"~g/>{T}@style.fontSize@~d~b</childTnLst>'
  ],
  shimmer: [
    "emph",
    36,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst>~r~c~hdur="250" autoRev="1"~g>^0^~i{T}~d<to x="80000" y="100000~u~s<anim by="(#ppt_w*0.10)" calcmode="lin" valueType="num">~c~hdur="250" autoRev="1"~g>^0^~i{T}@ppt_x@~d~b<anim by="(-#ppt_w*0.10)" calcmode="lin" valueType="num">~c~hdur="250" autoRev="1"~g>^0^~i{T}@ppt_y@~d~b~n-480000">~c~hdur="250" autoRev="1"~g>^0^~i{T}@r@~d~o</childTnLst>'
  ],
  teeter: [
    "emph",
    32,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst>~n120000">~c~hdur="100"~g>^0^~i{T}@r@~d~o~n-240000">~c~hdur="200"~g>^200^~i{T}@r@~d~o~n240000">~c~hdur="200"~g>^400^~i{T}@r@~d~o~n-240000">~c~hdur="200"~g>^600^~i{T}@r@~d~o~n120000">~c~hdur="200"~g>^800^~i{T}@r@~d~o</childTnLst>'
  ],
  blink: [
    "emph",
    35,
    0,
    'fill="hold"',
    "shape",
    '<childTnLst><anim calcmode="discrete" valueType="str">~c~hdur="1000"~g/>{T}@style.visibility@~d~e[0|hidden][50000|visible]~f~b</childTnLst>'
  ],
  boldReveal: [
    "emph",
    15,
    0,
    "",
    "text",
    '<iterate type="lt"><tmAbs val="25~u</iterate><childTnLst>~l<cBhvr override="childStyle">~hdur="indefinite~u{T}@style.fontWeight@~d<to><strVal val="bold~u</to>~m</childTnLst>'
  ],
  wave: [
    "emph",
    34,
    0,
    'fill="hold"',
    "shape",
    '<iterate type="lt"><tmPct val="10000~u</iterate><childTnLst><animMotion origin="layout" path="M 0.0 0.0 L 0.0 -0.07213" pathEditMode="relative" ptsTypes="">~c~hdur="250" accel="50000" decel="50000" autoRev="1"~g>^0^~i{T}<attrNameLst><attrName>ppt_x</attrName><attrName>ppt_y</attrName></attrNameLst>~d</animMotion>~n1500000">~c~hdur="125"~g>^0^~i{T}@r@~d~o~n-1500000">~c~hdur="125"~g>^125^~i{T}@r@~d~o~n-1500000">~c~hdur="125"~g>^250^~i{T}@r@~d~o~n1500000">~c~hdur="125"~g>^375^~i{T}@r@~d~o</childTnLst>'
  ]
};
var NAME_TIMING$2 = qname("p", "timing", NS.pml);
var NAME_TN_LST$1 = qname("p", "tnLst", NS.pml);
var NAME_PAR$2 = qname("p", "par", NS.pml);
var NAME_C_TN$4 = qname("p", "cTn", NS.pml);
var NAME_CHILD_TN_LST$5 = qname("p", "childTnLst", NS.pml);
var NAME_SEQ = qname("p", "seq", NS.pml);
var NAME_ST_COND_LST$3 = qname("p", "stCondLst", NS.pml);
var NAME_PREV_COND_LST = qname("p", "prevCondLst", NS.pml);
var NAME_NEXT_COND_LST = qname("p", "nextCondLst", NS.pml);
var NAME_COND$3 = qname("p", "cond", NS.pml);
var NAME_TGT_EL$2 = qname("p", "tgtEl", NS.pml);
var NAME_SLD_TGT = qname("p", "sldTgt", NS.pml);
var NAME_ATTR_NAME_LST$1 = qname("p", "attrNameLst", NS.pml);
var NAME_ATTR_NAME$1 = qname("p", "attrName", NS.pml);
var NAME_C_BHVR$1 = qname("p", "cBhvr", NS.pml);
var NAME_TO = qname("p", "to", NS.pml);
var NAME_STR_VAL = qname("p", "strVal", NS.pml);
var NAME_BLD_LST$2 = qname("p", "bldLst", NS.pml);
var NAME_BLD_P = qname("p", "bldP", NS.pml);
var ATTR_ID$9 = qname("", "id", "");
var ATTR_DUR$1 = qname("", "dur", "");
var ATTR_RESTART = qname("", "restart", "");
var ATTR_NODE_TYPE$3 = qname("", "nodeType", "");
var ATTR_FILL$3 = qname("", "fill", "");
var ATTR_DELAY$3 = qname("", "delay", "");
var ATTR_CONCURRENT = qname("", "concurrent", "");
var ATTR_NEXT_AC = qname("", "nextAc", "");
var ATTR_SPID$3 = qname("", "spid", "");
var ATTR_EVT$2 = qname("", "evt", "");
var ATTR_VAL$6 = qname("", "val", "");
var ATTR_GRP_ID$3 = qname("", "grpId", "");
var ATTR_BUILD$1 = qname("", "build", "");
var ATTR_ANIM_BG = qname("", "animBg", "");
var ATTR_AUTO_REV = qname("", "autoRev", "");
var TEMPLATES = ANIMATION_PRESET_TEMPLATES;
var ANIMATION_EFFECTS = Object.keys(TEMPLATES);
var SIDES = [
  "top",
  "right",
  "bottom",
  "left"
];
var CORNERS = [
  "topLeft",
  "topRight",
  "bottomLeft",
  "bottomRight"
];
[...SIDES, ...CORNERS];
var ORIENTATIONS$1 = ["horizontal", "vertical"];
var SHAPES$1 = [
  "circle",
  "box",
  "diamond",
  "plus"
];
var WHEEL_SPOKES = [
  1,
  2,
  3,
  4,
  8
];
var DIRECTION_SUBTYPES = {
  top: 1,
  right: 2,
  bottom: 4,
  left: 8,
  topLeft: 9,
  topRight: 3,
  bottomLeft: 12,
  bottomRight: 6
};
var ORIENTATION_SUBTYPES = {
  horizontal: 10,
  vertical: 5
};
var IN_OUT_SUBTYPES = {
  in: 16,
  out: 32
};
var edgeWord = {
  top: "up",
  right: "right",
  bottom: "down",
  left: "left"
};
var oppositeEdge = {
  top: "bottom",
  right: "left",
  bottom: "top",
  left: "right"
};
var cornerWord = {
  topLeft: "upLeft",
  topRight: "upRight",
  bottomLeft: "downLeft",
  bottomRight: "downRight"
};
var SHAPE_PRESET_IDS = {
  circle: 6,
  box: 4,
  diamond: 8,
  plus: 13
};
var capitalised = (word) => word[0].toUpperCase() + word.slice(1);
var horizontalEdge = (direction) => direction === "left" || direction === "topLeft" || direction === "bottomLeft" ? "left" : direction === "right" || direction === "topRight" || direction === "bottomRight" ? "right" : null;
var verticalEdge = (direction) => direction === "top" || direction === "topLeft" || direction === "topRight" ? "top" : direction === "bottom" || direction === "bottomLeft" || direction === "bottomRight" ? "bottom" : null;
var flyValues = (direction, entering) => {
  const base = (axis) => `${entering ? "#" : ""}ppt_${axis}`;
  const edge = {
    x: horizontalEdge(direction),
    y: verticalEdge(direction)
  };
  const out = {};
  for (const axis of ["x", "y"]) {
    const own = base(axis);
    const half = `${base(axis === "x" ? "w" : "h")}/2`;
    const far = edge[axis] === "right" || edge[axis] === "bottom";
    const away = edge[axis] === null ? own : far ? `1+${half}` : `0-${half}`;
    const key = axis.toUpperCase();
    out[`${key}0`] = entering ? away : own;
    out[`${key}1`] = entering ? own : away;
  }
  return out;
};
var filterOnly = (filter) => (o, entering) => ({ F: filter(o, entering) });
var EDGES_FROM_BOTTOM = ["bottom", ...SIDES.filter((d) => d !== "bottom")];
var OPTION_FAMILIES = {
  fly: {
    domains: { direction: [...EDGES_FROM_BOTTOM, ...CORNERS] },
    presetSubtype: (o) => DIRECTION_SUBTYPES[o.direction],
    values: (o, entering) => flyValues(o.direction, entering)
  },
  peek: {
    domains: { direction: EDGES_FROM_BOTTOM },
    presetSubtype: (o) => DIRECTION_SUBTYPES[o.direction],
    values: (o, entering) => {
      const direction = o.direction;
      const horizontal = horizontalEdge(direction) !== null;
      const axis = horizontal ? "x" : "y";
      const size = horizontal ? "w" : "h";
      const sign = direction === "right" || direction === "bottom" ? "+" : "-";
      const own = `#ppt_${axis}`;
      const away = `#ppt_${axis}${sign}#ppt_${size}*1.125000`;
      return {
        A: `ppt_${axis}`,
        P0: entering ? away : own,
        P1: entering ? own : away,
        F: `wipe(${edgeWord[entering ? oppositeEdge[direction] : direction]})`
      };
    }
  },
  wipe: {
    domains: { direction: EDGES_FROM_BOTTOM },
    presetSubtype: (o) => DIRECTION_SUBTYPES[o.direction],
    values: filterOnly((o) => `wipe(${edgeWord[o.direction]})`)
  },
  blinds: {
    domains: { orientation: ORIENTATIONS$1 },
    presetSubtype: (o) => ORIENTATION_SUBTYPES[o.orientation],
    values: filterOnly((o) => `blinds(${o.orientation})`)
  },
  checkerboard: {
    domains: { orientation: ORIENTATIONS$1 },
    presetSubtype: (o) => ORIENTATION_SUBTYPES[o.orientation],
    values: filterOnly((o) => `checkerboard(${o.orientation === "horizontal" ? "across" : "down"})`)
  },
  randomBars: {
    domains: { orientation: ORIENTATIONS$1 },
    presetSubtype: (o) => ORIENTATION_SUBTYPES[o.orientation],
    values: filterOnly((o) => `randombar(${o.orientation})`)
  },
  shape: {
    domains: {
      shape: SHAPES$1,
      inOut: ["in", "out"]
    },
    exitDomains: {
      shape: SHAPES$1,
      inOut: ["out", "in"]
    },
    presetId: (o) => SHAPE_PRESET_IDS[o.shape],
    presetSubtype: (o) => IN_OUT_SUBTYPES[o.inOut],
    values: filterOnly((o) => `${o.shape}(${o.inOut})`)
  },
  split: {
    domains: {
      orientation: ["vertical", "horizontal"],
      inOut: ["in", "out"]
    },
    presetSubtype: (o) => IN_OUT_SUBTYPES[o.inOut] + (o.orientation === "vertical" ? 5 : ORIENTATION_SUBTYPES.horizontal),
    values: filterOnly((o) => `barn(${o.inOut}${capitalised(o.orientation)})`)
  },
  strips: {
    domains: { direction: [
      "bottomLeft",
      "topLeft",
      "topRight",
      "bottomRight"
    ] },
    presetSubtype: (o) => DIRECTION_SUBTYPES[o.direction],
    values: filterOnly((o) => `strips(${cornerWord[o.direction]})`)
  },
  wheel: {
    domains: { spokes: WHEEL_SPOKES },
    presetSubtype: (o) => o.spokes,
    values: filterOnly((o) => `wheel(${o.spokes})`)
  }
};
var NO_OPTIONS = {};
var optionFamilyOf = (effect) => OPTION_FAMILIES[effect.replace(/(In|Out)$/, "")];
var presetClassOf = (effect) => TEMPLATES[effect][0];
var animationOptionDomains = (effect) => {
  const family = optionFamilyOf(effect);
  if (family === void 0) return NO_OPTIONS;
  return presetClassOf(effect) === "exit" ? family.exitDomains ?? family.domains : family.domains;
};
var presetIdOf = (effect, options) => optionFamilyOf(effect)?.presetId?.(options) ?? TEMPLATES[effect][1];
var presetSubtypeOf = (effect, options) => optionFamilyOf(effect)?.presetSubtype(options) ?? TEMPLATES[effect][2];
var combinations = (d) => {
  const axis = (domain) => domain ?? [null];
  return axis(d.direction).flatMap((direction) => axis(d.orientation).flatMap((orientation) => axis(d.inOut).flatMap((inOut) => axis(d.shape).flatMap((shape) => axis(d.spokes).map((spokes) => ({
    direction,
    orientation,
    inOut,
    shape,
    spokes
  }))))));
};
var ANIMATION_PRESET_ENTRIES = ANIMATION_EFFECTS.flatMap((effect) => {
  const domains = animationOptionDomains(effect);
  return combinations(domains).map((options) => ({
    presetClass: presetClassOf(effect),
    presetId: presetIdOf(effect, options),
    presetSubtype: presetSubtypeOf(effect, options),
    effect,
    options,
    optionless: domains === NO_OPTIONS
  }));
});
var NAME_CM_AUTHOR_LST = qname("p", "cmAuthorLst", NS.pml);
var NAME_CM_AUTHOR = qname("p", "cmAuthor", NS.pml);
var NAME_CM_LST$1 = qname("p", "cmLst", NS.pml);
var NAME_CM$1 = qname("p", "cm", NS.pml);
var NAME_POS$1 = qname("p", "pos", NS.pml);
var P15 = "http://schemas.microsoft.com/office/powerpoint/2012/main";
var NAME_EXT_LIST = qname("p", "extLst", NS.pml);
var NAME_EXT$4 = qname("p", "ext", NS.pml);
var NAME_THREADING = qname("p15", "threadingInfo", P15);
var NAME_PARENT = qname("p15", "parentCm", P15);
var ATTR_URI$2 = qname("", "uri", "");
var NAME_TEXT = qname("p", "text", NS.pml);
var ATTR_ID$8 = qname("", "id", "");
var ATTR_NAME$6 = qname("", "name", "");
var ATTR_INITIALS$1 = qname("", "initials", "");
var ATTR_LAST_IDX = qname("", "lastIdx", "");
var ATTR_CLR_IDX = qname("", "clrIdx", "");
var ATTR_AUTHOR_ID$1 = qname("", "authorId", "");
var ATTR_DT = qname("", "dt", "");
var ATTR_IDX$4 = qname("", "idx", "");
var ATTR_X$1 = qname("", "x", "");
var ATTR_Y$1 = qname("", "y", "");
var MODERN_COMMENTS_NS = "http://schemas.microsoft.com/office/powerpoint/2018/8/main";
var PC_NS = "http://schemas.microsoft.com/office/powerpoint/2013/main/command";
var NAME_AUTHOR_LST = qname("p188", "authorLst", MODERN_COMMENTS_NS);
var NAME_AUTHOR = qname("p188", "author", MODERN_COMMENTS_NS);
var NAME_CM_LST = qname("p188", "cmLst", MODERN_COMMENTS_NS);
var NAME_CM = qname("p188", "cm", MODERN_COMMENTS_NS);
var NAME_REPLY_LST = qname("p188", "replyLst", MODERN_COMMENTS_NS);
var NAME_REPLY = qname("p188", "reply", MODERN_COMMENTS_NS);
var NAME_TX_BODY$5 = qname("p188", "txBody", MODERN_COMMENTS_NS);
var NAME_POS = qname("p188", "pos", MODERN_COMMENTS_NS);
var NAME_UNKNOWN_ANCHOR = qname("p188", "unknownAnchor", MODERN_COMMENTS_NS);
var NAME_SLD_MK_LST = qname("pc", "sldMkLst", PC_NS);
var NAME_DOC_MK = qname("pc", "docMk", PC_NS);
var NAME_SLD_MK = qname("pc", "sldMk", PC_NS);
var NAME_BODY_PR$1 = qname("a", "bodyPr", NS.dml);
var ATTR_ID$7 = qname("", "id", "");
var ATTR_NAME$5 = qname("", "name", "");
var ATTR_INITIALS = qname("", "initials", "");
var ATTR_USER_ID = qname("", "userId", "");
var ATTR_PROVIDER_ID = qname("", "providerId", "");
var ATTR_AUTHOR_ID = qname("", "authorId", "");
var ATTR_STATUS = qname("", "status", "");
var ATTR_CREATED = qname("", "created", "");
var ATTR_X = qname("", "x", "");
var ATTR_Y = qname("", "y", "");
var ATTR_C_ID = qname("", "cId", "");
var ATTR_SLD_ID = qname("", "sldId", "");
var STORE_BY_EXTENSION = /* @__PURE__ */ new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "bmp",
  "tif",
  "tiff",
  "webp",
  "mp3",
  "mp4",
  "m4a",
  "m4v",
  "wav",
  "wmv",
  "mov",
  "avi",
  "webm",
  "ogg",
  "wma",
  "pdf",
  "zip",
  "gz",
  "7z",
  "rar"
]);
var extensionOf = (name2) => {
  const dot = name2.lastIndexOf(".");
  return dot < 0 ? "" : name2.slice(dot + 1).toLowerCase();
};
var XML_EXTENSIONS = /* @__PURE__ */ new Set(["xml", "rels"]);
var shouldStore = (name2) => STORE_BY_EXTENSION.has(extensionOf(name2));
var SIG_LOCAL_HEADER = 67324752;
var SIG_CENTRAL_HEADER = 33639248;
var SIG_EOCD = 101010256;
var SIG_ZIP64_EOCD = 101075792;
var SIG_ZIP64_LOCATOR = 117853008;
var EOCD_SIZE = 22;
var MAX_COMMENT_LENGTH = 65535;
var ZIP64_LOCATOR_SIZE = 20;
var ZIP64_EOCD_MIN_SIZE = 56;
var CENTRAL_HEADER_SIZE = 46;
var LOCAL_HEADER_SIZE = 30;
var ZIP64_EXTRA_ID = 1;
var ZIP64_SENTINEL_32 = 4294967295;
var FLAG_UTF8 = 2048;
var METHOD_STORE = 0;
var METHOD_DEFLATE = 8;
var INFLATE_CHUNK_SIZE = 16 * 1024;
var MAX_DEFLATE_RATIO = 1032;
var DEFLATE_RATIO_SLACK = 1024;
var invalid = (reason) => /* @__PURE__ */ new Error(`invalid ZIP: ${reason}`);
var u162 = (d, at) => d[at] | d[at + 1] << 8;
var u32 = (d, at) => (d[at] | d[at + 1] << 8 | d[at + 2] << 16 | d[at + 3] << 24) >>> 0;
var u64 = (d, at) => {
  const value = u32(d, at) + u32(d, at + 4) * 2 ** 32;
  if (!Number.isSafeInteger(value)) throw invalid("ZIP64 value out of range");
  return value;
};
var requireRange = (d, at, length, what) => {
  if (at < 0 || length < 0 || at + length > d.length) throw invalid(`${what} is out of bounds`);
};
var findEocd = (d) => {
  const lowest = Math.max(0, d.length - EOCD_SIZE - MAX_COMMENT_LENGTH);
  for (let at = d.length - EOCD_SIZE; at >= lowest; at--) if (u32(d, at) === SIG_EOCD) return at;
  throw invalid("end of central directory not found");
};
var readCentralDirectoryLocation = (d, rejectZip64) => {
  const eocd = findEocd(d);
  const locator = eocd - ZIP64_LOCATOR_SIZE;
  if (locator >= 0 && u32(d, locator) === SIG_ZIP64_LOCATOR) {
    if (rejectZip64) throw invalid("ZIP64 end of central directory locator is not accepted under load limits");
    const zip64Eocd = u32(d, locator + 8) + u32(d, locator + 12) * 2 ** 32;
    if (zip64Eocd + ZIP64_EOCD_MIN_SIZE <= d.length && u32(d, zip64Eocd) === SIG_ZIP64_EOCD) return {
      count: u64(d, zip64Eocd + 32),
      offset: u64(d, zip64Eocd + 48)
    };
  }
  return {
    count: u162(d, eocd + 10),
    offset: u32(d, eocd + 16)
  };
};
var usesZip64 = (sizes) => sizes.uncompressedSize === ZIP64_SENTINEL_32 || sizes.compressedSize === ZIP64_SENTINEL_32 || sizes.localHeaderOffset === ZIP64_SENTINEL_32;
var resolveZip64Sizes = (d, extraStart, extraEnd, sizes) => {
  if (!usesZip64(sizes)) return sizes;
  const needUncompressed = sizes.uncompressedSize === ZIP64_SENTINEL_32;
  const needCompressed = sizes.compressedSize === ZIP64_SENTINEL_32;
  const needOffset = sizes.localHeaderOffset === ZIP64_SENTINEL_32;
  for (let at = extraStart; at + 4 <= extraEnd; at += 4 + u162(d, at + 2)) {
    if (u162(d, at) !== ZIP64_EXTRA_ID) continue;
    const fieldEnd = at + 4 + u162(d, at + 2);
    if (fieldEnd > extraEnd) break;
    let cursor = at + 4;
    const next = () => {
      if (cursor + 8 > fieldEnd) throw invalid("ZIP64 extra field is truncated");
      const value = u64(d, cursor);
      cursor += 8;
      return value;
    };
    return {
      uncompressedSize: needUncompressed ? next() : sizes.uncompressedSize,
      compressedSize: needCompressed ? next() : sizes.compressedSize,
      localHeaderOffset: needOffset ? next() : sizes.localHeaderOffset
    };
  }
  throw invalid("ZIP64 sizes without a ZIP64 extra field");
};
var overflowError = (name2, declaredSize) => invalid(`entry "${name2}" inflates beyond its declared size of ${declaredSize} bytes`);
var corruptError = (name2, error) => {
  return invalid(`entry "${name2}" is not valid DEFLATE data: ${error instanceof Error ? error.message : String(error)}`);
};
var inflateSmallEntry = (compressed, declaredSize, name2) => {
  if (compressed.length === 0) return new Uint8Array(0);
  let out;
  try {
    out = inflateSync(compressed, { out: new Uint8Array(declaredSize + 1) });
  } catch (error) {
    if (error instanceof RangeError) throw overflowError(name2, declaredSize);
    throw corruptError(name2, error);
  }
  if (out.length > declaredSize) throw overflowError(name2, declaredSize);
  return out;
};
var inflateLargeEntry = (compressed, declaredSize, name2) => {
  const out = new Uint8Array(declaredSize);
  let overflowed = false;
  let produced = 0;
  const inflater = new Inflate((chunk) => {
    if (produced + chunk.length > declaredSize) {
      overflowed = true;
      throw overflowError(name2, declaredSize);
    }
    out.set(chunk, produced);
    produced += chunk.length;
  });
  for (let at = 0; at < compressed.length; at += INFLATE_CHUNK_SIZE) {
    const end = Math.min(at + INFLATE_CHUNK_SIZE, compressed.length);
    try {
      inflater.push(compressed.subarray(at, end), end === compressed.length);
    } catch (error) {
      if (overflowed) throw error;
      throw corruptError(name2, error);
    }
  }
  return out.subarray(0, produced);
};
var inflateEntry = (compressed, declaredSize, name2) => {
  if (declaredSize > compressed.length * MAX_DEFLATE_RATIO + DEFLATE_RATIO_SLACK) throw invalid(`entry "${name2}" declares ${declaredSize} bytes, more than ${compressed.length} compressed bytes can hold`);
  const out = compressed.length <= INFLATE_CHUNK_SIZE ? inflateSmallEntry(compressed, declaredSize, name2) : inflateLargeEntry(compressed, declaredSize, name2);
  if (out.length !== declaredSize) throw invalid(`entry "${name2}" inflates to ${out.length} bytes, not its declared ${declaredSize}`);
  return out;
};
var limitError = (subject, limit, max2) => invalid(`${subject}, over the ${limit} limit of ${max2}`);
var requireLimits = (limits) => {
  for (const [key, value] of Object.entries(limits)) if (!(value >= 0)) throw new RangeError(`load limit ${key} must be a non-negative number`);
};
var readCentralDirectory = (input, limits) => {
  const { offset, count } = readCentralDirectoryLocation(input, limits !== void 0);
  if (limits !== void 0 && count > limits.maxEntries) throw limitError(`archive lists ${count} entries`, "maxEntries", limits.maxEntries);
  const records = [];
  const seen = /* @__PURE__ */ new Set();
  let totalBytes = 0;
  let totalXmlBytes = 0;
  let cursor = offset;
  for (let i = 0; i < count; i++) {
    requireRange(input, cursor, CENTRAL_HEADER_SIZE, "central directory");
    if (u32(input, cursor) !== SIG_CENTRAL_HEADER) throw invalid("bad central directory signature");
    const flags2 = u162(input, cursor + 8);
    const method = u162(input, cursor + 10);
    const nameLength = u162(input, cursor + 28);
    const extraLength = u162(input, cursor + 30);
    const commentLength = u162(input, cursor + 32);
    const nameStart = cursor + CENTRAL_HEADER_SIZE;
    const extraStart = nameStart + nameLength;
    const recordEnd = extraStart + extraLength + commentLength;
    requireRange(input, cursor, recordEnd - cursor, "central directory");
    const name2 = strFromU8(input.subarray(nameStart, extraStart), (flags2 & FLAG_UTF8) === 0);
    const declared = {
      compressedSize: u32(input, cursor + 20),
      uncompressedSize: u32(input, cursor + 24),
      localHeaderOffset: u32(input, cursor + 42)
    };
    cursor = recordEnd;
    if (seen.has(name2)) throw invalid(`duplicate entry "${name2}"`);
    seen.add(name2);
    if (limits === void 0) {
      records.push({
        name: name2,
        method,
        ...resolveZip64Sizes(input, extraStart, extraStart + extraLength, declared)
      });
      continue;
    }
    if (usesZip64(declared)) throw invalid(`entry "${name2}" uses ZIP64 sizes, which are not accepted under load limits`);
    const size = declared.uncompressedSize;
    totalBytes += size;
    if (totalBytes > limits.maxTotalUncompressedBytes) throw limitError(`entries declare ${totalBytes} uncompressed bytes`, "maxTotalUncompressedBytes", limits.maxTotalUncompressedBytes);
    if (XML_EXTENSIONS.has(extensionOf(name2))) {
      if (size > limits.maxXmlPartBytes) throw limitError(`entry "${name2}" declares ${size} bytes`, "maxXmlPartBytes", limits.maxXmlPartBytes);
      totalXmlBytes += size;
      if (totalXmlBytes > limits.maxTotalXmlBytes) throw limitError(`XML parts declare ${totalXmlBytes} bytes`, "maxTotalXmlBytes", limits.maxTotalXmlBytes);
    }
    records.push({
      name: name2,
      method,
      ...declared
    });
  }
  return records;
};
var readZip = (input, options = {}) => {
  if (options.limits !== void 0) requireLimits(options.limits);
  const entries = [];
  for (const record of readCentralDirectory(input, options.limits)) {
    const { name: name2, method, compressedSize, uncompressedSize, localHeaderOffset } = record;
    requireRange(input, localHeaderOffset, LOCAL_HEADER_SIZE, `local header of "${name2}"`);
    if (u32(input, localHeaderOffset) !== SIG_LOCAL_HEADER) throw invalid(`bad local header signature for "${name2}"`);
    const dataStart = localHeaderOffset + LOCAL_HEADER_SIZE + u162(input, localHeaderOffset + 26) + u162(input, localHeaderOffset + 28);
    requireRange(input, dataStart, compressedSize, `data of "${name2}"`);
    const compressed = input.subarray(dataStart, dataStart + compressedSize);
    if (method === METHOD_STORE) {
      if (compressedSize !== uncompressedSize) throw invalid(`stored entry "${name2}" has mismatched sizes`);
      entries.push({
        name: name2,
        data: compressed.slice()
      });
    } else if (method === METHOD_DEFLATE) entries.push({
      name: name2,
      data: inflateEntry(compressed, uncompressedSize, name2)
    });
    else throw invalid(`entry "${name2}" uses unsupported compression method ${method}`);
  }
  return { entries };
};
var writeZip = (entries, options = {}) => {
  const defaultLevel = options.level ?? 6;
  const obj = {};
  for (const e of entries) {
    const level = shouldStore(e.name) ? 0 : defaultLevel;
    obj[e.name] = [e.data, { level }];
  }
  return zipSync(obj);
};
var partName = (raw) => {
  if (raw === "") throw new Error("part name is empty");
  if (!raw.startsWith("/")) throw new Error(`part name must start with "/": ${raw}`);
  if (raw.length > 1 && raw.endsWith("/")) throw new Error(`part name must not end with "/": ${raw}`);
  const segments = raw.slice(1).split("/");
  for (const s of segments) {
    if (s === "") throw new Error(`part name contains empty segment: ${raw}`);
    if (s === "." || s === "..") throw new Error(`part name contains "." or ".." segment: ${raw}`);
  }
  return raw;
};
var toZipPath = (name2) => name2.slice(1);
var fromZipPath = (zipPath) => partName(`/${zipPath}`);
var partNamesEqual = (a, b) => a.toLowerCase() === b.toLowerCase();
var dirname = (name2) => {
  const idx = name2.lastIndexOf("/");
  if (idx <= 0) return "/";
  return name2.slice(0, idx);
};
var basename = (name2) => {
  const idx = name2.lastIndexOf("/");
  return idx < 0 ? name2 : name2.slice(idx + 1);
};
var relsPartNameFor = (name2) => {
  const dir = dirname(name2);
  const file = basename(name2);
  return partName(`${dir === "/" ? "/_rels/" : `${dir}/_rels/`}${file}.rels`);
};
var resolveTarget = (basePart, target) => {
  if (target === "") throw new Error("relationship target is empty");
  if (target.startsWith("/")) return partName(target);
  const baseDir = basePart === "/" ? "/" : dirname(basePart);
  const stack = baseDir === "/" ? [] : baseDir.slice(1).split("/");
  for (const segment of target.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (stack.length === 0) throw new Error(`relationship target "${target}" escapes the package root`);
      stack.pop();
      continue;
    }
    stack.push(segment);
  }
  return partName(`/${stack.join("/")}`);
};
var CT_NS = NS.contentTypes;
var NAME_TYPES = qname("", "Types", CT_NS);
var NAME_DEFAULT = qname("", "Default", CT_NS);
var NAME_OVERRIDE = qname("", "Override", CT_NS);
var ATTR_EXTENSION = qname("", "Extension", "");
var ATTR_CONTENT_TYPE = qname("", "ContentType", "");
var ATTR_PART_NAME = qname("", "PartName", "");
var getAttrValueRaw = (e, local) => {
  for (const a of e.attrs) if (a.name.localName === local) return a.value;
  return null;
};
var parseContentTypes = (xml) => {
  const doc = parseXml(xml);
  if (doc.root.name.namespaceURI !== CT_NS || doc.root.name.localName !== "Types") throw new Error(`expected root <Types xmlns="${CT_NS}">, got <${doc.root.name.localName}>`);
  const defaults = [];
  const overrides = [];
  for (const child of doc.root.children) {
    if (child.kind !== "element") continue;
    if (child.name.namespaceURI !== CT_NS) continue;
    if (child.name.localName === "Default") {
      const ext = getAttrValueRaw(child, "Extension");
      const ct = getAttrValueRaw(child, "ContentType");
      if (ext === null || ct === null) throw new Error("Content_Types Default missing Extension or ContentType");
      defaults.push({
        extension: ext.toLowerCase(),
        contentType: ct
      });
    } else if (child.name.localName === "Override") {
      const pn = getAttrValueRaw(child, "PartName");
      const ct = getAttrValueRaw(child, "ContentType");
      if (pn === null || ct === null) throw new Error("Content_Types Override missing PartName or ContentType");
      overrides.push({
        partName: partName(pn),
        contentType: ct
      });
    }
  }
  return {
    defaults,
    overrides
  };
};
var serializeContentTypes = (ct) => {
  const children = [...ct.defaults.map((d) => elem(NAME_DEFAULT, { attrs: [{
    name: ATTR_EXTENSION,
    value: d.extension
  }, {
    name: ATTR_CONTENT_TYPE,
    value: d.contentType
  }] })), ...ct.overrides.map((o) => elem(NAME_OVERRIDE, { attrs: [{
    name: ATTR_PART_NAME,
    value: o.partName
  }, {
    name: ATTR_CONTENT_TYPE,
    value: o.contentType
  }] }))];
  return serializeXml({
    kind: "document",
    decl: {
      version: "1.0",
      encoding: "UTF-8",
      standalone: "yes"
    },
    prolog: [],
    root: elem(NAME_TYPES, {
      prefixDecls: /* @__PURE__ */ new Map([["", CT_NS]]),
      children
    }),
    epilog: []
  });
};
var defaultKeyOf = (name2) => {
  const file = basename(name2);
  const dot = file.lastIndexOf(".");
  return dot < 0 ? null : file.slice(dot + 1).toLowerCase();
};
var contentTypeResolver = (ct) => {
  const overrides = /* @__PURE__ */ new Map();
  for (const o of ct.overrides) {
    const key = o.partName.toLowerCase();
    if (!overrides.has(key)) overrides.set(key, o.contentType);
  }
  const defaults = /* @__PURE__ */ new Map();
  for (const d of ct.defaults) {
    const key = d.extension.toLowerCase();
    if (!defaults.has(key)) defaults.set(key, d.contentType);
  }
  return (name2) => {
    const override = overrides.get(name2.toLowerCase());
    if (override !== void 0) return override;
    const ext = defaultKeyOf(name2);
    return ext === null ? null : defaults.get(ext) ?? null;
  };
};
var lookupContentType = (ct, name2) => {
  for (const o of ct.overrides) if (partNamesEqual(o.partName, name2)) return o.contentType;
  const ext = defaultKeyOf(name2);
  if (ext === null) return null;
  for (const d of ct.defaults) if (d.extension.toLowerCase() === ext) return d.contentType;
  return null;
};
var emptyContentTypes = () => ({
  defaults: [{
    extension: "rels",
    contentType: "application/vnd.openxmlformats-package.relationships+xml"
  }, {
    extension: "xml",
    contentType: "application/xml"
  }],
  overrides: []
});
var REL_NS = NS.relationships;
var NAME_RELATIONSHIPS = qname("", "Relationships", REL_NS);
var NAME_RELATIONSHIP = qname("", "Relationship", REL_NS);
var ATTR_ID$6 = qname("", "Id", "");
var ATTR_TYPE$2 = qname("", "Type", "");
var ATTR_TARGET = qname("", "Target", "");
var ATTR_TARGET_MODE = qname("", "TargetMode", "");
var findAttr = (e, local) => {
  for (const a of e.attrs) if (a.name.localName === local) return a.value;
  return null;
};
var parseRels = (xml) => {
  const doc = parseXml(xml);
  if (doc.root.name.namespaceURI !== REL_NS || doc.root.name.localName !== "Relationships") throw new Error(`expected root <Relationships xmlns="${REL_NS}">, got <${doc.root.name.localName}>`);
  const items = [];
  for (const child of doc.root.children) {
    if (child.kind !== "element") continue;
    if (child.name.namespaceURI !== REL_NS || child.name.localName !== "Relationship") continue;
    const id2 = findAttr(child, "Id");
    const type = findAttr(child, "Type");
    const target = findAttr(child, "Target");
    if (id2 === null || type === null || target === null) throw new Error("Relationship missing Id, Type, or Target");
    const modeRaw = findAttr(child, "TargetMode");
    let targetMode = "Internal";
    if (modeRaw !== null) {
      if (modeRaw !== "Internal" && modeRaw !== "External") throw new Error(`invalid TargetMode "${modeRaw}"`);
      targetMode = modeRaw;
    }
    items.push({
      id: id2,
      type,
      target,
      targetMode
    });
  }
  return { items };
};
var serializeRels = (rels) => {
  const children = rels.items.map((r) => {
    const attrs = [
      {
        name: ATTR_ID$6,
        value: r.id
      },
      {
        name: ATTR_TYPE$2,
        value: r.type
      },
      {
        name: ATTR_TARGET,
        value: r.target
      }
    ];
    if (r.targetMode === "External") attrs.push({
      name: ATTR_TARGET_MODE,
      value: "External"
    });
    return elem(NAME_RELATIONSHIP, { attrs });
  });
  return serializeXml({
    kind: "document",
    decl: {
      version: "1.0",
      encoding: "UTF-8",
      standalone: "yes"
    },
    prolog: [],
    root: elem(NAME_RELATIONSHIPS, {
      prefixDecls: /* @__PURE__ */ new Map([["", REL_NS]]),
      children
    }),
    epilog: []
  });
};
var emptyRels = () => ({ items: [] });
function nextRelId(existing, count) {
  let max2 = 0;
  for (const id2 of existing) {
    const m2 = id2.match(/^rId(\d+)$/);
    if (m2?.[1] !== void 0) {
      const n = Number.parseInt(m2[1], 10);
      if (Number.isFinite(n) && n > max2) max2 = n;
    }
  }
  return count === void 0 ? `rId${max2 + 1}` : Array.from({ length: count }, (_, index) => `rId${max2 + index + 1}`);
}
var startsWith = (bytes, signature) => {
  if (bytes.length < signature.length) return false;
  for (let i = 0; i < signature.length; i++) if (bytes[i] !== signature[i]) return false;
  return true;
};
var decoder$1 = new TextDecoder("utf-8", { fatal: false });
var detectImageFormat = (bytes) => {
  if (startsWith(bytes, [
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10
  ])) return "png";
  if (startsWith(bytes, [
    255,
    216,
    255
  ])) return "jpeg";
  if (startsWith(bytes, [
    71,
    73,
    70,
    56
  ])) return "gif";
  if (startsWith(bytes, [66, 77])) return "bmp";
  if (startsWith(bytes, [
    73,
    73,
    42,
    0
  ])) return "tiff";
  if (startsWith(bytes, [
    77,
    77,
    0,
    42
  ])) return "tiff";
  if (bytes.length >= 12 && startsWith(bytes, [
    82,
    73,
    70,
    70
  ]) && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) return "webp";
  const head = decoder$1.decode(bytes.subarray(0, Math.min(bytes.length, 1024)));
  if (/<svg[\s>]/.test(head)) return "svg";
  return null;
};
var extensionForFormat = (format) => {
  switch (format) {
    case "jpeg":
      return "jpg";
    case "png":
      return "png";
    case "gif":
      return "gif";
    case "bmp":
      return "bmp";
    case "tiff":
      return "tiff";
    case "webp":
      return "webp";
    case "svg":
      return "svg";
  }
};
var contentTypeForFormat = (format) => {
  switch (format) {
    case "png":
      return "image/png";
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    case "tiff":
      return "image/tiff";
    case "webp":
      return "image/webp";
    case "svg":
      return "image/svg+xml";
  }
};
var TEXT_DECODER$2 = new TextDecoder();
var TEXT_ENCODER$3 = new TextEncoder();
var decode$2 = (b) => TEXT_DECODER$2.decode(b);
var encode$3 = (s) => TEXT_ENCODER$3.encode(s);
var parsedRels = /* @__PURE__ */ new WeakMap();
var readRels = (bytes) => {
  let rels = parsedRels.get(bytes);
  if (!rels) {
    rels = parseRels(decode$2(bytes));
    parsedRels.set(bytes, rels);
  }
  return { items: rels.items.map((item) => ({ ...item })) };
};
var CONTENT_TYPES_PART = "[Content_Types].xml";
var OpcPackage = class OpcPackage2 {
  /**
  * Ordered list of parts. The order is the order parts will be written to
  * the ZIP central directory on `save()`. Read-only so every change goes
  * through `addPart` / `removePart` / `retainParts`, which keep the name
  * index in sync.
  */
  get parts() {
    return this.partList;
  }
  partList;
  /** Mutable Content_Types map. Direct mutation is allowed. */
  contentTypes;
  /** Lowercased part name → first part with that name, for `getPart`. */
  partsByName = /* @__PURE__ */ new Map();
  constructor(parts, contentTypes) {
    this.partList = parts;
    this.contentTypes = contentTypes;
    this.indexParts();
  }
  indexParts() {
    this.partsByName.clear();
    for (const part of this.parts) {
      const key = part.name.toLowerCase();
      if (!this.partsByName.has(key)) this.partsByName.set(key, part);
    }
  }
  /**
  * Builds an empty package containing only the two default content-type
  * entries (xml, rels). No `.rels` or content parts yet — that's the caller's
  * job. PresentationML scaffolding will populate the typical PPTX skeleton.
  */
  static empty() {
    return new OpcPackage2([], emptyContentTypes());
  }
  /**
  * Loads a `.pptx` file from raw bytes. Parses `[Content_Types].xml`
  * eagerly; leaves part bodies as raw `Uint8Array`s for higher layers to
  * interpret.
  *
  * Throws if the archive is not a valid ZIP, if it breaks `options.limits`,
  * or if `[Content_Types].xml` is missing or malformed.
  */
  static load(bytes, options = {}) {
    const zip = readZip(bytes, options);
    let contentTypes = null;
    const parts = [];
    for (const entry of zip.entries) {
      if (entry.name === CONTENT_TYPES_PART) {
        contentTypes = parseContentTypes(decode$2(entry.data));
        continue;
      }
      if (entry.name.endsWith("/")) continue;
      const name2 = fromZipPath(entry.name);
      parts.push({
        name: name2,
        contentType: "",
        data: entry.data
      });
    }
    if (contentTypes === null) throw new Error("package is missing [Content_Types].xml");
    const resolveContentType = contentTypeResolver(contentTypes);
    for (const part of parts) {
      const ct = resolveContentType(part.name);
      if (ct === null) throw new Error(`part "${part.name}" has no content type registered in [Content_Types].xml`);
      part.contentType = ct;
    }
    return new OpcPackage2(parts, contentTypes);
  }
  /** Serialize the package to a `.pptx` byte stream. */
  save() {
    const entries = [];
    entries.push({
      name: CONTENT_TYPES_PART,
      data: encode$3(serializeContentTypes(this.contentTypes))
    });
    for (const part of this.parts) entries.push({
      name: toZipPath(part.name),
      data: part.data
    });
    return writeZip(entries);
  }
  /**
  * Looks up a part by name (case-insensitive per OPC §9.1.1.7).
  */
  getPart(name2) {
    return this.partsByName.get(name2.toLowerCase()) ?? null;
  }
  /**
  * Adds a new part. Throws if a part with the same name (case-insensitive)
  * already exists. The caller is responsible for ensuring the content type
  * is resolvable — either by extension default or by a registered override.
  */
  addPart(name2, contentType, data) {
    if (this.getPart(name2) !== null) throw new Error(`part "${name2}" already exists`);
    const part = {
      name: name2,
      contentType,
      data
    };
    this.partList.push(part);
    this.partsByName.set(name2.toLowerCase(), part);
    if (lookupContentType(this.contentTypes, name2) !== contentType) this.contentTypes.overrides.push({
      partName: name2,
      contentType
    });
    return part;
  }
  /**
  * Removes a part by name. Returns true if a part was removed; false if no
  * part with that name was present. Also drops any matching `Override`
  * entry from Content_Types; defaults are left untouched.
  */
  removePart(name2) {
    let removed = false;
    for (let i = this.partList.length - 1; i >= 0; i--) {
      const p = this.partList[i];
      if (p && partNamesEqual(p.name, name2)) {
        this.partList.splice(i, 1);
        removed = true;
      }
    }
    if (removed) {
      this.partsByName.delete(name2.toLowerCase());
      this.contentTypes.overrides = this.contentTypes.overrides.filter((o) => !partNamesEqual(o.partName, name2));
    }
    return removed;
  }
  /**
  * Keeps only the parts `keep` accepts and drops the `Override` entries of
  * the removed ones, in one pass (`removePart` per part would be O(n²)).
  * Returns the removed part names in package order.
  */
  retainParts(keep) {
    const removed = [];
    let kept = 0;
    for (const part of this.partList) if (keep(part)) this.partList[kept++] = part;
    else removed.push(part.name);
    this.partList.length = kept;
    if (removed.length > 0) {
      this.indexParts();
      const gone = new Set(removed.map((name2) => name2.toLowerCase()));
      this.contentTypes.overrides = this.contentTypes.overrides.filter((o) => !gone.has(o.partName.toLowerCase()));
    }
    return removed;
  }
  /**
  * Reads (or parses, lazily) the relationships for the given part. Returns
  * `null` if the part has no sibling `.rels` part — this is normal for
  * content parts with no outgoing relationships.
  *
  * The returned `Relationships` is a fresh snapshot. Mutate it as needed,
  * then call `setRels(forPart, rels)` to persist the change back into the
  * package.
  */
  getRels(forPart) {
    const relsName = relsPartNameFor(forPart);
    const part = this.getPart(relsName);
    if (part === null) return null;
    return readRels(part.data);
  }
  /**
  * Writes relationships for the given part. Creates the sibling `.rels`
  * part if it didn't exist; replaces its bytes if it did. The relationships
  * part is given the standard relationships content type via the `rels`
  * extension default.
  */
  setRels(forPart, rels) {
    const relsName = relsPartNameFor(forPart);
    const bytes = encode$3(serializeRels(rels));
    const existing = this.getPart(relsName);
    if (existing !== null) {
      existing.data = bytes;
      return;
    }
    this.addPart(relsName, "application/vnd.openxmlformats-package.relationships+xml", bytes);
  }
  /**
  * Convenience: read the package-root relationships (`/_rels/.rels`).
  * These point at the top-level parts — typically the presentation.xml,
  * core properties, and extended properties.
  */
  rootRels() {
    const part = this.getPart(partName("/_rels/.rels"));
    if (part === null) return null;
    return readRels(part.data);
  }
  /** Convenience: write package-root relationships. */
  setRootRels(rels) {
    const name2 = partName("/_rels/.rels");
    const bytes = encode$3(serializeRels(rels));
    const existing = this.getPart(name2);
    if (existing !== null) {
      existing.data = bytes;
      return;
    }
    this.addPart(name2, "application/vnd.openxmlformats-package.relationships+xml", bytes);
  }
};
var SLIDE_SIZE = {
  "16:9": {
    cx: 12192e3,
    cy: 6858e3,
    type: "screen16x9"
  },
  "4:3": {
    cx: 9144e3,
    cy: 6858e3,
    type: "screen4x3"
  }
};
var RELS_CONTENT_TYPE = "application/vnd.openxmlformats-package.relationships+xml";
var PRESENTATION_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml";
var PRES_PROPS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presProps+xml";
var VIEW_PROPS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml";
var SLIDE_MASTER_CONTENT_TYPE$1 = "application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml";
var SLIDE_LAYOUT_CONTENT_TYPE$1 = "application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml";
var THEME_CONTENT_TYPE$3 = "application/vnd.openxmlformats-officedocument.theme+xml";
var TABLE_STYLES_CONTENT_TYPE$1 = "application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml";
var CORE_PROPS_CONTENT_TYPE$1 = "application/vnd.openxmlformats-package.core-properties+xml";
var EXTENDED_PROPS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.extended-properties+xml";
var XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n';
var RT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
var RT_PACKAGE = "http://schemas.openxmlformats.org/package/2006/relationships";
var DEFAULT_THEME_XML = `${XML_DECL}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Default Theme"><a:themeElements><a:clrScheme name="Default"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F497D"/></a:dk2><a:lt2><a:srgbClr val="EEECE1"/></a:lt2><a:accent1><a:srgbClr val="4F81BD"/></a:accent1><a:accent2><a:srgbClr val="C0504D"/></a:accent2><a:accent3><a:srgbClr val="9BBB59"/></a:accent3><a:accent4><a:srgbClr val="8064A2"/></a:accent4><a:accent5><a:srgbClr val="4BACC6"/></a:accent5><a:accent6><a:srgbClr val="F79646"/></a:accent6><a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink></a:clrScheme><a:fontScheme name="Default"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/><a:font script="Jpan" typeface="\u6E38\u30B4\u30B7\u30C3\u30AF Light"/><a:font script="Hang" typeface="\uB9D1\uC740 \uACE0\uB515"/><a:font script="Hans" typeface="\u7B49\u7EBF Light"/><a:font script="Hant" typeface="\u65B0\u7D30\u660E\u9AD4"/><a:font script="Arab" typeface="Times New Roman"/><a:font script="Hebr" typeface="Times New Roman"/><a:font script="Thai" typeface="Angsana New"/><a:font script="Ethi" typeface="Nyala"/><a:font script="Beng" typeface="Vrinda"/><a:font script="Gujr" typeface="Shruti"/><a:font script="Khmr" typeface="MoolBoran"/><a:font script="Knda" typeface="Tunga"/><a:font script="Guru" typeface="Raavi"/><a:font script="Cans" typeface="Euphemia"/><a:font script="Cher" typeface="Plantagenet Cherokee"/><a:font script="Yiii" typeface="Microsoft Yi Baiti"/><a:font script="Tibt" typeface="Microsoft Himalaya"/><a:font script="Thaa" typeface="MV Boli"/><a:font script="Deva" typeface="Mangal"/><a:font script="Telu" typeface="Gautami"/><a:font script="Taml" typeface="Latha"/><a:font script="Syrc" typeface="Estrangelo Edessa"/><a:font script="Orya" typeface="Kalinga"/><a:font script="Mlym" typeface="Kartika"/><a:font script="Laoo" typeface="DokChampa"/><a:font script="Sinh" typeface="Iskoola Pota"/><a:font script="Mong" typeface="Mongolian Baiti"/><a:font script="Viet" typeface="Times New Roman"/><a:font script="Uigh" typeface="Microsoft Uighur"/><a:font script="Geor" typeface="Sylfaen"/><a:font script="Armn" typeface="Arial"/><a:font script="Bugi" typeface="Leelawadee UI"/><a:font script="Bopo" typeface="Microsoft JhengHei"/><a:font script="Java" typeface="Javanese Text"/><a:font script="Lisu" typeface="Segoe UI"/><a:font script="Mymr" typeface="Myanmar Text"/><a:font script="Nkoo" typeface="Ebrima"/><a:font script="Olck" typeface="Nirmala UI"/><a:font script="Osma" typeface="Ebrima"/><a:font script="Phag" typeface="Phagspa"/><a:font script="Syrn" typeface="Estrangelo Edessa"/><a:font script="Syrj" typeface="Estrangelo Edessa"/><a:font script="Syre" typeface="Estrangelo Edessa"/><a:font script="Sora" typeface="Nirmala UI"/><a:font script="Tale" typeface="Microsoft Tai Le"/><a:font script="Talu" typeface="Microsoft New Tai Lue"/><a:font script="Tfng" typeface="Ebrima"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/><a:font script="Jpan" typeface="\u6E38\u30B4\u30B7\u30C3\u30AF"/><a:font script="Hang" typeface="\uB9D1\uC740 \uACE0\uB515"/><a:font script="Hans" typeface="\u7B49\u7EBF"/><a:font script="Hant" typeface="\u65B0\u7D30\u660E\u9AD4"/><a:font script="Arab" typeface="Arial"/><a:font script="Hebr" typeface="Arial"/><a:font script="Thai" typeface="Cordia New"/><a:font script="Ethi" typeface="Nyala"/><a:font script="Beng" typeface="Vrinda"/><a:font script="Gujr" typeface="Shruti"/><a:font script="Khmr" typeface="DaunPenh"/><a:font script="Knda" typeface="Tunga"/><a:font script="Guru" typeface="Raavi"/><a:font script="Cans" typeface="Euphemia"/><a:font script="Cher" typeface="Plantagenet Cherokee"/><a:font script="Yiii" typeface="Microsoft Yi Baiti"/><a:font script="Tibt" typeface="Microsoft Himalaya"/><a:font script="Thaa" typeface="MV Boli"/><a:font script="Deva" typeface="Mangal"/><a:font script="Telu" typeface="Gautami"/><a:font script="Taml" typeface="Latha"/><a:font script="Syrc" typeface="Estrangelo Edessa"/><a:font script="Orya" typeface="Kalinga"/><a:font script="Mlym" typeface="Kartika"/><a:font script="Laoo" typeface="DokChampa"/><a:font script="Sinh" typeface="Iskoola Pota"/><a:font script="Mong" typeface="Mongolian Baiti"/><a:font script="Viet" typeface="Arial"/><a:font script="Uigh" typeface="Microsoft Uighur"/><a:font script="Geor" typeface="Sylfaen"/><a:font script="Armn" typeface="Arial"/><a:font script="Bugi" typeface="Leelawadee UI"/><a:font script="Bopo" typeface="Microsoft JhengHei"/><a:font script="Java" typeface="Javanese Text"/><a:font script="Lisu" typeface="Segoe UI"/><a:font script="Mymr" typeface="Myanmar Text"/><a:font script="Nkoo" typeface="Ebrima"/><a:font script="Olck" typeface="Nirmala UI"/><a:font script="Osma" typeface="Ebrima"/><a:font script="Phag" typeface="Phagspa"/><a:font script="Syrn" typeface="Estrangelo Edessa"/><a:font script="Syrj" typeface="Estrangelo Edessa"/><a:font script="Syre" typeface="Estrangelo Edessa"/><a:font script="Sora" typeface="Nirmala UI"/><a:font script="Tale" typeface="Microsoft Tai Le"/><a:font script="Talu" typeface="Microsoft New Tai Lue"/><a:font script="Tfng" typeface="Ebrima"/></a:minorFont></a:fontScheme><a:fmtScheme name="Default"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="50000"/><a:satMod val="300000"/></a:schemeClr></a:gs><a:gs pos="35000"><a:schemeClr val="phClr"><a:tint val="37000"/><a:satMod val="300000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:tint val="15000"/><a:satMod val="350000"/></a:schemeClr></a:gs></a:gsLst><a:lin ang="16200000" scaled="1"/></a:gradFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="100000"/><a:shade val="100000"/><a:satMod val="130000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:tint val="50000"/><a:shade val="100000"/><a:satMod val="350000"/></a:schemeClr></a:gs></a:gsLst><a:lin ang="16200000" scaled="0"/></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"><a:shade val="95000"/><a:satMod val="105000"/></a:schemeClr></a:solidFill><a:prstDash val="solid"/></a:ln><a:ln w="25400" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln><a:ln w="38100" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst><a:outerShdw blurRad="40000" dist="20000" dir="5400000" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="38000"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad="40000" dist="23000" dir="5400000" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="35000"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad="40000" dist="23000" dir="5400000" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="35000"/></a:srgbClr></a:outerShdw></a:effectLst><a:scene3d><a:camera prst="orthographicFront"><a:rot lat="0" lon="0" rev="0"/></a:camera><a:lightRig rig="threePt" dir="t"><a:rot lat="0" lon="0" rev="1200000"/></a:lightRig></a:scene3d><a:sp3d><a:bevelT w="63500" h="25400"/></a:sp3d></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="40000"/><a:satMod val="350000"/></a:schemeClr></a:gs><a:gs pos="40000"><a:schemeClr val="phClr"><a:tint val="45000"/><a:shade val="99000"/><a:satMod val="350000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:shade val="20000"/><a:satMod val="255000"/></a:schemeClr></a:gs></a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="-80000" r="50000" b="180000"/></a:path></a:gradFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="80000"/><a:satMod val="300000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:shade val="30000"/><a:satMod val="200000"/></a:schemeClr></a:gs></a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
var SLIDE_MASTER_XML = `${XML_DECL}<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="274638"/><a:ext cx="8229600" cy="1143000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master title style</a:t></a:r><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Text Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="1600200"/><a:ext cx="8229600" cy="4525963"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"><a:normAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master text styles</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/><p:sldLayoutId id="2147483650" r:id="rId2"/><p:sldLayoutId id="2147483651" r:id="rId3"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="ctr" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="0"/></a:spcBef><a:buNone/><a:defRPr sz="4400" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/><a:ea typeface="+mj-ea"/><a:cs typeface="+mj-cs"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr marL="342900" indent="-342900" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="20000"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="\u2022"/><a:defRPr sz="3200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr><a:lvl2pPr marL="742950" indent="-285750" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="20000"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="\u2013"/><a:defRPr sz="2800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl2pPr><a:lvl3pPr marL="1143000" indent="-228600" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="20000"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="\u2022"/><a:defRPr sz="2400" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl3pPr><a:lvl4pPr marL="1600200" indent="-228600" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="20000"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="\u2013"/><a:defRPr sz="2000" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl4pPr><a:lvl5pPr marL="2057400" indent="-228600" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:spcBef><a:spcPct val="20000"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="\xBB"/><a:defRPr sz="2000" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl5pPr></p:bodyStyle><p:otherStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr><a:lvl1pPr marL="0" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`;
var LAYOUT_BLANK_XML = `${XML_DECL}<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
var LAYOUT_TITLE_XML = `${XML_DECL}<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="title" preserve="1"><p:cSld name="Title Slide"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="ctrTitle"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="2130425"/><a:ext cx="7772400" cy="1470025"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master title style</a:t></a:r><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Subtitle 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="subTitle" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="1371600" y="3886200"/><a:ext cx="6400800" cy="1752600"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master subtitle style</a:t></a:r><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
var LAYOUT_OBJ_XML = `${XML_DECL}<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="obj" preserve="1"><p:cSld name="Title and Content"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master title style</a:t></a:r><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Content Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US" smtClean="0"/><a:t>Click to edit Master text styles</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
var buildPresentationXml = (size) => `${XML_DECL}<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldSz cx="${size.cx}" cy="${size.cy}" type="${size.type}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
var PRES_PROPS_XML = `${XML_DECL}<p:presentationPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>`;
var VIEW_PROPS_XML = `${XML_DECL}<p:viewPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>`;
var TABLE_STYLES_XML = `${XML_DECL}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`;
var CORE_PROPS_XML = `${XML_DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title></dc:title><dc:creator>@office-kit/pptx</dc:creator><cp:lastModifiedBy>@office-kit/pptx</cp:lastModifiedBy></cp:coreProperties>`;
var EXTENDED_PROPS_XML = `${XML_DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>@office-kit/pptx</Application></Properties>`;
var ROOT_RELS_XML = `${XML_DECL}<Relationships xmlns="${RT_PACKAGE}"><Relationship Id="rId1" Type="${RT}/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="${RT_PACKAGE}/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${RT}/extended-properties" Target="docProps/app.xml"/></Relationships>`;
var PRES_RELS_XML = `${XML_DECL}<Relationships xmlns="${RT_PACKAGE}"><Relationship Id="rId1" Type="${RT}/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="${RT}/theme" Target="theme/theme1.xml"/><Relationship Id="rId3" Type="${RT}/presProps" Target="presProps.xml"/><Relationship Id="rId4" Type="${RT}/viewProps" Target="viewProps.xml"/><Relationship Id="rId5" Type="${RT}/tableStyles" Target="tableStyles.xml"/></Relationships>`;
var MASTER_RELS_XML = `${XML_DECL}<Relationships xmlns="${RT_PACKAGE}"><Relationship Id="rId1" Type="${RT}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="${RT}/slideLayout" Target="../slideLayouts/slideLayout2.xml"/><Relationship Id="rId3" Type="${RT}/slideLayout" Target="../slideLayouts/slideLayout3.xml"/><Relationship Id="rId4" Type="${RT}/theme" Target="../theme/theme1.xml"/></Relationships>`;
var LAYOUT_RELS_XML = `${XML_DECL}<Relationships xmlns="${RT_PACKAGE}"><Relationship Id="rId1" Type="${RT}/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
var TEXT_ENCODER$2 = new TextEncoder();
var encode$2 = (s) => TEXT_ENCODER$2.encode(s);
var buildBlankDeck = (aspect) => {
  const pkg = OpcPackage.empty();
  const size = SLIDE_SIZE[aspect];
  const add = (name2, contentType, xml) => {
    pkg.addPart(partName(name2), contentType, encode$2(xml));
  };
  const addRels = (name2, xml) => {
    pkg.addPart(partName(name2), RELS_CONTENT_TYPE, encode$2(xml));
  };
  add("/ppt/presentation.xml", PRESENTATION_CONTENT_TYPE, buildPresentationXml(size));
  add("/ppt/presProps.xml", PRES_PROPS_CONTENT_TYPE, PRES_PROPS_XML);
  add("/ppt/viewProps.xml", VIEW_PROPS_CONTENT_TYPE, VIEW_PROPS_XML);
  add("/ppt/theme/theme1.xml", THEME_CONTENT_TYPE$3, DEFAULT_THEME_XML);
  add("/ppt/tableStyles.xml", TABLE_STYLES_CONTENT_TYPE$1, TABLE_STYLES_XML);
  add("/ppt/slideMasters/slideMaster1.xml", SLIDE_MASTER_CONTENT_TYPE$1, SLIDE_MASTER_XML);
  add("/ppt/slideLayouts/slideLayout1.xml", SLIDE_LAYOUT_CONTENT_TYPE$1, LAYOUT_BLANK_XML);
  add("/ppt/slideLayouts/slideLayout2.xml", SLIDE_LAYOUT_CONTENT_TYPE$1, LAYOUT_TITLE_XML);
  add("/ppt/slideLayouts/slideLayout3.xml", SLIDE_LAYOUT_CONTENT_TYPE$1, LAYOUT_OBJ_XML);
  add("/docProps/core.xml", CORE_PROPS_CONTENT_TYPE$1, CORE_PROPS_XML);
  add("/docProps/app.xml", EXTENDED_PROPS_CONTENT_TYPE, EXTENDED_PROPS_XML);
  addRels("/_rels/.rels", ROOT_RELS_XML);
  addRels("/ppt/_rels/presentation.xml.rels", PRES_RELS_XML);
  addRels("/ppt/slideMasters/_rels/slideMaster1.xml.rels", MASTER_RELS_XML);
  addRels("/ppt/slideLayouts/_rels/slideLayout1.xml.rels", LAYOUT_RELS_XML);
  addRels("/ppt/slideLayouts/_rels/slideLayout2.xml.rels", LAYOUT_RELS_XML);
  addRels("/ppt/slideLayouts/_rels/slideLayout3.xml.rels", LAYOUT_RELS_XML);
  return pkg;
};
var INTERNAL_PACKAGE = Symbol.for("@office-kit/pptx.package");
var SLIDE_PART_NAME = Symbol.for("@office-kit/pptx.slide.partName");
var SLIDE_DOCUMENT = Symbol.for("@office-kit/pptx.slide.document");
var SLIDE_PART = Symbol.for("@office-kit/pptx.slide.part");
var SLIDE_SHAPES = Symbol.for("@office-kit/pptx.slide.shapes");
var SHAPE_SLIDE = Symbol.for("@office-kit/pptx.shape.slide");
var SHAPE_ELEMENT = Symbol.for("@office-kit/pptx.shape.element");
var SHAPE_SNAPSHOT = Symbol.for("@office-kit/pptx.shape.snapshot");
var LAYOUT_PART_NAME = Symbol.for("@office-kit/pptx.layout.partName");
var LAYOUT_PART = Symbol.for("@office-kit/pptx.layout.part");
var LAYOUT_DOCUMENT = Symbol.for("@office-kit/pptx.layout.document");
var COMMENT_PARENT = Symbol.for("@office-kit/pptx.comment.parent");
var COMMENT_SLIDE = Symbol.for("@office-kit/pptx.comment.slide");
var COMMENT_SNAPSHOT = Symbol.for("@office-kit/pptx.comment.snapshot");
var COMMENT_MODERN = Symbol.for("@office-kit/pptx.comment.modern");
var CELL_TABLE = Symbol.for("@office-kit/pptx.cell.table");
var CELL_ELEMENT = Symbol.for("@office-kit/pptx.cell.element");
var CELL_ROW = Symbol.for("@office-kit/pptx.cell.row");
var CELL_COL = Symbol.for("@office-kit/pptx.cell.col");
var createPresentation = (options = {}) => {
  const pkg = buildBlankDeck(options.size ?? "16:9");
  return {
    [INTERNAL_PACKAGE]: pkg,
    _slidesCache: null
  };
};
var savePresentation = (pres) => {
  return Promise.resolve(pres[INTERNAL_PACKAGE].save());
};
var TEXT_DECODER$1 = new TextDecoder();
var TEXT_ENCODER$1 = new TextEncoder();
var decode$1 = (b) => TEXT_DECODER$1.decode(b);
var encode$1 = (s) => TEXT_ENCODER$1.encode(s);
var SLIDE_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.slide+xml";
var PRES_PART_NAME = partName("/ppt/presentation.xml");
var NAME_PRESENTATION = qname("p", "presentation", NS.pml);
var NAME_SLD_MASTER_ID_LST = qname("p", "sldMasterIdLst", NS.pml);
var NAME_SLD_ID_LST$1 = qname("p", "sldIdLst", NS.pml);
var NAME_SLD_ID$1 = qname("p", "sldId", NS.pml);
var NAME_CSLD = qname("p", "cSld", NS.pml);
var NAME_SP_TREE = qname("p", "spTree", NS.pml);
var ATTR_ID$5 = qname("", "id", "");
var ATTR_R_ID$1 = qname("r", "id", NS.officeDocRels);
var SLD_ID_MAX = 2147482623;
var commitSlideData = (slide) => {
  const xml = serializeXml(slide[SLIDE_DOCUMENT]);
  const part = slide[INTERNAL_PACKAGE].getPart(slide[SLIDE_PART_NAME]);
  if (!part) throw new Error(`slide part missing: ${slide[SLIDE_PART_NAME]}`);
  part.data = encode$1(xml);
};
var refreshSlideData = (slide) => {
  const fresh = readSlidePart(slide[SLIDE_DOCUMENT].root);
  slide[SLIDE_PART] = fresh;
  const shapes = slide[SLIDE_SHAPES];
  for (let i = 0; i < shapes.length; i++) {
    const next = fresh.shapes[i];
    const existing = shapes[i];
    if (!next || !existing) continue;
    existing[SHAPE_ELEMENT] = next.element;
    existing[SHAPE_SNAPSHOT] = next;
  }
};
var rebuildShapesFromDocument = (slide) => {
  const fresh = readSlidePart(slide[SLIDE_DOCUMENT].root);
  slide[SLIDE_PART] = fresh;
  const shapes = [];
  for (const snap of fresh.shapes) shapes.push({
    [SHAPE_SLIDE]: slide,
    [SHAPE_ELEMENT]: snap.element,
    [SHAPE_SNAPSHOT]: snap
  });
  slide[SLIDE_SHAPES] = shapes;
};
var NAME_TX_BODY$4 = qname("p", "txBody", NS.pml);
var requireSpPr = (shape) => {
  const kind = shape[SHAPE_SNAPSHOT].kind;
  if (kind !== "shape" && kind !== "picture" && kind !== "connector") throw new Error(`fill/stroke is not supported on ${kind} shapes`);
  const spPrName = qname("p", "spPr", NS.pml);
  const el = shape[SHAPE_ELEMENT];
  let spPr = firstChildElement(el, spPrName);
  if (spPr === null) {
    spPr = {
      kind: "element",
      name: spPrName,
      attrs: [],
      prefixDecls: /* @__PURE__ */ new Map(),
      children: []
    };
    el.children.push(spPr);
  }
  return spPr;
};
var requireTxBody = (shape) => {
  if (shape[SHAPE_SNAPSHOT].kind !== "shape") throw new Error(`text operations require a shape kind; ${shape[SHAPE_SNAPSHOT].kind} is not text-bearing`);
  const txBody = firstChildElement(shape[SHAPE_ELEMENT], NAME_TX_BODY$4);
  if (txBody === null) throw new Error(`shape "${shape[SHAPE_SNAPSHOT].name}" has no <p:txBody>`);
  return txBody;
};
var NAME_BODY_PR = qname("a", "bodyPr", NS.dml);
var NAME_LST_STYLE = qname("a", "lstStyle", NS.dml);
var NAME_A_P$1 = qname("a", "p", NS.dml);
var createTxBody = () => elem(NAME_TX_BODY$4, { children: [
  elem(NAME_BODY_PR),
  elem(NAME_LST_STYLE),
  elem(NAME_A_P$1)
] });
var ensureTxBody = (shape) => {
  if (shape[SHAPE_SNAPSHOT].kind !== "shape") throw new Error(`text operations require a shape kind; ${shape[SHAPE_SNAPSHOT].kind} is not text-bearing`);
  const existing = firstChildElement(shape[SHAPE_ELEMENT], NAME_TX_BODY$4);
  if (existing !== null) return existing;
  const txBody = createTxBody();
  shape[SHAPE_ELEMENT].children.push(txBody);
  return txBody;
};
var commitAndRefresh = (shape) => {
  commitSlideData(shape[SHAPE_SLIDE]);
  refreshSlideData(shape[SHAPE_SLIDE]);
};
var LINK_REL_TYPES = /* @__PURE__ */ new Set([REL_TYPES.hyperlink, REL_TYPES.slide]);
var requireSpTree = (slide) => {
  const cSld = firstChildElement(slide[SLIDE_DOCUMENT].root, NAME_CSLD);
  if (!cSld) throw new Error("slide has no <p:cSld>");
  const spTree = firstChildElement(cSld, NAME_SP_TREE);
  if (!spTree) throw new Error("slide has no <p:spTree>");
  return spTree;
};
var nextShapeIdInTree = (spTree) => {
  let maxId = 0;
  const walk = (el) => {
    if (el.name.namespaceURI === NS.pml && el.name.localName === "cNvPr") {
      const id2 = Number(getAttrValue(el, qname("", "id", "")));
      if (id2 > maxId) maxId = id2;
    }
    for (const child of el.children) if (child.kind === "element") walk(child);
  };
  walk(spTree);
  return Math.max(maxId, 1) + 1;
};
var nextShapeId = (slide) => nextShapeIdInTree(requireSpTree(slide));
var appendAndReturnNewShape = (slide, child) => {
  requireSpTree(slide).children.push(child);
  commitSlideData(slide);
  const previousLength = slide[SLIDE_SHAPES].length;
  rebuildShapesFromDocument(slide);
  const created = slide[SLIDE_SHAPES][previousLength];
  if (!created) throw new Error("appendShape: post-condition failed");
  return created;
};
var setOpcDefault = (pkg, extension, contentType) => {
  if (!pkg.contentTypes.defaults.some((d) => d.extension.toLowerCase() === extension)) pkg.contentTypes.defaults.push({
    extension,
    contentType
  });
};
var NAME_TIMING$1 = qname("p", "timing", NS.pml);
var NAME_TN_LST = qname("p", "tnLst", NS.pml);
var NAME_PAR$1 = qname("p", "par", NS.pml);
var NAME_C_TN$3 = qname("p", "cTn", NS.pml);
var NAME_CHILD_TN_LST$4 = qname("p", "childTnLst", NS.pml);
var NAME_EXT_LST$3 = qname("p", "extLst", NS.pml);
var ATTR_ID$4 = qname("", "id", "");
var NAME_TIMING = qname("p", "timing", NS.pml);
var NAME_BLD_LST$1 = qname("p", "bldLst", NS.pml);
var NAME_ST_COND_LST$2 = qname("p", "stCondLst", NS.pml);
var NAME_COND$2 = qname("p", "cond", NS.pml);
var NAME_C_TN$2 = qname("p", "cTn", NS.pml);
var NAME_CHILD_TN_LST$3 = qname("p", "childTnLst", NS.pml);
var NAME_ATTR_NAME_LST = qname("p", "attrNameLst", NS.pml);
var NAME_ATTR_NAME = qname("p", "attrName", NS.pml);
var NAME_TGT_EL$1 = qname("p", "tgtEl", NS.pml);
var NAME_SP_TGT$1 = qname("p", "spTgt", NS.pml);
var NAME_TX_EL = qname("p", "txEl", NS.pml);
var NAME_P_RG = qname("p", "pRg", NS.pml);
var ATTR_ID$3 = qname("", "id", "");
var ATTR_DUR = qname("", "dur", "");
var ATTR_DELAY$2 = qname("", "delay", "");
var ATTR_EVT$1 = qname("", "evt", "");
var ATTR_NODE_TYPE$2 = qname("", "nodeType", "");
var ATTR_PRESET_ID = qname("", "presetID", "");
var ATTR_PRESET_CLASS = qname("", "presetClass", "");
var ATTR_PRESET_SUBTYPE = qname("", "presetSubtype", "");
var ATTR_GRP_ID$2 = qname("", "grpId", "");
var ATTR_SPID$2 = qname("", "spid", "");
var ATTR_BUILD = qname("", "build", "");
var ATTR_BLD_LVL = qname("", "bldLvl", "");
var ATTR_ST$1 = qname("", "st", "");
var ATTR_END$1 = qname("", "end", "");
var ATTR_FILL$2 = qname("", "fill", "");
var PRESET_EFFECTS = (() => {
  const out = /* @__PURE__ */ new Map();
  for (const entry of ANIMATION_PRESET_ENTRIES) {
    const value = {
      effect: entry.effect,
      options: entry.options
    };
    out.set(`${entry.presetClass}:${entry.presetId}:${entry.presetSubtype}`, value);
    if (entry.optionless) out.set(`${entry.presetClass}:${entry.presetId}:-`, value);
  }
  return out;
})();
var name$1 = (local) => qname("a", local, NS.dml);
var is$1 = (node, local) => node.name.namespaceURI === NS.dml && node.name.localName === local;
var copy = (node) => structuredClone(node);
var run = (value, properties) => elem(name$1("r"), { children: [...properties ? [copy(properties)] : [], elem(name$1("t"), { children: [text(value)] })] });
var textFragment = (source, value, materializeField = false) => {
  const result = copy(source);
  if (materializeField) {
    result.name = name$1("r");
    result.attrs = result.attrs.filter((attr2) => attr2.name.namespaceURI !== "" || !["id", "type"].includes(attr2.name.localName));
    result.children = result.children.filter((child) => child.kind !== "element" || !is$1(child, "pPr"));
  }
  const t = firstChildElement(result, name$1("t"));
  if (t) t.children = [text(value)];
  return result;
};
var isCased = (value) => value.toLowerCase() !== value.toUpperCase();
var casePointModes = (source, mode) => {
  const points = Array.from(source);
  const pointModes = points.map(() => mode);
  if (mode === "sentence") {
    let capitalize = true;
    points.forEach((point, index) => {
      if (isCased(point)) {
        pointModes[index] = capitalize ? "upper" : "lower";
        capitalize = false;
      }
      if (point === "." || point === "?" || point === "!" || point === "\n") capitalize = true;
    });
  } else if (mode === "title") {
    const segmenter = new Intl.Segmenter(void 0, { granularity: "word" });
    let pointIndex = 0;
    for (const { segment, isWordLike } of segmenter.segment(source)) {
      const segmentPoints = Array.from(segment);
      if (isWordLike) {
        const first = segmentPoints.findIndex(isCased);
        segmentPoints.forEach((point, index) => {
          if (isCased(point)) pointModes[pointIndex + index] = index === first ? "upper" : "lower";
        });
      }
      pointIndex += segmentPoints.length;
    }
  }
  return pointModes;
};
var contextualCasePoints = (source, mode) => {
  const points = Array.from(source);
  const lowered = source.toLowerCase();
  const lowerLengths = points.map((point) => point.toLowerCase().length);
  if (lowerLengths.reduce((sum, length) => sum + length, 0) !== lowered.length) throw new Error("Unicode case mapping cannot be partitioned safely");
  const modes = casePointModes(source, mode);
  const result = [];
  let lowerOffset = 0;
  points.forEach((point, index) => {
    const length = lowerLengths[index];
    result.push(modes[index] === "upper" ? point.toUpperCase() : lowered.slice(lowerOffset, lowerOffset + length));
    lowerOffset += length;
  });
  return result;
};
var toggleCasePoints = (source) => {
  const points = Array.from(source);
  const lowered = source.toLowerCase();
  const lowerLengths = points.map((point) => point.toLowerCase().length);
  if (lowerLengths.reduce((sum, length) => sum + length, 0) !== lowered.length) throw new Error("Unicode case mapping cannot be partitioned safely");
  const result = [];
  let lowerOffset = 0;
  points.forEach((point, index) => {
    const length = lowerLengths[index];
    result.push(isCased(point) && point === point.toUpperCase() ? lowered.slice(lowerOffset, lowerOffset + length) : isCased(point) ? point.toUpperCase() : lowered.slice(lowerOffset, lowerOffset + length));
    lowerOffset += length;
  });
  return result;
};
var transformCaseText = (value, mode) => {
  if (mode === "lower") return value.toLowerCase();
  if (mode === "upper") return value.toUpperCase();
  if (mode === "toggle") return toggleCasePoints(value).join("");
  return contextualCasePoints(value, mode).join("");
};
var caseBoundaryMap = (source, transformed, mode) => {
  const points = Array.from(source);
  const lengths = mode === "lower" || mode === "sentence" || mode === "title" ? contextualCasePoints(source, mode).map((point) => point.length) : mode === "toggle" ? toggleCasePoints(source).map((point) => point.length) : points.map((point) => transformCaseText(point, mode).length);
  if (lengths.reduce((sum, length) => sum + length, 0) !== transformed.length) throw new Error("Unicode case mapping cannot be partitioned safely");
  const boundaries = [0];
  for (const length of lengths) boundaries.push(boundaries.at(-1) + length);
  return boundaries;
};
function transformTextBodyCase(txBody, mode, range) {
  if (![
    "sentence",
    "lower",
    "upper",
    "title",
    "toggle"
  ].includes(mode)) throw new RangeError(`text case must be one of sentence, lower, upper, title, toggle`);
  const before = textBodyText(txBody);
  const target = range ?? {
    start: 0,
    end: before.length
  };
  validateTextRange(before, target, "setText");
  const selected = before.slice(target.start, target.end);
  const transformed = transformCaseText(selected, mode);
  if (selected === transformed) return;
  const boundaries = caseBoundaryMap(selected, transformed, mode);
  const utf16ToPoint = Array.from({ length: selected.length + 1 });
  let point = 0;
  for (let index = 0; index < selected.length; ) {
    utf16ToPoint[index] = point;
    const width = selected.codePointAt(index) > 65535 ? 2 : 1;
    if (width === 2) utf16ToPoint[index + 1] = point;
    index += width;
    point++;
  }
  utf16ToPoint[selected.length] = point;
  const toOutputOffset = (offset2) => boundaries[utf16ToPoint[offset2]] ?? transformed.length;
  let offset = 0;
  for (const paragraph of paragraphsOf$1(txBody)) {
    for (const child of paragraph.children) {
      if (child.kind !== "element" || child.name.namespaceURI !== NS.dml || !["r", "fld"].includes(child.name.localName)) {
        if (child.kind === "element" && is$1(child, "br")) offset++;
        continue;
      }
      const t = firstChildElement(child, name$1("t"));
      if (!t) continue;
      const content2 = textContent(t);
      const nodeStart = offset;
      const nodeEnd = nodeStart + content2.length;
      const from = Math.max(target.start, nodeStart);
      const to = Math.min(target.end, nodeEnd);
      if (from < to) {
        const transformedFrom = toOutputOffset(from - target.start);
        const transformedTo = toOutputOffset(to - target.start);
        const prefix = content2.slice(0, from - nodeStart);
        const suffix = content2.slice(to - nodeStart);
        t.children = [text(prefix + transformed.slice(transformedFrom, transformedTo) + suffix)];
      }
      offset = nodeEnd;
    }
    offset++;
  }
}
function slice(paragraph, start, end) {
  const result = [];
  let offset = 0;
  for (const child of paragraph.children) {
    if (child.kind !== "element" || child.name.namespaceURI !== NS.dml) continue;
    if (![
      "r",
      "fld",
      "br"
    ].includes(child.name.localName)) continue;
    const content2 = is$1(child, "br") ? "\n" : textContent(firstChildElement(child, name$1("t")) ?? elem(name$1("t")));
    const next = offset + content2.length;
    const from = Math.max(start, offset);
    const to = Math.min(end, next);
    if (from < to) result.push(from === offset && to === next ? copy(child) : is$1(child, "r") || is$1(child, "fld") ? textFragment(child, content2.slice(from - offset, to - offset), is$1(child, "fld")) : run(content2.slice(from - offset, to - offset), firstChildElement(child, name$1("rPr"))));
    offset = next;
  }
  return result;
}
function propertiesAt(paragraph, at, insertion) {
  let offset = 0;
  let previous = null;
  for (const child of paragraph.children) {
    if (child.kind !== "element" || child.name.namespaceURI !== NS.dml) continue;
    if (![
      "r",
      "fld",
      "br"
    ].includes(child.name.localName)) continue;
    const length = is$1(child, "br") ? 1 : textContent(firstChildElement(child, name$1("t")) ?? elem(name$1("t"))).length;
    const properties = firstChildElement(child, name$1("rPr"));
    if (at < offset + length || insertion && at === offset + length) return properties;
    offset += length;
    previous = properties;
  }
  const end = firstChildElement(paragraph, name$1("endParaRPr"));
  if (previous || !end) return previous;
  const result = copy(end);
  result.name = name$1("rPr");
  return result;
}
var plainRunProperties = (node) => {
  if (!is$1(node, "r") || node.attrs.length > 0) return null;
  let properties = "";
  for (const child of node.children) {
    if (child.kind !== "element") continue;
    if (is$1(child, "rPr")) properties = serializeFragment(child);
    else if (!is$1(child, "t")) return null;
  }
  return properties;
};
var joinAtSeam = (before, after) => {
  const left = before.at(-1);
  const right = after[0];
  if (!left || !right) return [...before, ...after];
  const properties = plainRunProperties(left);
  if (properties === null || properties !== plainRunProperties(right)) return [...before, ...after];
  const joined = textFragment(left, textContent(firstChildElement(left, name$1("t")) ?? elem(name$1("t"))) + textContent(firstChildElement(right, name$1("t")) ?? elem(name$1("t"))));
  return [
    ...before.slice(0, -1),
    joined,
    ...after.slice(1)
  ];
};
function editTextBody(txBody, value, range, newlines = "paragraph") {
  const before = textBodyText(txBody);
  if (range) validateTextRange(before, range, "setText");
  if (range ? before.slice(range.start, range.end) === value && !value.includes("\n") : before === value) return;
  const oldChars = Array.from(before);
  const newChars = Array.from(value);
  let prefix = 0;
  while (prefix < oldChars.length && prefix < newChars.length && oldChars[prefix] === newChars[prefix]) prefix++;
  let suffix = 0;
  while (suffix < oldChars.length - prefix && suffix < newChars.length - prefix && oldChars[oldChars.length - 1 - suffix] === newChars[newChars.length - 1 - suffix]) suffix++;
  const start = range?.start ?? oldChars.slice(0, prefix).join("").length;
  const end = range?.end ?? before.length - oldChars.slice(oldChars.length - suffix).join("").length;
  const replacement = range ? value : newChars.slice(prefix, newChars.length - suffix).join("");
  const spans = paragraphsOf$1(txBody).map((paragraph) => ({
    paragraph,
    length: paragraphText(paragraph).length
  }));
  let offset = 0;
  let first = 0;
  let last = 0;
  let firstOffset = 0;
  let lastOffset = 0;
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    if (start > offset + span.length) {
      first = i + 1;
      firstOffset = offset + span.length + 1;
    }
    if (end > offset + span.length) {
      last = i + 1;
      lastOffset = offset + span.length + 1;
    }
    offset += span.length + 1;
  }
  const firstParagraph = spans[first]?.paragraph ?? elem(name$1("p"));
  const lastParagraph = spans[last]?.paragraph ?? firstParagraph;
  const left = slice(firstParagraph, 0, start - firstOffset);
  const right = slice(lastParagraph, end - lastOffset, paragraphText(lastParagraph).length);
  const properties = propertiesAt(firstParagraph, start - firstOffset, start === end);
  const lines = newlines === "break" ? [replacement] : replacement.split("\n");
  const inserted = lines.map((line, index) => {
    const p = copy(firstParagraph);
    const pPr = firstChildElement(p, name$1("pPr"));
    const endPr = firstChildElement(index === lines.length - 1 ? lastParagraph : firstParagraph, name$1("endParaRPr"));
    const content2 = line || (index !== 0 || left.length === 0) && (index !== lines.length - 1 || right.length === 0) ? line.split("\n").flatMap((part, partIndex) => [...partIndex ? [elem(name$1("br"), { children: properties ? [copy(properties)] : [] })] : [], ...part || !line ? [run(part, properties)] : []]) : [];
    p.children = [
      ...pPr ? [pPr] : [],
      ...joinAtSeam(joinAtSeam(index === 0 ? left : [], content2), index === lines.length - 1 ? right : []),
      ...endPr ? [copy(endPr)] : []
    ];
    return p;
  });
  const firstIndex = txBody.children.indexOf(firstParagraph);
  const lastIndex = txBody.children.indexOf(lastParagraph);
  if (firstIndex === -1) txBody.children.push(...inserted);
  else txBody.children.splice(firstIndex, lastIndex - firstIndex + 1, ...inserted);
}
function formatTextBodyRange(txBody, format, range, reset = false, images) {
  applyRunFormat(elem(name$1("rPr")), format, void 0, images && {
    check: images.check,
    embed: () => ""
  });
  mutateTextBodyRangeProperties(txBody, range, (properties) => {
    if (reset) resetRunFormat(properties);
    applyRunFormat(properties, format, void 0, images);
  });
}
function formatTextBodyParagraphEnd(txBody, paragraphIndex, format, reset = false, images) {
  const paragraph = paragraphsOf$1(txBody)[paragraphIndex];
  if (!paragraph) throw new RangeError(`paragraph index out of range: ${paragraphIndex}`);
  const existing = firstChildElement(paragraph, name$1("endParaRPr"));
  const properties = existing ? copy(existing) : elem(name$1("endParaRPr"));
  if (reset) resetRunFormat(properties);
  applyRunFormat(properties, format, void 0, images);
  if (existing) paragraph.children[paragraph.children.indexOf(existing)] = properties;
  else paragraph.children.push(properties);
}
function mutateTextBodyRangeProperties(txBody, range, mutate) {
  validateTextRange(textBodyText(txBody), range, "text range");
  const { start, end } = range;
  if (start === end) return;
  const updated = copy(txBody);
  let offset = 0;
  for (const paragraph of paragraphsOf$1(updated)) {
    const children = [];
    for (const child of paragraph.children) {
      if (child.kind !== "element" || child.name.namespaceURI !== NS.dml || ![
        "r",
        "fld",
        "br"
      ].includes(child.name.localName)) {
        children.push(child);
        continue;
      }
      const content2 = is$1(child, "br") ? "\n" : textContent(firstChildElement(child, name$1("t")) ?? elem(name$1("t")));
      const from = Math.max(0, start - offset);
      const to = Math.min(content2.length, end - offset);
      offset += content2.length;
      if (from >= to) {
        children.push(child);
        continue;
      }
      const fragment = (a, b) => {
        if (a === 0 && b === content2.length) return copy(child);
        if (is$1(child, "fld")) return textFragment(child, content2.slice(a, b), true);
        return textFragment(child, content2.slice(a, b));
      };
      if (from > 0) children.push(fragment(0, from));
      const selected = fragment(from, to);
      let properties = firstChildElement(selected, name$1("rPr"));
      if (!properties) {
        properties = elem(name$1("rPr"));
        selected.children.unshift(properties);
      }
      mutate(properties);
      children.push(selected);
      if (to < content2.length) children.push(fragment(to, content2.length));
    }
    paragraph.children = children;
    offset++;
  }
  txBody.children = updated.children;
}
function validateTextRange(value, range, caller) {
  const { start, end } = range;
  const splitsSurrogate = (at) => at > 0 && at < value.length && /[\uD800-\uDBFF]/.test(value[at - 1]) && /[\uDC00-\uDFFF]/.test(value[at]);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > value.length || splitsSurrogate(start) || splitsSurrogate(end)) throw new RangeError(`${caller}: range must contain valid UTF-16 boundaries within the text`);
}
function readDrawingmlPercentage(raw, fallback) {
  const value = raw?.trim();
  if (!value) return fallback;
  const percent = value.endsWith("%");
  const number = Number(percent ? value.slice(0, -1) : value);
  return Number.isFinite(number) ? number / (percent ? 100 : 1e5) : fallback;
}
var m = (localName) => qname("m", localName, NS.math);
var NAME_VAL$1 = m("val");
var NAME_A_RPR$2 = qname("a", "rPr", NS.dml);
var THEME_CONTENT_TYPE$2 = "application/vnd.openxmlformats-officedocument.theme+xml";
var NAME_THEME_ELEMENTS = qname("a", "themeElements", NS.dml);
var NAME_CLR_SCHEME = qname("a", "clrScheme", NS.dml);
var NAME_SRGB_CLR$1 = qname("a", "srgbClr", NS.dml);
var NAME_SYS_CLR = qname("a", "sysClr", NS.dml);
var ATTR_VAL$5 = qname("", "val", "");
var ATTR_NAME$4 = qname("", "name", "");
var ATTR_TYPEFACE$1 = qname("", "typeface", "");
var readSchemeSlot = (parent, local) => {
  const slot = firstChildElement(parent, qname("a", local, NS.dml));
  if (!slot) return "";
  const srgb = firstChildElement(slot, NAME_SRGB_CLR$1);
  if (srgb) {
    const v = getAttrValue(srgb, qname("", "val", ""));
    if (v) return `#${v.toUpperCase()}`;
  }
  const sys = firstChildElement(slot, NAME_SYS_CLR);
  if (sys) {
    const last = getAttrValue(sys, qname("", "lastClr", ""));
    if (last) return `#${last.toUpperCase()}`;
  }
  return "";
};
var readRoots = /* @__PURE__ */ new WeakMap();
var readRoot = (bytes) => {
  let root = readRoots.get(bytes);
  if (!root) {
    root = parseXml(decode$1(bytes)).root;
    readRoots.set(bytes, root);
  }
  return root;
};
var resolveRelTarget = (from, target) => target.startsWith("/") ? partName(target) : resolveTarget(from, target);
var themePartRelatedTo = (pkg, from) => {
  const rel = pkg.getRels(from)?.items.find((r) => r.type === REL_TYPES.theme && r.targetMode === "Internal");
  if (!rel) return null;
  const part = pkg.getPart(resolveRelTarget(from, rel.target));
  return part !== null && part.contentType === THEME_CONTENT_TYPE$2 ? part : null;
};
var firstSlideMasterPartName = (pkg) => {
  const presPart = pkg.getPart(PRES_PART_NAME);
  const presRels = pkg.getRels(PRES_PART_NAME);
  if (presPart === null || presRels === null) return null;
  const firstId = firstChildElement(readRoot(presPart.data), NAME_SLD_MASTER_ID_LST)?.children.find((c) => c.kind === "element");
  const rId = firstId?.kind === "element" ? getAttrValue(firstId, ATTR_R_ID$1) : null;
  const rel = presRels.items.find((r) => r.type === REL_TYPES.slideMaster && (rId === null || r.id === rId)) ?? presRels.items.find((r) => r.type === REL_TYPES.slideMaster);
  return rel ? resolveRelTarget(PRES_PART_NAME, rel.target) : null;
};
var deckThemePart = (pkg) => {
  const masterName = firstSlideMasterPartName(pkg);
  const viaMaster = masterName === null ? null : themePartRelatedTo(pkg, masterName);
  if (viaMaster) return viaMaster;
  const viaPresentation = themePartRelatedTo(pkg, PRES_PART_NAME);
  if (viaPresentation) return viaPresentation;
  return pkg.parts.filter((p) => p.contentType === THEME_CONTENT_TYPE$2).sort((a, b) => a.name.localeCompare(b.name))[0];
};
var themeRootFromPackage = (pkg, from) => {
  const themePart = (from ? themePartRelatedTo(pkg, from) : null) ?? deckThemePart(pkg);
  return themePart ? readRoot(themePart.data) : null;
};
var themeFromPackage = (pkg, from) => {
  const root = themeRootFromPackage(pkg, from);
  if (!root) return null;
  const themeElements = firstChildElement(root, NAME_THEME_ELEMENTS);
  if (!themeElements) return null;
  const clrScheme = firstChildElement(themeElements, NAME_CLR_SCHEME);
  if (!clrScheme) return null;
  return {
    name: getAttrValue(clrScheme, qname("", "name", "")) ?? "",
    dark1: readSchemeSlot(clrScheme, "dk1"),
    light1: readSchemeSlot(clrScheme, "lt1"),
    dark2: readSchemeSlot(clrScheme, "dk2"),
    light2: readSchemeSlot(clrScheme, "lt2"),
    accent1: readSchemeSlot(clrScheme, "accent1"),
    accent2: readSchemeSlot(clrScheme, "accent2"),
    accent3: readSchemeSlot(clrScheme, "accent3"),
    accent4: readSchemeSlot(clrScheme, "accent4"),
    accent5: readSchemeSlot(clrScheme, "accent5"),
    accent6: readSchemeSlot(clrScheme, "accent6"),
    hyperlink: readSchemeSlot(clrScheme, "hlink"),
    followedHyperlink: readSchemeSlot(clrScheme, "folHlink")
  };
};
var id = qname("", "id", "");
var name = qname("", "name", "");
var rid = qname("r", "id", NS.officeDocRels);
var NAME_HLINK_CLICK_FN = qname("a", "hlinkClick", NS.dml);
var COMMON_FIELDS = [
  "categories",
  "title",
  "titleStyle",
  "titleOverlay",
  "titleLayout",
  "dataLabels",
  "legend",
  "plotAreaLayout",
  "plotAreaFill",
  "plotAreaStrokeColor",
  "chartAreaFill",
  "chartAreaStrokeColor",
  "plotVisibleCellsOnly",
  "dispBlanksAs",
  "date1904",
  "language",
  "roundedCorners",
  "chartStyle",
  "varyColors"
];
var VALUE_AXIS_FIELDS = [
  "valueAxis",
  "valueAxisTitle",
  "valueAxisTitleStyle",
  "valueAxisTitleRotationDeg",
  "valueAxisLabelStyle",
  "valueAxisLabelRotationDeg",
  "valueAxisHidden",
  "valueAxisMajorGridlines",
  "valueAxisMinorGridlines",
  "valueAxisMajorGridlineColor",
  "valueAxisMinorGridlineColor",
  "valueAxisMajorGridlineWidthEmu",
  "valueAxisMinorGridlineWidthEmu",
  "valueAxisMajorTickMark",
  "valueAxisMinorTickMark",
  "valueAxisTickLabelPos",
  "valueAxisLineColor",
  "valueAxisLineWidthEmu",
  "valueAxisLineHidden",
  "valueAxisOrientation",
  "valueAxisCrosses",
  "valueAxisCrossBetween"
];
var HORIZONTAL_AXIS_FIELDS = [
  "categoryAxisTitle",
  "categoryAxisTitleStyle",
  "categoryAxisTitleRotationDeg",
  "categoryAxisLabelStyle",
  "categoryAxisLabelRotationDeg",
  "categoryAxisHidden",
  "categoryAxisMajorGridlines",
  "categoryAxisMinorGridlines",
  "categoryAxisMajorGridlineColor",
  "categoryAxisMinorGridlineColor",
  "categoryAxisMajorGridlineWidthEmu",
  "categoryAxisMinorGridlineWidthEmu",
  "categoryAxisMajorTickMark",
  "categoryAxisMinorTickMark",
  "categoryAxisTickLabelPos",
  "categoryAxisLineColor",
  "categoryAxisLineWidthEmu",
  "categoryAxisLineHidden",
  "categoryAxisOrientation",
  "categoryAxisNumberFormat"
];
var CATEGORY_AXIS_FIELDS = [
  "categoryAxisTickLabelSkip",
  "categoryAxisTickMarkSkip",
  "categoryAxisLabelOffset",
  "categoryAxisLabelAlign",
  "categoryAxisNoMultiLevelLabel"
];
var CATEGORY_MODE_FIELDS = [
  "categoryAxisDate",
  "categoryAxisScaling",
  "categoryGroupLevels"
];
var AXIS_CHART_FIELDS = [
  ...COMMON_FIELDS,
  ...VALUE_AXIS_FIELDS,
  ...HORIZONTAL_AXIS_FIELDS
];
var CATEGORY_CHART_FIELDS = [
  ...AXIS_CHART_FIELDS,
  ...CATEGORY_AXIS_FIELDS,
  ...CATEGORY_MODE_FIELDS,
  "dataTable"
];
var VARIANT_FIELDS = {
  combo: [
    ...CATEGORY_CHART_FIELDS,
    "grouping",
    "gapWidthPct",
    "overlapPct",
    "dropLines",
    "hiLowLines",
    "lineMarkers",
    "upDownBars",
    "secondaryValueAxis"
  ],
  bar3D: [
    ...CATEGORY_CHART_FIELDS,
    "grouping",
    "gapWidthPct",
    "gapDepthPct",
    "bar3DShape",
    "seriesAxis",
    "view3D"
  ],
  lineArea3D: [
    ...CATEGORY_CHART_FIELDS,
    "grouping",
    "dropLines",
    "gapDepthPct",
    "seriesAxis",
    "view3D"
  ],
  pie: [...COMMON_FIELDS, "firstSliceAngleDeg"],
  ofPie: [...COMMON_FIELDS, "ofPie"],
  pie3D: [...COMMON_FIELDS, "view3D"],
  doughnut: [
    ...COMMON_FIELDS,
    "firstSliceAngleDeg",
    "holeSizePct"
  ],
  scatter: [
    ...AXIS_CHART_FIELDS,
    "categoryAxisScaling",
    "scatterStyle"
  ],
  bubble: [
    ...AXIS_CHART_FIELDS,
    "categoryAxisScaling",
    "bubbleScale",
    "bubbleSizeRepresents",
    "bubble3D",
    "showNegativeBubbles"
  ],
  radar: [...CATEGORY_CHART_FIELDS, "radarStyle"],
  stock: [
    ...CATEGORY_CHART_FIELDS,
    "dropLines",
    "hiLowLines"
  ],
  candlestick: [
    ...CATEGORY_CHART_FIELDS,
    "dropLines",
    "hiLowLines",
    "upDownBars"
  ],
  surface: [
    ...CATEGORY_CHART_FIELDS,
    "surfaceContour",
    "surfaceWireframe",
    "view3D",
    "seriesAxis"
  ]
};
var fieldSet = (fields) => new Set(fields);
var VARIANT_FIELD_SETS = {
  combo: fieldSet(VARIANT_FIELDS.combo),
  bar3D: fieldSet(VARIANT_FIELDS.bar3D),
  lineArea3D: fieldSet(VARIANT_FIELDS.lineArea3D),
  pie: fieldSet(VARIANT_FIELDS.pie),
  ofPie: fieldSet(VARIANT_FIELDS.ofPie),
  pie3D: fieldSet(VARIANT_FIELDS.pie3D),
  doughnut: fieldSet(VARIANT_FIELDS.doughnut),
  scatter: fieldSet(VARIANT_FIELDS.scatter),
  bubble: fieldSet(VARIANT_FIELDS.bubble),
  radar: fieldSet(VARIANT_FIELDS.radar),
  stock: fieldSet(VARIANT_FIELDS.stock),
  candlestick: fieldSet(VARIANT_FIELDS.candlestick),
  surface: fieldSet(VARIANT_FIELDS.surface)
};
new Set(Object.values(VARIANT_FIELDS).flat());
var TEXT_ENCODER = new TextEncoder();
var NS_C$1 = NS.chart;
var NS_A$1 = NS.dml;
var NS_R = NS.officeDocRels;
var ATTR_VAL$4 = qname("", "val", "");
var ATTR_IDX$3 = qname("", "idx", "");
var NS_C = NS.chart;
var NS_A = NS.dml;
var NAME_CHART = qname("c", "chart", NS_C);
var NAME_PLOT_AREA = qname("c", "plotArea", NS_C);
var NAME_SER = qname("c", "ser", NS_C);
var NAME_TX = qname("c", "tx", NS_C);
var NAME_CAT = qname("c", "cat", NS_C);
var NAME_VAL = qname("c", "val", NS_C);
var NAME_STR_REF = qname("c", "strRef", NS_C);
var NAME_NUM_REF = qname("c", "numRef", NS_C);
var NAME_STR_CACHE = qname("c", "strCache", NS_C);
var NAME_NUM_CACHE = qname("c", "numCache", NS_C);
var NAME_STR_LIT = qname("c", "strLit", NS_C);
var NAME_NUM_LIT = qname("c", "numLit", NS_C);
var NAME_MULTI_LVL_STR_REF = qname("c", "multiLvlStrRef", NS_C);
var NAME_MULTI_LVL_STR_CACHE = qname("c", "multiLvlStrCache", NS_C);
var NAME_LVL = qname("c", "lvl", NS_C);
var NAME_PT = qname("c", "pt", NS_C);
var NAME_PT_COUNT = qname("c", "ptCount", NS_C);
var NAME_V = qname("c", "v", NS_C);
var NAME_D_LBLS = qname("c", "dLbls", NS_C);
var NAME_D_LBL = qname("c", "dLbl", NS_C);
var NAME_VAL_AX = qname("c", "valAx", NS_C);
var NAME_TITLE = qname("c", "title", NS_C);
var NAME_RICH = qname("c", "rich", NS_C);
var NAME_T = qname("a", "t", NS_A);
var NAME_P_DML = qname("a", "p", NS_A);
var NAME_R_DML = qname("a", "r", NS_A);
var NAME_SP_PR_C = qname("c", "spPr", NS_C);
var NAME_SOLID_FILL$1 = qname("a", "solidFill", NS_A);
var NAME_SRGB_CLR = qname("a", "srgbClr", NS_A);
var ATTR_VAL$3 = qname("", "val", "");
var ATTR_IDX$2 = qname("", "idx", "");
var NAME_A_RPR$1 = qname("a", "rPr", NS_A);
var NAME_A_DEF_RPR$1 = qname("a", "defRPr", NS_A);
var NAME_A_PPR$1 = qname("a", "pPr", NS_A);
var NAME_A_SRGB = qname("a", "srgbClr", NS_A);
var NAME_A_LATIN$1 = qname("a", "latin", NS_A);
var NAME_A_CS$1 = qname("a", "cs", NS_A);
var ATTR_TYPEFACE = qname("", "typeface", "");
var NAME_ALPHA_MOD_FIX_FN = qname("a", "alphaModFix", NS.dml);
var ATTR_AMT_FN = qname("", "amt", "");
var NAME_NV_SP_PR = qname("p", "nvSpPr", NS.pml);
var NAME_NV_PR$2 = qname("p", "nvPr", NS.pml);
var NAME_PH = qname("p", "ph", NS.pml);
var ATTR_TYPE$1 = qname("", "type", "");
var ATTR_IDX$1 = qname("", "idx", "");
var findSlideLayoutByType = (pres, layoutType) => {
  for (const layout of getSlideLayouts(pres)) if (layout[LAYOUT_PART].layoutType === layoutType) return layout;
  return null;
};
var getSlideLayouts = (pres) => {
  const pkg = pres[INTERNAL_PACKAGE];
  const out = [];
  for (const part of pkg.parts) {
    if (part.contentType !== "application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml") continue;
    const doc = parseXml(decode$1(part.data));
    out.push({
      [INTERNAL_PACKAGE]: pkg,
      [LAYOUT_PART_NAME]: part.name,
      [LAYOUT_DOCUMENT]: doc,
      [LAYOUT_PART]: readSlideLayoutPart(doc.root)
    });
  }
  return out;
};
var ATTR_NAME$3 = qname("", "name", "");
var STANDARD_PRESET_COLORS = {
  aliceBlue: "#F0F8FF",
  antiqueWhite: "#FAEBD7",
  aqua: "#00FFFF",
  aquamarine: "#7FFFD4",
  azure: "#F0FFFF",
  beige: "#F5F5DC",
  bisque: "#FFE4C4",
  black: "#000000",
  blanchedAlmond: "#FFEBCD",
  blue: "#0000FF",
  blueViolet: "#8A2BE2",
  brown: "#A52A2A",
  burlyWood: "#DEB887",
  cadetBlue: "#5F9EA0",
  chartreuse: "#7FFF00",
  chocolate: "#D2691E",
  coral: "#FF7F50",
  cornflowerBlue: "#6495ED",
  cornsilk: "#FFF8DC",
  crimson: "#DC143C",
  cyan: "#00FFFF",
  darkBlue: "#00008B",
  darkCyan: "#008B8B",
  darkGoldenrod: "#B8860B",
  darkGray: "#A9A9A9",
  darkGrey: "#A9A9A9",
  darkGreen: "#006400",
  darkKhaki: "#BDB76B",
  darkMagenta: "#8B008B",
  darkOliveGreen: "#556B2F",
  darkOrange: "#FF8C00",
  darkOrchid: "#9932CC",
  darkRed: "#8B0000",
  darkSalmon: "#E9967A",
  darkSeaGreen: "#8FBC8F",
  darkSlateBlue: "#483D8B",
  darkSlateGray: "#2F4F4F",
  darkSlateGrey: "#2F4F4F",
  darkTurquoise: "#00CED1",
  darkViolet: "#9400D3",
  deepPink: "#FF1493",
  deepSkyBlue: "#00BFFF",
  dimGray: "#696969",
  dimGrey: "#696969",
  dodgerBlue: "#1E90FF",
  firebrick: "#B22222",
  floralWhite: "#FFFAF0",
  forestGreen: "#228B22",
  fuchsia: "#FF00FF",
  gainsboro: "#DCDCDC",
  ghostWhite: "#F8F8FF",
  gold: "#FFD700",
  goldenrod: "#DAA520",
  gray: "#808080",
  grey: "#808080",
  green: "#008000",
  greenYellow: "#ADFF2F",
  honeydew: "#F0FFF0",
  hotPink: "#FF69B4",
  indianRed: "#CD5C5C",
  indigo: "#4B0082",
  ivory: "#FFFFF0",
  khaki: "#F0E68C",
  lavender: "#E6E6FA",
  lavenderBlush: "#FFF0F5",
  lawnGreen: "#7CFC00",
  lemonChiffon: "#FFFACD",
  lightBlue: "#ADD8E6",
  lightCoral: "#F08080",
  lightCyan: "#E0FFFF",
  lightGoldenrodYellow: "#FAFAD2",
  lightGray: "#D3D3D3",
  lightGrey: "#D3D3D3",
  lightGreen: "#90EE90",
  lightPink: "#FFB6C1",
  lightSalmon: "#FFA07A",
  lightSeaGreen: "#20B2AA",
  lightSkyBlue: "#87CEFA",
  lightSlateGray: "#778899",
  lightSlateGrey: "#778899",
  lightSteelBlue: "#B0C4DE",
  lightYellow: "#FFFFE0",
  lime: "#00FF00",
  limeGreen: "#32CD32",
  linen: "#FAF0E6",
  magenta: "#FF00FF",
  maroon: "#800000",
  mediumAquamarine: "#66CDAA",
  mediumBlue: "#0000CD",
  mediumOrchid: "#BA55D3",
  mediumPurple: "#9370DB",
  mediumSeaGreen: "#3CB371",
  mediumSlateBlue: "#7B68EE",
  mediumSpringGreen: "#00FA9A",
  mediumTurquoise: "#48D1CC",
  mediumVioletRed: "#C71585",
  midnightBlue: "#191970",
  mintCream: "#F5FFFA",
  mistyRose: "#FFE4E1",
  moccasin: "#FFE4B5",
  navajoWhite: "#FFDEAD",
  navy: "#000080",
  oldLace: "#FDF5E6",
  olive: "#808000",
  oliveDrab: "#6B8E23",
  orange: "#FFA500",
  orangeRed: "#FF4500",
  orchid: "#DA70D6",
  paleGoldenrod: "#EEE8AA",
  paleGreen: "#98FB98",
  paleTurquoise: "#AFEEEE",
  paleVioletRed: "#DB7093",
  papayaWhip: "#FFEFD5",
  peachPuff: "#FFDAB9",
  peru: "#CD853F",
  pink: "#FFC0CB",
  plum: "#DDA0DD",
  powderBlue: "#B0E0E6",
  purple: "#800080",
  red: "#FF0000",
  rosyBrown: "#BC8F8F",
  royalBlue: "#4169E1",
  saddleBrown: "#8B4513",
  salmon: "#FA8072",
  sandyBrown: "#F4A460",
  seaGreen: "#2E8B57",
  seaShell: "#FFF5EE",
  sienna: "#A0522D",
  silver: "#C0C0C0",
  skyBlue: "#87CEEB",
  slateBlue: "#6A5ACD",
  slateGray: "#708090",
  slateGrey: "#708090",
  snow: "#FFFAFA",
  springGreen: "#00FF7F",
  steelBlue: "#4682B4",
  tan: "#D2B48C",
  teal: "#008080",
  thistle: "#D8BFD8",
  tomato: "#FF6347",
  turquoise: "#40E0D0",
  violet: "#EE82EE",
  wheat: "#F5DEB3",
  white: "#FFFFFF",
  whiteSmoke: "#F5F5F5",
  yellow: "#FFFF00",
  yellowGreen: "#9ACD32"
};
var SHORT_PRESET_ALIASES = {
  dkBlue: "darkBlue",
  dkCyan: "darkCyan",
  dkGoldenrod: "darkGoldenrod",
  dkGray: "darkGray",
  dkGrey: "darkGrey",
  dkGreen: "darkGreen",
  dkKhaki: "darkKhaki",
  dkMagenta: "darkMagenta",
  dkOliveGreen: "darkOliveGreen",
  dkOrange: "darkOrange",
  dkOrchid: "darkOrchid",
  dkRed: "darkRed",
  dkSalmon: "darkSalmon",
  dkSeaGreen: "darkSeaGreen",
  dkSlateBlue: "darkSlateBlue",
  dkSlateGray: "darkSlateGray",
  dkSlateGrey: "darkSlateGrey",
  dkTurquoise: "darkTurquoise",
  dkViolet: "darkViolet",
  ltBlue: "lightBlue",
  ltCoral: "lightCoral",
  ltCyan: "lightCyan",
  ltGoldenrodYellow: "lightGoldenrodYellow",
  ltGray: "lightGray",
  ltGrey: "lightGrey",
  ltGreen: "lightGreen",
  ltPink: "lightPink",
  ltSalmon: "lightSalmon",
  ltSeaGreen: "lightSeaGreen",
  ltSkyBlue: "lightSkyBlue",
  ltSlateGray: "lightSlateGray",
  ltSlateGrey: "lightSlateGrey",
  ltSteelBlue: "lightSteelBlue",
  ltYellow: "lightYellow",
  medAquamarine: "mediumAquamarine",
  medBlue: "mediumBlue",
  medOrchid: "mediumOrchid",
  medPurple: "mediumPurple",
  medSeaGreen: "mediumSeaGreen",
  medSlateBlue: "mediumSlateBlue",
  medSpringGreen: "mediumSpringGreen",
  medTurquoise: "mediumTurquoise",
  medVioletRed: "mediumVioletRed"
};
var DRAWINGML_PRESET_COLORS = Object.freeze({
  ...STANDARD_PRESET_COLORS,
  ...Object.fromEntries(Object.entries(SHORT_PRESET_ALIASES).map(([alias, standard]) => [alias, STANDARD_PRESET_COLORS[standard]])),
  dkSeaGreen: "#8FBC8B",
  ltGoldenrodYellow: "#FAFA78"
});
var resolveDrawingMLPresetColor = (name2) => Object.prototype.hasOwnProperty.call(DRAWINGML_PRESET_COLORS, name2) ? DRAWINGML_PRESET_COLORS[name2] : null;
var NAME_STYLE$1 = qname("p", "style", NS.pml);
var NAME_FILL_REF = qname("a", "fillRef", NS.dml);
var NAME_LN_REF = qname("a", "lnRef", NS.dml);
var NAME_EFFECT_REF = qname("a", "effectRef", NS.dml);
var NAME_FMT_SCHEME = qname("a", "fmtScheme", NS.dml);
var NAME_A_GRAD_FILL = qname("a", "gradFill", NS.dml);
var NAME_A_GS_LST = qname("a", "gsLst", NS.dml);
var NAME_A_LIN = qname("a", "lin", NS.dml);
var writeBackgroundPr = (cSld, configure) => {
  const bgName = qname("p", "bg", NS.pml);
  const bgPr = {
    kind: "element",
    name: qname("p", "bgPr", NS.pml),
    attrs: [],
    prefixDecls: /* @__PURE__ */ new Map(),
    children: []
  };
  configure(bgPr);
  let bg = firstChildElement(cSld, bgName);
  if (bg === null) {
    bg = {
      kind: "element",
      name: bgName,
      attrs: [],
      prefixDecls: /* @__PURE__ */ new Map(),
      children: []
    };
    cSld.children.unshift(bg);
  }
  bg.children = [bgPr];
};
var setSlideBackgroundXml = (slide, configure) => {
  const cSld = firstChildElement(slide[SLIDE_DOCUMENT].root, NAME_CSLD);
  if (!cSld) throw new Error("slide has no <p:cSld>");
  writeBackgroundPr(cSld, configure);
  commitSlideData(slide);
  refreshSlideData(slide);
};
var getSlideColorMapOverride = (slide) => {
  const root = slide[SLIDE_DOCUMENT].root;
  let ovr = null;
  for (const c of root.children) {
    if (c.kind !== "element") continue;
    if (c.name.namespaceURI === NS.pml && c.name.localName === "clrMapOvr") {
      ovr = c;
      break;
    }
  }
  if (!ovr) return null;
  const mapping = firstChildElement(ovr, qname("a", "overrideClrMapping", NS.dml));
  if (!mapping) return null;
  const out = {};
  for (const a of mapping.attrs) {
    if (a.name.namespaceURI !== "") continue;
    out[a.name.localName] = a.value;
  }
  return Object.keys(out).length > 0 ? out : null;
};
var setSlideBackground = (slide, color2, opacity) => {
  setSlideBackgroundXml(slide, (bgPr) => setSolidFill$1(bgPr, {
    color: color2,
    ...opacity === void 0 ? {} : { opacity }
  }));
};
var STANDARD_COLOR_MAP = {
  bg1: "lt1",
  tx1: "dk1",
  bg2: "lt2",
  tx2: "dk2",
  accent1: "accent1",
  accent2: "accent2",
  accent3: "accent3",
  accent4: "accent4",
  accent5: "accent5",
  accent6: "accent6",
  hlink: "hlink",
  folHlink: "folHlink"
};
var NAME_CLR_MAP = qname("p", "clrMap", NS.pml);
var NAME_TX_STYLES = qname("p", "txStyles", NS.pml);
var NAME_BODY_STYLE = qname("p", "bodyStyle", NS.pml);
var NAME_LVL1_PPR = qname("a", "lvl1pPr", NS.dml);
var NAME_DEF_RPR = qname("a", "defRPr", NS.dml);
var NAME_SOLID_FILL = qname("a", "solidFill", NS.dml);
var getSlideLayoutPartName = (value) => {
  if (LAYOUT_PART_NAME in value) return value[LAYOUT_PART_NAME];
  const slide = value;
  const slideRels = slide[INTERNAL_PACKAGE].getRels(slide[SLIDE_PART_NAME]);
  if (slideRels === null) return null;
  const layoutRel = slideRels.items.find((r) => r.type === REL_TYPES.slideLayout && r.targetMode !== "External");
  if (!layoutRel) return null;
  return layoutRel.target.startsWith("/") ? partName(layoutRel.target) : resolveTarget(slide[SLIDE_PART_NAME], layoutRel.target);
};
var getSlideMasterRoot = (slide) => {
  const pkg = slide[INTERNAL_PACKAGE];
  const layoutPartName = getSlideLayoutPartName(slide);
  if (!layoutPartName) return null;
  const layoutRels = pkg.getRels(layoutPartName);
  if (layoutRels === null) return null;
  const masterRel = layoutRels.items.find((r) => r.type === REL_TYPES.slideMaster && r.targetMode !== "External");
  if (!masterRel) return null;
  const masterPartName = masterRel.target.startsWith("/") ? partName(masterRel.target) : resolveTarget(layoutPartName, masterRel.target);
  const masterPart = pkg.getPart(masterPartName);
  if (masterPart === null) return null;
  return parseXml(decode$1(masterPart.data)).root;
};
var readClrMapElement = (root) => {
  const clrMap = firstChildElement(root, NAME_CLR_MAP);
  if (!clrMap) return null;
  const out = {};
  for (const a of clrMap.attrs) {
    if (a.name.namespaceURI !== "") continue;
    out[a.name.localName] = a.value;
  }
  return Object.keys(out).length > 0 ? out : null;
};
var getEffectiveColorMap = (slide) => {
  const isSlide = !(LAYOUT_PART_NAME in slide);
  const override = isSlide ? getSlideColorMapOverride(slide) : null;
  if (override) return {
    ...STANDARD_COLOR_MAP,
    ...override
  };
  const masterRoot = getSlideMasterRoot(slide);
  const masterMap = masterRoot ? readClrMapElement(masterRoot) : null;
  const inherited = {
    ...STANDARD_COLOR_MAP,
    ...masterMap
  };
  const slideOverride = isSlide ? firstChildElement(slide[SLIDE_DOCUMENT].root, qname("p", "clrMapOvr", NS.pml)) : null;
  if (slideOverride && firstChildElement(slideOverride, qname("a", "masterClrMapping", NS.dml))) return inherited;
  const layoutName = getSlideLayoutPartName(slide);
  const layoutPart = layoutName ? slide[INTERNAL_PACKAGE].getPart(layoutName) : null;
  const layoutOverride = layoutPart ? firstChildElement(parseXml(decode$1(layoutPart.data)).root, qname("p", "clrMapOvr", NS.pml)) : null;
  const mapping = layoutOverride ? firstChildElement(layoutOverride, qname("a", "overrideClrMapping", NS.dml)) : null;
  for (const attribute of mapping?.attrs ?? []) if (attribute.name.namespaceURI === "") inherited[attribute.name.localName] = attribute.value;
  return inherited;
};
var firstColorChild$1 = (solidFill) => {
  for (const c of solidFill.children) if (c.kind === "element" && c.name.namespaceURI === NS.dml) return c;
  return null;
};
var resolveDeckBodyTextColor = (slide) => {
  const theme = themeFromPackage(slide[INTERNAL_PACKAGE]);
  if (!theme) return null;
  const clrMap = getEffectiveColorMap(slide);
  const masterRoot = getSlideMasterRoot(slide);
  if (masterRoot) {
    const txStyles = firstChildElement(masterRoot, NAME_TX_STYLES);
    const bodyStyle = txStyles ? firstChildElement(txStyles, NAME_BODY_STYLE) : null;
    const lvl1 = bodyStyle ? firstChildElement(bodyStyle, NAME_LVL1_PPR) : null;
    const defRPr = lvl1 ? firstChildElement(lvl1, NAME_DEF_RPR) : null;
    const solidFill = defRPr ? firstChildElement(defRPr, NAME_SOLID_FILL) : null;
    const colorEl = solidFill ? firstColorChild$1(solidFill) : null;
    if (colorEl) {
      const hex = resolveDrawingColor(colorEl, theme, clrMap);
      if (hex) return hex;
    }
  }
  return resolveSchemeToken("tx1", theme, clrMap);
};
var NAME_GRAPHIC_FRAME = qname("p", "graphicFrame", NS.pml);
var NAME_NV_GRAPHIC_FRAME_PR = qname("p", "nvGraphicFramePr", NS.pml);
var NAME_C_NV_PR_FN = qname("p", "cNvPr", NS.pml);
var NAME_C_NV_GRAPHIC_FRAME_PR = qname("p", "cNvGraphicFramePr", NS.pml);
var NAME_NV_PR$1 = qname("p", "nvPr", NS.pml);
var NAME_XFRM$1 = qname("p", "xfrm", NS.pml);
var NAME_OFF$1 = qname("a", "off", NS.dml);
var NAME_EXT$3 = qname("a", "ext", NS.dml);
var NAME_GRAPHIC = qname("a", "graphic", NS.dml);
var NAME_GRAPHIC_DATA = qname("a", "graphicData", NS.dml);
var NAME_C_CHART = qname("c", "chart", NS.chart);
var NAME_A_GRAPHIC_FN = qname("a", "graphic", NS.dml);
var NAME_A_GRAPHIC_DATA_FN = qname("a", "graphicData", NS.dml);
var NAME_C_CHART_FN = qname("c", "chart", NS.chart);
var NAME_C_PLOT_AREA = qname("c", "plotArea", NS.chart);
var NAME_C_SER = qname("c", "ser", NS.chart);
var NAME_C_TX = qname("c", "tx", NS.chart);
var NAME_C_CAT = qname("c", "cat", NS.chart);
var NAME_C_VAL = qname("c", "val", NS.chart);
var NAME_C_F = qname("c", "f", NS.chart);
var NAME_C_STR_REF = qname("c", "strRef", NS.chart);
var NAME_C_STR_LIT = qname("c", "strLit", NS.chart);
var NAME_C_STR_CACHE = qname("c", "strCache", NS.chart);
var NAME_C_NUM_REF = qname("c", "numRef", NS.chart);
var NAME_C_NUM_LIT = qname("c", "numLit", NS.chart);
var NAME_C_NUM_CACHE = qname("c", "numCache", NS.chart);
var NAME_C_MULTI_LVL_STR_REF = qname("c", "multiLvlStrRef", NS.chart);
var NAME_C_MULTI_LVL_STR_CACHE = qname("c", "multiLvlStrCache", NS.chart);
var NAME_C_LVL = qname("c", "lvl", NS.chart);
var NAME_C_FORMAT_CODE = qname("c", "formatCode", NS.chart);
var NAME_C_PT_COUNT = qname("c", "ptCount", NS.chart);
var NAME_C_EXT_LST = qname("c", "extLst", NS.chart);
var ATTR_VAL$2 = qname("", "val", "");
var ATTR_IDX = qname("", "idx", "");
var TABLE_STYLES_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml";
var NAME_A_TBL_STYLE$1 = qname("a", "tblStyle", NS.dml);
var ensureBuiltinTableStyleDefinition = (pkg, styleId) => {
  const definition = builtinTableStyleXml(styleId);
  if (definition === null) return;
  const id2 = styleId.trim().toUpperCase();
  const presRels = pkg.getRels(PRES_PART_NAME) ?? emptyRels();
  const rel = presRels.items.find((item) => item.type === REL_TYPES.tableStyles && item.targetMode === "Internal");
  const name2 = rel ? resolveTarget(PRES_PART_NAME, rel.target) : partName("/ppt/tableStyles.xml");
  const part = pkg.getPart(name2);
  if (part === null) {
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:tblStyleLst xmlns:a="${NS.dml}" def="${DEFAULT_TABLE_STYLE_ID}">${definition}</a:tblStyleLst>`;
    pkg.addPart(name2, TABLE_STYLES_CONTENT_TYPE, encode$1(xml));
    if (!rel) {
      presRels.items.push({
        id: nextRelId(presRels.items.map((item) => item.id)),
        type: REL_TYPES.tableStyles,
        target: name2,
        targetMode: "Internal"
      });
      pkg.setRels(PRES_PART_NAME, presRels);
    }
    return;
  }
  const doc = parseXml(decode$1(part.data));
  if (allChildElements(doc.root, NAME_A_TBL_STYLE$1).some((style2) => getAttrValue(style2, qname("", "styleId", ""))?.trim().toUpperCase() === id2)) return;
  const style = parseXml(`<a:tblStyleLst xmlns:a="${NS.dml}">${definition}</a:tblStyleLst>`).root.children[0];
  if (style?.kind !== "element") throw new Error("builtin table style markup is not an element");
  if (doc.root.prefixDecls.get("a") !== NS.dml) style.prefixDecls.set("a", NS.dml);
  doc.root.children.push(style);
  part.data = encode$1(serializeXml(doc));
};
var MEDIA_IMAGE = /^\/ppt\/media\/image(\d+)\./;
var embedImagePart = (pkg, owner, bytes, format) => {
  let next = 1;
  for (const part of pkg.parts) {
    const match = part.name.match(MEDIA_IMAGE);
    if (match?.[1] !== void 0) next = Math.max(next, Number.parseInt(match[1], 10) + 1);
  }
  const extension = extensionForFormat(format);
  const contentType = contentTypeForFormat(format);
  setOpcDefault(pkg, extension, contentType);
  pkg.addPart(partName(`/ppt/media/image${next}.${extension}`), contentType, bytes);
  const rels = pkg.getRels(owner) ?? emptyRels();
  const id2 = nextRelId(rels.items.map((rel) => rel.id));
  rels.items.push({
    id: id2,
    type: REL_TYPES.image,
    target: `../media/image${next}.${extension}`,
    targetMode: "Internal"
  });
  pkg.setRels(owner, rels);
  return id2;
};
var createImageEmbedder = (pkg, owner, caller) => {
  const embedded = /* @__PURE__ */ new Map();
  const rasterFormat = (bytes) => {
    const format = detectImageFormat(bytes);
    if (format === null || format === "svg") throw new Error(`${caller}: picture fill bytes must be PNG, JPEG, GIF, BMP, TIFF or WebP`);
    return format;
  };
  return {
    check: (bytes) => {
      rasterFormat(bytes);
    },
    embed: (bytes) => {
      let id2 = embedded.get(bytes);
      if (id2 === void 0) {
        id2 = embedImagePart(pkg, owner, bytes, rasterFormat(bytes));
        embedded.set(bytes, id2);
      }
      return id2;
    }
  };
};
var NAME_STYLE = qname("p", "style", NS.pml);
var NAME_FONT_REF = qname("a", "fontRef", NS.dml);
var NAME_A_DEF_RPR = qname("a", "defRPr", NS.dml);
var NAME_A_END_PARA_RPR$1 = qname("a", "endParaRPr", NS.dml);
var NAME_A_LST_STYLE = qname("a", "lstStyle", NS.dml);
var NAME_P_TX_BODY_PML = qname("p", "txBody", NS.pml);
var NAME_P_TX_STYLES = qname("p", "txStyles", NS.pml);
var NAME_P_TITLE_STYLE = qname("p", "titleStyle", NS.pml);
var NAME_P_BODY_STYLE = qname("p", "bodyStyle", NS.pml);
var NAME_P_OTHER_STYLE = qname("p", "otherStyle", NS.pml);
var NAME_P_NV_SP_PR$1 = qname("p", "nvSpPr", NS.pml);
var NAME_P_NV_PR = qname("p", "nvPr", NS.pml);
var NAME_P_PH = qname("p", "ph", NS.pml);
var NAME_TX_BODY$3 = qname("p", "txBody", NS.pml);
var getRootRelPart = (pkg, type) => {
  for (const rel of pkg.rootRels()?.items ?? []) {
    if (rel.type !== type || rel.targetMode !== "Internal") continue;
    const part = pkg.getPart(resolveTarget("/", rel.target));
    if (part) return part;
  }
  return null;
};
var NS_CORE_PROPS = "http://schemas.openxmlformats.org/package/2006/metadata/core-properties";
var NS_DC = "http://purl.org/dc/elements/1.1/";
var NS_DCTERMS = "http://purl.org/dc/terms/";
var CORE_PROPS_PART_NAME = partName("/docProps/core.xml");
var CORE_PROPS_CONTENT_TYPE = "application/vnd.openxmlformats-package.core-properties+xml";
var CORE_PROP_FIELDS = [
  {
    key: "title",
    uri: NS_DC,
    prefix: "dc",
    local: "title"
  },
  {
    key: "subject",
    uri: NS_DC,
    prefix: "dc",
    local: "subject"
  },
  {
    key: "creator",
    uri: NS_DC,
    prefix: "dc",
    local: "creator"
  },
  {
    key: "keywords",
    uri: NS_CORE_PROPS,
    prefix: "cp",
    local: "keywords"
  },
  {
    key: "description",
    uri: NS_DC,
    prefix: "dc",
    local: "description"
  },
  {
    key: "lastModifiedBy",
    uri: NS_CORE_PROPS,
    prefix: "cp",
    local: "lastModifiedBy"
  },
  {
    key: "revision",
    uri: NS_CORE_PROPS,
    prefix: "cp",
    local: "revision"
  },
  {
    key: "created",
    uri: NS_DCTERMS,
    prefix: "dcterms",
    local: "created"
  },
  {
    key: "modified",
    uri: NS_DCTERMS,
    prefix: "dcterms",
    local: "modified"
  },
  {
    key: "category",
    uri: NS_CORE_PROPS,
    prefix: "cp",
    local: "category"
  }
];
var buildEmptyCorePropsRoot = () => {
  const prefixDecls = /* @__PURE__ */ new Map([
    ["cp", NS_CORE_PROPS],
    ["dc", NS_DC],
    ["dcterms", NS_DCTERMS]
  ]);
  return {
    kind: "element",
    name: qname("cp", "coreProperties", NS_CORE_PROPS),
    attrs: [],
    prefixDecls,
    children: []
  };
};
var setCoreProperties = (pres, values2) => {
  const pkg = pres[INTERNAL_PACKAGE];
  const part = getRootRelPart(pkg, REL_TYPES.coreProperties);
  let root;
  let doc;
  if (part) {
    doc = parseXml(decode$1(part.data));
    root = doc.root;
  } else {
    root = buildEmptyCorePropsRoot();
    doc = {
      kind: "document",
      decl: null,
      prolog: [],
      root,
      epilog: []
    };
  }
  for (const field of CORE_PROP_FIELDS) {
    if (!(field.key in values2)) continue;
    const value = values2[field.key] ?? null;
    const name2 = qname(field.prefix, field.local, field.uri);
    const existing = firstChildElement(root, name2);
    if (value === null) {
      if (existing) existing.children = [];
      continue;
    }
    if (existing) existing.children = [text(value)];
    else root.children.push(elem(name2, { children: [text(value)] }));
  }
  const bytes = encode$1(serializeXml(doc));
  if (part) {
    part.data = bytes;
    return;
  }
  pkg.removePart(CORE_PROPS_PART_NAME);
  pkg.contentTypes.overrides = pkg.contentTypes.overrides.filter((o) => !partNamesEqual(o.partName, CORE_PROPS_PART_NAME));
  pkg.contentTypes.overrides.push({
    partName: CORE_PROPS_PART_NAME,
    contentType: CORE_PROPS_CONTENT_TYPE
  });
  pkg.addPart(CORE_PROPS_PART_NAME, CORE_PROPS_CONTENT_TYPE, bytes);
  const rootRels = pkg.rootRels() ?? emptyRels();
  rootRels.items = rootRels.items.filter((r) => r.type !== REL_TYPES.coreProperties);
  const rId = nextRelId(rootRels.items.map((r) => r.id));
  rootRels.items.push({
    id: rId,
    type: REL_TYPES.coreProperties,
    target: "docProps/core.xml",
    targetMode: "Internal"
  });
  pkg.setRootRels(rootRels);
};
var NAME_A_GRAPHIC_TBL = qname("a", "graphic", NS.dml);
var NAME_A_GRAPHIC_DATA_TBL = qname("a", "graphicData", NS.dml);
var NAME_A_TBL = qname("a", "tbl", NS.dml);
var NAME_A_TC_PR = qname("a", "tcPr", NS.dml);
var NAME_A_TX_BODY_TBL = qname("a", "txBody", NS.dml);
var NAME_A_BODY_PR_TBL = qname("a", "bodyPr", NS.dml);
var NAME_A_TBL_STYLE = qname("a", "tblStyle", NS.dml);
var NAME_A_TC_TX_STYLE = qname("a", "tcTxStyle", NS.dml);
var NAME_A_TC_STYLE = qname("a", "tcStyle", NS.dml);
var NAME_A_TC_BDR = qname("a", "tcBdr", NS.dml);
var NAME_A_FONT = qname("a", "font", NS.dml);
var NAME_A_FONT_REF = qname("a", "fontRef", NS.dml);
var NAME_A_LATIN = qname("a", "latin", NS.dml);
var NAME_A_EA = qname("a", "ea", NS.dml);
var NAME_A_CS = qname("a", "cs", NS.dml);
var NAME_A_PRES = partName("/ppt/presentation.xml");
var findTblElement = (shape) => {
  if (shape[SHAPE_SNAPSHOT].kind !== "graphicFrame") return null;
  const graphic = firstChildElement(shape[SHAPE_ELEMENT], NAME_A_GRAPHIC_TBL);
  if (!graphic) return null;
  const graphicData = firstChildElement(graphic, NAME_A_GRAPHIC_DATA_TBL);
  if (!graphicData) return null;
  return firstChildElement(graphicData, NAME_A_TBL);
};
var NAME_A_GRID_COL = qname("a", "gridCol", NS.dml);
var ATTR_W_TBL = qname("", "w", "");
var ATTR_H_TBL = qname("", "h", "");
var tableRows = (tbl) => tbl.children.filter((c) => c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "tr");
var rowCells = (tr) => tr.children.filter((c) => c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "tc");
var buildCellHandle = (table, tc, row, col) => ({
  [CELL_TABLE]: table,
  [CELL_ELEMENT]: tc,
  [CELL_ROW]: row,
  [CELL_COL]: col
});
var getTableCells = (table) => {
  const tbl = findTblElement(table);
  if (!tbl) throw new Error("getTableCells: shape is not a table graphic frame");
  return tableRows(tbl).map((tr, rowIdx) => rowCells(tr).map((tc, colIdx) => buildCellHandle(table, tc, rowIdx, colIdx)));
};
var setTableStyleId = (table, styleId) => {
  const tbl = findTblElement(table);
  if (!tbl) throw new Error("setTableStyleId: shape is not a table graphic frame");
  const guid = styleId === null ? null : builtinTableStyleIdByName(styleId) ?? normalizeGuid(styleId, "setTableStyleId: styleId");
  const tblPr = ensureTblPr(tbl);
  tblPr.children = tblPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "tableStyleId"));
  if (guid !== null) {
    tblPr.children.push(elem(qname("a", "tableStyleId", NS.dml), { children: [text(guid)] }));
    ensureBuiltinTableStyleDefinition(table[SHAPE_SLIDE][INTERNAL_PACKAGE], guid);
  }
  commitSlideData(table[SHAPE_SLIDE]);
  refreshSlideData(table[SHAPE_SLIDE]);
};
var ensureTblPr = (tbl) => {
  let tblPr = firstChildElement(tbl, qname("a", "tblPr", NS.dml));
  if (tblPr === null) {
    tblPr = elem(qname("a", "tblPr", NS.dml));
    tbl.children.unshift(tblPr);
  }
  return tblPr;
};
var commitTableCell = (cell) => {
  const shape = cell[CELL_TABLE];
  commitSlideData(shape[SHAPE_SLIDE]);
  refreshSlideData(shape[SHAPE_SLIDE]);
};
var cellImageEmbedder = (cell, caller) => {
  const slide = cell[CELL_TABLE][SHAPE_SLIDE];
  return createImageEmbedder(slide[INTERNAL_PACKAGE], slide[SLIDE_PART_NAME], caller);
};
var ensureCellTxBody = (cell) => {
  const tc = cell[CELL_ELEMENT];
  let txBody = firstChildElement(tc, NAME_A_TX_BODY_TBL);
  if (txBody === null) {
    txBody = elem(NAME_A_TX_BODY_TBL);
    txBody.children.push(elem(qname("a", "bodyPr", NS.dml)));
    txBody.children.push(elem(qname("a", "lstStyle", NS.dml)));
    txBody.children.push(elem(qname("a", "p", NS.dml)));
    tc.children.unshift(txBody);
  }
  return txBody;
};
var ensureCellTcPr = (cell) => {
  const tc = cell[CELL_ELEMENT];
  let tcPr = firstChildElement(tc, NAME_A_TC_PR);
  if (tcPr === null) {
    tcPr = elem(NAME_A_TC_PR);
    tc.children.push(tcPr);
  }
  return tcPr;
};
var ATTR_GRID_SPAN = qname("", "gridSpan", "");
var ATTR_ROW_SPAN = qname("", "rowSpan", "");
var ATTR_H_MERGE = qname("", "hMerge", "");
var ATTR_V_MERGE = qname("", "vMerge", "");
var BORDER_SIDE_LOCALS = {
  left: "lnL",
  right: "lnR",
  top: "lnT",
  bottom: "lnB",
  tlToBr: "lnTlToBr",
  blToTr: "lnBlToTr"
};
var TCPR_CHILD_RANK = {
  lnL: 0,
  lnR: 1,
  lnT: 2,
  lnB: 3,
  lnTlToBr: 4,
  lnBlToTr: 5,
  cell3D: 6,
  noFill: 7,
  solidFill: 7,
  gradFill: 7,
  blipFill: 7,
  pattFill: 7,
  grpFill: 7,
  headers: 8,
  extLst: 9
};
var tcPrChildRank = (el) => el.name.namespaceURI === NS.dml ? TCPR_CHILD_RANK[el.name.localName] ?? 99 : 99;
var writeBorderLn = (tcPr, local, border) => {
  tcPr.children = tcPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === local));
  if (border === null) return;
  const lnAttrs = [];
  if (border.widthEmu !== null && border.widthEmu !== void 0) {
    const w = lineWidthEmu(border.widthEmu, "setTableCellBorders: widthEmu");
    lnAttrs.push(attr(qname("", "w", ""), String(w)));
  }
  const children = [];
  if (border.color !== null && border.color !== void 0) children.push(elem(qname("a", "solidFill", NS.dml), { children: [buildColorElement(border.color)] }));
  if (border.dash !== null && border.dash !== void 0) children.push(elem(qname("a", "prstDash", NS.dml), { attrs: [attr(qname("", "val", ""), border.dash)] }));
  insertChildByRank(tcPr, elem(qname("a", local, NS.dml), {
    attrs: lnAttrs,
    children
  }), tcPrChildRank);
};
var setTableCellBorders = (cell, sides) => {
  if (sides !== null) {
    for (const [side, border] of Object.entries(sides)) if (border?.dash != null) oneOf(border.dash, LINE_DASHES, `setTableCellBorders: ${side}.dash`);
  }
  const tcPr = ensureCellTcPr(cell);
  if (sides === null) for (const local of Object.values(BORDER_SIDE_LOCALS)) writeBorderLn(tcPr, local, null);
  else for (const [key, local] of Object.entries(BORDER_SIDE_LOCALS)) {
    const v = sides[key];
    if (v === void 0) continue;
    writeBorderLn(tcPr, local, v);
  }
  commitTableCell(cell);
};
var setTableCellAnchor = (cell, anchor) => {
  if (anchor !== null) oneOf(anchor, [
    "top",
    "center",
    "bottom"
  ], "setTableCellAnchor: anchor");
  const tcPr = ensureCellTcPr(cell);
  tcPr.attrs = tcPr.attrs.filter((a) => !(a.name.namespaceURI === "" && a.name.localName === "anchor"));
  if (anchor !== null) {
    const mapped = TEXT_ANCHORS[anchor];
    tcPr.attrs.push(attr(qname("", "anchor", ""), mapped));
  }
  commitTableCell(cell);
};
var setTableCellFill = (cell, color2) => {
  setSolidFill$1(ensureCellTcPr(cell), color2);
  commitTableCell(cell);
};
var setTableCellTextFormat = (cell, format, options) => {
  const images = cellImageEmbedder(cell, "setTableCellTextFormat");
  validateFormatEnums(format, "setTableCellTextFormat", images);
  const txBody = ensureCellTxBody(cell);
  if (options?.paragraphEnd !== void 0) formatTextBodyParagraphEnd(txBody, options.paragraphEnd, format, options.reset, images);
  else if (options?.range) formatTextBodyRange(txBody, format, options.range, options.reset, images);
  else applyValidatedFormatToAllRuns(txBody, format, options?.reset, images);
  commitTableCell(cell);
};
var setTableCellAlignment = (cell, align) => {
  const token = alignToken(align, "setTableCellAlignment");
  applyAlignmentTokenToAllParagraphs(ensureCellTxBody(cell), token);
  commitTableCell(cell);
};
var PRES_PART = partName("/ppt/presentation.xml");
var PRES_RELS = partName("/ppt/_rels/presentation.xml.rels");
var NAME_SLD_ID_LST = qname("p", "sldIdLst", NS.pml);
var NAME_SLD_ID = qname("p", "sldId", NS.pml);
var ATTR_ID$2 = qname("", "id", "");
var ATTR_R_ID = qname("r", "id", NS.officeDocRels);
var decoder = new TextDecoder();
var TEXT_DECODER = new TextDecoder();
var NAME_C_MEDIA_NODE = qname("p", "cMediaNode", NS.pml);
var NAME_C_TN$1 = qname("p", "cTn", NS.pml);
var NAME_ST_COND_LST$1 = qname("p", "stCondLst", NS.pml);
var NAME_COND$1 = qname("p", "cond", NS.pml);
var ATTR_VOL = qname("", "vol", "");
var ATTR_MUTE = qname("", "mute", "");
var ATTR_FULL_SCRN = qname("", "fullScrn", "");
var ATTR_FILL$1 = qname("", "fill", "");
var ATTR_SHOW_WHEN_STOPPED = qname("", "showWhenStopped", "");
var ATTR_NUM_SLD = qname("", "numSld", "");
var ATTR_REPEAT_COUNT = qname("", "repeatCount", "");
var ATTR_DELAY$1 = qname("", "delay", "");
var ATTR_EVT = qname("", "evt", "");
var ATTR_MASTER_REL = qname("", "masterRel", "");
var ATTR_CMD = qname("", "cmd", "");
var ATTR_NODE_TYPE$1 = qname("", "nodeType", "");
var ATTR_ID$1 = qname("", "id", "");
var ATTR_VAL$1 = qname("", "val", "");
var NAME_C_BHVR = qname("p", "cBhvr", NS.pml);
var NAME_TGT_EL = qname("p", "tgtEl", NS.pml);
var NAME_SP_TGT = qname("p", "spTgt", NS.pml);
var NAME_TN$1 = qname("p", "tn", NS.pml);
var NAME_CHILD_TN_LST$2 = qname("p", "childTnLst", NS.pml);
var NAME_NV_PIC_PR = qname("p", "nvPicPr", NS.pml);
var NAME_NV_PR = qname("p", "nvPr", NS.pml);
var NAME_EXT_LST$2 = qname("p", "extLst", NS.pml);
var NAME_EXT$2 = qname("p", "ext", NS.pml);
var NAME_P14_MEDIA = qname("p14", "media", NS.p14);
var NAME_P14_TRIM = qname("p14", "trim", NS.p14);
var NAME_P14_FADE = qname("p14", "fade", NS.p14);
var NAME_P14_BMK_LST = qname("p14", "bmkLst", NS.p14);
var NAME_P14_BMK = qname("p14", "bmk", NS.p14);
var NAME_P14_BMK_TGT = qname("p14", "bmkTgt", NS.p14);
var ATTR_URI$1 = qname("", "uri", "");
var ATTR_ST = qname("", "st", "");
var ATTR_END = qname("", "end", "");
var ATTR_IN = qname("", "in", "");
var ATTR_OUT = qname("", "out", "");
var ATTR_NAME$2 = qname("", "name", "");
var ATTR_TIME = qname("", "time", "");
var ATTR_SPID$1 = qname("", "spid", "");
var ATTR_BMK_NAME = qname("", "bmkName", "");
var NAME_SND_AC = qname("p", "sndAc", NS.pml);
var NAME_ST_SND = qname("p", "stSnd", NS.pml);
var NAME_END_SND = qname("p", "endSnd", NS.pml);
var NAME_SND = qname("p", "snd", NS.pml);
var ATTR_EMBED = qname("r", "embed", NS.officeDocRels);
var ATTR_NAME$1 = qname("", "name", "");
var ATTR_LOOP = qname("", "loop", "");
var findNotesPartName = (slide) => {
  const rels = slide[INTERNAL_PACKAGE].getRels(slide[SLIDE_PART_NAME]);
  if (!rels) return null;
  const notesRel = rels.items.find((r) => r.type === REL_TYPES.notesSlide);
  if (!notesRel) return null;
  return notesRel.target.startsWith("/") ? partName(notesRel.target) : resolveTarget(slide[SLIDE_PART_NAME], notesRel.target);
};
var getSlideNotes = (slide) => {
  const notesPartName = findNotesPartName(slide);
  if (notesPartName === null) return null;
  const part = slide[INTERNAL_PACKAGE].getPart(notesPartName);
  if (part === null) return null;
  const root = parseXml(decode$1(part.data)).root;
  const cSld = firstChildElement(root, NAME_CSLD);
  if (!cSld) return null;
  const spTree = firstChildElement(cSld, NAME_SP_TREE);
  if (!spTree) return null;
  for (const child of spTree.children) {
    if (child.kind !== "element" || child.name.namespaceURI !== NS.pml) continue;
    if (child.name.localName !== "sp") continue;
    const nvSpPr = firstChildElement(child, qname("p", "nvSpPr", NS.pml));
    if (!nvSpPr) continue;
    const nvPr = firstChildElement(nvSpPr, qname("p", "nvPr", NS.pml));
    if (!nvPr) continue;
    const ph = firstChildElement(nvPr, qname("p", "ph", NS.pml));
    if (!ph || getAttrValue(ph, qname("", "type", "")) !== "body") continue;
    const txBody = firstChildElement(child, qname("p", "txBody", NS.pml));
    if (!txBody) continue;
    return textBodyText(txBody);
  }
  return null;
};
var appendSlideNotes = (slide, text2) => {
  const existing = getSlideNotes(slide);
  setSlideNotes(slide, existing === null || existing.length === 0 ? text2 : `${existing}
${text2}`);
};
var setSlideNotes = (slide, value, options = {}) => {
  const pkg = slide[INTERNAL_PACKAGE];
  const notesPartName = findNotesPartName(slide);
  if (notesPartName !== null) {
    const part = pkg.getPart(notesPartName);
    if (part === null) throw new Error(`notes rel points at missing part ${notesPartName}`);
    const doc2 = parseXml(decode$1(part.data));
    const cSld = firstChildElement(doc2.root, NAME_CSLD);
    if (!cSld) throw new Error("notesSlide has no <p:cSld>");
    const spTree = firstChildElement(cSld, NAME_SP_TREE);
    if (!spTree) throw new Error("notesSlide has no <p:spTree>");
    for (const child of spTree.children) {
      if (child.kind !== "element" || child.name.namespaceURI !== NS.pml) continue;
      if (child.name.localName !== "sp") continue;
      const nvSpPr = firstChildElement(child, qname("p", "nvSpPr", NS.pml));
      if (!nvSpPr) continue;
      const nvPr = firstChildElement(nvSpPr, qname("p", "nvPr", NS.pml));
      if (!nvPr) continue;
      const ph = firstChildElement(nvPr, qname("p", "ph", NS.pml));
      if (!ph || getAttrValue(ph, qname("", "type", "")) !== "body") continue;
      const txBody = firstChildElement(child, qname("p", "txBody", NS.pml));
      if (!txBody) continue;
      if (options.preserveFormatting || options.range || options.newlines) editTextBody(txBody, value, options.range, options.newlines ?? "paragraph");
      else setTextBody(txBody, value);
      part.data = encode$1(serializeXml(doc2));
      return;
    }
    throw new Error("notesSlide has no body placeholder to fill");
  }
  if (options.range) validateTextRange("", options.range, "setSlideNotes");
  const notesMasterPart = pkg.parts.find((p) => p.contentType.endsWith("notesMaster+xml"));
  let nextN = 1;
  const pattern = /^\/ppt\/notesSlides\/notesSlide(\d+)\.xml$/;
  for (const p of pkg.parts) {
    const m2 = p.name.match(pattern);
    if (m2?.[1] !== void 0) {
      const n2 = Number.parseInt(m2[1], 10);
      if (Number.isFinite(n2) && n2 >= nextN) nextN = n2 + 1;
    }
  }
  const notesName = partName(`/ppt/notesSlides/notesSlide${nextN}.xml`);
  const doc = buildEmptyNotesSlide(options.newlines === "break" ? "" : value);
  pkg.addPart(notesName, "application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml", encode$1(serializeXml(doc)));
  const notesRels = emptyRels();
  const slideBase = slide[SLIDE_PART_NAME].split("/").pop() ?? "slide.xml";
  notesRels.items.push({
    id: "rId1",
    type: REL_TYPES.slide,
    target: `../slides/${slideBase}`,
    targetMode: "Internal"
  });
  if (notesMasterPart) {
    const notesMasterBase = notesMasterPart.name.split("/").pop() ?? "notesMaster1.xml";
    notesRels.items.push({
      id: "rId2",
      type: REL_TYPES.notesMaster,
      target: `../notesMasters/${notesMasterBase}`,
      targetMode: "Internal"
    });
  }
  pkg.setRels(notesName, notesRels);
  const slideRels = pkg.getRels(slide[SLIDE_PART_NAME]) ?? emptyRels();
  const existingIds = slideRels.items.map((r) => r.id);
  let n = 1;
  while (existingIds.includes(`rId${n}`)) n++;
  slideRels.items.push({
    id: `rId${n}`,
    type: REL_TYPES.notesSlide,
    target: `../notesSlides/notesSlide${nextN}.xml`,
    targetMode: "Internal"
  });
  pkg.setRels(slide[SLIDE_PART_NAME], slideRels);
  if (options.newlines === "break") setSlideNotes(slide, value, options);
};
var PARAGRAPH_PROPS = /* @__PURE__ */ new Set([
  "pPr",
  "defPPr",
  ...Array.from({ length: 9 }, (_, i) => `lvl${i + 1}pPr`)
]);
var NAME_SLD_SZ_FN = qname("p", "sldSz", NS.pml);
var ATTR_CX$1 = qname("", "cx", "");
var ATTR_CY$1 = qname("", "cy", "");
var ATTR_TYPE = qname("", "type", "");
var NAME_SLD_ID_LST_FN = qname("p", "sldIdLst", NS.pml);
var SLIDE_SIZE_4_3 = {
  width: emu(9144e3),
  height: emu(6858e3),
  type: "screen4x3"
};
var SLIDE_SIZE_16_9 = {
  width: emu(12192e3),
  height: emu(6858e3),
  type: "screen16x9"
};
var SLIDE_SIZE_16_10 = {
  width: emu(12192e3),
  height: emu(762e4),
  type: "screen16x10"
};
var ARTISTIC_EFFECT_BY_ELEMENT = new Map([
  "marker",
  "pencilGrayscale",
  "pencilSketch",
  "lineDrawing",
  "chalkSketch",
  "paintStrokes",
  "paintBrush",
  "glowDiffused",
  "blur",
  "lightScreen",
  "watercolorSponge",
  "filmGrain",
  "glass",
  "cement",
  "texturizer",
  "crisscrossEtching",
  "pastelsSmooth",
  "plasticWrap",
  "cutout",
  "photocopy",
  "glowEdges"
].map((effect) => [`artistic${effect[0].toUpperCase()}${effect.slice(1)}`, effect]).concat([["artisticMosiaicBubbles", "mosaicBubbles"]]));
var NAME_LUM = qname("a", "lum", NS.dml);
var NAME_SRC_RECT_FN = qname("a", "srcRect", NS.dml);
NS.dml;
var ATTR_CROP_L = qname("", "l", "");
var ATTR_CROP_T = qname("", "t", "");
var ATTR_CROP_R = qname("", "r", "");
var ATTR_CROP_B = qname("", "b", "");
var NAME_PAR = qname("p", "par", NS.pml);
var NAME_C_TN = qname("p", "cTn", NS.pml);
var NAME_CHILD_TN_LST$1 = qname("p", "childTnLst", NS.pml);
var NAME_ST_COND_LST = qname("p", "stCondLst", NS.pml);
var NAME_COND = qname("p", "cond", NS.pml);
var NAME_BLD_LST = qname("p", "bldLst", NS.pml);
var NAME_TN = qname("p", "tn", NS.pml);
var ATTR_ID = qname("", "id", "");
var ATTR_FILL = qname("", "fill", "");
var ATTR_DELAY = qname("", "delay", "");
var ATTR_NODE_TYPE = qname("", "nodeType", "");
var ATTR_GRP_ID$1 = qname("", "grpId", "");
var ATTR_SPID = qname("", "spid", "");
var ATTR_VAL = qname("", "val", "");
var ATTR_ID_FN = qname("", "id", "");
var ATTR_GRP_ID_FN = qname("", "grpId", "");
var NAME_CHILD_TN_LST = qname("p", "childTnLst", NS.pml);
var NAME_CTN = qname("p", "cTn", NS.pml);
var ATTR_VAL_FN = qname("", "val", "");
var ATTR_SPID_FN = qname("", "spid", "");
var NAME_TX_BODY$2 = qname("p", "txBody", NS.pml);
var NAME_A_P = qname("a", "p", NS.dml);
var NAME_A_R = qname("a", "r", NS.dml);
var NAME_A_RPR = qname("a", "rPr", NS.dml);
var NAME_A_T = qname("a", "t", NS.dml);
var NAME_A_END_PARA_RPR = qname("a", "endParaRPr", NS.dml);
var paragraphsOf = (txBody) => txBody.children.filter((c) => c.kind === "element" && c.name.namespaceURI === NAME_A_P.namespaceURI && c.name.localName === "p");
var requireParagraphTextBody = (target) => {
  if (!(CELL_ELEMENT in target)) return requireTxBody(target);
  const body = firstChildElement(target[CELL_ELEMENT], qname("a", "txBody", NS.dml));
  if (!body) throw new Error("table cell has no <a:txBody>");
  return body;
};
var requireParagraph = (shape, paragraphIndex) => {
  const paragraphs = paragraphsOf(requireParagraphTextBody(shape));
  const paragraph = paragraphs[paragraphIndex];
  if (!paragraph) throw new RangeError(`paragraph index ${paragraphIndex} out of range (have ${paragraphs.length})`);
  return paragraph;
};
var NAME_A_PPR = qname("a", "pPr", NS.dml);
var ATTR_LVL = qname("", "lvl", "");
var ATTR_ALGN_FN = qname("", "algn", "");
var ensurePPr = (paragraph) => {
  const existing = firstChildElement(paragraph, NAME_A_PPR);
  if (existing !== null) return existing;
  const fresh = elem(NAME_A_PPR);
  paragraph.children.unshift(fresh);
  return fresh;
};
var PPR_CHILD_RANK = {
  lnSpc: 0,
  spcBef: 1,
  spcAft: 2,
  buClrTx: 3,
  buClr: 3,
  buSzTx: 4,
  buSzPct: 4,
  buSzPts: 4,
  buFontTx: 5,
  buFont: 5,
  buNone: 6,
  buAutoNum: 6,
  buChar: 6,
  tabLst: 7,
  defRPr: 8,
  extLst: 9
};
var pPrChildRank = (el) => el.name.namespaceURI === NS.dml ? PPR_CHILD_RANK[el.name.localName] ?? 99 : 99;
var setParagraphLineSpacing = (shape, paragraphIndex, spacing) => {
  const pPr = ensurePPr(requireParagraph(shape, paragraphIndex));
  pPr.children = pPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && c.name.localName === "lnSpc"));
  if (spacing !== null) {
    if (!Number.isFinite(spacing.value) || spacing.value < 0) throw new RangeError(`line spacing value must be a non-negative number, got ${spacing.value}`);
    const inner = spacing.kind === "pct" ? elem(qname("a", "spcPct", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round(spacing.value * 1e5)))] }) : elem(qname("a", "spcPts", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round(spacing.value * 100)))] });
    insertChildByRank(pPr, elem(qname("a", "lnSpc", NS.dml), { children: [inner] }), pPrChildRank);
  }
  commitAndRefresh(CELL_TABLE in shape ? shape[CELL_TABLE] : shape);
};
var COLOR_TRANSFORM_FLAGS = /* @__PURE__ */ new Set([
  "gray",
  "inv",
  "comp",
  "gamma",
  "invGamma"
]);
var COLOR_TRANSFORM_VALUES = /* @__PURE__ */ new Set([
  "lum",
  "lumMod",
  "lumOff",
  "shade",
  "tint",
  "sat",
  "satMod",
  "satOff",
  "hue",
  "hueMod",
  "hueOff",
  "red",
  "redMod",
  "redOff",
  "green",
  "greenMod",
  "greenOff",
  "blue",
  "blueMod",
  "blueOff",
  "alpha",
  "alphaMod",
  "alphaOff"
]);
var readColorPercentage = (raw) => {
  const value = raw.trim();
  if (!value.endsWith("%") && /[.eE]/.test(value)) {
    const number = Number(value);
    if (Number.isFinite(number) && Math.abs(number) <= 1) return number;
  }
  return readDrawingmlPercentage(value, NaN);
};
var readColorAngleDegrees = (raw) => {
  const trimmed = raw.trim();
  if (!trimmed) return NaN;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value / 6e4 : NaN;
};
var parseColorTransforms = (colorEl) => {
  const out = [];
  for (const child of colorEl.children) {
    if (child.kind !== "element" || child.name.namespaceURI !== NS.dml) continue;
    const local = child.name.localName;
    if (COLOR_TRANSFORM_FLAGS.has(local)) {
      out.push({ kind: local });
      continue;
    }
    if (!COLOR_TRANSFORM_VALUES.has(local)) continue;
    const raw = getAttrValue(child, qname("", "val", ""));
    if (raw === null) continue;
    const n = local === "hue" || local === "hueOff" ? readColorAngleDegrees(raw) : readColorPercentage(raw);
    if (!Number.isFinite(n)) continue;
    out.push({
      kind: local,
      val: n
    });
  }
  return out;
};
var hexToRgb01 = (hex) => {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  return [
    Number.parseInt(h.slice(0, 2), 16) / 255,
    Number.parseInt(h.slice(2, 4), 16) / 255,
    Number.parseInt(h.slice(4, 6), 16) / 255
  ];
};
var rgb01ToHex = (r, g, b) => {
  const clamp2 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const part = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${part(clamp2(r))}${part(clamp2(g))}${part(clamp2(b))}`;
};
var rgbToHsl = (r, g, b) => {
  const max2 = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max2 + min) / 2;
  if (max2 === min) return [
    0,
    0,
    l
  ];
  const d = max2 - min;
  const s = l > 0.5 ? d / (2 - max2 - min) : d / (max2 + min);
  let h;
  if (max2 === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max2 === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [
    h / 6,
    s,
    l
  ];
};
var hueToRgb = (p, q, t) => {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
};
var hslToRgb = (h, s, l) => {
  if (s === 0) return [
    l,
    l,
    l
  ];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hueToRgb(p, q, h + 1 / 3),
    hueToRgb(p, q, h),
    hueToRgb(p, q, h - 1 / 3)
  ];
};
var srgbToLinear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
var linearToSrgb = (c) => c <= 31308e-7 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
var clamp01 = (v) => Math.max(0, Math.min(1, v));
var mapChannels = (rgb, f) => [
  clamp01(f(rgb[0])),
  clamp01(f(rgb[1])),
  clamp01(f(rgb[2]))
];
var inLinearLight = (rgb, f) => mapChannels(rgb, (c) => linearToSrgb(clamp01(f(srgbToLinear(c)))));
var RGB_CHANNEL = {
  red: 0,
  green: 1,
  blue: 2
};
var adjustLinearChannel = (rgb, channel, f) => {
  const out = [
    rgb[0],
    rgb[1],
    rgb[2]
  ];
  const index = RGB_CHANNEL[channel];
  out[index] = linearToSrgb(clamp01(f(srgbToLinear(rgb[index]))));
  return out;
};
var adjustHsl = (rgb, f) => {
  const [h, s, l] = f(rgbToHsl(rgb[0], rgb[1], rgb[2]));
  return mapChannels(hslToRgb((h % 1 + 1) % 1, Math.max(0, s), clamp01(l)), (c) => c);
};
var applyColorTransforms = (hex, transforms) => {
  if (transforms.length === 0) return hex;
  let rgb = hexToRgb01(hex);
  for (const t of transforms) switch (t.kind) {
    case "tint":
      rgb = inLinearLight(rgb, (c) => c * t.val + (1 - t.val));
      break;
    case "shade":
      rgb = inLinearLight(rgb, (c) => c * t.val);
      break;
    case "sat":
      rgb = adjustHsl(rgb, ([h, , l]) => [
        h,
        t.val,
        l
      ]);
      break;
    case "satMod":
    case "satOff":
      rgb = adjustHsl(rgb, ([h, s, l]) => [
        h,
        t.kind === "satMod" ? s * t.val : s + t.val,
        l
      ]);
      break;
    case "lum":
      rgb = adjustHsl(rgb, ([h, s]) => [
        h,
        s,
        t.val
      ]);
      break;
    case "lumMod":
    case "lumOff":
      rgb = adjustHsl(rgb, ([h, s, l]) => [
        h,
        s,
        t.kind === "lumMod" ? l * t.val : l + t.val
      ]);
      break;
    case "hue":
      rgb = adjustHsl(rgb, ([, s, l]) => [
        t.val / 360,
        s,
        l
      ]);
      break;
    case "hueMod":
      rgb = adjustHsl(rgb, ([h, s, l]) => [
        h * t.val,
        s,
        l
      ]);
      break;
    case "hueOff":
      rgb = adjustHsl(rgb, ([h, s, l]) => [
        h + t.val / 360,
        s,
        l
      ]);
      break;
    case "comp":
      rgb = adjustHsl(rgb, ([h, s, l]) => [
        h + 0.5,
        s,
        l
      ]);
      break;
    case "red":
    case "green":
    case "blue":
      rgb = adjustLinearChannel(rgb, t.kind, () => t.val);
      break;
    case "redMod":
      rgb = adjustLinearChannel(rgb, "red", (c) => c * t.val);
      break;
    case "greenMod":
      rgb = adjustLinearChannel(rgb, "green", (c) => c * t.val);
      break;
    case "blueMod":
      rgb = adjustLinearChannel(rgb, "blue", (c) => c * t.val);
      break;
    case "redOff":
      rgb = adjustLinearChannel(rgb, "red", (c) => c + t.val);
      break;
    case "greenOff":
      rgb = adjustLinearChannel(rgb, "green", (c) => c + t.val);
      break;
    case "blueOff":
      rgb = adjustLinearChannel(rgb, "blue", (c) => c + t.val);
      break;
    case "inv":
      rgb = mapChannels(rgb, (c) => 1 - c);
      break;
    case "gray": {
      const y = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
      rgb = [
        y,
        y,
        y
      ];
      break;
    }
    case "gamma":
      rgb = mapChannels(rgb, linearToSrgb);
      break;
    case "invGamma":
      rgb = mapChannels(rgb, srgbToLinear);
      break;
    case "alpha":
    case "alphaMod":
    case "alphaOff":
      break;
    default:
      throw new TypeError(`unhandled color transform: ${JSON.stringify(t)}`);
  }
  return rgb01ToHex(rgb[0], rgb[1], rgb[2]);
};
var SCHEME_TOKEN_TO_THEME_KEY = {
  tx1: "dark1",
  dk1: "dark1",
  bg1: "light1",
  lt1: "light1",
  tx2: "dark2",
  dk2: "dark2",
  bg2: "light2",
  lt2: "light2",
  accent1: "accent1",
  accent2: "accent2",
  accent3: "accent3",
  accent4: "accent4",
  accent5: "accent5",
  accent6: "accent6",
  hlink: "hyperlink",
  folHlink: "followedHyperlink"
};
var resolveSchemeToken = (token, theme, clrMap) => {
  if (!theme) return null;
  const key = SCHEME_TOKEN_TO_THEME_KEY[clrMap?.[token] ?? token] ?? SCHEME_TOKEN_TO_THEME_KEY[token];
  if (!key) return null;
  const hex = theme[key];
  if (typeof hex !== "string") return null;
  const normalized = hex.startsWith("#") ? hex : `#${hex}`;
  return /^#[0-9A-Fa-f]{6}$/.test(normalized) ? normalized.toUpperCase() : null;
};
var resolveDrawingColor = (colorEl, theme, clrMap) => {
  if (colorEl.name.namespaceURI !== NS.dml) return null;
  const local = colorEl.name.localName;
  let baseHex = null;
  if (local === "srgbClr") {
    const v = getAttrValue(colorEl, qname("", "val", ""));
    if (v) baseHex = `#${v.toUpperCase()}`;
  } else if (local === "scrgbClr") {
    const r = readColorPercentage(getAttrValue(colorEl, qname("", "r", "")) ?? "");
    const g = readColorPercentage(getAttrValue(colorEl, qname("", "g", "")) ?? "");
    const b = readColorPercentage(getAttrValue(colorEl, qname("", "b", "")) ?? "");
    if ([
      r,
      g,
      b
    ].every(Number.isFinite)) baseHex = rgb01ToHex(linearToSrgb(r), linearToSrgb(g), linearToSrgb(b));
  } else if (local === "hslClr") {
    const hue = readColorAngleDegrees(getAttrValue(colorEl, qname("", "hue", "")) ?? "");
    const sat = readColorPercentage(getAttrValue(colorEl, qname("", "sat", "")) ?? "");
    const lum = readColorPercentage(getAttrValue(colorEl, qname("", "lum", "")) ?? "");
    if ([
      hue,
      sat,
      lum
    ].every(Number.isFinite)) {
      const [r, g, b] = hslToRgb((hue / 360 % 1 + 1) % 1, sat, lum);
      baseHex = rgb01ToHex(r, g, b);
    }
  } else if (local === "schemeClr") {
    const v = getAttrValue(colorEl, qname("", "val", ""));
    if (v) baseHex = resolveSchemeToken(v, theme, clrMap);
  } else if (local === "sysClr") {
    const last = getAttrValue(colorEl, qname("", "lastClr", ""));
    if (last) baseHex = `#${last.toUpperCase()}`;
  } else if (local === "prstClr") {
    const v = getAttrValue(colorEl, qname("", "val", ""));
    if (v) baseHex = resolveDrawingMLPresetColor(v);
  }
  if (!baseHex) return null;
  return applyColorTransforms(baseHex, parseColorTransforms(colorEl));
};
var clearBackgroundFill = (shape) => {
  const element = shape[SHAPE_ELEMENT];
  element.attrs = element.attrs.filter((a) => a.name.localName !== "useBgFill" || a.name.namespaceURI !== "");
};
var setShapeFill = (shape, color2) => {
  setSolidFill$1(requireSpPr(shape), color2);
  clearBackgroundFill(shape);
  commitAndRefresh(shape);
};
var setShapeNoStroke = (shape) => {
  setNoStroke(requireSpPr(shape));
  commitAndRefresh(shape);
};
var NAME_P_NV_SP_PR = qname("p", "nvSpPr", NS.pml);
var NAME_P_C_NV_SP_PR = qname("p", "cNvSpPr", NS.pml);
var ATTR_TX_BOX = qname("", "txBox", "");
var removeShapeEffect = (shape, localName) => {
  const spPr = requireSpPr(shape);
  removeEffect(spPr, localName);
  const style = firstChildElement(shape[SHAPE_ELEMENT], qname("p", "style", NS.pml));
  const effectRef = style && firstChildElement(style, qname("a", "effectRef", NS.dml));
  if (effectRef !== null && getAttrValue(effectRef, qname("", "idx", "")) !== "0" && firstChildElement(spPr, qname("a", "effectLst", NS.dml)) === null) {
    const at = spPr.children.findIndex((c) => c.kind === "element" && c.name.namespaceURI === NS.dml && [
      "scene3d",
      "sp3d",
      "extLst"
    ].includes(c.name.localName));
    const list = elem(qname("a", "effectLst", NS.dml), { children: [] });
    if (at === -1) spPr.children.push(list);
    else spPr.children.splice(at, 0, list);
  }
  commitAndRefresh(shape);
};
var setShapeShadow = (shape, options = {}) => {
  if (options === null) {
    removeShapeEffect(shape, "outerShdw");
    return;
  }
  setShadow(requireSpPr(shape), options);
  commitAndRefresh(shape);
};
var NAME_TX_BODY$1 = qname("p", "txBody", NS.pml);
var setShapeText = (shape, value, options = {}) => {
  const txBody = ensureTxBody(shape);
  if (typeof value === "object") {
    transformTextBodyCase(txBody, value.case, options.range);
    if (options.bullets !== void 0) applyBulletToAllParagraphs(txBody, options.bullets);
  } else if (options.preserveFormatting || options.range) {
    editTextBody(txBody, value, options.range, options.newlines);
    if (options.bullets !== void 0) applyBulletToAllParagraphs(txBody, options.bullets);
  } else setTextBody(txBody, value, options.bullets, options.newlines);
  commitAndRefresh(shape);
};
var NAME_A_BODY_PR = qname("a", "bodyPr", NS.dml);
var AUTO_FIT_LOCALS = /* @__PURE__ */ new Set([
  "noAutofit",
  "normAutofit",
  "spAutoFit"
]);
var requireBodyPr = (shape) => {
  const txBody = requireTxBody(shape);
  let bodyPr = firstChildElement(txBody, NAME_A_BODY_PR);
  if (bodyPr === null) {
    bodyPr = elem(NAME_A_BODY_PR);
    txBody.children.unshift(bodyPr);
  }
  return bodyPr;
};
var setShapeTextAutoFit = (shape, mode) => {
  oneOf(mode, [
    "none",
    "normal",
    "shape"
  ], "setShapeTextAutoFit: mode");
  const bodyPr = requireBodyPr(shape);
  bodyPr.children = bodyPr.children.filter((c) => !(c.kind === "element" && c.name.namespaceURI === NS.dml && AUTO_FIT_LOCALS.has(c.name.localName)));
  const local = {
    none: "noAutofit",
    normal: "normAutofit",
    shape: "spAutoFit"
  }[mode];
  insertChildByRank(bodyPr, elem(qname("a", local, NS.dml)), bodyPrChildRank);
  commitAndRefresh(shape);
};
var setShapeTextAnchor = (shape, anchor, options = {}) => {
  oneOf(anchor, [
    "top",
    "center",
    "bottom"
  ], "setShapeTextAnchor: anchor");
  const txBody = ensureTxBody(shape);
  let bodyPr = firstChildElement(txBody, NAME_A_BODY_PR);
  if (bodyPr === null) {
    bodyPr = elem(NAME_A_BODY_PR);
    txBody.children.unshift(bodyPr);
  }
  const token = TEXT_ANCHORS[anchor];
  const ATTR_ANCHOR2 = qname("", "anchor", "");
  bodyPr.attrs = bodyPr.attrs.filter((a) => !(a.name.namespaceURI === "" && a.name.localName === "anchor"));
  bodyPr.attrs.push(attr(ATTR_ANCHOR2, token));
  if (options.centered !== void 0) {
    bodyPr.attrs = bodyPr.attrs.filter((a) => !(a.name.namespaceURI === "" && a.name.localName === "anchorCtr"));
    if (options.centered !== null) bodyPr.attrs.push(attr(qname("", "anchorCtr", ""), options.centered ? "1" : "0"));
  }
  commitAndRefresh(shape);
};
var setShapeTextMargins = (shape, margins) => {
  const txBody = requireTxBody(shape);
  let bodyPr = firstChildElement(txBody, NAME_A_BODY_PR);
  if (bodyPr === null) {
    bodyPr = elem(NAME_A_BODY_PR);
    txBody.children.unshift(bodyPr);
  }
  const writes = [];
  if (margins.left !== void 0) writes.push({
    name: "lIns",
    value: margins.left
  });
  if (margins.top !== void 0) writes.push({
    name: "tIns",
    value: margins.top
  });
  if (margins.right !== void 0) writes.push({
    name: "rIns",
    value: margins.right
  });
  if (margins.bottom !== void 0) writes.push({
    name: "bIns",
    value: margins.bottom
  });
  const localsToClear = new Set(writes.map((w) => w.name));
  bodyPr.attrs = bodyPr.attrs.filter((a) => !(a.name.namespaceURI === "" && localsToClear.has(a.name.localName)));
  for (const w of writes) {
    const emu2 = emuCoordinate32(w.value, `setShapeTextMargins: ${w.name}`);
    bodyPr.attrs.push(attr(qname("", w.name, ""), String(emu2)));
  }
  commitAndRefresh(shape);
};
var setShapeAlignment = (shape, align) => {
  const token = alignToken(align, "setShapeAlignment");
  applyAlignmentTokenToAllParagraphs(ensureTxBody(shape), token);
  commitAndRefresh(shape);
};
var setShapeTextFormat = (shape, format, options) => {
  if (shape[SHAPE_SNAPSHOT].kind !== "shape") requireTxBody(shape);
  const existing = firstChildElement(shape[SHAPE_ELEMENT], NAME_TX_BODY$1);
  const body = existing ?? createTxBody();
  const slide = shape[SHAPE_SLIDE];
  const images = createImageEmbedder(slide[INTERNAL_PACKAGE], slide[SLIDE_PART_NAME], "setShapeTextFormat");
  if (options?.paragraphEnd !== void 0) formatTextBodyParagraphEnd(body, options.paragraphEnd, format, options.reset, images);
  else if (options?.range) formatTextBodyRange(body, format, options.range, options.reset, images);
  else applyFormatToAllRuns(body, format, "setShapeTextFormat", options?.reset, images);
  if (!existing) {
    if (options?.range) return;
    shape[SHAPE_ELEMENT].children.push(body);
  }
  commitAndRefresh(shape);
};
var ATTR_GRP_ID = qname("", "grpId", "");
var addSlideTextBox = (slide, opts) => {
  return appendAndReturnNewShape(slide, buildTextBox({
    id: nextShapeId(slide),
    ...opts.name !== void 0 ? { name: opts.name } : {},
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    text: opts.text
  }));
};
var addSlideShape = (slide, opts) => {
  return appendAndReturnNewShape(slide, buildShape({
    id: nextShapeId(slide),
    ...opts.name !== void 0 ? { name: opts.name } : {},
    preset: opts.preset,
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    ...opts.text !== void 0 ? { text: opts.text } : {},
    ...opts.textAnchor !== void 0 ? { textAnchor: opts.textAnchor } : {}
  }));
};
var addSlideLine = (slide, opts) => {
  return appendAndReturnNewShape(slide, buildConnector({
    id: nextShapeId(slide),
    ...opts.name !== void 0 ? { name: opts.name } : {},
    from: opts.from,
    to: opts.to,
    ...opts.color !== void 0 ? { color: opts.color } : {},
    ...opts.widthEmu !== void 0 ? { widthEmu: opts.widthEmu } : {}
  }));
};
var addSlideTable = (slide, opts) => {
  const textColorHex = resolveDeckBodyTextColor(slide);
  const frame = buildTable({
    id: nextShapeId(slide),
    ...opts.name !== void 0 ? { name: opts.name } : {},
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    rows: opts.rows,
    ...opts.colWidths !== void 0 ? { colWidths: opts.colWidths } : {},
    ...opts.rowHeights !== void 0 ? { rowHeights: opts.rowHeights } : {},
    ...opts.firstRow !== void 0 ? { firstRow: opts.firstRow } : {},
    ...opts.bandRow !== void 0 ? { bandRow: opts.bandRow } : {},
    ...textColorHex !== null ? { textColorHex } : {}
  });
  ensureBuiltinTableStyleDefinition(slide[INTERNAL_PACKAGE], DEFAULT_TABLE_STYLE_ID);
  return appendAndReturnNewShape(slide, frame);
};
var buildSlideData = (pkg, partNameValue, bytes) => {
  const doc = parseXml(decode$1(bytes));
  const part = readSlidePart(doc.root);
  const shapes = [];
  const slide = {
    [INTERNAL_PACKAGE]: pkg,
    [SLIDE_PART_NAME]: partNameValue,
    [SLIDE_DOCUMENT]: doc,
    [SLIDE_PART]: part,
    [SLIDE_SHAPES]: shapes
  };
  for (const snap of part.shapes) shapes.push({
    [SHAPE_SLIDE]: slide,
    [SHAPE_ELEMENT]: snap.element,
    [SHAPE_SNAPSHOT]: snap
  });
  return slide;
};
var getSlides = (pres) => {
  const cached = pres._slidesCache;
  if (cached !== null) return cached;
  return refreshSlideOrder(pres);
};
var refreshSlideOrder = (pres) => {
  const previous = new Map((pres._slidesCache ?? []).map((slide) => [slide[SLIDE_PART_NAME], slide]));
  const pkg = pres[INTERNAL_PACKAGE];
  const presPart = pkg.getPart(PRES_PART_NAME);
  if (presPart === null) {
    const empty = [];
    pres._slidesCache = empty;
    return empty;
  }
  const presRels = pkg.getRels(PRES_PART_NAME);
  if (presRels === null) {
    const empty = [];
    pres._slidesCache = empty;
    return empty;
  }
  const presRoot = parseXml(decode$1(presPart.data)).root;
  const presModel = readPresentationPart(presRoot);
  const out = [];
  const relsById = new Map(presRels.items.map((rel) => [rel.id, rel]));
  for (const sld of presModel.slides) {
    const rel = relsById.get(sld.rId);
    if (!rel) throw new Error(`presentation.xml.rels missing entry for ${sld.rId}`);
    const slideName = resolveTarget(PRES_PART_NAME, rel.target);
    const slidePart = pkg.getPart(slideName);
    if (slidePart === null) throw new Error(`slide part ${slideName} not found`);
    out.push(previous.get(slideName) ?? buildSlideData(pkg, slideName, slidePart.data));
  }
  pres._slidesCache = out;
  return out;
};
var ATTR_SHOW = qname("", "show", "");
var ATTR_SHOW_MASTER_SHAPES = qname("", "showMasterSp", "");
var NS_P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main";
var NAME_EXT_LST$1 = qname("p", "extLst", NS.pml);
var NAME_P_EXT = qname("p", "ext", NS.pml);
var NAME_P14_SECTION_LST = qname("p14", "sectionLst", NS_P14);
var NAME_P14_SECTION = qname("p14", "section", NS_P14);
var NAME_P14_SLD_ID_LST = qname("p14", "sldIdLst", NS_P14);
var NAME_P14_SLD_ID = qname("p14", "sldId", NS_P14);
var ATTR_URI = qname("", "uri", "");
var ATTR_NAME_SEC = qname("", "name", "");
var ATTR_ID_SEC = qname("", "id", "");
var ATTR_SLD_ID_REF = qname("", "id", "");
var NAME_SLD_MASTER_ID = qname("p", "sldMasterId", NS.pml);
var NAME_SLD_LAYOUT_ID_LST = qname("p", "sldLayoutIdLst", NS.pml);
var NAME_SLD_LAYOUT_ID = qname("p", "sldLayoutId", NS.pml);
var ATTR_NAME = qname("", "name", "");
var ATTR_PRESERVE = qname("", "preserve", "");
var ATTR_SHOW_MASTER_SP = qname("", "showMasterSp", "");
var NAME_SHOW_MEDIA_CONTROLS = qname("p14", "showMediaCtrls", NS.p14);
var NOTES_MASTER_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml";
var HANDOUT_MASTER_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.handoutMaster+xml";
var NAME_NOTES_SZ = qname("p", "notesSz", NS.pml);
var NAME_PRN_PR = qname("p", "prnPr", NS.pml);
var ATTR_CX = qname("", "cx", "");
var ATTR_CY = qname("", "cy", "");
var ATTR_PRN_WHAT = qname("", "prnWhat", "");
var KIND = {
  notesMaster: {
    rel: REL_TYPES.notesMaster,
    contentType: NOTES_MASTER_CONTENT_TYPE,
    stem: "/ppt/notesMasters/notesMaster",
    list: qname("p", "notesMasterIdLst", NS.pml),
    entry: qname("p", "notesMasterId", NS.pml),
    after: [NAME_SLD_MASTER_ID_LST]
  },
  handoutMaster: {
    rel: REL_TYPES.handoutMaster,
    contentType: HANDOUT_MASTER_CONTENT_TYPE,
    stem: "/ppt/handoutMasters/handoutMaster",
    list: qname("p", "handoutMasterIdLst", NS.pml),
    entry: qname("p", "handoutMasterId", NS.pml),
    after: [NAME_SLD_MASTER_ID_LST, qname("p", "notesMasterIdLst", NS.pml)]
  }
};
var NAME_XFRM = qname("a", "xfrm", NS.dml);
var NAME_OFF = qname("a", "off", NS.dml);
var NAME_EXT$1 = qname("a", "ext", NS.dml);
var NAME_SP_PR = qname("p", "spPr", NS.pml);
var ensureSldIdLst = (presentationRoot) => {
  const existing = firstChildElement(presentationRoot, NAME_SLD_ID_LST$1);
  if (existing !== null) return existing;
  const fresh = elem(NAME_SLD_ID_LST$1);
  const masterLst = firstChildElement(presentationRoot, NAME_SLD_MASTER_ID_LST);
  if (masterLst === null) {
    presentationRoot.children.unshift(fresh);
    return fresh;
  }
  const idx = presentationRoot.children.indexOf(masterLst);
  presentationRoot.children.splice(idx + 1, 0, fresh);
  return fresh;
};
var allocateSldId = (sldIdLst) => {
  let max2 = 255;
  for (const sldId of allChildElements(sldIdLst, NAME_SLD_ID$1)) {
    const raw = getAttrValue(sldId, ATTR_ID$5);
    if (raw === null) continue;
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n > max2) max2 = n;
  }
  const next = Math.max(256, max2 + 1);
  if (next > 2147482623) throw new Error(`sldId allocator exhausted (next would be ${next}, max ${SLD_ID_MAX})`);
  return next;
};
var allocateSlideN = (pkg) => {
  let next = 1;
  for (const p of pkg.parts) {
    const m2 = p.name.match(/^\/ppt\/slides\/slide(\d+)\.xml$/);
    if (m2?.[1] !== void 0) {
      const n = Number.parseInt(m2[1], 10);
      if (Number.isFinite(n) && n >= next) next = n + 1;
    }
  }
  return next;
};
var requirePresentationDoc = (pkg) => {
  const presPart = pkg.getPart(PRES_PART_NAME);
  if (!presPart) throw new Error("presentation.xml is missing");
  const doc = parseXml(decode$1(presPart.data));
  if (doc.root.name.namespaceURI !== NAME_PRESENTATION.namespaceURI || doc.root.name.localName !== "presentation") throw new Error("presentation.xml root is not <p:presentation>");
  return doc;
};
var addSlide = (pres, options) => insertSlides(pres, [options], Infinity)[0];
function insertSlides(pres, options, atIndex) {
  if (!options.length) return [];
  const pkg = pres[INTERNAL_PACKAGE];
  const trees = options.map(({ layout }) => {
    if (layout[INTERNAL_PACKAGE] !== pkg) throw new Error("slide layout belongs to another presentation");
    const csld = firstChildElement(layout[LAYOUT_PART].root, NAME_CSLD);
    const tree = csld && firstChildElement(csld, NAME_SP_TREE);
    if (!tree) throw new Error(`layout ${layout[LAYOUT_PART_NAME]} missing <p:spTree>`);
    return tree;
  });
  const existing = getSlides(pres);
  const index = Math.max(0, Math.min(Math.trunc(atIndex), existing.length));
  const presDoc = requirePresentationDoc(pkg);
  const presPart = pkg.getPart(PRES_PART_NAME);
  const sldIdLst = ensureSldIdLst(presDoc.root);
  const firstId = allocateSldId(sldIdLst);
  if (firstId + options.length - 1 > 2147482623) throw new Error("sldId allocator exhausted");
  const firstPartNumber = allocateSlideN(pkg);
  const presRels = pkg.getRels(PRES_PART_NAME) ?? emptyRels();
  const relIds = nextRelId(presRels.items.map((rel) => rel.id), options.length);
  const entries = [];
  const added = options.map(({ layout }, offset) => {
    const slideN = firstPartNumber + offset;
    const newSlidePartName = partName(`/ppt/slides/slide${slideN}.xml`);
    const slideBytes = encode$1(serializeXml(buildSlideFromLayout(trees[offset])));
    pkg.addPart(newSlidePartName, SLIDE_CONTENT_TYPE, slideBytes);
    const slideRels = emptyRels();
    slideRels.items.push({
      id: nextRelId([]),
      type: REL_TYPES.slideLayout,
      target: `../slideLayouts/${basename(layout[LAYOUT_PART_NAME])}`,
      targetMode: "Internal"
    });
    pkg.setRels(newSlidePartName, slideRels);
    const id2 = relIds[offset];
    presRels.items.push({
      id: id2,
      type: REL_TYPES.slide,
      target: `slides/slide${slideN}.xml`,
      targetMode: "Internal"
    });
    entries.push(elem(NAME_SLD_ID$1, { attrs: [attr(ATTR_ID$5, String(firstId + offset)), attr(ATTR_R_ID$1, id2)] }));
    return buildSlideData(pkg, newSlidePartName, slideBytes);
  });
  const beforeEntry = allChildElements(sldIdLst, NAME_SLD_ID$1)[index];
  const position = beforeEntry ? sldIdLst.children.indexOf(beforeEntry) : sldIdLst.children.length;
  sldIdLst.children = [
    ...sldIdLst.children.slice(0, position),
    ...entries,
    ...sldIdLst.children.slice(position)
  ];
  pkg.setRels(PRES_PART_NAME, presRels);
  presPart.data = encode$1(serializeXml(presDoc));
  pres._slidesCache = [
    ...existing.slice(0, index),
    ...added,
    ...existing.slice(index)
  ];
  return added;
}
var GEOMETRY_LOCKS = [
  "noGrp",
  "noRot",
  "noMove",
  "noResize"
];
var DRAWING_LOCKS = [
  ...GEOMETRY_LOCKS,
  "noEditPoints",
  "noAdjustHandles",
  "noChangeArrowheads",
  "noChangeShapeType"
];
var LOCKS = /* @__PURE__ */ new Map([
  ["sp", {
    parent: "nvSpPr",
    properties: "cNvSpPr",
    element: "spLocks",
    flags: DRAWING_LOCKS
  }],
  ["cxnSp", {
    parent: "nvCxnSpPr",
    properties: "cNvCxnSpPr",
    element: "cxnSpLocks",
    flags: DRAWING_LOCKS
  }],
  ["pic", {
    parent: "nvPicPr",
    properties: "cNvPicPr",
    element: "picLocks",
    flags: DRAWING_LOCKS
  }],
  ["grpSp", {
    parent: "nvGrpSpPr",
    properties: "cNvGrpSpPr",
    element: "grpSpLocks",
    flags: [...GEOMETRY_LOCKS, "noUngrp"]
  }],
  ["graphicFrame", {
    parent: "nvGraphicFramePr",
    properties: "cNvGraphicFramePr",
    element: "graphicFrameLocks",
    flags: [
      "noGrp",
      "noMove",
      "noResize"
    ]
  }]
]);
var NO_CHANGE_ASPECT = qname("", "noChangeAspect", "");
var ATTR_LANG = qname("", "lang", "");
var NAME_RPR = qname("a", "rPr", NS.dml);
var NAME_TX_BODY = qname("p", "txBody", NS.pml);
var STYLE = qname("p", "style", NS.pml);
var ATTR_CSTATE = qname("", "cstate", "");
var NAME_EXT_LST = qname("a", "extLst", NS.dml);
var NAME_EXT = qname("a", "ext", NS.dml);
var unit = 914400 / 576;

// plugins/fabbox/fabbox-office/host/pptx/render.js
var SLIDE_W = 13.333;
var SLIDE_H = 7.5;
var MARGIN = 0.75;
var CONTENT_W = SLIDE_W - MARGIN * 2;
var CONTENT_TOP = 2.02;
var FOOTER_Y = 6.98;
var TABLE_NO_STYLE = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}";
var THEMES = {
  consulting: {
    id: "consulting",
    label: "\u851A\u84DD\u6218\u7565",
    dark: "#0B1B33",
    darkAlt: "#12305A",
    darkSoft: "#0E2648",
    canvas: "#FFFFFF",
    surface: "#F4F6F9",
    surfaceAlt: "#EAF1FB",
    ink: "#0F172A",
    muted: "#5B6B7F",
    line: "#DCE4EE",
    accent: "#0057B8",
    accentLight: "#8FB4E8",
    accentSoft: "#EAF1FB",
    onDark: "#FFFFFF",
    onDarkMuted: "#AFC6E4"
  },
  midnight: {
    id: "midnight",
    label: "\u9ED1\u66DC\u77F3\u8DEF\u6F14",
    dark: "#090B10",
    darkAlt: "#11151F",
    darkSoft: "#0E1420",
    canvas: "#090B10",
    surface: "#11151F",
    surfaceAlt: "#141B2B",
    ink: "#F3F6FC",
    muted: "#9AA8BD",
    line: "#1E2635",
    accent: "#5E81F4",
    accentLight: "#A7BCF8",
    accentSoft: "#141B2B",
    onDark: "#FFFFFF",
    onDarkMuted: "#A7B4C8"
  },
  academic: {
    id: "academic",
    label: "\u6E05\u6F84\u5B66\u672F",
    dark: "#0B2B33",
    darkAlt: "#12424C",
    darkSoft: "#0E3540",
    canvas: "#FFFFFF",
    surface: "#F5F7FA",
    surfaceAlt: "#E7F2F3",
    ink: "#111827",
    muted: "#5B6B7F",
    line: "#DDE5EA",
    accent: "#006980",
    accentLight: "#8CC3CE",
    accentSoft: "#E7F2F3",
    onDark: "#FFFFFF",
    onDarkMuted: "#B7D3D9"
  }
};
function color(value) {
  const resolved = asColor(String(value || ""));
  if (!resolved) throw new Error("\u65E0\u6548\u989C\u8272\uFF1A" + String(value));
  return resolved;
}
function clamp(value, min, max2, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max2, Math.max(min, number));
}
function textOf(value) {
  return value === null || value === void 0 ? "" : String(value);
}
function themeOf(spec, options) {
  const requested = String(options && options.theme || spec.theme || "consulting");
  return THEMES[requested] || THEMES.consulting;
}
function titleSize(text2, base) {
  const length = textOf(text2).length;
  if (length > 34) return base * 0.62;
  if (length > 26) return base * 0.72;
  if (length > 18) return base * 0.84;
  return base;
}
function addText(slide, theme, options) {
  const shape = addSlideTextBox(slide, {
    x: inches(options.x),
    y: inches(options.y),
    w: inches(options.w),
    h: inches(options.h),
    text: "",
    ...options.name ? { name: options.name } : {}
  });
  const value = textOf(options.text);
  setShapeText(shape, value);
  setShapeTextFormat(shape, {
    font: "Arial",
    fontEastAsian: "Microsoft YaHei",
    size: clamp(options.size, 6, 96, 14),
    bold: Boolean(options.bold),
    color: color(options.color || theme.ink),
    ...options.spacing ? { spc: Number(options.spacing) } : {}
  });
  setShapeAlignment(shape, options.align || "left");
  setShapeTextAnchor(shape, options.anchor || "top");
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 });
  setShapeTextAutoFit(shape, "none");
  setShapeNoStroke(shape);
  if (options.lineSpacing) {
    const count = value.split("\n").length;
    for (let index = 0; index < count; index += 1) {
      try {
        setParagraphLineSpacing(shape, index, { kind: "pct", value: Number(options.lineSpacing) });
      } catch {
      }
    }
  }
  return shape;
}
function addShape(slide, theme, options) {
  const shape = addSlideShape(slide, {
    preset: options.preset || "rect",
    x: inches(options.x),
    y: inches(options.y),
    w: inches(options.w),
    h: inches(options.h),
    ...options.text ? { text: options.text } : {},
    ...options.textAnchor ? { textAnchor: options.textAnchor } : {}
  });
  if (options.fill) setShapeFill(shape, color(options.fill));
  if (options.line) {
    setShapeNoStroke(shape);
  } else {
    setShapeNoStroke(shape);
  }
  if (options.shadow) {
    setShapeShadow(shape, {
      color: color(options.shadowColor || "#0F172A"),
      opacity: options.shadowOpacity ?? 0.12,
      blurEmu: options.shadowBlur ?? 12e4,
      offsetEmu: options.shadowOffset ?? 26e3
    });
  }
  return shape;
}
function addRule(slide, theme, options) {
  return addShape(slide, theme, { preset: "rect", ...options, h: options.h || 0.05 });
}
function addCircle(slide, theme, options) {
  return addShape(slide, theme, { preset: "ellipse", ...options });
}
function addChrome(slide, theme, input) {
  const kicker = textOf(input.kicker);
  if (kicker) {
    addText(slide, theme, {
      x: MARGIN,
      y: 0.5,
      w: CONTENT_W,
      h: 0.3,
      text: kicker,
      size: 10.5,
      bold: true,
      color: theme.accent,
      spacing: 120,
      name: "fb-kicker"
    });
  }
  if (input.title) {
    addText(slide, theme, {
      x: MARGIN,
      y: 0.8,
      w: CONTENT_W,
      h: 0.82,
      text: input.title,
      size: titleSize(input.title, 30),
      bold: true,
      color: theme.ink,
      name: "fb-title"
    });
  }
  addRule(slide, theme, { x: MARGIN, y: 1.62, w: 0.56, fill: theme.accent, h: 0.045 });
  addShape(slide, theme, { preset: "rect", x: MARGIN, y: FOOTER_Y, w: CONTENT_W, h: 8e-3, fill: theme.line });
  addText(slide, theme, {
    x: MARGIN,
    y: FOOTER_Y + 0.12,
    w: 8.4,
    h: 0.24,
    text: input.deckTitle,
    size: 9,
    color: theme.muted,
    name: "fb-footer"
  });
  if (input.page) {
    addText(slide, theme, {
      x: 11.5,
      y: FOOTER_Y + 0.12,
      w: 1.08,
      h: 0.24,
      text: String(input.page).padStart(2, "0"),
      size: 9,
      color: theme.muted,
      align: "right",
      name: "fb-page"
    });
  }
}
function normalizeItems(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (item && typeof item === "object") {
      return {
        title: textOf(item.title ?? item.text ?? item.label),
        note: textOf(item.note ?? item.body ?? item.description),
        value: textOf(item.value)
      };
    }
    return { title: textOf(item), note: "", value: "" };
  }).filter((item) => item.title || item.value);
}
function normalizeSlides(spec) {
  const raw = Array.isArray(spec.slides) ? spec.slides : [];
  const deckTitle = textOf(spec.title);
  if (!raw.length) return [{ type: "cover", title: deckTitle || "\u672A\u547D\u540D\u6F14\u793A\u6587\u7A3F", subtitle: textOf(spec.subtitle) }];
  return raw.map((slide, index) => {
    const item = slide && typeof slide === "object" ? slide : { title: textOf(slide) };
    let type = textOf(item.type);
    if (!type) {
      const layout = textOf(item.layout);
      if (layout === "cover" || layout === "title") type = "cover";
      else if (layout === "content" || layout === "obj") type = "bullets";
      else type = index === 0 && !item.bullets ? "cover" : "bullets";
    }
    if (type === "content") type = "bullets";
    return { ...item, type };
  });
}
function drawCover(slide, theme, item, spec) {
  setSlideBackground(slide, color(theme.dark));
  addCircle(slide, theme, { x: 9.3, y: -1.5, w: 5.6, h: 5.6, fill: theme.darkAlt });
  addCircle(slide, theme, { x: 11.2, y: 4.7, w: 3.9, h: 3.9, fill: theme.darkSoft });
  addShape(slide, theme, { x: MARGIN, y: 0.7, w: 0.9, h: 0.09, fill: theme.accent });
  const kicker = textOf(item.kicker || item.eyebrow || "");
  if (kicker) {
    addText(slide, theme, {
      x: MARGIN,
      y: 1.02,
      w: 10.2,
      h: 0.32,
      text: kicker,
      size: 11,
      bold: true,
      color: theme.accentLight,
      spacing: 180
    });
  }
  const title = textOf(item.title || spec.title || "\u672A\u547D\u540D\u6F14\u793A\u6587\u7A3F");
  addText(slide, theme, {
    x: MARGIN,
    y: 2,
    w: 10.6,
    h: 1.75,
    text: title,
    size: titleSize(title, 50),
    bold: true,
    color: theme.onDark,
    name: "fb-title"
  });
  const subtitle = textOf(item.subtitle || spec.subtitle || "");
  if (subtitle) {
    addText(slide, theme, {
      x: MARGIN + 0.03,
      y: 3.5,
      w: 10.2,
      h: 0.8,
      text: subtitle,
      size: 22,
      color: theme.onDarkMuted
    });
  }
  addRule(slide, theme, { x: MARGIN + 0.03, y: 4.72, w: 7.2, h: 0.02, fill: theme.darkAlt });
  const meta = normalizeItems(item.meta);
  if (meta.length) {
    meta.slice(0, 3).forEach((entry, index) => {
      addText(slide, theme, {
        x: MARGIN + 0.03,
        y: 4.95 + index * 0.34,
        w: 7,
        h: 0.3,
        text: entry.note ? entry.title + " \xB7 " + entry.note : entry.title,
        size: 12,
        color: theme.onDarkMuted
      });
    });
  } else {
    const byline = textOf(spec.author || "Fabbox");
    addText(slide, theme, { x: MARGIN + 0.03, y: 4.95, w: 6, h: 0.3, text: byline, size: 12, color: theme.onDarkMuted });
    if (spec.date) {
      addText(slide, theme, { x: MARGIN + 0.03, y: 5.29, w: 6, h: 0.3, text: textOf(spec.date), size: 12, color: theme.onDarkMuted });
    }
  }
}
function drawSection(slide, theme, item, spec, index) {
  setSlideBackground(slide, color(theme.dark));
  addCircle(slide, theme, { x: 9.9, y: 0.6, w: 3.2, h: 3.2, fill: theme.darkSoft });
  const number = textOf(item.number || String(index).padStart(2, "0"));
  addText(slide, theme, {
    x: 9,
    y: 1.05,
    w: 3.5,
    h: 1.2,
    text: number,
    size: 96,
    bold: true,
    color: theme.darkSoft,
    align: "right"
  });
  addText(slide, theme, {
    x: MARGIN,
    y: 2.24,
    w: 6,
    h: 0.3,
    text: "PART " + number,
    size: 10.5,
    bold: true,
    color: theme.accentLight,
    spacing: 200
  });
  if (item.kicker) {
    addText(slide, theme, {
      x: MARGIN,
      y: 2.5,
      w: 8,
      h: 0.3,
      text: textOf(item.kicker),
      size: 11,
      bold: true,
      color: theme.accentLight,
      spacing: 160
    });
  }
  addRule(slide, theme, { x: MARGIN, y: 2.62, w: 0.9, h: 0.07, fill: theme.accent });
  addText(slide, theme, {
    x: MARGIN,
    y: 2.86,
    w: 8.4,
    h: 1.2,
    text: textOf(item.title),
    size: titleSize(item.title, 40),
    bold: true,
    color: theme.onDark,
    name: "fb-title"
  });
  if (item.subtitle) {
    addText(slide, theme, {
      x: MARGIN,
      y: 4.12,
      w: 7.8,
      h: 0.8,
      text: textOf(item.subtitle),
      size: 16,
      color: theme.onDarkMuted
    });
  }
}
function drawAgenda(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || "\u76EE\u5F55", title: item.title || "\u5185\u5BB9\u6982\u89C8", deckTitle, page: index + 1 });
  const items = normalizeItems(item.items).slice(0, 6);
  const columns = items.length >= 3 ? 2 : 1;
  const rows = Math.ceil(items.length / columns) || 1;
  const columnWidth = columns === 2 ? (CONTENT_W - 0.6) / 2 : CONTENT_W;
  const rowHeight = clamp(4.35 / Math.max(rows, 1), 1.05, 1.8, 1.2);
  items.forEach((entry, itemIndex) => {
    const column = itemIndex % columns;
    const row = Math.floor(itemIndex / columns);
    const x = MARGIN + column * (columnWidth + 0.6);
    const y = CONTENT_TOP + row * rowHeight;
    addText(slide, theme, {
      x,
      y: y + 0.06,
      w: 0.62,
      h: 0.34,
      text: String(itemIndex + 1).padStart(2, "0"),
      size: 14,
      bold: true,
      color: theme.accent,
      spacing: 80
    });
    addText(slide, theme, {
      x: x + 0.62,
      y: y + 0.02,
      w: columnWidth - 0.7,
      h: 0.4,
      text: entry.title,
      size: 17,
      bold: true,
      color: theme.ink
    });
    if (entry.note) {
      addText(slide, theme, {
        x: x + 0.62,
        y: y + 0.42,
        w: columnWidth - 0.7,
        h: 0.3,
        text: entry.note,
        size: 10.5,
        color: theme.muted
      });
    }
    addShape(slide, theme, {
      x,
      y: y + rowHeight - 0.12,
      w: columnWidth,
      h: 8e-3,
      fill: theme.line
    });
  });
}
function drawBullets(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, {
    kicker: item.kicker || "",
    title: item.title || "",
    deckTitle,
    page: index + 1
  });
  const bullets = normalizeItems(item.bullets || item.items);
  const takeaway = textOf(item.takeaway);
  const available = takeaway ? 3.15 : 4.5;
  const rowHeight = bullets.length ? Math.min(1.12, available / bullets.length) : 0.9;
  bullets.slice(0, 6).forEach((entry, bulletIndex) => {
    const y = CONTENT_TOP + bulletIndex * rowHeight;
    addShape(slide, theme, {
      x: MARGIN + 0.02,
      y: y + 0.14,
      w: 0.13,
      h: 0.13,
      fill: theme.accent
    });
    addText(slide, theme, {
      x: MARGIN + 0.34,
      y,
      w: CONTENT_W - 0.4,
      h: 0.5,
      text: entry.title,
      size: entry.title.length > 34 ? 14 : rowHeight < 0.85 ? 15 : 16.5,
      bold: false,
      color: theme.ink
    });
    if (entry.note) {
      addText(slide, theme, {
        x: MARGIN + 0.34,
        y: y + 0.44,
        w: CONTENT_W - 0.4,
        h: 0.3,
        text: entry.note,
        size: 10.5,
        color: theme.muted
      });
    }
  });
  if (takeaway) {
    addShape(slide, theme, { x: MARGIN, y: 5.42, w: CONTENT_W, h: 1.12, fill: theme.accentSoft });
    addText(slide, theme, {
      x: MARGIN + 0.3,
      y: 5.6,
      w: 2.6,
      h: 0.3,
      text: "KEY TAKEAWAY",
      size: 9.5,
      bold: true,
      color: theme.accent,
      spacing: 160
    });
    addText(slide, theme, {
      x: MARGIN + 0.3,
      y: 5.88,
      w: CONTENT_W - 0.6,
      h: 0.5,
      text: takeaway,
      size: 13.5,
      bold: true,
      color: theme.ink
    });
  }
}
function drawCards(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || "", title: item.title || "", deckTitle, page: index + 1 });
  const cards = normalizeItems(item.cards).slice(0, 4);
  const count = Math.max(1, cards.length);
  const columns = count <= 4 ? count : 2;
  const rows = Math.ceil(count / columns);
  const gap = 0.26;
  const width = (CONTENT_W - gap * (columns - 1)) / columns;
  const height = Math.min(3.1, (4.5 - gap * (rows - 1)) / rows);
  cards.slice(0, 8).forEach((card, cardIndex) => {
    const column = cardIndex % columns;
    const row = Math.floor(cardIndex / columns);
    const x = MARGIN + column * (width + gap);
    const y = CONTENT_TOP + row * (height + gap);
    addShape(slide, theme, { x, y, w: width, h: height, fill: theme.surface, shadow: true });
    addShape(slide, theme, { x, y, w: width, h: 0.06, fill: theme.accent });
    addText(slide, theme, {
      x: x + 0.28,
      y: y + 0.3,
      w: width - 0.5,
      h: 0.3,
      text: String(cardIndex + 1).padStart(2, "0"),
      size: 11,
      bold: true,
      color: theme.accent,
      spacing: 100
    });
    addText(slide, theme, {
      x: x + 0.28,
      y: y + 0.64,
      w: width - 0.5,
      h: 0.46,
      text: card.title,
      size: 18,
      bold: true,
      color: theme.ink
    });
    if (card.note) {
      addText(slide, theme, {
        x: x + 0.28,
        y: y + 1.16,
        w: width - 0.5,
        h: height - 1.3,
        text: card.note,
        size: 11.5,
        color: theme.muted,
        lineSpacing: 1.2
      });
    }
  });
}
function drawKpi(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || "", title: item.title || "", deckTitle, page: index + 1 });
  const stats = normalizeItems(item.items).slice(0, 4);
  const count = Math.max(1, stats.length);
  const gap = 0.26;
  const width = (CONTENT_W - gap * (count - 1)) / count;
  stats.forEach((stat, statIndex) => {
    const x = MARGIN + statIndex * (width + gap);
    addShape(slide, theme, { x, y: 2.15, w: width, h: 3, fill: theme.surface, shadow: true });
    addShape(slide, theme, { x: x + 0.28, y: 2.42, w: 0.4, h: 0.05, fill: theme.accent });
    addText(slide, theme, {
      x: x + 0.28,
      y: 2.62,
      w: width - 0.5,
      h: 0.95,
      text: stat.value || stat.title,
      size: 44,
      bold: true,
      color: theme.accent
    });
    addText(slide, theme, {
      x: x + 0.28,
      y: 3.92,
      w: width - 0.5,
      h: 0.36,
      text: stat.value ? stat.title : "",
      size: 13,
      bold: true,
      color: theme.ink
    });
    if (stat.note) {
      addText(slide, theme, {
        x: x + 0.28,
        y: 4.32,
        w: width - 0.5,
        h: 0.6,
        text: stat.note,
        size: 10,
        color: theme.muted,
        lineSpacing: 1.15
      });
    }
  });
}
function drawTable(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || "", title: item.title || "", deckTitle, page: index + 1 });
  const headers = Array.isArray(item.headers) ? item.headers.map(textOf) : [];
  const rows = Array.isArray(item.rows) ? item.rows.map((row) => Array.isArray(row) ? row.map(textOf) : [textOf(row)]) : [];
  const all = headers.length ? [headers, ...rows] : rows;
  if (!all.length) {
    addText(slide, theme, { x: MARGIN, y: 2.3, w: 8, h: 0.4, text: "\uFF08\u65E0\u8868\u683C\u6570\u636E\uFF09", size: 13, color: theme.muted });
    return;
  }
  const columns = all.reduce((max2, row) => Math.max(max2, row.length), 0);
  const rowCount = all.length;
  const rowHeight = rowCount > 8 ? 0.4 : rowCount > 5 ? 0.46 : 0.52;
  const height = rowHeight * rowCount;
  const ratios = Array.isArray(item.widths) && item.widths.length === columns ? item.widths.map((value) => Math.max(0.5, Number(value) || 1)) : new Array(columns).fill(1);
  const ratioSum = ratios.reduce((sum, value) => sum + value, 0);
  const widths = ratios.map((value) => Math.floor(CONTENT_W * value / ratioSum));
  widths[widths.length - 1] = CONTENT_W - widths.slice(0, -1).reduce((sum, value) => sum + value, 0);
  const table = addSlideTable(slide, {
    x: inches(MARGIN),
    y: inches(CONTENT_TOP),
    w: inches(CONTENT_W),
    h: inches(height),
    rows: all,
    colWidths: widths.map((value) => inches(value)),
    rowHeights: new Array(rowCount).fill(inches(rowHeight)),
    firstRow: false,
    bandRow: false
  });
  try {
    setTableStyleId(table, TABLE_NO_STYLE);
  } catch {
  }
  const cells = getTableCells(table);
  const headerSize = columns > 6 ? 10 : 11.5;
  const bodySize = rowCount > 8 ? 9.5 : columns > 6 ? 10 : 11;
  for (let row = 0; row < cells.length; row += 1) {
    const isHeader = headers.length > 0 && row === 0;
    for (let column = 0; column < cells[row].length; column += 1) {
      const cell = cells[row][column];
      setTableCellFill(cell, color(isHeader ? theme.dark : row % 2 === 0 ? theme.surface : theme.canvas));
      setTableCellTextFormat(cell, {
        font: "Arial",
        fontEastAsian: "Microsoft YaHei",
        size: isHeader ? headerSize : bodySize,
        bold: isHeader,
        color: color(isHeader ? "#FFFFFF" : theme.ink)
      });
      setTableCellAlignment(cell, isHeader || column > 0 ? "center" : "left");
      setTableCellAnchor(cell, "center");
      if (!isHeader) {
        try {
          setTableCellBorders(cell, { bottom: { color: theme.line, widthEmu: 6350 } });
        } catch {
        }
      }
    }
  }
  if (item.note) {
    addText(slide, theme, {
      x: MARGIN,
      y: Math.min(CONTENT_TOP + height + 0.18, 6.5),
      w: CONTENT_W,
      h: 0.3,
      text: textOf(item.note),
      size: 9.5,
      color: theme.muted
    });
  }
}
function drawProcess(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || "", title: item.title || "", deckTitle, page: index + 1 });
  const steps = normalizeItems(item.steps).slice(0, 5);
  const count = Math.max(1, steps.length);
  const gap = 0.3;
  const width = (CONTENT_W - gap * (count - 1)) / count;
  if (count > 1) {
    addSlideLine(slide, {
      from: { x: inches(MARGIN + 0.4), y: inches(2.62) },
      to: { x: inches(MARGIN + CONTENT_W - 0.4), y: inches(2.62) },
      color: color(theme.line),
      widthEmu: 19050
    });
  }
  steps.forEach((step, stepIndex) => {
    const x = MARGIN + stepIndex * (width + gap);
    addCircle(slide, theme, { x: x + 0.16, y: 2.34, w: 0.56, h: 0.56, fill: theme.accent });
    addText(slide, theme, {
      x: x + 0.16,
      y: 2.34,
      w: 0.56,
      h: 0.56,
      text: String(stepIndex + 1),
      size: 14,
      bold: true,
      color: "#FFFFFF",
      align: "center",
      anchor: "center"
    });
    addText(slide, theme, {
      x,
      y: 3.12,
      w: width,
      h: 0.4,
      text: step.title,
      size: 15,
      bold: true,
      color: theme.ink
    });
    if (step.note) {
      addText(slide, theme, {
        x,
        y: 3.56,
        w: width,
        h: 1.5,
        text: step.note,
        size: 10.5,
        color: theme.muted,
        lineSpacing: 1.18
      });
    }
  });
}
function drawClosing(slide, theme, item, spec) {
  setSlideBackground(slide, color(theme.dark));
  addCircle(slide, theme, { x: -1.2, y: 4.6, w: 4.2, h: 4.2, fill: theme.darkSoft });
  addCircle(slide, theme, { x: 10.4, y: -1.4, w: 4.6, h: 4.6, fill: theme.darkAlt });
  addRule(slide, theme, { x: MARGIN, y: 1.05, w: 0.9, h: 0.08, fill: theme.accent });
  addText(slide, theme, {
    x: MARGIN,
    y: 2.55,
    w: 10.4,
    h: 1.2,
    text: item.title || "\u8C22\u8C22",
    size: titleSize(item.title || "\u8C22\u8C22", 46),
    bold: true,
    color: theme.onDark,
    name: "fb-title"
  });
  if (item.subtitle) {
    addText(slide, theme, {
      x: MARGIN,
      y: 3.95,
      w: 10.4,
      h: 0.8,
      text: textOf(item.subtitle),
      size: 18,
      color: theme.onDarkMuted
    });
  }
  if (item.contact) {
    addText(slide, theme, {
      x: MARGIN,
      y: 5.35,
      w: 10.4,
      h: 0.35,
      text: textOf(item.contact),
      size: 12,
      color: theme.onDarkMuted
    });
  }
}
async function renderDeck(spec, options = {}) {
  const source = spec && typeof spec === "object" ? spec : {};
  const theme = themeOf(source, options);
  const deckTitle = textOf(source.title || "\u6F14\u793A\u6587\u7A3F");
  const slides = normalizeSlides(source);
  if (source.autoCover !== false && source.title && slides[0] && slides[0].type !== "cover" && slides[0].type !== "section") {
    slides.unshift({ type: "cover", title: textOf(source.title), subtitle: textOf(source.subtitle) });
  }
  const presentation = createPresentation({ size: "16:9" });
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z");
  try {
    setCoreProperties(presentation, {
      title: deckTitle,
      subject: source.subtitle ? String(source.subtitle) : null,
      creator: source.author ? String(source.author) : options.author || "Fabbox",
      lastModifiedBy: source.author ? String(source.author) : options.author || "Fabbox",
      created: stamp,
      modified: stamp
    });
  } catch {
  }
  const blank = findSlideLayoutByType(presentation, "blank");
  slides.forEach((item, index) => {
    const slide = addSlide(presentation, { layout: blank });
    setSlideBackground(slide, color(theme.canvas));
    if (item.type === "cover") drawCover(slide, theme, item, source);
    else if (item.type === "section") drawSection(slide, theme, item, source, index);
    else if (item.type === "agenda") drawAgenda(slide, theme, item, source, index, deckTitle);
    else if (item.type === "cards") drawCards(slide, theme, item, source, index, deckTitle);
    else if (item.type === "kpi") drawKpi(slide, theme, item, source, index, deckTitle);
    else if (item.type === "table") drawTable(slide, theme, item, source, index, deckTitle);
    else if (item.type === "process") drawProcess(slide, theme, item, source, index, deckTitle);
    else if (item.type === "closing") drawClosing(slide, theme, item, source);
    else drawBullets(slide, theme, item, source, index, deckTitle);
    if (item.notes) {
      try {
        appendSlideNotes(slide, textOf(item.notes));
      } catch {
      }
    }
  });
  return savePresentation(presentation);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SLIDE_H,
  SLIDE_W,
  THEMES,
  renderDeck
});
