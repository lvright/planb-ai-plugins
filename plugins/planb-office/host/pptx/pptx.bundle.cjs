/*! Bundled by planb-office · includes @office-kit/pptx (MIT) and fflate (MIT). See THIRD_PARTY_NOTICES.md. */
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

// plugins/planb/planb-office/host/pptx/render.js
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
  var r2 = new i32(b[30]);
  for (var i = 1; i < 30; ++i) {
    for (var j = b[i]; j < b[i + 1]; ++j) {
      r2[j] = j - b[i] << 5 | i;
    }
  }
  return { b, r: r2 };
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
var hMap = (function(cd, mb, r2) {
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
  if (r2) {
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
          var r2 = clm[bits(dat, pos, clbmsk)];
          pos += r2 & 15;
          var s = r2 >> 4;
          if (s < 16) {
            ldt[i++] = s;
          } else {
            var c2 = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c2 = ldt[i - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i++] = c2;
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
      var c2 = lm[bits16(dat, pos) & lms], sym = c2 >> 4;
      pos += c2 & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c2)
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
  var l = t[0], r2 = t[1], i0 = 0, i1 = 1, i2 = 2;
  t[0] = { s: -1, f: l.f + r2.f, l, r: r2 };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i2].f ? i0++ : i2++];
    r2 = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
    t[i1++] = { s: -1, f: l.f + r2.f, l, r: r2 };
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
var lc = function(c2) {
  var s = c2.length;
  while (s && !c2[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c2[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i = 1; i <= s; ++i) {
    if (c2[i] == cln && i != s)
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
      cln = c2[i];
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
    var n = opt >> 13, c2 = opt & 8191;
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
        var l = 2, d = 0, ch_1 = c2, dif = imod - pimod & 32767;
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
    var c2 = i, k = 9;
    while (--k)
      c2 = (c2 & 1 && -306674912) ^ c2 >>> 1;
    t[i] = c2;
  }
  return t;
})();
var crc = function() {
  var c2 = -1;
  return {
    p: function(d) {
      var cr = c2;
      for (var i = 0; i < d.length; ++i)
        cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
      c2 = cr;
    },
    d: function() {
      return ~c2;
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
  Inflate2.prototype.e = function(c2) {
    if (!this.ondata)
      err(5);
    if (this.d)
      err(4);
    if (!this.p.length)
      this.p = c2;
    else if (c2.length) {
      var n = new u8(this.p.length + c2.length);
      n.set(this.p), n.set(c2, this.p.length), this.p = n;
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
  for (var r2 = "", i = 0; ; ) {
    var c2 = d[i++];
    var eb = (c2 > 127) + (c2 > 223) + (c2 > 239);
    if (i + eb > d.length)
      return { s: r2, r: slc(d, i - 1) };
    if (!eb)
      r2 += String.fromCharCode(c2);
    else if (eb == 3) {
      c2 = ((c2 & 15) << 18 | (d[i++] & 63) << 12 | (d[i++] & 63) << 6 | d[i++] & 63) - 65536, r2 += String.fromCharCode(55296 | c2 >> 10, 56320 | c2 & 1023);
    } else if (eb & 1)
      r2 += String.fromCharCode((c2 & 31) << 6 | d[i++] & 63);
    else
      r2 += String.fromCharCode((c2 & 15) << 12 | (d[i++] & 63) << 6 | d[i++] & 63);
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
    var c2 = str.charCodeAt(i);
    if (c2 < 128 || latin1)
      w(c2);
    else if (c2 < 2048)
      w(192 | c2 >> 6), w(128 | c2 & 63);
    else if (c2 > 55295 && c2 < 57344)
      c2 = 65536 + (c2 & 1023 << 10) | str.charCodeAt(++i) & 1023, w(240 | c2 >> 18), w(128 | c2 >> 12 & 63), w(128 | c2 >> 6 & 63), w(128 | c2 & 63);
    else
      w(224 | c2 >> 12), w(128 | c2 >> 6 & 63), w(128 | c2 & 63);
  }
  return slc(ar, 0, ai);
}
function strFromU8(dat, latin1) {
  if (latin1) {
    var r2 = "";
    for (var i = 0; i < dat.length; i += 16384)
      r2 += String.fromCharCode.apply(null, dat.subarray(i, i + 16384));
    return r2;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r2 = _a2.r;
    if (r2.length)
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
var wzh = function(d, b, f, fn, u, c2, ce, co) {
  var fl2 = fn.length, ex = f.extra, col = co && co.length;
  var exl = exfl(ex);
  wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
  if (ce != null)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c2 < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c2 != -1) {
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c2 < 0 ? -c2 - 2 : c2);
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
var wzf = function(o, b, c2, d, e) {
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c2);
  wbytes(o, b + 10, c2);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r2 = {};
  var files = [];
  fltn(data, "", r2, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r2) {
    var _a2 = r2[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m2 = com && strToU8(com), ms = m2 && m2.length;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c2 = crc();
    c2.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c2.d(),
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
  for (const c2 of e.children) if (isElement(c2) && qnameEquals(c2.name, name2)) return c2;
  return null;
};
var allChildElements = (e, name2) => {
  const out = [];
  for (const c2 of e.children) if (isElement(c2) && qnameEquals(c2.name, name2)) out.push(c2);
  return out;
};
var getAttr = (e, name2) => {
  for (const a of e.attrs) if (qnameEquals(a.name, name2)) return a;
  return null;
};
var getAttrValue = (e, name2) => getAttr(e, name2)?.value ?? null;
var textContent = (e) => {
  let out = "";
  for (const c2 of e.children) if (c2.kind === "text") out += c2.data;
  else if (c2.kind === "cdata") out += c2.data;
  else if (c2.kind === "element") out += textContent(c2);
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
var isNameStartChar = (c2) => {
  const code = c2.charCodeAt(0);
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 58;
};
var isNameChar = (c2) => {
  if (isNameStartChar(c2)) return true;
  const code = c2.charCodeAt(0);
  return code >= 48 && code <= 57 || code === 45 || code === 46;
};
var isWhitespace = (c2) => c2 === " " || c2 === "	" || c2 === "\n" || c2 === "\r";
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
    const c2 = cur.src[cur.pos];
    if (c2 === "[") fail(cur, "DOCTYPE internal subset is not supported");
    if (c2 === ">") {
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
var rejectForbiddenChar = (c2) => {
  const control = c2 < 32 && c2 !== 9 && c2 !== 10 && c2 !== 13;
  if (control || c2 >= 55296 && c2 <= 57343 || c2 === 65534 || c2 === 65535) {
    const hex2 = c2.toString(16).toUpperCase().padStart(4, "0");
    throw new Error(`XML-illegal ${control ? "control character" : "character"} U+${hex2} in text; strip ${control ? "control" : "illegal"} characters before authoring`);
  }
};
var escapeAttr$1 = (s) => {
  let out = "";
  for (const char of s) {
    const c2 = char.codePointAt(0);
    rejectForbiddenChar(c2);
    if (c2 === 38) out += "&amp;";
    else if (c2 === 60) out += "&lt;";
    else if (c2 === 62) out += "&gt;";
    else if (c2 === 34) out += "&quot;";
    else if (c2 === 9) out += "&#9;";
    else if (c2 === 10) out += "&#10;";
    else if (c2 === 13) out += "&#13;";
    else out += char;
  }
  return out;
};
var escapeText$1 = (s) => {
  let out = "";
  for (const char of s) {
    const c2 = char.codePointAt(0);
    rejectForbiddenChar(c2);
    if (c2 === 38) out += "&amp;";
    else if (c2 === 60) out += "&lt;";
    else if (c2 === 62) out += "&gt;";
    else if (c2 === 13) out += "&#13;";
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
var SLIDE_SIZE_TYPES = [
  "screen4x3",
  "letter",
  "A4",
  "35mm",
  "overhead",
  "banner",
  "custom",
  "ledger",
  "A3",
  "B4ISO",
  "B5ISO",
  "B4JIS",
  "B5JIS",
  "hagakiCard",
  "screen16x9",
  "screen16x10"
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
var overlapPercent = (v, field) => boundedInt(v, "overlap", field);
var gapAmountPercent = (v, field) => boundedInt(v, "gapAmount", field);
var holeSizePercent = (v, field) => boundedInt(v, "holeSize", field);
var firstSliceAngle = (v, field) => boundedInt(v, "firstSliceAng", field);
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
  const hex2 = value.startsWith("#") ? value.slice(1) : value;
  if (/^[0-9A-Fa-f]{6}$/.test(hex2)) return hex2.toUpperCase();
  if (/^[0-9A-Fa-f]{3}$/.test(hex2)) return Array.from(hex2, (ch) => ch + ch).join("").toUpperCase();
  return null;
};
var parseColor = (value) => {
  const token = value.startsWith("scheme:") ? value.slice(7) : value;
  if (SCHEME_TOKENS.has(token)) return {
    kind: "scheme",
    token
  };
  if (value !== token) return null;
  const hex2 = normalizeSrgbHex(value);
  return hex2 === null ? null : {
    kind: "srgb",
    hex: hex2
  };
};
var parseSrgbHex = (value) => normalizeSrgbHex(value);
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
  const color3 = options.color === void 0 ? {
    ...previous,
    children: [...previous.children]
  } : buildColorElement(options.color);
  if (options.color !== void 0 && previous) color3.children = previous.children.filter((child) => child.kind === "element" && isAlpha(child));
  if (options.opacity !== void 0) {
    color3.children = color3.children.filter((child) => child.kind !== "element" || !isAlpha(child));
    color3.children.push(elem(qname("a", "alpha", NS.dml), { attrs: [attr(ATTR_VAL$13, String(Math.round(options.opacity * 1e5)))] }));
  }
  return color3;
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
    const c2 = host.children[i];
    if (c2?.kind !== "element" || c2.name.namespaceURI !== NS.dml) continue;
    if (c2.name.localName === "scene3d" || c2.name.localName === "sp3d") return i;
    if (c2.name.localName === "extLst") return i;
  }
  return host.children.length;
};
var removeEffectLst = (host) => {
  host.children = host.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "effectLst"));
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
  for (const c2 of host.children) if (c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "effectLst") return c2;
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
  const kept = list.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === effect.name.localName));
  let at = kept.length;
  for (let i = 0; i < kept.length; i++) {
    const c2 = kept[i];
    if (c2?.kind !== "element" || c2.name.namespaceURI !== NS.dml) continue;
    if (rank(c2.name.localName) > own) {
      at = i;
      break;
    }
  }
  kept.splice(at, 0, effect);
  list.children = kept;
};
var effectColor = (options, caller) => {
  const { color: color3, colorTransforms, opacity } = options;
  if (colorTransforms !== void 0 && color3 === void 0) throw new Error(`${caller}: colorTransforms requires color`);
  const base = buildColorElement(color3 ?? "#000000");
  const transforms = colorTransforms ?? [];
  base.children = buildColorTransforms(transforms);
  if (opacity !== void 0 && (colorTransforms === void 0 || opacity !== colorTransformOpacity(transforms))) {
    base.children = base.children.filter((c2) => !(c2.kind === "element" && ALPHA_TRANSFORMS.has(c2.name.localName)));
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
  list.children = list.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === localName));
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
  host.children = host.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && FILL_CHOICE_LOCAL_NAMES.has(c2.name.localName)));
};
var fillInsertionIndex = (host) => {
  for (let i = 0; i < host.children.length; i++) {
    const c2 = host.children[i];
    if (c2?.kind !== "element" || c2.name.namespaceURI !== NS.dml) continue;
    if (c2.name.localName === "ln") return i;
    if (c2.name.localName === "effectLst" || c2.name.localName === "effectDag") return i;
    if (c2.name.localName === "scene3d" || c2.name.localName === "sp3d") return i;
    if (c2.name.localName === "extLst") return i;
  }
  return host.children.length;
};
var setSolidFill$1 = (host, color3) => {
  const previous = firstChildElement(host, NAME_SOLID_FILL$6)?.children.find((child) => child.kind === "element");
  const edited = typeof color3 === "string" ? buildColorElement(color3) : editSolidColor(previous, color3);
  removeAnyFill(host);
  const fill = elem(NAME_SOLID_FILL$6, { children: [edited] });
  host.children.splice(fillInsertionIndex(host), 0, fill);
};
var setNoFill = (host) => {
  removeAnyFill(host);
  host.children.splice(fillInsertionIndex(host), 0, elem(NAME_NO_FILL$3));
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
  const checkRect = (rect2, label) => {
    if (rect2 === void 0) return;
    for (const value of Object.values(rect2)) {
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
  for (const [name2, color3, fallback, transforms] of [[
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
    if (color3 === void 0 && transforms === void 0 && previous) continue;
    const currentColor = current?.children.find((child) => child.kind === "element" && child.name.namespaceURI === NS.dml);
    const colorElement = color3 === void 0 && currentColor?.kind === "element" ? cloneElement$1(currentColor) : buildColorElement(color3 ?? fallback);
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
    let color3 = buildColorElement(s.color);
    const transforms = s.colorTransforms ?? [];
    color3.children = buildColorTransforms(transforms);
    if (s.opacity !== void 0) {
      if (!Number.isFinite(s.opacity) || s.opacity < 0 || s.opacity > 1) throw new RangeError("gradient stop opacity must be in [0, 1]");
      if (!s.colorTransforms || s.opacity !== colorTransformOpacity(transforms)) color3 = editSolidColor(color3, { opacity: s.opacity });
    }
    if (s.brightness !== void 0) {
      if (!Number.isFinite(s.brightness) || s.brightness < -1 || s.brightness > 1) throw new RangeError("gradient stop brightness must be in [-1, 1]");
      if (s.brightness !== colorTransformBrightness(transforms)) {
        color3.children = color3.children.filter((child) => !(child.kind === "element" && child.name.namespaceURI === NS.dml && ["lumMod", "lumOff"].includes(child.name.localName)));
        color3.children.push(elem(qname("a", "lumMod", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round((1 - Math.abs(s.brightness)) * 1e5)))] }));
        if (s.brightness > 0) color3.children.push(elem(qname("a", "lumOff", NS.dml), { attrs: [attr(qname("", "val", ""), String(Math.round(s.brightness * 1e5)))] }));
      }
    }
    return elem(NAME_GS, {
      attrs: [attr(ATTR_POS, String(Math.round(s.offset * 1e5)))],
      children: [color3]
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
  host.children = host.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && names.has(c2.name.localName)));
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
    const c2 = spPr.children[i];
    if (c2?.kind === "element" && c2.name.namespaceURI === NS.dml && afterLn.has(c2.name.localName)) {
      spPr.children.splice(i, 0, ln2);
      return ln2;
    }
  }
  spPr.children.push(ln2);
  return ln2;
};
var setSolidStroke = (spPr, options) => {
  const existing = firstChildElement(spPr, NAME_LN$2);
  const ln2 = existing ?? elem(NAME_LN$2);
  applyStroke(ln2, options);
  if (!existing) insertLn(spPr, ln2);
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
var setStrokeArrow = (spPr, end, options) => {
  oneOf(end, ["head", "tail"], "setShapeStrokeArrow: end");
  oneOf(options.type, [
    "none",
    "triangle",
    "stealth",
    "diamond",
    "oval",
    "arrow"
  ], "setShapeStrokeArrow: type");
  if (options.width !== void 0) oneOf(options.width, [
    "sm",
    "med",
    "lg"
  ], "setShapeStrokeArrow: width");
  if (options.length !== void 0) oneOf(options.length, [
    "sm",
    "med",
    "lg"
  ], "setShapeStrokeArrow: length");
  const ln2 = ensureLn(spPr);
  const localName = {
    head: "headEnd",
    tail: "tailEnd"
  }[end];
  ln2.children = ln2.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === localName));
  const attrs = [attr(ATTR_TYPE$7, options.type)];
  if (options.width !== void 0) attrs.push(attr(ATTR_W$3, options.width));
  if (options.length !== void 0) attrs.push(attr(ATTR_LEN, options.length));
  insertLnChild(ln2, elem(qname("a", localName, NS.dml), { attrs }));
};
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
  rPr.children = rPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && (c2.name.localName === "uFillTx" || c2.name.localName === "uFill")));
  insertChildByRank(rPr, value === null ? elem(NAME_U_FILL_TX) : (() => {
    const parsed = parseColor(value);
    if (parsed === null) throw new Error(`unrecognized underline color: ${value}`);
    return elem(NAME_U_FILL, { children: [elem(NAME_SOLID_FILL$4, { children: [parsed.kind === "srgb" ? elem(NAME_SRGB_CLR$3, { attrs: [attr(ATTR_VAL$10, parsed.hex)] }) : elem(NAME_SCHEME_CLR$1, { attrs: [attr(ATTR_VAL$10, parsed.token)] })] })] });
  })(), rprChildRank);
};
var setLatin = (rPr, font) => {
  rPr.children = rPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "latin"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_LATIN, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setEastAsian = (rPr, font) => {
  rPr.children = rPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "ea"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_EA, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setComplexScript = (rPr, font) => {
  rPr.children = rPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "cs"));
  if (font === null) return;
  insertChildByRank(rPr, elem(NAME_CS, { attrs: [attr(ATTR_TYPEFACE$3, font)] }), rprChildRank);
};
var setHighlight = (rPr, value) => {
  rPr.children = rPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "highlight"));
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
    const c2 = rPr.children[i];
    if (c2?.kind === "element" && rprChildRank(c2) > own) return i;
  }
  return rPr.children.length;
};
var setRunOutline = (rPr, outline) => {
  const existing = firstChildElement(rPr, NAME_LN$1);
  if (outline === null) {
    if (existing) rPr.children = rPr.children.filter((c2) => c2 !== existing);
    return;
  }
  const ln2 = existing ?? elem(NAME_LN$1);
  applyStroke(ln2, outline, "setShapeRunFormat: outline");
  if (outline.colorTransforms !== void 0) {
    const color3 = firstChildElement(ln2, NAME_SOLID_FILL$4)?.children.find((child) => child.kind === "element");
    if (color3?.kind === "element") color3.children = buildColorTransforms(outline.colorTransforms);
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
  properties.children = properties.children.filter((c2) => c2.kind !== "element" || c2.name.namespaceURI !== NS.dml || !VISUAL_RUN_CHILDREN.has(c2.name.localName));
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
    for (const r2 of p.children) {
      if (r2.kind !== "element" || r2.name.namespaceURI !== NS.dml || r2.name.localName !== "r") continue;
      let rPr = firstChildElement(r2, NAME_RPR$7);
      if (rPr === null) {
        rPr = elem(NAME_RPR$7);
        r2.children.unshift(rPr);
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
var MATH_FONT = "Cambria Math";
var DEFAULT_ACCENT$1 = "\u0302";
var DEFAULT_NARY_OPERATOR$1 = "\u222B";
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
var STY_BY_STYLE = {
  plain: "p",
  bold: "b",
  italic: "i",
  boldItalic: "bi"
};
var FRACTION_TOKEN = {
  skewed: "skw",
  linear: "lin",
  noBar: "noBar"
};
var valElement = (localName, value) => elem(m$1(localName), { attrs: [attr(NAME_VAL$2, value)] });
var textElement = (name2, value) => elem(name2, {
  attrs: /^\s|\s$/.test(value) ? [attr(ATTR_XML_SPACE, "preserve")] : [],
  children: [text(value)]
});
var runElement = (node, ctx) => {
  const rPr = elem(NAME_A_RPR$3);
  applyRunFormat(rPr, {
    font: MATH_FONT,
    ...ctx.format,
    ...node.format
  }, ctx.caller, ctx.images);
  return elem(m$1("r"), { children: [
    ...node.style === void 0 ? [] : [elem(m$1("rPr"), { children: [valElement("sty", STY_BY_STYLE[node.style])] })],
    rPr,
    textElement(m$1("t"), node.text)
  ] });
};
var arg = (localName, nodes, ctx) => elem(m$1(localName), { children: nodes.map((node) => nodeElement(node, ctx)) });
var props = (localName, children) => children.length === 0 ? [] : [elem(m$1(localName), { children })];
var nodeElement = (node, ctx) => {
  switch (node.kind) {
    case "text":
      return runElement(node, ctx);
    case "fraction":
      return elem(m$1("f"), { children: [
        ...props("fPr", node.type === void 0 || node.type === "bar" ? [] : [valElement("type", FRACTION_TOKEN[node.type])]),
        arg("num", node.numerator, ctx),
        arg("den", node.denominator, ctx)
      ] });
    case "subscript":
      return elem(m$1("sSub"), { children: [arg("e", node.base, ctx), arg("sub", node.sub, ctx)] });
    case "superscript":
      return elem(m$1("sSup"), { children: [arg("e", node.base, ctx), arg("sup", node.sup, ctx)] });
    case "subSuperscript":
      return elem(m$1("sSubSup"), { children: [
        arg("e", node.base, ctx),
        arg("sub", node.sub, ctx),
        arg("sup", node.sup, ctx)
      ] });
    case "radical": {
      const degree = node.degree ?? [];
      return elem(m$1("rad"), { children: [
        ...props("radPr", degree.length === 0 ? [valElement("degHide", "1")] : []),
        arg("deg", degree, ctx),
        arg("e", node.body, ctx)
      ] });
    }
    case "nary": {
      const hiddenSub = node.sub === void 0 || node.sub === null;
      const hiddenSup = node.sup === void 0 || node.sup === null;
      return elem(m$1("nary"), { children: [
        ...props("naryPr", [
          ...node.operator === void 0 || node.operator === DEFAULT_NARY_OPERATOR$1 ? [] : [valElement("chr", node.operator)],
          ...node.limitLocation === void 0 ? [] : [valElement("limLoc", node.limitLocation === "underOver" ? "undOvr" : "subSup")],
          ...hiddenSub ? [valElement("subHide", "1")] : [],
          ...hiddenSup ? [valElement("supHide", "1")] : []
        ]),
        arg("sub", node.sub ?? [], ctx),
        arg("sup", node.sup ?? [], ctx),
        arg("e", node.body, ctx)
      ] });
    }
    case "delimiter":
      return elem(m$1("d"), { children: [...props("dPr", [
        ...node.open === void 0 ? [] : [valElement("begChr", node.open)],
        ...node.separator === void 0 ? [] : [valElement("sepChr", node.separator)],
        ...node.close === void 0 ? [] : [valElement("endChr", node.close)]
      ]), ...node.items.map((item) => arg("e", item, ctx))] });
    case "matrix": {
      const columns = node.rows[0]?.length ?? 0;
      return elem(m$1("m"), { children: [elem(m$1("mPr"), { children: [elem(m$1("mcs"), { children: [elem(m$1("mc"), { children: [elem(m$1("mcPr"), { children: [valElement("count", String(columns)), valElement("mcJc", "center")] })] })] })] }), ...node.rows.map((row) => elem(m$1("mr"), { children: row.map((cell) => arg("e", cell, ctx)) }))] });
    }
    case "accent":
      return elem(m$1("acc"), { children: [...props("accPr", node.accent === void 0 || node.accent === DEFAULT_ACCENT$1 ? [] : [valElement("chr", node.accent)]), arg("e", node.body, ctx)] });
    case "function":
      return elem(m$1("func"), { children: [arg("fName", node.name, ctx), arg("e", node.body, ctx)] });
    case "lowerLimit":
    case "upperLimit":
      return elem(m$1(node.kind === "lowerLimit" ? "limLow" : "limUpp"), { children: [arg("e", node.base, ctx), arg("lim", node.limit, ctx)] });
  }
};
var ATOM = /^(?:[\p{L}\p{M}\p{N}.]+|.)$/u;
var group = (s) => ATOM.test(s) ? s : `(${s})`;
var linear = (nodes) => nodes.map(linearNode).join("");
var linearNode = (node) => {
  switch (node.kind) {
    case "text":
      return node.text;
    case "fraction":
      return `${group(linear(node.numerator))}/${group(linear(node.denominator))}`;
    case "subscript":
      return `${group(linear(node.base))}_${group(linear(node.sub))}`;
    case "superscript":
      return `${group(linear(node.base))}^${group(linear(node.sup))}`;
    case "subSuperscript":
      return `${group(linear(node.base))}_${group(linear(node.sub))}^${group(linear(node.sup))}`;
    case "radical": {
      const degree = node.degree ? linear(node.degree) : "";
      return degree === "" ? `\u221A${group(linear(node.body))}` : `\u221A(${degree}&${linear(node.body)})`;
    }
    case "nary": {
      const sub = node.sub ? `_${group(linear(node.sub))}` : "";
      const sup = node.sup ? `^${group(linear(node.sup))}` : "";
      return `${node.operator ?? DEFAULT_NARY_OPERATOR$1}${sub}${sup} ${linear(node.body)}`;
    }
    case "delimiter":
      return `${node.open ?? "("}${node.items.map(linear).join(node.separator ?? "|")}${node.close ?? ")"}`;
    case "matrix":
      return `[${node.rows.map((row) => row.map(linear).join(", ")).join("; ")}]`;
    case "accent":
      return `${group(linear(node.body))}${node.accent ?? DEFAULT_ACCENT$1}`;
    case "function":
      return `${linear(node.name)} ${linear(node.body)}`;
    case "lowerLimit":
      return `${linear(node.base)}_${group(linear(node.limit))}`;
    case "upperLimit":
      return `${linear(node.base)}^${group(linear(node.limit))}`;
  }
};
var validate = (nodes, caller) => {
  for (const node of nodes) switch (node.kind) {
    case "text":
      break;
    case "fraction":
      validate(node.numerator, caller);
      validate(node.denominator, caller);
      break;
    case "subscript":
      validate(node.base, caller);
      validate(node.sub, caller);
      break;
    case "superscript":
      validate(node.base, caller);
      validate(node.sup, caller);
      break;
    case "subSuperscript":
      validate(node.base, caller);
      validate(node.sub, caller);
      validate(node.sup, caller);
      break;
    case "radical":
      validate(node.degree ?? [], caller);
      validate(node.body, caller);
      break;
    case "nary":
      validate(node.sub ?? [], caller);
      validate(node.sup ?? [], caller);
      validate(node.body, caller);
      break;
    case "delimiter":
      if (node.items.length === 0) throw new RangeError(`${caller}: a delimiter needs at least one item`);
      for (const item of node.items) validate(item, caller);
      break;
    case "matrix": {
      const columns = node.rows[0]?.length ?? 0;
      if (columns === 0) throw new RangeError(`${caller}: a matrix needs at least one cell`);
      for (const row of node.rows) {
        if (row.length !== columns) throw new RangeError(`${caller}: every matrix row needs ${columns} cells`);
        for (const cell of row) validate(cell, caller);
      }
      break;
    }
    case "accent":
      validate(node.body, caller);
      break;
    case "function":
      validate(node.name, caller);
      validate(node.body, caller);
      break;
    case "lowerLimit":
    case "upperLimit":
      validate(node.base, caller);
      validate(node.limit, caller);
      break;
    default:
      throw new TypeError(`${caller}: unknown math node kind ${JSON.stringify(node.kind)}`);
  }
};
var buildEquation = (spec, caller, images) => {
  validate(spec.equation, caller);
  const ctx = {
    format: spec.format,
    caller,
    images
  };
  const oMath = elem(m$1("oMath"), { children: spec.equation.map((node) => nodeElement(node, ctx)) });
  const zone = elem(NAME_A14_M, { children: [spec.display === true ? elem(m$1("oMathPara"), {
    prefixDecls: /* @__PURE__ */ new Map([["m", NS.math]]),
    children: [oMath]
  }) : {
    ...oMath,
    prefixDecls: /* @__PURE__ */ new Map([["m", NS.math]])
  }] });
  const fallbackPr = elem(NAME_A_RPR$3);
  if (spec.format !== void 0) applyRunFormat(fallbackPr, spec.format, caller, images);
  return elem(NAME_ALTERNATE_CONTENT$1, {
    prefixDecls: /* @__PURE__ */ new Map([["mc", NS.mc]]),
    children: [elem(NAME_CHOICE$1, {
      attrs: [attr(ATTR_REQUIRES$1, "a14")],
      prefixDecls: /* @__PURE__ */ new Map([["a14", NS.a14]]),
      children: [zone]
    }), elem(NAME_FALLBACK$1, { children: [elem(NAME_A_R$1, { children: [fallbackPr, textElement(NAME_A_T$1, linear(spec.equation))] })] })]
  });
};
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
var RUN_LINE_BREAK = /\r?\n/;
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
  txBody.children = txBody.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "p"));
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
  pPr.children = pPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && (c2.name.localName === "buChar" || c2.name.localName === "buAutoNum" || c2.name.localName === "buNone" || c2.name.localName === "buFont")));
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
var buildTextBodyParagraphs = (paragraphs, caller = "setShapeParagraphs", images) => {
  if (paragraphs.length === 0) throw new Error("setTextBodyParagraphs: at least one paragraph is required");
  const build = (embedder) => {
    const built = [];
    for (const para of paragraphs) {
      const children = [];
      if (para.align !== void 0) children.push(elem(NAME_PPR$1, { attrs: [attr(ATTR_ALGN, alignToken(para.align, caller))] }));
      for (const run2 of para.runs) {
        if ("equation" in run2) {
          children.push(buildEquation(run2, caller, embedder));
          continue;
        }
        const rPr = elem(NAME_RPR$6);
        if (run2.format !== void 0) applyRunFormat(rPr, run2.format, caller, embedder);
        const lines = run2.text.split(RUN_LINE_BREAK);
        lines.forEach((line, index) => {
          if (index > 0) children.push(elem(NAME_BR, { children: [cloneElement(rPr)] }));
          if (line.length > 0 || lines.length === 1) {
            const t = elem(NAME_T$5, { children: line.length > 0 ? [text(line)] : [] });
            children.push(elem(NAME_R$4, { children: [cloneElement(rPr), t] }));
          }
        });
      }
      if (para.endFormat !== void 0) {
        const endParaRPr = elem(NAME_END_PARA_RPR);
        applyRunFormat(endParaRPr, para.endFormat, caller, embedder);
        children.push(endParaRPr);
      }
      built.push(elem(NAME_P$5, { children }));
    }
    return built;
  };
  if (images) build({
    check: images.check,
    embed: () => ""
  });
  return build(images);
};
var replaceTextBodyParagraphs = (txBody, built) => {
  removeAllParagraphs(txBody);
  txBody.children.push(...built);
};
var setTextBodyParagraphs = (txBody, paragraphs, images) => {
  replaceTextBodyParagraphs(txBody, buildTextBodyParagraphs(paragraphs, void 0, images));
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
var GeomEvalError = class extends Error {
};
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
var FULL_TURN_60K = 216e5;
var toRadians = (sixtyThousandthsDeg) => sixtyThousandthsDeg / 6e4 * (Math.PI / 180);
var NUMERIC_TOKEN = /^-?\d+(?:\.\d+)?$/;
var builtinGuides = (w, h) => {
  const ss = Math.min(w, h);
  const cd4 = FULL_TURN_60K / 4;
  const cd8 = FULL_TURN_60K / 8;
  return /* @__PURE__ */ new Map([
    ["w", w],
    ["h", h],
    ["ss", ss],
    ["ls", Math.max(w, h)],
    ["hc", w / 2],
    ["vc", h / 2],
    ["t", 0],
    ["l", 0],
    ["b", h],
    ["r", w],
    ["wd2", w / 2],
    ["wd3", w / 3],
    ["wd4", w / 4],
    ["wd5", w / 5],
    ["wd6", w / 6],
    ["wd8", w / 8],
    ["wd10", w / 10],
    ["wd12", w / 12],
    ["wd32", w / 32],
    ["hd2", h / 2],
    ["hd3", h / 3],
    ["hd4", h / 4],
    ["hd5", h / 5],
    ["hd6", h / 6],
    ["hd8", h / 8],
    ["hd10", h / 10],
    ["ssd2", ss / 2],
    ["ssd4", ss / 4],
    ["ssd6", ss / 6],
    ["ssd8", ss / 8],
    ["ssd16", ss / 16],
    ["ssd32", ss / 32],
    ["cd2", FULL_TURN_60K / 2],
    ["cd4", cd4],
    ["cd6", FULL_TURN_60K / 6],
    ["cd8", cd8],
    ["3cd4", 3 * cd4],
    ["3cd8", 3 * cd8],
    ["5cd8", 5 * cd8],
    ["7cd8", 7 * cd8]
  ]);
};
var resolveToken = (token, guides) => {
  if (NUMERIC_TOKEN.test(token)) return Number.parseFloat(token);
  const v = guides.get(token);
  if (v === void 0) throw new GeomEvalError(`unresolved guide reference: ${token}`);
  return v;
};
var evalFormula = (fmla, guides) => {
  const parts = fmla.trim().split(/\s+/);
  const op = parts[0];
  const a = (i) => resolveToken(parts[i + 1] ?? "", guides);
  const div = (num, den) => den === 0 ? 0 : num / den;
  switch (op) {
    case "val":
      return a(0);
    case "*/":
      return div(a(0) * a(1), a(2));
    case "+-":
      return a(0) + a(1) - a(2);
    case "+/":
      return div(a(0) + a(1), a(2));
    case "?:":
      return a(0) > 0 ? a(1) : a(2);
    case "abs":
      return Math.abs(a(0));
    case "sqrt":
      return Math.sqrt(a(0));
    case "max":
      return Math.max(a(0), a(1));
    case "min":
      return Math.min(a(0), a(1));
    case "mod":
      return Math.sqrt(a(0) * a(0) + a(1) * a(1) + a(2) * a(2));
    case "pin": {
      const lo = a(0);
      const v = a(1);
      const hi = a(2);
      return v < lo ? lo : v > hi ? hi : v;
    }
    case "sin":
      return a(0) * Math.sin(toRadians(a(1)));
    case "cos":
      return a(0) * Math.cos(toRadians(a(1)));
    case "tan":
      return a(0) * Math.tan(toRadians(a(1)));
    case "at2":
      return Math.atan2(a(1), a(0)) * 180 / Math.PI * 6e4;
    case "cat2":
      return a(0) * Math.cos(Math.atan2(a(2), a(1)));
    case "sat2":
      return a(0) * Math.sin(Math.atan2(a(2), a(1)));
    default:
      throw new GeomEvalError(`unknown fmla operator: ${op}`);
  }
};
var PRESET_GEOMETRY = {
  accentBorderCallout1: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 112500"],
      ["adj4", "val -38333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [[
          "M",
          "x1",
          "y1"
        ], [
          "L",
          "x2",
          "y2"
        ]],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  accentBorderCallout2: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 112500"],
      ["adj6", "val -46667"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "x1",
            "y1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x3",
            "y3"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  accentBorderCallout3: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 100000"],
      ["adj6", "val -16667"],
      ["adj7", "val 112963"],
      ["adj8", "val -8333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"],
      ["y4", "*/ h adj7 100000"],
      ["x4", "*/ w adj8 100000"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "x1",
            "y1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x3",
            "y3"
          ],
          [
            "L",
            "x4",
            "y4"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  accentCallout1: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 112500"],
      ["adj4", "val -38333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [[
          "M",
          "x1",
          "y1"
        ], [
          "L",
          "x2",
          "y2"
        ]],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  accentCallout2: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 112500"],
      ["adj6", "val -46667"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "x1",
            "y1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x3",
            "y3"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  accentCallout3: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 100000"],
      ["adj6", "val -16667"],
      ["adj7", "val 112963"],
      ["adj8", "val -8333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"],
      ["y4", "*/ h adj7 100000"],
      ["x4", "*/ w adj8 100000"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x1",
            "t"
          ],
          ["Z"],
          [
            "L",
            "x1",
            "b"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "x1",
            "y1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x3",
            "y3"
          ],
          [
            "L",
            "x4",
            "y4"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonBackPrevious: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g11",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonBeginning: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1 8"],
      ["g15", "*/ g13 1 4"],
      ["g16", "+- g11 g14 0"],
      ["g17", "+- g11 g15 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g17",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g16",
            "g9"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          [
            "L",
            "g16",
            "g10"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g17",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g16",
            "g9"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          [
            "L",
            "g16",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g17",
            "vc"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g16",
            "g9"
          ],
          [
            "L",
            "g16",
            "g10"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonBlank: {
    av: [],
    gd: [],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonDocument: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["dx1", "*/ ss 9 32"],
      ["g11", "+- hc 0 dx1"],
      ["g12", "+- hc dx1 0"],
      ["g13", "*/ ss 3 16"],
      ["g14", "+- g12 0 g13"],
      ["g15", "+- g9 g13 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g11",
            "g9"
          ],
          [
            "L",
            "g14",
            "g9"
          ],
          [
            "L",
            "g12",
            "g15"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g9"
          ],
          [
            "L",
            "g14",
            "g9"
          ],
          [
            "L",
            "g14",
            "g15"
          ],
          [
            "L",
            "g12",
            "g15"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g14",
            "g9"
          ],
          [
            "L",
            "g14",
            "g15"
          ],
          [
            "L",
            "g12",
            "g15"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g9"
          ],
          [
            "L",
            "g14",
            "g9"
          ],
          [
            "L",
            "g12",
            "g15"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g12",
            "g15"
          ],
          [
            "L",
            "g14",
            "g15"
          ],
          [
            "L",
            "g14",
            "g9"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonEnd: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 3 4"],
      ["g15", "*/ g13 7 8"],
      ["g16", "+- g11 g14 0"],
      ["g17", "+- g11 g15 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g16",
            "vc"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g17",
            "g9"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g17",
            "g10"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g16",
            "vc"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"],
          [
            "M",
            "g17",
            "g9"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g17",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g16",
            "vc"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          ["Z"],
          [
            "M",
            "g17",
            "g9"
          ],
          [
            "L",
            "g12",
            "g9"
          ],
          [
            "L",
            "g12",
            "g10"
          ],
          [
            "L",
            "g17",
            "g10"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonForwardNext: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g12",
            "vc"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g12",
            "vc"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g12",
            "vc"
          ],
          [
            "L",
            "g11",
            "g10"
          ],
          [
            "L",
            "g11",
            "g9"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonHelp: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g11", "+- hc 0 dx2"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1 7"],
      ["g15", "*/ g13 3 14"],
      ["g16", "*/ g13 2 7"],
      ["g19", "*/ g13 3 7"],
      ["g20", "*/ g13 4 7"],
      ["g21", "*/ g13 17 28"],
      ["g23", "*/ g13 21 28"],
      ["g24", "*/ g13 11 14"],
      ["g27", "+- g9 g16 0"],
      ["g29", "+- g9 g21 0"],
      ["g30", "+- g9 g23 0"],
      ["g31", "+- g9 g24 0"],
      ["g33", "+- g11 g15 0"],
      ["g36", "+- g11 g19 0"],
      ["g37", "+- g11 g20 0"],
      ["g41", "*/ g13 1 14"],
      ["g42", "*/ g13 3 28"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g33",
            "g27"
          ],
          [
            "A",
            "g16",
            "g16",
            "cd2",
            "cd2"
          ],
          [
            "A",
            "g14",
            "g15",
            "0",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "3cd4",
            "-5400000"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g36",
            "g30"
          ],
          [
            "L",
            "g36",
            "g29"
          ],
          [
            "A",
            "g14",
            "g15",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "cd4",
            "-5400000"
          ],
          [
            "A",
            "g14",
            "g14",
            "0",
            "-10800000"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g31"
          ],
          [
            "A",
            "g42",
            "g42",
            "3cd4",
            "21600000"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g33",
            "g27"
          ],
          [
            "A",
            "g16",
            "g16",
            "cd2",
            "cd2"
          ],
          [
            "A",
            "g14",
            "g15",
            "0",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "3cd4",
            "-5400000"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g36",
            "g30"
          ],
          [
            "L",
            "g36",
            "g29"
          ],
          [
            "A",
            "g14",
            "g15",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "cd4",
            "-5400000"
          ],
          [
            "A",
            "g14",
            "g14",
            "0",
            "-10800000"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g31"
          ],
          [
            "A",
            "g42",
            "g42",
            "3cd4",
            "21600000"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g33",
            "g27"
          ],
          [
            "A",
            "g16",
            "g16",
            "cd2",
            "cd2"
          ],
          [
            "A",
            "g14",
            "g15",
            "0",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "3cd4",
            "-5400000"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g36",
            "g30"
          ],
          [
            "L",
            "g36",
            "g29"
          ],
          [
            "A",
            "g14",
            "g15",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "g41",
            "g42",
            "cd4",
            "-5400000"
          ],
          [
            "A",
            "g14",
            "g14",
            "0",
            "-10800000"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g31"
          ],
          [
            "A",
            "g42",
            "g42",
            "3cd4",
            "21600000"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonHome: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1 16"],
      ["g15", "*/ g13 1 8"],
      ["g16", "*/ g13 3 16"],
      ["g17", "*/ g13 5 16"],
      ["g18", "*/ g13 7 16"],
      ["g19", "*/ g13 9 16"],
      ["g20", "*/ g13 11 16"],
      ["g21", "*/ g13 3 4"],
      ["g22", "*/ g13 13 16"],
      ["g23", "*/ g13 7 8"],
      ["g24", "+- g9 g14 0"],
      ["g25", "+- g9 g16 0"],
      ["g26", "+- g9 g17 0"],
      ["g27", "+- g9 g21 0"],
      ["g28", "+- g11 g15 0"],
      ["g29", "+- g11 g18 0"],
      ["g30", "+- g11 g19 0"],
      ["g31", "+- g11 g20 0"],
      ["g32", "+- g11 g22 0"],
      ["g33", "+- g11 g23 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "L",
            "g11",
            "vc"
          ],
          [
            "L",
            "g28",
            "vc"
          ],
          [
            "L",
            "g28",
            "g10"
          ],
          [
            "L",
            "g33",
            "g10"
          ],
          [
            "L",
            "g33",
            "vc"
          ],
          [
            "L",
            "g12",
            "vc"
          ],
          [
            "L",
            "g32",
            "g26"
          ],
          [
            "L",
            "g32",
            "g24"
          ],
          [
            "L",
            "g31",
            "g24"
          ],
          [
            "L",
            "g31",
            "g25"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g32",
            "g26"
          ],
          [
            "L",
            "g32",
            "g24"
          ],
          [
            "L",
            "g31",
            "g24"
          ],
          [
            "L",
            "g31",
            "g25"
          ],
          ["Z"],
          [
            "M",
            "g28",
            "vc"
          ],
          [
            "L",
            "g28",
            "g10"
          ],
          [
            "L",
            "g29",
            "g10"
          ],
          [
            "L",
            "g29",
            "g27"
          ],
          [
            "L",
            "g30",
            "g27"
          ],
          [
            "L",
            "g30",
            "g10"
          ],
          [
            "L",
            "g33",
            "g10"
          ],
          [
            "L",
            "g33",
            "vc"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "L",
            "g11",
            "vc"
          ],
          [
            "L",
            "g12",
            "vc"
          ],
          ["Z"],
          [
            "M",
            "g29",
            "g27"
          ],
          [
            "L",
            "g30",
            "g27"
          ],
          [
            "L",
            "g30",
            "g10"
          ],
          [
            "L",
            "g29",
            "g10"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "L",
            "g31",
            "g25"
          ],
          [
            "L",
            "g31",
            "g24"
          ],
          [
            "L",
            "g32",
            "g24"
          ],
          [
            "L",
            "g32",
            "g26"
          ],
          [
            "L",
            "g12",
            "vc"
          ],
          [
            "L",
            "g33",
            "vc"
          ],
          [
            "L",
            "g33",
            "g10"
          ],
          [
            "L",
            "g28",
            "g10"
          ],
          [
            "L",
            "g28",
            "vc"
          ],
          [
            "L",
            "g11",
            "vc"
          ],
          ["Z"],
          [
            "M",
            "g31",
            "g25"
          ],
          [
            "L",
            "g32",
            "g26"
          ],
          [
            "M",
            "g33",
            "vc"
          ],
          [
            "L",
            "g28",
            "vc"
          ],
          [
            "M",
            "g29",
            "g10"
          ],
          [
            "L",
            "g29",
            "g27"
          ],
          [
            "L",
            "g30",
            "g27"
          ],
          [
            "L",
            "g30",
            "g10"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonInformation: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g11", "+- hc 0 dx2"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1 32"],
      ["g17", "*/ g13 5 16"],
      ["g18", "*/ g13 3 8"],
      ["g19", "*/ g13 13 32"],
      ["g20", "*/ g13 19 32"],
      ["g22", "*/ g13 11 16"],
      ["g23", "*/ g13 13 16"],
      ["g24", "*/ g13 7 8"],
      ["g25", "+- g9 g14 0"],
      ["g28", "+- g9 g17 0"],
      ["g29", "+- g9 g18 0"],
      ["g30", "+- g9 g23 0"],
      ["g31", "+- g9 g24 0"],
      ["g32", "+- g11 g17 0"],
      ["g34", "+- g11 g19 0"],
      ["g35", "+- g11 g20 0"],
      ["g37", "+- g11 g22 0"],
      ["g38", "*/ g13 3 32"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "A",
            "dx2",
            "dx2",
            "3cd4",
            "21600000"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "A",
            "dx2",
            "dx2",
            "3cd4",
            "21600000"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g25"
          ],
          [
            "A",
            "g38",
            "g38",
            "3cd4",
            "21600000"
          ],
          [
            "M",
            "g32",
            "g28"
          ],
          [
            "L",
            "g32",
            "g29"
          ],
          [
            "L",
            "g34",
            "g29"
          ],
          [
            "L",
            "g34",
            "g30"
          ],
          [
            "L",
            "g32",
            "g30"
          ],
          [
            "L",
            "g32",
            "g31"
          ],
          [
            "L",
            "g37",
            "g31"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g35",
            "g30"
          ],
          [
            "L",
            "g35",
            "g28"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "g25"
          ],
          [
            "A",
            "g38",
            "g38",
            "3cd4",
            "21600000"
          ],
          [
            "M",
            "g32",
            "g28"
          ],
          [
            "L",
            "g35",
            "g28"
          ],
          [
            "L",
            "g35",
            "g30"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g37",
            "g31"
          ],
          [
            "L",
            "g32",
            "g31"
          ],
          [
            "L",
            "g32",
            "g30"
          ],
          [
            "L",
            "g34",
            "g30"
          ],
          [
            "L",
            "g34",
            "g29"
          ],
          [
            "L",
            "g32",
            "g29"
          ],
          ["Z"]
        ],
        fill: "lighten",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "g9"
          ],
          [
            "A",
            "dx2",
            "dx2",
            "3cd4",
            "21600000"
          ],
          ["Z"],
          [
            "M",
            "hc",
            "g25"
          ],
          [
            "A",
            "g38",
            "g38",
            "3cd4",
            "21600000"
          ],
          [
            "M",
            "g32",
            "g28"
          ],
          [
            "L",
            "g35",
            "g28"
          ],
          [
            "L",
            "g35",
            "g30"
          ],
          [
            "L",
            "g37",
            "g30"
          ],
          [
            "L",
            "g37",
            "g31"
          ],
          [
            "L",
            "g32",
            "g31"
          ],
          [
            "L",
            "g32",
            "g30"
          ],
          [
            "L",
            "g34",
            "g30"
          ],
          [
            "L",
            "g34",
            "g29"
          ],
          [
            "L",
            "g32",
            "g29"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonMovie: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1455 21600"],
      ["g15", "*/ g13 1905 21600"],
      ["g16", "*/ g13 2325 21600"],
      ["g17", "*/ g13 16155 21600"],
      ["g18", "*/ g13 17010 21600"],
      ["g19", "*/ g13 19335 21600"],
      ["g20", "*/ g13 19725 21600"],
      ["g21", "*/ g13 20595 21600"],
      ["g22", "*/ g13 5280 21600"],
      ["g23", "*/ g13 5730 21600"],
      ["g24", "*/ g13 6630 21600"],
      ["g25", "*/ g13 7492 21600"],
      ["g26", "*/ g13 9067 21600"],
      ["g27", "*/ g13 9555 21600"],
      ["g28", "*/ g13 13342 21600"],
      ["g29", "*/ g13 14580 21600"],
      ["g30", "*/ g13 15592 21600"],
      ["g31", "+- g11 g14 0"],
      ["g32", "+- g11 g15 0"],
      ["g33", "+- g11 g16 0"],
      ["g34", "+- g11 g17 0"],
      ["g35", "+- g11 g18 0"],
      ["g36", "+- g11 g19 0"],
      ["g37", "+- g11 g20 0"],
      ["g38", "+- g11 g21 0"],
      ["g39", "+- g9 g22 0"],
      ["g40", "+- g9 g23 0"],
      ["g41", "+- g9 g24 0"],
      ["g42", "+- g9 g25 0"],
      ["g43", "+- g9 g26 0"],
      ["g44", "+- g9 g27 0"],
      ["g45", "+- g9 g28 0"],
      ["g46", "+- g9 g29 0"],
      ["g47", "+- g9 g30 0"],
      ["g48", "+- g9 g31 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g11",
            "g39"
          ],
          [
            "L",
            "g11",
            "g44"
          ],
          [
            "L",
            "g31",
            "g44"
          ],
          [
            "L",
            "g32",
            "g43"
          ],
          [
            "L",
            "g33",
            "g43"
          ],
          [
            "L",
            "g33",
            "g47"
          ],
          [
            "L",
            "g35",
            "g47"
          ],
          [
            "L",
            "g35",
            "g45"
          ],
          [
            "L",
            "g36",
            "g45"
          ],
          [
            "L",
            "g38",
            "g46"
          ],
          [
            "L",
            "g12",
            "g46"
          ],
          [
            "L",
            "g12",
            "g41"
          ],
          [
            "L",
            "g38",
            "g41"
          ],
          [
            "L",
            "g37",
            "g42"
          ],
          [
            "L",
            "g35",
            "g42"
          ],
          [
            "L",
            "g35",
            "g41"
          ],
          [
            "L",
            "g34",
            "g40"
          ],
          [
            "L",
            "g32",
            "g40"
          ],
          [
            "L",
            "g31",
            "g39"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g39"
          ],
          [
            "L",
            "g11",
            "g44"
          ],
          [
            "L",
            "g31",
            "g44"
          ],
          [
            "L",
            "g32",
            "g43"
          ],
          [
            "L",
            "g33",
            "g43"
          ],
          [
            "L",
            "g33",
            "g47"
          ],
          [
            "L",
            "g35",
            "g47"
          ],
          [
            "L",
            "g35",
            "g45"
          ],
          [
            "L",
            "g36",
            "g45"
          ],
          [
            "L",
            "g38",
            "g46"
          ],
          [
            "L",
            "g12",
            "g46"
          ],
          [
            "L",
            "g12",
            "g41"
          ],
          [
            "L",
            "g38",
            "g41"
          ],
          [
            "L",
            "g37",
            "g42"
          ],
          [
            "L",
            "g35",
            "g42"
          ],
          [
            "L",
            "g35",
            "g41"
          ],
          [
            "L",
            "g34",
            "g40"
          ],
          [
            "L",
            "g32",
            "g40"
          ],
          [
            "L",
            "g31",
            "g39"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g39"
          ],
          [
            "L",
            "g31",
            "g39"
          ],
          [
            "L",
            "g32",
            "g40"
          ],
          [
            "L",
            "g34",
            "g40"
          ],
          [
            "L",
            "g35",
            "g41"
          ],
          [
            "L",
            "g35",
            "g42"
          ],
          [
            "L",
            "g37",
            "g42"
          ],
          [
            "L",
            "g38",
            "g41"
          ],
          [
            "L",
            "g12",
            "g41"
          ],
          [
            "L",
            "g12",
            "g46"
          ],
          [
            "L",
            "g38",
            "g46"
          ],
          [
            "L",
            "g36",
            "g45"
          ],
          [
            "L",
            "g35",
            "g45"
          ],
          [
            "L",
            "g35",
            "g47"
          ],
          [
            "L",
            "g33",
            "g47"
          ],
          [
            "L",
            "g33",
            "g43"
          ],
          [
            "L",
            "g32",
            "g43"
          ],
          [
            "L",
            "g31",
            "g44"
          ],
          [
            "L",
            "g11",
            "g44"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonReturn: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 7 8"],
      ["g15", "*/ g13 3 4"],
      ["g16", "*/ g13 5 8"],
      ["g17", "*/ g13 3 8"],
      ["g18", "*/ g13 1 4"],
      ["g19", "+- g9 g15 0"],
      ["g20", "+- g9 g16 0"],
      ["g21", "+- g9 g18 0"],
      ["g22", "+- g11 g14 0"],
      ["g23", "+- g11 g15 0"],
      ["g24", "+- g11 g16 0"],
      ["g25", "+- g11 g17 0"],
      ["g26", "+- g11 g18 0"],
      ["g27", "*/ g13 1 8"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g12",
            "g21"
          ],
          [
            "L",
            "g23",
            "g9"
          ],
          [
            "L",
            "hc",
            "g21"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          [
            "L",
            "g24",
            "g20"
          ],
          [
            "A",
            "g27",
            "g27",
            "0",
            "cd4"
          ],
          [
            "L",
            "g25",
            "g19"
          ],
          [
            "A",
            "g27",
            "g27",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "g26",
            "g21"
          ],
          [
            "L",
            "g11",
            "g21"
          ],
          [
            "L",
            "g11",
            "g20"
          ],
          [
            "A",
            "g17",
            "g17",
            "cd2",
            "-5400000"
          ],
          [
            "L",
            "hc",
            "g10"
          ],
          [
            "A",
            "g17",
            "g17",
            "cd4",
            "-5400000"
          ],
          [
            "L",
            "g22",
            "g21"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g12",
            "g21"
          ],
          [
            "L",
            "g23",
            "g9"
          ],
          [
            "L",
            "hc",
            "g21"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          [
            "L",
            "g24",
            "g20"
          ],
          [
            "A",
            "g27",
            "g27",
            "0",
            "cd4"
          ],
          [
            "L",
            "g25",
            "g19"
          ],
          [
            "A",
            "g27",
            "g27",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "g26",
            "g21"
          ],
          [
            "L",
            "g11",
            "g21"
          ],
          [
            "L",
            "g11",
            "g20"
          ],
          [
            "A",
            "g17",
            "g17",
            "cd2",
            "-5400000"
          ],
          [
            "L",
            "hc",
            "g10"
          ],
          [
            "A",
            "g17",
            "g17",
            "cd4",
            "-5400000"
          ],
          [
            "L",
            "g22",
            "g21"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g12",
            "g21"
          ],
          [
            "L",
            "g22",
            "g21"
          ],
          [
            "L",
            "g22",
            "g20"
          ],
          [
            "A",
            "g17",
            "g17",
            "0",
            "cd4"
          ],
          [
            "L",
            "g25",
            "g10"
          ],
          [
            "A",
            "g17",
            "g17",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "g11",
            "g21"
          ],
          [
            "L",
            "g26",
            "g21"
          ],
          [
            "L",
            "g26",
            "g20"
          ],
          [
            "A",
            "g27",
            "g27",
            "cd2",
            "-5400000"
          ],
          [
            "L",
            "hc",
            "g19"
          ],
          [
            "A",
            "g27",
            "g27",
            "cd4",
            "-5400000"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          [
            "L",
            "hc",
            "g21"
          ],
          [
            "L",
            "g23",
            "g9"
          ],
          ["Z"]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  actionButtonSound: {
    av: [],
    gd: [
      ["dx2", "*/ ss 3 8"],
      ["g9", "+- vc 0 dx2"],
      ["g10", "+- vc dx2 0"],
      ["g11", "+- hc 0 dx2"],
      ["g12", "+- hc dx2 0"],
      ["g13", "*/ ss 3 4"],
      ["g14", "*/ g13 1 8"],
      ["g15", "*/ g13 5 16"],
      ["g16", "*/ g13 5 8"],
      ["g17", "*/ g13 11 16"],
      ["g18", "*/ g13 3 4"],
      ["g19", "*/ g13 7 8"],
      ["g20", "+- g9 g14 0"],
      ["g21", "+- g9 g15 0"],
      ["g22", "+- g9 g17 0"],
      ["g23", "+- g9 g19 0"],
      ["g24", "+- g11 g15 0"],
      ["g25", "+- g11 g16 0"],
      ["g26", "+- g11 g18 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "g11",
            "g21"
          ],
          [
            "L",
            "g11",
            "g22"
          ],
          [
            "L",
            "g24",
            "g22"
          ],
          [
            "L",
            "g25",
            "g10"
          ],
          [
            "L",
            "g25",
            "g9"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g21"
          ],
          [
            "L",
            "g11",
            "g22"
          ],
          [
            "L",
            "g24",
            "g22"
          ],
          [
            "L",
            "g25",
            "g10"
          ],
          [
            "L",
            "g25",
            "g9"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "g11",
            "g21"
          ],
          [
            "L",
            "g24",
            "g21"
          ],
          [
            "L",
            "g25",
            "g9"
          ],
          [
            "L",
            "g25",
            "g10"
          ],
          [
            "L",
            "g24",
            "g22"
          ],
          [
            "L",
            "g11",
            "g22"
          ],
          ["Z"],
          [
            "M",
            "g26",
            "g21"
          ],
          [
            "L",
            "g12",
            "g20"
          ],
          [
            "M",
            "g26",
            "vc"
          ],
          [
            "L",
            "g12",
            "vc"
          ],
          [
            "M",
            "g26",
            "g22"
          ],
          [
            "L",
            "g12",
            "g23"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  arc: {
    av: [["adj1", "val 16200000"], ["adj2", "val 0"]],
    gd: [
      ["stAng", "pin 0 adj1 21599999"],
      ["enAng", "pin 0 adj2 21599999"],
      ["sw11", "+- enAng 0 stAng"],
      ["sw12", "+- sw11 21600000 0"],
      ["swAng", "?: sw11 sw11 sw12"],
      ["wt1", "sin wd2 stAng"],
      ["ht1", "cos hd2 stAng"],
      ["dx1", "cat2 wd2 ht1 wt1"],
      ["dy1", "sat2 hd2 ht1 wt1"],
      ["wt2", "sin wd2 enAng"],
      ["ht2", "cos hd2 enAng"],
      ["dx2", "cat2 wd2 ht2 wt2"],
      ["dy2", "sat2 hd2 ht2 wt2"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["x2", "+- hc dx2 0"],
      ["y2", "+- vc dy2 0"],
      ["sw0", "+- 21600000 0 stAng"],
      ["da1", "+- swAng 0 sw0"],
      ["g1", "max x1 x2"],
      ["ir", "?: da1 r g1"],
      ["sw1", "+- cd4 0 stAng"],
      ["sw2", "+- 27000000 0 stAng"],
      ["sw3", "?: sw1 sw1 sw2"],
      ["da2", "+- swAng 0 sw3"],
      ["g5", "max y1 y2"],
      ["ib", "?: da2 b g5"],
      ["sw4", "+- cd2 0 stAng"],
      ["sw5", "+- 32400000 0 stAng"],
      ["sw6", "?: sw4 sw4 sw5"],
      ["da3", "+- swAng 0 sw6"],
      ["g9", "min x1 x2"],
      ["il", "?: da3 l g9"],
      ["sw7", "+- 3cd4 0 stAng"],
      ["sw8", "+- 37800000 0 stAng"],
      ["sw9", "?: sw7 sw7 sw8"],
      ["da4", "+- swAng 0 sw9"],
      ["g13", "min y1 y2"],
      ["it", "?: da4 t g13"],
      ["cang1", "+- stAng 0 cd4"],
      ["cang2", "+- enAng cd4 0"],
      ["cang3", "+/ cang1 cang2 2"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "A",
          "wd2",
          "hd2",
          "stAng",
          "swAng"
        ],
        [
          "L",
          "hc",
          "vc"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [[
        "M",
        "x1",
        "y1"
      ], [
        "A",
        "wd2",
        "hd2",
        "stAng",
        "swAng"
      ]],
      fill: "none"
    }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  bentArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 43750"]
    ],
    gd: [
      ["a2", "pin 0 adj2 50000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["a3", "pin 0 adj3 50000"],
      ["th", "*/ ss a1 100000"],
      ["aw2", "*/ ss a2 100000"],
      ["th2", "*/ th 1 2"],
      ["dh2", "+- aw2 0 th2"],
      ["ah", "*/ ss a3 100000"],
      ["bw", "+- r 0 ah"],
      ["bh", "+- b 0 dh2"],
      ["bs", "min bw bh"],
      ["maxAdj4", "*/ 100000 bs ss"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["bd", "*/ ss a4 100000"],
      ["bd3", "+- bd 0 th"],
      ["bd2", "max bd3 0"],
      ["x3", "+- th bd2 0"],
      ["x4", "+- r 0 ah"],
      ["y3", "+- dh2 th 0"],
      ["y4", "+- y3 dh2 0"],
      ["y5", "+- dh2 bd 0"],
      ["y6", "+- y3 bd2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "l",
        "y5"
      ],
      [
        "A",
        "bd",
        "bd",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "x4",
        "dh2"
      ],
      [
        "L",
        "x4",
        "t"
      ],
      [
        "L",
        "r",
        "aw2"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "A",
        "bd2",
        "bd2",
        "3cd4",
        "-5400000"
      ],
      [
        "L",
        "th",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bentConnector2: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bentConnector3: {
    av: [["adj1", "val 50000"]],
    gd: [["x1", "*/ w adj1 100000"]],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "x1",
          "t"
        ],
        [
          "L",
          "x1",
          "b"
        ],
        [
          "L",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bentConnector4: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["x1", "*/ w adj1 100000"],
      ["x2", "+/ x1 r 2"],
      ["y2", "*/ h adj2 100000"],
      ["y1", "+/ t y2 2"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "x1",
          "t"
        ],
        [
          "L",
          "x1",
          "y2"
        ],
        [
          "L",
          "r",
          "y2"
        ],
        [
          "L",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bentConnector5: {
    av: [
      ["adj1", "val 50000"],
      ["adj2", "val 50000"],
      ["adj3", "val 50000"]
    ],
    gd: [
      ["x1", "*/ w adj1 100000"],
      ["x3", "*/ w adj3 100000"],
      ["x2", "+/ x1 x3 2"],
      ["y2", "*/ h adj2 100000"],
      ["y1", "+/ t y2 2"],
      ["y3", "+/ b y2 2"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "x1",
          "t"
        ],
        [
          "L",
          "x1",
          "y2"
        ],
        [
          "L",
          "x3",
          "y2"
        ],
        [
          "L",
          "x3",
          "b"
        ],
        [
          "L",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bentUpArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["a3", "pin 0 adj3 50000"],
      ["y1", "*/ ss a3 100000"],
      ["dx1", "*/ ss a2 50000"],
      ["x1", "+- r 0 dx1"],
      ["dx3", "*/ ss a2 100000"],
      ["x3", "+- r 0 dx3"],
      ["dx2", "*/ ss a1 200000"],
      ["x2", "+- x3 0 dx2"],
      ["x4", "+- x3 dx2 0"],
      ["dy2", "*/ ss a1 100000"],
      ["y2", "+- b 0 dy2"],
      ["x0", "*/ x4 1 2"],
      ["y3", "+/ y2 b 2"],
      ["y15", "+/ y1 b 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "x4",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "y2",
      "x4",
      "b"
    ]
  },
  bevel: {
    av: [["adj", "val 12500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "x1",
            "x1"
          ],
          [
            "L",
            "x2",
            "x1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x1",
            "y2"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "x2",
            "x1"
          ],
          [
            "L",
            "x1",
            "x1"
          ],
          ["Z"]
        ],
        fill: "lightenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "b"
          ],
          [
            "L",
            "x1",
            "y2"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "r",
            "b"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "x1",
            "x1"
          ],
          [
            "L",
            "x1",
            "y2"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        fill: "lighten",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x2",
            "x1"
          ],
          ["Z"]
        ],
        fill: "darken",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "x1",
            "x1"
          ],
          [
            "L",
            "x2",
            "x1"
          ],
          [
            "L",
            "x2",
            "y2"
          ],
          [
            "L",
            "x1",
            "y2"
          ],
          ["Z"],
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "x1",
            "x1"
          ],
          [
            "M",
            "l",
            "b"
          ],
          [
            "L",
            "x1",
            "y2"
          ],
          [
            "M",
            "r",
            "t"
          ],
          [
            "L",
            "x2",
            "x1"
          ],
          [
            "M",
            "r",
            "b"
          ],
          [
            "L",
            "x2",
            "y2"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x1",
      "x1",
      "x2",
      "y2"
    ]
  },
  blockArc: {
    av: [
      ["adj1", "val 10800000"],
      ["adj2", "val 0"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["stAng", "pin 0 adj1 21599999"],
      ["istAng", "pin 0 adj2 21599999"],
      ["a3", "pin 0 adj3 50000"],
      ["sw11", "+- istAng 0 stAng"],
      ["sw12", "+- sw11 21600000 0"],
      ["swAng", "?: sw11 sw11 sw12"],
      ["iswAng", "+- 0 0 swAng"],
      ["wt1", "sin wd2 stAng"],
      ["ht1", "cos hd2 stAng"],
      ["wt3", "sin wd2 istAng"],
      ["ht3", "cos hd2 istAng"],
      ["dx1", "cat2 wd2 ht1 wt1"],
      ["dy1", "sat2 hd2 ht1 wt1"],
      ["dx3", "cat2 wd2 ht3 wt3"],
      ["dy3", "sat2 hd2 ht3 wt3"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["x3", "+- hc dx3 0"],
      ["y3", "+- vc dy3 0"],
      ["dr", "*/ ss a3 100000"],
      ["iwd2", "+- wd2 0 dr"],
      ["ihd2", "+- hd2 0 dr"],
      ["wt2", "sin iwd2 istAng"],
      ["ht2", "cos ihd2 istAng"],
      ["wt4", "sin iwd2 stAng"],
      ["ht4", "cos ihd2 stAng"],
      ["dx2", "cat2 iwd2 ht2 wt2"],
      ["dy2", "sat2 ihd2 ht2 wt2"],
      ["dx4", "cat2 iwd2 ht4 wt4"],
      ["dy4", "sat2 ihd2 ht4 wt4"],
      ["x2", "+- hc dx2 0"],
      ["y2", "+- vc dy2 0"],
      ["x4", "+- hc dx4 0"],
      ["y4", "+- vc dy4 0"],
      ["sw0", "+- 21600000 0 stAng"],
      ["da1", "+- swAng 0 sw0"],
      ["g1", "max x1 x2"],
      ["g2", "max x3 x4"],
      ["g3", "max g1 g2"],
      ["ir", "?: da1 r g3"],
      ["sw1", "+- cd4 0 stAng"],
      ["sw2", "+- 27000000 0 stAng"],
      ["sw3", "?: sw1 sw1 sw2"],
      ["da2", "+- swAng 0 sw3"],
      ["g5", "max y1 y2"],
      ["g6", "max y3 y4"],
      ["g7", "max g5 g6"],
      ["ib", "?: da2 b g7"],
      ["sw4", "+- cd2 0 stAng"],
      ["sw5", "+- 32400000 0 stAng"],
      ["sw6", "?: sw4 sw4 sw5"],
      ["da3", "+- swAng 0 sw6"],
      ["g9", "min x1 x2"],
      ["g10", "min x3 x4"],
      ["g11", "min g9 g10"],
      ["il", "?: da3 l g11"],
      ["sw7", "+- 3cd4 0 stAng"],
      ["sw8", "+- 37800000 0 stAng"],
      ["sw9", "?: sw7 sw7 sw8"],
      ["da4", "+- swAng 0 sw9"],
      ["g13", "min y1 y2"],
      ["g14", "min y3 y4"],
      ["g15", "min g13 g14"],
      ["it", "?: da4 t g15"],
      ["x5", "+/ x1 x4 2"],
      ["y5", "+/ y1 y4 2"],
      ["x6", "+/ x3 x2 2"],
      ["y6", "+/ y3 y2 2"],
      ["cang1", "+- stAng 0 cd4"],
      ["cang2", "+- istAng cd4 0"],
      ["cang3", "+/ cang1 cang2 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "stAng",
        "swAng"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "istAng",
        "iswAng"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  borderCallout1: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 112500"],
      ["adj4", "val -38333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }, {
      commands: [[
        "M",
        "x1",
        "y1"
      ], [
        "L",
        "x2",
        "y2"
      ]],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  borderCallout2: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 112500"],
      ["adj6", "val -46667"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }, {
      commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "L",
          "x2",
          "y2"
        ],
        [
          "L",
          "x3",
          "y3"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  borderCallout3: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 100000"],
      ["adj6", "val -16667"],
      ["adj7", "val 112963"],
      ["adj8", "val -8333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"],
      ["y4", "*/ h adj7 100000"],
      ["x4", "*/ w adj8 100000"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }, {
      commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "L",
          "x2",
          "y2"
        ],
        [
          "L",
          "x3",
          "y3"
        ],
        [
          "L",
          "x4",
          "y4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  bracePair: {
    av: [["adj", "val 8333"]],
    gd: [
      ["a", "pin 0 adj 25000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "*/ ss a 50000"],
      ["x3", "+- r 0 x2"],
      ["x4", "+- r 0 x1"],
      ["y2", "+- vc 0 x1"],
      ["y3", "+- vc x1 0"],
      ["y4", "+- b 0 x1"],
      ["it", "*/ x1 29289 100000"],
      ["il", "+- x1 it 0"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 it"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "x2",
          "b"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "x1",
          "y3"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "-5400000"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "-5400000"
        ],
        [
          "L",
          "x1",
          "x1"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "cd4"
        ],
        [
          "L",
          "x3",
          "t"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "x4",
          "y2"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "-5400000"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "-5400000"
        ],
        [
          "L",
          "x4",
          "y4"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "x2",
          "b"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "x1",
          "y3"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "-5400000"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "-5400000"
        ],
        [
          "L",
          "x1",
          "x1"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "cd4"
        ],
        [
          "M",
          "x3",
          "t"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "x4",
          "y2"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "-5400000"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "-5400000"
        ],
        [
          "L",
          "x4",
          "y4"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  bracketPair: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"],
      ["il", "*/ x1 29289 100000"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "x1"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "cd4"
        ],
        [
          "L",
          "x2",
          "t"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "r",
          "y2"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "cd4"
        ],
        [
          "L",
          "x1",
          "b"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "x1",
          "b"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "l",
          "x1"
        ],
        [
          "A",
          "x1",
          "x1",
          "cd2",
          "cd4"
        ],
        [
          "M",
          "x2",
          "t"
        ],
        [
          "A",
          "x1",
          "x1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "r",
          "y2"
        ],
        [
          "A",
          "x1",
          "x1",
          "0",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  callout1: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 112500"],
      ["adj4", "val -38333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [[
        "M",
        "x1",
        "y1"
      ], [
        "L",
        "x2",
        "y2"
      ]],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  callout2: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 112500"],
      ["adj6", "val -46667"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "L",
          "x2",
          "y2"
        ],
        [
          "L",
          "x3",
          "y3"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  callout3: {
    av: [
      ["adj1", "val 18750"],
      ["adj2", "val -8333"],
      ["adj3", "val 18750"],
      ["adj4", "val -16667"],
      ["adj5", "val 100000"],
      ["adj6", "val -16667"],
      ["adj7", "val 112963"],
      ["adj8", "val -8333"]
    ],
    gd: [
      ["y1", "*/ h adj1 100000"],
      ["x1", "*/ w adj2 100000"],
      ["y2", "*/ h adj3 100000"],
      ["x2", "*/ w adj4 100000"],
      ["y3", "*/ h adj5 100000"],
      ["x3", "*/ w adj6 100000"],
      ["y4", "*/ h adj7 100000"],
      ["x4", "*/ w adj8 100000"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "L",
          "x2",
          "y2"
        ],
        [
          "L",
          "x3",
          "y3"
        ],
        [
          "L",
          "x4",
          "y4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  can: {
    av: [["adj", "val 25000"]],
    gd: [
      ["maxAdj", "*/ 50000 h ss"],
      ["a", "pin 0 adj maxAdj"],
      ["y1", "*/ ss a 200000"],
      ["y2", "+- y1 y1 0"],
      ["y3", "+- b 0 y1"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "y1"
          ],
          [
            "A",
            "wd2",
            "y1",
            "cd2",
            "-10800000"
          ],
          [
            "L",
            "r",
            "y3"
          ],
          [
            "A",
            "wd2",
            "y1",
            "0",
            "cd2"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "y1"
          ],
          [
            "A",
            "wd2",
            "y1",
            "cd2",
            "cd2"
          ],
          [
            "A",
            "wd2",
            "y1",
            "0",
            "cd2"
          ],
          ["Z"]
        ],
        fill: "lighten",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "r",
            "y1"
          ],
          [
            "A",
            "wd2",
            "y1",
            "0",
            "cd2"
          ],
          [
            "A",
            "wd2",
            "y1",
            "cd2",
            "cd2"
          ],
          [
            "L",
            "r",
            "y3"
          ],
          [
            "A",
            "wd2",
            "y1",
            "0",
            "cd2"
          ],
          [
            "L",
            "l",
            "y1"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "y2",
      "r",
      "y3"
    ]
  },
  chartPlus: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "5",
          "0"
        ],
        [
          "L",
          "5",
          "10"
        ],
        [
          "M",
          "0",
          "5"
        ],
        [
          "L",
          "10",
          "5"
        ]
      ],
      w: 10,
      h: 10,
      fill: "none"
    }, {
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "0",
          "10"
        ],
        [
          "L",
          "10",
          "10"
        ],
        [
          "L",
          "10",
          "0"
        ],
        ["Z"]
      ],
      w: 10,
      h: 10,
      stroke: false
    }]
  },
  chartStar: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "10",
          "10"
        ],
        [
          "M",
          "0",
          "10"
        ],
        [
          "L",
          "10",
          "0"
        ],
        [
          "M",
          "5",
          "0"
        ],
        [
          "L",
          "5",
          "10"
        ]
      ],
      w: 10,
      h: 10,
      fill: "none"
    }, {
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "0",
          "10"
        ],
        [
          "L",
          "10",
          "10"
        ],
        [
          "L",
          "10",
          "0"
        ],
        ["Z"]
      ],
      w: 10,
      h: 10,
      stroke: false
    }]
  },
  chartX: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "10",
          "10"
        ],
        [
          "M",
          "0",
          "10"
        ],
        [
          "L",
          "10",
          "0"
        ]
      ],
      w: 10,
      h: 10,
      fill: "none"
    }, {
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "0",
          "10"
        ],
        [
          "L",
          "10",
          "10"
        ],
        [
          "L",
          "10",
          "0"
        ],
        ["Z"]
      ],
      w: 10,
      h: 10,
      stroke: false
    }]
  },
  chevron: {
    av: [["adj", "val 50000"]],
    gd: [
      ["maxAdj", "*/ 100000 w ss"],
      ["a", "pin 0 adj maxAdj"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["x3", "*/ x2 1 2"],
      ["dx", "+- x2 0 x1"],
      ["il", "?: dx x1 l"],
      ["ir", "?: dx x2 r"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      [
        "L",
        "x1",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "t",
      "ir",
      "b"
    ]
  },
  chord: {
    av: [["adj1", "val 2700000"], ["adj2", "val 16200000"]],
    gd: [
      ["stAng", "pin 0 adj1 21599999"],
      ["enAng", "pin 0 adj2 21599999"],
      ["sw1", "+- enAng 0 stAng"],
      ["sw2", "+- sw1 21600000 0"],
      ["swAng", "?: sw1 sw1 sw2"],
      ["wt1", "sin wd2 stAng"],
      ["ht1", "cos hd2 stAng"],
      ["dx1", "cat2 wd2 ht1 wt1"],
      ["dy1", "sat2 hd2 ht1 wt1"],
      ["wt2", "sin wd2 enAng"],
      ["ht2", "cos hd2 enAng"],
      ["dx2", "cat2 wd2 ht2 wt2"],
      ["dy2", "sat2 hd2 ht2 wt2"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["x2", "+- hc dx2 0"],
      ["y2", "+- vc dy2 0"],
      ["x3", "+/ x1 x2 2"],
      ["y3", "+/ y1 y2 2"],
      ["midAng0", "*/ swAng 1 2"],
      ["midAng", "+- stAng midAng0 cd2"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "stAng",
        "swAng"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  circularArrow: {
    av: [
      ["adj1", "val 12500"],
      ["adj2", "val 1142319"],
      ["adj3", "val 20457681"],
      ["adj4", "val 10800000"],
      ["adj5", "val 12500"]
    ],
    gd: [
      ["a5", "pin 0 adj5 25000"],
      ["maxAdj1", "*/ a5 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["enAng", "pin 1 adj3 21599999"],
      ["stAng", "pin 0 adj4 21599999"],
      ["th", "*/ ss a1 100000"],
      ["thh", "*/ ss a5 100000"],
      ["th2", "*/ th 1 2"],
      ["rw1", "+- wd2 th2 thh"],
      ["rh1", "+- hd2 th2 thh"],
      ["rw2", "+- rw1 0 th"],
      ["rh2", "+- rh1 0 th"],
      ["rw3", "+- rw2 th2 0"],
      ["rh3", "+- rh2 th2 0"],
      ["wtH", "sin rw3 enAng"],
      ["htH", "cos rh3 enAng"],
      ["dxH", "cat2 rw3 htH wtH"],
      ["dyH", "sat2 rh3 htH wtH"],
      ["xH", "+- hc dxH 0"],
      ["yH", "+- vc dyH 0"],
      ["rI", "min rw2 rh2"],
      ["u1", "*/ dxH dxH 1"],
      ["u2", "*/ dyH dyH 1"],
      ["u3", "*/ rI rI 1"],
      ["u4", "+- u1 0 u3"],
      ["u5", "+- u2 0 u3"],
      ["u6", "*/ u4 u5 u1"],
      ["u7", "*/ u6 1 u2"],
      ["u8", "+- 1 0 u7"],
      ["u9", "sqrt u8"],
      ["u10", "*/ u4 1 dxH"],
      ["u11", "*/ u10 1 dyH"],
      ["u12", "+/ 1 u9 u11"],
      ["u13", "at2 1 u12"],
      ["u14", "+- u13 21600000 0"],
      ["u15", "?: u13 u13 u14"],
      ["u16", "+- u15 0 enAng"],
      ["u17", "+- u16 21600000 0"],
      ["u18", "?: u16 u16 u17"],
      ["u19", "+- u18 0 cd2"],
      ["u20", "+- u18 0 21600000"],
      ["u21", "?: u19 u20 u18"],
      ["maxAng", "abs u21"],
      ["aAng", "pin 0 adj2 maxAng"],
      ["ptAng", "+- enAng aAng 0"],
      ["wtA", "sin rw3 ptAng"],
      ["htA", "cos rh3 ptAng"],
      ["dxA", "cat2 rw3 htA wtA"],
      ["dyA", "sat2 rh3 htA wtA"],
      ["xA", "+- hc dxA 0"],
      ["yA", "+- vc dyA 0"],
      ["wtE", "sin rw1 stAng"],
      ["htE", "cos rh1 stAng"],
      ["dxE", "cat2 rw1 htE wtE"],
      ["dyE", "sat2 rh1 htE wtE"],
      ["xE", "+- hc dxE 0"],
      ["yE", "+- vc dyE 0"],
      ["dxG", "cos thh ptAng"],
      ["dyG", "sin thh ptAng"],
      ["xG", "+- xH dxG 0"],
      ["yG", "+- yH dyG 0"],
      ["dxB", "cos thh ptAng"],
      ["dyB", "sin thh ptAng"],
      ["xB", "+- xH 0 dxB 0"],
      ["yB", "+- yH 0 dyB 0"],
      ["sx1", "+- xB 0 hc"],
      ["sy1", "+- yB 0 vc"],
      ["sx2", "+- xG 0 hc"],
      ["sy2", "+- yG 0 vc"],
      ["rO", "min rw1 rh1"],
      ["x1O", "*/ sx1 rO rw1"],
      ["y1O", "*/ sy1 rO rh1"],
      ["x2O", "*/ sx2 rO rw1"],
      ["y2O", "*/ sy2 rO rh1"],
      ["dxO", "+- x2O 0 x1O"],
      ["dyO", "+- y2O 0 y1O"],
      ["dO", "mod dxO dyO 0"],
      ["q1", "*/ x1O y2O 1"],
      ["q2", "*/ x2O y1O 1"],
      ["DO", "+- q1 0 q2"],
      ["q3", "*/ rO rO 1"],
      ["q4", "*/ dO dO 1"],
      ["q5", "*/ q3 q4 1"],
      ["q6", "*/ DO DO 1"],
      ["q7", "+- q5 0 q6"],
      ["q8", "max q7 0"],
      ["sdelO", "sqrt q8"],
      ["ndyO", "*/ dyO -1 1"],
      ["sdyO", "?: ndyO -1 1"],
      ["q9", "*/ sdyO dxO 1"],
      ["q10", "*/ q9 sdelO 1"],
      ["q11", "*/ DO dyO 1"],
      ["dxF1", "+/ q11 q10 q4"],
      ["q12", "+- q11 0 q10"],
      ["dxF2", "*/ q12 1 q4"],
      ["adyO", "abs dyO"],
      ["q13", "*/ adyO sdelO 1"],
      ["q14", "*/ DO dxO -1"],
      ["dyF1", "+/ q14 q13 q4"],
      ["q15", "+- q14 0 q13"],
      ["dyF2", "*/ q15 1 q4"],
      ["q16", "+- x2O 0 dxF1"],
      ["q17", "+- x2O 0 dxF2"],
      ["q18", "+- y2O 0 dyF1"],
      ["q19", "+- y2O 0 dyF2"],
      ["q20", "mod q16 q18 0"],
      ["q21", "mod q17 q19 0"],
      ["q22", "+- q21 0 q20"],
      ["dxF", "?: q22 dxF1 dxF2"],
      ["dyF", "?: q22 dyF1 dyF2"],
      ["sdxF", "*/ dxF rw1 rO"],
      ["sdyF", "*/ dyF rh1 rO"],
      ["xF", "+- hc sdxF 0"],
      ["yF", "+- vc sdyF 0"],
      ["x1I", "*/ sx1 rI rw2"],
      ["y1I", "*/ sy1 rI rh2"],
      ["x2I", "*/ sx2 rI rw2"],
      ["y2I", "*/ sy2 rI rh2"],
      ["dxI", "+- x2I 0 x1I"],
      ["dyI", "+- y2I 0 y1I"],
      ["dI", "mod dxI dyI 0"],
      ["v1", "*/ x1I y2I 1"],
      ["v2", "*/ x2I y1I 1"],
      ["DI", "+- v1 0 v2"],
      ["v3", "*/ rI rI 1"],
      ["v4", "*/ dI dI 1"],
      ["v5", "*/ v3 v4 1"],
      ["v6", "*/ DI DI 1"],
      ["v7", "+- v5 0 v6"],
      ["v8", "max v7 0"],
      ["sdelI", "sqrt v8"],
      ["v9", "*/ sdyO dxI 1"],
      ["v10", "*/ v9 sdelI 1"],
      ["v11", "*/ DI dyI 1"],
      ["dxC1", "+/ v11 v10 v4"],
      ["v12", "+- v11 0 v10"],
      ["dxC2", "*/ v12 1 v4"],
      ["adyI", "abs dyI"],
      ["v13", "*/ adyI sdelI 1"],
      ["v14", "*/ DI dxI -1"],
      ["dyC1", "+/ v14 v13 v4"],
      ["v15", "+- v14 0 v13"],
      ["dyC2", "*/ v15 1 v4"],
      ["v16", "+- x1I 0 dxC1"],
      ["v17", "+- x1I 0 dxC2"],
      ["v18", "+- y1I 0 dyC1"],
      ["v19", "+- y1I 0 dyC2"],
      ["v20", "mod v16 v18 0"],
      ["v21", "mod v17 v19 0"],
      ["v22", "+- v21 0 v20"],
      ["dxC", "?: v22 dxC1 dxC2"],
      ["dyC", "?: v22 dyC1 dyC2"],
      ["sdxC", "*/ dxC rw2 rI"],
      ["sdyC", "*/ dyC rh2 rI"],
      ["xC", "+- hc sdxC 0"],
      ["yC", "+- vc sdyC 0"],
      ["ist0", "at2 sdxC sdyC"],
      ["ist1", "+- ist0 21600000 0"],
      ["istAng", "?: ist0 ist0 ist1"],
      ["isw1", "+- stAng 0 istAng"],
      ["isw2", "+- isw1 0 21600000"],
      ["iswAng", "?: isw1 isw2 isw1"],
      ["p1", "+- xF 0 xC"],
      ["p2", "+- yF 0 yC"],
      ["p3", "mod p1 p2 0"],
      ["p4", "*/ p3 1 2"],
      ["p5", "+- p4 0 thh"],
      ["xGp", "?: p5 xF xG"],
      ["yGp", "?: p5 yF yG"],
      ["xBp", "?: p5 xC xB"],
      ["yBp", "?: p5 yC yB"],
      ["en0", "at2 sdxF sdyF"],
      ["en1", "+- en0 21600000 0"],
      ["en2", "?: en0 en0 en1"],
      ["sw0", "+- en2 0 stAng"],
      ["sw1", "+- sw0 21600000 0"],
      ["swAng", "?: sw0 sw0 sw1"],
      ["wtI", "sin rw3 stAng"],
      ["htI", "cos rh3 stAng"],
      ["dxI", "cat2 rw3 htI wtI"],
      ["dyI", "sat2 rh3 htI wtI"],
      ["xI", "+- hc dxI 0"],
      ["yI", "+- vc dyI 0"],
      ["aI", "+- stAng 0 cd4"],
      ["aA", "+- ptAng cd4 0"],
      ["aB", "+- ptAng cd2 0"],
      ["idx", "cos rw1 2700000"],
      ["idy", "sin rh1 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xE",
        "yE"
      ],
      [
        "A",
        "rw1",
        "rh1",
        "stAng",
        "swAng"
      ],
      [
        "L",
        "xGp",
        "yGp"
      ],
      [
        "L",
        "xA",
        "yA"
      ],
      [
        "L",
        "xBp",
        "yBp"
      ],
      [
        "L",
        "xC",
        "yC"
      ],
      [
        "A",
        "rw2",
        "rh2",
        "istAng",
        "iswAng"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  cloud: {
    av: [],
    gd: [
      ["il", "*/ w 2977 21600"],
      ["it", "*/ h 3262 21600"],
      ["ir", "*/ w 17087 21600"],
      ["ib", "*/ h 17337 21600"],
      ["g27", "*/ w 67 21600"],
      ["g28", "*/ h 21577 21600"],
      ["g29", "*/ w 21582 21600"],
      ["g30", "*/ h 1235 21600"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "3900",
          "14370"
        ],
        [
          "A",
          "6753",
          "9190",
          "-11429249",
          "7426832"
        ],
        [
          "A",
          "5333",
          "7267",
          "-8646143",
          "5396714"
        ],
        [
          "A",
          "4365",
          "5945",
          "-8748475",
          "5983381"
        ],
        [
          "A",
          "4857",
          "6595",
          "-7859164",
          "7034504"
        ],
        [
          "A",
          "5333",
          "7273",
          "-4722533",
          "6541615"
        ],
        [
          "A",
          "6775",
          "9220",
          "-2776035",
          "7816140"
        ],
        [
          "A",
          "5785",
          "7867",
          "37501",
          "6842000"
        ],
        [
          "A",
          "6752",
          "9215",
          "1347096",
          "6910353"
        ],
        [
          "A",
          "7720",
          "10543",
          "3974558",
          "4542661"
        ],
        [
          "A",
          "4360",
          "5918",
          "-16496525",
          "8804134"
        ],
        [
          "A",
          "4345",
          "5945",
          "-14809710",
          "9151131"
        ],
        ["Z"]
      ],
      w: 43200,
      h: 43200
    }, {
      commands: [
        [
          "M",
          "4693",
          "26177"
        ],
        [
          "A",
          "4345",
          "5945",
          "5204520",
          "1585770"
        ],
        [
          "M",
          "6928",
          "34899"
        ],
        [
          "A",
          "4360",
          "5918",
          "4416628",
          "686848"
        ],
        [
          "M",
          "16478",
          "39090"
        ],
        [
          "A",
          "6752",
          "9215",
          "8257449",
          "844866"
        ],
        [
          "M",
          "28827",
          "34751"
        ],
        [
          "A",
          "6752",
          "9215",
          "387196",
          "959901"
        ],
        [
          "M",
          "34129",
          "22954"
        ],
        [
          "A",
          "5785",
          "7867",
          "-4217541",
          "4255042"
        ],
        [
          "M",
          "41798",
          "15354"
        ],
        [
          "A",
          "5333",
          "7273",
          "1819082",
          "1665090"
        ],
        [
          "M",
          "38324",
          "5426"
        ],
        [
          "A",
          "4857",
          "6595",
          "-824660",
          "891534"
        ],
        [
          "M",
          "29078",
          "3952"
        ],
        [
          "A",
          "4857",
          "6595",
          "-8950887",
          "1091722"
        ],
        [
          "M",
          "22141",
          "4720"
        ],
        [
          "A",
          "4365",
          "5945",
          "-9809656",
          "1061181"
        ],
        [
          "M",
          "14000",
          "5192"
        ],
        [
          "A",
          "6753",
          "9190",
          "-4002417",
          "739161"
        ],
        [
          "M",
          "4127",
          "15789"
        ],
        [
          "A",
          "6753",
          "9190",
          "9459261",
          "711490"
        ]
      ],
      w: 43200,
      h: 43200,
      fill: "none"
    }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  cloudCallout: {
    av: [["adj1", "val -20833"], ["adj2", "val 62500"]],
    gd: [
      ["dxPos", "*/ w adj1 100000"],
      ["dyPos", "*/ h adj2 100000"],
      ["xPos", "+- hc dxPos 0"],
      ["yPos", "+- vc dyPos 0"],
      ["ht", "cat2 hd2 dxPos dyPos"],
      ["wt", "sat2 wd2 dxPos dyPos"],
      ["g2", "cat2 wd2 ht wt"],
      ["g3", "sat2 hd2 ht wt"],
      ["g4", "+- hc g2 0"],
      ["g5", "+- vc g3 0"],
      ["g6", "+- g4 0 xPos"],
      ["g7", "+- g5 0 yPos"],
      ["g8", "mod g6 g7 0"],
      ["g9", "*/ ss 6600 21600"],
      ["g10", "+- g8 0 g9"],
      ["g11", "*/ g10 1 3"],
      ["g12", "*/ ss 1800 21600"],
      ["g13", "+- g11 g12 0"],
      ["g14", "*/ g13 g6 g8"],
      ["g15", "*/ g13 g7 g8"],
      ["g16", "+- g14 xPos 0"],
      ["g17", "+- g15 yPos 0"],
      ["g18", "*/ ss 4800 21600"],
      ["g19", "*/ g11 2 1"],
      ["g20", "+- g18 g19 0"],
      ["g21", "*/ g20 g6 g8"],
      ["g22", "*/ g20 g7 g8"],
      ["g23", "+- g21 xPos 0"],
      ["g24", "+- g22 yPos 0"],
      ["g25", "*/ ss 1200 21600"],
      ["g26", "*/ ss 600 21600"],
      ["x23", "+- xPos g26 0"],
      ["x24", "+- g16 g25 0"],
      ["x25", "+- g23 g12 0"],
      ["il", "*/ w 2977 21600"],
      ["it", "*/ h 3262 21600"],
      ["ir", "*/ w 17087 21600"],
      ["ib", "*/ h 17337 21600"],
      ["g27", "*/ w 67 21600"],
      ["g28", "*/ h 21577 21600"],
      ["g29", "*/ w 21582 21600"],
      ["g30", "*/ h 1235 21600"],
      ["pang", "at2 dxPos dyPos"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "3900",
            "14370"
          ],
          [
            "A",
            "6753",
            "9190",
            "-11429249",
            "7426832"
          ],
          [
            "A",
            "5333",
            "7267",
            "-8646143",
            "5396714"
          ],
          [
            "A",
            "4365",
            "5945",
            "-8748475",
            "5983381"
          ],
          [
            "A",
            "4857",
            "6595",
            "-7859164",
            "7034504"
          ],
          [
            "A",
            "5333",
            "7273",
            "-4722533",
            "6541615"
          ],
          [
            "A",
            "6775",
            "9220",
            "-2776035",
            "7816140"
          ],
          [
            "A",
            "5785",
            "7867",
            "37501",
            "6842000"
          ],
          [
            "A",
            "6752",
            "9215",
            "1347096",
            "6910353"
          ],
          [
            "A",
            "7720",
            "10543",
            "3974558",
            "4542661"
          ],
          [
            "A",
            "4360",
            "5918",
            "-16496525",
            "8804134"
          ],
          [
            "A",
            "4345",
            "5945",
            "-14809710",
            "9151131"
          ],
          ["Z"]
        ],
        w: 43200,
        h: 43200
      },
      { commands: [
        [
          "M",
          "x23",
          "yPos"
        ],
        [
          "A",
          "g26",
          "g26",
          "0",
          "21600000"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x24",
          "g17"
        ],
        [
          "A",
          "g25",
          "g25",
          "0",
          "21600000"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x25",
          "g24"
        ],
        [
          "A",
          "g12",
          "g12",
          "0",
          "21600000"
        ],
        ["Z"]
      ] },
      {
        commands: [
          [
            "M",
            "4693",
            "26177"
          ],
          [
            "A",
            "4345",
            "5945",
            "5204520",
            "1585770"
          ],
          [
            "M",
            "6928",
            "34899"
          ],
          [
            "A",
            "4360",
            "5918",
            "4416628",
            "686848"
          ],
          [
            "M",
            "16478",
            "39090"
          ],
          [
            "A",
            "6752",
            "9215",
            "8257449",
            "844866"
          ],
          [
            "M",
            "28827",
            "34751"
          ],
          [
            "A",
            "6752",
            "9215",
            "387196",
            "959901"
          ],
          [
            "M",
            "34129",
            "22954"
          ],
          [
            "A",
            "5785",
            "7867",
            "-4217541",
            "4255042"
          ],
          [
            "M",
            "41798",
            "15354"
          ],
          [
            "A",
            "5333",
            "7273",
            "1819082",
            "1665090"
          ],
          [
            "M",
            "38324",
            "5426"
          ],
          [
            "A",
            "4857",
            "6595",
            "-824660",
            "891534"
          ],
          [
            "M",
            "29078",
            "3952"
          ],
          [
            "A",
            "4857",
            "6595",
            "-8950887",
            "1091722"
          ],
          [
            "M",
            "22141",
            "4720"
          ],
          [
            "A",
            "4365",
            "5945",
            "-9809656",
            "1061181"
          ],
          [
            "M",
            "14000",
            "5192"
          ],
          [
            "A",
            "6753",
            "9190",
            "-4002417",
            "739161"
          ],
          [
            "M",
            "4127",
            "15789"
          ],
          [
            "A",
            "6753",
            "9190",
            "9459261",
            "711490"
          ]
        ],
        w: 43200,
        h: 43200,
        fill: "none"
      }
    ],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  corner: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj1", "*/ 100000 h ss"],
      ["maxAdj2", "*/ 100000 w ss"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["x1", "*/ ss a2 100000"],
      ["dy1", "*/ ss a1 100000"],
      ["y1", "+- b 0 dy1"],
      ["cx1", "*/ x1 1 2"],
      ["cy1", "+/ y1 b 2"],
      ["d", "+- w 0 h"],
      ["it", "?: d y1 t"],
      ["ir", "?: d r x1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "it",
      "ir",
      "b"
    ]
  },
  cornerTabs: {
    av: [],
    gd: [
      ["md", "mod w h 0"],
      ["dx", "*/ 1 md 20"],
      ["y1", "+- 0 b dx"],
      ["x1", "+- 0 r dx"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "dx",
          "t"
        ],
        [
          "L",
          "l",
          "dx"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "l",
          "y1"
        ],
        [
          "L",
          "dx",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x1",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "dx"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "r",
          "y1"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "x1",
          "b"
        ],
        ["Z"]
      ] }
    ],
    rect: [
      "dx",
      "dx",
      "x1",
      "y1"
    ]
  },
  cube: {
    av: [["adj", "val 25000"]],
    gd: [
      ["a", "pin 0 adj 100000"],
      ["y1", "*/ ss a 100000"],
      ["y4", "+- b 0 y1"],
      ["y2", "*/ y4 1 2"],
      ["y3", "+/ y1 b 2"],
      ["x4", "+- r 0 y1"],
      ["x2", "*/ x4 1 2"],
      ["x3", "+/ y1 r 2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "y1"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x4",
            "y1"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "y1"
          ],
          [
            "L",
            "y1",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          ["Z"]
        ],
        fill: "lightenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "y1"
          ],
          [
            "L",
            "y1",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "l",
            "y1"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "M",
            "x4",
            "y1"
          ],
          [
            "L",
            "x4",
            "b"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "y1",
      "x4",
      "b"
    ]
  },
  curvedConnector2: {
    av: [],
    gd: [],
    paths: [{
      commands: [[
        "M",
        "l",
        "t"
      ], [
        "C",
        "wd2",
        "t",
        "r",
        "hd2",
        "r",
        "b"
      ]],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedConnector3: {
    av: [["adj1", "val 50000"]],
    gd: [
      ["x2", "*/ w adj1 100000"],
      ["x1", "+/ l x2 2"],
      ["x3", "+/ r x2 2"],
      ["y3", "*/ h 3 4"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "C",
          "x1",
          "t",
          "x2",
          "hd4",
          "x2",
          "vc"
        ],
        [
          "C",
          "x2",
          "y3",
          "x3",
          "b",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedConnector4: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["x2", "*/ w adj1 100000"],
      ["x1", "+/ l x2 2"],
      ["x3", "+/ r x2 2"],
      ["x4", "+/ x2 x3 2"],
      ["x5", "+/ x3 r 2"],
      ["y4", "*/ h adj2 100000"],
      ["y1", "+/ t y4 2"],
      ["y2", "+/ t y1 2"],
      ["y3", "+/ y1 y4 2"],
      ["y5", "+/ b y4 2"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "C",
          "x1",
          "t",
          "x2",
          "y2",
          "x2",
          "y1"
        ],
        [
          "C",
          "x2",
          "y3",
          "x4",
          "y4",
          "x3",
          "y4"
        ],
        [
          "C",
          "x5",
          "y4",
          "r",
          "y5",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedConnector5: {
    av: [
      ["adj1", "val 50000"],
      ["adj2", "val 50000"],
      ["adj3", "val 50000"]
    ],
    gd: [
      ["x3", "*/ w adj1 100000"],
      ["x6", "*/ w adj3 100000"],
      ["x1", "+/ x3 x6 2"],
      ["x2", "+/ l x3 2"],
      ["x4", "+/ x3 x1 2"],
      ["x5", "+/ x6 x1 2"],
      ["x7", "+/ x6 r 2"],
      ["y4", "*/ h adj2 100000"],
      ["y1", "+/ t y4 2"],
      ["y2", "+/ t y1 2"],
      ["y3", "+/ y1 y4 2"],
      ["y5", "+/ b y4 2"],
      ["y6", "+/ y5 y4 2"],
      ["y7", "+/ y5 b 2"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "C",
          "x2",
          "t",
          "x3",
          "y2",
          "x3",
          "y1"
        ],
        [
          "C",
          "x3",
          "y3",
          "x4",
          "y4",
          "x1",
          "y4"
        ],
        [
          "C",
          "x5",
          "y4",
          "x6",
          "y6",
          "x6",
          "y5"
        ],
        [
          "C",
          "x6",
          "y7",
          "x7",
          "b",
          "r",
          "b"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedDownArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["a1", "pin 0 adj1 100000"],
      ["th", "*/ ss a1 100000"],
      ["aw", "*/ ss a2 100000"],
      ["q1", "+/ th aw 4"],
      ["wR", "+- wd2 0 q1"],
      ["q7", "*/ wR 2 1"],
      ["q8", "*/ q7 q7 1"],
      ["q9", "*/ th th 1"],
      ["q10", "+- q8 0 q9"],
      ["q11", "sqrt q10"],
      ["idy", "*/ q11 h q7"],
      ["maxAdj3", "*/ 100000 idy ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["ah", "*/ ss adj3 100000"],
      ["x3", "+- wR th 0"],
      ["q2", "*/ h h 1"],
      ["q3", "*/ ah ah 1"],
      ["q4", "+- q2 0 q3"],
      ["q5", "sqrt q4"],
      ["dx", "*/ q5 wR h"],
      ["x5", "+- wR dx 0"],
      ["x7", "+- x3 dx 0"],
      ["q6", "+- aw 0 th"],
      ["dh", "*/ q6 1 2"],
      ["x4", "+- x5 0 dh"],
      ["x8", "+- x7 dh 0"],
      ["aw2", "*/ aw 1 2"],
      ["x6", "+- r 0 aw2"],
      ["y1", "+- b 0 ah"],
      ["swAng", "at2 ah dx"],
      ["mswAng", "+- 0 0 swAng"],
      ["iy", "+- b 0 idy"],
      ["ix", "+/ wR x3 2"],
      ["q12", "*/ th 1 2"],
      ["dang2", "at2 idy q12"],
      ["stAng", "+- 3cd4 swAng 0"],
      ["stAng2", "+- 3cd4 0 dang2"],
      ["swAng2", "+- dang2 0 cd4"],
      ["swAng3", "+- cd4 dang2 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "x6",
            "b"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x5",
            "y1"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng",
            "mswAng"
          ],
          [
            "L",
            "x3",
            "t"
          ],
          [
            "A",
            "wR",
            "h",
            "3cd4",
            "swAng"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "ix",
            "iy"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng2",
            "swAng2"
          ],
          [
            "L",
            "l",
            "b"
          ],
          [
            "A",
            "wR",
            "h",
            "cd2",
            "swAng3"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "ix",
            "iy"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng2",
            "swAng2"
          ],
          [
            "L",
            "l",
            "b"
          ],
          [
            "A",
            "wR",
            "h",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x3",
            "t"
          ],
          [
            "A",
            "wR",
            "h",
            "3cd4",
            "swAng"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "L",
            "x6",
            "b"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x5",
            "y1"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng",
            "mswAng"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedLeftArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["a1", "pin 0 adj1 a2"],
      ["th", "*/ ss a1 100000"],
      ["aw", "*/ ss a2 100000"],
      ["q1", "+/ th aw 4"],
      ["hR", "+- hd2 0 q1"],
      ["q7", "*/ hR 2 1"],
      ["q8", "*/ q7 q7 1"],
      ["q9", "*/ th th 1"],
      ["q10", "+- q8 0 q9"],
      ["q11", "sqrt q10"],
      ["idx", "*/ q11 w q7"],
      ["maxAdj3", "*/ 100000 idx ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["ah", "*/ ss a3 100000"],
      ["y3", "+- hR th 0"],
      ["q2", "*/ w w 1"],
      ["q3", "*/ ah ah 1"],
      ["q4", "+- q2 0 q3"],
      ["q5", "sqrt q4"],
      ["dy", "*/ q5 hR w"],
      ["y5", "+- hR dy 0"],
      ["y7", "+- y3 dy 0"],
      ["q6", "+- aw 0 th"],
      ["dh", "*/ q6 1 2"],
      ["y4", "+- y5 0 dh"],
      ["y8", "+- y7 dh 0"],
      ["aw2", "*/ aw 1 2"],
      ["y6", "+- b 0 aw2"],
      ["x1", "+- l ah 0"],
      ["swAng", "at2 ah dy"],
      ["mswAng", "+- 0 0 swAng"],
      ["ix", "+- l idx 0"],
      ["iy", "+/ hR y3 2"],
      ["q12", "*/ th 1 2"],
      ["dang2", "at2 idx q12"],
      ["swAng2", "+- dang2 0 swAng"],
      ["swAng3", "+- swAng dang2 0"],
      ["stAng3", "+- 0 0 dang2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "y6"
          ],
          [
            "L",
            "x1",
            "y4"
          ],
          [
            "L",
            "x1",
            "y5"
          ],
          [
            "A",
            "w",
            "hR",
            "swAng",
            "swAng2"
          ],
          [
            "A",
            "w",
            "hR",
            "stAng3",
            "swAng3"
          ],
          [
            "L",
            "x1",
            "y8"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "r",
            "y3"
          ],
          [
            "A",
            "w",
            "hR",
            "0",
            "-5400000"
          ],
          [
            "L",
            "l",
            "t"
          ],
          [
            "A",
            "w",
            "hR",
            "3cd4",
            "cd4"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "r",
            "y3"
          ],
          [
            "A",
            "w",
            "hR",
            "0",
            "-5400000"
          ],
          [
            "L",
            "l",
            "t"
          ],
          [
            "A",
            "w",
            "hR",
            "3cd4",
            "cd4"
          ],
          [
            "L",
            "r",
            "y3"
          ],
          [
            "A",
            "w",
            "hR",
            "0",
            "swAng"
          ],
          [
            "L",
            "x1",
            "y8"
          ],
          [
            "L",
            "l",
            "y6"
          ],
          [
            "L",
            "x1",
            "y4"
          ],
          [
            "L",
            "x1",
            "y5"
          ],
          [
            "A",
            "w",
            "hR",
            "swAng",
            "swAng2"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedRightArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["a1", "pin 0 adj1 a2"],
      ["th", "*/ ss a1 100000"],
      ["aw", "*/ ss a2 100000"],
      ["q1", "+/ th aw 4"],
      ["hR", "+- hd2 0 q1"],
      ["q7", "*/ hR 2 1"],
      ["q8", "*/ q7 q7 1"],
      ["q9", "*/ th th 1"],
      ["q10", "+- q8 0 q9"],
      ["q11", "sqrt q10"],
      ["idx", "*/ q11 w q7"],
      ["maxAdj3", "*/ 100000 idx ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["ah", "*/ ss a3 100000"],
      ["y3", "+- hR th 0"],
      ["q2", "*/ w w 1"],
      ["q3", "*/ ah ah 1"],
      ["q4", "+- q2 0 q3"],
      ["q5", "sqrt q4"],
      ["dy", "*/ q5 hR w"],
      ["y5", "+- hR dy 0"],
      ["y7", "+- y3 dy 0"],
      ["q6", "+- aw 0 th"],
      ["dh", "*/ q6 1 2"],
      ["y4", "+- y5 0 dh"],
      ["y8", "+- y7 dh 0"],
      ["aw2", "*/ aw 1 2"],
      ["y6", "+- b 0 aw2"],
      ["x1", "+- r 0 ah"],
      ["swAng", "at2 ah dy"],
      ["stAng", "+- cd2 0 swAng"],
      ["mswAng", "+- 0 0 swAng"],
      ["ix", "+- r 0 idx"],
      ["iy", "+/ hR y3 2"],
      ["q12", "*/ th 1 2"],
      ["dang2", "at2 idx q12"],
      ["swAng2", "+- dang2 0 cd4"],
      ["swAng3", "+- cd4 dang2 0"],
      ["stAng3", "+- cd2 0 dang2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "hR"
          ],
          [
            "A",
            "w",
            "hR",
            "cd2",
            "mswAng"
          ],
          [
            "L",
            "x1",
            "y4"
          ],
          [
            "L",
            "r",
            "y6"
          ],
          [
            "L",
            "x1",
            "y8"
          ],
          [
            "L",
            "x1",
            "y7"
          ],
          [
            "A",
            "w",
            "hR",
            "stAng",
            "swAng"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "r",
            "th"
          ],
          [
            "A",
            "w",
            "hR",
            "3cd4",
            "swAng2"
          ],
          [
            "A",
            "w",
            "hR",
            "stAng3",
            "swAng3"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "hR"
          ],
          [
            "A",
            "w",
            "hR",
            "cd2",
            "mswAng"
          ],
          [
            "L",
            "x1",
            "y4"
          ],
          [
            "L",
            "r",
            "y6"
          ],
          [
            "L",
            "x1",
            "y8"
          ],
          [
            "L",
            "x1",
            "y7"
          ],
          [
            "A",
            "w",
            "hR",
            "stAng",
            "swAng"
          ],
          [
            "L",
            "l",
            "hR"
          ],
          [
            "A",
            "w",
            "hR",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "r",
            "th"
          ],
          [
            "A",
            "w",
            "hR",
            "3cd4",
            "swAng2"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  curvedUpArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["a1", "pin 0 adj1 100000"],
      ["th", "*/ ss a1 100000"],
      ["aw", "*/ ss a2 100000"],
      ["q1", "+/ th aw 4"],
      ["wR", "+- wd2 0 q1"],
      ["q7", "*/ wR 2 1"],
      ["q8", "*/ q7 q7 1"],
      ["q9", "*/ th th 1"],
      ["q10", "+- q8 0 q9"],
      ["q11", "sqrt q10"],
      ["idy", "*/ q11 h q7"],
      ["maxAdj3", "*/ 100000 idy ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["ah", "*/ ss adj3 100000"],
      ["x3", "+- wR th 0"],
      ["q2", "*/ h h 1"],
      ["q3", "*/ ah ah 1"],
      ["q4", "+- q2 0 q3"],
      ["q5", "sqrt q4"],
      ["dx", "*/ q5 wR h"],
      ["x5", "+- wR dx 0"],
      ["x7", "+- x3 dx 0"],
      ["q6", "+- aw 0 th"],
      ["dh", "*/ q6 1 2"],
      ["x4", "+- x5 0 dh"],
      ["x8", "+- x7 dh 0"],
      ["aw2", "*/ aw 1 2"],
      ["x6", "+- r 0 aw2"],
      ["y1", "+- t ah 0"],
      ["swAng", "at2 ah dx"],
      ["mswAng", "+- 0 0 swAng"],
      ["iy", "+- t idy 0"],
      ["ix", "+/ wR x3 2"],
      ["q12", "*/ th 1 2"],
      ["dang2", "at2 idy q12"],
      ["swAng2", "+- dang2 0 swAng"],
      ["mswAng2", "+- 0 0 swAng2"],
      ["stAng3", "+- cd4 0 swAng"],
      ["swAng3", "+- swAng dang2 0"],
      ["stAng2", "+- cd4 0 dang2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "x6",
            "t"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "L",
            "x7",
            "y1"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng3",
            "swAng3"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng2",
            "swAng2"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "wR",
            "b"
          ],
          [
            "A",
            "wR",
            "h",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "th",
            "t"
          ],
          [
            "A",
            "wR",
            "h",
            "cd2",
            "-5400000"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "ix",
            "iy"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng2",
            "swAng2"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x6",
            "t"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "L",
            "x7",
            "y1"
          ],
          [
            "A",
            "wR",
            "h",
            "stAng3",
            "swAng"
          ],
          [
            "L",
            "wR",
            "b"
          ],
          [
            "A",
            "wR",
            "h",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "th",
            "t"
          ],
          [
            "A",
            "wR",
            "h",
            "cd2",
            "-5400000"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  decagon: {
    av: [["vf", "val 105146"]],
    gd: [
      ["shd2", "*/ hd2 vf 100000"],
      ["dx1", "cos wd2 2160000"],
      ["dx2", "cos wd2 4320000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["dy1", "sin shd2 4320000"],
      ["dy2", "sin shd2 2160000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y4", "+- vc dy1 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y2",
      "x4",
      "y3"
    ]
  },
  diagStripe: {
    av: [["adj", "val 50000"]],
    gd: [
      ["a", "pin 0 adj 100000"],
      ["x2", "*/ w a 100000"],
      ["x1", "*/ x2 1 2"],
      ["x3", "+/ x2 r 2"],
      ["y2", "*/ h a 100000"],
      ["y1", "*/ y2 1 2"],
      ["y3", "+/ y2 b 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "x3",
      "y3"
    ]
  },
  diamond: {
    av: [],
    gd: [["ir", "*/ w 3 4"], ["ib", "*/ h 3 4"]],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "wd4",
      "hd4",
      "ir",
      "ib"
    ]
  },
  dodecagon: {
    av: [],
    gd: [
      ["x1", "*/ w 2894 21600"],
      ["x2", "*/ w 7906 21600"],
      ["x3", "*/ w 13694 21600"],
      ["x4", "*/ w 18706 21600"],
      ["y1", "*/ h 2894 21600"],
      ["y2", "*/ h 7906 21600"],
      ["y3", "*/ h 13694 21600"],
      ["y4", "*/ h 18706 21600"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "r",
        "y3"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "x3",
        "b"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "l",
        "y3"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x4",
      "y4"
    ]
  },
  donut: {
    av: [["adj", "val 25000"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dr", "*/ ss a 100000"],
      ["iwd2", "+- wd2 0 dr"],
      ["ihd2", "+- hd2 0 dr"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      ["Z"],
      [
        "M",
        "dr",
        "vc"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "cd2",
        "-5400000"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "cd4",
        "-5400000"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "0",
        "-5400000"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "3cd4",
        "-5400000"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  doubleWave: {
    av: [["adj1", "val 6250"], ["adj2", "val 0"]],
    gd: [
      ["a1", "pin 0 adj1 12500"],
      ["a2", "pin -10000 adj2 10000"],
      ["y1", "*/ h a1 100000"],
      ["dy2", "*/ y1 10 3"],
      ["y2", "+- y1 0 dy2"],
      ["y3", "+- y1 dy2 0"],
      ["y4", "+- b 0 y1"],
      ["y5", "+- y4 0 dy2"],
      ["y6", "+- y4 dy2 0"],
      ["dx1", "*/ w a2 100000"],
      ["of2", "*/ w a2 50000"],
      ["x1", "abs dx1"],
      ["dx2", "?: of2 0 of2"],
      ["x2", "+- l 0 dx2"],
      ["dx8", "?: of2 of2 0"],
      ["x8", "+- r 0 dx8"],
      ["dx3", "+/ dx2 x8 6"],
      ["x3", "+- x2 dx3 0"],
      ["dx4", "+/ dx2 x8 3"],
      ["x4", "+- x2 dx4 0"],
      ["x5", "+/ x2 x8 2"],
      ["x6", "+- x5 dx3 0"],
      ["x7", "+/ x6 x8 2"],
      ["x9", "+- l dx8 0"],
      ["x15", "+- r dx2 0"],
      ["x10", "+- x9 dx3 0"],
      ["x11", "+- x9 dx4 0"],
      ["x12", "+/ x9 x15 2"],
      ["x13", "+- x12 dx3 0"],
      ["x14", "+/ x13 x15 2"],
      ["x16", "+- r 0 x1"],
      ["xAdj", "+- hc dx1 0"],
      ["il", "max x2 x9"],
      ["ir", "min x8 x15"],
      ["it", "*/ h a1 50000"],
      ["ib", "+- b 0 it"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x2",
        "y1"
      ],
      [
        "C",
        "x3",
        "y2",
        "x4",
        "y3",
        "x5",
        "y1"
      ],
      [
        "C",
        "x6",
        "y2",
        "x7",
        "y3",
        "x8",
        "y1"
      ],
      [
        "L",
        "x15",
        "y4"
      ],
      [
        "C",
        "x14",
        "y6",
        "x13",
        "y5",
        "x12",
        "y4"
      ],
      [
        "C",
        "x11",
        "y6",
        "x10",
        "y5",
        "x9",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  downArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 100000 h ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dy1", "*/ ss a2 100000"],
      ["y1", "+- b 0 dy1"],
      ["dx1", "*/ w a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["dy2", "*/ x1 dy1 wd2"],
      ["y2", "+- y1 dy2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "t",
      "x2",
      "y2"
    ]
  },
  downArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 64977"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 100000 h ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss h"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dx1", "*/ ss a2 100000"],
      ["dx2", "*/ ss a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["dy3", "*/ ss a3 100000"],
      ["y3", "+- b 0 dy3"],
      ["y2", "*/ h a4 100000"],
      ["y1", "*/ y2 1 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "y2"
    ]
  },
  ellipse: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  ellipseRibbon: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 12500"]
    ],
    gd: [
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 25000 adj2 75000"],
      ["q10", "+- 100000 0 a1"],
      ["q11", "*/ q10 1 2"],
      ["q12", "+- a1 0 q11"],
      ["minAdj3", "max 0 q12"],
      ["a3", "pin minAdj3 adj3 a1"],
      ["dx2", "*/ w a2 200000"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- x2 wd8 0"],
      ["x4", "+- r 0 x3"],
      ["x5", "+- r 0 x2"],
      ["x6", "+- r 0 wd8"],
      ["dy1", "*/ h a3 100000"],
      ["f1", "*/ 4 dy1 w"],
      ["q1", "*/ x3 x3 w"],
      ["q2", "+- x3 0 q1"],
      ["y1", "*/ f1 q2 1"],
      ["cx1", "*/ x3 1 2"],
      ["cy1", "*/ f1 cx1 1"],
      ["cx2", "+- r 0 cx1"],
      ["q1", "*/ h a1 100000"],
      ["dy3", "+- q1 0 dy1"],
      ["q3", "*/ x2 x2 w"],
      ["q4", "+- x2 0 q3"],
      ["q5", "*/ f1 q4 1"],
      ["y3", "+- q5 dy3 0"],
      ["q6", "+- dy1 dy3 y3"],
      ["q7", "+- q6 dy1 0"],
      ["cy3", "+- q7 dy3 0"],
      ["rh", "+- b 0 q1"],
      ["q8", "*/ dy1 14 16"],
      ["y2", "+/ q8 rh 2"],
      ["y5", "+- q5 rh 0"],
      ["y6", "+- y3 rh 0"],
      ["cx4", "*/ x2 1 2"],
      ["q9", "*/ f1 cx4 1"],
      ["cy4", "+- q9 rh 0"],
      ["cx5", "+- r 0 cx4"],
      ["cy6", "+- cy3 rh 0"],
      ["y7", "+- y1 dy3 0"],
      ["cy7", "+- q1 q1 y7"],
      ["y8", "+- b 0 dy1"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "Q",
            "cx1",
            "cy1",
            "x3",
            "y1"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x5",
            "y3"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "Q",
            "cx2",
            "cy1",
            "r",
            "t"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          [
            "L",
            "r",
            "rh"
          ],
          [
            "Q",
            "cx5",
            "cy4",
            "x5",
            "y5"
          ],
          [
            "L",
            "x5",
            "y6"
          ],
          [
            "Q",
            "hc",
            "cy6",
            "x2",
            "y6"
          ],
          [
            "L",
            "x2",
            "y5"
          ],
          [
            "Q",
            "cx4",
            "cy4",
            "l",
            "rh"
          ],
          [
            "L",
            "wd8",
            "y2"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x3",
            "y7"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x5",
            "y3"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x4",
            "y7"
          ],
          [
            "Q",
            "hc",
            "cy7",
            "x3",
            "y7"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "Q",
            "cx1",
            "cy1",
            "x3",
            "y1"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x5",
            "y3"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "Q",
            "cx2",
            "cy1",
            "r",
            "t"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          [
            "L",
            "r",
            "rh"
          ],
          [
            "Q",
            "cx5",
            "cy4",
            "x5",
            "y5"
          ],
          [
            "L",
            "x5",
            "y6"
          ],
          [
            "Q",
            "hc",
            "cy6",
            "x2",
            "y6"
          ],
          [
            "L",
            "x2",
            "y5"
          ],
          [
            "Q",
            "cx4",
            "cy4",
            "l",
            "rh"
          ],
          [
            "L",
            "wd8",
            "y2"
          ],
          ["Z"],
          [
            "M",
            "x2",
            "y5"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "M",
            "x5",
            "y3"
          ],
          [
            "L",
            "x5",
            "y5"
          ],
          [
            "M",
            "x3",
            "y1"
          ],
          [
            "L",
            "x3",
            "y7"
          ],
          [
            "M",
            "x4",
            "y7"
          ],
          [
            "L",
            "x4",
            "y1"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x2",
      "q1",
      "x5",
      "y6"
    ]
  },
  ellipseRibbon2: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 50000"],
      ["adj3", "val 12500"]
    ],
    gd: [
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 25000 adj2 75000"],
      ["q10", "+- 100000 0 a1"],
      ["q11", "*/ q10 1 2"],
      ["q12", "+- a1 0 q11"],
      ["minAdj3", "max 0 q12"],
      ["a3", "pin minAdj3 adj3 a1"],
      ["dx2", "*/ w a2 200000"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- x2 wd8 0"],
      ["x4", "+- r 0 x3"],
      ["x5", "+- r 0 x2"],
      ["x6", "+- r 0 wd8"],
      ["dy1", "*/ h a3 100000"],
      ["f1", "*/ 4 dy1 w"],
      ["q1", "*/ x3 x3 w"],
      ["q2", "+- x3 0 q1"],
      ["u1", "*/ f1 q2 1"],
      ["y1", "+- b 0 u1"],
      ["cx1", "*/ x3 1 2"],
      ["cu1", "*/ f1 cx1 1"],
      ["cy1", "+- b 0 cu1"],
      ["cx2", "+- r 0 cx1"],
      ["q1", "*/ h a1 100000"],
      ["dy3", "+- q1 0 dy1"],
      ["q3", "*/ x2 x2 w"],
      ["q4", "+- x2 0 q3"],
      ["q5", "*/ f1 q4 1"],
      ["u3", "+- q5 dy3 0"],
      ["y3", "+- b 0 u3"],
      ["q6", "+- dy1 dy3 u3"],
      ["q7", "+- q6 dy1 0"],
      ["cu3", "+- q7 dy3 0"],
      ["cy3", "+- b 0 cu3"],
      ["rh", "+- b 0 q1"],
      ["q8", "*/ dy1 14 16"],
      ["u2", "+/ q8 rh 2"],
      ["y2", "+- b 0 u2"],
      ["u5", "+- q5 rh 0"],
      ["y5", "+- b 0 u5"],
      ["u6", "+- u3 rh 0"],
      ["y6", "+- b 0 u6"],
      ["cx4", "*/ x2 1 2"],
      ["q9", "*/ f1 cx4 1"],
      ["cu4", "+- q9 rh 0"],
      ["cy4", "+- b 0 cu4"],
      ["cx5", "+- r 0 cx4"],
      ["cu6", "+- cu3 rh 0"],
      ["cy6", "+- b 0 cu6"],
      ["u7", "+- u1 dy3 0"],
      ["y7", "+- b 0 u7"],
      ["cu7", "+- q1 q1 u7"],
      ["cy7", "+- b 0 cu7"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "b"
          ],
          [
            "Q",
            "cx1",
            "cy1",
            "x3",
            "y1"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x5",
            "y3"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "Q",
            "cx2",
            "cy1",
            "r",
            "b"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          [
            "L",
            "r",
            "q1"
          ],
          [
            "Q",
            "cx5",
            "cy4",
            "x5",
            "y5"
          ],
          [
            "L",
            "x5",
            "y6"
          ],
          [
            "Q",
            "hc",
            "cy6",
            "x2",
            "y6"
          ],
          [
            "L",
            "x2",
            "y5"
          ],
          [
            "Q",
            "cx4",
            "cy4",
            "l",
            "q1"
          ],
          [
            "L",
            "wd8",
            "y2"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x3",
            "y7"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "L",
            "x2",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x5",
            "y3"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "L",
            "x4",
            "y7"
          ],
          [
            "Q",
            "hc",
            "cy7",
            "x3",
            "y7"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "b"
          ],
          [
            "L",
            "wd8",
            "y2"
          ],
          [
            "L",
            "l",
            "q1"
          ],
          [
            "Q",
            "cx4",
            "cy4",
            "x2",
            "y5"
          ],
          [
            "L",
            "x2",
            "y6"
          ],
          [
            "Q",
            "hc",
            "cy6",
            "x5",
            "y6"
          ],
          [
            "L",
            "x5",
            "y5"
          ],
          [
            "Q",
            "cx5",
            "cy4",
            "r",
            "q1"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "Q",
            "cx2",
            "cy1",
            "x4",
            "y1"
          ],
          [
            "L",
            "x5",
            "y3"
          ],
          [
            "Q",
            "hc",
            "cy3",
            "x2",
            "y3"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "Q",
            "cx1",
            "cy1",
            "l",
            "b"
          ],
          ["Z"],
          [
            "M",
            "x2",
            "y3"
          ],
          [
            "L",
            "x2",
            "y5"
          ],
          [
            "M",
            "x5",
            "y5"
          ],
          [
            "L",
            "x5",
            "y3"
          ],
          [
            "M",
            "x3",
            "y7"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "M",
            "x4",
            "y1"
          ],
          [
            "L",
            "x4",
            "y7"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x2",
      "y6",
      "x5",
      "rh"
    ]
  },
  flowChartAlternateProcess: {
    av: [],
    gd: [
      ["x2", "+- r 0 ssd6"],
      ["y2", "+- b 0 ssd6"],
      ["il", "*/ ssd6 29289 100000"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "ssd6"
      ],
      [
        "A",
        "ssd6",
        "ssd6",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "A",
        "ssd6",
        "ssd6",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "A",
        "ssd6",
        "ssd6",
        "0",
        "cd4"
      ],
      [
        "L",
        "ssd6",
        "b"
      ],
      [
        "A",
        "ssd6",
        "ssd6",
        "cd4",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  flowChartCollate: {
    av: [],
    gd: [["ir", "*/ w 3 4"], ["ib", "*/ h 3 4"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "2",
          "0"
        ],
        [
          "L",
          "1",
          "1"
        ],
        [
          "L",
          "2",
          "2"
        ],
        [
          "L",
          "0",
          "2"
        ],
        [
          "L",
          "1",
          "1"
        ],
        ["Z"]
      ],
      w: 2,
      h: 2
    }],
    rect: [
      "wd4",
      "hd4",
      "ir",
      "ib"
    ]
  },
  flowChartConnector: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  flowChartDecision: {
    av: [],
    gd: [["ir", "*/ w 3 4"], ["ib", "*/ h 3 4"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "1"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "2",
          "1"
        ],
        [
          "L",
          "1",
          "2"
        ],
        ["Z"]
      ],
      w: 2,
      h: 2
    }],
    rect: [
      "wd4",
      "hd4",
      "ir",
      "ib"
    ]
  },
  flowChartDelay: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd2"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "it",
      "ir",
      "ib"
    ]
  },
  flowChartDisplay: {
    av: [],
    gd: [["x2", "*/ w 5 6"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "3"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "5",
          "0"
        ],
        [
          "A",
          "1",
          "3",
          "3cd4",
          "cd2"
        ],
        [
          "L",
          "1",
          "6"
        ],
        ["Z"]
      ],
      w: 6,
      h: 6
    }],
    rect: [
      "wd6",
      "t",
      "x2",
      "b"
    ]
  },
  flowChartDocument: {
    av: [],
    gd: [["y1", "*/ h 17322 21600"], ["y2", "*/ h 20172 21600"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "21600",
          "0"
        ],
        [
          "L",
          "21600",
          "17322"
        ],
        [
          "C",
          "10800",
          "17322",
          "10800",
          "23922",
          "0",
          "20172"
        ],
        ["Z"]
      ],
      w: 21600,
      h: 21600
    }],
    rect: [
      "l",
      "t",
      "r",
      "y1"
    ]
  },
  flowChartExtract: {
    av: [],
    gd: [["x2", "*/ w 3 4"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "2"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "2",
          "2"
        ],
        ["Z"]
      ],
      w: 2,
      h: 2
    }],
    rect: [
      "wd4",
      "vc",
      "x2",
      "b"
    ]
  },
  flowChartInputOutput: {
    av: [],
    gd: [
      ["x3", "*/ w 2 5"],
      ["x4", "*/ w 3 5"],
      ["x5", "*/ w 4 5"],
      ["x6", "*/ w 9 10"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "5"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "5",
          "0"
        ],
        [
          "L",
          "4",
          "5"
        ],
        ["Z"]
      ],
      w: 5,
      h: 5
    }],
    rect: [
      "wd5",
      "t",
      "x5",
      "b"
    ]
  },
  flowChartInternalStorage: {
    av: [],
    gd: [],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "1"
          ],
          [
            "L",
            "0",
            "1"
          ],
          ["Z"]
        ],
        w: 1,
        h: 1,
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "8"
          ],
          [
            "M",
            "0",
            "1"
          ],
          [
            "L",
            "8",
            "1"
          ]
        ],
        w: 8,
        h: 8,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "1"
          ],
          [
            "L",
            "0",
            "1"
          ],
          ["Z"]
        ],
        w: 1,
        h: 1,
        fill: "none"
      }
    ],
    rect: [
      "wd8",
      "hd8",
      "r",
      "b"
    ]
  },
  flowChartMagneticDisk: {
    av: [],
    gd: [["y3", "*/ h 5 6"]],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "1"
          ],
          [
            "A",
            "3",
            "1",
            "cd2",
            "cd2"
          ],
          [
            "L",
            "6",
            "5"
          ],
          [
            "A",
            "3",
            "1",
            "0",
            "cd2"
          ],
          ["Z"]
        ],
        w: 6,
        h: 6,
        stroke: false
      },
      {
        commands: [[
          "M",
          "6",
          "1"
        ], [
          "A",
          "3",
          "1",
          "0",
          "cd2"
        ]],
        w: 6,
        h: 6,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "1"
          ],
          [
            "A",
            "3",
            "1",
            "cd2",
            "cd2"
          ],
          [
            "L",
            "6",
            "5"
          ],
          [
            "A",
            "3",
            "1",
            "0",
            "cd2"
          ],
          ["Z"]
        ],
        w: 6,
        h: 6,
        fill: "none"
      }
    ],
    rect: [
      "l",
      "hd3",
      "r",
      "y3"
    ]
  },
  flowChartMagneticDrum: {
    av: [],
    gd: [["x2", "*/ w 2 3"]],
    paths: [
      {
        commands: [
          [
            "M",
            "1",
            "0"
          ],
          [
            "L",
            "5",
            "0"
          ],
          [
            "A",
            "1",
            "3",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "1",
            "6"
          ],
          [
            "A",
            "1",
            "3",
            "cd4",
            "cd2"
          ],
          ["Z"]
        ],
        w: 6,
        h: 6,
        stroke: false
      },
      {
        commands: [[
          "M",
          "5",
          "6"
        ], [
          "A",
          "1",
          "3",
          "cd4",
          "cd2"
        ]],
        w: 6,
        h: 6,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "1",
            "0"
          ],
          [
            "L",
            "5",
            "0"
          ],
          [
            "A",
            "1",
            "3",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "1",
            "6"
          ],
          [
            "A",
            "1",
            "3",
            "cd4",
            "cd2"
          ],
          ["Z"]
        ],
        w: 6,
        h: 6,
        fill: "none"
      }
    ],
    rect: [
      "wd6",
      "t",
      "x2",
      "b"
    ]
  },
  flowChartMagneticTape: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"],
      ["ang1", "at2 w h"]
    ],
    paths: [{ commands: [
      [
        "M",
        "hc",
        "b"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "ang1"
      ],
      [
        "L",
        "r",
        "ib"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  flowChartManualInput: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "1"
        ],
        [
          "L",
          "5",
          "0"
        ],
        [
          "L",
          "5",
          "5"
        ],
        [
          "L",
          "0",
          "5"
        ],
        ["Z"]
      ],
      w: 5,
      h: 5
    }],
    rect: [
      "l",
      "hd5",
      "r",
      "b"
    ]
  },
  flowChartManualOperation: {
    av: [],
    gd: [["x3", "*/ w 4 5"], ["x4", "*/ w 9 10"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "5",
          "0"
        ],
        [
          "L",
          "4",
          "5"
        ],
        [
          "L",
          "1",
          "5"
        ],
        ["Z"]
      ],
      w: 5,
      h: 5
    }],
    rect: [
      "wd5",
      "t",
      "x3",
      "b"
    ]
  },
  flowChartMerge: {
    av: [],
    gd: [["x2", "*/ w 3 4"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "2",
          "0"
        ],
        [
          "L",
          "1",
          "2"
        ],
        ["Z"]
      ],
      w: 2,
      h: 2
    }],
    rect: [
      "wd4",
      "t",
      "x2",
      "vc"
    ]
  },
  flowChartMultidocument: {
    av: [],
    gd: [
      ["y2", "*/ h 3675 21600"],
      ["y8", "*/ h 20782 21600"],
      ["x3", "*/ w 9298 21600"],
      ["x4", "*/ w 12286 21600"],
      ["x5", "*/ w 18595 21600"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "20782"
          ],
          [
            "C",
            "9298",
            "23542",
            "9298",
            "18022",
            "18595",
            "18022"
          ],
          [
            "L",
            "18595",
            "3675"
          ],
          [
            "L",
            "0",
            "3675"
          ],
          ["Z"],
          [
            "M",
            "1532",
            "3675"
          ],
          [
            "L",
            "1532",
            "1815"
          ],
          [
            "L",
            "20000",
            "1815"
          ],
          [
            "L",
            "20000",
            "16252"
          ],
          [
            "C",
            "19298",
            "16252",
            "18595",
            "16352",
            "18595",
            "16352"
          ],
          [
            "L",
            "18595",
            "3675"
          ],
          ["Z"],
          [
            "M",
            "2972",
            "1815"
          ],
          [
            "L",
            "2972",
            "0"
          ],
          [
            "L",
            "21600",
            "0"
          ],
          [
            "L",
            "21600",
            "14392"
          ],
          [
            "C",
            "20800",
            "14392",
            "20000",
            "14467",
            "20000",
            "14467"
          ],
          [
            "L",
            "20000",
            "1815"
          ],
          ["Z"]
        ],
        w: 21600,
        h: 21600,
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "0",
            "3675"
          ],
          [
            "L",
            "18595",
            "3675"
          ],
          [
            "L",
            "18595",
            "18022"
          ],
          [
            "C",
            "9298",
            "18022",
            "9298",
            "23542",
            "0",
            "20782"
          ],
          ["Z"],
          [
            "M",
            "1532",
            "3675"
          ],
          [
            "L",
            "1532",
            "1815"
          ],
          [
            "L",
            "20000",
            "1815"
          ],
          [
            "L",
            "20000",
            "16252"
          ],
          [
            "C",
            "19298",
            "16252",
            "18595",
            "16352",
            "18595",
            "16352"
          ],
          [
            "M",
            "2972",
            "1815"
          ],
          [
            "L",
            "2972",
            "0"
          ],
          [
            "L",
            "21600",
            "0"
          ],
          [
            "L",
            "21600",
            "14392"
          ],
          [
            "C",
            "20800",
            "14392",
            "20000",
            "14467",
            "20000",
            "14467"
          ]
        ],
        w: 21600,
        h: 21600,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "20782"
          ],
          [
            "C",
            "9298",
            "23542",
            "9298",
            "18022",
            "18595",
            "18022"
          ],
          [
            "L",
            "18595",
            "16352"
          ],
          [
            "C",
            "18595",
            "16352",
            "19298",
            "16252",
            "20000",
            "16252"
          ],
          [
            "L",
            "20000",
            "14467"
          ],
          [
            "C",
            "20000",
            "14467",
            "20800",
            "14392",
            "21600",
            "14392"
          ],
          [
            "L",
            "21600",
            "0"
          ],
          [
            "L",
            "2972",
            "0"
          ],
          [
            "L",
            "2972",
            "1815"
          ],
          [
            "L",
            "1532",
            "1815"
          ],
          [
            "L",
            "1532",
            "3675"
          ],
          [
            "L",
            "0",
            "3675"
          ],
          ["Z"]
        ],
        w: 21600,
        h: 21600,
        fill: "none",
        stroke: false
      }
    ],
    rect: [
      "l",
      "y2",
      "x5",
      "y8"
    ]
  },
  flowChartOfflineStorage: {
    av: [],
    gd: [["x4", "*/ w 3 4"]],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "2",
            "0"
          ],
          [
            "L",
            "1",
            "2"
          ],
          ["Z"]
        ],
        w: 2,
        h: 2,
        stroke: false
      },
      {
        commands: [[
          "M",
          "2",
          "4"
        ], [
          "L",
          "3",
          "4"
        ]],
        w: 5,
        h: 5,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "2",
            "0"
          ],
          [
            "L",
            "1",
            "2"
          ],
          ["Z"]
        ],
        w: 2,
        h: 2,
        fill: "none"
      }
    ],
    rect: [
      "wd4",
      "t",
      "x4",
      "vc"
    ]
  },
  flowChartOffpageConnector: {
    av: [],
    gd: [["y1", "*/ h 4 5"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "10",
          "0"
        ],
        [
          "L",
          "10",
          "8"
        ],
        [
          "L",
          "5",
          "10"
        ],
        [
          "L",
          "0",
          "8"
        ],
        ["Z"]
      ],
      w: 10,
      h: 10
    }],
    rect: [
      "l",
      "t",
      "r",
      "y1"
    ]
  },
  flowChartOnlineStorage: {
    av: [],
    gd: [["x2", "*/ w 5 6"]],
    paths: [{
      commands: [
        [
          "M",
          "1",
          "0"
        ],
        [
          "L",
          "6",
          "0"
        ],
        [
          "A",
          "1",
          "3",
          "3cd4",
          "-10800000"
        ],
        [
          "L",
          "1",
          "6"
        ],
        [
          "A",
          "1",
          "3",
          "cd4",
          "cd2"
        ],
        ["Z"]
      ],
      w: 6,
      h: 6
    }],
    rect: [
      "wd6",
      "t",
      "x2",
      "b"
    ]
  },
  flowChartOr: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "3cd4",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "0",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd4",
            "cd4"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "hc",
            "t"
          ],
          [
            "L",
            "hc",
            "b"
          ],
          [
            "M",
            "l",
            "vc"
          ],
          [
            "L",
            "r",
            "vc"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "3cd4",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "0",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd4",
            "cd4"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  flowChartPredefinedProcess: {
    av: [],
    gd: [["x2", "*/ w 7 8"]],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "1"
          ],
          [
            "L",
            "0",
            "1"
          ],
          ["Z"]
        ],
        w: 1,
        h: 1,
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "8"
          ],
          [
            "M",
            "7",
            "0"
          ],
          [
            "L",
            "7",
            "8"
          ]
        ],
        w: 8,
        h: 8,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "0"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "1",
            "1"
          ],
          [
            "L",
            "0",
            "1"
          ],
          ["Z"]
        ],
        w: 1,
        h: 1,
        fill: "none"
      }
    ],
    rect: [
      "wd8",
      "t",
      "x2",
      "b"
    ]
  },
  flowChartPreparation: {
    av: [],
    gd: [["x2", "*/ w 4 5"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "5"
        ],
        [
          "L",
          "2",
          "0"
        ],
        [
          "L",
          "8",
          "0"
        ],
        [
          "L",
          "10",
          "5"
        ],
        [
          "L",
          "8",
          "10"
        ],
        [
          "L",
          "2",
          "10"
        ],
        ["Z"]
      ],
      w: 10,
      h: 10
    }],
    rect: [
      "wd5",
      "t",
      "x2",
      "b"
    ]
  },
  flowChartProcess: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "0"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "1",
          "1"
        ],
        [
          "L",
          "0",
          "1"
        ],
        ["Z"]
      ],
      w: 1,
      h: 1
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  flowChartPunchedCard: {
    av: [],
    gd: [],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "1"
        ],
        [
          "L",
          "1",
          "0"
        ],
        [
          "L",
          "5",
          "0"
        ],
        [
          "L",
          "5",
          "5"
        ],
        [
          "L",
          "0",
          "5"
        ],
        ["Z"]
      ],
      w: 5,
      h: 5
    }],
    rect: [
      "l",
      "hd5",
      "r",
      "b"
    ]
  },
  flowChartPunchedTape: {
    av: [],
    gd: [["y2", "*/ h 9 10"], ["ib", "*/ h 4 5"]],
    paths: [{
      commands: [
        [
          "M",
          "0",
          "2"
        ],
        [
          "A",
          "5",
          "2",
          "cd2",
          "-10800000"
        ],
        [
          "A",
          "5",
          "2",
          "cd2",
          "cd2"
        ],
        [
          "L",
          "20",
          "18"
        ],
        [
          "A",
          "5",
          "2",
          "0",
          "-10800000"
        ],
        [
          "A",
          "5",
          "2",
          "0",
          "cd2"
        ],
        ["Z"]
      ],
      w: 20,
      h: 20
    }],
    rect: [
      "l",
      "hd5",
      "r",
      "ib"
    ]
  },
  flowChartSort: {
    av: [],
    gd: [["ir", "*/ w 3 4"], ["ib", "*/ h 3 4"]],
    paths: [
      {
        commands: [
          [
            "M",
            "0",
            "1"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "2",
            "1"
          ],
          [
            "L",
            "1",
            "2"
          ],
          ["Z"]
        ],
        w: 2,
        h: 2,
        stroke: false
      },
      {
        commands: [[
          "M",
          "0",
          "1"
        ], [
          "L",
          "2",
          "1"
        ]],
        w: 2,
        h: 2,
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "0",
            "1"
          ],
          [
            "L",
            "1",
            "0"
          ],
          [
            "L",
            "2",
            "1"
          ],
          [
            "L",
            "1",
            "2"
          ],
          ["Z"]
        ],
        w: 2,
        h: 2,
        fill: "none"
      }
    ],
    rect: [
      "wd4",
      "hd4",
      "ir",
      "ib"
    ]
  },
  flowChartSummingJunction: {
    av: [],
    gd: [
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "3cd4",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "0",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd4",
            "cd4"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "il",
            "it"
          ],
          [
            "L",
            "ir",
            "ib"
          ],
          [
            "M",
            "ir",
            "it"
          ],
          [
            "L",
            "il",
            "ib"
          ]
        ],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "3cd4",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "0",
            "cd4"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd4",
            "cd4"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  flowChartTerminator: {
    av: [],
    gd: [
      ["il", "*/ w 1018 21600"],
      ["ir", "*/ w 20582 21600"],
      ["it", "*/ h 3163 21600"],
      ["ib", "*/ h 18437 21600"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "3475",
          "0"
        ],
        [
          "L",
          "18125",
          "0"
        ],
        [
          "A",
          "3475",
          "10800",
          "3cd4",
          "cd2"
        ],
        [
          "L",
          "3475",
          "21600"
        ],
        [
          "A",
          "3475",
          "10800",
          "cd4",
          "cd2"
        ],
        ["Z"]
      ],
      w: 21600,
      h: 21600
    }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  foldedCorner: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dy2", "*/ ss a 100000"],
      ["dy1", "*/ dy2 1 5"],
      ["x1", "+- r 0 dy2"],
      ["x2", "+- x1 dy1 0"],
      ["y2", "+- b 0 dy2"],
      ["y1", "+- y2 dy1 0"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "y2"
          ],
          [
            "L",
            "x1",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x1",
            "b"
          ],
          [
            "L",
            "x2",
            "y1"
          ],
          [
            "L",
            "r",
            "y2"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x1",
            "b"
          ],
          [
            "L",
            "x2",
            "y1"
          ],
          [
            "L",
            "r",
            "y2"
          ],
          [
            "L",
            "x1",
            "b"
          ],
          [
            "L",
            "l",
            "b"
          ],
          [
            "L",
            "l",
            "t"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "r",
            "y2"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "l",
      "t",
      "r",
      "y2"
    ]
  },
  frame: {
    av: [["adj1", "val 12500"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["x1", "*/ ss a1 100000"],
      ["x4", "+- r 0 x1"],
      ["y4", "+- b 0 x1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"],
      [
        "M",
        "x1",
        "x1"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "x4",
        "x1"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "x1",
      "x4",
      "y4"
    ]
  },
  funnel: {
    av: [],
    gd: [
      ["d", "*/ ss 1 20"],
      ["rw2", "+- wd2 0 d"],
      ["rh2", "+- hd4 0 d"],
      ["t1", "cos wd2 480000"],
      ["t2", "sin hd4 480000"],
      ["da", "at2 t1 t2"],
      ["2da", "*/ da 2 1"],
      ["stAng1", "+- cd2 0 da"],
      ["swAng1", "+- cd2 2da 0"],
      ["swAng3", "+- cd2 0 2da"],
      ["rw3", "*/ wd2 1 4"],
      ["rh3", "*/ hd4 1 4"],
      ["ct1", "cos hd4 stAng1"],
      ["st1", "sin wd2 stAng1"],
      ["m1", "mod ct1 st1 0"],
      ["n1", "*/ wd2 hd4 m1"],
      ["dx1", "cos n1 stAng1"],
      ["dy1", "sin n1 stAng1"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- hd4 dy1 0"],
      ["ct3", "cos rh3 da"],
      ["st3", "sin rw3 da"],
      ["m3", "mod ct3 st3 0"],
      ["n3", "*/ rw3 rh3 m3"],
      ["dx3", "cos n3 da"],
      ["dy3", "sin n3 da"],
      ["x3", "+- hc dx3 0"],
      ["vc3", "+- b 0 rh3"],
      ["y2", "+- vc3 dy3 0"],
      ["x2", "+- wd2 0 rw2"],
      ["cd", "*/ cd2 2 1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "A",
        "wd2",
        "hd4",
        "stAng1",
        "swAng1"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "A",
        "rw3",
        "rh3",
        "da",
        "swAng3"
      ],
      ["Z"],
      [
        "M",
        "x2",
        "hd4"
      ],
      [
        "A",
        "rw2",
        "rh2",
        "cd2",
        "-21600000"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  gear6: {
    av: [["adj1", "val 15000"], ["adj2", "val 3526"]],
    gd: [
      ["a1", "pin 0 adj1 20000"],
      ["a2", "pin 0 adj2 5358"],
      ["th", "*/ ss a1 100000"],
      ["lFD", "*/ ss a2 100000"],
      ["th2", "*/ th 1 2"],
      ["l2", "*/ lFD 1 2"],
      ["l3", "+- th2 l2 0"],
      ["rh", "+- hd2 0 th"],
      ["rw", "+- wd2 0 th"],
      ["dr", "+- rw 0 rh"],
      ["maxr", "?: dr rh rw"],
      ["ha", "at2 maxr l3"],
      ["aA1", "+- 19800000 0 ha"],
      ["aD1", "+- 19800000 ha 0"],
      ["ta11", "cos rw aA1"],
      ["ta12", "sin rh aA1"],
      ["bA1", "at2 ta11 ta12"],
      ["cta1", "cos rh bA1"],
      ["sta1", "sin rw bA1"],
      ["ma1", "mod cta1 sta1 0"],
      ["na1", "*/ rw rh ma1"],
      ["dxa1", "cos na1 bA1"],
      ["dya1", "sin na1 bA1"],
      ["xA1", "+- hc dxa1 0"],
      ["yA1", "+- vc dya1 0"],
      ["td11", "cos rw aD1"],
      ["td12", "sin rh aD1"],
      ["bD1", "at2 td11 td12"],
      ["ctd1", "cos rh bD1"],
      ["std1", "sin rw bD1"],
      ["md1", "mod ctd1 std1 0"],
      ["nd1", "*/ rw rh md1"],
      ["dxd1", "cos nd1 bD1"],
      ["dyd1", "sin nd1 bD1"],
      ["xD1", "+- hc dxd1 0"],
      ["yD1", "+- vc dyd1 0"],
      ["xAD1", "+- xA1 0 xD1"],
      ["yAD1", "+- yA1 0 yD1"],
      ["lAD1", "mod xAD1 yAD1 0"],
      ["a1", "at2 yAD1 xAD1"],
      ["dxF1", "sin lFD a1"],
      ["dyF1", "cos lFD a1"],
      ["xF1", "+- xD1 dxF1 0"],
      ["yF1", "+- yD1 dyF1 0"],
      ["xE1", "+- xA1 0 dxF1"],
      ["yE1", "+- yA1 0 dyF1"],
      ["yC1t", "sin th a1"],
      ["xC1t", "cos th a1"],
      ["yC1", "+- yF1 yC1t 0"],
      ["xC1", "+- xF1 0 xC1t"],
      ["yB1", "+- yE1 yC1t 0"],
      ["xB1", "+- xE1 0 xC1t"],
      ["aD6", "+- 3cd4 ha 0"],
      ["td61", "cos rw aD6"],
      ["td62", "sin rh aD6"],
      ["bD6", "at2 td61 td62"],
      ["ctd6", "cos rh bD6"],
      ["std6", "sin rw bD6"],
      ["md6", "mod ctd6 std6 0"],
      ["nd6", "*/ rw rh md6"],
      ["dxd6", "cos nd6 bD6"],
      ["dyd6", "sin nd6 bD6"],
      ["xD6", "+- hc dxd6 0"],
      ["yD6", "+- vc dyd6 0"],
      ["xA6", "+- hc 0 dxd6"],
      ["xF6", "+- xD6 0 lFD"],
      ["xE6", "+- xA6 lFD 0"],
      ["yC6", "+- yD6 0 th"],
      ["swAng1", "+- bA1 0 bD6"],
      ["aA2", "+- 1800000 0 ha"],
      ["aD2", "+- 1800000 ha 0"],
      ["ta21", "cos rw aA2"],
      ["ta22", "sin rh aA2"],
      ["bA2", "at2 ta21 ta22"],
      ["yA2", "+- h 0 yD1"],
      ["td21", "cos rw aD2"],
      ["td22", "sin rh aD2"],
      ["bD2", "at2 td21 td22"],
      ["yD2", "+- h 0 yA1"],
      ["yC2", "+- h 0 yB1"],
      ["yB2", "+- h 0 yC1"],
      ["xB2", "val xC1"],
      ["swAng2", "+- bA2 0 bD1"],
      ["aD3", "+- cd4 ha 0"],
      ["td31", "cos rw aD3"],
      ["td32", "sin rh aD3"],
      ["bD3", "at2 td31 td32"],
      ["yD3", "+- h 0 yD6"],
      ["yB3", "+- h 0 yC6"],
      ["aD4", "+- 9000000 ha 0"],
      ["td41", "cos rw aD4"],
      ["td42", "sin rh aD4"],
      ["bD4", "at2 td41 td42"],
      ["xD4", "+- w 0 xD1"],
      ["xC4", "+- w 0 xC1"],
      ["xB4", "+- w 0 xB1"],
      ["aD5", "+- 12600000 ha 0"],
      ["td51", "cos rw aD5"],
      ["td52", "sin rh aD5"],
      ["bD5", "at2 td51 td52"],
      ["xD5", "+- w 0 xA1"],
      ["xC5", "+- w 0 xB1"],
      ["xB5", "+- w 0 xC1"],
      ["xCxn1", "+/ xB1 xC1 2"],
      ["yCxn1", "+/ yB1 yC1 2"],
      ["yCxn2", "+- b 0 yCxn1"],
      ["xCxn4", "+/ r 0 xCxn1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xA1",
        "yA1"
      ],
      [
        "L",
        "xB1",
        "yB1"
      ],
      [
        "L",
        "xC1",
        "yC1"
      ],
      [
        "L",
        "xD1",
        "yD1"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD1",
        "swAng2"
      ],
      [
        "L",
        "xC1",
        "yB2"
      ],
      [
        "L",
        "xB1",
        "yC2"
      ],
      [
        "L",
        "xA1",
        "yD2"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD2",
        "swAng1"
      ],
      [
        "L",
        "xF6",
        "yB3"
      ],
      [
        "L",
        "xE6",
        "yB3"
      ],
      [
        "L",
        "xA6",
        "yD3"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD3",
        "swAng1"
      ],
      [
        "L",
        "xB4",
        "yC2"
      ],
      [
        "L",
        "xC4",
        "yB2"
      ],
      [
        "L",
        "xD4",
        "yA2"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD4",
        "swAng2"
      ],
      [
        "L",
        "xB5",
        "yC1"
      ],
      [
        "L",
        "xC5",
        "yB1"
      ],
      [
        "L",
        "xD5",
        "yA1"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD5",
        "swAng1"
      ],
      [
        "L",
        "xE6",
        "yC6"
      ],
      [
        "L",
        "xF6",
        "yC6"
      ],
      [
        "L",
        "xD6",
        "yD6"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD6",
        "swAng1"
      ],
      ["Z"]
    ] }],
    rect: [
      "xD5",
      "yA1",
      "xA1",
      "yD2"
    ]
  },
  gear9: {
    av: [["adj1", "val 10000"], ["adj2", "val 1763"]],
    gd: [
      ["a1", "pin 0 adj1 20000"],
      ["a2", "pin 0 adj2 2679"],
      ["th", "*/ ss a1 100000"],
      ["lFD", "*/ ss a2 100000"],
      ["th2", "*/ th 1 2"],
      ["l2", "*/ lFD 1 2"],
      ["l3", "+- th2 l2 0"],
      ["rh", "+- hd2 0 th"],
      ["rw", "+- wd2 0 th"],
      ["dr", "+- rw 0 rh"],
      ["maxr", "?: dr rh rw"],
      ["ha", "at2 maxr l3"],
      ["aA1", "+- 18600000 0 ha"],
      ["aD1", "+- 18600000 ha 0"],
      ["ta11", "cos rw aA1"],
      ["ta12", "sin rh aA1"],
      ["bA1", "at2 ta11 ta12"],
      ["cta1", "cos rh bA1"],
      ["sta1", "sin rw bA1"],
      ["ma1", "mod cta1 sta1 0"],
      ["na1", "*/ rw rh ma1"],
      ["dxa1", "cos na1 bA1"],
      ["dya1", "sin na1 bA1"],
      ["xA1", "+- hc dxa1 0"],
      ["yA1", "+- vc dya1 0"],
      ["td11", "cos rw aD1"],
      ["td12", "sin rh aD1"],
      ["bD1", "at2 td11 td12"],
      ["ctd1", "cos rh bD1"],
      ["std1", "sin rw bD1"],
      ["md1", "mod ctd1 std1 0"],
      ["nd1", "*/ rw rh md1"],
      ["dxd1", "cos nd1 bD1"],
      ["dyd1", "sin nd1 bD1"],
      ["xD1", "+- hc dxd1 0"],
      ["yD1", "+- vc dyd1 0"],
      ["xAD1", "+- xA1 0 xD1"],
      ["yAD1", "+- yA1 0 yD1"],
      ["lAD1", "mod xAD1 yAD1 0"],
      ["a1", "at2 yAD1 xAD1"],
      ["dxF1", "sin lFD a1"],
      ["dyF1", "cos lFD a1"],
      ["xF1", "+- xD1 dxF1 0"],
      ["yF1", "+- yD1 dyF1 0"],
      ["xE1", "+- xA1 0 dxF1"],
      ["yE1", "+- yA1 0 dyF1"],
      ["yC1t", "sin th a1"],
      ["xC1t", "cos th a1"],
      ["yC1", "+- yF1 yC1t 0"],
      ["xC1", "+- xF1 0 xC1t"],
      ["yB1", "+- yE1 yC1t 0"],
      ["xB1", "+- xE1 0 xC1t"],
      ["aA2", "+- 21000000 0 ha"],
      ["aD2", "+- 21000000 ha 0"],
      ["ta21", "cos rw aA2"],
      ["ta22", "sin rh aA2"],
      ["bA2", "at2 ta21 ta22"],
      ["cta2", "cos rh bA2"],
      ["sta2", "sin rw bA2"],
      ["ma2", "mod cta2 sta2 0"],
      ["na2", "*/ rw rh ma2"],
      ["dxa2", "cos na2 bA2"],
      ["dya2", "sin na2 bA2"],
      ["xA2", "+- hc dxa2 0"],
      ["yA2", "+- vc dya2 0"],
      ["td21", "cos rw aD2"],
      ["td22", "sin rh aD2"],
      ["bD2", "at2 td21 td22"],
      ["ctd2", "cos rh bD2"],
      ["std2", "sin rw bD2"],
      ["md2", "mod ctd2 std2 0"],
      ["nd2", "*/ rw rh md2"],
      ["dxd2", "cos nd2 bD2"],
      ["dyd2", "sin nd2 bD2"],
      ["xD2", "+- hc dxd2 0"],
      ["yD2", "+- vc dyd2 0"],
      ["xAD2", "+- xA2 0 xD2"],
      ["yAD2", "+- yA2 0 yD2"],
      ["lAD2", "mod xAD2 yAD2 0"],
      ["a2", "at2 yAD2 xAD2"],
      ["dxF2", "sin lFD a2"],
      ["dyF2", "cos lFD a2"],
      ["xF2", "+- xD2 dxF2 0"],
      ["yF2", "+- yD2 dyF2 0"],
      ["xE2", "+- xA2 0 dxF2"],
      ["yE2", "+- yA2 0 dyF2"],
      ["yC2t", "sin th a2"],
      ["xC2t", "cos th a2"],
      ["yC2", "+- yF2 yC2t 0"],
      ["xC2", "+- xF2 0 xC2t"],
      ["yB2", "+- yE2 yC2t 0"],
      ["xB2", "+- xE2 0 xC2t"],
      ["swAng1", "+- bA2 0 bD1"],
      ["aA3", "+- 1800000 0 ha"],
      ["aD3", "+- 1800000 ha 0"],
      ["ta31", "cos rw aA3"],
      ["ta32", "sin rh aA3"],
      ["bA3", "at2 ta31 ta32"],
      ["cta3", "cos rh bA3"],
      ["sta3", "sin rw bA3"],
      ["ma3", "mod cta3 sta3 0"],
      ["na3", "*/ rw rh ma3"],
      ["dxa3", "cos na3 bA3"],
      ["dya3", "sin na3 bA3"],
      ["xA3", "+- hc dxa3 0"],
      ["yA3", "+- vc dya3 0"],
      ["td31", "cos rw aD3"],
      ["td32", "sin rh aD3"],
      ["bD3", "at2 td31 td32"],
      ["ctd3", "cos rh bD3"],
      ["std3", "sin rw bD3"],
      ["md3", "mod ctd3 std3 0"],
      ["nd3", "*/ rw rh md3"],
      ["dxd3", "cos nd3 bD3"],
      ["dyd3", "sin nd3 bD3"],
      ["xD3", "+- hc dxd3 0"],
      ["yD3", "+- vc dyd3 0"],
      ["xAD3", "+- xA3 0 xD3"],
      ["yAD3", "+- yA3 0 yD3"],
      ["lAD3", "mod xAD3 yAD3 0"],
      ["a3", "at2 yAD3 xAD3"],
      ["dxF3", "sin lFD a3"],
      ["dyF3", "cos lFD a3"],
      ["xF3", "+- xD3 dxF3 0"],
      ["yF3", "+- yD3 dyF3 0"],
      ["xE3", "+- xA3 0 dxF3"],
      ["yE3", "+- yA3 0 dyF3"],
      ["yC3t", "sin th a3"],
      ["xC3t", "cos th a3"],
      ["yC3", "+- yF3 yC3t 0"],
      ["xC3", "+- xF3 0 xC3t"],
      ["yB3", "+- yE3 yC3t 0"],
      ["xB3", "+- xE3 0 xC3t"],
      ["swAng2", "+- bA3 0 bD2"],
      ["aA4", "+- 4200000 0 ha"],
      ["aD4", "+- 4200000 ha 0"],
      ["ta41", "cos rw aA4"],
      ["ta42", "sin rh aA4"],
      ["bA4", "at2 ta41 ta42"],
      ["cta4", "cos rh bA4"],
      ["sta4", "sin rw bA4"],
      ["ma4", "mod cta4 sta4 0"],
      ["na4", "*/ rw rh ma4"],
      ["dxa4", "cos na4 bA4"],
      ["dya4", "sin na4 bA4"],
      ["xA4", "+- hc dxa4 0"],
      ["yA4", "+- vc dya4 0"],
      ["td41", "cos rw aD4"],
      ["td42", "sin rh aD4"],
      ["bD4", "at2 td41 td42"],
      ["ctd4", "cos rh bD4"],
      ["std4", "sin rw bD4"],
      ["md4", "mod ctd4 std4 0"],
      ["nd4", "*/ rw rh md4"],
      ["dxd4", "cos nd4 bD4"],
      ["dyd4", "sin nd4 bD4"],
      ["xD4", "+- hc dxd4 0"],
      ["yD4", "+- vc dyd4 0"],
      ["xAD4", "+- xA4 0 xD4"],
      ["yAD4", "+- yA4 0 yD4"],
      ["lAD4", "mod xAD4 yAD4 0"],
      ["a4", "at2 yAD4 xAD4"],
      ["dxF4", "sin lFD a4"],
      ["dyF4", "cos lFD a4"],
      ["xF4", "+- xD4 dxF4 0"],
      ["yF4", "+- yD4 dyF4 0"],
      ["xE4", "+- xA4 0 dxF4"],
      ["yE4", "+- yA4 0 dyF4"],
      ["yC4t", "sin th a4"],
      ["xC4t", "cos th a4"],
      ["yC4", "+- yF4 yC4t 0"],
      ["xC4", "+- xF4 0 xC4t"],
      ["yB4", "+- yE4 yC4t 0"],
      ["xB4", "+- xE4 0 xC4t"],
      ["swAng3", "+- bA4 0 bD3"],
      ["aA5", "+- 6600000 0 ha"],
      ["aD5", "+- 6600000 ha 0"],
      ["ta51", "cos rw aA5"],
      ["ta52", "sin rh aA5"],
      ["bA5", "at2 ta51 ta52"],
      ["td51", "cos rw aD5"],
      ["td52", "sin rh aD5"],
      ["bD5", "at2 td51 td52"],
      ["xD5", "+- w 0 xA4"],
      ["xC5", "+- w 0 xB4"],
      ["xB5", "+- w 0 xC4"],
      ["swAng4", "+- bA5 0 bD4"],
      ["aD6", "+- 9000000 ha 0"],
      ["td61", "cos rw aD6"],
      ["td62", "sin rh aD6"],
      ["bD6", "at2 td61 td62"],
      ["xD6", "+- w 0 xA3"],
      ["xC6", "+- w 0 xB3"],
      ["xB6", "+- w 0 xC3"],
      ["aD7", "+- 11400000 ha 0"],
      ["td71", "cos rw aD7"],
      ["td72", "sin rh aD7"],
      ["bD7", "at2 td71 td72"],
      ["xD7", "+- w 0 xA2"],
      ["xC7", "+- w 0 xB2"],
      ["xB7", "+- w 0 xC2"],
      ["aD8", "+- 13800000 ha 0"],
      ["td81", "cos rw aD8"],
      ["td82", "sin rh aD8"],
      ["bD8", "at2 td81 td82"],
      ["xA8", "+- w 0 xD1"],
      ["xD8", "+- w 0 xA1"],
      ["xC8", "+- w 0 xB1"],
      ["xB8", "+- w 0 xC1"],
      ["aA9", "+- 3cd4 0 ha"],
      ["aD9", "+- 3cd4 ha 0"],
      ["td91", "cos rw aD9"],
      ["td92", "sin rh aD9"],
      ["bD9", "at2 td91 td92"],
      ["ctd9", "cos rh bD9"],
      ["std9", "sin rw bD9"],
      ["md9", "mod ctd9 std9 0"],
      ["nd9", "*/ rw rh md9"],
      ["dxd9", "cos nd9 bD9"],
      ["dyd9", "sin nd9 bD9"],
      ["xD9", "+- hc dxd9 0"],
      ["yD9", "+- vc dyd9 0"],
      ["ta91", "cos rw aA9"],
      ["ta92", "sin rh aA9"],
      ["bA9", "at2 ta91 ta92"],
      ["xA9", "+- hc 0 dxd9"],
      ["xF9", "+- xD9 0 lFD"],
      ["xE9", "+- xA9 lFD 0"],
      ["yC9", "+- yD9 0 th"],
      ["swAng5", "+- bA9 0 bD8"],
      ["xCxn1", "+/ xB1 xC1 2"],
      ["yCxn1", "+/ yB1 yC1 2"],
      ["xCxn2", "+/ xB2 xC2 2"],
      ["yCxn2", "+/ yB2 yC2 2"],
      ["xCxn3", "+/ xB3 xC3 2"],
      ["yCxn3", "+/ yB3 yC3 2"],
      ["xCxn4", "+/ xB4 xC4 2"],
      ["yCxn4", "+/ yB4 yC4 2"],
      ["xCxn5", "+/ r 0 xCxn4"],
      ["xCxn6", "+/ r 0 xCxn3"],
      ["xCxn7", "+/ r 0 xCxn2"],
      ["xCxn8", "+/ r 0 xCxn1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xA1",
        "yA1"
      ],
      [
        "L",
        "xB1",
        "yB1"
      ],
      [
        "L",
        "xC1",
        "yC1"
      ],
      [
        "L",
        "xD1",
        "yD1"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD1",
        "swAng1"
      ],
      [
        "L",
        "xB2",
        "yB2"
      ],
      [
        "L",
        "xC2",
        "yC2"
      ],
      [
        "L",
        "xD2",
        "yD2"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD2",
        "swAng2"
      ],
      [
        "L",
        "xB3",
        "yB3"
      ],
      [
        "L",
        "xC3",
        "yC3"
      ],
      [
        "L",
        "xD3",
        "yD3"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD3",
        "swAng3"
      ],
      [
        "L",
        "xB4",
        "yB4"
      ],
      [
        "L",
        "xC4",
        "yC4"
      ],
      [
        "L",
        "xD4",
        "yD4"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD4",
        "swAng4"
      ],
      [
        "L",
        "xB5",
        "yC4"
      ],
      [
        "L",
        "xC5",
        "yB4"
      ],
      [
        "L",
        "xD5",
        "yA4"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD5",
        "swAng3"
      ],
      [
        "L",
        "xB6",
        "yC3"
      ],
      [
        "L",
        "xC6",
        "yB3"
      ],
      [
        "L",
        "xD6",
        "yA3"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD6",
        "swAng2"
      ],
      [
        "L",
        "xB7",
        "yC2"
      ],
      [
        "L",
        "xC7",
        "yB2"
      ],
      [
        "L",
        "xD7",
        "yA2"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD7",
        "swAng1"
      ],
      [
        "L",
        "xB8",
        "yC1"
      ],
      [
        "L",
        "xC8",
        "yB1"
      ],
      [
        "L",
        "xD8",
        "yA1"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD8",
        "swAng5"
      ],
      [
        "L",
        "xE9",
        "yC9"
      ],
      [
        "L",
        "xF9",
        "yC9"
      ],
      [
        "L",
        "xD9",
        "yD9"
      ],
      [
        "A",
        "rw",
        "rh",
        "bD9",
        "swAng5"
      ],
      ["Z"]
    ] }],
    rect: [
      "xA8",
      "yD1",
      "xD1",
      "yD3"
    ]
  },
  halfFrame: {
    av: [["adj1", "val 33333"], ["adj2", "val 33333"]],
    gd: [
      ["maxAdj2", "*/ 100000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["x1", "*/ ss a2 100000"],
      ["g1", "*/ h x1 w"],
      ["g2", "+- h 0 g1"],
      ["maxAdj1", "*/ 100000 g2 ss"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["y1", "*/ ss a1 100000"],
      ["dx2", "*/ y1 w h"],
      ["x2", "+- r 0 dx2"],
      ["dy2", "*/ x1 h w"],
      ["y2", "+- b 0 dy2"],
      ["cx1", "*/ x1 1 2"],
      ["cy1", "+/ y2 b 2"],
      ["cx2", "+/ x2 r 2"],
      ["cy2", "*/ y1 1 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  heart: {
    av: [],
    gd: [
      ["dx1", "*/ w 49 48"],
      ["dx2", "*/ w 10 48"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "+- t 0 hd3"],
      ["il", "*/ w 1 6"],
      ["ir", "*/ w 5 6"],
      ["ib", "*/ h 2 3"]
    ],
    paths: [{ commands: [
      [
        "M",
        "hc",
        "hd4"
      ],
      [
        "C",
        "x3",
        "y1",
        "x4",
        "hd4",
        "hc",
        "b"
      ],
      [
        "C",
        "x1",
        "hd4",
        "x2",
        "y1",
        "hc",
        "hd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "hd4",
      "ir",
      "ib"
    ]
  },
  heptagon: {
    av: [["hf", "val 102572"], ["vf", "val 105210"]],
    gd: [
      ["swd2", "*/ wd2 hf 100000"],
      ["shd2", "*/ hd2 vf 100000"],
      ["svc", "*/ vc  vf 100000"],
      ["dx1", "*/ swd2 97493 100000"],
      ["dx2", "*/ swd2 78183 100000"],
      ["dx3", "*/ swd2 43388 100000"],
      ["dy1", "*/ shd2 62349 100000"],
      ["dy2", "*/ shd2 22252 100000"],
      ["dy3", "*/ shd2 90097 100000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc dx3 0"],
      ["x5", "+- hc dx2 0"],
      ["x6", "+- hc dx1 0"],
      ["y1", "+- svc 0 dy1"],
      ["y2", "+- svc dy2 0"],
      ["y3", "+- svc dy3 0"],
      ["ib", "+- b 0 y1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x5",
        "y1"
      ],
      [
        "L",
        "x6",
        "y2"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      ["Z"]
    ] }],
    rect: [
      "x2",
      "y1",
      "x5",
      "ib"
    ]
  },
  hexagon: {
    av: [["adj", "val 25000"], ["vf", "val 115470"]],
    gd: [
      ["maxAdj", "*/ 50000 w ss"],
      ["a", "pin 0 adj maxAdj"],
      ["shd2", "*/ hd2 vf 100000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["dy1", "sin shd2 3600000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["q1", "*/ maxAdj -1 2"],
      ["q2", "+- a q1 0"],
      ["q3", "?: q2 4 2"],
      ["q4", "?: q2 3 2"],
      ["q5", "?: q2 q1 0"],
      ["q6", "+/ a q5 q1"],
      ["q7", "*/ q6 q4 -1"],
      ["q8", "+- q3 q7 0"],
      ["il", "*/ w q8 24"],
      ["it", "*/ h q8 24"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 it"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  homePlate: {
    av: [["adj", "val 50000"]],
    gd: [
      ["maxAdj", "*/ 100000 w ss"],
      ["a", "pin 0 adj maxAdj"],
      ["dx1", "*/ ss a 100000"],
      ["x1", "+- r 0 dx1"],
      ["ir", "+/ x1 r 2"],
      ["x2", "*/ x1 1 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "ir",
      "b"
    ]
  },
  horizontalScroll: {
    av: [["adj", "val 12500"]],
    gd: [
      ["a", "pin 0 adj 25000"],
      ["ch", "*/ ss a 100000"],
      ["ch2", "*/ ch 1 2"],
      ["ch4", "*/ ch 1 4"],
      ["y3", "+- ch ch2 0"],
      ["y4", "+- ch ch 0"],
      ["y6", "+- b 0 ch"],
      ["y7", "+- b 0 ch2"],
      ["y5", "+- y6 0 ch2"],
      ["x3", "+- r 0 ch"],
      ["x4", "+- r 0 ch2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "r",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          [
            "L",
            "x4",
            "ch2"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "0",
            "cd2"
          ],
          [
            "L",
            "x3",
            "ch"
          ],
          [
            "L",
            "ch2",
            "ch"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "3cd4",
            "-5400000"
          ],
          [
            "L",
            "l",
            "y7"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd2",
            "-10800000"
          ],
          [
            "L",
            "ch",
            "y6"
          ],
          [
            "L",
            "x4",
            "y6"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          ["Z"],
          [
            "M",
            "ch2",
            "y4"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "0",
            "-10800000"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "ch2",
            "y4"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "0",
            "-10800000"
          ],
          ["Z"],
          [
            "M",
            "x4",
            "ch"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-16200000"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd2",
            "-10800000"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "y3"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x3",
            "ch"
          ],
          [
            "L",
            "x3",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd2",
            "cd2"
          ],
          [
            "L",
            "r",
            "y5"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          [
            "L",
            "ch",
            "y6"
          ],
          [
            "L",
            "ch",
            "y7"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd2"
          ],
          ["Z"],
          [
            "M",
            "x3",
            "ch"
          ],
          [
            "L",
            "x4",
            "ch"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          [
            "M",
            "x4",
            "ch"
          ],
          [
            "L",
            "x4",
            "ch2"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "0",
            "cd2"
          ],
          [
            "M",
            "ch2",
            "y4"
          ],
          [
            "L",
            "ch2",
            "y3"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd2",
            "cd2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd2"
          ],
          [
            "M",
            "ch",
            "y3"
          ],
          [
            "L",
            "ch",
            "y6"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "ch",
      "ch",
      "x4",
      "y6"
    ]
  },
  irregularSeal1: {
    av: [],
    gd: [
      ["x5", "*/ w 4627 21600"],
      ["x12", "*/ w 8485 21600"],
      ["x21", "*/ w 16702 21600"],
      ["x24", "*/ w 14522 21600"],
      ["y3", "*/ h 6320 21600"],
      ["y6", "*/ h 8615 21600"],
      ["y9", "*/ h 13937 21600"],
      ["y18", "*/ h 13290 21600"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "10800",
          "5800"
        ],
        [
          "L",
          "14522",
          "0"
        ],
        [
          "L",
          "14155",
          "5325"
        ],
        [
          "L",
          "18380",
          "4457"
        ],
        [
          "L",
          "16702",
          "7315"
        ],
        [
          "L",
          "21097",
          "8137"
        ],
        [
          "L",
          "17607",
          "10475"
        ],
        [
          "L",
          "21600",
          "13290"
        ],
        [
          "L",
          "16837",
          "12942"
        ],
        [
          "L",
          "18145",
          "18095"
        ],
        [
          "L",
          "14020",
          "14457"
        ],
        [
          "L",
          "13247",
          "19737"
        ],
        [
          "L",
          "10532",
          "14935"
        ],
        [
          "L",
          "8485",
          "21600"
        ],
        [
          "L",
          "7715",
          "15627"
        ],
        [
          "L",
          "4762",
          "17617"
        ],
        [
          "L",
          "5667",
          "13937"
        ],
        [
          "L",
          "135",
          "14587"
        ],
        [
          "L",
          "3722",
          "11775"
        ],
        [
          "L",
          "0",
          "8615"
        ],
        [
          "L",
          "4627",
          "7617"
        ],
        [
          "L",
          "370",
          "2295"
        ],
        [
          "L",
          "7312",
          "6320"
        ],
        [
          "L",
          "8352",
          "2295"
        ],
        ["Z"]
      ],
      w: 21600,
      h: 21600
    }],
    rect: [
      "x5",
      "y3",
      "x21",
      "y9"
    ]
  },
  irregularSeal2: {
    av: [],
    gd: [
      ["x2", "*/ w 9722 21600"],
      ["x5", "*/ w 5372 21600"],
      ["x16", "*/ w 11612 21600"],
      ["x19", "*/ w 14640 21600"],
      ["y2", "*/ h 1887 21600"],
      ["y3", "*/ h 6382 21600"],
      ["y8", "*/ h 12877 21600"],
      ["y14", "*/ h 19712 21600"],
      ["y16", "*/ h 18842 21600"],
      ["y17", "*/ h 15935 21600"],
      ["y24", "*/ h 6645 21600"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "11462",
          "4342"
        ],
        [
          "L",
          "14790",
          "0"
        ],
        [
          "L",
          "14525",
          "5777"
        ],
        [
          "L",
          "18007",
          "3172"
        ],
        [
          "L",
          "16380",
          "6532"
        ],
        [
          "L",
          "21600",
          "6645"
        ],
        [
          "L",
          "16985",
          "9402"
        ],
        [
          "L",
          "18270",
          "11290"
        ],
        [
          "L",
          "16380",
          "12310"
        ],
        [
          "L",
          "18877",
          "15632"
        ],
        [
          "L",
          "14640",
          "14350"
        ],
        [
          "L",
          "14942",
          "17370"
        ],
        [
          "L",
          "12180",
          "15935"
        ],
        [
          "L",
          "11612",
          "18842"
        ],
        [
          "L",
          "9872",
          "17370"
        ],
        [
          "L",
          "8700",
          "19712"
        ],
        [
          "L",
          "7527",
          "18125"
        ],
        [
          "L",
          "4917",
          "21600"
        ],
        [
          "L",
          "4805",
          "18240"
        ],
        [
          "L",
          "1285",
          "17825"
        ],
        [
          "L",
          "3330",
          "15370"
        ],
        [
          "L",
          "0",
          "12877"
        ],
        [
          "L",
          "3935",
          "11592"
        ],
        [
          "L",
          "1172",
          "8270"
        ],
        [
          "L",
          "5372",
          "7817"
        ],
        [
          "L",
          "4502",
          "3625"
        ],
        [
          "L",
          "8550",
          "6382"
        ],
        [
          "L",
          "9722",
          "1887"
        ],
        ["Z"]
      ],
      w: 21600,
      h: 21600
    }],
    rect: [
      "x5",
      "y3",
      "x19",
      "y17"
    ]
  },
  leftArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 100000 w ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dx2", "*/ ss a2 100000"],
      ["x2", "+- l dx2 0"],
      ["dy1", "*/ h a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["dx1", "*/ y1 dx2 hd2"],
      ["x1", "+- x2  0 dx1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "r",
      "y2"
    ]
  },
  leftArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 64977"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 100000 w ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss w"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dy1", "*/ ss a2 100000"],
      ["dy2", "*/ ss a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y4", "+- vc dy1 0"],
      ["x1", "*/ ss a3 100000"],
      ["dx2", "*/ w a4 100000"],
      ["x2", "+- r 0 dx2"],
      ["x3", "+/ x2 r 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "x2",
      "t",
      "r",
      "b"
    ]
  },
  leftBrace: {
    av: [["adj1", "val 8333"], ["adj2", "val 50000"]],
    gd: [
      ["a2", "pin 0 adj2 100000"],
      ["q1", "+- 100000 0 a2"],
      ["q2", "min q1 a2"],
      ["q3", "*/ q2 1 2"],
      ["maxAdj1", "*/ q3 h ss"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["y1", "*/ ss a1 100000"],
      ["y3", "*/ h a2 100000"],
      ["y4", "+- y3 y1 0"],
      ["dx1", "cos wd2 2700000"],
      ["dy1", "sin y1 2700000"],
      ["il", "+- r 0 dx1"],
      ["it", "+- y1 0 dy1"],
      ["ib", "+- b dy1 y1"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "r",
          "b"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "hc",
          "y4"
        ],
        [
          "A",
          "wd2",
          "y1",
          "0",
          "-5400000"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd4",
          "-5400000"
        ],
        [
          "L",
          "hc",
          "y1"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd2",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "r",
          "b"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "hc",
          "y4"
        ],
        [
          "A",
          "wd2",
          "y1",
          "0",
          "-5400000"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd4",
          "-5400000"
        ],
        [
          "L",
          "hc",
          "y1"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd2",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "il",
      "it",
      "r",
      "ib"
    ]
  },
  leftBracket: {
    av: [["adj", "val 8333"]],
    gd: [
      ["maxAdj", "*/ 50000 h ss"],
      ["a", "pin 0 adj maxAdj"],
      ["y1", "*/ ss a 100000"],
      ["y2", "+- b 0 y1"],
      ["dx1", "cos w 2700000"],
      ["dy1", "sin y1 2700000"],
      ["il", "+- r 0 dx1"],
      ["it", "+- y1 0 dy1"],
      ["ib", "+- b dy1 y1"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "r",
          "b"
        ],
        [
          "A",
          "w",
          "y1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "l",
          "y1"
        ],
        [
          "A",
          "w",
          "y1",
          "cd2",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "r",
          "b"
        ],
        [
          "A",
          "w",
          "y1",
          "cd4",
          "cd4"
        ],
        [
          "L",
          "l",
          "y1"
        ],
        [
          "A",
          "w",
          "y1",
          "cd2",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "il",
      "it",
      "r",
      "ib"
    ]
  },
  leftCircularArrow: {
    av: [
      ["adj1", "val 12500"],
      ["adj2", "val -1142319"],
      ["adj3", "val 1142319"],
      ["adj4", "val 10800000"],
      ["adj5", "val 12500"]
    ],
    gd: [
      ["a5", "pin 0 adj5 25000"],
      ["maxAdj1", "*/ a5 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["enAng", "pin 1 adj3 21599999"],
      ["stAng", "pin 0 adj4 21599999"],
      ["th", "*/ ss a1 100000"],
      ["thh", "*/ ss a5 100000"],
      ["th2", "*/ th 1 2"],
      ["rw1", "+- wd2 th2 thh"],
      ["rh1", "+- hd2 th2 thh"],
      ["rw2", "+- rw1 0 th"],
      ["rh2", "+- rh1 0 th"],
      ["rw3", "+- rw2 th2 0"],
      ["rh3", "+- rh2 th2 0"],
      ["wtH", "sin rw3 enAng"],
      ["htH", "cos rh3 enAng"],
      ["dxH", "cat2 rw3 htH wtH"],
      ["dyH", "sat2 rh3 htH wtH"],
      ["xH", "+- hc dxH 0"],
      ["yH", "+- vc dyH 0"],
      ["rI", "min rw2 rh2"],
      ["u1", "*/ dxH dxH 1"],
      ["u2", "*/ dyH dyH 1"],
      ["u3", "*/ rI rI 1"],
      ["u4", "+- u1 0 u3"],
      ["u5", "+- u2 0 u3"],
      ["u6", "*/ u4 u5 u1"],
      ["u7", "*/ u6 1 u2"],
      ["u8", "+- 1 0 u7"],
      ["u9", "sqrt u8"],
      ["u10", "*/ u4 1 dxH"],
      ["u11", "*/ u10 1 dyH"],
      ["u12", "+/ 1 u9 u11"],
      ["u13", "at2 1 u12"],
      ["u14", "+- u13 21600000 0"],
      ["u15", "?: u13 u13 u14"],
      ["u16", "+- u15 0 enAng"],
      ["u17", "+- u16 21600000 0"],
      ["u18", "?: u16 u16 u17"],
      ["u19", "+- u18 0 cd2"],
      ["u20", "+- u18 0 21600000"],
      ["u21", "?: u19 u20 u18"],
      ["u22", "abs u21"],
      ["minAng", "*/ u22 -1 1"],
      ["u23", "abs adj2"],
      ["a2", "*/ u23 -1 1"],
      ["aAng", "pin minAng a2 0"],
      ["ptAng", "+- enAng aAng 0"],
      ["wtA", "sin rw3 ptAng"],
      ["htA", "cos rh3 ptAng"],
      ["dxA", "cat2 rw3 htA wtA"],
      ["dyA", "sat2 rh3 htA wtA"],
      ["xA", "+- hc dxA 0"],
      ["yA", "+- vc dyA 0"],
      ["wtE", "sin rw1 stAng"],
      ["htE", "cos rh1 stAng"],
      ["dxE", "cat2 rw1 htE wtE"],
      ["dyE", "sat2 rh1 htE wtE"],
      ["xE", "+- hc dxE 0"],
      ["yE", "+- vc dyE 0"],
      ["wtD", "sin rw2 stAng"],
      ["htD", "cos rh2 stAng"],
      ["dxD", "cat2 rw2 htD wtD"],
      ["dyD", "sat2 rh2 htD wtD"],
      ["xD", "+- hc dxD 0"],
      ["yD", "+- vc dyD 0"],
      ["dxG", "cos thh ptAng"],
      ["dyG", "sin thh ptAng"],
      ["xG", "+- xH dxG 0"],
      ["yG", "+- yH dyG 0"],
      ["dxB", "cos thh ptAng"],
      ["dyB", "sin thh ptAng"],
      ["xB", "+- xH 0 dxB 0"],
      ["yB", "+- yH 0 dyB 0"],
      ["sx1", "+- xB 0 hc"],
      ["sy1", "+- yB 0 vc"],
      ["sx2", "+- xG 0 hc"],
      ["sy2", "+- yG 0 vc"],
      ["rO", "min rw1 rh1"],
      ["x1O", "*/ sx1 rO rw1"],
      ["y1O", "*/ sy1 rO rh1"],
      ["x2O", "*/ sx2 rO rw1"],
      ["y2O", "*/ sy2 rO rh1"],
      ["dxO", "+- x2O 0 x1O"],
      ["dyO", "+- y2O 0 y1O"],
      ["dO", "mod dxO dyO 0"],
      ["q1", "*/ x1O y2O 1"],
      ["q2", "*/ x2O y1O 1"],
      ["DO", "+- q1 0 q2"],
      ["q3", "*/ rO rO 1"],
      ["q4", "*/ dO dO 1"],
      ["q5", "*/ q3 q4 1"],
      ["q6", "*/ DO DO 1"],
      ["q7", "+- q5 0 q6"],
      ["q8", "max q7 0"],
      ["sdelO", "sqrt q8"],
      ["ndyO", "*/ dyO -1 1"],
      ["sdyO", "?: ndyO -1 1"],
      ["q9", "*/ sdyO dxO 1"],
      ["q10", "*/ q9 sdelO 1"],
      ["q11", "*/ DO dyO 1"],
      ["dxF1", "+/ q11 q10 q4"],
      ["q12", "+- q11 0 q10"],
      ["dxF2", "*/ q12 1 q4"],
      ["adyO", "abs dyO"],
      ["q13", "*/ adyO sdelO 1"],
      ["q14", "*/ DO dxO -1"],
      ["dyF1", "+/ q14 q13 q4"],
      ["q15", "+- q14 0 q13"],
      ["dyF2", "*/ q15 1 q4"],
      ["q16", "+- x2O 0 dxF1"],
      ["q17", "+- x2O 0 dxF2"],
      ["q18", "+- y2O 0 dyF1"],
      ["q19", "+- y2O 0 dyF2"],
      ["q20", "mod q16 q18 0"],
      ["q21", "mod q17 q19 0"],
      ["q22", "+- q21 0 q20"],
      ["dxF", "?: q22 dxF1 dxF2"],
      ["dyF", "?: q22 dyF1 dyF2"],
      ["sdxF", "*/ dxF rw1 rO"],
      ["sdyF", "*/ dyF rh1 rO"],
      ["xF", "+- hc sdxF 0"],
      ["yF", "+- vc sdyF 0"],
      ["x1I", "*/ sx1 rI rw2"],
      ["y1I", "*/ sy1 rI rh2"],
      ["x2I", "*/ sx2 rI rw2"],
      ["y2I", "*/ sy2 rI rh2"],
      ["dxI", "+- x2I 0 x1I"],
      ["dyI", "+- y2I 0 y1I"],
      ["dI", "mod dxI dyI 0"],
      ["v1", "*/ x1I y2I 1"],
      ["v2", "*/ x2I y1I 1"],
      ["DI", "+- v1 0 v2"],
      ["v3", "*/ rI rI 1"],
      ["v4", "*/ dI dI 1"],
      ["v5", "*/ v3 v4 1"],
      ["v6", "*/ DI DI 1"],
      ["v7", "+- v5 0 v6"],
      ["v8", "max v7 0"],
      ["sdelI", "sqrt v8"],
      ["v9", "*/ sdyO dxI 1"],
      ["v10", "*/ v9 sdelI 1"],
      ["v11", "*/ DI dyI 1"],
      ["dxC1", "+/ v11 v10 v4"],
      ["v12", "+- v11 0 v10"],
      ["dxC2", "*/ v12 1 v4"],
      ["adyI", "abs dyI"],
      ["v13", "*/ adyI sdelI 1"],
      ["v14", "*/ DI dxI -1"],
      ["dyC1", "+/ v14 v13 v4"],
      ["v15", "+- v14 0 v13"],
      ["dyC2", "*/ v15 1 v4"],
      ["v16", "+- x1I 0 dxC1"],
      ["v17", "+- x1I 0 dxC2"],
      ["v18", "+- y1I 0 dyC1"],
      ["v19", "+- y1I 0 dyC2"],
      ["v20", "mod v16 v18 0"],
      ["v21", "mod v17 v19 0"],
      ["v22", "+- v21 0 v20"],
      ["dxC", "?: v22 dxC1 dxC2"],
      ["dyC", "?: v22 dyC1 dyC2"],
      ["sdxC", "*/ dxC rw2 rI"],
      ["sdyC", "*/ dyC rh2 rI"],
      ["xC", "+- hc sdxC 0"],
      ["yC", "+- vc sdyC 0"],
      ["ist0", "at2 sdxC sdyC"],
      ["ist1", "+- ist0 21600000 0"],
      ["istAng0", "?: ist0 ist0 ist1"],
      ["isw1", "+- stAng 0 istAng0"],
      ["isw2", "+- isw1 21600000 0"],
      ["iswAng0", "?: isw1 isw1 isw2"],
      ["istAng", "+- istAng0 iswAng0 0"],
      ["iswAng", "+- 0 0 iswAng0"],
      ["p1", "+- xF 0 xC"],
      ["p2", "+- yF 0 yC"],
      ["p3", "mod p1 p2 0"],
      ["p4", "*/ p3 1 2"],
      ["p5", "+- p4 0 thh"],
      ["xGp", "?: p5 xF xG"],
      ["yGp", "?: p5 yF yG"],
      ["xBp", "?: p5 xC xB"],
      ["yBp", "?: p5 yC yB"],
      ["en0", "at2 sdxF sdyF"],
      ["en1", "+- en0 21600000 0"],
      ["en2", "?: en0 en0 en1"],
      ["sw0", "+- en2 0 stAng"],
      ["sw1", "+- sw0 0 21600000"],
      ["swAng", "?: sw0 sw1 sw0"],
      ["stAng0", "+- stAng swAng 0"],
      ["swAng0", "+- 0 0 swAng"],
      ["wtI", "sin rw3 stAng"],
      ["htI", "cos rh3 stAng"],
      ["dxI", "cat2 rw3 htI wtI"],
      ["dyI", "sat2 rh3 htI wtI"],
      ["xI", "+- hc dxI 0"],
      ["yI", "+- vc dyI 0"],
      ["aI", "+- stAng cd4 0"],
      ["aA", "+- ptAng 0 cd4"],
      ["aB", "+- ptAng cd2 0"],
      ["idx", "cos rw1 2700000"],
      ["idy", "sin rh1 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xE",
        "yE"
      ],
      [
        "L",
        "xD",
        "yD"
      ],
      [
        "A",
        "rw2",
        "rh2",
        "istAng",
        "iswAng"
      ],
      [
        "L",
        "xBp",
        "yBp"
      ],
      [
        "L",
        "xA",
        "yA"
      ],
      [
        "L",
        "xGp",
        "yGp"
      ],
      [
        "L",
        "xF",
        "yF"
      ],
      [
        "A",
        "rw1",
        "rh1",
        "stAng0",
        "swAng0"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  leftRightArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["x2", "*/ ss a2 100000"],
      ["x3", "+- r 0 x2"],
      ["dy", "*/ h a1 200000"],
      ["y1", "+- vc 0 dy"],
      ["y2", "+- vc dy 0"],
      ["dx1", "*/ y1 x2 hd2"],
      ["x1", "+- x2 0 dx1"],
      ["x4", "+- x3 dx1 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x3",
        "b"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x4",
      "y2"
    ]
  },
  leftRightArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 48123"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 50000 w ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss wd2"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dy1", "*/ ss a2 100000"],
      ["dy2", "*/ ss a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y4", "+- vc dy1 0"],
      ["x1", "*/ ss a3 100000"],
      ["x4", "+- r 0 x1"],
      ["dx2", "*/ w a4 200000"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "b"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "x2",
      "t",
      "x3",
      "b"
    ]
  },
  leftRightCircularArrow: {
    av: [
      ["adj1", "val 12500"],
      ["adj2", "val 1142319"],
      ["adj3", "val 20457681"],
      ["adj4", "val 11942319"],
      ["adj5", "val 12500"]
    ],
    gd: [
      ["a5", "pin 0 adj5 25000"],
      ["maxAdj1", "*/ a5 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["enAng", "pin 1 adj3 21599999"],
      ["stAng", "pin 0 adj4 21599999"],
      ["th", "*/ ss a1 100000"],
      ["thh", "*/ ss a5 100000"],
      ["th2", "*/ th 1 2"],
      ["rw1", "+- wd2 th2 thh"],
      ["rh1", "+- hd2 th2 thh"],
      ["rw2", "+- rw1 0 th"],
      ["rh2", "+- rh1 0 th"],
      ["rw3", "+- rw2 th2 0"],
      ["rh3", "+- rh2 th2 0"],
      ["wtH", "sin rw3 enAng"],
      ["htH", "cos rh3 enAng"],
      ["dxH", "cat2 rw3 htH wtH"],
      ["dyH", "sat2 rh3 htH wtH"],
      ["xH", "+- hc dxH 0"],
      ["yH", "+- vc dyH 0"],
      ["rI", "min rw2 rh2"],
      ["u1", "*/ dxH dxH 1"],
      ["u2", "*/ dyH dyH 1"],
      ["u3", "*/ rI rI 1"],
      ["u4", "+- u1 0 u3"],
      ["u5", "+- u2 0 u3"],
      ["u6", "*/ u4 u5 u1"],
      ["u7", "*/ u6 1 u2"],
      ["u8", "+- 1 0 u7"],
      ["u9", "sqrt u8"],
      ["u10", "*/ u4 1 dxH"],
      ["u11", "*/ u10 1 dyH"],
      ["u12", "+/ 1 u9 u11"],
      ["u13", "at2 1 u12"],
      ["u14", "+- u13 21600000 0"],
      ["u15", "?: u13 u13 u14"],
      ["u16", "+- u15 0 enAng"],
      ["u17", "+- u16 21600000 0"],
      ["u18", "?: u16 u16 u17"],
      ["u19", "+- u18 0 cd2"],
      ["u20", "+- u18 0 21600000"],
      ["u21", "?: u19 u20 u18"],
      ["maxAng", "abs u21"],
      ["aAng", "pin 0 adj2 maxAng"],
      ["ptAng", "+- enAng aAng 0"],
      ["wtA", "sin rw3 ptAng"],
      ["htA", "cos rh3 ptAng"],
      ["dxA", "cat2 rw3 htA wtA"],
      ["dyA", "sat2 rh3 htA wtA"],
      ["xA", "+- hc dxA 0"],
      ["yA", "+- vc dyA 0"],
      ["dxG", "cos thh ptAng"],
      ["dyG", "sin thh ptAng"],
      ["xG", "+- xH dxG 0"],
      ["yG", "+- yH dyG 0"],
      ["dxB", "cos thh ptAng"],
      ["dyB", "sin thh ptAng"],
      ["xB", "+- xH 0 dxB 0"],
      ["yB", "+- yH 0 dyB 0"],
      ["sx1", "+- xB 0 hc"],
      ["sy1", "+- yB 0 vc"],
      ["sx2", "+- xG 0 hc"],
      ["sy2", "+- yG 0 vc"],
      ["rO", "min rw1 rh1"],
      ["x1O", "*/ sx1 rO rw1"],
      ["y1O", "*/ sy1 rO rh1"],
      ["x2O", "*/ sx2 rO rw1"],
      ["y2O", "*/ sy2 rO rh1"],
      ["dxO", "+- x2O 0 x1O"],
      ["dyO", "+- y2O 0 y1O"],
      ["dO", "mod dxO dyO 0"],
      ["q1", "*/ x1O y2O 1"],
      ["q2", "*/ x2O y1O 1"],
      ["DO", "+- q1 0 q2"],
      ["q3", "*/ rO rO 1"],
      ["q4", "*/ dO dO 1"],
      ["q5", "*/ q3 q4 1"],
      ["q6", "*/ DO DO 1"],
      ["q7", "+- q5 0 q6"],
      ["q8", "max q7 0"],
      ["sdelO", "sqrt q8"],
      ["ndyO", "*/ dyO -1 1"],
      ["sdyO", "?: ndyO -1 1"],
      ["q9", "*/ sdyO dxO 1"],
      ["q10", "*/ q9 sdelO 1"],
      ["q11", "*/ DO dyO 1"],
      ["dxF1", "+/ q11 q10 q4"],
      ["q12", "+- q11 0 q10"],
      ["dxF2", "*/ q12 1 q4"],
      ["adyO", "abs dyO"],
      ["q13", "*/ adyO sdelO 1"],
      ["q14", "*/ DO dxO -1"],
      ["dyF1", "+/ q14 q13 q4"],
      ["q15", "+- q14 0 q13"],
      ["dyF2", "*/ q15 1 q4"],
      ["q16", "+- x2O 0 dxF1"],
      ["q17", "+- x2O 0 dxF2"],
      ["q18", "+- y2O 0 dyF1"],
      ["q19", "+- y2O 0 dyF2"],
      ["q20", "mod q16 q18 0"],
      ["q21", "mod q17 q19 0"],
      ["q22", "+- q21 0 q20"],
      ["dxF", "?: q22 dxF1 dxF2"],
      ["dyF", "?: q22 dyF1 dyF2"],
      ["sdxF", "*/ dxF rw1 rO"],
      ["sdyF", "*/ dyF rh1 rO"],
      ["xF", "+- hc sdxF 0"],
      ["yF", "+- vc sdyF 0"],
      ["x1I", "*/ sx1 rI rw2"],
      ["y1I", "*/ sy1 rI rh2"],
      ["x2I", "*/ sx2 rI rw2"],
      ["y2I", "*/ sy2 rI rh2"],
      ["dxI", "+- x2I 0 x1I"],
      ["dyI", "+- y2I 0 y1I"],
      ["dI", "mod dxI dyI 0"],
      ["v1", "*/ x1I y2I 1"],
      ["v2", "*/ x2I y1I 1"],
      ["DI", "+- v1 0 v2"],
      ["v3", "*/ rI rI 1"],
      ["v4", "*/ dI dI 1"],
      ["v5", "*/ v3 v4 1"],
      ["v6", "*/ DI DI 1"],
      ["v7", "+- v5 0 v6"],
      ["v8", "max v7 0"],
      ["sdelI", "sqrt v8"],
      ["v9", "*/ sdyO dxI 1"],
      ["v10", "*/ v9 sdelI 1"],
      ["v11", "*/ DI dyI 1"],
      ["dxC1", "+/ v11 v10 v4"],
      ["v12", "+- v11 0 v10"],
      ["dxC2", "*/ v12 1 v4"],
      ["adyI", "abs dyI"],
      ["v13", "*/ adyI sdelI 1"],
      ["v14", "*/ DI dxI -1"],
      ["dyC1", "+/ v14 v13 v4"],
      ["v15", "+- v14 0 v13"],
      ["dyC2", "*/ v15 1 v4"],
      ["v16", "+- x1I 0 dxC1"],
      ["v17", "+- x1I 0 dxC2"],
      ["v18", "+- y1I 0 dyC1"],
      ["v19", "+- y1I 0 dyC2"],
      ["v20", "mod v16 v18 0"],
      ["v21", "mod v17 v19 0"],
      ["v22", "+- v21 0 v20"],
      ["dxC", "?: v22 dxC1 dxC2"],
      ["dyC", "?: v22 dyC1 dyC2"],
      ["sdxC", "*/ dxC rw2 rI"],
      ["sdyC", "*/ dyC rh2 rI"],
      ["xC", "+- hc sdxC 0"],
      ["yC", "+- vc sdyC 0"],
      ["wtI", "sin rw3 stAng"],
      ["htI", "cos rh3 stAng"],
      ["dxI", "cat2 rw3 htI wtI"],
      ["dyI", "sat2 rh3 htI wtI"],
      ["xI", "+- hc dxI 0"],
      ["yI", "+- vc dyI 0"],
      ["lptAng", "+- stAng 0 aAng"],
      ["wtL", "sin rw3 lptAng"],
      ["htL", "cos rh3 lptAng"],
      ["dxL", "cat2 rw3 htL wtL"],
      ["dyL", "sat2 rh3 htL wtL"],
      ["xL", "+- hc dxL 0"],
      ["yL", "+- vc dyL 0"],
      ["dxK", "cos thh lptAng"],
      ["dyK", "sin thh lptAng"],
      ["xK", "+- xI dxK 0"],
      ["yK", "+- yI dyK 0"],
      ["dxJ", "cos thh lptAng"],
      ["dyJ", "sin thh lptAng"],
      ["xJ", "+- xI 0 dxJ 0"],
      ["yJ", "+- yI 0 dyJ 0"],
      ["p1", "+- xF 0 xC"],
      ["p2", "+- yF 0 yC"],
      ["p3", "mod p1 p2 0"],
      ["p4", "*/ p3 1 2"],
      ["p5", "+- p4 0 thh"],
      ["xGp", "?: p5 xF xG"],
      ["yGp", "?: p5 yF yG"],
      ["xBp", "?: p5 xC xB"],
      ["yBp", "?: p5 yC yB"],
      ["en0", "at2 sdxF sdyF"],
      ["en1", "+- en0 21600000 0"],
      ["en2", "?: en0 en0 en1"],
      ["od0", "+- en2 0 enAng"],
      ["od1", "+- od0 21600000 0"],
      ["od2", "?: od0 od0 od1"],
      ["st0", "+- stAng 0 od2"],
      ["st1", "+- st0 21600000 0"],
      ["st2", "?: st0 st0 st1"],
      ["sw0", "+- en2 0 st2"],
      ["sw1", "+- sw0 21600000 0"],
      ["swAng", "?: sw0 sw0 sw1"],
      ["ist0", "at2 sdxC sdyC"],
      ["ist1", "+- ist0 21600000 0"],
      ["istAng", "?: ist0 ist0 ist1"],
      ["id0", "+- istAng 0 enAng"],
      ["id1", "+- id0 0 21600000"],
      ["id2", "?: id0 id1 id0"],
      ["ien0", "+- stAng 0 id2"],
      ["ien1", "+- ien0 0 21600000"],
      ["ien2", "?: ien1 ien1 ien0"],
      ["isw1", "+- ien2 0 istAng"],
      ["isw2", "+- isw1 0 21600000"],
      ["iswAng", "?: isw1 isw2 isw1"],
      ["wtE", "sin rw1 st2"],
      ["htE", "cos rh1 st2"],
      ["dxE", "cat2 rw1 htE wtE"],
      ["dyE", "sat2 rh1 htE wtE"],
      ["xE", "+- hc dxE 0"],
      ["yE", "+- vc dyE 0"],
      ["wtD", "sin rw2 ien2"],
      ["htD", "cos rh2 ien2"],
      ["dxD", "cat2 rw2 htD wtD"],
      ["dyD", "sat2 rh2 htD wtD"],
      ["xD", "+- hc dxD 0"],
      ["yD", "+- vc dyD 0"],
      ["xKp", "?: p5 xE xK"],
      ["yKp", "?: p5 yE yK"],
      ["xJp", "?: p5 xD xJ"],
      ["yJp", "?: p5 yD yJ"],
      ["aL", "+- lptAng 0 cd4"],
      ["aA", "+- ptAng cd4 0"],
      ["aB", "+- ptAng cd2 0"],
      ["aJ", "+- lptAng cd2 0"],
      ["idx", "cos rw1 2700000"],
      ["idy", "sin rh1 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xL",
        "yL"
      ],
      [
        "L",
        "xKp",
        "yKp"
      ],
      [
        "L",
        "xE",
        "yE"
      ],
      [
        "A",
        "rw1",
        "rh1",
        "st2",
        "swAng"
      ],
      [
        "L",
        "xGp",
        "yGp"
      ],
      [
        "L",
        "xA",
        "yA"
      ],
      [
        "L",
        "xBp",
        "yBp"
      ],
      [
        "L",
        "xC",
        "yC"
      ],
      [
        "A",
        "rw2",
        "rh2",
        "istAng",
        "iswAng"
      ],
      [
        "L",
        "xJp",
        "yJp"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  leftRightRibbon: {
    av: [
      ["adj1", "val 50000"],
      ["adj2", "val 50000"],
      ["adj3", "val 16667"]
    ],
    gd: [
      ["a3", "pin 0 adj3 33333"],
      ["maxAdj1", "+- 100000 0 a3"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["w1", "+- wd2 0 wd32"],
      ["maxAdj2", "*/ 100000 w1 ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["x1", "*/ ss a2 100000"],
      ["x4", "+- r 0 x1"],
      ["dy1", "*/ h a1 200000"],
      ["dy2", "*/ h a3 -200000"],
      ["ly1", "+- vc dy2 dy1"],
      ["ry4", "+- vc dy1 dy2"],
      ["ly2", "+- ly1 dy1 0"],
      ["ry3", "+- b 0 ly2"],
      ["ly4", "*/ ly2 2 1"],
      ["ry1", "+- b 0 ly4"],
      ["ly3", "+- ly4 0 ly1"],
      ["ry2", "+- b 0 ly3"],
      ["hR", "*/ a3 ss 400000"],
      ["x2", "+- hc 0 wd32"],
      ["x3", "+- hc wd32 0"],
      ["y1", "+- ly1 hR 0"],
      ["y2", "+- ry2 0 hR"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "ly2"
          ],
          [
            "L",
            "x1",
            "t"
          ],
          [
            "L",
            "x1",
            "ly1"
          ],
          [
            "L",
            "hc",
            "ly1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x4",
            "ry2"
          ],
          [
            "L",
            "x4",
            "ry1"
          ],
          [
            "L",
            "r",
            "ry3"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          [
            "L",
            "x4",
            "ry4"
          ],
          [
            "L",
            "hc",
            "ry4"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "x2",
            "ly3"
          ],
          [
            "L",
            "x1",
            "ly3"
          ],
          [
            "L",
            "x1",
            "ly4"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "cd4"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x3",
            "ry2"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "ly2"
          ],
          [
            "L",
            "x1",
            "t"
          ],
          [
            "L",
            "x1",
            "ly1"
          ],
          [
            "L",
            "hc",
            "ly1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x4",
            "ry2"
          ],
          [
            "L",
            "x4",
            "ry1"
          ],
          [
            "L",
            "r",
            "ry3"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          [
            "L",
            "x4",
            "ry4"
          ],
          [
            "L",
            "hc",
            "ry4"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "x2",
            "ly3"
          ],
          [
            "L",
            "x1",
            "ly3"
          ],
          [
            "L",
            "x1",
            "ly4"
          ],
          ["Z"],
          [
            "M",
            "x3",
            "y1"
          ],
          [
            "L",
            "x3",
            "ry2"
          ],
          [
            "M",
            "x2",
            "y2"
          ],
          [
            "L",
            "x2",
            "ly3"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x1",
      "ly1",
      "x4",
      "ry4"
    ]
  },
  leftRightUpArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["a2", "pin 0 adj2 50000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["q1", "+- 100000 0 maxAdj1"],
      ["maxAdj3", "*/ q1 1 2"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["x1", "*/ ss a3 100000"],
      ["dx2", "*/ ss a2 100000"],
      ["x2", "+- hc 0 dx2"],
      ["x5", "+- hc dx2 0"],
      ["dx3", "*/ ss a1 200000"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc dx3 0"],
      ["x6", "+- r 0 x1"],
      ["dy2", "*/ ss a2 50000"],
      ["y2", "+- b 0 dy2"],
      ["y4", "+- b 0 dx2"],
      ["y3", "+- y4 0 dx3"],
      ["y5", "+- y4 dx3 0"],
      ["il", "*/ dx3 x1 dx2"],
      ["ir", "+- r 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y4"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "x1"
      ],
      [
        "L",
        "x2",
        "x1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x5",
        "x1"
      ],
      [
        "L",
        "x4",
        "x1"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x6",
        "y3"
      ],
      [
        "L",
        "x6",
        "y2"
      ],
      [
        "L",
        "r",
        "y4"
      ],
      [
        "L",
        "x6",
        "b"
      ],
      [
        "L",
        "x6",
        "y5"
      ],
      [
        "L",
        "x1",
        "y5"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "y3",
      "ir",
      "y5"
    ]
  },
  leftUpArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"]
    ],
    gd: [
      ["a2", "pin 0 adj2 50000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "+- 100000 0 maxAdj1"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["x1", "*/ ss a3 100000"],
      ["dx2", "*/ ss a2 50000"],
      ["x2", "+- r 0 dx2"],
      ["y2", "+- b 0 dx2"],
      ["dx4", "*/ ss a2 100000"],
      ["x4", "+- r 0 dx4"],
      ["y4", "+- b 0 dx4"],
      ["dx3", "*/ ss a1 200000"],
      ["x3", "+- x4 0 dx3"],
      ["x5", "+- x4 dx3 0"],
      ["y3", "+- y4 0 dx3"],
      ["y5", "+- y4 dx3 0"],
      ["il", "*/ dx3 x1 dx4"],
      ["cx1", "+/ x1 x5 2"],
      ["cy1", "+/ x1 y5 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y4"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "x1"
      ],
      [
        "L",
        "x2",
        "x1"
      ],
      [
        "L",
        "x4",
        "t"
      ],
      [
        "L",
        "r",
        "x1"
      ],
      [
        "L",
        "x5",
        "x1"
      ],
      [
        "L",
        "x5",
        "y5"
      ],
      [
        "L",
        "x1",
        "y5"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "y3",
      "x4",
      "y5"
    ]
  },
  lightningBolt: {
    av: [],
    gd: [
      ["x1", "*/ w 5022 21600"],
      ["x3", "*/ w 8472 21600"],
      ["x4", "*/ w 8757 21600"],
      ["x5", "*/ w 10012 21600"],
      ["x8", "*/ w 12860 21600"],
      ["x9", "*/ w 13917 21600"],
      ["x11", "*/ w 16577 21600"],
      ["y1", "*/ h 3890 21600"],
      ["y2", "*/ h 6080 21600"],
      ["y4", "*/ h 7437 21600"],
      ["y6", "*/ h 9705 21600"],
      ["y7", "*/ h 12007 21600"],
      ["y10", "*/ h 14277 21600"],
      ["y11", "*/ h 14915 21600"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "8472",
          "0"
        ],
        [
          "L",
          "12860",
          "6080"
        ],
        [
          "L",
          "11050",
          "6797"
        ],
        [
          "L",
          "16577",
          "12007"
        ],
        [
          "L",
          "14767",
          "12877"
        ],
        [
          "L",
          "21600",
          "21600"
        ],
        [
          "L",
          "10012",
          "14915"
        ],
        [
          "L",
          "12222",
          "13987"
        ],
        [
          "L",
          "5022",
          "9705"
        ],
        [
          "L",
          "7602",
          "8382"
        ],
        [
          "L",
          "0",
          "3890"
        ],
        ["Z"]
      ],
      w: 21600,
      h: 21600
    }],
    rect: [
      "x4",
      "y4",
      "x9",
      "y10"
    ]
  },
  line: {
    av: [],
    gd: [],
    paths: [{ commands: [[
      "M",
      "l",
      "t"
    ], [
      "L",
      "r",
      "b"
    ]] }]
  },
  lineInv: {
    av: [],
    gd: [],
    paths: [{ commands: [[
      "M",
      "l",
      "b"
    ], [
      "L",
      "r",
      "t"
    ]] }]
  },
  mathDivide: {
    av: [
      ["adj1", "val 23520"],
      ["adj2", "val 5880"],
      ["adj3", "val 11760"]
    ],
    gd: [
      ["a1", "pin 1000 adj1 36745"],
      ["ma1", "+- 0 0 a1"],
      ["ma3h", "+/ 73490 ma1 4"],
      ["ma3w", "*/ 36745 w h"],
      ["maxAdj3", "min ma3h ma3w"],
      ["a3", "pin 1000 adj3 maxAdj3"],
      ["m4a3", "*/ -4 a3 1"],
      ["maxAdj2", "+- 73490 m4a3 a1"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dy1", "*/ h a1 200000"],
      ["yg", "*/ h a2 100000"],
      ["rad", "*/ h a3 100000"],
      ["dx1", "*/ w 73490 200000"],
      ["y3", "+- vc 0 dy1"],
      ["y4", "+- vc dy1 0"],
      ["a", "+- yg rad 0"],
      ["y2", "+- y3 0 a"],
      ["y1", "+- y2 0 rad"],
      ["y5", "+- b 0 y1"],
      ["x1", "+- hc 0 dx1"],
      ["x3", "+- hc dx1 0"],
      ["x2", "+- hc 0 rad"]
    ],
    paths: [{ commands: [
      [
        "M",
        "hc",
        "y1"
      ],
      [
        "A",
        "rad",
        "rad",
        "3cd4",
        "21600000"
      ],
      ["Z"],
      [
        "M",
        "hc",
        "y5"
      ],
      [
        "A",
        "rad",
        "rad",
        "cd4",
        "21600000"
      ],
      ["Z"],
      [
        "M",
        "x1",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y3",
      "x3",
      "y4"
    ]
  },
  mathEqual: {
    av: [["adj1", "val 23520"], ["adj2", "val 11760"]],
    gd: [
      ["a1", "pin 0 adj1 36745"],
      ["2a1", "*/ a1 2 1"],
      ["mAdj2", "+- 100000 0 2a1"],
      ["a2", "pin 0 adj2 mAdj2"],
      ["dy1", "*/ h a1 100000"],
      ["dy2", "*/ h a2 200000"],
      ["dx1", "*/ w 73490 200000"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y1", "+- y2 0 dy1"],
      ["y4", "+- y3 dy1 0"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["yC1", "+/ y1 y2 2"],
      ["yC2", "+/ y3 y4 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"],
      [
        "M",
        "x1",
        "y3"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x2",
      "y4"
    ]
  },
  mathMinus: {
    av: [["adj1", "val 23520"]],
    gd: [
      ["a1", "pin 0 adj1 100000"],
      ["dy1", "*/ h a1 200000"],
      ["dx1", "*/ w 73490 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x2",
      "y2"
    ]
  },
  mathMultiply: {
    av: [["adj1", "val 23520"]],
    gd: [
      ["a1", "pin 0 adj1 51965"],
      ["th", "*/ ss a1 100000"],
      ["a", "at2 w h"],
      ["sa", "sin 1 a"],
      ["ca", "cos 1 a"],
      ["ta", "tan 1 a"],
      ["dl", "mod w h 0"],
      ["rw", "*/ dl 51965 100000"],
      ["lM", "+- dl 0 rw"],
      ["xM", "*/ ca lM 2"],
      ["yM", "*/ sa lM 2"],
      ["dxAM", "*/ sa th 2"],
      ["dyAM", "*/ ca th 2"],
      ["xA", "+- xM 0 dxAM"],
      ["yA", "+- yM dyAM 0"],
      ["xB", "+- xM dxAM 0"],
      ["yB", "+- yM 0 dyAM"],
      ["xBC", "+- hc 0 xB"],
      ["yBC", "*/ xBC ta 1"],
      ["yC", "+- yBC yB 0"],
      ["xD", "+- r 0 xB"],
      ["xE", "+- r 0 xA"],
      ["yFE", "+- vc 0 yA"],
      ["xFE", "*/ yFE 1 ta"],
      ["xF", "+- xE 0 xFE"],
      ["xL", "+- xA xFE 0"],
      ["yG", "+- b 0 yA"],
      ["yH", "+- b 0 yB"],
      ["yI", "+- b 0 yC"],
      ["xC2", "+- r 0 xM"],
      ["yC3", "+- b 0 yM"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xA",
        "yA"
      ],
      [
        "L",
        "xB",
        "yB"
      ],
      [
        "L",
        "hc",
        "yC"
      ],
      [
        "L",
        "xD",
        "yB"
      ],
      [
        "L",
        "xE",
        "yA"
      ],
      [
        "L",
        "xF",
        "vc"
      ],
      [
        "L",
        "xE",
        "yG"
      ],
      [
        "L",
        "xD",
        "yH"
      ],
      [
        "L",
        "hc",
        "yI"
      ],
      [
        "L",
        "xB",
        "yH"
      ],
      [
        "L",
        "xA",
        "yG"
      ],
      [
        "L",
        "xL",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "xA",
      "yB",
      "xE",
      "yH"
    ]
  },
  mathNotEqual: {
    av: [
      ["adj1", "val 23520"],
      ["adj2", "val 6600000"],
      ["adj3", "val 11760"]
    ],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["crAng", "pin 4200000 adj2 6600000"],
      ["2a1", "*/ a1 2 1"],
      ["maxAdj3", "+- 100000 0 2a1"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["dy1", "*/ h a1 100000"],
      ["dy2", "*/ h a3 200000"],
      ["dx1", "*/ w 73490 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x8", "+- hc dx1 0"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y1", "+- y2 0 dy1"],
      ["y4", "+- y3 dy1 0"],
      ["cadj2", "+- crAng 0 cd4"],
      ["xadj2", "tan hd2 cadj2"],
      ["len", "mod xadj2 hd2 0"],
      ["bhw", "*/ len dy1 hd2"],
      ["bhw2", "*/ bhw 1 2"],
      ["x7", "+- hc xadj2 bhw2"],
      ["dx67", "*/ xadj2 y1 hd2"],
      ["x6", "+- x7 0 dx67"],
      ["dx57", "*/ xadj2 y2 hd2"],
      ["x5", "+- x7 0 dx57"],
      ["dx47", "*/ xadj2 y3 hd2"],
      ["x4", "+- x7 0 dx47"],
      ["dx37", "*/ xadj2 y4 hd2"],
      ["x3", "+- x7 0 dx37"],
      ["dx27", "*/ xadj2 2 1"],
      ["x2", "+- x7 0 dx27"],
      ["rx7", "+- x7 bhw 0"],
      ["rx6", "+- x6 bhw 0"],
      ["rx5", "+- x5 bhw 0"],
      ["rx4", "+- x4 bhw 0"],
      ["rx3", "+- x3 bhw 0"],
      ["rx2", "+- x2 bhw 0"],
      ["dx7", "*/ dy1 hd2 len"],
      ["rxt", "+- x7 dx7 0"],
      ["lxt", "+- rx7 0 dx7"],
      ["rx", "?: cadj2 rxt rx7"],
      ["lx", "?: cadj2 x7 lxt"],
      ["dy3", "*/ dy1 xadj2 len"],
      ["dy4", "+- 0 0 dy3"],
      ["ry", "?: cadj2 dy3 t"],
      ["ly", "?: cadj2 t dy4"],
      ["dlx", "+- w 0 rx"],
      ["drx", "+- w 0 lx"],
      ["dly", "+- h 0 ry"],
      ["dry", "+- h 0 ly"],
      ["xC1", "+/ rx lx 2"],
      ["xC2", "+/ drx dlx 2"],
      ["yC1", "+/ ry ly 2"],
      ["yC2", "+/ y1 y2 2"],
      ["yC3", "+/ y3 y4 2"],
      ["yC4", "+/ dry dly 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "L",
        "x6",
        "y1"
      ],
      [
        "L",
        "lx",
        "ly"
      ],
      [
        "L",
        "rx",
        "ry"
      ],
      [
        "L",
        "rx6",
        "y1"
      ],
      [
        "L",
        "x8",
        "y1"
      ],
      [
        "L",
        "x8",
        "y2"
      ],
      [
        "L",
        "rx5",
        "y2"
      ],
      [
        "L",
        "rx4",
        "y3"
      ],
      [
        "L",
        "x8",
        "y3"
      ],
      [
        "L",
        "x8",
        "y4"
      ],
      [
        "L",
        "rx3",
        "y4"
      ],
      [
        "L",
        "drx",
        "dry"
      ],
      [
        "L",
        "dlx",
        "dly"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x5",
        "y2"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x8",
      "y4"
    ]
  },
  mathPlus: {
    av: [["adj1", "val 23520"]],
    gd: [
      ["a1", "pin 0 adj1 73490"],
      ["dx1", "*/ w 73490 200000"],
      ["dy1", "*/ h 73490 200000"],
      ["dx2", "*/ ss a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dx2"],
      ["y3", "+- vc dx2 0"],
      ["y4", "+- vc dy1 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y2",
      "x4",
      "y3"
    ]
  },
  moon: {
    av: [["adj", "val 50000"]],
    gd: [
      ["a", "pin 0 adj 87500"],
      ["g0", "*/ ss a 100000"],
      ["g0w", "*/ g0 w ss"],
      ["g1", "+- ss 0 g0"],
      ["g2", "*/ g0 g0 g1"],
      ["g3", "*/ ss ss g1"],
      ["g4", "*/ g3 2 1"],
      ["g5", "+- g4 0 g2"],
      ["g6", "+- g5 0 g0"],
      ["g6w", "*/ g6 w ss"],
      ["g7", "*/ g5 1 2"],
      ["g8", "+- g7 0 g0"],
      ["dy1", "*/ g8 hd2 ss"],
      ["g10h", "+- vc 0 dy1"],
      ["g11h", "+- vc dy1 0"],
      ["g12", "*/ g0 9598 32768"],
      ["g12w", "*/ g12 w ss"],
      ["g13", "+- ss 0 g12"],
      ["q1", "*/ ss ss 1"],
      ["q2", "*/ g13 g13 1"],
      ["q3", "+- q1 0 q2"],
      ["q4", "sqrt q3"],
      ["dy4", "*/ q4 hd2 ss"],
      ["g15h", "+- vc 0 dy4"],
      ["g16h", "+- vc dy4 0"],
      ["g17w", "+- g6w 0 g0w"],
      ["g18w", "*/ g17w 1 2"],
      ["dx2p", "+- g0w g18w w"],
      ["dx2", "*/ dx2p -1 1"],
      ["dy2", "*/ hd2 -1 1"],
      ["stAng1", "at2 dx2 dy2"],
      ["enAngp1", "at2 dx2 hd2"],
      ["enAng1", "+- enAngp1 0 21600000"],
      ["swAng1", "+- enAng1 0 stAng1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "r",
        "b"
      ],
      [
        "A",
        "w",
        "hd2",
        "cd4",
        "cd2"
      ],
      [
        "A",
        "g18w",
        "dy1",
        "stAng1",
        "swAng1"
      ],
      ["Z"]
    ] }],
    rect: [
      "g12w",
      "g15h",
      "g0w",
      "g16h"
    ]
  },
  nonIsoscelesTrapezoid: {
    av: [["adj1", "val 25000"], ["adj2", "val 25000"]],
    gd: [
      ["maxAdj", "*/ 50000 w ss"],
      ["a1", "pin 0 adj1 maxAdj"],
      ["a2", "pin 0 adj2 maxAdj"],
      ["x1", "*/ ss a1 200000"],
      ["x2", "*/ ss a1 100000"],
      ["dx3", "*/ ss a2 100000"],
      ["x3", "+- r 0 dx3"],
      ["x4", "+/ r x3 2"],
      ["il", "*/ wd3 a1 maxAdj"],
      ["adjm", "max a1 a2"],
      ["it", "*/ hd3 adjm maxAdj"],
      ["irt", "*/ wd3 a2 maxAdj"],
      ["ir", "+- r 0 irt"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "b"
    ]
  },
  noSmoking: {
    av: [["adj", "val 18750"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dr", "*/ ss a 100000"],
      ["iwd2", "+- wd2 0 dr"],
      ["ihd2", "+- hd2 0 dr"],
      ["ang", "at2 w h"],
      ["ct", "cos ihd2 ang"],
      ["st", "sin iwd2 ang"],
      ["m", "mod ct st 0"],
      ["n", "*/ iwd2 ihd2 m"],
      ["drd2", "*/ dr 1 2"],
      ["dang", "at2 n drd2"],
      ["2dang", "*/ dang 2 1"],
      ["swAng", "+- -10800000 2dang 0"],
      ["t3", "at2 w h"],
      ["stAng1", "+- t3 0 dang"],
      ["stAng2", "+- stAng1 0 cd2"],
      ["ct1", "cos ihd2 stAng1"],
      ["st1", "sin iwd2 stAng1"],
      ["m1", "mod ct1 st1 0"],
      ["n1", "*/ iwd2 ihd2 m1"],
      ["dx1", "cos n1 stAng1"],
      ["dy1", "sin n1 stAng1"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["x2", "+- hc 0 dx1"],
      ["y2", "+- vc 0 dy1"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "3cd4",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      ["Z"],
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "stAng1",
        "swAng"
      ],
      ["Z"],
      [
        "M",
        "x2",
        "y2"
      ],
      [
        "A",
        "iwd2",
        "ihd2",
        "stAng2",
        "swAng"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  notchedRightArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 100000 w ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dx2", "*/ ss a2 100000"],
      ["x2", "+- r 0 dx2"],
      ["dy1", "*/ h a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["x1", "*/ dy1 dx2 hd2"],
      ["x3", "+- r 0 x1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y1"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      [
        "L",
        "x1",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x3",
      "y2"
    ]
  },
  octagon: {
    av: [["adj", "val 29289"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"],
      ["il", "*/ x1 1 2"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "x1"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "x1"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  parallelogram: {
    av: [["adj", "val 25000"]],
    gd: [
      ["maxAdj", "*/ 100000 w ss"],
      ["a", "pin 0 adj maxAdj"],
      ["x1", "*/ ss a 200000"],
      ["x2", "*/ ss a 100000"],
      ["x6", "+- r 0 x1"],
      ["x5", "+- r 0 x2"],
      ["x3", "*/ x5 1 2"],
      ["x4", "+- r 0 x3"],
      ["il", "*/ wd2 a maxAdj"],
      ["q1", "*/ 5 a maxAdj"],
      ["q2", "+/ 1 q1 12"],
      ["il", "*/ q2 w 1"],
      ["it", "*/ q2 h 1"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 it"],
      ["q3", "*/ h hc x2"],
      ["y1", "pin 0 q3 h"],
      ["y2", "+- b 0 y1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "x5",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  pentagon: {
    av: [["hf", "val 105146"], ["vf", "val 110557"]],
    gd: [
      ["swd2", "*/ wd2 hf 100000"],
      ["shd2", "*/ hd2 vf 100000"],
      ["svc", "*/ vc  vf 100000"],
      ["dx1", "cos swd2 1080000"],
      ["dx2", "cos swd2 18360000"],
      ["dy1", "sin shd2 1080000"],
      ["dy2", "sin shd2 18360000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "+- svc 0 dy1"],
      ["y2", "+- svc 0 dy2"],
      ["it", "*/ y1 dx2 dx1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x2",
      "it",
      "x3",
      "y2"
    ]
  },
  pie: {
    av: [["adj1", "val 0"], ["adj2", "val 16200000"]],
    gd: [
      ["stAng", "pin 0 adj1 21599999"],
      ["enAng", "pin 0 adj2 21599999"],
      ["sw1", "+- enAng 0 stAng"],
      ["sw2", "+- sw1 21600000 0"],
      ["swAng", "?: sw1 sw1 sw2"],
      ["wt1", "sin wd2 stAng"],
      ["ht1", "cos hd2 stAng"],
      ["dx1", "cat2 wd2 ht1 wt1"],
      ["dy1", "sat2 hd2 ht1 wt1"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["wt2", "sin wd2 enAng"],
      ["ht2", "cos hd2 enAng"],
      ["dx2", "cat2 wd2 ht2 wt2"],
      ["dy2", "sat2 hd2 ht2 wt2"],
      ["x2", "+- hc dx2 0"],
      ["y2", "+- vc dy2 0"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "stAng",
        "swAng"
      ],
      [
        "L",
        "hc",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "ir",
      "it",
      "ib"
    ]
  },
  pieWedge: {
    av: [],
    gd: [
      ["g1", "cos w 13500000"],
      ["g2", "sin h 13500000"],
      ["x1", "+- r g1 0"],
      ["y1", "+- b g2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "A",
        "w",
        "h",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "r",
      "b"
    ]
  },
  plaque: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"],
      ["il", "*/ x1 70711 100000"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "x1"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd4",
        "-5400000"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd2",
        "-5400000"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "A",
        "x1",
        "x1",
        "3cd4",
        "-5400000"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "A",
        "x1",
        "x1",
        "0",
        "-5400000"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  plaqueTabs: {
    av: [],
    gd: [
      ["md", "mod w h 0"],
      ["dx", "*/ 1 md 20"],
      ["y1", "+- 0 b dx"],
      ["x1", "+- 0 r dx"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "dx",
          "t"
        ],
        [
          "A",
          "dx",
          "dx",
          "0",
          "cd4"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "l",
          "y1"
        ],
        [
          "A",
          "dx",
          "dx",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "dx"
        ],
        [
          "A",
          "dx",
          "dx",
          "cd4",
          "cd4"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x1",
          "b"
        ],
        [
          "A",
          "dx",
          "dx",
          "cd2",
          "cd4"
        ],
        [
          "L",
          "r",
          "b"
        ],
        ["Z"]
      ] }
    ],
    rect: [
      "dx",
      "dx",
      "x1",
      "y1"
    ]
  },
  plus: {
    av: [["adj", "val 25000"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"],
      ["d", "+- w 0 h"],
      ["il", "?: d l x1"],
      ["ir", "?: d r x2"],
      ["it", "?: d x1 t"],
      ["ib", "?: d y2 b"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "x1"
      ],
      [
        "L",
        "x1",
        "x1"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x2",
        "x1"
      ],
      [
        "L",
        "r",
        "x1"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  quadArrow: {
    av: [
      ["adj1", "val 22500"],
      ["adj2", "val 22500"],
      ["adj3", "val 22500"]
    ],
    gd: [
      ["a2", "pin 0 adj2 50000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["q1", "+- 100000 0 maxAdj1"],
      ["maxAdj3", "*/ q1 1 2"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["x1", "*/ ss a3 100000"],
      ["dx2", "*/ ss a2 100000"],
      ["x2", "+- hc 0 dx2"],
      ["x5", "+- hc dx2 0"],
      ["dx3", "*/ ss a1 200000"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc dx3 0"],
      ["x6", "+- r 0 x1"],
      ["y2", "+- vc 0 dx2"],
      ["y5", "+- vc dx2 0"],
      ["y3", "+- vc 0 dx3"],
      ["y4", "+- vc dx3 0"],
      ["y6", "+- b 0 x1"],
      ["il", "*/ dx3 x1 dx2"],
      ["ir", "+- r 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "x1"
      ],
      [
        "L",
        "x2",
        "x1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x5",
        "x1"
      ],
      [
        "L",
        "x4",
        "x1"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "x6",
        "y3"
      ],
      [
        "L",
        "x6",
        "y2"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x6",
        "y5"
      ],
      [
        "L",
        "x6",
        "y4"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "x4",
        "y6"
      ],
      [
        "L",
        "x5",
        "y6"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "x2",
        "y6"
      ],
      [
        "L",
        "x3",
        "y6"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "x1",
        "y5"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "y3",
      "ir",
      "y4"
    ]
  },
  quadArrowCallout: {
    av: [
      ["adj1", "val 18515"],
      ["adj2", "val 18515"],
      ["adj3", "val 18515"],
      ["adj4", "val 48123"]
    ],
    gd: [
      ["a2", "pin 0 adj2 50000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "+- 50000 0 a2"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 2 1"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin a1 adj4 maxAdj4"],
      ["dx2", "*/ ss a2 100000"],
      ["dx3", "*/ ss a1 200000"],
      ["ah", "*/ ss a3 100000"],
      ["dx1", "*/ w a4 200000"],
      ["dy1", "*/ h a4 200000"],
      ["x8", "+- r 0 ah"],
      ["x2", "+- hc 0 dx1"],
      ["x7", "+- hc dx1 0"],
      ["x3", "+- hc 0 dx2"],
      ["x6", "+- hc dx2 0"],
      ["x4", "+- hc 0 dx3"],
      ["x5", "+- hc dx3 0"],
      ["y8", "+- b 0 ah"],
      ["y2", "+- vc 0 dy1"],
      ["y7", "+- vc dy1 0"],
      ["y3", "+- vc 0 dx2"],
      ["y6", "+- vc dx2 0"],
      ["y4", "+- vc 0 dx3"],
      ["y5", "+- vc dx3 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "ah",
        "y3"
      ],
      [
        "L",
        "ah",
        "y4"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "x4",
        "ah"
      ],
      [
        "L",
        "x3",
        "ah"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x6",
        "ah"
      ],
      [
        "L",
        "x5",
        "ah"
      ],
      [
        "L",
        "x5",
        "y2"
      ],
      [
        "L",
        "x7",
        "y2"
      ],
      [
        "L",
        "x7",
        "y4"
      ],
      [
        "L",
        "x8",
        "y4"
      ],
      [
        "L",
        "x8",
        "y3"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x8",
        "y6"
      ],
      [
        "L",
        "x8",
        "y5"
      ],
      [
        "L",
        "x7",
        "y5"
      ],
      [
        "L",
        "x7",
        "y7"
      ],
      [
        "L",
        "x5",
        "y7"
      ],
      [
        "L",
        "x5",
        "y8"
      ],
      [
        "L",
        "x6",
        "y8"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "x3",
        "y8"
      ],
      [
        "L",
        "x4",
        "y8"
      ],
      [
        "L",
        "x4",
        "y7"
      ],
      [
        "L",
        "x2",
        "y7"
      ],
      [
        "L",
        "x2",
        "y5"
      ],
      [
        "L",
        "ah",
        "y5"
      ],
      [
        "L",
        "ah",
        "y6"
      ],
      ["Z"]
    ] }],
    rect: [
      "x2",
      "y2",
      "x7",
      "y7"
    ]
  },
  rect: {
    av: [],
    gd: [],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  ribbon: {
    av: [["adj1", "val 16667"], ["adj2", "val 50000"]],
    gd: [
      ["a1", "pin 0 adj1 33333"],
      ["a2", "pin 25000 adj2 75000"],
      ["x10", "+- r 0 wd8"],
      ["dx2", "*/ w a2 200000"],
      ["x2", "+- hc 0 dx2"],
      ["x9", "+- hc dx2 0"],
      ["x3", "+- x2 wd32 0"],
      ["x8", "+- x9 0 wd32"],
      ["x5", "+- x2 wd8 0"],
      ["x6", "+- x9 0 wd8"],
      ["x4", "+- x5 0 wd32"],
      ["x7", "+- x6 wd32 0"],
      ["y1", "*/ h a1 200000"],
      ["y2", "*/ h a1 100000"],
      ["y4", "+- b 0 y2"],
      ["y3", "*/ y4 1 2"],
      ["hR", "*/ h a1 400000"],
      ["y5", "+- b 0 hR"],
      ["y6", "+- y2 0 hR"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "x4",
            "t"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x8",
            "y2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "x7",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "x10",
            "y3"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x9",
            "y4"
          ],
          [
            "L",
            "x9",
            "y5"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "cd4"
          ],
          [
            "L",
            "x3",
            "b"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "x2",
            "y4"
          ],
          [
            "L",
            "l",
            "y4"
          ],
          [
            "L",
            "wd8",
            "y3"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x5",
            "hR"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "cd4"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x5",
            "y2"
          ],
          ["Z"],
          [
            "M",
            "x6",
            "hR"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd2",
            "-5400000"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "t"
          ],
          [
            "L",
            "x4",
            "t"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x8",
            "y2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "x7",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "r",
            "t"
          ],
          [
            "L",
            "x10",
            "y3"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x9",
            "y4"
          ],
          [
            "L",
            "x9",
            "y5"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "cd4"
          ],
          [
            "L",
            "x3",
            "b"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd4"
          ],
          [
            "L",
            "x2",
            "y4"
          ],
          [
            "L",
            "l",
            "y4"
          ],
          [
            "L",
            "wd8",
            "y3"
          ],
          ["Z"],
          [
            "M",
            "x5",
            "hR"
          ],
          [
            "L",
            "x5",
            "y2"
          ],
          [
            "M",
            "x6",
            "y2"
          ],
          [
            "L",
            "x6",
            "hR"
          ],
          [
            "M",
            "x2",
            "y4"
          ],
          [
            "L",
            "x2",
            "y6"
          ],
          [
            "M",
            "x9",
            "y6"
          ],
          [
            "L",
            "x9",
            "y4"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x2",
      "y2",
      "x9",
      "b"
    ]
  },
  ribbon2: {
    av: [["adj1", "val 16667"], ["adj2", "val 50000"]],
    gd: [
      ["a1", "pin 0 adj1 33333"],
      ["a2", "pin 25000 adj2 75000"],
      ["x10", "+- r 0 wd8"],
      ["dx2", "*/ w a2 200000"],
      ["x2", "+- hc 0 dx2"],
      ["x9", "+- hc dx2 0"],
      ["x3", "+- x2 wd32 0"],
      ["x8", "+- x9 0 wd32"],
      ["x5", "+- x2 wd8 0"],
      ["x6", "+- x9 0 wd8"],
      ["x4", "+- x5 0 wd32"],
      ["x7", "+- x6 wd32 0"],
      ["dy1", "*/ h a1 200000"],
      ["y1", "+- b 0 dy1"],
      ["dy2", "*/ h a1 100000"],
      ["y2", "+- b 0 dy2"],
      ["y4", "+- t dy2 0"],
      ["y3", "+/ y4 b 2"],
      ["hR", "*/ h a1 400000"],
      ["y6", "+- b 0 hR"],
      ["y7", "+- y1 0 hR"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "b"
          ],
          [
            "L",
            "x4",
            "b"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "x8",
            "y2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x7",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "x10",
            "y3"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x9",
            "y4"
          ],
          [
            "L",
            "x9",
            "hR"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "-5400000"
          ],
          [
            "L",
            "x3",
            "t"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-5400000"
          ],
          [
            "L",
            "x2",
            "y4"
          ],
          [
            "L",
            "l",
            "y4"
          ],
          [
            "L",
            "wd8",
            "y3"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x5",
            "y6"
          ],
          [
            "A",
            "wd32",
            "hR",
            "0",
            "-5400000"
          ],
          [
            "L",
            "x3",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "x5",
            "y2"
          ],
          ["Z"],
          [
            "M",
            "x6",
            "y6"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "l",
            "b"
          ],
          [
            "L",
            "wd8",
            "y3"
          ],
          [
            "L",
            "l",
            "y4"
          ],
          [
            "L",
            "x2",
            "y4"
          ],
          [
            "L",
            "x2",
            "hR"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x8",
            "t"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd4"
          ],
          [
            "L",
            "x9",
            "y4"
          ],
          [
            "L",
            "x9",
            "y4"
          ],
          [
            "L",
            "r",
            "y4"
          ],
          [
            "L",
            "x10",
            "y3"
          ],
          [
            "L",
            "r",
            "b"
          ],
          [
            "L",
            "x7",
            "b"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "x8",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "x3",
            "y2"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "-10800000"
          ],
          [
            "L",
            "x4",
            "y1"
          ],
          [
            "A",
            "wd32",
            "hR",
            "3cd4",
            "cd2"
          ],
          ["Z"],
          [
            "M",
            "x5",
            "y2"
          ],
          [
            "L",
            "x5",
            "y6"
          ],
          [
            "M",
            "x6",
            "y6"
          ],
          [
            "L",
            "x6",
            "y2"
          ],
          [
            "M",
            "x2",
            "y7"
          ],
          [
            "L",
            "x2",
            "y4"
          ],
          [
            "M",
            "x9",
            "y4"
          ],
          [
            "L",
            "x9",
            "y7"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "x2",
      "t",
      "x9",
      "y2"
    ]
  },
  rightArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 100000 w ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dx1", "*/ ss a2 100000"],
      ["x1", "+- r 0 dx1"],
      ["dy1", "*/ h a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["dx2", "*/ y1 dx1 hd2"],
      ["x2", "+- x1 dx2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "y1",
      "x2",
      "y2"
    ]
  },
  rightArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 64977"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 100000 w ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss w"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dy1", "*/ ss a2 100000"],
      ["dy2", "*/ ss a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y4", "+- vc dy1 0"],
      ["dx3", "*/ ss a3 100000"],
      ["x3", "+- r 0 dx3"],
      ["x2", "*/ w a4 100000"],
      ["x1", "*/ x2 1 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "x2",
      "b"
    ]
  },
  rightBrace: {
    av: [["adj1", "val 8333"], ["adj2", "val 50000"]],
    gd: [
      ["a2", "pin 0 adj2 100000"],
      ["q1", "+- 100000 0 a2"],
      ["q2", "min q1 a2"],
      ["q3", "*/ q2 1 2"],
      ["maxAdj1", "*/ q3 h ss"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["y1", "*/ ss a1 100000"],
      ["y3", "*/ h a2 100000"],
      ["y2", "+- y3 0 y1"],
      ["y4", "+- b 0 y1"],
      ["dx1", "cos wd2 2700000"],
      ["dy1", "sin y1 2700000"],
      ["ir", "+- l dx1 0"],
      ["it", "+- y1 0 dy1"],
      ["ib", "+- b dy1 y1"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "A",
          "wd2",
          "y1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "hc",
          "y2"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd2",
          "-5400000"
        ],
        [
          "A",
          "wd2",
          "y1",
          "3cd4",
          "-5400000"
        ],
        [
          "L",
          "hc",
          "y4"
        ],
        [
          "A",
          "wd2",
          "y1",
          "0",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "A",
          "wd2",
          "y1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "hc",
          "y2"
        ],
        [
          "A",
          "wd2",
          "y1",
          "cd2",
          "-5400000"
        ],
        [
          "A",
          "wd2",
          "y1",
          "3cd4",
          "-5400000"
        ],
        [
          "L",
          "hc",
          "y4"
        ],
        [
          "A",
          "wd2",
          "y1",
          "0",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "it",
      "ir",
      "ib"
    ]
  },
  rightBracket: {
    av: [["adj", "val 8333"]],
    gd: [
      ["maxAdj", "*/ 50000 h ss"],
      ["a", "pin 0 adj maxAdj"],
      ["y1", "*/ ss a 100000"],
      ["y2", "+- b 0 y1"],
      ["dx1", "cos w 2700000"],
      ["dy1", "sin y1 2700000"],
      ["ir", "+- l dx1 0"],
      ["it", "+- y1 0 dy1"],
      ["ib", "+- b dy1 y1"]
    ],
    paths: [{
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "A",
          "w",
          "y1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "r",
          "y2"
        ],
        [
          "A",
          "w",
          "y1",
          "0",
          "cd4"
        ],
        ["Z"]
      ],
      stroke: false
    }, {
      commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "A",
          "w",
          "y1",
          "3cd4",
          "cd4"
        ],
        [
          "L",
          "r",
          "y2"
        ],
        [
          "A",
          "w",
          "y1",
          "0",
          "cd4"
        ]
      ],
      fill: "none"
    }],
    rect: [
      "l",
      "it",
      "ir",
      "ib"
    ]
  },
  round1Rect: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "*/ ss a 100000"],
      ["x1", "+- r 0 dx1"],
      ["idx", "*/ dx1 29289 100000"],
      ["ir", "+- r 0 idx"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "A",
        "dx1",
        "dx1",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "ir",
      "b"
    ]
  },
  round2DiagRect: {
    av: [["adj1", "val 16667"], ["adj2", "val 0"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["x1", "*/ ss a1 100000"],
      ["y1", "+- b 0 x1"],
      ["a", "*/ ss a2 100000"],
      ["x2", "+- r 0 a"],
      ["y2", "+- b 0 a"],
      ["dx1", "*/ x1 29289 100000"],
      ["dx2", "*/ a 29289 100000"],
      ["d", "+- dx1 0 dx2"],
      ["dx", "?: d dx1 dx2"],
      ["ir", "+- r 0 dx"],
      ["ib", "+- b 0 dx"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "A",
        "a",
        "a",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "A",
        "x1",
        "x1",
        "0",
        "cd4"
      ],
      [
        "L",
        "a",
        "b"
      ],
      [
        "A",
        "a",
        "a",
        "cd4",
        "cd4"
      ],
      [
        "L",
        "l",
        "x1"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd2",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "dx",
      "dx",
      "ir",
      "ib"
    ]
  },
  round2SameRect: {
    av: [["adj1", "val 16667"], ["adj2", "val 0"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["tx1", "*/ ss a1 100000"],
      ["tx2", "+- r 0 tx1"],
      ["bx1", "*/ ss a2 100000"],
      ["bx2", "+- r 0 bx1"],
      ["by1", "+- b 0 bx1"],
      ["d", "+- tx1 0 bx1"],
      ["tdx", "*/ tx1 29289 100000"],
      ["bdx", "*/ bx1 29289 100000"],
      ["il", "?: d tdx bdx"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 bdx"]
    ],
    paths: [{ commands: [
      [
        "M",
        "tx1",
        "t"
      ],
      [
        "L",
        "tx2",
        "t"
      ],
      [
        "A",
        "tx1",
        "tx1",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "by1"
      ],
      [
        "A",
        "bx1",
        "bx1",
        "0",
        "cd4"
      ],
      [
        "L",
        "bx1",
        "b"
      ],
      [
        "A",
        "bx1",
        "bx1",
        "cd4",
        "cd4"
      ],
      [
        "L",
        "l",
        "tx1"
      ],
      [
        "A",
        "tx1",
        "tx1",
        "cd2",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "tdx",
      "ir",
      "ib"
    ]
  },
  roundRect: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["x1", "*/ ss a 100000"],
      ["x2", "+- r 0 x1"],
      ["y2", "+- b 0 x1"],
      ["il", "*/ x1 29289 100000"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "x1"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "A",
        "x1",
        "x1",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "A",
        "x1",
        "x1",
        "0",
        "cd4"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd4",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  rtTriangle: {
    av: [],
    gd: [
      ["it", "*/ h 7 12"],
      ["ir", "*/ w 7 12"],
      ["ib", "*/ h 11 12"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "l",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "wd12",
      "it",
      "ir",
      "ib"
    ]
  },
  smileyFace: {
    av: [["adj", "val 4653"]],
    gd: [
      ["a", "pin -4653 adj 4653"],
      ["x1", "*/ w 4969 21699"],
      ["x2", "*/ w 6215 21600"],
      ["x3", "*/ w 13135 21600"],
      ["x4", "*/ w 16640 21600"],
      ["y1", "*/ h 7570 21600"],
      ["y3", "*/ h 16515 21600"],
      ["dy2", "*/ h a 100000"],
      ["y2", "+- y3 0 dy2"],
      ["y4", "+- y3 dy2 0"],
      ["dy3", "*/ h a 50000"],
      ["y5", "+- y4 dy3 0"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"],
      ["wR", "*/ w 1125 21600"],
      ["hR", "*/ h 1125 21600"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "21600000"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x2",
            "y1"
          ],
          [
            "A",
            "wR",
            "hR",
            "cd2",
            "21600000"
          ],
          [
            "M",
            "x3",
            "y1"
          ],
          [
            "A",
            "wR",
            "hR",
            "cd2",
            "21600000"
          ]
        ],
        fill: "darkenLess"
      },
      {
        commands: [[
          "M",
          "x1",
          "y2"
        ], [
          "Q",
          "hc",
          "y5",
          "x4",
          "y2"
        ]],
        fill: "none"
      },
      {
        commands: [
          [
            "M",
            "l",
            "vc"
          ],
          [
            "A",
            "wd2",
            "hd2",
            "cd2",
            "21600000"
          ],
          ["Z"]
        ],
        fill: "none"
      }
    ],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  snip1Rect: {
    av: [["adj", "val 16667"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "*/ ss a 100000"],
      ["x1", "+- r 0 dx1"],
      ["it", "*/ dx1 1 2"],
      ["ir", "+/ x1 r 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "r",
        "dx1"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "it",
      "ir",
      "b"
    ]
  },
  snip2DiagRect: {
    av: [["adj1", "val 0"], ["adj2", "val 16667"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["lx1", "*/ ss a1 100000"],
      ["lx2", "+- r 0 lx1"],
      ["ly1", "+- b 0 lx1"],
      ["rx1", "*/ ss a2 100000"],
      ["rx2", "+- r 0 rx1"],
      ["ry1", "+- b 0 rx1"],
      ["d", "+- lx1 0 rx1"],
      ["dx", "?: d lx1 rx1"],
      ["il", "*/ dx 1 2"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "lx1",
        "t"
      ],
      [
        "L",
        "rx2",
        "t"
      ],
      [
        "L",
        "r",
        "rx1"
      ],
      [
        "L",
        "r",
        "ly1"
      ],
      [
        "L",
        "lx2",
        "b"
      ],
      [
        "L",
        "rx1",
        "b"
      ],
      [
        "L",
        "l",
        "ry1"
      ],
      [
        "L",
        "l",
        "lx1"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  snip2SameRect: {
    av: [["adj1", "val 16667"], ["adj2", "val 0"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["tx1", "*/ ss a1 100000"],
      ["tx2", "+- r 0 tx1"],
      ["bx1", "*/ ss a2 100000"],
      ["bx2", "+- r 0 bx1"],
      ["by1", "+- b 0 bx1"],
      ["d", "+- tx1 0 bx1"],
      ["dx", "?: d tx1 bx1"],
      ["il", "*/ dx 1 2"],
      ["ir", "+- r 0 il"],
      ["it", "*/ tx1 1 2"],
      ["ib", "+/ by1 b 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "tx1",
        "t"
      ],
      [
        "L",
        "tx2",
        "t"
      ],
      [
        "L",
        "r",
        "tx1"
      ],
      [
        "L",
        "r",
        "by1"
      ],
      [
        "L",
        "bx2",
        "b"
      ],
      [
        "L",
        "bx1",
        "b"
      ],
      [
        "L",
        "l",
        "by1"
      ],
      [
        "L",
        "l",
        "tx1"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  snipRoundRect: {
    av: [["adj1", "val 16667"], ["adj2", "val 16667"]],
    gd: [
      ["a1", "pin 0 adj1 50000"],
      ["a2", "pin 0 adj2 50000"],
      ["x1", "*/ ss a1 100000"],
      ["dx2", "*/ ss a2 100000"],
      ["x2", "+- r 0 dx2"],
      ["il", "*/ x1 29289 100000"],
      ["ir", "+/ x2 r 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "t"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "dx2"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      [
        "L",
        "l",
        "x1"
      ],
      [
        "A",
        "x1",
        "x1",
        "cd2",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "b"
    ]
  },
  squareTabs: {
    av: [],
    gd: [
      ["md", "mod w h 0"],
      ["dx", "*/ 1 md 20"],
      ["y1", "+- 0 b dx"],
      ["x1", "+- 0 r dx"]
    ],
    paths: [
      { commands: [
        [
          "M",
          "l",
          "t"
        ],
        [
          "L",
          "dx",
          "t"
        ],
        [
          "L",
          "dx",
          "dx"
        ],
        [
          "L",
          "l",
          "dx"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "l",
          "y1"
        ],
        [
          "L",
          "dx",
          "y1"
        ],
        [
          "L",
          "dx",
          "b"
        ],
        [
          "L",
          "l",
          "b"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x1",
          "t"
        ],
        [
          "L",
          "r",
          "t"
        ],
        [
          "L",
          "r",
          "dx"
        ],
        [
          "L",
          "x1",
          "dx"
        ],
        ["Z"]
      ] },
      { commands: [
        [
          "M",
          "x1",
          "y1"
        ],
        [
          "L",
          "r",
          "y1"
        ],
        [
          "L",
          "r",
          "b"
        ],
        [
          "L",
          "x1",
          "b"
        ],
        ["Z"]
      ] }
    ],
    rect: [
      "dx",
      "dx",
      "x1",
      "y1"
    ]
  },
  star10: {
    av: [["adj", "val 42533"], ["hf", "val 105146"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["swd2", "*/ wd2 hf 100000"],
      ["dx1", "*/ swd2 95106 100000"],
      ["dx2", "*/ swd2 58779 100000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["dy1", "*/ hd2 80902 100000"],
      ["dy2", "*/ hd2 30902 100000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"],
      ["y4", "+- vc dy1 0"],
      ["iwd2", "*/ swd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "*/ iwd2 80902 100000"],
      ["sdx2", "*/ iwd2 30902 100000"],
      ["sdy1", "*/ ihd2 95106 100000"],
      ["sdy2", "*/ ihd2 58779 100000"],
      ["sx1", "+- hc 0 iwd2"],
      ["sx2", "+- hc 0 sdx1"],
      ["sx3", "+- hc 0 sdx2"],
      ["sx4", "+- hc sdx2 0"],
      ["sx5", "+- hc sdx1 0"],
      ["sx6", "+- hc iwd2 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc sdy2 0"],
      ["sy4", "+- vc sdy1 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y2"
      ],
      [
        "L",
        "sx2",
        "sy2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx4",
        "sy1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "sx5",
        "sy2"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "sx6",
        "vc"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "sx5",
        "sy3"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "sx4",
        "sy4"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx3",
        "sy4"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "sx2",
        "sy3"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "sx1",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx2",
      "sy2",
      "sx5",
      "sy3"
    ]
  },
  star12: {
    av: [["adj", "val 37500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "cos wd2 1800000"],
      ["dy1", "sin hd2 3600000"],
      ["x1", "+- hc 0 dx1"],
      ["x3", "*/ w 3 4"],
      ["x4", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["y3", "*/ h 3 4"],
      ["y4", "+- vc dy1 0"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "cos iwd2 900000"],
      ["sdx2", "cos iwd2 2700000"],
      ["sdx3", "cos iwd2 4500000"],
      ["sdy1", "sin ihd2 4500000"],
      ["sdy2", "sin ihd2 2700000"],
      ["sdy3", "sin ihd2 900000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc 0 sdx3"],
      ["sx4", "+- hc sdx3 0"],
      ["sx5", "+- hc sdx2 0"],
      ["sx6", "+- hc sdx1 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc 0 sdy3"],
      ["sy4", "+- vc sdy3 0"],
      ["sy5", "+- vc sdy2 0"],
      ["sy6", "+- vc sdy1 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy3"
      ],
      [
        "L",
        "x1",
        "hd4"
      ],
      [
        "L",
        "sx2",
        "sy2"
      ],
      [
        "L",
        "wd4",
        "y1"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx4",
        "sy1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "sx5",
        "sy2"
      ],
      [
        "L",
        "x4",
        "hd4"
      ],
      [
        "L",
        "sx6",
        "sy3"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx6",
        "sy4"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "sx5",
        "sy5"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "sx4",
        "sy6"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx3",
        "sy6"
      ],
      [
        "L",
        "wd4",
        "y4"
      ],
      [
        "L",
        "sx2",
        "sy5"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "sx1",
        "sy4"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx2",
      "sy2",
      "sx5",
      "sy5"
    ]
  },
  star16: {
    av: [["adj", "val 37500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "*/ wd2 92388 100000"],
      ["dx2", "*/ wd2 70711 100000"],
      ["dx3", "*/ wd2 38268 100000"],
      ["dy1", "*/ hd2 92388 100000"],
      ["dy2", "*/ hd2 70711 100000"],
      ["dy3", "*/ hd2 38268 100000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc dx3 0"],
      ["x5", "+- hc dx2 0"],
      ["x6", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc 0 dy3"],
      ["y4", "+- vc dy3 0"],
      ["y5", "+- vc dy2 0"],
      ["y6", "+- vc dy1 0"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "*/ iwd2 98079 100000"],
      ["sdx2", "*/ iwd2 83147 100000"],
      ["sdx3", "*/ iwd2 55557 100000"],
      ["sdx4", "*/ iwd2 19509 100000"],
      ["sdy1", "*/ ihd2 98079 100000"],
      ["sdy2", "*/ ihd2 83147 100000"],
      ["sdy3", "*/ ihd2 55557 100000"],
      ["sdy4", "*/ ihd2 19509 100000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc 0 sdx3"],
      ["sx4", "+- hc 0 sdx4"],
      ["sx5", "+- hc sdx4 0"],
      ["sx6", "+- hc sdx3 0"],
      ["sx7", "+- hc sdx2 0"],
      ["sx8", "+- hc sdx1 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc 0 sdy3"],
      ["sy4", "+- vc 0 sdy4"],
      ["sy5", "+- vc sdy4 0"],
      ["sy6", "+- vc sdy3 0"],
      ["sy7", "+- vc sdy2 0"],
      ["sy8", "+- vc sdy1 0"],
      ["idx", "cos iwd2 2700000"],
      ["idy", "sin ihd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["it", "+- vc 0 idy"],
      ["ir", "+- hc idx 0"],
      ["ib", "+- vc idy 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy4"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "sx2",
        "sy3"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "sx3",
        "sy2"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "sx4",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx5",
        "sy1"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "sx6",
        "sy2"
      ],
      [
        "L",
        "x5",
        "y2"
      ],
      [
        "L",
        "sx7",
        "sy3"
      ],
      [
        "L",
        "x6",
        "y3"
      ],
      [
        "L",
        "sx8",
        "sy4"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx8",
        "sy5"
      ],
      [
        "L",
        "x6",
        "y4"
      ],
      [
        "L",
        "sx7",
        "sy6"
      ],
      [
        "L",
        "x5",
        "y5"
      ],
      [
        "L",
        "sx6",
        "sy7"
      ],
      [
        "L",
        "x4",
        "y6"
      ],
      [
        "L",
        "sx5",
        "sy8"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx4",
        "sy8"
      ],
      [
        "L",
        "x3",
        "y6"
      ],
      [
        "L",
        "sx3",
        "sy7"
      ],
      [
        "L",
        "x2",
        "y5"
      ],
      [
        "L",
        "sx2",
        "sy6"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "sx1",
        "sy5"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  star24: {
    av: [["adj", "val 37500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "cos wd2 900000"],
      ["dx2", "cos wd2 1800000"],
      ["dx3", "cos wd2 2700000"],
      ["dx4", "val wd4"],
      ["dx5", "cos wd2 4500000"],
      ["dy1", "sin hd2 4500000"],
      ["dy2", "sin hd2 3600000"],
      ["dy3", "sin hd2 2700000"],
      ["dy4", "val hd4"],
      ["dy5", "sin hd2 900000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc 0 dx4"],
      ["x5", "+- hc 0 dx5"],
      ["x6", "+- hc dx5 0"],
      ["x7", "+- hc dx4 0"],
      ["x8", "+- hc dx3 0"],
      ["x9", "+- hc dx2 0"],
      ["x10", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc 0 dy3"],
      ["y4", "+- vc 0 dy4"],
      ["y5", "+- vc 0 dy5"],
      ["y6", "+- vc dy5 0"],
      ["y7", "+- vc dy4 0"],
      ["y8", "+- vc dy3 0"],
      ["y9", "+- vc dy2 0"],
      ["y10", "+- vc dy1 0"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "*/ iwd2 99144 100000"],
      ["sdx2", "*/ iwd2 92388 100000"],
      ["sdx3", "*/ iwd2 79335 100000"],
      ["sdx4", "*/ iwd2 60876 100000"],
      ["sdx5", "*/ iwd2 38268 100000"],
      ["sdx6", "*/ iwd2 13053 100000"],
      ["sdy1", "*/ ihd2 99144 100000"],
      ["sdy2", "*/ ihd2 92388 100000"],
      ["sdy3", "*/ ihd2 79335 100000"],
      ["sdy4", "*/ ihd2 60876 100000"],
      ["sdy5", "*/ ihd2 38268 100000"],
      ["sdy6", "*/ ihd2 13053 100000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc 0 sdx3"],
      ["sx4", "+- hc 0 sdx4"],
      ["sx5", "+- hc 0 sdx5"],
      ["sx6", "+- hc 0 sdx6"],
      ["sx7", "+- hc sdx6 0"],
      ["sx8", "+- hc sdx5 0"],
      ["sx9", "+- hc sdx4 0"],
      ["sx10", "+- hc sdx3 0"],
      ["sx11", "+- hc sdx2 0"],
      ["sx12", "+- hc sdx1 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc 0 sdy3"],
      ["sy4", "+- vc 0 sdy4"],
      ["sy5", "+- vc 0 sdy5"],
      ["sy6", "+- vc 0 sdy6"],
      ["sy7", "+- vc sdy6 0"],
      ["sy8", "+- vc sdy5 0"],
      ["sy9", "+- vc sdy4 0"],
      ["sy10", "+- vc sdy3 0"],
      ["sy11", "+- vc sdy2 0"],
      ["sy12", "+- vc sdy1 0"],
      ["idx", "cos iwd2 2700000"],
      ["idy", "sin ihd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["it", "+- vc 0 idy"],
      ["ir", "+- hc idx 0"],
      ["ib", "+- vc idy 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy6"
      ],
      [
        "L",
        "x1",
        "y5"
      ],
      [
        "L",
        "sx2",
        "sy5"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "sx3",
        "sy4"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "sx4",
        "sy3"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      [
        "L",
        "sx5",
        "sy2"
      ],
      [
        "L",
        "x5",
        "y1"
      ],
      [
        "L",
        "sx6",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx7",
        "sy1"
      ],
      [
        "L",
        "x6",
        "y1"
      ],
      [
        "L",
        "sx8",
        "sy2"
      ],
      [
        "L",
        "x7",
        "y2"
      ],
      [
        "L",
        "sx9",
        "sy3"
      ],
      [
        "L",
        "x8",
        "y3"
      ],
      [
        "L",
        "sx10",
        "sy4"
      ],
      [
        "L",
        "x9",
        "y4"
      ],
      [
        "L",
        "sx11",
        "sy5"
      ],
      [
        "L",
        "x10",
        "y5"
      ],
      [
        "L",
        "sx12",
        "sy6"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx12",
        "sy7"
      ],
      [
        "L",
        "x10",
        "y6"
      ],
      [
        "L",
        "sx11",
        "sy8"
      ],
      [
        "L",
        "x9",
        "y7"
      ],
      [
        "L",
        "sx10",
        "sy9"
      ],
      [
        "L",
        "x8",
        "y8"
      ],
      [
        "L",
        "sx9",
        "sy10"
      ],
      [
        "L",
        "x7",
        "y9"
      ],
      [
        "L",
        "sx8",
        "sy11"
      ],
      [
        "L",
        "x6",
        "y10"
      ],
      [
        "L",
        "sx7",
        "sy12"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx6",
        "sy12"
      ],
      [
        "L",
        "x5",
        "y10"
      ],
      [
        "L",
        "sx5",
        "sy11"
      ],
      [
        "L",
        "x4",
        "y9"
      ],
      [
        "L",
        "sx4",
        "sy10"
      ],
      [
        "L",
        "x3",
        "y8"
      ],
      [
        "L",
        "sx3",
        "sy9"
      ],
      [
        "L",
        "x2",
        "y7"
      ],
      [
        "L",
        "sx2",
        "sy8"
      ],
      [
        "L",
        "x1",
        "y6"
      ],
      [
        "L",
        "sx1",
        "sy7"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  star32: {
    av: [["adj", "val 37500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "*/ wd2 98079 100000"],
      ["dx2", "*/ wd2 92388 100000"],
      ["dx3", "*/ wd2 83147 100000"],
      ["dx4", "cos wd2 2700000"],
      ["dx5", "*/ wd2 55557 100000"],
      ["dx6", "*/ wd2 38268 100000"],
      ["dx7", "*/ wd2 19509 100000"],
      ["dy1", "*/ hd2 98079 100000"],
      ["dy2", "*/ hd2 92388 100000"],
      ["dy3", "*/ hd2 83147 100000"],
      ["dy4", "sin hd2 2700000"],
      ["dy5", "*/ hd2 55557 100000"],
      ["dy6", "*/ hd2 38268 100000"],
      ["dy7", "*/ hd2 19509 100000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc 0 dx4"],
      ["x5", "+- hc 0 dx5"],
      ["x6", "+- hc 0 dx6"],
      ["x7", "+- hc 0 dx7"],
      ["x8", "+- hc dx7 0"],
      ["x9", "+- hc dx6 0"],
      ["x10", "+- hc dx5 0"],
      ["x11", "+- hc dx4 0"],
      ["x12", "+- hc dx3 0"],
      ["x13", "+- hc dx2 0"],
      ["x14", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc 0 dy3"],
      ["y4", "+- vc 0 dy4"],
      ["y5", "+- vc 0 dy5"],
      ["y6", "+- vc 0 dy6"],
      ["y7", "+- vc 0 dy7"],
      ["y8", "+- vc dy7 0"],
      ["y9", "+- vc dy6 0"],
      ["y10", "+- vc dy5 0"],
      ["y11", "+- vc dy4 0"],
      ["y12", "+- vc dy3 0"],
      ["y13", "+- vc dy2 0"],
      ["y14", "+- vc dy1 0"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "*/ iwd2 99518 100000"],
      ["sdx2", "*/ iwd2 95694 100000"],
      ["sdx3", "*/ iwd2 88192 100000"],
      ["sdx4", "*/ iwd2 77301 100000"],
      ["sdx5", "*/ iwd2 63439 100000"],
      ["sdx6", "*/ iwd2 47140 100000"],
      ["sdx7", "*/ iwd2 29028 100000"],
      ["sdx8", "*/ iwd2 9802 100000"],
      ["sdy1", "*/ ihd2 99518 100000"],
      ["sdy2", "*/ ihd2 95694 100000"],
      ["sdy3", "*/ ihd2 88192 100000"],
      ["sdy4", "*/ ihd2 77301 100000"],
      ["sdy5", "*/ ihd2 63439 100000"],
      ["sdy6", "*/ ihd2 47140 100000"],
      ["sdy7", "*/ ihd2 29028 100000"],
      ["sdy8", "*/ ihd2 9802 100000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc 0 sdx3"],
      ["sx4", "+- hc 0 sdx4"],
      ["sx5", "+- hc 0 sdx5"],
      ["sx6", "+- hc 0 sdx6"],
      ["sx7", "+- hc 0 sdx7"],
      ["sx8", "+- hc 0 sdx8"],
      ["sx9", "+- hc sdx8 0"],
      ["sx10", "+- hc sdx7 0"],
      ["sx11", "+- hc sdx6 0"],
      ["sx12", "+- hc sdx5 0"],
      ["sx13", "+- hc sdx4 0"],
      ["sx14", "+- hc sdx3 0"],
      ["sx15", "+- hc sdx2 0"],
      ["sx16", "+- hc sdx1 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc 0 sdy3"],
      ["sy4", "+- vc 0 sdy4"],
      ["sy5", "+- vc 0 sdy5"],
      ["sy6", "+- vc 0 sdy6"],
      ["sy7", "+- vc 0 sdy7"],
      ["sy8", "+- vc 0 sdy8"],
      ["sy9", "+- vc sdy8 0"],
      ["sy10", "+- vc sdy7 0"],
      ["sy11", "+- vc sdy6 0"],
      ["sy12", "+- vc sdy5 0"],
      ["sy13", "+- vc sdy4 0"],
      ["sy14", "+- vc sdy3 0"],
      ["sy15", "+- vc sdy2 0"],
      ["sy16", "+- vc sdy1 0"],
      ["idx", "cos iwd2 2700000"],
      ["idy", "sin ihd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["it", "+- vc 0 idy"],
      ["ir", "+- hc idx 0"],
      ["ib", "+- vc idy 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy8"
      ],
      [
        "L",
        "x1",
        "y7"
      ],
      [
        "L",
        "sx2",
        "sy7"
      ],
      [
        "L",
        "x2",
        "y6"
      ],
      [
        "L",
        "sx3",
        "sy6"
      ],
      [
        "L",
        "x3",
        "y5"
      ],
      [
        "L",
        "sx4",
        "sy5"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "sx5",
        "sy4"
      ],
      [
        "L",
        "x5",
        "y3"
      ],
      [
        "L",
        "sx6",
        "sy3"
      ],
      [
        "L",
        "x6",
        "y2"
      ],
      [
        "L",
        "sx7",
        "sy2"
      ],
      [
        "L",
        "x7",
        "y1"
      ],
      [
        "L",
        "sx8",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx9",
        "sy1"
      ],
      [
        "L",
        "x8",
        "y1"
      ],
      [
        "L",
        "sx10",
        "sy2"
      ],
      [
        "L",
        "x9",
        "y2"
      ],
      [
        "L",
        "sx11",
        "sy3"
      ],
      [
        "L",
        "x10",
        "y3"
      ],
      [
        "L",
        "sx12",
        "sy4"
      ],
      [
        "L",
        "x11",
        "y4"
      ],
      [
        "L",
        "sx13",
        "sy5"
      ],
      [
        "L",
        "x12",
        "y5"
      ],
      [
        "L",
        "sx14",
        "sy6"
      ],
      [
        "L",
        "x13",
        "y6"
      ],
      [
        "L",
        "sx15",
        "sy7"
      ],
      [
        "L",
        "x14",
        "y7"
      ],
      [
        "L",
        "sx16",
        "sy8"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx16",
        "sy9"
      ],
      [
        "L",
        "x14",
        "y8"
      ],
      [
        "L",
        "sx15",
        "sy10"
      ],
      [
        "L",
        "x13",
        "y9"
      ],
      [
        "L",
        "sx14",
        "sy11"
      ],
      [
        "L",
        "x12",
        "y10"
      ],
      [
        "L",
        "sx13",
        "sy12"
      ],
      [
        "L",
        "x11",
        "y11"
      ],
      [
        "L",
        "sx12",
        "sy13"
      ],
      [
        "L",
        "x10",
        "y12"
      ],
      [
        "L",
        "sx11",
        "sy14"
      ],
      [
        "L",
        "x9",
        "y13"
      ],
      [
        "L",
        "sx10",
        "sy15"
      ],
      [
        "L",
        "x8",
        "y14"
      ],
      [
        "L",
        "sx9",
        "sy16"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx8",
        "sy16"
      ],
      [
        "L",
        "x7",
        "y14"
      ],
      [
        "L",
        "sx7",
        "sy15"
      ],
      [
        "L",
        "x6",
        "y13"
      ],
      [
        "L",
        "sx6",
        "sy14"
      ],
      [
        "L",
        "x5",
        "y12"
      ],
      [
        "L",
        "sx5",
        "sy13"
      ],
      [
        "L",
        "x4",
        "y11"
      ],
      [
        "L",
        "sx4",
        "sy12"
      ],
      [
        "L",
        "x3",
        "y10"
      ],
      [
        "L",
        "sx3",
        "sy11"
      ],
      [
        "L",
        "x2",
        "y9"
      ],
      [
        "L",
        "sx2",
        "sy10"
      ],
      [
        "L",
        "x1",
        "y8"
      ],
      [
        "L",
        "sx1",
        "sy9"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  star4: {
    av: [["adj", "val 12500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx", "cos iwd2 2700000"],
      ["sdy", "sin ihd2 2700000"],
      ["sx1", "+- hc 0 sdx"],
      ["sx2", "+- hc sdx 0"],
      ["sy1", "+- vc 0 sdy"],
      ["sy2", "+- vc sdy 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx2",
        "sy1"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx2",
        "sy2"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx1",
        "sy2"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx1",
      "sy1",
      "sx2",
      "sy2"
    ]
  },
  star5: {
    av: [
      ["adj", "val 19098"],
      ["hf", "val 105146"],
      ["vf", "val 110557"]
    ],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["swd2", "*/ wd2 hf 100000"],
      ["shd2", "*/ hd2 vf 100000"],
      ["svc", "*/ vc  vf 100000"],
      ["dx1", "cos swd2 1080000"],
      ["dx2", "cos swd2 18360000"],
      ["dy1", "sin shd2 1080000"],
      ["dy2", "sin shd2 18360000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "+- svc 0 dy1"],
      ["y2", "+- svc 0 dy2"],
      ["iwd2", "*/ swd2 a 50000"],
      ["ihd2", "*/ shd2 a 50000"],
      ["sdx1", "cos iwd2 20520000"],
      ["sdx2", "cos iwd2 3240000"],
      ["sdy1", "sin ihd2 3240000"],
      ["sdy2", "sin ihd2 20520000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc sdx2 0"],
      ["sx4", "+- hc sdx1 0"],
      ["sy1", "+- svc 0 sdy1"],
      ["sy2", "+- svc 0 sdy2"],
      ["sy3", "+- svc ihd2 0"],
      ["yAdj", "+- svc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y1"
      ],
      [
        "L",
        "sx2",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "sx4",
        "sy2"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "hc",
        "sy3"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "sx1",
        "sy2"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx1",
      "sy1",
      "sx4",
      "sy3"
    ]
  },
  star6: {
    av: [["adj", "val 28868"], ["hf", "val 115470"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["swd2", "*/ wd2 hf 100000"],
      ["dx1", "cos swd2 1800000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["y2", "+- vc hd4 0"],
      ["iwd2", "*/ swd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx2", "*/ iwd2 1 2"],
      ["sx1", "+- hc 0 iwd2"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc sdx2 0"],
      ["sx4", "+- hc iwd2 0"],
      ["sdy1", "sin ihd2 3600000"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc sdy1 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "hd4"
      ],
      [
        "L",
        "sx2",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "x2",
        "hd4"
      ],
      [
        "L",
        "sx4",
        "vc"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "sx3",
        "sy2"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx2",
        "sy2"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "sx1",
        "vc"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx1",
      "sy1",
      "sx4",
      "sy2"
    ]
  },
  star7: {
    av: [
      ["adj", "val 34601"],
      ["hf", "val 102572"],
      ["vf", "val 105210"]
    ],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["swd2", "*/ wd2 hf 100000"],
      ["shd2", "*/ hd2 vf 100000"],
      ["svc", "*/ vc  vf 100000"],
      ["dx1", "*/ swd2 97493 100000"],
      ["dx2", "*/ swd2 78183 100000"],
      ["dx3", "*/ swd2 43388 100000"],
      ["dy1", "*/ shd2 62349 100000"],
      ["dy2", "*/ shd2 22252 100000"],
      ["dy3", "*/ shd2 90097 100000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc 0 dx3"],
      ["x4", "+- hc dx3 0"],
      ["x5", "+- hc dx2 0"],
      ["x6", "+- hc dx1 0"],
      ["y1", "+- svc 0 dy1"],
      ["y2", "+- svc dy2 0"],
      ["y3", "+- svc dy3 0"],
      ["iwd2", "*/ swd2 a 50000"],
      ["ihd2", "*/ shd2 a 50000"],
      ["sdx1", "*/ iwd2 97493 100000"],
      ["sdx2", "*/ iwd2 78183 100000"],
      ["sdx3", "*/ iwd2 43388 100000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc 0 sdx3"],
      ["sx4", "+- hc sdx3 0"],
      ["sx5", "+- hc sdx2 0"],
      ["sx6", "+- hc sdx1 0"],
      ["sdy1", "*/ ihd2 90097 100000"],
      ["sdy2", "*/ ihd2 22252 100000"],
      ["sdy3", "*/ ihd2 62349 100000"],
      ["sy1", "+- svc 0 sdy1"],
      ["sy2", "+- svc 0 sdy2"],
      ["sy3", "+- svc sdy3 0"],
      ["sy4", "+- svc ihd2 0"],
      ["yAdj", "+- svc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x1",
        "y2"
      ],
      [
        "L",
        "sx1",
        "sy2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx4",
        "sy1"
      ],
      [
        "L",
        "x5",
        "y1"
      ],
      [
        "L",
        "sx6",
        "sy2"
      ],
      [
        "L",
        "x6",
        "y2"
      ],
      [
        "L",
        "sx5",
        "sy3"
      ],
      [
        "L",
        "x4",
        "y3"
      ],
      [
        "L",
        "hc",
        "sy4"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "sx2",
        "sy3"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx2",
      "sy1",
      "sx5",
      "sy3"
    ]
  },
  star8: {
    av: [["adj", "val 37500"]],
    gd: [
      ["a", "pin 0 adj 50000"],
      ["dx1", "cos wd2 2700000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["dy1", "sin hd2 2700000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["iwd2", "*/ wd2 a 50000"],
      ["ihd2", "*/ hd2 a 50000"],
      ["sdx1", "*/ iwd2 92388 100000"],
      ["sdx2", "*/ iwd2 38268 100000"],
      ["sdy1", "*/ ihd2 92388 100000"],
      ["sdy2", "*/ ihd2 38268 100000"],
      ["sx1", "+- hc 0 sdx1"],
      ["sx2", "+- hc 0 sdx2"],
      ["sx3", "+- hc sdx2 0"],
      ["sx4", "+- hc sdx1 0"],
      ["sy1", "+- vc 0 sdy1"],
      ["sy2", "+- vc 0 sdy2"],
      ["sy3", "+- vc sdy2 0"],
      ["sy4", "+- vc sdy1 0"],
      ["yAdj", "+- vc 0 ihd2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "sx1",
        "sy2"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "sx2",
        "sy1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "sx3",
        "sy1"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "sx4",
        "sy2"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "sx4",
        "sy3"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "sx3",
        "sy4"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "sx2",
        "sy4"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      [
        "L",
        "sx1",
        "sy3"
      ],
      ["Z"]
    ] }],
    rect: [
      "sx1",
      "sy1",
      "sx4",
      "sy4"
    ]
  },
  straightConnector1: {
    av: [],
    gd: [],
    paths: [{
      commands: [[
        "M",
        "l",
        "t"
      ], [
        "L",
        "r",
        "b"
      ]],
      fill: "none"
    }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  stripedRightArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 84375 w ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["x4", "*/ ss 5 32"],
      ["dx5", "*/ ss a2 100000"],
      ["x5", "+- r 0 dx5"],
      ["dy1", "*/ h a1 200000"],
      ["y1", "+- vc 0 dy1"],
      ["y2", "+- vc dy1 0"],
      ["dx6", "*/ dy1 dx5 hd2"],
      ["x6", "+- r 0 dx6"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y1"
      ],
      [
        "L",
        "ssd32",
        "y1"
      ],
      [
        "L",
        "ssd32",
        "y2"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      ["Z"],
      [
        "M",
        "ssd16",
        "y1"
      ],
      [
        "L",
        "ssd8",
        "y1"
      ],
      [
        "L",
        "ssd8",
        "y2"
      ],
      [
        "L",
        "ssd16",
        "y2"
      ],
      ["Z"],
      [
        "M",
        "x4",
        "y1"
      ],
      [
        "L",
        "x5",
        "y1"
      ],
      [
        "L",
        "x5",
        "t"
      ],
      [
        "L",
        "r",
        "vc"
      ],
      [
        "L",
        "x5",
        "b"
      ],
      [
        "L",
        "x5",
        "y2"
      ],
      [
        "L",
        "x4",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x4",
      "y1",
      "x6",
      "y2"
    ]
  },
  sun: {
    av: [["adj", "val 25000"]],
    gd: [
      ["a", "pin 12500 adj 46875"],
      ["g0", "+- 50000 0 a"],
      ["g1", "*/ g0 30274 32768"],
      ["g2", "*/ g0 12540 32768"],
      ["g3", "+- g1 50000 0"],
      ["g4", "+- g2 50000 0"],
      ["g5", "+- 50000 0 g1"],
      ["g6", "+- 50000 0 g2"],
      ["g7", "*/ g0 23170 32768"],
      ["g8", "+- 50000 g7 0"],
      ["g9", "+- 50000 0 g7"],
      ["g10", "*/ g5 3 4"],
      ["g11", "*/ g6 3 4"],
      ["g12", "+- g10 3662 0"],
      ["g13", "+- g11 3662 0"],
      ["g14", "+- g11 12500 0"],
      ["g15", "+- 100000 0 g10"],
      ["g16", "+- 100000 0 g12"],
      ["g17", "+- 100000 0 g13"],
      ["g18", "+- 100000 0 g14"],
      ["ox1", "*/ w 18436 21600"],
      ["oy1", "*/ h 3163 21600"],
      ["ox2", "*/ w 3163 21600"],
      ["oy2", "*/ h 18436 21600"],
      ["x8", "*/ w g8 100000"],
      ["x9", "*/ w g9 100000"],
      ["x10", "*/ w g10 100000"],
      ["x12", "*/ w g12 100000"],
      ["x13", "*/ w g13 100000"],
      ["x14", "*/ w g14 100000"],
      ["x15", "*/ w g15 100000"],
      ["x16", "*/ w g16 100000"],
      ["x17", "*/ w g17 100000"],
      ["x18", "*/ w g18 100000"],
      ["x19", "*/ w a 100000"],
      ["wR", "*/ w g0 100000"],
      ["hR", "*/ h g0 100000"],
      ["y8", "*/ h g8 100000"],
      ["y9", "*/ h g9 100000"],
      ["y10", "*/ h g10 100000"],
      ["y12", "*/ h g12 100000"],
      ["y13", "*/ h g13 100000"],
      ["y14", "*/ h g14 100000"],
      ["y15", "*/ h g15 100000"],
      ["y16", "*/ h g16 100000"],
      ["y17", "*/ h g17 100000"],
      ["y18", "*/ h g18 100000"]
    ],
    paths: [{ commands: [
      [
        "M",
        "r",
        "vc"
      ],
      [
        "L",
        "x15",
        "y18"
      ],
      [
        "L",
        "x15",
        "y14"
      ],
      ["Z"],
      [
        "M",
        "ox1",
        "oy1"
      ],
      [
        "L",
        "x16",
        "y13"
      ],
      [
        "L",
        "x17",
        "y12"
      ],
      ["Z"],
      [
        "M",
        "hc",
        "t"
      ],
      [
        "L",
        "x18",
        "y10"
      ],
      [
        "L",
        "x14",
        "y10"
      ],
      ["Z"],
      [
        "M",
        "ox2",
        "oy1"
      ],
      [
        "L",
        "x13",
        "y12"
      ],
      [
        "L",
        "x12",
        "y13"
      ],
      ["Z"],
      [
        "M",
        "l",
        "vc"
      ],
      [
        "L",
        "x10",
        "y14"
      ],
      [
        "L",
        "x10",
        "y18"
      ],
      ["Z"],
      [
        "M",
        "ox2",
        "oy2"
      ],
      [
        "L",
        "x12",
        "y17"
      ],
      [
        "L",
        "x13",
        "y16"
      ],
      ["Z"],
      [
        "M",
        "hc",
        "b"
      ],
      [
        "L",
        "x14",
        "y15"
      ],
      [
        "L",
        "x18",
        "y15"
      ],
      ["Z"],
      [
        "M",
        "ox1",
        "oy2"
      ],
      [
        "L",
        "x17",
        "y16"
      ],
      [
        "L",
        "x16",
        "y17"
      ],
      ["Z"],
      [
        "M",
        "x19",
        "vc"
      ],
      [
        "A",
        "wR",
        "hR",
        "cd2",
        "21600000"
      ],
      ["Z"]
    ] }],
    rect: [
      "x9",
      "y9",
      "x8",
      "y8"
    ]
  },
  swooshArrow: {
    av: [["adj1", "val 25000"], ["adj2", "val 16667"]],
    gd: [
      ["a1", "pin 1 adj1 75000"],
      ["maxAdj2", "*/ 70000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["ad1", "*/ h a1 100000"],
      ["ad2", "*/ ss a2 100000"],
      ["xB", "+- r 0 ad2"],
      ["yB", "+- t ssd8 0"],
      ["alfa", "*/ cd4 1 14"],
      ["dx0", "tan ssd8 alfa"],
      ["xC", "+- xB 0 dx0"],
      ["dx1", "tan ad1 alfa"],
      ["yF", "+- yB ad1 0"],
      ["xF", "+- xB dx1 0"],
      ["xE", "+- xF dx0 0"],
      ["yE", "+- yF ssd8 0"],
      ["dy2", "+- yE 0 t"],
      ["dy22", "*/ dy2 1 2"],
      ["dy3", "*/ h 1 20"],
      ["yD", "+- t dy22 dy3"],
      ["dy4", "*/ hd6 1 1"],
      ["yP1", "+- hd6 dy4 0"],
      ["xP1", "val wd6"],
      ["dy5", "*/ hd6 1 2"],
      ["yP2", "+- yF dy5 0"],
      ["xP2", "val wd4"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "Q",
        "xP1",
        "yP1",
        "xB",
        "yB"
      ],
      [
        "L",
        "xC",
        "t"
      ],
      [
        "L",
        "r",
        "yD"
      ],
      [
        "L",
        "xE",
        "yE"
      ],
      [
        "L",
        "xF",
        "yF"
      ],
      [
        "Q",
        "xP2",
        "yP2",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  teardrop: {
    av: [["adj", "val 100000"]],
    gd: [
      ["a", "pin 0 adj 200000"],
      ["r2", "sqrt 2"],
      ["tw", "*/ wd2 r2 1"],
      ["th", "*/ hd2 r2 1"],
      ["sw", "*/ tw a 100000"],
      ["sh", "*/ th a 100000"],
      ["dx1", "cos sw 2700000"],
      ["dy1", "sin sh 2700000"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc 0 dy1"],
      ["x2", "+/ hc x1 2"],
      ["y2", "+/ vc y1 2"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd2",
        "cd4"
      ],
      [
        "Q",
        "x2",
        "t",
        "x1",
        "y1"
      ],
      [
        "Q",
        "r",
        "y2",
        "r",
        "vc"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "0",
        "cd4"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "cd4",
        "cd4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  trapezoid: {
    av: [["adj", "val 25000"]],
    gd: [
      ["maxAdj", "*/ 50000 w ss"],
      ["a", "pin 0 adj maxAdj"],
      ["x1", "*/ ss a 200000"],
      ["x2", "*/ ss a 100000"],
      ["x3", "+- r 0 x2"],
      ["x4", "+- r 0 x1"],
      ["il", "*/ wd3 a maxAdj"],
      ["it", "*/ hd3 a maxAdj"],
      ["ir", "+- r 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "x3",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "b"
    ]
  },
  triangle: {
    av: [["adj", "val 50000"]],
    gd: [
      ["a", "pin 0 adj 100000"],
      ["x1", "*/ w a 200000"],
      ["x2", "*/ w a 100000"],
      ["x3", "+- x1 wd2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "vc",
      "x3",
      "b"
    ]
  },
  upArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 64977"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 100000 h ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss h"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dx1", "*/ ss a2 100000"],
      ["dx2", "*/ ss a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "*/ ss a3 100000"],
      ["dy2", "*/ h a4 100000"],
      ["y2", "+- b 0 dy2"],
      ["y3", "+/ y2 b 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "y2",
      "r",
      "b"
    ]
  },
  upDownArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 50000 h ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["y2", "*/ ss a2 100000"],
      ["y3", "+- b 0 y2"],
      ["dx1", "*/ w a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["dy1", "*/ x1 y2 wd2"],
      ["y1", "+- y2 0 dy1"],
      ["y4", "+- y3 dy1 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "r",
        "y3"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "l",
        "y3"
      ],
      [
        "L",
        "x1",
        "y3"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x2",
      "y4"
    ]
  },
  upDownArrowCallout: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 48123"]
    ],
    gd: [
      ["maxAdj2", "*/ 50000 w ss"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["maxAdj3", "*/ 50000 h ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q2", "*/ a3 ss hd2"],
      ["maxAdj4", "+- 100000 0 q2"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["dx1", "*/ ss a2 100000"],
      ["dx2", "*/ ss a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc 0 dx2"],
      ["x3", "+- hc dx2 0"],
      ["x4", "+- hc dx1 0"],
      ["y1", "*/ ss a3 100000"],
      ["y4", "+- b 0 y1"],
      ["dy2", "*/ h a4 200000"],
      ["y2", "+- vc 0 dy2"],
      ["y3", "+- vc dy2 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "y1"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "x4",
        "y1"
      ],
      [
        "L",
        "x3",
        "y1"
      ],
      [
        "L",
        "x3",
        "y2"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "r",
        "y3"
      ],
      [
        "L",
        "x3",
        "y3"
      ],
      [
        "L",
        "x3",
        "y4"
      ],
      [
        "L",
        "x4",
        "y4"
      ],
      [
        "L",
        "hc",
        "b"
      ],
      [
        "L",
        "x1",
        "y4"
      ],
      [
        "L",
        "x2",
        "y4"
      ],
      [
        "L",
        "x2",
        "y3"
      ],
      [
        "L",
        "l",
        "y3"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "y2",
      "r",
      "y3"
    ]
  },
  uturnArrow: {
    av: [
      ["adj1", "val 25000"],
      ["adj2", "val 25000"],
      ["adj3", "val 25000"],
      ["adj4", "val 43750"],
      ["adj5", "val 75000"]
    ],
    gd: [
      ["a2", "pin 0 adj2 25000"],
      ["maxAdj1", "*/ a2 2 1"],
      ["a1", "pin 0 adj1 maxAdj1"],
      ["q2", "*/ a1 ss h"],
      ["q3", "+- 100000 0 q2"],
      ["maxAdj3", "*/ q3 h ss"],
      ["a3", "pin 0 adj3 maxAdj3"],
      ["q1", "+- a3 a1 0"],
      ["minAdj5", "*/ q1 ss h"],
      ["a5", "pin minAdj5 adj5 100000"],
      ["th", "*/ ss a1 100000"],
      ["aw2", "*/ ss a2 100000"],
      ["th2", "*/ th 1 2"],
      ["dh2", "+- aw2 0 th2"],
      ["y5", "*/ h a5 100000"],
      ["ah", "*/ ss a3 100000"],
      ["y4", "+- y5 0 ah"],
      ["x9", "+- r 0 dh2"],
      ["bw", "*/ x9 1 2"],
      ["bs", "min bw y4"],
      ["maxAdj4", "*/ bs 100000 ss"],
      ["a4", "pin 0 adj4 maxAdj4"],
      ["bd", "*/ ss a4 100000"],
      ["bd3", "+- bd 0 th"],
      ["bd2", "max bd3 0"],
      ["x3", "+- th bd2 0"],
      ["x8", "+- r 0 aw2"],
      ["x6", "+- x8 0 aw2"],
      ["x7", "+- x6 dh2 0"],
      ["x4", "+- x9 0 bd"],
      ["x5", "+- x7 0 bd2"],
      ["cx", "+/ th x7 2"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "b"
      ],
      [
        "L",
        "l",
        "bd"
      ],
      [
        "A",
        "bd",
        "bd",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "x4",
        "t"
      ],
      [
        "A",
        "bd",
        "bd",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "x9",
        "y4"
      ],
      [
        "L",
        "r",
        "y4"
      ],
      [
        "L",
        "x8",
        "y5"
      ],
      [
        "L",
        "x6",
        "y4"
      ],
      [
        "L",
        "x7",
        "y4"
      ],
      [
        "L",
        "x7",
        "x3"
      ],
      [
        "A",
        "bd2",
        "bd2",
        "0",
        "-5400000"
      ],
      [
        "L",
        "x3",
        "th"
      ],
      [
        "A",
        "bd2",
        "bd2",
        "3cd4",
        "-5400000"
      ],
      [
        "L",
        "th",
        "b"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  verticalScroll: {
    av: [["adj", "val 12500"]],
    gd: [
      ["a", "pin 0 adj 25000"],
      ["ch", "*/ ss a 100000"],
      ["ch2", "*/ ch 1 2"],
      ["ch4", "*/ ch 1 4"],
      ["x3", "+- ch ch2 0"],
      ["x4", "+- ch ch 0"],
      ["x6", "+- r 0 ch"],
      ["x7", "+- r 0 ch2"],
      ["x5", "+- x6 0 ch2"],
      ["y3", "+- b 0 ch"],
      ["y4", "+- b 0 ch2"]
    ],
    paths: [
      {
        commands: [
          [
            "M",
            "ch2",
            "b"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          [
            "L",
            "ch2",
            "y4"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd4",
            "-10800000"
          ],
          [
            "L",
            "ch",
            "y3"
          ],
          [
            "L",
            "ch",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x7",
            "t"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x6",
            "ch"
          ],
          [
            "L",
            "x6",
            "y4"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          ["Z"],
          [
            "M",
            "x4",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd4",
            "cd2"
          ],
          ["Z"]
        ],
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "x4",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd4",
            "cd2"
          ],
          ["Z"],
          [
            "M",
            "ch",
            "y4"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "3cd4"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "3cd4",
            "cd2"
          ],
          ["Z"]
        ],
        fill: "darkenLess",
        stroke: false
      },
      {
        commands: [
          [
            "M",
            "ch",
            "y3"
          ],
          [
            "L",
            "ch",
            "ch2"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd2",
            "cd4"
          ],
          [
            "L",
            "x7",
            "t"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "x6",
            "ch"
          ],
          [
            "L",
            "x6",
            "y4"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "0",
            "cd4"
          ],
          [
            "L",
            "ch2",
            "b"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "cd2"
          ],
          ["Z"],
          [
            "M",
            "x3",
            "t"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "3cd4",
            "cd2"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "cd4",
            "cd2"
          ],
          [
            "L",
            "x4",
            "ch2"
          ],
          [
            "M",
            "x6",
            "ch"
          ],
          [
            "L",
            "x3",
            "ch"
          ],
          [
            "M",
            "ch2",
            "y3"
          ],
          [
            "A",
            "ch4",
            "ch4",
            "3cd4",
            "cd2"
          ],
          [
            "L",
            "ch",
            "y4"
          ],
          [
            "M",
            "ch2",
            "b"
          ],
          [
            "A",
            "ch2",
            "ch2",
            "cd4",
            "-5400000"
          ],
          [
            "L",
            "ch",
            "y3"
          ]
        ],
        fill: "none"
      }
    ],
    rect: [
      "ch",
      "ch",
      "x6",
      "y4"
    ]
  },
  wave: {
    av: [["adj1", "val 12500"], ["adj2", "val 0"]],
    gd: [
      ["a1", "pin 0 adj1 20000"],
      ["a2", "pin -10000 adj2 10000"],
      ["y1", "*/ h a1 100000"],
      ["dy2", "*/ y1 10 3"],
      ["y2", "+- y1 0 dy2"],
      ["y3", "+- y1 dy2 0"],
      ["y4", "+- b 0 y1"],
      ["y5", "+- y4 0 dy2"],
      ["y6", "+- y4 dy2 0"],
      ["dx1", "*/ w a2 100000"],
      ["of2", "*/ w a2 50000"],
      ["x1", "abs dx1"],
      ["dx2", "?: of2 0 of2"],
      ["x2", "+- l 0 dx2"],
      ["dx5", "?: of2 of2 0"],
      ["x5", "+- r 0 dx5"],
      ["dx3", "+/ dx2 x5 3"],
      ["x3", "+- x2 dx3 0"],
      ["x4", "+/ x3 x5 2"],
      ["x6", "+- l dx5 0"],
      ["x10", "+- r dx2 0"],
      ["x7", "+- x6 dx3 0"],
      ["x8", "+/ x7 x10 2"],
      ["x9", "+- r 0 x1"],
      ["xAdj", "+- hc dx1 0"],
      ["xAdj2", "+- hc 0 dx1"],
      ["il", "max x2 x6"],
      ["ir", "min x5 x10"],
      ["it", "*/ h a1 50000"],
      ["ib", "+- b 0 it"]
    ],
    paths: [{ commands: [
      [
        "M",
        "x2",
        "y1"
      ],
      [
        "C",
        "x3",
        "y2",
        "x4",
        "y3",
        "x5",
        "y1"
      ],
      [
        "L",
        "x10",
        "y4"
      ],
      [
        "C",
        "x8",
        "y6",
        "x7",
        "y5",
        "x6",
        "y4"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  wedgeEllipseCallout: {
    av: [["adj1", "val -20833"], ["adj2", "val 62500"]],
    gd: [
      ["dxPos", "*/ w adj1 100000"],
      ["dyPos", "*/ h adj2 100000"],
      ["xPos", "+- hc dxPos 0"],
      ["yPos", "+- vc dyPos 0"],
      ["sdx", "*/ dxPos h 1"],
      ["sdy", "*/ dyPos w 1"],
      ["pang", "at2 sdx sdy"],
      ["stAng", "+- pang 660000 0"],
      ["enAng", "+- pang 0 660000"],
      ["dx1", "cos wd2 stAng"],
      ["dy1", "sin hd2 stAng"],
      ["x1", "+- hc dx1 0"],
      ["y1", "+- vc dy1 0"],
      ["dx2", "cos wd2 enAng"],
      ["dy2", "sin hd2 enAng"],
      ["x2", "+- hc dx2 0"],
      ["y2", "+- vc dy2 0"],
      ["stAng1", "at2 dx1 dy1"],
      ["enAng1", "at2 dx2 dy2"],
      ["swAng1", "+- enAng1 0 stAng1"],
      ["swAng2", "+- swAng1 21600000 0"],
      ["swAng", "?: swAng1 swAng1 swAng2"],
      ["idx", "cos wd2 2700000"],
      ["idy", "sin hd2 2700000"],
      ["il", "+- hc 0 idx"],
      ["ir", "+- hc idx 0"],
      ["it", "+- vc 0 idy"],
      ["ib", "+- vc idy 0"]
    ],
    paths: [{ commands: [
      [
        "M",
        "xPos",
        "yPos"
      ],
      [
        "L",
        "x1",
        "y1"
      ],
      [
        "A",
        "wd2",
        "hd2",
        "stAng1",
        "swAng"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "it",
      "ir",
      "ib"
    ]
  },
  wedgeRectCallout: {
    av: [["adj1", "val -20833"], ["adj2", "val 62500"]],
    gd: [
      ["dxPos", "*/ w adj1 100000"],
      ["dyPos", "*/ h adj2 100000"],
      ["xPos", "+- hc dxPos 0"],
      ["yPos", "+- vc dyPos 0"],
      ["dx", "+- xPos 0 hc"],
      ["dy", "+- yPos 0 vc"],
      ["dq", "*/ dxPos h w"],
      ["ady", "abs dyPos"],
      ["adq", "abs dq"],
      ["dz", "+- ady 0 adq"],
      ["xg1", "?: dxPos 7 2"],
      ["xg2", "?: dxPos 10 5"],
      ["x1", "*/ w xg1 12"],
      ["x2", "*/ w xg2 12"],
      ["yg1", "?: dyPos 7 2"],
      ["yg2", "?: dyPos 10 5"],
      ["y1", "*/ h yg1 12"],
      ["y2", "*/ h yg2 12"],
      ["t1", "?: dxPos l xPos"],
      ["xl", "?: dz l t1"],
      ["t2", "?: dyPos x1 xPos"],
      ["xt", "?: dz t2 x1"],
      ["t3", "?: dxPos xPos r"],
      ["xr", "?: dz r t3"],
      ["t4", "?: dyPos xPos x1"],
      ["xb", "?: dz t4 x1"],
      ["t5", "?: dxPos y1 yPos"],
      ["yl", "?: dz y1 t5"],
      ["t6", "?: dyPos t yPos"],
      ["yt", "?: dz t6 t"],
      ["t7", "?: dxPos yPos y1"],
      ["yr", "?: dz y1 t7"],
      ["t8", "?: dyPos yPos b"],
      ["yb", "?: dz t8 b"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "t"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "xt",
        "yt"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "r",
        "t"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "xr",
        "yr"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "r",
        "b"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "xb",
        "yb"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "l",
        "b"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      [
        "L",
        "xl",
        "yl"
      ],
      [
        "L",
        "l",
        "y1"
      ],
      ["Z"]
    ] }],
    rect: [
      "l",
      "t",
      "r",
      "b"
    ]
  },
  wedgeRoundRectCallout: {
    av: [
      ["adj1", "val -20833"],
      ["adj2", "val 62500"],
      ["adj3", "val 16667"]
    ],
    gd: [
      ["dxPos", "*/ w adj1 100000"],
      ["dyPos", "*/ h adj2 100000"],
      ["xPos", "+- hc dxPos 0"],
      ["yPos", "+- vc dyPos 0"],
      ["dq", "*/ dxPos h w"],
      ["ady", "abs dyPos"],
      ["adq", "abs dq"],
      ["dz", "+- ady 0 adq"],
      ["xg1", "?: dxPos 7 2"],
      ["xg2", "?: dxPos 10 5"],
      ["x1", "*/ w xg1 12"],
      ["x2", "*/ w xg2 12"],
      ["yg1", "?: dyPos 7 2"],
      ["yg2", "?: dyPos 10 5"],
      ["y1", "*/ h yg1 12"],
      ["y2", "*/ h yg2 12"],
      ["t1", "?: dxPos l xPos"],
      ["xl", "?: dz l t1"],
      ["t2", "?: dyPos x1 xPos"],
      ["xt", "?: dz t2 x1"],
      ["t3", "?: dxPos xPos r"],
      ["xr", "?: dz r t3"],
      ["t4", "?: dyPos xPos x1"],
      ["xb", "?: dz t4 x1"],
      ["t5", "?: dxPos y1 yPos"],
      ["yl", "?: dz y1 t5"],
      ["t6", "?: dyPos t yPos"],
      ["yt", "?: dz t6 t"],
      ["t7", "?: dxPos yPos y1"],
      ["yr", "?: dz y1 t7"],
      ["t8", "?: dyPos yPos b"],
      ["yb", "?: dz t8 b"],
      ["u1", "*/ ss adj3 100000"],
      ["u2", "+- r 0 u1"],
      ["v2", "+- b 0 u1"],
      ["il", "*/ u1 29289 100000"],
      ["ir", "+- r 0 il"],
      ["ib", "+- b 0 il"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "u1"
      ],
      [
        "A",
        "u1",
        "u1",
        "cd2",
        "cd4"
      ],
      [
        "L",
        "x1",
        "t"
      ],
      [
        "L",
        "xt",
        "yt"
      ],
      [
        "L",
        "x2",
        "t"
      ],
      [
        "L",
        "u2",
        "t"
      ],
      [
        "A",
        "u1",
        "u1",
        "3cd4",
        "cd4"
      ],
      [
        "L",
        "r",
        "y1"
      ],
      [
        "L",
        "xr",
        "yr"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "r",
        "v2"
      ],
      [
        "A",
        "u1",
        "u1",
        "0",
        "cd4"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "xb",
        "yb"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "u1",
        "b"
      ],
      [
        "A",
        "u1",
        "u1",
        "cd4",
        "cd4"
      ],
      [
        "L",
        "l",
        "y2"
      ],
      [
        "L",
        "xl",
        "yl"
      ],
      [
        "L",
        "l",
        "y1"
      ],
      ["Z"]
    ] }],
    rect: [
      "il",
      "il",
      "ir",
      "ib"
    ]
  },
  upArrow: {
    av: [["adj1", "val 50000"], ["adj2", "val 50000"]],
    gd: [
      ["maxAdj2", "*/ 100000 h ss"],
      ["a1", "pin 0 adj1 100000"],
      ["a2", "pin 0 adj2 maxAdj2"],
      ["dy2", "*/ ss a2 100000"],
      ["y2", "+- t dy2 0"],
      ["dx1", "*/ w a1 200000"],
      ["x1", "+- hc 0 dx1"],
      ["x2", "+- hc dx1 0"],
      ["dy1", "*/ x1 dy2 wd2"],
      ["y1", "+- y2 0 dy1"]
    ],
    paths: [{ commands: [
      [
        "M",
        "l",
        "y2"
      ],
      [
        "L",
        "hc",
        "t"
      ],
      [
        "L",
        "r",
        "y2"
      ],
      [
        "L",
        "x2",
        "y2"
      ],
      [
        "L",
        "x2",
        "b"
      ],
      [
        "L",
        "x1",
        "b"
      ],
      [
        "L",
        "x1",
        "y2"
      ],
      ["Z"]
    ] }],
    rect: [
      "x1",
      "y1",
      "x2",
      "b"
    ]
  }
};
var point$1 = (x, y, guides) => ({
  x: resolveToken(x, guides),
  y: resolveToken(y, guides)
});
var evalCommand = (command, guides) => {
  const [op, ...args] = command;
  const arg2 = (index) => {
    const value = args[index];
    if (value === void 0) throw new GeomEvalError(`preset command ${op} is missing operands`);
    return value;
  };
  switch (op) {
    case "M":
      return {
        kind: "moveTo",
        pt: point$1(arg2(0), arg2(1), guides)
      };
    case "L":
      return {
        kind: "lnTo",
        pt: point$1(arg2(0), arg2(1), guides)
      };
    case "A":
      return {
        kind: "arcTo",
        wR: resolveToken(arg2(0), guides),
        hR: resolveToken(arg2(1), guides),
        stAng: resolveToken(arg2(2), guides),
        swAng: resolveToken(arg2(3), guides)
      };
    case "Q":
      return {
        kind: "quadBezTo",
        pts: [point$1(arg2(0), arg2(1), guides), point$1(arg2(2), arg2(3), guides)]
      };
    case "C":
      return {
        kind: "cubicBezTo",
        pts: [
          point$1(arg2(0), arg2(1), guides),
          point$1(arg2(2), arg2(3), guides),
          point$1(arg2(4), arg2(5), guides)
        ]
      };
    case "Z":
      return { kind: "close" };
    default:
      throw new GeomEvalError(`unknown preset command: ${op}`);
  }
};
var evaluatePresetGeometry = (preset, w, h, adjust) => {
  if (!Object.hasOwn(PRESET_GEOMETRY, preset)) return null;
  const definition = PRESET_GEOMETRY[preset];
  const guides = builtinGuides(w, h);
  for (const [name2, fmla] of definition.av) guides.set(name2, Object.hasOwn(adjust, name2) ? adjust[name2] : evalFormula(fmla, guides));
  for (const [name2, fmla] of definition.gd) guides.set(name2, evalFormula(fmla, guides));
  let textRect = null;
  if (definition.rect) {
    const [l, t, r2, b] = definition.rect.map((token) => resolveToken(token, guides));
    textRect = {
      l,
      t,
      r: r2,
      b
    };
  }
  return {
    paths: definition.paths.map((path) => ({
      w: path.w ?? null,
      h: path.h ?? null,
      fill: path.fill ?? "norm",
      stroke: path.stroke ?? true,
      commands: path.commands.map((command) => evalCommand(command, guides))
    })),
    textRect
  };
};
NS.dml;
var NAME_RPR$5 = qname("a", "rPr", NS.dml);
var NAME_HLINK_CLICK$1 = qname("a", "hlinkClick", NS.dml);
var ATTR_R_ID$3 = qname("r", "id", NS.officeDocRels);
var NAME_BLIP_FILL$1 = qname("p", "blipFill", NS.pml);
var NAME_BLIP$1 = qname("a", "blip", NS.dml);
var ATTR_R_EMBED$2 = qname("r", "embed", NS.officeDocRels);
var getPictureEmbedRId = (picElement) => {
  const blipFill = firstChildElement(picElement, NAME_BLIP_FILL$1);
  if (blipFill === null) return null;
  const blip = firstChildElement(blipFill, NAME_BLIP$1);
  if (blip === null) return null;
  return getAttrValue(blip, ATTR_R_EMBED$2);
};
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
var ensureTransform = (shape, kind) => {
  if (kind === "graphicFrame") {
    let xfrm2 = firstChildElement(shape, NAME_P_XFRM$1);
    if (xfrm2 === null) {
      xfrm2 = elem(NAME_P_XFRM$1);
      const idx = shape.children.findIndex((c2) => c2.kind === "element" && c2.name.namespaceURI === NS.pml && c2.name.localName === "nvGraphicFramePr");
      shape.children.splice(idx + 1, 0, xfrm2);
    }
    return xfrm2;
  }
  const hostName = kind === "group" ? NAME_GRP_SP_PR$3 : NAME_SP_PR$7;
  let host = firstChildElement(shape, hostName);
  if (host === null) {
    host = elem(hostName);
    shape.children.push(host);
  }
  let xfrm = firstChildElement(host, NAME_A_XFRM$5);
  if (xfrm === null) {
    xfrm = elem(NAME_A_XFRM$5);
    host.children.unshift(xfrm);
  }
  return xfrm;
};
var ATTR_ROT = qname("", "rot", "");
var ATTR_FLIP_H$1 = qname("", "flipH", "");
var ATTR_FLIP_V$1 = qname("", "flipV", "");
var setRotation = (shape, kind, degrees) => {
  const xfrm = ensureTransform(shape, kind);
  const normalized = (degrees % 360 + 360) % 360;
  const value = Math.round(normalized * 6e4);
  xfrm.attrs = xfrm.attrs.filter((a) => a.name.localName !== "rot");
  if (value !== 0) xfrm.attrs.push(attr(ATTR_ROT, String(value)));
};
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
  let text3 = "";
  if (kind === "shape") {
    const txBody = firstChildElement(element, NAME_TX_BODY$11);
    if (txBody !== null) text3 = textBodyText(txBody);
  }
  return {
    kind,
    id: id2,
    name: name2,
    placeholderType,
    placeholderIdx,
    text: text3,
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
  const spPrChildren2 = [xfrm, prstGeom];
  if (hasExplicitLine) {
    const ln2 = elem(NAME_LN, {
      attrs: opts.widthEmu !== void 0 ? [attr(ATTR_W$1, String(lineWidthEmu(opts.widthEmu, "addSlideLine: widthEmu")))] : [],
      children: opts.color !== void 0 ? [elem(NAME_SOLID_FILL$3, { children: [buildColorElement(opts.color)] })] : []
    });
    spPrChildren2.push(ln2);
  }
  const children = [nvCxnSpPr, elem(NAME_SP_PR$3, { children: spPrChildren2 })];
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
var buildPicture = (opts) => {
  const name2 = opts.name ?? `Picture ${opts.id}`;
  const cNvPicPr = elem(NAME_C_NV_PIC_PR, { children: [elem(NAME_PIC_LOCKS, { attrs: opts.lockAspect ?? true ? [attr(ATTR_NO_CHANGE_ASPECT$1, "1")] : [] })] });
  return elem(NAME_PIC, { children: [
    elem(NAME_NV_PIC_PR$2, { children: [
      elem(NAME_C_NV_PR$3, { attrs: [attr(ATTR_ID$13, String(opts.id)), attr(ATTR_NAME$9, name2)] }),
      cNvPicPr,
      elem(NAME_NV_PR$6)
    ] }),
    elem(NAME_BLIP_FILL, { children: [elem(NAME_BLIP, { attrs: [attr(ATTR_R_EMBED$1, opts.rEmbed)] }), elem(NAME_STRETCH, { children: [elem(NAME_FILL_RECT)] })] }),
    elem(NAME_SP_PR$2, { children: [elem(NAME_A_XFRM, { children: [elem(NAME_OFF$3, { attrs: [attr(ATTR_X$4, String(emuCoordinate(opts.x, "addSlideImage: x"))), attr(ATTR_Y$4, String(emuCoordinate(opts.y, "addSlideImage: y")))] }), elem(NAME_EXT$7, { attrs: [attr(ATTR_CX$3, String(emuExtent(opts.w, "addSlideImage: w"))), attr(ATTR_CY$3, String(emuExtent(opts.h, "addSlideImage: h")))] })] }), elem(NAME_PRST_GEOM, {
      attrs: [attr(ATTR_PRST$1, "rect")],
      children: [elem(NAME_AV_LST)]
    })] })
  ] });
};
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
  const solidFill2 = elem(NAME_SOLID_FILL$2, { children: [elem(NAME_SRGB_CLR$2, { attrs: [attr(ATTR_VAL$8, (textColorHex.startsWith("#") ? textColorHex.slice(1) : textColorHex).toUpperCase())] })] });
  return elem(NAME_RPR$2, {
    attrs: [langAttr],
    children: [solidFill2]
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
    const r2 = rows[i];
    if (!r2) throw new Error(`addSlideTable: row ${i} is missing`);
    if (r2.length !== colCount) throw new Error(`addSlideTable: row ${i} has ${r2.length} cells; expected ${colCount} to match row 0`);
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
var run$1 = (text3) => `<a:r><a:rPr lang="en-US"/><a:t>${escapeText(text3)}</a:t></a:r>`;
var LEVEL_PROMPTS = [
  "Click to edit Master text styles",
  "Second level",
  "Third level",
  "Fourth level",
  "Fifth level"
];
var levelParagraphs = () => LEVEL_PROMPTS.map((text3, level) => `<a:p><a:pPr lvl="${level}"/>${run$1(text3)}</a:p>`).join("");
var dateParagraph = () => `<a:p><a:fld id="${DATE_FIELD_ID}" type="datetimeFigureOut"><a:rPr lang="en-US"/></a:fld><a:endParaRPr lang="en-US"/></a:p>`;
var slideNumberParagraph = () => `<a:p><a:fld id="${SLIDE_NUMBER_FIELD_ID}" type="slidenum"><a:rPr lang="en-US"/><a:t>\u2039#\u203A</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>`;
var emptyParagraph = () => '<a:p><a:endParaRPr lang="en-US"/></a:p>';
var textParagraph = (text3) => `<a:p>${run$1(text3)}<a:endParaRPr lang="en-US"/></a:p>`;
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
  const children = rels.items.map((r2) => {
    const attrs = [
      {
        name: ATTR_ID$6,
        value: r2.id
      },
      {
        name: ATTR_TYPE$2,
        value: r2.type
      },
      {
        name: ATTR_TARGET,
        value: r2.target
      }
    ];
    if (r2.targetMode === "External") attrs.push({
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
var readUint16Be = (bytes, at) => bytes[at] << 8 | bytes[at + 1];
var readUint32Be = (bytes, at) => (bytes[at] << 24 | bytes[at + 1] << 16 | bytes[at + 2] << 8 | bytes[at + 3]) >>> 0;
var pngSize = (bytes) => {
  if (bytes.length < 24) return null;
  const width = readUint32Be(bytes, 16);
  const height = readUint32Be(bytes, 20);
  if (width <= 0 || height <= 0) return null;
  return {
    width,
    height
  };
};
var JPEG_SOF_EXCLUDED = /* @__PURE__ */ new Set([
  196,
  200,
  204
]);
var jpegSize = (bytes) => {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 255) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 255 || marker >= 208 && marker <= 217 || marker === 1) {
      offset += 2;
      continue;
    }
    const segmentLength = readUint16Be(bytes, offset + 2);
    if (segmentLength < 2) return null;
    if (marker >= 192 && marker <= 207 && !JPEG_SOF_EXCLUDED.has(marker)) {
      const height = readUint16Be(bytes, offset + 5);
      const width = readUint16Be(bytes, offset + 7);
      if (width <= 0 || height <= 0) return null;
      return {
        width,
        height
      };
    }
    offset += 2 + segmentLength;
  }
  return null;
};
var readImagePixelSize = (bytes) => {
  const format = detectImageFormat(bytes);
  if (format === "png") return pngSize(bytes);
  if (format === "jpeg") return jpegSize(bytes);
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
var readImageResolution = (bytes) => {
  const format = detectImageFormat(bytes);
  if (format === "png") {
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = readUint32Be(bytes, offset);
      if (length > bytes.length - offset - 12) return null;
      const type = decoder$1.decode(bytes.subarray(offset + 4, offset + 8));
      if (type === "pHYs" && length === 9 && bytes[offset + 16] === 1) {
        const x = readUint32Be(bytes, offset + 8) * 0.0254;
        const y = readUint32Be(bytes, offset + 12) * 0.0254;
        return x > 0 && y > 0 ? {
          x,
          y
        } : null;
      }
      if (type === "IDAT" || type === "IEND") break;
      offset += length + 12;
    }
  } else if (format === "jpeg") {
    let offset = 2;
    while (offset + 4 <= bytes.length && bytes[offset] === 255) {
      const marker = bytes[offset + 1];
      if (marker === 218 || marker === 217) break;
      if (marker === 255 || marker === 1 || marker >= 208 && marker <= 216) {
        offset += marker === 255 ? 1 : 2;
        continue;
      }
      const length = readUint16Be(bytes, offset + 2);
      if (length < 2 || length > bytes.length - offset - 2) return null;
      if (marker === 224 && length >= 16 && decoder$1.decode(bytes.subarray(offset + 4, offset + 9)) === "JFIF\0") {
        const unit2 = bytes[offset + 11];
        const scale = unit2 === 1 ? 1 : unit2 === 2 ? 2.54 : 0;
        const x = readUint16Be(bytes, offset + 12) * scale;
        const y = readUint16Be(bytes, offset + 14) * scale;
        if (x > 0 && y > 0) return {
          x,
          y
        };
      }
      offset += length + 2;
    }
  }
  return null;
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
function copyTextBodyRange(txBody, range) {
  return copyTextBodyRanges(txBody, [range])[0];
}
function copyTextBodyRanges(txBody, ranges) {
  const value = textBodyText(txBody);
  for (const range of ranges) validateTextRange(value, range, "setShapeParagraphs");
  let offset = 0;
  const indexed = paragraphsOf$1(txBody).map((paragraph) => {
    const start = offset;
    const end = start + paragraphText(paragraph).length;
    offset = end + 1;
    return {
      paragraph,
      start,
      end
    };
  });
  return ranges.map((range) => {
    const result = [];
    let low = 0;
    let high = indexed.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (indexed[mid].end < range.start) low = mid + 1;
      else high = mid;
    }
    for (let index = low; index < indexed.length; index++) {
      const { paragraph, start, end } = indexed[index];
      if (start > range.end) break;
      const from = Math.max(0, range.start - start);
      const to = Math.min(end - start, range.end - start);
      const cloned = copy(paragraph);
      if (from !== 0 || to !== end - start) {
        const contents = slice(paragraph, from, to);
        let inserted = false;
        cloned.children = cloned.children.flatMap((child) => {
          if (child.kind !== "element" || ![
            "r",
            "fld",
            "br"
          ].some((local) => is$1(child, local))) return [child];
          if (inserted) return [];
          inserted = true;
          return contents;
        });
      }
      result.push(cloned);
    }
    return result;
  });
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
  const rel = pkg.getRels(from)?.items.find((r2) => r2.type === REL_TYPES.theme && r2.targetMode === "Internal");
  if (!rel) return null;
  const part = pkg.getPart(resolveRelTarget(from, rel.target));
  return part !== null && part.contentType === THEME_CONTENT_TYPE$2 ? part : null;
};
var firstSlideMasterPartName = (pkg) => {
  const presPart = pkg.getPart(PRES_PART_NAME);
  const presRels = pkg.getRels(PRES_PART_NAME);
  if (presPart === null || presRels === null) return null;
  const firstId = firstChildElement(readRoot(presPart.data), NAME_SLD_MASTER_ID_LST)?.children.find((c2) => c2.kind === "element");
  const rId = firstId?.kind === "element" ? getAttrValue(firstId, ATTR_R_ID$1) : null;
  const rel = presRels.items.find((r2) => r2.type === REL_TYPES.slideMaster && (rId === null || r2.id === rId)) ?? presRels.items.find((r2) => r2.type === REL_TYPES.slideMaster);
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
var fitImageRect = (box, fit, naturalSize) => {
  if (fit === "fill" || naturalSize === null) return box;
  const scale = Math.min(box.w / naturalSize.width, box.h / naturalSize.height);
  const w = Math.round(naturalSize.width * scale);
  const h = Math.round(naturalSize.height * scale);
  return {
    x: box.x + Math.round((box.w - w) / 2),
    y: box.y + Math.round((box.h - h) / 2),
    w,
    h
  };
};
var id = qname("", "id", "");
var name = qname("", "name", "");
var rid = qname("r", "id", NS.officeDocRels);
var NAME_HLINK_CLICK_FN = qname("a", "hlinkClick", NS.dml);
var findCNvPr = (shape) => {
  const root = shape[SHAPE_ELEMENT];
  const kind = shape[SHAPE_SNAPSHOT].kind;
  const wrapperName = kind === "shape" ? "nvSpPr" : kind === "picture" ? "nvPicPr" : kind === "connector" ? "nvCxnSpPr" : kind === "graphicFrame" ? "nvGraphicFramePr" : kind === "group" ? "nvGrpSpPr" : null;
  if (wrapperName === null) return null;
  const wrapper = firstChildElement(root, qname("p", wrapperName, NS.pml));
  if (!wrapper) return null;
  return firstChildElement(wrapper, qname("p", "cNvPr", NS.pml));
};
var flatSecondaryScaling = (axis) => ({
  ...axis.min !== void 0 ? { min: axis.min } : {},
  ...axis.max !== void 0 ? { max: axis.max } : {},
  ...axis.majorUnit !== void 0 ? { majorUnit: axis.majorUnit } : {},
  ...axis.minorUnit !== void 0 ? { minorUnit: axis.minorUnit } : {},
  ...axis.numberFormat !== void 0 ? { numberFormat: axis.numberFormat } : {},
  ...axis.logBase !== void 0 ? { logBase: axis.logBase } : {},
  ...axis.displayUnits !== void 0 ? { displayUnits: axis.displayUnits } : {},
  ...axis.displayUnitsLabel !== void 0 ? { displayUnitsLabel: axis.displayUnitsLabel } : {}
});
var secondaryAxisScaling = (axis) => {
  if (axis === void 0) return void 0;
  if (axis.scaling !== void 0) return axis.scaling;
  const flat = flatSecondaryScaling(axis);
  return Object.keys(flat).length > 0 ? flat : void 0;
};
var LABEL_POSITIONS = [
  "ctr",
  "inEnd",
  "outEnd",
  "inBase",
  "t",
  "b",
  "l",
  "r",
  "bestFit"
];
var DISPLAY_UNITS = [
  "hundreds",
  "thousands",
  "tenThousands",
  "hundredThousands",
  "millions",
  "tenMillions",
  "hundredMillions",
  "billions",
  "trillions"
];
var LABEL_ALIGNMENTS = [
  "ctr",
  "l",
  "r"
];
var DISPLAY_BLANKS = [
  "gap",
  "zero",
  "span"
];
var SCATTER_STYLES = [
  "none",
  "line",
  "lineMarker",
  "marker",
  "smooth",
  "smoothMarker"
];
var RADAR_STYLES = [
  "standard",
  "marker",
  "filled"
];
var BAR_3D_SHAPES = [
  "box",
  "cone",
  "coneToMax",
  "cylinder",
  "pyramid",
  "pyramidToMax"
];
var OF_PIE_TYPES = ["pie", "bar"];
var SPLIT_TYPES = [
  "auto",
  "cust",
  "percent",
  "pos",
  "val"
];
var LAYOUT_TARGETS = ["inner", "outer"];
var AXIS_CROSSES = [
  "autoZero",
  "min",
  "max"
];
var LEGEND_POSITIONS = [
  "r",
  "t",
  "b",
  "l",
  "tr"
];
var MARKER_SYMBOLS = [
  "none",
  "auto",
  "circle",
  "square",
  "diamond",
  "triangle",
  "star",
  "x",
  "plus",
  "dash",
  "dot",
  "picture"
];
var TRENDLINE_TYPES = [
  "linear",
  "exp",
  "log",
  "poly",
  "power",
  "movingAvg"
];
var ERROR_BAR_TYPES = [
  "both",
  "plus",
  "minus"
];
var ERROR_VALUE_TYPES = [
  "fixedVal",
  "percentage",
  "stdDev",
  "stdErr",
  "cust"
];
var GROUPINGS = [
  "clustered",
  "stacked",
  "percentStacked",
  "standard"
];
var TICK_MARKS = [
  "in",
  "out",
  "cross",
  "none"
];
var TICK_LABEL_POSITIONS = [
  "none",
  "low",
  "high",
  "nextTo"
];
var ORIENTATIONS = ["minMax", "maxMin"];
var CROSS_BETWEEN = ["between", "midCat"];
var TIME_UNITS$1 = [
  "days",
  "months",
  "years"
];
var validateLabels = (labels, field) => {
  if (labels?.position !== void 0) oneOf(labels.position, LABEL_POSITIONS, `${field}.position`);
};
var validateScaling = (scaling, field) => {
  if (scaling?.displayUnits !== void 0) oneOf(scaling.displayUnits, DISPLAY_UNITS, `${field}.displayUnits`);
};
var validateChartSpecEnums = (spec, caller) => {
  oneOf(spec.kind, [
    "bar",
    "column",
    "line",
    "pie",
    "doughnut",
    "area",
    "scatter",
    "radar",
    "bubble",
    "stock",
    "surface"
  ], `${caller}: kind`);
  if (spec.grouping !== void 0) oneOf(spec.grouping, GROUPINGS, `${caller}: grouping`);
  if (spec.valueAxisMajorTickMark !== void 0) oneOf(spec.valueAxisMajorTickMark, TICK_MARKS, `${caller}: valueAxisMajorTickMark`);
  if (spec.valueAxisMinorTickMark !== void 0) oneOf(spec.valueAxisMinorTickMark, TICK_MARKS, `${caller}: valueAxisMinorTickMark`);
  if (spec.categoryAxisMajorTickMark !== void 0) oneOf(spec.categoryAxisMajorTickMark, TICK_MARKS, `${caller}: categoryAxisMajorTickMark`);
  if (spec.categoryAxisMinorTickMark !== void 0) oneOf(spec.categoryAxisMinorTickMark, TICK_MARKS, `${caller}: categoryAxisMinorTickMark`);
  if (spec.valueAxisTickLabelPos !== void 0) oneOf(spec.valueAxisTickLabelPos, TICK_LABEL_POSITIONS, `${caller}: valueAxisTickLabelPos`);
  if (spec.categoryAxisTickLabelPos !== void 0) oneOf(spec.categoryAxisTickLabelPos, TICK_LABEL_POSITIONS, `${caller}: categoryAxisTickLabelPos`);
  if (spec.categoryAxisLabelAlign !== void 0) oneOf(spec.categoryAxisLabelAlign, LABEL_ALIGNMENTS, `${caller}: categoryAxisLabelAlign`);
  if (spec.categoryAxisOrientation !== void 0) oneOf(spec.categoryAxisOrientation, ORIENTATIONS, `${caller}: categoryAxisOrientation`);
  if (spec.valueAxisOrientation !== void 0) oneOf(spec.valueAxisOrientation, ORIENTATIONS, `${caller}: valueAxisOrientation`);
  if (spec.valueAxisCrossBetween !== void 0) oneOf(spec.valueAxisCrossBetween, CROSS_BETWEEN, `${caller}: valueAxisCrossBetween`);
  if (spec.dispBlanksAs !== void 0) oneOf(spec.dispBlanksAs, DISPLAY_BLANKS, `${caller}: dispBlanksAs`);
  if (spec.scatterStyle !== void 0) oneOf(spec.scatterStyle, SCATTER_STYLES, `${caller}: scatterStyle`);
  if (spec.radarStyle !== void 0) oneOf(spec.radarStyle, RADAR_STYLES, `${caller}: radarStyle`);
  if (spec.bubbleSizeRepresents !== void 0) oneOf(spec.bubbleSizeRepresents, ["area", "width"], `${caller}: bubbleSizeRepresents`);
  if (spec.bar3DShape !== void 0) oneOf(spec.bar3DShape, BAR_3D_SHAPES, `${caller}: bar3DShape`);
  if (spec.secondaryValueAxis?.majorTickMark !== void 0) oneOf(spec.secondaryValueAxis.majorTickMark, TICK_MARKS, `${caller}: secondaryValueAxis.majorTickMark`);
  if (spec.secondaryValueAxis?.minorTickMark !== void 0) oneOf(spec.secondaryValueAxis.minorTickMark, TICK_MARKS, `${caller}: secondaryValueAxis.minorTickMark`);
  if (spec.secondaryValueAxis?.tickLabelPos !== void 0) oneOf(spec.secondaryValueAxis.tickLabelPos, TICK_LABEL_POSITIONS, `${caller}: secondaryValueAxis.tickLabelPos`);
  if (spec.secondaryValueAxis?.crossBetween !== void 0) oneOf(spec.secondaryValueAxis.crossBetween, CROSS_BETWEEN, `${caller}: secondaryValueAxis.crossBetween`);
  if (spec.seriesAxis?.orientation !== void 0) oneOf(spec.seriesAxis.orientation, ORIENTATIONS, `${caller}: seriesAxis.orientation`);
  if (spec.seriesAxis?.tickLabelPos !== void 0) oneOf(spec.seriesAxis.tickLabelPos, TICK_LABEL_POSITIONS, `${caller}: seriesAxis.tickLabelPos`);
  if (spec.categoryAxisDate?.baseTimeUnit !== void 0) oneOf(spec.categoryAxisDate.baseTimeUnit, TIME_UNITS$1, `${caller}: categoryAxisDate.baseTimeUnit`);
  if (spec.categoryAxisDate?.majorTimeUnit !== void 0) oneOf(spec.categoryAxisDate.majorTimeUnit, TIME_UNITS$1, `${caller}: categoryAxisDate.majorTimeUnit`);
  if (spec.categoryAxisDate?.minorTimeUnit !== void 0) oneOf(spec.categoryAxisDate.minorTimeUnit, TIME_UNITS$1, `${caller}: categoryAxisDate.minorTimeUnit`);
  if (spec.ofPie?.type !== void 0) oneOf(spec.ofPie.type, OF_PIE_TYPES, `${caller}: ofPie.type`);
  if (spec.ofPie?.splitType !== void 0) oneOf(spec.ofPie.splitType, SPLIT_TYPES, `${caller}: ofPie.splitType`);
  if (spec.plotAreaLayout?.target !== void 0) oneOf(spec.plotAreaLayout.target, LAYOUT_TARGETS, `${caller}: plotAreaLayout.target`);
  if (spec.legend?.layout?.target !== void 0) oneOf(spec.legend.layout.target, LAYOUT_TARGETS, `${caller}: legend.layout.target`);
  if (spec.valueAxisCrosses !== void 0 && typeof spec.valueAxisCrosses !== "object") oneOf(spec.valueAxisCrosses, AXIS_CROSSES, `${caller}: valueAxisCrosses`);
  if (spec.legend?.position != null) oneOf(spec.legend.position, LEGEND_POSITIONS, `${caller}: legend.position`);
  validateLabels(spec.dataLabels, `${caller}: dataLabels`);
  validateScaling(spec.valueAxis, `${caller}: valueAxis`);
  validateScaling(spec.categoryAxisScaling, `${caller}: categoryAxisScaling`);
  const secondary = spec.secondaryValueAxis;
  if (secondary?.scaling !== void 0) {
    const flat = Object.keys(flatSecondaryScaling(secondary));
    if (flat.length > 0) throw new Error(`${caller}: secondaryValueAxis.scaling cannot be combined with secondaryValueAxis.${flat[0]}; write the scaling fields directly on secondaryValueAxis (scaling is deprecated)`);
  }
  validateScaling(secondaryAxisScaling(secondary), `${caller}: secondaryValueAxis${secondary?.scaling !== void 0 ? ".scaling" : ""}`);
  for (const [index, series] of spec.series.entries()) {
    const field = `${caller}: series[${index}]`;
    if (series.chartKind !== void 0) oneOf(series.chartKind, [
      "bar",
      "column",
      "line",
      "area"
    ], `${field}.chartKind`);
    if (series.lineDash !== void 0) oneOf(series.lineDash, LINE_DASHES, `${field}.lineDash`);
    if (series.markerSymbol !== void 0) oneOf(series.markerSymbol, MARKER_SYMBOLS, `${field}.markerSymbol`);
    if (series.trendline !== void 0) oneOf(series.trendline.type, TRENDLINE_TYPES, `${field}.trendline.type`);
    validateLabels(series.dataLabels, `${field}.dataLabels`);
    for (const [point, labels] of (series.pointDataLabels ?? []).entries()) validateLabels(labels, `${field}.pointDataLabels[${point}]`);
    for (const direction of ["errorBars", "xErrorBars"]) {
      const bars = series[direction];
      if (bars === void 0) continue;
      oneOf(bars.barType, ERROR_BAR_TYPES, `${field}.${direction}.barType`);
      oneOf(bars.amount.type, ERROR_VALUE_TYPES, `${field}.${direction}.amount.type`);
    }
  }
};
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
var encode = (s) => TEXT_ENCODER.encode(s);
var xmlEscape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var colLetter = (col) => {
  let n = col;
  let out = "";
  while (true) {
    out = String.fromCharCode(65 + n % 26) + out;
    if (n < 26) return out;
    n = Math.floor(n / 26) - 1;
  }
};
var cellRef = (row, col) => `${colLetter(col)}${row + 1}`;
var buildEmbeddedXlsx = (grid) => {
  const sheetXmlParts = [];
  sheetXmlParts.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">', "<sheetData>");
  grid.forEach((row, r2) => {
    sheetXmlParts.push(`<row r="${r2 + 1}">`);
    row.forEach((cell, col) => {
      if (cell === null) return;
      sheetXmlParts.push(typeof cell === "number" ? `<c r="${cellRef(r2, col)}"><v>${cell}</v></c>` : `<c r="${cellRef(r2, col)}" t="inlineStr"><is><t>${xmlEscape(cell)}</t></is></c>`);
    });
    sheetXmlParts.push("</row>");
  });
  sheetXmlParts.push("</sheetData></worksheet>");
  const sheetXml = sheetXmlParts.join("");
  return writeZip([
    {
      name: "[Content_Types].xml",
      data: encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
    },
    {
      name: "_rels/.rels",
      data: encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    },
    {
      name: "xl/workbook.xml",
      data: encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>')
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
    },
    {
      name: "xl/worksheets/sheet1.xml",
      data: encode(sheetXml)
    }
  ]);
};
var cellRange = (sheet, startRow, col, count, endCol = col) => `${sheet}!$${colLetter(col)}$${startRow + 1}:$${colLetter(endCol)}$${startRow + count}`;
var cellAddr = (sheet, row, col) => `${sheet}!$${colLetter(col)}$${row + 1}`;
var SHEET = "Sheet1";
var isXyKind = (spec) => spec.kind === "scatter" || spec.kind === "bubble";
var dateSerial = (category) => Number(category);
var layoutCategorySheet = (spec) => {
  const outerLevels = [...spec.categoryGroupLevels ?? []].reverse();
  const levelCount = outerLevels.length + 1;
  const rowCount = spec.categories.length;
  const isDateAxis = spec.categoryAxisDate !== void 0;
  const grid = [[...Array.from({ length: levelCount }, () => ""), ...spec.series.map((s) => s.name)]];
  for (let r2 = 0; r2 < rowCount; r2++) {
    const category = spec.categories[r2] ?? "";
    const row = outerLevels.map((level) => {
      const label = level[r2] ?? "";
      return label === "" ? null : label;
    });
    row.push(isDateAxis ? dateSerial(category) : category);
    for (const s of spec.series) row.push(s.values[r2] ?? null);
    grid.push(row);
  }
  return {
    grid,
    categories: cellRange(SHEET, 1, 0, rowCount, levelCount - 1),
    series: spec.series.map((_, i) => ({
      name: cellAddr(SHEET, 0, levelCount + i),
      values: cellRange(SHEET, 1, levelCount + i, rowCount)
    }))
  };
};
var layoutXySheet = (spec) => {
  const isBubble = spec.kind === "bubble";
  const stride = isBubble ? 3 : 2;
  const rowCount = Math.max(0, ...spec.series.map((s) => Math.max(s.values.length, s.xValues?.length ?? 0, s.bubbleSizes?.length ?? 0)));
  const header = [];
  for (const s of spec.series) {
    header.push("X", s.name);
    if (isBubble) header.push("Size");
  }
  const grid = [header];
  for (let r2 = 0; r2 < rowCount; r2++) {
    const row = [];
    for (const s of spec.series) {
      row.push(s.xValues?.[r2] ?? null, s.values[r2] ?? null);
      if (isBubble) row.push(s.bubbleSizes?.[r2] ?? null);
    }
    grid.push(row);
  }
  return {
    grid,
    series: spec.series.map((s, i) => {
      const base = i * stride;
      const pointCount = s.values.length;
      return {
        name: cellAddr(SHEET, 0, base + 1),
        xValues: cellRange(SHEET, 1, base, pointCount),
        values: cellRange(SHEET, 1, base + 1, pointCount),
        ...isBubble ? { bubbleSizes: cellRange(SHEET, 1, base + 2, pointCount) } : {}
      };
    })
  };
};
var layoutChartSheet = (spec) => isXyKind(spec) ? layoutXySheet(spec) : layoutCategorySheet(spec);
var NS_C$1 = NS.chart;
var NS_A$1 = NS.dml;
var NS_R = NS.officeDocRels;
var c = (local) => qname("c", local, NS_C$1);
var a$2 = (local) => qname("a", local, NS_A$1);
var r = (local) => qname("r", local, NS_R);
var ATTR_VAL$4 = qname("", "val", "");
var ATTR_IDX$3 = qname("", "idx", "");
var valNode = (name2, val) => elem(name2, { attrs: [attr(ATTR_VAL$4, String(val))] });
var ptNode = (idx, value) => elem(c("pt"), {
  attrs: [attr(ATTR_IDX$3, String(idx))],
  children: [elem(c("v"), { children: [text(value)] })]
});
var strRef = (formula, points) => {
  const strCache = elem(c("strCache"), { children: [valNode(c("ptCount"), points.length), ...points.map((p, i) => ptNode(i, p))] });
  return elem(c("strRef"), { children: [elem(c("f"), { children: [text(formula)] }), strCache] });
};
var numDataChildren = (points, formatCode) => [
  elem(c("formatCode"), { children: [text(formatCode)] }),
  valNode(c("ptCount"), points.length),
  ...points.map((v, i) => v === null ? null : ptNode(i, String(v))).filter((n) => n !== null)
];
var numRef = (formula, points, formatCode = "General") => elem(c("numRef"), { children: [elem(c("f"), { children: [text(formula)] }), elem(c("numCache"), { children: numDataChildren(points, formatCode) })] });
var multiLvlStrRef = (formula, levels2, pointCount) => elem(c("multiLvlStrRef"), { children: [elem(c("f"), { children: [text(formula)] }), elem(c("multiLvlStrCache"), { children: [valNode(c("ptCount"), pointCount), ...levels2.map((level, depth) => elem(c("lvl"), { children: level.map((label, i) => depth > 0 && label === "" ? null : ptNode(i, label)).filter((n) => n !== null) }))] })] });
var hexOf = (color3) => color3.replace(/^#/, "").toUpperCase();
var solidFill = (color3, opacity) => elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), {
  attrs: [attr(ATTR_VAL$4, hexOf(color3))],
  children: opacity !== void 0 ? [valNode(a$2("alpha"), boundedInt(opacity * 1e5, "percent100000", "chart series: fillOpacity"))] : []
})] });
var solidFillSpPr = (color3, opacity) => elem(c("spPr"), { children: [solidFill(color3, opacity)] });
var lineSpPr = (color3, widthEmu, field, hidden = false) => {
  if (hidden) return elem(c("spPr"), { children: [elem(a$2("ln"), { children: [elem(a$2("noFill"))] })] });
  if (color3 === void 0 && widthEmu === void 0) return null;
  const ln2 = elem(a$2("ln"), {
    attrs: widthEmu !== void 0 ? [attr(qname("", "w", ""), String(lineWidthEmu(widthEmu, field)))] : [],
    children: color3 !== void 0 ? [elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), color3.replace(/^#/, "").toUpperCase())] })] })] : []
  });
  return elem(c("spPr"), { children: [ln2] });
};
var gridlinesElement = (local, color3, widthEmu, field) => {
  const spPr = lineSpPr(color3, widthEmu, field);
  return spPr === null ? elem(c(local)) : elem(c(local), { children: [spPr] });
};
var spPrChildren = (fill, stroke) => {
  const out = [];
  if (fill !== void 0) out.push(elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), fill.replace(/^#/, "").toUpperCase())] })] }));
  if (stroke !== void 0) out.push(elem(a$2("ln"), { children: [elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), stroke.replace(/^#/, "").toUpperCase())] })] })] }));
  return elem(c("spPr"), { children: out });
};
var DEFAULT_ACCENT_COLORS = [
  "4472C4",
  "ED7D31",
  "A5A5A5",
  "FFC000",
  "5B9BD5",
  "70AD47"
];
var seriesSpPr = (color3, lineColor, lineWidthEmu$1, lineDash, fillOpacity) => {
  const lnChildren = [lineColor === null ? elem(a$2("noFill")) : solidFill(lineColor)];
  if (lineColor !== null && lineDash !== void 0) lnChildren.push(elem(a$2("prstDash"), { attrs: [attr(qname("", "val", ""), lineDash)] }));
  const ln2 = lineWidthEmu$1 !== void 0 ? elem(a$2("ln"), {
    attrs: [attr(qname("", "w", ""), String(lineWidthEmu(lineWidthEmu$1, "chart series: lineWidthEmu")))],
    children: lnChildren
  }) : elem(a$2("ln"), { children: lnChildren });
  return elem(c("spPr"), { children: [solidFill(color3, fillOpacity), ln2] });
};
var markerElement = (symbol, sizePt, color3, lineColor) => {
  const children = [];
  if (symbol !== void 0) children.push(valNode(c("symbol"), symbol));
  if (sizePt !== void 0) children.push(valNode(c("size"), Math.round(sizePt)));
  if (symbol !== "none") {
    const fill = (hex2) => elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), hex2)] })] });
    children.push(elem(c("spPr"), { children: [fill(color3), elem(a$2("ln"), { children: [fill(lineColor)] })] }));
  }
  return elem(c("marker"), { children });
};
var dPtElements = (colors, explosions, fillOpacity, bubble3D) => {
  const out = [];
  const colorLen = colors?.length ?? 0;
  const explLen = explosions?.length ?? 0;
  const max2 = Math.max(colorLen, explLen);
  for (let i = 0; i < max2; i++) {
    const color3 = colors?.[i] ?? null;
    const expl = explosions?.[i] ?? null;
    if (color3 === null && (expl === null || !Number.isFinite(expl))) continue;
    const children = [valNode(c("idx"), i), valNode(c("bubble3D"), bubble3D ? "1" : "0")];
    if (expl !== null) children.push(valNode(c("explosion"), Math.round(expl)));
    if (color3 !== null) children.push(solidFillSpPr(color3, fillOpacity));
    out.push(elem(c("dPt"), { children }));
  }
  return out;
};
var trendlineElement = (tl) => {
  const children = [];
  if (tl.name !== void 0) children.push(elem(c("name"), { children: [text(tl.name)] }));
  if (tl.color !== void 0) {
    const hex2 = tl.color.replace(/^#/, "").toUpperCase();
    const ln2 = elem(a$2("ln"), { children: [elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), hex2)] })] })] });
    children.push(elem(c("spPr"), { children: [ln2] }));
  }
  children.push(valNode(c("trendlineType"), tl.type));
  if (tl.type === "movingAvg" && tl.period !== void 0) children.push(valNode(c("period"), tl.period));
  if (tl.type === "poly" && tl.order !== void 0) children.push(valNode(c("order"), tl.order));
  if (tl.forward !== void 0) children.push(valNode(c("forward"), tl.forward));
  if (tl.backward !== void 0) children.push(valNode(c("backward"), tl.backward));
  if (tl.displayRSquared) children.push(valNode(c("dispRSqr"), "1"));
  if (tl.displayEquation) children.push(valNode(c("dispEq"), "1"));
  return elem(c("trendline"), { children });
};
var errBarsElement = (bars, direction) => {
  const children = [];
  if (direction !== null) children.push(valNode(c("errDir"), direction));
  children.push(valNode(c("errBarType"), bars.barType), valNode(c("errValType"), bars.amount.type));
  if (bars.noEndCap !== void 0) children.push(valNode(c("noEndCap"), bars.noEndCap ? "1" : "0"));
  if (bars.amount.type === "cust") {
    const literal = (name2, points) => elem(c(name2), { children: [elem(c("numLit"), { children: numDataChildren(points, "General") })] });
    if (bars.amount.plus !== void 0) children.push(literal("plus", bars.amount.plus));
    if (bars.amount.minus !== void 0) children.push(literal("minus", bars.amount.minus));
  } else if (bars.amount.type !== "stdErr") children.push(valNode(c("val"), bars.amount.value));
  const spPr = lineSpPr(bars.color, bars.lineWidthEmu, "chart series: errorBars.lineWidthEmu");
  if (spPr !== null) children.push(spPr);
  return elem(c("errBars"), { children });
};
var SERIES_SHAPE = {
  bar: "bar",
  column: "bar",
  line: "line",
  stock: "line",
  area: "area",
  pie: "pie",
  doughnut: "pie",
  scatter: "scatter",
  bubble: "bubble",
  radar: "radar",
  surface: "surface"
};
var SHAPES_WITH_MARKER = /* @__PURE__ */ new Set([
  "line",
  "scatter",
  "radar"
]);
var SHAPES_WITH_TRENDLINE = /* @__PURE__ */ new Set([
  "bar",
  "line",
  "area",
  "scatter",
  "bubble"
]);
var SHAPES_WITH_ERR_BARS = SHAPES_WITH_TRENDLINE;
var SHAPES_WITH_INVERT = /* @__PURE__ */ new Set(["bar", "bubble"]);
var SCATTER_STYLES_WITH_LINE = /* @__PURE__ */ new Set([
  "line",
  "lineMarker",
  "smooth",
  "smoothMarker"
]);
var SCATTER_STYLES_WITH_MARKER = /* @__PURE__ */ new Set([
  "marker",
  "lineMarker",
  "smoothMarker"
]);
var categoryChannel = (spec, formula) => {
  if (spec.categoryAxisDate !== void 0) return elem(c("cat"), { children: [numRef(formula, spec.categories.map(dateSerial), spec.categoryAxisNumberFormat ?? "General")] });
  if (spec.categoryGroupLevels !== void 0 && spec.categoryGroupLevels.length > 0) return elem(c("cat"), { children: [multiLvlStrRef(formula, [spec.categories, ...spec.categoryGroupLevels], spec.categories.length)] });
  return elem(c("cat"), { children: [strRef(formula, spec.categories)] });
};
var padTo = (values2, length) => Array.from({ length }, (_, i) => values2?.[i] ?? null);
var seriesElement = (spec, seriesIdx, layout) => {
  const series = spec.series[seriesIdx];
  const refs = layout.series[seriesIdx];
  if (!series || !refs) throw new Error("seriesElement: out of range");
  const color3 = series.color !== void 0 ? hexOf(series.color) : DEFAULT_ACCENT_COLORS[seriesIdx % DEFAULT_ACCENT_COLORS.length] ?? "4472C4";
  const kind = series.chartKind ?? spec.kind;
  const shape = SERIES_SHAPE[kind];
  const children = [
    valNode(c("idx"), seriesIdx),
    valNode(c("order"), seriesIdx),
    elem(c("tx"), { children: [strRef(refs.name, [series.name])] })
  ];
  const isXy = shape === "scatter" || shape === "bubble";
  const pointCount = isXy ? series.values.length : spec.categories.length;
  const channels = [];
  if (isXy) {
    if (refs.xValues === void 0) throw new Error("seriesElement: xy series without an x range");
    channels.push(elem(c("xVal"), { children: [numRef(refs.xValues, padTo(series.xValues, pointCount))] }), elem(c("yVal"), { children: [numRef(refs.values, padTo(series.values, pointCount))] }));
    if (shape === "bubble") {
      if (refs.bubbleSizes === void 0) throw new Error("seriesElement: bubble series without a size range");
      channels.push(elem(c("bubbleSize"), { children: [numRef(refs.bubbleSizes, padTo(series.bubbleSizes, pointCount))] }), valNode(c("bubble3D"), spec.bubble3D === true ? "1" : "0"));
    }
  } else {
    if (layout.categories === void 0) throw new Error("seriesElement: category series without a category range");
    channels.push(categoryChannel(spec, layout.categories), elem(c("val"), { children: [numRef(refs.values, padTo(series.values, pointCount))] }));
  }
  if (shape === "surface") return elem(c("ser"), { children: [...children, ...channels] });
  const scatterStyle = spec.scatterStyle ?? "marker";
  const lineHidden = spec.kind === "stock" || shape === "scatter" && !SCATTER_STYLES_WITH_LINE.has(scatterStyle);
  if (lineHidden || shape === "line" || shape === "scatter" || shape === "radar" || series.lineWidthEmu !== void 0 || series.lineColor !== void 0 || series.lineDash !== void 0) {
    const lineColor = lineHidden ? null : series.lineColor !== void 0 ? hexOf(series.lineColor) : color3;
    children.push(seriesSpPr(color3, lineColor, series.lineWidthEmu, series.lineDash, series.fillOpacity));
  } else children.push(solidFillSpPr(color3, series.fillOpacity));
  if (series.invertIfNegative === true && SHAPES_WITH_INVERT.has(shape)) children.push(valNode(c("invertIfNegative"), "1"));
  if (SHAPES_WITH_MARKER.has(shape)) {
    const markerColor = series.markerColor !== void 0 ? hexOf(series.markerColor) : color3;
    const markerLineColor = series.markerLineColor !== void 0 ? hexOf(series.markerLineColor) : markerColor;
    const markersOff = spec.kind === "stock" || shape === "scatter" && !SCATTER_STYLES_WITH_MARKER.has(scatterStyle) || shape === "radar" && spec.radarStyle !== "marker";
    children.push(markerElement(series.markerSymbol ?? (markersOff ? "none" : void 0), series.markerSizePt, markerColor, markerLineColor));
  }
  for (const dPt of dPtElements(series.pointColors, series.pointExplosions, series.fillOpacity, spec.bubble3D === true)) children.push(dPt);
  const serDLbls = buildDLblsFromLabels(series.dataLabels ?? (series.pointDataLabels !== void 0 ? spec.dataLabels ?? HIDDEN_DATA_LABELS : void 0), series.pointDataLabels);
  if (serDLbls !== null) children.push(serDLbls);
  if (series.trendline && SHAPES_WITH_TRENDLINE.has(shape) && spec.kind !== "stock") children.push(trendlineElement(series.trendline));
  if (series.errorBars !== void 0 || series.xErrorBars !== void 0) {
    if (!SHAPES_WITH_ERR_BARS.has(shape)) throw new Error(`chart: series '${series.name}' sets error bars, which a ${kind} series cannot carry (bar / column / line / area / scatter / bubble only)`);
    if (series.xErrorBars !== void 0 && !isXy) throw new Error(`chart: series '${series.name}' sets xErrorBars, which only scatter / bubble series have an x channel for`);
    if (series.xErrorBars !== void 0) children.push(errBarsElement(series.xErrorBars, "x"));
    if (series.errorBars !== void 0) children.push(errBarsElement(series.errorBars, isXy ? "y" : null));
  }
  children.push(...channels);
  if (shape === "line") children.push(valNode(c("smooth"), series.smooth === true ? "1" : "0"));
  else if (shape === "scatter") {
    const smooth = series.smooth ?? (scatterStyle === "smooth" || scatterStyle === "smoothMarker");
    children.push(valNode(c("smooth"), smooth ? "1" : "0"));
  }
  return elem(c("ser"), { children });
};
var CAT_AX_ID = 111111111;
var VAL_AX_ID = 222222222;
var SEC_CAT_AX_ID = 333333333;
var SEC_VAL_AX_ID = 444444444;
var PRIMARY_AXES = {
  cat: CAT_AX_ID,
  val: VAL_AX_ID
};
var SECONDARY_AXES = {
  cat: SEC_CAT_AX_ID,
  val: SEC_VAL_AX_ID
};
var COMBO_KINDS = /* @__PURE__ */ new Set([
  "bar",
  "column",
  "line",
  "area"
]);
var effectiveSeriesKind = (spec, seriesIdx) => spec.series[seriesIdx]?.chartKind ?? spec.kind;
var comboPlotGroups = (spec) => {
  const groups = /* @__PURE__ */ new Map();
  for (let i = 0; i < spec.series.length; i++) {
    const kind = effectiveSeriesKind(spec, i);
    const secondary = spec.series[i]?.secondaryAxis === true;
    const key = `${kind}|${secondary ? "1" : "0"}`;
    const group2 = groups.get(key);
    if (group2) group2.indices.push(i);
    else groups.set(key, {
      kind,
      secondary,
      indices: [i]
    });
  }
  const paintOrder = (g) => (g.secondary ? 2 : 0) + (g.kind === "line" || g.kind === "area" ? 1 : 0);
  return [...groups.values()].sort((a, b) => paintOrder(a) - paintOrder(b));
};
var axisTxPrElement = (style, rotationDeg) => {
  if (style === void 0 && rotationDeg === void 0) return null;
  const bodyAttrs = [];
  if (rotationDeg !== void 0) bodyAttrs.push(attr(qname("", "rot", ""), String(Math.round(rotationDeg * 6e4))));
  bodyAttrs.push(attr(qname("", "vert", ""), "horz"));
  const bodyPr = elem(a$2("bodyPr"), { attrs: bodyAttrs });
  const { attrs: defAttrs, children: defChildren } = rPrAttrsFromStyle(style);
  const defRPr = elem(a$2("defRPr"), {
    attrs: defAttrs,
    children: defChildren
  });
  const pPr = elem(a$2("pPr"), { children: [defRPr] });
  return elem(c("txPr"), { children: [
    bodyPr,
    elem(a$2("lstStyle")),
    elem(a$2("p"), { children: [pPr] })
  ] });
};
var catAxis = (spec) => {
  const catOrientation = spec.categoryAxisOrientation ?? "minMax";
  const dateAxis = spec.categoryAxisDate;
  const scalingChildren = [valNode(c("orientation"), catOrientation)];
  if (spec.categoryAxisScaling?.max !== void 0) scalingChildren.push(valNode(c("max"), spec.categoryAxisScaling.max));
  if (spec.categoryAxisScaling?.min !== void 0) scalingChildren.push(valNode(c("min"), spec.categoryAxisScaling.min));
  const children = [
    valNode(c("axId"), CAT_AX_ID),
    elem(c("scaling"), { children: scalingChildren }),
    valNode(c("delete"), spec.categoryAxisHidden ? "1" : "0"),
    valNode(c("axPos"), isHorizontalBar(spec) ? "l" : "b")
  ];
  if (spec.categoryAxisMajorGridlines) children.push(gridlinesElement("majorGridlines", spec.categoryAxisMajorGridlineColor, spec.categoryAxisMajorGridlineWidthEmu, "chart: categoryAxisMajorGridlineWidthEmu"));
  if (spec.categoryAxisMinorGridlines) children.push(gridlinesElement("minorGridlines", spec.categoryAxisMinorGridlineColor, spec.categoryAxisMinorGridlineWidthEmu, "chart: categoryAxisMinorGridlineWidthEmu"));
  if (spec.categoryAxisTitle !== void 0) children.push(titleElement(spec.categoryAxisTitle, spec.categoryAxisTitleStyle, spec.categoryAxisTitleRotationDeg));
  if (spec.categoryAxisNumberFormat !== void 0) children.push(elem(c("numFmt"), { attrs: [attr(qname("", "formatCode", ""), spec.categoryAxisNumberFormat), attr(qname("", "sourceLinked", ""), "0")] }));
  children.push(valNode(c("majorTickMark"), spec.categoryAxisMajorTickMark ?? (spec.kind === "bar" || spec.kind === "column" ? "none" : "out")), valNode(c("minorTickMark"), spec.categoryAxisMinorTickMark ?? "none"));
  if (spec.categoryAxisTickLabelPos !== void 0) children.push(valNode(c("tickLblPos"), spec.categoryAxisTickLabelPos));
  const catLine = lineSpPr(spec.categoryAxisLineColor, spec.categoryAxisLineWidthEmu, "chart: categoryAxisLineWidthEmu", spec.categoryAxisLineHidden === true);
  if (catLine !== null) children.push(catLine);
  const catTxPr = axisTxPrElement(spec.categoryAxisLabelStyle, spec.categoryAxisLabelRotationDeg);
  if (catTxPr) children.push(catTxPr);
  children.push(valNode(c("crossAx"), VAL_AX_ID));
  if (dateAxis !== void 0) {
    children.push(valNode(c("auto"), "0"));
    if (spec.categoryAxisLabelOffset !== void 0) children.push(valNode(c("lblOffset"), spec.categoryAxisLabelOffset));
    if (dateAxis.baseTimeUnit !== void 0) children.push(valNode(c("baseTimeUnit"), dateAxis.baseTimeUnit));
    if (dateAxis.majorUnit !== void 0) children.push(valNode(c("majorUnit"), dateAxis.majorUnit));
    if (dateAxis.majorTimeUnit !== void 0) children.push(valNode(c("majorTimeUnit"), dateAxis.majorTimeUnit));
    if (dateAxis.minorUnit !== void 0) children.push(valNode(c("minorUnit"), dateAxis.minorUnit));
    if (dateAxis.minorTimeUnit !== void 0) children.push(valNode(c("minorTimeUnit"), dateAxis.minorTimeUnit));
    return elem(c("dateAx"), { children });
  }
  if (spec.categoryAxisLabelAlign !== void 0) children.push(valNode(c("lblAlgn"), spec.categoryAxisLabelAlign));
  if (spec.categoryAxisLabelOffset !== void 0) children.push(valNode(c("lblOffset"), spec.categoryAxisLabelOffset));
  if (spec.categoryAxisTickLabelSkip !== void 0) children.push(valNode(c("tickLblSkip"), spec.categoryAxisTickLabelSkip));
  if (spec.categoryAxisTickMarkSkip !== void 0) children.push(valNode(c("tickMarkSkip"), spec.categoryAxisTickMarkSkip));
  if (spec.categoryAxisNoMultiLevelLabel) children.push(valNode(c("noMultiLvlLbl"), "1"));
  return elem(c("catAx"), { children });
};
var valueAxisElement = (f, ids) => {
  const scalingChildren = [];
  if (f.scaling?.logBase !== void 0) scalingChildren.push(valNode(c("logBase"), f.scaling.logBase));
  scalingChildren.push(valNode(c("orientation"), f.orientation ?? "minMax"));
  if (f.scaling?.max !== void 0) scalingChildren.push(valNode(c("max"), f.scaling.max));
  if (f.scaling?.min !== void 0) scalingChildren.push(valNode(c("min"), f.scaling.min));
  const children = [
    valNode(c("axId"), ids.axId),
    elem(c("scaling"), { children: scalingChildren }),
    valNode(c("delete"), f.hidden ? "1" : "0"),
    valNode(c("axPos"), ids.axPos)
  ];
  if (f.majorGridlines) children.push(gridlinesElement("majorGridlines", f.majorGridlineColor, f.majorGridlineWidthEmu, `chart: ${f.widthFields.majorGridline}`));
  if (f.minorGridlines) children.push(gridlinesElement("minorGridlines", f.minorGridlineColor, f.minorGridlineWidthEmu, `chart: ${f.widthFields.minorGridline}`));
  if (f.title !== void 0) children.push(titleElement(f.title, f.titleStyle, f.titleRotationDeg));
  if (f.scaling?.numberFormat !== void 0) children.push(elem(c("numFmt"), { attrs: [attr(qname("", "formatCode", ""), f.scaling.numberFormat), attr(qname("", "sourceLinked", ""), "0")] }));
  children.push(valNode(c("majorTickMark"), f.majorTickMark ?? "out"), valNode(c("minorTickMark"), f.minorTickMark ?? "none"));
  if (f.tickLabelPos !== void 0) children.push(valNode(c("tickLblPos"), f.tickLabelPos));
  const axisLine = lineSpPr(f.lineColor, f.lineWidthEmu, `chart: ${f.widthFields.line}`, f.lineHidden === true);
  if (axisLine !== null) children.push(axisLine);
  const valTxPr = axisTxPrElement(f.labelStyle, f.labelRotationDeg);
  if (valTxPr) children.push(valTxPr);
  children.push(valNode(c("crossAx"), ids.crossAxId));
  const xross = f.crosses;
  if (xross !== void 0) if (typeof xross === "string") children.push(valNode(c("crosses"), xross));
  else children.push(valNode(c("crossesAt"), String(xross.at)));
  if (f.crossBetween !== void 0) children.push(valNode(c("crossBetween"), f.crossBetween));
  if (f.scaling?.majorUnit !== void 0) children.push(valNode(c("majorUnit"), f.scaling.majorUnit));
  if (f.scaling?.minorUnit !== void 0) children.push(valNode(c("minorUnit"), f.scaling.minorUnit));
  if (f.scaling?.displayUnits !== void 0) children.push(elem(c("dispUnits"), { children: [valNode(c("builtInUnit"), f.scaling.displayUnits), ...f.scaling.displayUnitsLabel === true ? [elem(c("dispUnitsLbl"))] : []] }));
  return elem(c("valAx"), { children });
};
var isHorizontalBar = (spec) => spec.kind === "bar";
var valAxis = (spec) => valueAxisElement({
  scaling: spec.valueAxis,
  orientation: spec.valueAxisOrientation,
  hidden: spec.valueAxisHidden,
  majorGridlines: spec.valueAxisMajorGridlines,
  majorGridlineColor: spec.valueAxisMajorGridlineColor,
  majorGridlineWidthEmu: spec.valueAxisMajorGridlineWidthEmu,
  minorGridlines: spec.valueAxisMinorGridlines,
  minorGridlineColor: spec.valueAxisMinorGridlineColor,
  minorGridlineWidthEmu: spec.valueAxisMinorGridlineWidthEmu,
  title: spec.valueAxisTitle,
  titleStyle: spec.valueAxisTitleStyle,
  titleRotationDeg: spec.valueAxisTitleRotationDeg,
  majorTickMark: spec.valueAxisMajorTickMark,
  minorTickMark: spec.valueAxisMinorTickMark,
  tickLabelPos: spec.valueAxisTickLabelPos,
  lineColor: spec.valueAxisLineColor,
  lineWidthEmu: spec.valueAxisLineWidthEmu,
  lineHidden: spec.valueAxisLineHidden,
  widthFields: {
    majorGridline: "valueAxisMajorGridlineWidthEmu",
    minorGridline: "valueAxisMinorGridlineWidthEmu",
    line: "valueAxisLineWidthEmu"
  },
  labelStyle: spec.valueAxisLabelStyle,
  labelRotationDeg: spec.valueAxisLabelRotationDeg,
  crosses: spec.valueAxisCrosses,
  crossBetween: spec.valueAxisCrossBetween
}, {
  axId: VAL_AX_ID,
  crossAxId: CAT_AX_ID,
  axPos: isHorizontalBar(spec) ? "b" : "l"
});
var xValAxis = (spec) => valueAxisElement({
  scaling: {
    ...spec.categoryAxisScaling,
    ...spec.categoryAxisNumberFormat !== void 0 ? { numberFormat: spec.categoryAxisNumberFormat } : {}
  },
  orientation: spec.categoryAxisOrientation,
  hidden: spec.categoryAxisHidden,
  majorGridlines: spec.categoryAxisMajorGridlines,
  majorGridlineColor: spec.categoryAxisMajorGridlineColor,
  majorGridlineWidthEmu: spec.categoryAxisMajorGridlineWidthEmu,
  minorGridlines: spec.categoryAxisMinorGridlines,
  minorGridlineColor: spec.categoryAxisMinorGridlineColor,
  minorGridlineWidthEmu: spec.categoryAxisMinorGridlineWidthEmu,
  title: spec.categoryAxisTitle,
  titleStyle: spec.categoryAxisTitleStyle,
  titleRotationDeg: spec.categoryAxisTitleRotationDeg,
  majorTickMark: spec.categoryAxisMajorTickMark,
  minorTickMark: spec.categoryAxisMinorTickMark,
  tickLabelPos: spec.categoryAxisTickLabelPos,
  lineColor: spec.categoryAxisLineColor,
  lineWidthEmu: spec.categoryAxisLineWidthEmu,
  lineHidden: spec.categoryAxisLineHidden,
  widthFields: {
    majorGridline: "categoryAxisMajorGridlineWidthEmu",
    minorGridline: "categoryAxisMinorGridlineWidthEmu",
    line: "categoryAxisLineWidthEmu"
  },
  labelStyle: spec.categoryAxisLabelStyle,
  labelRotationDeg: spec.categoryAxisLabelRotationDeg,
  crosses: void 0,
  crossBetween: "midCat"
}, {
  axId: CAT_AX_ID,
  crossAxId: VAL_AX_ID,
  axPos: "b"
});
var SER_AX_ID = 555555555;
var serAxis = (spec) => {
  const s = spec.seriesAxis ?? {};
  const children = [
    valNode(c("axId"), SER_AX_ID),
    elem(c("scaling"), { children: [valNode(c("orientation"), s.orientation ?? "minMax")] }),
    valNode(c("delete"), s.hidden ? "1" : "0"),
    valNode(c("axPos"), "b")
  ];
  if (s.majorGridlines) children.push(elem(c("majorGridlines")));
  if (s.title !== void 0) children.push(titleElement(s.title, s.titleStyle));
  children.push(valNode(c("majorTickMark"), "out"), valNode(c("minorTickMark"), "none"));
  if (s.tickLabelPos !== void 0) children.push(valNode(c("tickLblPos"), s.tickLabelPos));
  const line = lineSpPr(s.lineColor, void 0, "chart: seriesAxis");
  if (line !== null) children.push(line);
  const txPr = axisTxPrElement(s.labelStyle, void 0);
  if (txPr !== null) children.push(txPr);
  children.push(valNode(c("crossAx"), VAL_AX_ID));
  if (s.tickLabelSkip !== void 0) children.push(valNode(c("tickLblSkip"), s.tickLabelSkip));
  return elem(c("serAx"), { children });
};
var HIDDEN_DATA_LABELS = {
  showValue: false,
  showCategory: false,
  showSeriesName: false,
  showPercent: false
};
var buildDLblsFromLabels = (dl, pointLabels = void 0) => {
  const children = [];
  pointLabels?.forEach((pl, i) => {
    if (pl === null) return;
    children.push(elem(c("dLbl"), { children: [
      valNode(c("idx"), i),
      ...pl.text !== void 0 ? [elem(c("tx"), { children: [richText(pl.text, pl.textStyle)] })] : [],
      ...dLblGroupChildren(pl)
    ] }));
  });
  if (dl) {
    children.push(...dLblGroupChildren(dl));
    if (dl.showLeaderLines !== void 0) children.push(valNode(c("showLeaderLines"), dl.showLeaderLines ? "1" : "0"));
  }
  return children.length === 0 ? null : elem(c("dLbls"), { children });
};
var dLblGroupChildren = (dl) => {
  const children = [];
  if (dl.numberFormat !== void 0) children.push(elem(c("numFmt"), { attrs: [attr(qname("", "formatCode", ""), dl.numberFormat), attr(qname("", "sourceLinked", ""), "0")] }));
  if (dl.fillColor !== void 0) children.push(solidFillSpPr(dl.fillColor));
  if (dl.textStyle !== void 0) {
    const txPr = axisTxPrElement(dl.textStyle, void 0);
    if (txPr !== null) children.push(txPr);
  }
  if (dl.position !== void 0) children.push(valNode(c("dLblPos"), dl.position));
  children.push(valNode(c("showLegendKey"), dl.showLegendKey ? "1" : "0"), valNode(c("showVal"), dl.showValue ? "1" : "0"), valNode(c("showCatName"), dl.showCategory ? "1" : "0"), valNode(c("showSerName"), dl.showSeriesName ? "1" : "0"), valNode(c("showPercent"), dl.showPercent ? "1" : "0"), valNode(c("showBubbleSize"), dl.showBubbleSize ? "1" : "0"));
  if (dl.separator !== void 0) children.push(elem(c("separator"), { children: [text(dl.separator)] }));
  return children;
};
var dLblsElement = (spec) => buildDLblsFromLabels(spec.dataLabels);
var groupSeries = (g) => g.seriesIndices.map((i) => seriesElement(g.spec, i, g.layout));
var groupDLbls = (g) => {
  const dl = dLblsElement(g.spec);
  return dl ? [dl] : [];
};
var isThreeD = (spec) => spec.view3D !== void 0;
var hasSeriesAxis = (spec) => {
  if (spec.kind === "surface") return true;
  if (!isThreeD(spec)) return false;
  if (spec.kind === "line") return true;
  return (spec.kind === "bar" || spec.kind === "column" || spec.kind === "area") && spec.grouping === "standard";
};
var axIdNodes = (g) => [
  valNode(c("axId"), g.axes.cat),
  valNode(c("axId"), g.axes.val),
  ...hasSeriesAxis(g.spec) ? [valNode(c("axId"), SER_AX_ID)] : []
];
var gapDepthNodes = (spec) => spec.gapDepthPct !== void 0 ? [valNode(c("gapDepth"), gapAmountPercent(spec.gapDepthPct, "chart: gapDepthPct"))] : [];
var buildBarChart = (g, direction) => {
  const { spec } = g;
  const grouping = spec.grouping ?? "clustered";
  const children = [
    valNode(c("barDir"), direction),
    valNode(c("grouping"), grouping),
    valNode(c("varyColors"), spec.varyColors ? "1" : "0"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (spec.gapWidthPct !== void 0) children.push(valNode(c("gapWidth"), gapAmountPercent(spec.gapWidthPct, "chart: gapWidthPct")));
  if (isThreeD(spec)) {
    children.push(...gapDepthNodes(spec));
    if (spec.bar3DShape !== void 0) children.push(valNode(c("shape"), spec.bar3DShape));
    children.push(...axIdNodes(g));
    return elem(c("bar3DChart"), { children });
  }
  const overlapPct = spec.overlapPct ?? (grouping === "stacked" || grouping === "percentStacked" ? 100 : void 0);
  if (overlapPct !== void 0) children.push(valNode(c("overlap"), overlapPercent(overlapPct, "chart: overlapPct")));
  children.push(...axIdNodes(g));
  return elem(c("barChart"), { children });
};
var lineAreaGrouping = (spec) => spec.grouping === "stacked" || spec.grouping === "percentStacked" ? spec.grouping : "standard";
var upDownBarsElement = (bars) => {
  const bar = (name2, color3) => elem(c(name2), { children: color3 !== void 0 ? [solidFillSpPr(color3)] : [] });
  return elem(c("upDownBars"), { children: [
    ...bars.gapWidthPct !== void 0 ? [valNode(c("gapWidth"), gapAmountPercent(bars.gapWidthPct, "chart: upDownBars.gapWidthPct"))] : [],
    bar("upBars", bars.upColor),
    bar("downBars", bars.downColor)
  ] });
};
var buildLineChart = (g) => {
  const { spec } = g;
  const children = [
    valNode(c("grouping"), lineAreaGrouping(spec)),
    valNode(c("varyColors"), spec.varyColors ? "1" : "0"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (spec.dropLines) children.push(elem(c("dropLines")));
  if (isThreeD(spec)) {
    if (spec.hiLowLines || spec.upDownBars !== void 0) throw new Error("chart: hiLowLines / upDownBars are not available on a 3-D line chart");
    children.push(...gapDepthNodes(spec), ...axIdNodes(g));
    return elem(c("line3DChart"), { children });
  }
  if (spec.hiLowLines) children.push(elem(c("hiLowLines")));
  if (spec.upDownBars !== void 0) children.push(upDownBarsElement(spec.upDownBars));
  children.push(valNode(c("marker"), spec.lineMarkers === false ? "0" : "1"), ...axIdNodes(g));
  return elem(c("lineChart"), { children });
};
var buildAreaChart = (g) => {
  const { spec } = g;
  const children = [
    valNode(c("grouping"), lineAreaGrouping(spec)),
    valNode(c("varyColors"), spec.varyColors ? "1" : "0"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (spec.dropLines && spec.kind === "area") children.push(elem(c("dropLines")));
  if (isThreeD(spec)) {
    children.push(...gapDepthNodes(spec), ...axIdNodes(g));
    return elem(c("area3DChart"), { children });
  }
  children.push(...axIdNodes(g));
  return elem(c("areaChart"), { children });
};
var requireSingleSeries = (spec) => {
  if (spec.series.length !== 1) throw new Error(`${spec.kind} chart requires exactly one series`);
};
var firstSliceAngNodes = (spec) => spec.firstSliceAngleDeg !== void 0 ? [valNode(c("firstSliceAng"), firstSliceAngle(spec.firstSliceAngleDeg, "chart: firstSliceAngleDeg"))] : [];
var buildOfPieChart = (g, ofPie) => {
  const children = [
    valNode(c("ofPieType"), ofPie.type),
    valNode(c("varyColors"), "1"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (ofPie.gapWidthPct !== void 0) children.push(valNode(c("gapWidth"), gapAmountPercent(ofPie.gapWidthPct, "chart: ofPie.gapWidthPct")));
  if (ofPie.customSplit !== void 0 && ofPie.splitType !== "cust") throw new Error("chart: ofPie.customSplit requires ofPie.splitType 'cust'");
  if (ofPie.splitType !== void 0) children.push(valNode(c("splitType"), ofPie.splitType));
  if (ofPie.splitPos !== void 0) children.push(valNode(c("splitPos"), ofPie.splitPos));
  if (ofPie.customSplit !== void 0) children.push(elem(c("custSplit"), { children: ofPie.customSplit.map((idx) => valNode(c("secondPiePt"), idx)) }));
  if (ofPie.secondPieSizePct !== void 0) children.push(valNode(c("secondPieSize"), boundedInt(ofPie.secondPieSizePct, "secondPieSize", "chart: ofPie.secondPieSizePct")));
  if (ofPie.seriesLines) children.push(elem(c("serLines")));
  return elem(c("ofPieChart"), { children });
};
var buildPieChart = (g) => {
  const { spec } = g;
  requireSingleSeries(spec);
  if (spec.ofPie !== void 0) {
    if (isThreeD(spec)) throw new Error("chart: ofPie and view3D cannot be combined");
    return buildOfPieChart(g, spec.ofPie);
  }
  const children = [
    valNode(c("varyColors"), "1"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (isThreeD(spec)) {
    if (spec.firstSliceAngleDeg !== void 0) throw new Error("chart: a 3-D pie has no firstSliceAngleDeg; rotate it with view3D.rotY");
    return elem(c("pie3DChart"), { children });
  }
  children.push(...firstSliceAngNodes(spec));
  return elem(c("pieChart"), { children });
};
var buildDoughnutChart = (g) => {
  const { spec } = g;
  requireSingleSeries(spec);
  return elem(c("doughnutChart"), { children: [
    valNode(c("varyColors"), "1"),
    ...groupSeries(g),
    ...groupDLbls(g),
    ...firstSliceAngNodes(spec),
    valNode(c("holeSize"), holeSizePercent(spec.holeSizePct ?? 50, "chart: holeSizePct"))
  ] });
};
var buildScatterChart = (g) => elem(c("scatterChart"), { children: [
  valNode(c("scatterStyle"), g.spec.scatterStyle ?? "marker"),
  valNode(c("varyColors"), g.spec.varyColors ? "1" : "0"),
  ...groupSeries(g),
  ...groupDLbls(g),
  ...axIdNodes(g)
] });
var buildBubbleChart = (g) => {
  const { spec } = g;
  const children = [
    valNode(c("varyColors"), spec.varyColors ? "1" : "0"),
    ...groupSeries(g),
    ...groupDLbls(g)
  ];
  if (spec.bubbleScale !== void 0) children.push(valNode(c("bubbleScale"), boundedInt(spec.bubbleScale, "bubbleScale", "chart: bubbleScale")));
  if (spec.showNegativeBubbles !== void 0) children.push(valNode(c("showNegBubbles"), spec.showNegativeBubbles ? "1" : "0"));
  if (spec.bubbleSizeRepresents !== void 0) children.push(valNode(c("sizeRepresents"), spec.bubbleSizeRepresents === "width" ? "w" : "area"));
  children.push(...axIdNodes(g));
  return elem(c("bubbleChart"), { children });
};
var buildRadarChart = (g) => elem(c("radarChart"), { children: [
  valNode(c("radarStyle"), g.spec.radarStyle ?? "standard"),
  valNode(c("varyColors"), g.spec.varyColors ? "1" : "0"),
  ...groupSeries(g),
  ...groupDLbls(g),
  ...axIdNodes(g)
] });
var buildStockChart = (g) => {
  const { spec } = g;
  const count = spec.series.length;
  if (count !== 3 && count !== 4) throw new Error(`stock chart requires 3 series (high, low, close) or 4 (open, high, low, close); got ${count}`);
  const children = [...groupSeries(g), ...groupDLbls(g)];
  if (spec.dropLines) children.push(elem(c("dropLines")));
  if (spec.hiLowLines !== false) children.push(elem(c("hiLowLines")));
  if (spec.upDownBars !== void 0 && count !== 4) throw new Error("stock chart: upDownBars require the 4-series form (open, high, low, close)");
  if (count === 4) children.push(upDownBarsElement(spec.upDownBars ?? {}));
  children.push(...axIdNodes(g));
  return elem(c("stockChart"), { children });
};
var buildSurfaceChart = (g) => {
  const { spec } = g;
  const children = [];
  if (spec.surfaceWireframe !== void 0) children.push(valNode(c("wireframe"), spec.surfaceWireframe ? "1" : "0"));
  children.push(...groupSeries(g), ...axIdNodes(g));
  return elem(c(spec.surfaceContour === true ? "surfaceChart" : "surface3DChart"), { children });
};
var buildPlotGroup = (g, kind) => {
  switch (kind) {
    case "column":
      return buildBarChart(g, "col");
    case "bar":
      return buildBarChart(g, "bar");
    case "line":
      return buildLineChart(g);
    case "area":
      return buildAreaChart(g);
    case "pie":
      return buildPieChart(g);
    case "doughnut":
      return buildDoughnutChart(g);
    case "scatter":
      return buildScatterChart(g);
    case "bubble":
      return buildBubbleChart(g);
    case "radar":
      return buildRadarChart(g);
    case "stock":
      return buildStockChart(g);
    case "surface":
      return buildSurfaceChart(g);
    default:
      throw new Error(`unsupported chart kind: ${String(kind)}`);
  }
};
var secondaryValAxis = (spec) => {
  const s = spec.secondaryValueAxis ?? {};
  return valueAxisElement({
    scaling: secondaryAxisScaling(spec.secondaryValueAxis),
    orientation: void 0,
    hidden: void 0,
    majorGridlines: s.majorGridlines,
    majorGridlineColor: s.majorGridlineColor,
    majorGridlineWidthEmu: s.majorGridlineWidthEmu,
    minorGridlines: void 0,
    minorGridlineColor: void 0,
    minorGridlineWidthEmu: void 0,
    title: s.title,
    titleStyle: s.titleStyle,
    titleRotationDeg: void 0,
    majorTickMark: s.majorTickMark,
    minorTickMark: s.minorTickMark,
    tickLabelPos: s.tickLabelPos,
    lineColor: s.lineColor,
    lineWidthEmu: s.lineWidthEmu,
    lineHidden: void 0,
    widthFields: {
      majorGridline: "secondaryValueAxis.majorGridlineWidthEmu",
      minorGridline: "secondaryValueAxis.minorGridlineWidthEmu",
      line: "secondaryValueAxis.lineWidthEmu"
    },
    labelStyle: s.labelStyle,
    labelRotationDeg: void 0,
    crosses: "max",
    crossBetween: s.crossBetween
  }, {
    axId: SEC_VAL_AX_ID,
    crossAxId: SEC_CAT_AX_ID,
    axPos: "r"
  });
};
var secondaryCatAxis = (spec) => elem(c("catAx"), { children: [
  valNode(c("axId"), SEC_CAT_AX_ID),
  elem(c("scaling"), { children: [valNode(c("orientation"), "minMax")] }),
  valNode(c("delete"), "1"),
  valNode(c("axPos"), isHorizontalBar(spec) ? "l" : "b"),
  valNode(c("crossAx"), SEC_VAL_AX_ID)
] });
var rPrAttrsFromStyle = (style) => {
  const attrs = [];
  const children = [];
  if (style?.sizePt !== void 0) attrs.push(attr(qname("", "sz", ""), String(Math.round(style.sizePt * 100))));
  if (style?.bold === true) attrs.push(attr(qname("", "b", ""), "1"));
  if (style?.bold === false) attrs.push(attr(qname("", "b", ""), "0"));
  if (style?.italic === true) attrs.push(attr(qname("", "i", ""), "1"));
  if (style?.italic === false) attrs.push(attr(qname("", "i", ""), "0"));
  if (style?.color !== void 0) {
    const hex2 = style.color.startsWith("#") ? style.color.slice(1) : style.color;
    children.push(elem(a$2("solidFill"), { children: [elem(a$2("srgbClr"), { attrs: [attr(qname("", "val", ""), hex2.toUpperCase())] })] }));
  }
  if (style?.font !== void 0) {
    const typeface = attr(qname("", "typeface", ""), style.font);
    children.push(elem(a$2("latin"), { attrs: [typeface] }));
    children.push(elem(a$2("ea"), { attrs: [typeface] }));
  }
  if (style?.fontComplexScript !== void 0) children.push(elem(a$2("cs"), { attrs: [attr(qname("", "typeface", ""), style.fontComplexScript)] }));
  return {
    attrs,
    children
  };
};
var manualLayoutElement = (position, size, target) => elem(c("layout"), { children: [elem(c("manualLayout"), { children: [
  ...target !== void 0 ? [valNode(c("layoutTarget"), target)] : [],
  valNode(c("xMode"), "edge"),
  valNode(c("yMode"), "edge"),
  valNode(c("x"), position.x),
  valNode(c("y"), position.y),
  ...size !== void 0 ? [valNode(c("w"), size.w), valNode(c("h"), size.h)] : []
] })] });
var richText = (value, style) => {
  const run2 = elem(a$2("r"), { children: [...style !== void 0 ? [elem(a$2("rPr"), rPrAttrsFromStyle(style))] : [], elem(a$2("t"), { children: [text(value)] })] });
  const pPr = style !== void 0 ? [elem(a$2("pPr"), { children: [elem(a$2("defRPr"), rPrAttrsFromStyle(style))] })] : [];
  return elem(c("rich"), { children: [
    elem(a$2("bodyPr")),
    elem(a$2("lstStyle")),
    elem(a$2("p"), { children: [...pPr, run2] })
  ] });
};
var titleElement = (title, style, rotationDeg, placement) => {
  const pPr = elem(a$2("pPr"), { children: [elem(a$2("defRPr"))] });
  const { attrs: runAttrs, children: runChildren } = rPrAttrsFromStyle(style);
  const runRPr = elem(a$2("rPr"), {
    attrs: runAttrs,
    children: runChildren
  });
  const tRun = elem(a$2("r"), { children: [runRPr, elem(a$2("t"), { children: [text(title)] })] });
  const para = elem(a$2("p"), { children: [pPr, tRun] });
  const rich = elem(c("rich"), { children: [
    elem(a$2("bodyPr"), { attrs: [
      ...rotationDeg !== void 0 ? [attr(qname("", "rot", ""), String(Math.round(rotationDeg * 6e4)))] : [],
      attr(qname("", "spcFirstLastPara", ""), "1"),
      attr(qname("", "vertOverflow", ""), "ellipsis"),
      ...rotationDeg !== void 0 ? [attr(qname("", "vert", ""), "horz")] : [],
      attr(qname("", "wrap", ""), "square"),
      attr(qname("", "anchor", ""), "ctr"),
      attr(qname("", "anchorCtr", ""), "1")
    ] }),
    elem(a$2("lstStyle")),
    para
  ] });
  return elem(c("title"), { children: [
    elem(c("tx"), { children: [rich] }),
    ...placement?.layout !== void 0 ? [manualLayoutElement(placement.layout)] : [],
    valNode(c("overlay"), placement?.overlay === true ? "1" : "0")
  ] });
};
var view3DDefaults = (spec) => {
  if (spec.kind === "surface" && spec.surfaceContour === true) return {
    rotX: 90,
    rotY: 0,
    rightAngleAxes: false,
    perspective: 0
  };
  if (spec.kind === "pie") return {
    rotX: 30,
    rotY: 0,
    rightAngleAxes: false
  };
  if (spec.kind === "surface") return {
    rotX: 15,
    rotY: 20,
    rightAngleAxes: false,
    perspective: 30
  };
  return {
    rotX: 15,
    rotY: 20,
    rightAngleAxes: true
  };
};
var view3DElement = (spec) => {
  const v = {
    ...view3DDefaults(spec),
    ...spec.view3D
  };
  const children = [];
  if (v.rotX !== void 0) children.push(valNode(c("rotX"), boundedInt(v.rotX, "rotX", "chart: view3D.rotX")));
  if (v.heightPercent !== void 0) children.push(valNode(c("hPercent"), boundedInt(v.heightPercent, "heightPercent", "chart: view3D.heightPercent")));
  if (v.rotY !== void 0) children.push(valNode(c("rotY"), boundedInt(v.rotY, "rotY", "chart: view3D.rotY")));
  if (v.depthPercent !== void 0) children.push(valNode(c("depthPercent"), boundedInt(v.depthPercent, "depthPercent", "chart: view3D.depthPercent")));
  if (v.rightAngleAxes !== void 0) children.push(valNode(c("rAngAx"), v.rightAngleAxes ? "1" : "0"));
  if (v.perspective !== void 0) children.push(valNode(c("perspective"), boundedInt(v.perspective, "perspective", "chart: view3D.perspective")));
  return elem(c("view3D"), { children });
};
var KINDS_WITH_VIEW_3D = /* @__PURE__ */ new Set([
  "bar",
  "column",
  "line",
  "area",
  "pie",
  "surface"
]);
var AXISLESS_KINDS = /* @__PURE__ */ new Set(["pie", "doughnut"]);
var XY_KINDS = /* @__PURE__ */ new Set(["scatter", "bubble"]);
var validateSpec = (spec, usesComboFields) => {
  if (usesComboFields && !COMBO_KINDS.has(spec.kind)) throw new Error(`chart kind '${spec.kind}' does not support per-series chartKind / secondaryAxis (combo charts require a bar / column / line / area base kind)`);
  if (spec.view3D !== void 0) {
    if (!KINDS_WITH_VIEW_3D.has(spec.kind)) throw new Error(`chart kind '${spec.kind}' has no 3-D variant; view3D applies to bar / column / line / area / pie / surface`);
    if (usesComboFields) throw new Error("chart: view3D cannot be combined with a combo chart");
  }
  if ((spec.bar3DShape !== void 0 || spec.gapDepthPct !== void 0) && spec.view3D === void 0) throw new Error("chart: bar3DShape / gapDepthPct require view3D");
  if (spec.ofPie !== void 0 && spec.kind !== "pie") throw new Error(`chart: ofPie applies to kind 'pie', not '${spec.kind}'`);
  if (spec.dataTable !== void 0 && (AXISLESS_KINDS.has(spec.kind) || XY_KINDS.has(spec.kind))) throw new Error(`chart kind '${spec.kind}' cannot show a data table`);
  if (spec.categoryAxisDate !== void 0) {
    if (AXISLESS_KINDS.has(spec.kind) || XY_KINDS.has(spec.kind)) throw new Error(`chart kind '${spec.kind}' has no category axis to make a date axis of`);
    if (spec.categoryGroupLevels !== void 0) throw new Error("chart: a date axis cannot have categoryGroupLevels");
    spec.categories.forEach((category, i) => {
      if (category.trim() === "" || !Number.isFinite(Number(category))) throw new Error(`chart: categories[${i}] is ${JSON.stringify(category)}; a date axis needs date serial numbers (e.g. "45292" for 2024-01-01)`);
    });
  }
  if (spec.categoryAxisScaling !== void 0 && spec.categoryAxisDate === void 0 && !XY_KINDS.has(spec.kind)) throw new Error("chart: categoryAxisScaling needs a numeric horizontal axis \u2014 a scatter / bubble chart or a date axis");
  spec.categoryGroupLevels?.forEach((level, i) => {
    if (level.length !== spec.categories.length) throw new Error(`chart: categoryGroupLevels[${i}] has ${level.length} entries for ${spec.categories.length} categories`);
  });
  if (XY_KINDS.has(spec.kind)) spec.series.forEach((series) => {
    if (series.xValues === void 0) throw new Error(`chart: ${spec.kind} series '${series.name}' needs xValues`);
    if (spec.kind === "bubble" && series.bubbleSizes === void 0) throw new Error(`chart: bubble series '${series.name}' needs bubbleSizes`);
  });
};
var dataTableElement = (table) => {
  const children = [
    valNode(c("showHorzBorder"), table.showHorizontalBorder === false ? "0" : "1"),
    valNode(c("showVertBorder"), table.showVerticalBorder === false ? "0" : "1"),
    valNode(c("showOutline"), table.showOutline === false ? "0" : "1"),
    valNode(c("showKeys"), table.showKeys === false ? "0" : "1")
  ];
  const txPr = axisTxPrElement(table.textStyle, void 0);
  if (txPr !== null) children.push(txPr);
  return elem(c("dTable"), { children });
};
var buildChartSpaceDoc = (spec) => {
  const usesComboFields = spec.series.some((series) => series.chartKind !== void 0 || series.secondaryAxis === true);
  validateSpec(spec, usesComboFields);
  const layout = layoutChartSheet(spec);
  let plottedGroups;
  let hasSecondary = false;
  if (usesComboFields) {
    const groups = comboPlotGroups(spec);
    hasSecondary = groups.some((group2) => group2.secondary);
    plottedGroups = groups.map((group2) => buildPlotGroup({
      spec,
      layout,
      seriesIndices: group2.indices,
      axes: group2.secondary ? SECONDARY_AXES : PRIMARY_AXES
    }, group2.kind));
  } else plottedGroups = [buildPlotGroup({
    spec,
    layout,
    seriesIndices: spec.series.map((_, i) => i),
    axes: PRIMARY_AXES
  }, spec.kind)];
  const plotLayout = spec.plotAreaLayout;
  const plotAreaChildren = [plotLayout !== void 0 ? manualLayoutElement(plotLayout, plotLayout, plotLayout.target) : elem(c("layout")), ...plottedGroups];
  if (!AXISLESS_KINDS.has(spec.kind)) {
    plotAreaChildren.push(XY_KINDS.has(spec.kind) ? xValAxis(spec) : catAxis(spec), valAxis(spec));
    if (hasSeriesAxis(spec)) plotAreaChildren.push(serAxis(spec));
    if (hasSecondary) plotAreaChildren.push(secondaryValAxis(spec), secondaryCatAxis(spec));
  }
  if (spec.dataTable !== void 0) plotAreaChildren.push(dataTableElement(spec.dataTable));
  if (spec.plotAreaFill !== void 0 || spec.plotAreaStrokeColor !== void 0) plotAreaChildren.push(spPrChildren(spec.plotAreaFill, spec.plotAreaStrokeColor));
  const plotArea = elem(c("plotArea"), { children: plotAreaChildren });
  const chartChildren = [];
  if (spec.title !== void 0) chartChildren.push(titleElement(spec.title, spec.titleStyle, void 0, {
    ...spec.titleOverlay !== void 0 ? { overlay: spec.titleOverlay } : {},
    ...spec.titleLayout !== void 0 ? { layout: spec.titleLayout } : {}
  }));
  chartChildren.push(valNode(c("autoTitleDeleted"), spec.title !== void 0 ? "0" : "1"));
  if (spec.view3D !== void 0 || spec.kind === "surface") chartChildren.push(view3DElement(spec));
  chartChildren.push(plotArea);
  if (spec.legend !== void 0 && spec.legend.position !== null) {
    const legendChildren = [valNode(c("legendPos"), spec.legend.position)];
    for (const idx of spec.legend.hiddenIndices ?? []) legendChildren.push(elem(c("legendEntry"), { children: [valNode(c("idx"), idx), valNode(c("delete"), "1")] }));
    if (spec.legend.layout !== void 0) legendChildren.push(manualLayoutElement(spec.legend.layout, spec.legend.layout));
    legendChildren.push(valNode(c("overlay"), spec.legend.overlay ? "1" : "0"));
    if (spec.legend.textStyle !== void 0) {
      const txPr = axisTxPrElement(spec.legend.textStyle, void 0);
      if (txPr !== null) legendChildren.push(txPr);
    }
    chartChildren.push(elem(c("legend"), { children: legendChildren }));
  }
  chartChildren.push(valNode(c("plotVisOnly"), spec.plotVisibleCellsOnly === false ? "0" : "1"), valNode(c("dispBlanksAs"), spec.dispBlanksAs ?? "gap"));
  const chart = elem(c("chart"), { children: chartChildren });
  const externalData = elem(c("externalData"), {
    attrs: [attr(r("id"), "rId1")],
    children: [valNode(c("autoUpdate"), "0")]
  });
  const rootChildren = [];
  if (spec.date1904) rootChildren.push(valNode(c("date1904"), "1"));
  if (spec.language !== void 0) rootChildren.push(valNode(c("lang"), spec.language));
  if (spec.roundedCorners) rootChildren.push(valNode(c("roundedCorners"), "1"));
  if (spec.chartStyle !== void 0) rootChildren.push(valNode(c("style"), Math.round(spec.chartStyle)));
  rootChildren.push(chart);
  if (spec.chartAreaFill !== void 0 || spec.chartAreaStrokeColor !== void 0) rootChildren.push(spPrChildren(spec.chartAreaFill, spec.chartAreaStrokeColor));
  rootChildren.push(externalData);
  return {
    kind: "document",
    decl: {
      version: "1.0",
      encoding: "UTF-8",
      standalone: "yes"
    },
    prolog: [],
    root: elem(c("chartSpace"), {
      prefixDecls: /* @__PURE__ */ new Map([
        ["c", NS_C$1],
        ["a", NS_A$1],
        ["r", NS_R]
      ]),
      children: rootChildren
    }),
    epilog: []
  };
};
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
function copyPartGraphs(sourcePkg, targetPkg, roots, sharedTypes = /* @__PURE__ */ new Set(), existingCopies = /* @__PURE__ */ new Map()) {
  const parts = new Map(sourcePkg.parts.map((part) => [part.name.toLowerCase(), part]));
  const occupied = new Set(targetPkg.parts.map((part) => part.name.toLowerCase()));
  const copies = new Map([...existingCopies].map(([source, target]) => [source.toLowerCase(), target]));
  const pending = [];
  const planned = [];
  const encoder = new TextEncoder();
  const decoder2 = new TextDecoder();
  const counters = /* @__PURE__ */ new Map();
  const allocate = (name2) => {
    const dot = name2.lastIndexOf(".");
    const split = dot > name2.lastIndexOf("/") ? dot : name2.length;
    const stem = name2.slice(0, split);
    const extension = name2.slice(split);
    let n = counters.get(name2.toLowerCase()) ?? 1;
    let candidate2;
    do
      candidate2 = partName(`${stem}-copy${n++}${extension}`);
    while (occupied.has(candidate2.toLowerCase()));
    counters.set(name2.toLowerCase(), n);
    occupied.add(candidate2.toLowerCase());
    return candidate2;
  };
  for (const [source, destination] of roots) {
    if (copies.has(source.toLowerCase())) continue;
    copies.set(source.toLowerCase(), destination ?? allocate(source));
    if (destination) occupied.add(destination.toLowerCase());
    pending.push(source);
  }
  for (let index = 0; index < pending.length; index++) {
    const name2 = pending[index];
    const part = parts.get(name2.toLowerCase());
    if (!part) throw new Error(`Cannot duplicate missing dependency ${name2}`);
    const copy2 = copies.get(name2.toLowerCase());
    planned.push({
      name: copy2,
      contentType: part.contentType,
      data: new Uint8Array(part.data)
    });
    const relsPart = parts.get(relsPartNameFor(name2).toLowerCase());
    if (!relsPart) continue;
    const doc = parseXml(decoder2.decode(relsPart.data));
    for (const element of doc.root.children) {
      if (element.kind !== "element" || element.name.localName !== "Relationship" || element.name.namespaceURI !== NS.relationships) continue;
      const target = element.attrs.find((attribute) => attribute.name.namespaceURI === "" && attribute.name.localName === "Target");
      const type = element.attrs.find((attribute) => attribute.name.namespaceURI === "" && attribute.name.localName === "Type")?.value;
      const mode = element.attrs.find((attribute) => attribute.name.namespaceURI === "" && attribute.name.localName === "TargetMode")?.value;
      if (!target || !type) throw new Error(`Invalid relationship in ${relsPart.name}`);
      if (mode === "External") continue;
      const resolved = resolveTarget(name2, target.value);
      if (!parts.has(resolved.toLowerCase())) throw new Error(`Cannot duplicate missing dependency ${resolved}`);
      let mapped = copies.get(resolved.toLowerCase());
      if (!mapped && !sharedTypes.has(type)) {
        mapped = allocate(resolved);
        copies.set(resolved.toLowerCase(), mapped);
        pending.push(resolved);
      }
      element.attrs = element.attrs.map((attribute) => attribute === target ? {
        ...attribute,
        value: mapped ?? resolved
      } : attribute);
    }
    planned.push({
      name: relsPartNameFor(copy2),
      contentType: relsPart.contentType,
      data: encoder.encode(serializeXml(doc))
    });
  }
  const names = new Set(targetPkg.parts.map((part) => part.name.toLowerCase()));
  for (const part of planned) {
    const key = part.name.toLowerCase();
    if (names.has(key)) throw new Error(`Cannot duplicate into existing part ${part.name}`);
    names.add(key);
  }
  for (const part of planned) targetPkg.addPart(part.name, part.contentType, part.data);
  return copies;
}
var NAME_ALPHA_MOD_FIX_FN = qname("a", "alphaModFix", NS.dml);
var ATTR_AMT_FN = qname("", "amt", "");
var insertBlipEffect = (blip, effect) => {
  const extensionIndex = blip.children.findIndex((child) => child.kind === "element" && child.name.namespaceURI === NS.dml && child.name.localName === "extLst");
  if (extensionIndex === -1) blip.children.push(effect);
  else blip.children.splice(extensionIndex, 0, effect);
};
var writeImageOpacity = (blip, opacity) => {
  if (opacity !== null && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)) throw new RangeError(`opacity must be in [0, 1], got ${opacity}`);
  blip.children = blip.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "alphaModFix"));
  if (opacity !== null) insertBlipEffect(blip, elem(NAME_ALPHA_MOD_FIX_FN, { attrs: [attr(ATTR_AMT_FN, String(Math.round(opacity * 1e5)))] }));
};
var readImageIntrinsicSize = (fill, bytes) => {
  const pixels = readImagePixelSize(bytes);
  if (!pixels) return null;
  const override = Number(getAttrValue(fill, qname("", "dpi", "")));
  const resolution = readImageResolution(bytes);
  const dpiX = override > 0 ? override : resolution?.x ?? 96;
  const dpiY = override > 0 ? override : resolution?.y ?? 96;
  return {
    width: inches(pixels.width / dpiX),
    height: inches(pixels.height / dpiY)
  };
};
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
  for (const c2 of root.children) {
    if (c2.kind !== "element") continue;
    if (c2.name.namespaceURI === NS.pml && c2.name.localName === "clrMapOvr") {
      ovr = c2;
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
var setSlideBackground = (slide, color3, opacity) => {
  setSlideBackgroundXml(slide, (bgPr) => setSolidFill$1(bgPr, {
    color: color3,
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
  const layoutRel = slideRels.items.find((r2) => r2.type === REL_TYPES.slideLayout && r2.targetMode !== "External");
  if (!layoutRel) return null;
  return layoutRel.target.startsWith("/") ? partName(layoutRel.target) : resolveTarget(slide[SLIDE_PART_NAME], layoutRel.target);
};
var getSlideMasterRoot = (slide) => {
  const pkg = slide[INTERNAL_PACKAGE];
  const layoutPartName = getSlideLayoutPartName(slide);
  if (!layoutPartName) return null;
  const layoutRels = pkg.getRels(layoutPartName);
  if (layoutRels === null) return null;
  const masterRel = layoutRels.items.find((r2) => r2.type === REL_TYPES.slideMaster && r2.targetMode !== "External");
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
var firstColorChild$1 = (solidFill2) => {
  for (const c2 of solidFill2.children) if (c2.kind === "element" && c2.name.namespaceURI === NS.dml) return c2;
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
    const solidFill2 = defRPr ? firstChildElement(defRPr, NAME_SOLID_FILL) : null;
    const colorEl = solidFill2 ? firstColorChild$1(solidFill2) : null;
    if (colorEl) {
      const hex2 = resolveDrawingColor(colorEl, theme, clrMap);
      if (hex2) return hex2;
    }
  }
  return resolveSchemeToken("tx1", theme, clrMap);
};
var CHART_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.drawingml.chart+xml";
var EMBEDDED_XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
var allocateChartIndex = (pkg) => {
  let next = 1;
  const re = /^\/ppt\/charts\/chart(\d+)\.xml$/;
  for (const p of pkg.parts) {
    const m2 = p.name.match(re);
    if (m2?.[1] !== void 0) {
      const n = Number.parseInt(m2[1], 10);
      if (Number.isFinite(n) && n >= next) next = n + 1;
    }
  }
  return next;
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
var buildChartGraphicFrame = (opts) => {
  const nvGraphicFramePr = elem(NAME_NV_GRAPHIC_FRAME_PR, { children: [
    elem(NAME_C_NV_PR_FN, { attrs: [attr(qname("", "id", ""), String(opts.id)), attr(qname("", "name", ""), opts.name)] }),
    elem(NAME_C_NV_GRAPHIC_FRAME_PR),
    elem(NAME_NV_PR$1)
  ] });
  const xfrm = elem(NAME_XFRM$1, { children: [elem(NAME_OFF$1, { attrs: [attr(qname("", "x", ""), String(emuCoordinate(opts.x, "addSlideChart: x"))), attr(qname("", "y", ""), String(emuCoordinate(opts.y, "addSlideChart: y")))] }), elem(NAME_EXT$3, { attrs: [attr(qname("", "cx", ""), String(emuExtent(opts.w, "addSlideChart: w"))), attr(qname("", "cy", ""), String(emuExtent(opts.h, "addSlideChart: h")))] })] });
  const chartRef = elem(NAME_C_CHART, {
    prefixDecls: /* @__PURE__ */ new Map([["c", NS.chart], ["r", NS.officeDocRels]]),
    attrs: [attr(qname("r", "id", NS.officeDocRels), opts.rEmbed)]
  });
  return elem(NAME_GRAPHIC_FRAME, { children: [
    nvGraphicFramePr,
    xfrm,
    elem(NAME_GRAPHIC, { children: [elem(NAME_GRAPHIC_DATA, {
      attrs: [attr(qname("", "uri", ""), NS.chart)],
      children: [chartRef]
    })] })
  ] });
};
var checkChartColor = (value, label) => {
  if (value === null || value === void 0) return;
  if (parseSrgbHex(value) === null) throw new Error(`${label}: invalid chart color ${JSON.stringify(value)} \u2014 expected an sRGB hex like "#4472C4" or "4472C4"`);
};
var validateChartSpecColors = (spec) => {
  checkChartColor(spec.plotAreaFill, "addSlideChart: plotAreaFill");
  checkChartColor(spec.plotAreaStrokeColor, "addSlideChart: plotAreaStrokeColor");
  checkChartColor(spec.chartAreaFill, "addSlideChart: chartAreaFill");
  checkChartColor(spec.chartAreaStrokeColor, "addSlideChart: chartAreaStrokeColor");
  checkChartColor(spec.valueAxisMajorGridlineColor, "addSlideChart: valueAxisMajorGridlineColor");
  checkChartColor(spec.valueAxisMinorGridlineColor, "addSlideChart: valueAxisMinorGridlineColor");
  checkChartColor(spec.categoryAxisMajorGridlineColor, "addSlideChart: categoryAxisMajorGridlineColor");
  checkChartColor(spec.categoryAxisMinorGridlineColor, "addSlideChart: categoryAxisMinorGridlineColor");
  checkChartColor(spec.valueAxisLineColor, "addSlideChart: valueAxisLineColor");
  checkChartColor(spec.categoryAxisLineColor, "addSlideChart: categoryAxisLineColor");
  checkChartColor(spec.secondaryValueAxis?.majorGridlineColor, "addSlideChart: secondaryValueAxis.majorGridlineColor");
  checkChartColor(spec.secondaryValueAxis?.lineColor, "addSlideChart: secondaryValueAxis.lineColor");
  checkChartColor(spec.dataLabels?.fillColor, "addSlideChart: dataLabels.fillColor");
  checkChartColor(spec.upDownBars?.upColor, "addSlideChart: upDownBars.upColor");
  checkChartColor(spec.upDownBars?.downColor, "addSlideChart: upDownBars.downColor");
  checkChartColor(spec.seriesAxis?.lineColor, "addSlideChart: seriesAxis.lineColor");
  spec.series.forEach((series, i) => {
    checkChartColor(series.color, `addSlideChart: series[${i}].color`);
    checkChartColor(series.lineColor, `addSlideChart: series[${i}].lineColor`);
    checkChartColor(series.markerColor, `addSlideChart: series[${i}].markerColor`);
    checkChartColor(series.markerLineColor, `addSlideChart: series[${i}].markerLineColor`);
    checkChartColor(series.trendline?.color, `addSlideChart: series[${i}].trendline.color`);
    checkChartColor(series.errorBars?.color, `addSlideChart: series[${i}].errorBars.color`);
    checkChartColor(series.xErrorBars?.color, `addSlideChart: series[${i}].xErrorBars.color`);
    checkChartColor(series.dataLabels?.fillColor, `addSlideChart: series[${i}].dataLabels.fillColor`);
    series.pointDataLabels?.forEach((label, j) => {
      checkChartColor(label?.fillColor, `addSlideChart: series[${i}].pointDataLabels[${j}].fillColor`);
    });
    series.pointColors?.forEach((c2, j) => {
      checkChartColor(c2, `addSlideChart: series[${i}].pointColors[${j}]`);
    });
  });
};
var validateChartSpecAxes = (spec) => {
  if (spec.series.length > 0 && spec.series.every((series) => series.secondaryAxis === true)) throw new Error("chart: at least one series must plot on the primary axis");
};
var withChartDefaultTextColor = (spec, color3) => {
  if (color3 === null) return spec;
  const withColor = (style) => style === void 0 ? { color: color3 } : style.color === void 0 ? {
    ...style,
    color: color3
  } : style;
  const shared = {
    ...spec.title !== void 0 ? { titleStyle: withColor(spec.titleStyle) } : {},
    ...spec.legend !== void 0 ? { legend: {
      ...spec.legend,
      textStyle: withColor(spec.legend.textStyle)
    } } : {},
    ...spec.dataLabels !== void 0 ? { dataLabels: {
      ...spec.dataLabels,
      textStyle: withColor(spec.dataLabels.textStyle)
    } } : {}
  };
  if (spec.kind === "pie" || spec.kind === "doughnut") return {
    ...spec,
    ...shared
  };
  const axisLabels = {
    categoryAxisLabelStyle: withColor(spec.categoryAxisLabelStyle),
    valueAxisLabelStyle: withColor(spec.valueAxisLabelStyle)
  };
  if (!(spec.view3D === void 0 && (spec.kind === "bar" || spec.kind === "column" || spec.kind === "line" || spec.kind === "area"))) return {
    ...spec,
    ...shared,
    ...axisLabels
  };
  const hasSecondary = spec.series.some((series) => series.secondaryAxis === true);
  const secondary = spec.secondaryValueAxis ?? {};
  return {
    ...spec,
    ...shared,
    ...axisLabels,
    ...hasSecondary ? { secondaryValueAxis: {
      ...secondary,
      labelStyle: withColor(secondary.labelStyle),
      ...secondary.title !== void 0 ? { titleStyle: withColor(secondary.titleStyle) } : {}
    } } : {}
  };
};
var addSlideChart = (slide, opts) => {
  validateChartSpecEnums(opts.spec, "addSlideChart");
  validateChartSpecColors(opts.spec);
  validateChartSpecAxes(opts.spec);
  const spec = withChartDefaultTextColor(opts.spec, resolveDeckBodyTextColor(slide));
  const pkg = slide[INTERNAL_PACKAGE];
  const chartN = allocateChartIndex(pkg);
  const chartPartName = partName(`/ppt/charts/chart${chartN}.xml`);
  const xlsxPartName = partName(`/ppt/embeddings/Microsoft_Excel_Worksheet${chartN}.xlsx`);
  const xlsxBytes = buildEmbeddedXlsx(layoutChartSheet(spec).grid);
  const chartBytes = encode$1(serializeXml(buildChartSpaceDoc(spec)));
  pkg.addPart(chartPartName, CHART_CONTENT_TYPE, chartBytes);
  pkg.addPart(xlsxPartName, EMBEDDED_XLSX_CONTENT_TYPE, xlsxBytes);
  setOpcDefault(pkg, "rels", "application/vnd.openxmlformats-package.relationships+xml");
  const chartRels = emptyRels();
  chartRels.items.push({
    id: "rId1",
    type: REL_TYPES.package,
    target: `../embeddings/Microsoft_Excel_Worksheet${chartN}.xlsx`,
    targetMode: "Internal"
  });
  pkg.setRels(chartPartName, chartRels);
  const slideRels = pkg.getRels(slide[SLIDE_PART_NAME]) ?? emptyRels();
  const slideChartRId = nextRelId(slideRels.items.map((r2) => r2.id));
  slideRels.items.push({
    id: slideChartRId,
    type: REL_TYPES.chart,
    target: `../charts/chart${chartN}.xml`,
    targetMode: "Internal"
  });
  pkg.setRels(slide[SLIDE_PART_NAME], slideRels);
  return appendAndReturnNewShape(slide, buildChartGraphicFrame({
    id: nextShapeId(slide),
    name: opts.name ?? `Chart ${chartN}`,
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    rEmbed: slideChartRId
  }));
};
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
  rootRels.items = rootRels.items.filter((r2) => r2.type !== REL_TYPES.coreProperties);
  const rId = nextRelId(rootRels.items.map((r2) => r2.id));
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
var tableRows = (tbl) => tbl.children.filter((c2) => c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "tr");
var rowCells = (tr) => tr.children.filter((c2) => c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "tc");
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
  tblPr.children = tblPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "tableStyleId"));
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
  tcPr.children = tcPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === local));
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
var setTableCellMargins = (cell, margins) => {
  const tcPr = ensureCellTcPr(cell);
  const MAR_ATTRS = /* @__PURE__ */ new Set([
    "marL",
    "marR",
    "marT",
    "marB"
  ]);
  tcPr.attrs = tcPr.attrs.filter((a) => !(a.name.namespaceURI === "" && MAR_ATTRS.has(a.name.localName)));
  if (margins !== null) {
    const pairs = [
      ["marL", margins.left],
      ["marR", margins.right],
      ["marT", margins.top],
      ["marB", margins.bottom]
    ];
    for (const [name2, val] of pairs) if (val !== null && val !== void 0) {
      const emu2 = emuCoordinate32(val, `setTableCellMargins: ${name2}`);
      tcPr.attrs.push(attr(qname("", name2, ""), String(emu2)));
    }
  }
  commitTableCell(cell);
};
var setTableCellFill = (cell, color3) => {
  setSolidFill$1(ensureCellTcPr(cell), color3);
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
  const notesRel = rels.items.find((r2) => r2.type === REL_TYPES.notesSlide);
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
var appendSlideNotes = (slide, text3) => {
  const existing = getSlideNotes(slide);
  setSlideNotes(slide, existing === null || existing.length === 0 ? text3 : `${existing}
${text3}`);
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
  const existingIds = slideRels.items.map((r2) => r2.id);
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
var SHAPES = /* @__PURE__ */ new Set([
  "sp",
  "pic",
  "cxnSp",
  "graphicFrame",
  "grpSp"
]);
var TEXT_PROPS = /* @__PURE__ */ new Set([
  "rPr",
  "defRPr",
  "endParaRPr"
]);
var PARAGRAPH_PROPS = /* @__PURE__ */ new Set([
  "pPr",
  "defPPr",
  ...Array.from({ length: 9 }, (_, i) => `lvl${i + 1}pPr`)
]);
var materializeTableFontDefaults = (body) => {
  const child = (node, name2) => node && firstChildElement(node, qname("a", name2, NS.dml));
  const size = (node) => node && getAttrValue(node, qname("", "sz", ""));
  const ensureSize = (parent, name2) => {
    let props2 = child(parent, name2);
    if (!props2) {
      props2 = elem(qname("a", name2, NS.dml));
      if (name2 === "rPr") parent.children.unshift(props2);
      else parent.children.push(props2);
    }
    if (size(props2) === null) props2.attrs.push(attr(qname("", "sz", ""), "1800"));
  };
  const list = child(body, "lstStyle");
  for (const paragraph of body.children) {
    if (paragraph.kind !== "element" || paragraph.name.namespaceURI !== NS.dml || paragraph.name.localName !== "p") continue;
    const pPr = child(paragraph, "pPr");
    const level = Number(pPr && getAttrValue(pPr, qname("", "lvl", ""))) || 0;
    const levelProps = child(list, `lvl${level + 1}pPr`) ?? (level === 0 ? child(list, "defPPr") : null);
    if (size(child(pPr, "defRPr")) !== null || size(child(levelProps, "defRPr")) !== null) continue;
    const runs = paragraph.children.filter((node) => node.kind === "element" && node.name.namespaceURI === NS.dml && [
      "r",
      "fld",
      "br"
    ].includes(node.name.localName));
    const endSize = size(child(paragraph, "endParaRPr"));
    for (const run2 of runs) {
      if (run2 === runs.at(-1) && endSize !== null) continue;
      ensureSize(run2, "rPr");
    }
    ensureSize(paragraph, "endParaRPr");
  }
};
var scaleSlideContent = (root, scale, dx, dy) => {
  const visit = (node, shapeDepth, parent, inheritedBody = false) => {
    const { localName: name2, namespaceURI: ns } = node.name;
    const depth = shapeDepth + (ns === NS.pml && SHAPES.has(name2) ? 1 : 0);
    const drawing = ns === NS.dml;
    if (drawing && name2 === "txBody" && parent === "tc") materializeTableFontDefaults(node);
    if (ns === NS.pml && SHAPES.has(name2)) {
      const nonVisual = firstChildElement(node, qname("p", "nvSpPr", NS.pml));
      const application = nonVisual && firstChildElement(nonVisual, qname("p", "nvPr", NS.pml));
      inheritedBody = root.name.localName !== "sldMaster" && !!application && firstChildElement(application, qname("p", "ph", NS.pml)) !== null;
    }
    const defaults = (values2) => {
      for (const [key, value] of Object.entries(values2)) if (!node.attrs.some((a) => a.name.namespaceURI === "" && a.name.localName === key)) node.attrs.push(attr(qname("", key, ""), String(value)));
    };
    if (drawing && name2 === "bodyPr" && !inheritedBody) defaults({
      lIns: 91440,
      rIns: 91440,
      tIns: 45720,
      bIns: 45720
    });
    if (drawing && name2 === "tcPr") defaults({
      marL: 91440,
      marR: 91440,
      marT: 45720,
      marB: 45720
    });
    for (let index = 0; index < node.attrs.length; index++) {
      const a = node.attrs[index];
      if (a.name.namespaceURI !== "") continue;
      const key = a.name.localName;
      let range;
      let offset = 0;
      if (drawing && parent === "xfrm") {
        if ((name2 === "off" || name2 === "chOff") && (key === "x" || key === "y")) {
          range = "coordinate";
          if (name2 === "off" && depth === 1) offset = key === "x" ? dx : dy;
        }
        if ((name2 === "ext" || name2 === "chExt") && (key === "cx" || key === "cy")) range = "positiveCoordinate";
      }
      if (drawing && TEXT_PROPS.has(name2)) {
        if (key === "sz") range = "fontSize";
        if (key === "spc") range = "textPoint";
        if (key === "kern") range = "textNonNegativePoint";
      }
      if (drawing && PARAGRAPH_PROPS.has(name2) && [
        "marL",
        "marR",
        "indent",
        "defTabSz"
      ].includes(key)) range = key === "indent" ? "textIndent" : key === "defTabSz" ? "coordinate32" : "textMargin";
      if (drawing && name2 === "tab" && key === "pos") range = "coordinate32";
      if (drawing && name2 === "spcPts" && key === "val") range = "textSpacingPoint";
      if (drawing && name2 === "buSzPts" && key === "val") range = "fontSize";
      if (drawing && name2 === "bodyPr" && [
        "lIns",
        "rIns",
        "tIns",
        "bIns",
        "spcCol"
      ].includes(key)) range = key === "spcCol" ? "positiveCoordinate32" : "coordinate32";
      if (drawing && name2 === "tcPr" && [
        "marL",
        "marR",
        "marT",
        "marB"
      ].includes(key)) range = "coordinate32";
      if (drawing && (name2 === "gridCol" && key === "w" || name2 === "tr" && key === "h")) range = "positiveCoordinate";
      if (drawing && (name2 === "ln" || name2.startsWith("ln") && [
        "lnL",
        "lnR",
        "lnT",
        "lnB",
        "lnTlToBr",
        "lnBlToTr"
      ].includes(name2)) && key === "w") range = "lineWidth";
      if (drawing && [
        "outerShdw",
        "innerShdw",
        "reflection"
      ].includes(name2) && ["blurRad", "dist"].includes(key)) range = "positiveCoordinate";
      if (drawing && [
        "glow",
        "softEdge",
        "blur"
      ].includes(name2) && ["rad", "blurRad"].includes(key)) range = "positiveCoordinate";
      if (range) node.attrs[index] = attr(a.name, String(boundedInt(Number(a.value) * scale + offset, range, `setSlideSize: ${name2}@${key}`)));
    }
    for (const child of node.children) if (child.kind === "element") visit(child, depth, name2, inheritedBody);
  };
  visit(root, 0, "");
};
var NAME_SLD_SZ_FN = qname("p", "sldSz", NS.pml);
var ATTR_CX$1 = qname("", "cx", "");
var ATTR_CY$1 = qname("", "cy", "");
var ATTR_TYPE = qname("", "type", "");
var NAME_SLD_ID_LST_FN = qname("p", "sldIdLst", NS.pml);
var setSlideSize = (pres, opts, options = {}) => {
  if (options.content !== void 0) oneOf(options.content, ["keep", "fit"], "setSlideSize: content");
  const width = boundedInt(opts.width, "slideSize", "setSlideSize: width");
  const height = boundedInt(opts.height, "slideSize", "setSlideSize: height");
  if (opts.type !== void 0) oneOf(opts.type, SLIDE_SIZE_TYPES, "setSlideSize: type");
  const pkg = pres[INTERNAL_PACKAGE];
  const presPart = pkg.getPart(PRES_PART_NAME);
  if (!presPart) throw new Error("presentation.xml is missing");
  const doc = parseXml(decode$1(presPart.data));
  const updates = [];
  if (options.content === "fit") {
    const previous = readPresentationPart(doc.root).slideSize;
    if (!previous || previous.cx <= 0 || previous.cy <= 0) throw new Error("setSlideSize: the current slide size is unavailable");
    const scale = Math.min(width / previous.cx, height / previous.cy);
    const dx = (width - previous.cx * scale) / 2;
    const dy = (height - previous.cy * scale) / 2;
    if (scale !== 1 || dx !== 0 || dy !== 0) {
      scaleSlideContent(doc.root, scale, 0, 0);
      for (const part of pkg.parts) {
        if (!/^application\/vnd\.openxmlformats-officedocument\.(presentationml\.(slide|slideLayout|slideMaster)|drawingml\.(theme|chart))\+xml$/.test(part.contentType)) continue;
        const changed = parseXml(decode$1(part.data));
        scaleSlideContent(changed.root, scale, dx, dy);
        updates.push({
          part,
          doc: changed,
          data: encode$1(serializeXml(changed))
        });
      }
    }
  }
  let sldSz = firstChildElement(doc.root, NAME_SLD_SZ_FN);
  if (sldSz === null) {
    sldSz = elem(NAME_SLD_SZ_FN);
    const sldIdLst = firstChildElement(doc.root, NAME_SLD_ID_LST_FN);
    if (sldIdLst !== null) {
      const idx = doc.root.children.indexOf(sldIdLst);
      doc.root.children.splice(idx + 1, 0, sldSz);
    } else doc.root.children.push(sldSz);
  }
  sldSz.attrs = [attr(ATTR_CX$1, String(width)), attr(ATTR_CY$1, String(height))];
  if (opts.type !== void 0) sldSz.attrs.push(attr(ATTR_TYPE, opts.type));
  const presentationBytes = encode$1(serializeXml(doc));
  const slides = updates.length ? getSlides(pres) : [];
  for (const update of updates) update.part.data = update.data;
  const byName = new Map(updates.map((update) => [update.part.name, update.doc]));
  for (const slide of slides) {
    const changed = byName.get(slide[SLIDE_PART_NAME]);
    if (changed) {
      slide[SLIDE_DOCUMENT] = changed;
      refreshSlideData(slide);
    }
  }
  presPart.data = presentationBytes;
};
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
var getShapeImageBytes = (shape) => {
  if (shape[SHAPE_SNAPSHOT].kind !== "picture") return null;
  const rEmbed = getPictureEmbedRId(shape[SHAPE_ELEMENT]);
  if (rEmbed === null) return null;
  const slide = shape[SHAPE_SLIDE];
  const pkg = slide[INTERNAL_PACKAGE];
  const rels = pkg.getRels(slide[SLIDE_PART_NAME]);
  if (!rels) return null;
  const rel = rels.items.find((r2) => r2.id === rEmbed);
  if (!rel || rel.targetMode === "External") return null;
  const mediaName = rel.target.startsWith("/") ? partName(rel.target) : resolveTarget(slide[SLIDE_PART_NAME], rel.target);
  return pkg.getPart(mediaName)?.data ?? null;
};
var getShapeImageFillBytes = (shape) => {
  const spPr = firstChildElement(shape[SHAPE_ELEMENT], qname("p", "spPr", NS.pml));
  if (!spPr) return null;
  const blipFill = firstChildElement(spPr, qname("a", "blipFill", NS.dml));
  if (!blipFill) return null;
  const blip = firstChildElement(blipFill, qname("a", "blip", NS.dml));
  if (!blip) return null;
  const rEmbed = getAttrValue(blip, qname("r", "embed", NS.officeDocRels));
  if (rEmbed === null) return null;
  const slide = shape[SHAPE_SLIDE];
  const pkg = slide[INTERNAL_PACKAGE];
  const rels = pkg.getRels(slide[SLIDE_PART_NAME]);
  if (!rels) return null;
  const rel = rels.items.find((r2) => r2.id === rEmbed);
  if (!rel || rel.targetMode === "External") return null;
  const mediaName = rel.target.startsWith("/") ? partName(rel.target) : resolveTarget(slide[SLIDE_PART_NAME], rel.target);
  return pkg.getPart(mediaName)?.data ?? null;
};
var getImageOpacityBlip = (shape) => {
  const element = shape[SHAPE_ELEMENT];
  const spPr = firstChildElement(element, qname("p", "spPr", NS.pml));
  const fill = shape[SHAPE_SNAPSHOT].kind === "picture" ? firstChildElement(element, qname("p", "blipFill", NS.pml)) : spPr && firstChildElement(spPr, qname("a", "blipFill", NS.dml));
  return fill ? firstChildElement(fill, qname("a", "blip", NS.dml)) : null;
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
var cropImageFill = (shape) => {
  const element = shape[SHAPE_ELEMENT];
  if (shape[SHAPE_SNAPSHOT].kind === "picture") return firstChildElement(element, qname("p", "blipFill", NS.pml));
  const spPr = firstChildElement(element, qname("p", "spPr", NS.pml));
  return spPr ? firstChildElement(spPr, qname("a", "blipFill", NS.dml)) : null;
};
var NAME_LUM = qname("a", "lum", NS.dml);
var setShapeImageOpacity = (shape, opacity) => {
  const blip = getImageOpacityBlip(shape);
  if (!blip) throw new Error("setShapeImageOpacity requires a picture or a shape with an image fill");
  writeImageOpacity(blip, opacity);
  commitAndRefresh(shape);
};
var NAME_SRC_RECT_FN = qname("a", "srcRect", NS.dml);
NS.dml;
var ATTR_CROP_L = qname("", "l", "");
var ATTR_CROP_T = qname("", "t", "");
var ATTR_CROP_R = qname("", "r", "");
var ATTR_CROP_B = qname("", "b", "");
var MIN_CROP_PERCENTAGE = -2147483648;
var MAX_CROP_PERCENTAGE = 2147483647;
var fractionToST = (n) => {
  if (n === void 0 || n === 0) return null;
  const scaled = Math.round(n * 1e5);
  if (!Number.isFinite(n) || scaled < MIN_CROP_PERCENTAGE || scaled > MAX_CROP_PERCENTAGE) throw new RangeError(`crop fraction exceeds signed ST_Percentage bounds, got ${n}`);
  return String(scaled);
};
var setShapeImageCrop = (shape, crop) => {
  const blipFill = cropImageFill(shape);
  if (!blipFill) throw new Error("setShapeImageCrop requires a picture or image-filled shape");
  const attrs = [];
  if (crop !== null) {
    const l = fractionToST(crop.left);
    const t = fractionToST(crop.top);
    const r2 = fractionToST(crop.right);
    const b = fractionToST(crop.bottom);
    if (l !== null) attrs.push(attr(ATTR_CROP_L, l));
    if (t !== null) attrs.push(attr(ATTR_CROP_T, t));
    if (r2 !== null) attrs.push(attr(ATTR_CROP_R, r2));
    if (b !== null) attrs.push(attr(ATTR_CROP_B, b));
  }
  blipFill.children = blipFill.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "srcRect"));
  if (crop === null) {
    commitAndRefresh(shape);
    return;
  }
  const srcRect = elem(NAME_SRC_RECT_FN, { attrs });
  const blipIdx = blipFill.children.findIndex((c2) => c2.kind === "element" && c2.name.namespaceURI === NS.dml && c2.name.localName === "blip");
  if (blipIdx === -1) blipFill.children.unshift(srcRect);
  else blipFill.children.splice(blipIdx + 1, 0, srcRect);
  commitAndRefresh(shape);
};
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
var NAME_A_PPR = qname("a", "pPr", NS.dml);
var ATTR_LVL = qname("", "lvl", "");
var ATTR_ALGN_FN = qname("", "algn", "");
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
var hexToRgb01 = (hex2) => {
  const h = hex2.startsWith("#") ? hex2.slice(1) : hex2;
  return [
    Number.parseInt(h.slice(0, 2), 16) / 255,
    Number.parseInt(h.slice(2, 4), 16) / 255,
    Number.parseInt(h.slice(4, 6), 16) / 255
  ];
};
var rgb01ToHex = (r2, g, b) => {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const part = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${part(clamp(r2))}${part(clamp(g))}${part(clamp(b))}`;
};
var rgbToHsl = (r2, g, b) => {
  const max2 = Math.max(r2, g, b);
  const min = Math.min(r2, g, b);
  const l = (max2 + min) / 2;
  if (max2 === min) return [
    0,
    0,
    l
  ];
  const d = max2 - min;
  const s = l > 0.5 ? d / (2 - max2 - min) : d / (max2 + min);
  let h;
  if (max2 === r2) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max2 === g) h = (b - r2) / d + 2;
  else h = (r2 - g) / d + 4;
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
var srgbToLinear = (c2) => c2 <= 0.04045 ? c2 / 12.92 : ((c2 + 0.055) / 1.055) ** 2.4;
var linearToSrgb = (c2) => c2 <= 31308e-7 ? c2 * 12.92 : 1.055 * c2 ** (1 / 2.4) - 0.055;
var clamp01 = (v) => Math.max(0, Math.min(1, v));
var mapChannels = (rgb, f) => [
  clamp01(f(rgb[0])),
  clamp01(f(rgb[1])),
  clamp01(f(rgb[2]))
];
var inLinearLight = (rgb, f) => mapChannels(rgb, (c2) => linearToSrgb(clamp01(f(srgbToLinear(c2)))));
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
  return mapChannels(hslToRgb((h % 1 + 1) % 1, Math.max(0, s), clamp01(l)), (c2) => c2);
};
var applyColorTransforms = (hex2, transforms) => {
  if (transforms.length === 0) return hex2;
  let rgb = hexToRgb01(hex2);
  for (const t of transforms) switch (t.kind) {
    case "tint":
      rgb = inLinearLight(rgb, (c2) => c2 * t.val + (1 - t.val));
      break;
    case "shade":
      rgb = inLinearLight(rgb, (c2) => c2 * t.val);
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
      rgb = adjustLinearChannel(rgb, "red", (c2) => c2 * t.val);
      break;
    case "greenMod":
      rgb = adjustLinearChannel(rgb, "green", (c2) => c2 * t.val);
      break;
    case "blueMod":
      rgb = adjustLinearChannel(rgb, "blue", (c2) => c2 * t.val);
      break;
    case "redOff":
      rgb = adjustLinearChannel(rgb, "red", (c2) => c2 + t.val);
      break;
    case "greenOff":
      rgb = adjustLinearChannel(rgb, "green", (c2) => c2 + t.val);
      break;
    case "blueOff":
      rgb = adjustLinearChannel(rgb, "blue", (c2) => c2 + t.val);
      break;
    case "inv":
      rgb = mapChannels(rgb, (c2) => 1 - c2);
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
  const hex2 = theme[key];
  if (typeof hex2 !== "string") return null;
  const normalized = hex2.startsWith("#") ? hex2 : `#${hex2}`;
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
    const r2 = readColorPercentage(getAttrValue(colorEl, qname("", "r", "")) ?? "");
    const g = readColorPercentage(getAttrValue(colorEl, qname("", "g", "")) ?? "");
    const b = readColorPercentage(getAttrValue(colorEl, qname("", "b", "")) ?? "");
    if ([
      r2,
      g,
      b
    ].every(Number.isFinite)) baseHex = rgb01ToHex(linearToSrgb(r2), linearToSrgb(g), linearToSrgb(b));
  } else if (local === "hslClr") {
    const hue = readColorAngleDegrees(getAttrValue(colorEl, qname("", "hue", "")) ?? "");
    const sat = readColorPercentage(getAttrValue(colorEl, qname("", "sat", "")) ?? "");
    const lum = readColorPercentage(getAttrValue(colorEl, qname("", "lum", "")) ?? "");
    if ([
      hue,
      sat,
      lum
    ].every(Number.isFinite)) {
      const [r2, g, b] = hslToRgb((hue / 360 % 1 + 1) % 1, sat, lum);
      baseHex = rgb01ToHex(r2, g, b);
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
var setShapeRotation = (shape, degrees) => {
  setRotation(shape[SHAPE_ELEMENT], shape[SHAPE_SNAPSHOT].kind, degrees);
  commitAndRefresh(shape);
};
var clearBackgroundFill = (shape) => {
  const element = shape[SHAPE_ELEMENT];
  element.attrs = element.attrs.filter((a) => a.name.localName !== "useBgFill" || a.name.namespaceURI !== "");
};
var setShapeFill = (shape, color3) => {
  setSolidFill$1(requireSpPr(shape), color3);
  clearBackgroundFill(shape);
  commitAndRefresh(shape);
};
var setShapeNoFill = (shape) => {
  setNoFill(requireSpPr(shape));
  clearBackgroundFill(shape);
  commitAndRefresh(shape);
};
var setShapeStroke = (shape, options) => {
  setSolidStroke(requireSpPr(shape), options);
  commitAndRefresh(shape);
};
var setShapeNoStroke = (shape) => {
  setNoStroke(requireSpPr(shape));
  commitAndRefresh(shape);
};
var setShapeStrokeArrow = (shape, end, options) => {
  setStrokeArrow(requireSpPr(shape), end, options);
  commitAndRefresh(shape);
};
var getPresetGeometry = (preset, size, adjustValues = {}) => evaluatePresetGeometry(preset, size.w, size.h, adjustValues);
var setShapeDescription = (shape, description) => {
  const cNvPr = findCNvPr(shape);
  if (!cNvPr) throw new Error(`setShapeDescription: ${shape[SHAPE_SNAPSHOT].kind} shape has no cNvPr`);
  cNvPr.attrs = cNvPr.attrs.filter((a) => !(a.name.namespaceURI === "" && a.name.localName === "descr"));
  if (description !== null && description !== "") cNvPr.attrs.push(attr(qname("", "descr", ""), description));
  commitAndRefresh(shape);
};
var NAME_P_NV_SP_PR = qname("p", "nvSpPr", NS.pml);
var NAME_P_C_NV_SP_PR = qname("p", "cNvSpPr", NS.pml);
var ATTR_TX_BOX = qname("", "txBox", "");
function copyShapeRelationships(sourceSlide, targetSlide, cloned, caller) {
  prepareShapeRelationshipCopy(sourceSlide)(targetSlide, cloned, caller);
}
function prepareShapeRelationshipCopy(sourceSlide) {
  const sourcePkg = sourceSlide[INTERNAL_PACKAGE];
  const sourceRels = sourcePkg.getRels(sourceSlide[SLIDE_PART_NAME]);
  const relsById = new Map(sourceRels?.items.map((rel) => [rel.id, rel]));
  return (targetSlide, cloned, caller) => {
    const pkg = targetSlide[INTERNAL_PACKAGE];
    const referencedIds = /* @__PURE__ */ new Set();
    rewriteRIdReferences(cloned, (id2) => {
      referencedIds.add(id2);
      return id2;
    });
    const roots = /* @__PURE__ */ new Map();
    for (const id2 of referencedIds) {
      const rel = relsById.get(id2);
      if (!rel) throw new Error(`${caller}: missing relationship ${id2}`);
      if (rel.targetMode !== "External") roots.set(resolveTarget(sourceSlide[SLIDE_PART_NAME], rel.target), null);
    }
    const copies = sourcePkg === pkg ? null : copyPartGraphs(sourcePkg, pkg, roots, /* @__PURE__ */ new Set(), /* @__PURE__ */ new Map([[sourceSlide[SLIDE_PART_NAME], targetSlide[SLIDE_PART_NAME]]]));
    const targetRels = pkg.getRels(targetSlide[SLIDE_PART_NAME]) ?? emptyRels();
    const relIds = /* @__PURE__ */ new Map();
    const usedIds = targetRels.items.map((rel) => rel.id);
    const relationshipKey = (type, target, mode) => JSON.stringify([
      type,
      target,
      mode
    ]);
    const existingRels = new Map(targetRels.items.map((rel) => [relationshipKey(rel.type, rel.targetMode === "External" ? rel.target : resolveTarget(targetSlide[SLIDE_PART_NAME], rel.target), rel.targetMode), rel.id]));
    const availableIds = nextRelId(usedIds, referencedIds.size);
    let allocated = 0;
    for (const id2 of referencedIds) {
      const rel = relsById.get(id2);
      const resolved = rel.targetMode === "External" ? rel.target : resolveTarget(sourceSlide[SLIDE_PART_NAME], rel.target);
      const target = copies?.get(resolved.toLowerCase()) ?? resolved;
      const key = relationshipKey(rel.type, target, rel.targetMode);
      const existing = existingRels.get(key);
      const newRId = existing ?? availableIds[allocated++];
      if (!existing) {
        targetRels.items.push({
          ...rel,
          target,
          id: newRId
        });
        existingRels.set(key, newRId);
      }
      relIds.set(id2, newRId);
    }
    rewriteRIdReferences(cloned, (id2) => relIds.get(id2));
    pkg.setRels(targetSlide[SLIDE_PART_NAME], targetRels);
  };
}
var rewriteRIdReferences = (root, map) => {
  const walk = (el) => {
    el.attrs = el.attrs.map((a) => {
      if (a.value !== "" && a.name.namespaceURI === NS.officeDocRels && (a.name.localName === "id" || a.name.localName === "embed" || a.name.localName === "link")) return {
        name: a.name,
        value: map(a.value)
      };
      return a;
    });
    for (const c2 of el.children) if (c2.kind === "element") walk(c2);
  };
  walk(root);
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
  bodyPr.children = bodyPr.children.filter((c2) => !(c2.kind === "element" && c2.name.namespaceURI === NS.dml && AUTO_FIT_LOCALS.has(c2.name.localName)));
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
function setShapeParagraphs(shape, paragraphs) {
  if ("ranges" in paragraphs) {
    if (SHAPE_SLIDE in shape) {
      if (!paragraphs.ranges.length) throw new RangeError("paragraph ranges must not be empty");
      const target2 = requireTxBody(shape);
      const copied = elem(NAME_TX_BODY$1, { children: copyTextBodyRanges(requireTxBody(paragraphs.source), paragraphs.ranges).flat() });
      copyShapeRelationships(paragraphs.source[SHAPE_SLIDE], shape[SHAPE_SLIDE], copied, "setShapeParagraphs");
      replaceParagraphChildren(target2, copied.children);
      commitAndRefresh(shape);
      return;
    }
    if (shape.length !== paragraphs.ranges.length) throw new RangeError("paragraph copy targets and ranges must have equal lengths");
    const targets = shape.map(requireTxBody);
    const copies = copyTextBodyRanges(requireTxBody(paragraphs.source), paragraphs.ranges);
    const copyRelationships = prepareShapeRelationshipCopy(paragraphs.source[SHAPE_SLIDE]);
    const groups = /* @__PURE__ */ new Map();
    const copiedBodies = copies.map((children) => elem(NAME_TX_BODY$1, { children }));
    for (let index = 0; index < shape.length; index++) {
      const destination = shape[index];
      const slide = destination[SHAPE_SLIDE];
      let group2 = groups.get(slide);
      if (!group2) {
        group2 = {
          representative: destination,
          xml: elem(NAME_TX_BODY$1)
        };
        groups.set(slide, group2);
      }
      group2.xml.children.push(copiedBodies[index]);
    }
    for (const [slide, group2] of groups) copyRelationships(slide, group2.xml, "setShapeParagraphs");
    for (let index = 0; index < shape.length; index++) replaceParagraphChildren(targets[index], copiedBodies[index].children);
    for (const group2 of groups.values()) commitAndRefresh(group2.representative);
    return;
  }
  if (!(SHAPE_SLIDE in shape)) throw new TypeError("batch targets require paragraph ranges");
  const target = requireTxBody(shape);
  if ("sources" in paragraphs) {
    if (!paragraphs.sources.length) throw new RangeError("paragraph sources must not be empty");
    const groups = /* @__PURE__ */ new Map();
    const copies = Array.from(paragraphs.sources, (source) => {
      const body = requireTxBody(source);
      const copied = elem(NAME_TX_BODY$1, { children: copyTextBodyRange(body, {
        start: 0,
        end: textBodyText(body).length
      }) });
      const slide = source[SHAPE_SLIDE];
      let group2 = groups.get(slide);
      if (!group2) {
        group2 = elem(NAME_TX_BODY$1);
        groups.set(slide, group2);
      }
      group2.children.push(copied);
      return copied;
    });
    for (const [slide, copied] of groups) copyShapeRelationships(slide, shape[SHAPE_SLIDE], copied, "setShapeParagraphs");
    replaceParagraphChildren(target, copies.flatMap((copy2) => copy2.children));
  } else if ("source" in paragraphs) {
    const source = requireTxBody(paragraphs.source);
    const copied = elem(NAME_TX_BODY$1, { children: copyTextBodyRange(source, paragraphs.range ?? {
      start: 0,
      end: textBodyText(source).length
    }) });
    copyShapeRelationships(paragraphs.source[SHAPE_SLIDE], shape[SHAPE_SLIDE], copied, "setShapeParagraphs");
    replaceParagraphChildren(target, copied.children);
  } else setTextBodyParagraphs(target, paragraphs, createImageEmbedder(shape[SHAPE_SLIDE][INTERNAL_PACKAGE], shape[SHAPE_SLIDE][SLIDE_PART_NAME], "setShapeParagraphs"));
  commitAndRefresh(shape);
}
function replaceParagraphChildren(target, paragraphs) {
  target.children = [...target.children.filter((child) => !(child.kind === "element" && child.name.namespaceURI === NS.dml && child.name.localName === "p")), ...paragraphs];
}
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
var addSlideImage = (slide, bytes, opts) => {
  const pkg = slide[INTERNAL_PACKAGE];
  const format = opts.format ?? detectImageFormat(bytes);
  if (format === null) throw new Error("addSlideImage: could not detect image format. Pass options.format explicitly.");
  const contentType = contentTypeForFormat(format);
  const extension = extensionForFormat(format);
  let nextN = 1;
  const mediaPattern = /^\/ppt\/media\/image(\d+)\./;
  for (const p of pkg.parts) {
    const m2 = p.name.match(mediaPattern);
    if (m2?.[1] !== void 0) {
      const n = Number.parseInt(m2[1], 10);
      if (Number.isFinite(n) && n >= nextN) nextN = n + 1;
    }
  }
  const newMediaName = partName(`/ppt/media/image${nextN}.${extension}`);
  if (!pkg.contentTypes.defaults.some((d) => d.extension.toLowerCase() === extension)) pkg.contentTypes.defaults.push({
    extension,
    contentType
  });
  pkg.addPart(newMediaName, contentType, bytes);
  const rels = pkg.getRels(slide[SLIDE_PART_NAME]) ?? emptyRels();
  const newRId = nextRelId(rels.items.map((r2) => r2.id));
  rels.items.push({
    id: newRId,
    type: REL_TYPES.image,
    target: `../media/image${nextN}.${extension}`,
    targetMode: "Internal"
  });
  pkg.setRels(slide[SLIDE_PART_NAME], rels);
  const rect2 = fitImageRect({
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h
  }, opts.fit ?? "fill", readImagePixelSize(bytes));
  return appendAndReturnNewShape(slide, buildPicture({
    id: nextShapeId(slide),
    ...opts.name !== void 0 ? { name: opts.name } : {},
    rEmbed: newRId,
    x: rect2.x,
    y: rect2.y,
    w: rect2.w,
    h: rect2.h
  }));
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
var fillElement = (shape) => {
  const element = shape[SHAPE_ELEMENT];
  if (shape[SHAPE_SNAPSHOT].kind === "picture") return firstChildElement(element, qname("p", "blipFill", NS.pml));
  const spPr = firstChildElement(element, qname("p", "spPr", NS.pml));
  return spPr ? firstChildElement(spPr, qname("a", "blipFill", NS.dml)) : null;
};
var getShapeImageIntrinsicSize = (shape) => {
  const fill = fillElement(shape);
  if (!fill) return null;
  const bytes = getShapeImageBytes(shape) ?? getShapeImageFillBytes(shape);
  if (!bytes) return null;
  return readImageIntrinsicSize(fill, bytes);
};

// plugins/planb/planb-office/host/pptx/layout.js
var SLIDE_W = 40 / 3;
var SLIDE_H = 7.5;
var MARGIN = 0.72;
var CONTENT_W = SLIDE_W - 2 * MARGIN;
var TOP = 1.74;
var BOTTOM = 6.64;
var textOf = (value) => value == null ? "" : String(value);
var serial = (number) => String(number).padStart(2, "0");
function glyphWidth(char) {
  if (/[ilI1.,:;\s]/.test(char)) return 0.35;
  if (/[MW@%]/.test(char)) return 0.96;
  return char.charCodeAt(0) < 128 ? 0.63 : 1.04;
}
function lineCount(text3, width, size) {
  const capacity = width * 70 / size;
  let lines = 1;
  let used = 0;
  for (const char of text3) {
    if (char === "\n") {
      used = 0;
      lines++;
      continue;
    }
    const units = glyphWidth(char);
    if (used + units > capacity) {
      lines++;
      used = 0;
    }
    used += units;
  }
  return lines;
}
function fitSize(text3, w, h, preferred) {
  let size = preferred;
  while (size > 10 && lineCount(text3, w, size) * size * 1.37 > h * 72) size -= 0.5;
  if (lineCount(text3, w, size) * size * 1.32 > h * 72 + 1) {
    throw new Error("\u5355\u4E2A\u6587\u672C\u6846\u5185\u5BB9\u592A\u957F\uFF0C\u8BF7\u62C6\u6210\u591A\u6761\u6216\u79FB\u5165\u5907\u6CE8\uFF08" + text3.slice(0, 24) + "\u2026\uFF09");
  }
  return size;
}
function normalizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map((entry) => {
    if (!entry || typeof entry !== "object") return { title: textOf(entry), note: "", value: "" };
    return {
      title: textOf(entry.title ?? entry.text ?? entry.label),
      note: textOf(entry.note ?? entry.body ?? entry.description),
      value: textOf(entry.value)
    };
  }).filter((entry) => entry.title || entry.value || entry.note);
}
function tablePages(item, width = CONTENT_W, height = BOTTOM - TOP) {
  const headers = Array.isArray(item.headers) ? item.headers.map(textOf) : [];
  const rows = (item.rows || []).map((row) => Array.isArray(row) ? row.map(textOf) : [textOf(row)]);
  const columns = rows.reduce((count, row) => Math.max(count, row.length), headers.length);
  if (!columns) throw new Error("\u8868\u683C\u9875\u9700\u8981\u8868\u5934\u6216\u6570\u636E\u884C");
  const hasHeader = Boolean(headers.length);
  const all = hasHeader ? [headers, ...rows] : rows;
  const sizes = Array(columns).fill(3);
  for (const row of all) {
    while (row.length < columns) row.push("");
    row.forEach((value, col) => {
      const width2 = Array.from(value).reduce((sum, ch) => sum + glyphWidth(ch), 0);
      sizes[col] = Math.min(22, Math.max(sizes[col], width2 + 1));
    });
  }
  const ratios = item.widths?.length === columns ? item.widths.map(Number) : sizes;
  const total = ratios.reduce((sum, value) => sum + value, 0);
  const widths = ratios.map((value) => width * value / total);
  if (widths.some((w) => !Number.isFinite(w) || w < 0.45) || ratios.some((n) => n <= 0)) {
    throw new Error("\u8868\u683C\u5217\u5BBD\u8FC7\u7A84\uFF0C\u8BF7\u8C03\u6574\u5217\u5BBD\u6BD4\u4F8B\u6216\u62C6\u5206\u8868\u683C");
  }
  const size = item.size ?? (columns > 7 ? 11 : columns <= 5 && all.length <= 5 ? 16 : 13);
  if (!Number.isFinite(size) || size < 8 || size > 72) throw new Error("\u8868\u683C\u5B57\u53F7\u5E94\u5728 8 \u81F3 72 \u78C5\u4E4B\u95F4");
  const heights = all.map((row) => {
    const lines = row.reduce((max2, value, col) => Math.max(max2, lineCount(value, widths[col] - 0.2, size)), 1);
    return Math.max(0.48, lines * size * 1.48 / 72 + 0.17);
  });
  const available = height - (item.note ? 0.5 : 0);
  const headCount = hasHeader ? 1 : 0;
  const headHeight = hasHeader ? heights[0] : 0;
  if (headHeight > available) throw new Error("\u8868\u5934\u8FC7\u9AD8\uFF0C\u8BF7\u7F29\u77ED\u5217\u6807\u9898");
  const pages = [];
  let start = headCount;
  do {
    let end = start;
    let used = headHeight;
    while (end < all.length && used + heights[end] <= available) used += heights[end++];
    if (end === start && start < all.length) {
      throw new Error("\u8868\u683C\u7B2C " + (start + 1) + " \u884C\u8FC7\u9AD8\uFF0C\u8BF7\u62C6\u884C\u6216\u8C03\u6574\u5217\u5BBD");
    }
    const group2 = (values2) => values2.slice(0, headCount).concat(values2.slice(start, end));
    const rowHeights = group2(heights);
    const extra = Math.min(0.23, (available - used) / rowHeights.length);
    pages.push({ ...item, table: { rows: group2(all), widths, size, hasHeader, heights: rowHeights.map((h) => h + extra) } });
    start = end;
  } while (start < all.length);
  return pages;
}
function splitSlide(item) {
  if (item.type === "table") return tablePages(item);
  const limits = { agenda: 6, kpi: 4, cards: 4, process: 5, bullets: item.takeaway ? 5 : 6, image: 4 };
  if (!Object.hasOwn(limits, item.type)) return [item];
  const key = { cards: "cards", process: "steps", bullets: "bullets", image: "bullets" }[item.type];
  const entries = normalizeItems(key && item[key] || item.items);
  if (!entries.length) return [{ ...item, entries, offset: 0 }];
  const count = Math.ceil(entries.length / limits[item.type]);
  let offset = 0;
  return Array.from({ length: count }, (_, i) => {
    const end = offset + Math.ceil((entries.length - offset) / (count - i));
    const page = { ...item, offset, entries: entries.slice(offset, end) };
    offset = end;
    return page;
  });
}
function planSlides(spec, compose2, reflow = false) {
  const raw = spec.slides?.length ? spec.slides : [{ type: "cover" }];
  const slides = raw.map((entry, i) => {
    const item = entry && typeof entry === "object" ? entry : { title: textOf(entry) };
    let type = item.type || item.layout || (item.elements ? "canvas" : item.blocks ? "auto" : "");
    if (item.elements && type !== "canvas" || item.blocks && type !== "auto") {
      throw new Error("\u81EA\u7531\u6446\u653E\u548C\u81EA\u52A8\u7F16\u6392\u9700\u5206\u522B\u4F7F\u7528\uFF0C\u4E0D\u80FD\u4E0E\u5176\u4ED6\u7248\u5F0F\u6DF7\u7528");
    }
    if (type === "title") type = "cover";
    if (type === "obj" || type === "content") type = "bullets";
    if (!type) {
      if (item.chart || item.image || item.rows || item.text || item.value != null) type = "auto";
      else if (item.steps) type = "process";
      else if (item.cards) type = "cards";
      else if (item.items?.some((entry2) => entry2?.value != null)) type = "kpi";
      else type = !i && !item.bullets && !item.items ? "cover" : "bullets";
    }
    return { ...item, type };
  });
  const autoCover = spec.autoCover ?? !["canvas", "auto"].includes(slides[0].type);
  if (autoCover && spec.title && !["cover", "section"].includes(slides[0].type)) {
    slides.unshift({ type: "cover" });
  }
  let section = 0;
  return slides.flatMap((item) => {
    if (item.type === "section") {
      section++;
      item.number = textOf(item.number || serial(section));
    }
    const adaptive = reflow && ["bullets", "table", "agenda", "process", "kpi", "cards", "chart", "image"].includes(item.type);
    const pages = item.type === "auto" || adaptive ? compose2(item) : splitSlide(item);
    return pages.map((page, index) => ({
      ...page,
      part: pages.length > 1 ? index + 1 + " / " + pages.length : "",
      notes: index ? "" : item.notes
    }));
  });
}

// plugins/planb/planb-office/host/pptx/compose.js
function pageSize(ratio = "16:9") {
  if (typeof ratio !== "string" || !/^\d+(\.\d+)?:\d+(\.\d+)?$/.test(ratio)) throw new Error("\u8BF7\u4F7F\u7528\u5BBD\u9AD8\u6BD4\u4F8B\uFF0C\u4F8B\u5982 16:9 \u6216 3:4");
  const [w, h] = ratio.split(":").map(Number);
  const r2 = w / h;
  if (!(r2 >= 0.4 && r2 <= 2.5)) throw new Error("\u9875\u9762\u5BBD\u9AD8\u6BD4\u9700\u4ECB\u4E8E 2:5 \u4E0E 5:2 \u4E4B\u95F4");
  return { w: 7.5 * Math.max(1, r2), h: 7.5 * Math.max(1, 1 / r2) };
}
function hex(value) {
  if (typeof value !== "string" || !/^#?[a-fA-F0-9]{6}$/.test(value)) throw new Error("\u8BF7\u4F7F\u7528\u516D\u4F4D\u5341\u516D\u8FDB\u5236\u989C\u8272");
  return "#" + value.slice(-6);
}
function pageColors(base, page, defaults = {}) {
  const canvas = hex(page.background ?? defaults.background ?? base.canvas);
  const channel = (offset) => parseInt(canvas.slice(offset, offset + 2), 16);
  const dark = 0.213 * channel(1) + 0.715 * channel(3) + 0.072 * channel(5) < 130;
  const contrast = dark ? "#FFFFFF" : "#15212A";
  const ink = hex(page.color ?? defaults.color ?? (base.canvas === canvas ? base.ink : contrast));
  const accent = hex(page.accent ?? defaults.accent ?? (base.canvas !== canvas && dark ? "#8FDAD6" : base.accent));
  if (base.canvas === canvas && ink === base.ink && accent === base.accent) return base;
  function tint(a, b, amount) {
    return "#" + [1, 3, 5].map((offset) => {
      const get = (s) => parseInt(s.slice(offset, offset + 2), 16);
      return Math.round(get(a) * (1 - amount) + get(b) * amount).toString(16).padStart(2, "0");
    }).join("");
  }
  return {
    ...base,
    canvas,
    ink,
    accent,
    muted: tint(ink, canvas, 0.26),
    line: tint(canvas, ink, 0.19),
    surface: tint(canvas, ink, 0.06),
    accentSoft: tint(canvas, accent, 0.13),
    darkAlt: tint("#12202F", accent, 0.32),
    accentLight: tint(accent, "#FFFFFF", 0.48)
  };
}
function contentBlocks(item) {
  if (item.blocks) {
    if (!Array.isArray(item.blocks) || !item.blocks.length) throw new Error("\u81EA\u52A8\u7F16\u6392\u9700\u8981\u81F3\u5C11\u4E00\u9879\u5185\u5BB9");
    return item.blocks.map((block) => typeof block === "string" ? { type: "text", text: block } : block);
  }
  const blocks = [];
  if (item.image) blocks.push({ type: "image", image: item.image, alt: item.alt, fit: item.fit });
  if (item.chart) blocks.push({ type: "chart", chart: item.chart });
  if (item.rows || item.headers) blocks.push({ type: "table", rows: item.rows, headers: item.headers, widths: item.widths });
  if (item.value != null) blocks.push({ type: "metric", value: item.value, label: item.label });
  if (item.text) blocks.push({ type: "text", text: item.text });
  const entries = normalizeItems(item.bullets || item.items || item.cards || item.steps);
  entries.forEach((entry, i) => {
    const title = item.steps ? serial(i + 1) + "    " + entry.title : entry.title;
    blocks.push(entry.value ? { type: "metric", value: entry.value, label: title, text: entry.note } : { type: "text", title: entry.note ? title : "", text: entry.note || title });
  });
  return blocks;
}
function textHeight(value, width, size) {
  return value ? lineCount(String(value), width, size) * size * 1.46 / 72 : 0;
}
function measure(block, width) {
  const title = textHeight(block.title, width, 22);
  switch (block.type) {
    case "image":
      return 2.15;
    case "chart":
      return 2.75;
    case "table":
      return block.table.heights.reduce((sum, n) => sum + n, 0);
    case "metric":
      return 1.18 + textHeight(block.label ?? block.title, width, 18) + textHeight(block.text ?? block.note, width, 15) + 0.24;
    case "text":
      return title + textHeight(block.text, width, block.size || 18) + (title ? 0.14 : 0);
    default:
      throw new Error("\u81EA\u52A8\u7F16\u6392\u652F\u6301\u6587\u5B57\u3001\u6307\u6807\u3001\u56FE\u7247\u3001\u56FE\u8868\u6216\u8868\u683C");
  }
}
function weight(block) {
  return { chart: 4, image: 4, metric: 2, text: 1, table: 0 }[block.type];
}
function candidate(blocks, area, columns, gap) {
  const width = (area.w - gap * (columns - 1)) / columns;
  if (columns > 1 && (width < 2.95 || blocks.some((b) => b.type === "table"))) return null;
  const rows = [];
  let cost = 0;
  for (let i = 0; i < blocks.length; i += columns) {
    const row = blocks.slice(i, i + columns);
    const wide = row.some((b) => ["image", "chart"].includes(b.type));
    const weights = row.map((block) => wide ? Math.max(2, weight(block)) : 1);
    const sum = weights.reduce((n, x) => n + x, 0);
    const cells = row.map((block, j) => {
      const w = (area.w - gap * (row.length - 1)) * weights[j] / sum;
      const min = measure(block, w);
      if (block.type === "text") cost += min * 0.55;
      return { block, w, min };
    });
    if (cells.some((cell) => cell.w < 2.45 || cell.block.type === "chart" && cell.w < 4.1)) return null;
    const h = Math.max(...cells.map((cell) => cell.min));
    rows.push({ cells, h, weight: Math.max(...row.map(weight)) });
    if (row.length < columns) cost += 0.9;
  }
  const extra = area.h - rows.reduce((sum, row) => sum + row.h, 0) - gap * (rows.length - 1);
  if (extra < -1e-4) return null;
  const grow = rows.reduce((sum, row) => sum + row.weight, 0);
  let y = area.y;
  const boxes = [];
  for (const row of rows) {
    const h = row.h + (grow ? extra * row.weight / grow : 0);
    let x = area.x;
    for (const cell of row.cells) {
      const { block, w } = cell;
      const ratio = w / h;
      const preferred = { image: 1.45, chart: 1.8, metric: 1.5, text: 2.9, table: ratio }[block.type];
      cost += Math.abs(Math.log(ratio / preferred)) * (weight(block) || 1);
      boxes.push({ block, x, y, w, h });
      x += w + gap;
    }
    y += h + gap;
  }
  return { cost, boxes };
}
function compose(item, size) {
  const blocks = contentBlocks(item);
  const inset = Math.min(0.72, size.w * 0.056);
  const width = size.w - 2 * inset;
  const top = item.kicker ? 0.84 : 0.44;
  const heading = item.title ? Math.min(1.7, Math.max(0.85, textHeight(item.title, width, 32))) : 0;
  const subtitle = textHeight(item.subtitle, width, 17);
  const y = top + heading + subtitle + 0.24;
  const caption = item.caption || item.note;
  const foot = textHeight(caption, width, 12) + textHeight(item.takeaway, width, 17) + (item.takeaway ? 0.3 : 0);
  const area = { x: inset, y, w: width, h: size.h - y - foot - 0.65 };
  if (area.h < 1) throw new Error("\u6807\u9898\u6216\u8BF4\u660E\u8FC7\u957F\uFF0C\u8BF7\u5C06\u90E8\u5206\u8BF4\u660E\u79FB\u5165\u6B63\u6587\u6216\u5907\u6CE8");
  if (!blocks.length && !item.title) throw new Error("\u5E7B\u706F\u7247\u9700\u8981\u6807\u9898\u6216\u6B63\u6587");
  const flow = blocks.flatMap((block) => {
    if (!block || typeof block !== "object") throw new Error("\u8BF7\u63D0\u4F9B\u6709\u6548\u7684\u9875\u9762\u5185\u5BB9");
    const type = block.type || (block.chart ? "chart" : block.image ? "image" : block.rows ? "table" : block.value != null ? "metric" : "text");
    if (block.size != null && !(Number.isFinite(block.size) && block.size >= 8 && block.size <= 120)) throw new Error("\u6B63\u6587\u5B57\u53F7\u987B\u5728 8 \u81F3 120 \u78C5\u4E4B\u95F4");
    if (type === "table") return tablePages({ ...block, type, note: "" }, width, area.h);
    if (type === "metric" && !textOf(block.value)) throw new Error("\u6307\u6807\u7F3A\u5C11\u6570\u503C");
    if (type === "text" && !block.text && !block.title) throw new Error("\u6587\u5B57\u5757\u9700\u8981\u6807\u9898\u6216\u6B63\u6587");
    return [{ ...block, type }];
  });
  const pages = [];
  let offset = 0;
  do {
    let best = null;
    let n = Math.min(6, flow.length - offset);
    for (; n > 0 && !best; n--) {
      const group2 = flow.slice(offset, offset + n);
      for (let columns = 1; columns <= Math.min(3, n); columns++) {
        const option = candidate(group2, area, columns, 0.34);
        if (option && (!best || option.cost < best.cost)) best = option;
      }
    }
    if (!best && flow.length) throw new Error("\u7B2C " + (offset + 1) + " \u9879\u5185\u5BB9\u8FC7\u9AD8\uFF0C\u8BF7\u62C6\u6210\u8F83\u77ED\u7684\u6BB5\u843D");
    const boxes = best?.boxes || [];
    pages.push({ ...item, type: "auto", composition: { area, boxes, heading, top, subtitle, caption, foot } });
    offset += boxes.length;
  } while (offset < flow.length);
  return pages;
}

// plugins/planb/planb-office/host/pptx/chart.js
function chartSpec(chart, theme, font) {
  const { kind = "column", categories, series, numberFormat, showValues = false } = chart || {};
  if (!["column", "bar", "line", "pie", "doughnut", "area"].includes(kind)) throw new Error("\u4E0D\u652F\u6301\u7684\u56FE\u8868\u7C7B\u578B\uFF1A" + kind);
  if (!Array.isArray(categories) || !categories.length || categories.some((label2) => typeof label2 !== "string" || !label2.trim())) {
    throw new Error("\u56FE\u8868\u9700\u8981\u586B\u5199\u5206\u7C7B\u540D\u79F0");
  }
  if (!Array.isArray(series) || !series.length) throw new Error("\u56FE\u8868\u7F3A\u5C11\u6570\u636E\u7CFB\u5217");
  const circular = kind === "pie" || kind === "doughnut";
  if (circular && series.length !== 1) throw new Error("\u997C\u56FE\u548C\u73AF\u5F62\u56FE\u53EA\u652F\u6301\u4E00\u4E2A\u6570\u636E\u7CFB\u5217");
  const palette = chart.colors?.length ? chart.colors.map(hex) : theme.id === "midnight" ? ["#86A4FF", "#FFA260", "#40CBB9", "#DEC6FF", "#F7D163", "#ED81AC"] : [theme.accent, theme.id === "industrial" ? "#126079" : "#DB721E", "#1D947B", "#8264BB", "#DFAC26", "#AA475A"];
  const label = { font, color: theme.muted, sizePt: 12 };
  return {
    kind,
    categories,
    language: "zh-CN",
    chartAreaFill: theme.canvas,
    plotAreaFill: theme.canvas,
    series: series.map((entry, i) => {
      const values2 = entry?.values;
      if (!Array.isArray(values2) || values2.length !== categories.length || !values2.every(Number.isFinite)) {
        throw new Error("\u7B2C " + (i + 1) + " \u4E2A\u6570\u636E\u7CFB\u5217\u7684\u6570\u503C\u4E2A\u6570\u5FC5\u987B\u4E0E\u5206\u7C7B\u76F8\u540C\uFF0C\u4E14\u90FD\u4E3A\u6570\u5B57");
      }
      if (circular && (values2.some((n) => n < 0) || !values2.some((n) => n > 0))) {
        throw new Error("\u5360\u6BD4\u56FE\u9700\u8981\u975E\u8D1F\u503C\uFF0C\u4E14\u81F3\u5C11\u4E00\u9879\u5927\u4E8E\u96F6");
      }
      const color3 = entry.color ? hex(entry.color) : palette[i % palette.length];
      return {
        name: String(entry.name || "\u7CFB\u5217 " + (i + 1)),
        values: values2,
        color: color3,
        ...circular ? { pointColors: values2.map((_, j) => palette[j % palette.length]) } : {},
        ...kind === "line" ? { lineWidthEmu: 33020, markerSymbol: "circle", markerSizePt: 6, lineColor: color3, markerColor: color3 } : {}
      };
    }),
    legend: { position: chart.legend === false ? null : circular ? "r" : "b", textStyle: label },
    ...showValues ? { dataLabels: {
      showValue: !circular,
      showPercent: circular,
      showCategory: false,
      showSeriesName: false,
      ...kind === "line" ? { position: "t" } : {},
      ...kind === "column" || kind === "bar" ? { position: "outEnd" } : {},
      numberFormat: circular ? "0%" : numberFormat,
      textStyle: { ...label, color: circular && theme.id === "midnight" ? theme.dark : theme.ink, bold: true }
    } } : {},
    ...circular ? { varyColors: true } : {
      valueAxisMajorGridlines: true,
      valueAxisMajorGridlineColor: theme.line,
      valueAxisLineHidden: true,
      categoryAxisLineColor: theme.line,
      valueAxisLabelStyle: label,
      categoryAxisLabelStyle: label,
      categoryAxisTickLabelPos: "low",
      ...numberFormat ? { valueAxis: { numberFormat } } : {}
    },
    ...kind === "column" || kind === "bar" ? { gapWidthPct: 85 } : {},
    ...kind === "doughnut" ? { holeSizePct: 62 } : {}
  };
}

// plugins/planb/planb-office/host/pptx/elements.js
function checkNumber(value, min, max2, name2) {
  if (!Number.isFinite(value) || value < min || value > max2) throw new Error(name2 + " \u5E94\u4E3A " + min + " \u81F3 " + max2 + " \u7684\u6570\u5B57");
  return value;
}
function color(value) {
  if (typeof value !== "string" || !/^#?[a-f\d]{6}$/i.test(value)) throw new Error("\u989C\u8272\u5E94\u4E3A\u516D\u4F4D\u5341\u516D\u8FDB\u5236\u8272\u503C\uFF1A" + value);
  return "#" + value.slice(-6);
}
function foreground(theme, fill, opacity) {
  const base = color(theme.canvas);
  const luminance = [0.2126, 0.7152, 0.0722].reduce((sum, weight2, i) => {
    const channel = (hex2) => parseInt(hex2.slice(1 + 2 * i, 3 + 2 * i), 16);
    const v = (channel(fill) * opacity + channel(base) * (1 - opacity)) / 255;
    return sum + weight2 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  return luminance > 0.179 ? "#000000" : "#FFFFFF";
}
function drawText(ctx, el, shape, box, fill, opacity) {
  const parts = el.runs ?? [el.text ?? ""];
  if (!Array.isArray(parts)) throw new Error("runs \u5E94\u4E3A\u6570\u7EC4");
  const align = el.align ?? (el.type === "shape" ? "center" : "left");
  const anchor = el.anchor ?? "center";
  if (!["left", "center", "right", "justify"].includes(align)) throw new Error("\u65E0\u6548\u7684\u6587\u5B57\u5BF9\u9F50\u65B9\u5F0F\uFF1A" + align);
  if (!["top", "center", "bottom"].includes(anchor)) throw new Error("\u65E0\u6548\u7684\u6587\u5B57\u5782\u76F4\u4F4D\u7F6E\uFF1A" + anchor);
  const ink = fill ? foreground(ctx.theme, fill, opacity) : ctx.theme.ink;
  let largest = 0;
  const runs = parts.map((part) => {
    const run2 = typeof part === "string" ? { text: part } : part;
    if (typeof run2?.text !== "string") throw new Error("\u6587\u5B57\u5185\u5BB9\u987B\u4E3A\u5B57\u7B26\u4E32\uFF0Cruns \u6761\u76EE\u53EF\u7528 {text, color, size, bold, italic, font}");
    const font = run2.font ?? el.font;
    if (font != null && (typeof font !== "string" || !font.trim())) throw new Error("font \u9700\u8981\u6709\u6548\u5B57\u4F53\u540D");
    const size = checkNumber(run2.size ?? el.size ?? 18, 1, 400, "\u5B57\u53F7");
    largest = Math.max(largest, size);
    const format = {
      font: font || "Arial",
      fontEastAsian: font || ctx.font,
      size,
      color: color(run2.color ?? el.color ?? ink),
      bold: run2.bold ?? el.bold ?? false,
      italic: run2.italic ?? el.italic ?? false
    };
    if (el.type === "text" && opacity < 1) format.colorTransforms = [{ kind: "alpha", value: opacity }];
    return { text: run2.text, format };
  });
  const content2 = runs.map((run2) => run2.text).join("");
  if (!content2.trim()) {
    if (el.type === "text") throw new Error("\u6587\u672C\u6846\u9700\u8981 text \u6216\u975E\u7A7A\u7684 runs");
    return;
  }
  const ratio = fitSize(content2, box.w, box.h, largest) / largest;
  for (const { format } of runs) format.size = Math.max(1, format.size * ratio);
  setShapeParagraphs(shape, [{ align, runs }]);
  setShapeTextAnchor(shape, anchor);
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 });
  setShapeTextAutoFit(shape, "normal");
}
function picture(ctx, el, bounds2, opacity) {
  const fit = el.fit ?? "contain";
  if (!["contain", "cover"].includes(fit)) throw new Error("\u56FE\u7247 fit \u4EC5\u652F\u6301 contain \u6216 cover");
  if (typeof el.image !== "string" || !el.image.trim() || typeof ctx.readImage !== "function") {
    throw new Error("\u56FE\u7247\u9700\u8981\u5DE5\u4F5C\u533A\u5185\u7684 PNG \u6216 JPEG \u6587\u4EF6\u8DEF\u5F84 image");
  }
  const bytes = ctx.readImage(el.image);
  const shape = addSlideImage(ctx.slide, bytes, { ...bounds2, fit: fit === "cover" ? "fill" : "contain" });
  if (fit === "cover") {
    const size = getShapeImageIntrinsicSize(shape);
    if (!(size?.width > 0 && size.height > 0)) throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247\u7684\u539F\u59CB\u5C3A\u5BF8");
    const ratio = size.width * bounds2.h / (size.height * bounds2.w);
    const crop = (1 - Math.min(ratio, 1 / ratio)) / 2;
    if (crop > 0) setShapeImageCrop(shape, ratio > 1 ? { left: crop, right: crop } : { top: crop, bottom: crop });
  }
  setShapeDescription(shape, String(el.alt || el.name || el.image.split(/[\\/]/).pop()));
  if (opacity < 1) setShapeImageOpacity(shape, opacity);
  return shape;
}
function connector(ctx, el, bounds2, opacity) {
  const { x, y, w, h, name: name2 } = bounds2;
  const arrow = el.arrow ?? false;
  if (![true, false, "start", "end", "both", "none"].includes(arrow)) throw new Error("\u65E0\u6548\u7684\u7BAD\u5934\u65B9\u5411\uFF1A" + arrow);
  const shape = addSlideLine(ctx.slide, {
    from: { x, y: el.flipY ? y + h : y },
    to: { x: x + w, y: el.flipY ? y : y + h },
    name: name2,
    color: color(el.stroke ?? el.color ?? ctx.theme.accent),
    widthEmu: Math.round(12700 * checkNumber(el.strokeWidth ?? 1.5, 0.01, 1584, "\u7EBF\u5BBD"))
  });
  if (opacity < 1) setShapeStroke(shape, { opacity });
  if (arrow === "start" || arrow === "both") setShapeStrokeArrow(shape, "head", { type: "triangle" });
  if (arrow === true || arrow === "end" || arrow === "both") setShapeStrokeArrow(shape, "tail", { type: "triangle" });
  return shape;
}
function drawElement(ctx, el, box) {
  const { x, y, w, h } = box;
  const empty = el.type === "line" ? w === 0 && h === 0 : w === 0 || h === 0;
  if (![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0 || empty) {
    throw new Error("\u5143\u7D20\u4F4D\u7F6E\u6216\u5C3A\u5BF8\u65E0\u6548");
  }
  const bounds2 = { x: inches(x), y: inches(y), w: inches(w), h: inches(h), name: el.name };
  const opacity = checkNumber(el.opacity ?? 1, 0, 1, "\u4E0D\u900F\u660E\u5EA6");
  let shape;
  if (el.type === "image") shape = picture(ctx, el, bounds2, opacity);
  else if (el.type === "line") shape = connector(ctx, el, bounds2, opacity);
  else {
    const isShape = el.type === "shape";
    let textBox = box;
    if (isShape) {
      const preset = el.preset ?? "rect";
      const geometry = typeof preset === "string" && getPresetGeometry(preset, bounds2);
      if (!geometry) throw new Error("\u672A\u77E5\u7684\u539F\u751F\u5F62\u72B6\uFF1A" + preset);
      shape = addSlideShape(ctx.slide, { ...bounds2, preset, text: "" });
      const rect2 = geometry.textRect;
      if (rect2 && rect2.r > rect2.l && rect2.b > rect2.t) {
        textBox = { w: (rect2.r - rect2.l) / inches(1), h: (rect2.b - rect2.t) / inches(1) };
      }
    } else if (el.type === "text") shape = addSlideTextBox(ctx.slide, { ...bounds2, text: "" });
    else throw new Error("\u672A\u77E5\u7684\u753B\u5E03\u5143\u7D20\uFF1A" + el.type);
    const fill = el.fill ?? (isShape ? ctx.theme.accent : "none");
    const background = fill === "none" ? null : color(fill);
    if (background) setShapeFill(shape, { color: background, opacity });
    else setShapeNoFill(shape);
    drawText(ctx, el, shape, textBox, background, opacity);
  }
  if (el.type !== "line") {
    if (el.stroke && el.stroke !== "none" && el.strokeWidth !== 0) {
      const widthEmu = Math.round(12700 * checkNumber(el.strokeWidth ?? 1, 0.01, 1584, "\u63CF\u8FB9\u5BBD\u5EA6"));
      setShapeStroke(shape, { color: color(el.stroke), widthEmu, opacity });
    } else setShapeNoStroke(shape);
  }
  if (el.rotation != null) setShapeRotation(shape, checkNumber(el.rotation, -360, 360, "\u65CB\u8F6C\u89D2\u5EA6"));
  return shape;
}

// plugins/planb/planb-office/host/pptx/render.js
var TABLE_NO_STYLE = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}";
var RIGHT = SLIDE_W - MARGIN;
var HEIGHT = BOTTOM - TOP;
var THEMES = {
  consulting: {
    id: "consulting",
    label: "\u851A\u84DD\u6218\u7565",
    dark: "#0B1B33",
    darkAlt: "#12305A",
    darkSoft: "#0E2648",
    canvas: "#FFFFFF",
    surface: "#F4F6F9",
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
    ink: "#111827",
    muted: "#5B6B7F",
    line: "#DDE5EA",
    accent: "#006980",
    accentLight: "#8CC3CE",
    accentSoft: "#E7F2F3",
    onDark: "#FFFFFF",
    onDarkMuted: "#B7D3D9"
  },
  industrial: {
    id: "industrial",
    label: "\u5DE5\u4E1A\u8BC4\u5BA1",
    dark: "#102F36",
    darkAlt: "#23515B",
    darkSoft: "#19434B",
    canvas: "#FAFAF6",
    surface: "#EEF2EF",
    ink: "#14363C",
    muted: "#496368",
    line: "#CFDAD6",
    accent: "#B7430B",
    accentLight: "#FFA75B",
    accentSoft: "#FAEADA",
    onDark: "#FFFFFF",
    onDarkMuted: "#C0DAD8"
  }
};
function color2(value) {
  const result = asColor(value);
  if (!result) throw new Error("\u65E0\u6548\u989C\u8272\uFF1A" + value);
  return result;
}
function bounds(x, y, w, h) {
  return { x: inches(x), y: inches(y), w: inches(w), h: inches(h) };
}
function text2(ctx, value, x, y, w, h, preferred, style = {}) {
  const content2 = textOf(value);
  if (!content2) return;
  const shape = addSlideTextBox(ctx.slide, { ...bounds(x, y, w, h), text: "", name: style.name });
  setShapeText(shape, content2);
  setShapeTextFormat(shape, {
    font: "Arial",
    fontEastAsian: ctx.font,
    size: fitSize(content2, w, h, preferred),
    bold: Boolean(style.bold),
    color: color2(style.color || ctx.theme.ink)
  });
  setShapeAlignment(shape, style.align || "left");
  setShapeTextAnchor(shape, style.anchor || "center");
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 });
  setShapeTextAutoFit(shape, "normal");
  setShapeNoStroke(shape);
}
function rect(ctx, x, y, w, h, fill, preset = "rect") {
  const shape = addSlideShape(ctx.slide, { preset, ...bounds(x, y, w, h) });
  setShapeFill(shape, color2(fill));
  setShapeNoStroke(shape);
}
function drawChrome(ctx, item) {
  const { theme: t, spec, index, count } = ctx;
  const kicker = item.kicker || (item.type === "agenda" ? "\u76EE\u5F55" : "");
  const title = item.title || (item.type === "agenda" ? "\u5185\u5BB9\u6982\u89C8" : "");
  text2(ctx, kicker, MARGIN, 0.28, CONTENT_W - 2, 0.3, 12, { color: t.accent, bold: true, name: "pb-kicker" });
  text2(ctx, item.part, RIGHT - 1.8, 0.28, 1.8, 0.3, 12, { color: t.accent, align: "right", name: "pb-part" });
  const hasLabel = kicker || item.part;
  text2(ctx, title, MARGIN, hasLabel ? 0.6 : 0.32, CONTENT_W, hasLabel ? 0.88 : 1.14, 31, { bold: true, name: "pb-title" });
  if (!spec.pageNumbers) return;
  rect(ctx, MARGIN, 6.94, CONTENT_W, 0.012, t.line);
  rect(ctx, MARGIN, 6.94, CONTENT_W * (index + 1) / count, 0.018, t.accent);
  text2(ctx, spec.title, MARGIN, 7.02, CONTENT_W - 2, 0.28, 10, { color: t.muted, name: "pb-footer" });
  text2(
    ctx,
    serial(index + 1) + "  /  " + serial(count),
    RIGHT - 1.9,
    7.02,
    1.9,
    0.28,
    10,
    { align: "right", color: t.muted, name: "pb-page" }
  );
}
function picture2(ctx, item, x, y, w, h) {
  drawElement(ctx, { ...item, type: "image", name: "pb-image", alt: item.alt || item.caption || item.title || "\u63D2\u56FE" }, { x, y, w, h });
}
function drawDivider(ctx, item) {
  const { theme: t, spec, size } = ctx;
  const cover = item.type === "cover";
  const closing = item.type === "closing";
  const title = item.title || (cover ? spec.title || "\u672A\u547D\u540D\u6F14\u793A\u6587\u7A3F" : closing ? "\u8C22\u8C22" : "");
  const subtitle = item.subtitle || (cover ? spec.subtitle : "");
  const portrait = size.h > size.w;
  const inset = Math.min(0.85, size.w * 0.075);
  const width = size.w * (item.image && !portrait ? 0.55 : 1) - 2 * inset;
  const height = size.h * (item.image && portrait ? 0.55 : 1);
  const align = closing && !item.image ? "center" : "left";
  const heading = [item.number, item.kicker || item.eyebrow].filter(Boolean).join("    ");
  if (item.image) {
    if (portrait) picture2(ctx, item, 0, height, size.w, size.h - height);
    else picture2(ctx, item, size.w * 0.55, 0, size.w * 0.45, size.h);
  }
  text2(ctx, heading, inset, height * 0.09, width, height * 0.09, 17, { bold: true, color: t.accent, align });
  text2(ctx, title, inset, height * 0.21, width, height * 0.33, title.length <= 9 ? 70 : 54, {
    bold: true,
    name: "pb-title",
    align,
    anchor: subtitle ? "bottom" : "center"
  });
  text2(ctx, subtitle, inset, height * 0.59, width, height * 0.18, 22, { color: t.muted, align, anchor: "top" });
  const meta = normalizeItems(item.meta).map((entry) => [entry.title, entry.note].filter(Boolean).join(" \xB7 "));
  const byline = meta.length ? meta : [spec.author, spec.date].filter(Boolean);
  text2(ctx, cover ? byline.join("    /    ") : item.contact, inset, height * 0.8, width, height * 0.14, 14, { color: t.accent, align });
}
function drawList(ctx, item, x = MARGIN, width = CONTENT_W, y = TOP, height = HEIGHT) {
  const { theme: t } = ctx;
  const agenda = item.type === "agenda";
  const narrow = item.type === "image";
  const takeaway = item.type === "bullets" ? item.takeaway : "";
  if (takeaway) {
    height -= 1.04;
    rect(ctx, x, BOTTOM - 0.88, width, 0.88, t.accentSoft);
    rect(ctx, x, BOTTOM - 0.88, 0.055, 0.88, t.accent);
    text2(ctx, takeaway, x + 0.26, BOTTOM - 0.84, width - 0.48, 0.8, 17, { bold: true });
  }
  const cols = agenda && item.entries.length >= 4 ? 2 : 1;
  const rows = Math.ceil(item.entries.length / cols) || 1;
  const colW = (width - (cols - 1) * 0.54) / cols;
  const rowH = Math.min(1.68, height / rows);
  const inset = narrow ? 0.42 : 0.78;
  const start = y + (height - rowH * rows) / 2;
  item.entries.forEach((entry, i) => {
    const left = x + i % cols * (colW + 0.54);
    const top = start + Math.floor(i / cols) * rowH;
    if (i >= cols) rect(ctx, left, top, colW, 0.01, t.line);
    const titleH = entry.note ? rowH * 0.46 : rowH - 0.09;
    const titleY = top + (entry.note ? 0.04 : 0.045);
    text2(
      ctx,
      serial(i + item.offset + 1),
      left,
      titleY,
      inset - 0.09,
      titleH,
      narrow ? 12 : 18,
      { color: t.accent, bold: true }
    );
    text2(ctx, entry.title, left + inset, titleY, colW - inset, titleH, narrow ? 16 : 21, { bold: Boolean(entry.note || agenda) });
    if (entry.note) text2(
      ctx,
      entry.note,
      left + inset,
      titleY + titleH,
      colW - inset,
      rowH - titleH - 0.08,
      narrow ? 13 : 15,
      { color: t.muted, anchor: "top" }
    );
  });
}
function drawCards(ctx, item) {
  const t = ctx.theme;
  const count = item.entries.length;
  const cols = count === 4 ? 2 : count;
  const gap = 0.25;
  const width = (CONTENT_W + gap) / cols - gap;
  const height = count === 4 ? (HEIGHT - gap) / 2 : 3.64;
  item.entries.forEach((card, i) => {
    const x = MARGIN + i % cols * (width + gap);
    const y = TOP + (count === 4 ? Math.floor(i / cols) * (height + gap) : 0.46);
    rect(ctx, x, y, width, height, t.surface);
    rect(ctx, x, y, width, 0.045, t.accent);
    text2(ctx, serial(item.offset + i + 1), x + 0.24, y + 0.18, width - 0.48, 0.41, 16, { bold: true, color: t.accent });
    text2(ctx, card.title, x + 0.24, y + 0.62, width - 0.48, count === 4 ? 0.58 : 0.94, 23, { bold: true });
    const body = count === 4 ? 1.25 : 1.68;
    text2(ctx, card.note, x + 0.24, y + body, width - 0.48, height - body - 0.13, 16, { color: t.muted, anchor: "top" });
  });
}
function drawKpi(ctx, item) {
  const [main, ...others] = item.entries;
  if (!main) return;
  const t = ctx.theme;
  const width = !others.length ? CONTENT_W : others.length === 1 ? (CONTENT_W - 0.28) / 2 : 5.26;
  const align = "center";
  function featured(stat, x2, primary) {
    rect(ctx, x2, TOP, width, HEIGHT, primary ? t.darkAlt : t.surface);
    const left = x2 + 0.24;
    const span = width - 0.48;
    text2(ctx, stat.value || stat.title, left, TOP + 0.74, span, 1.65, 68, { bold: true, align, color: primary ? t.onDark : t.accent });
    if (stat.value) text2(ctx, stat.title, left, TOP + 2.46, span, 0.68, 22, { bold: true, align, color: primary ? t.accentLight : t.ink });
    text2(ctx, stat.note, left, TOP + 3.24, span, 1.06, 15, { align, color: primary ? t.onDarkMuted : t.muted });
  }
  featured(main, MARGIN, true);
  if (!others.length) return;
  if (others.length === 1) return featured(others[0], RIGHT - width, false);
  const h = HEIGHT / others.length;
  const x = MARGIN + width + 0.53;
  others.forEach((stat, i) => {
    const y = TOP + i * h;
    if (i) rect(ctx, x, y, RIGHT - x, 0.01, t.line);
    text2(ctx, stat.value || stat.title, x, y + 0.1, 2.64, h - 0.2, 34, { bold: true, color: t.accent });
    const mid = y + h / 2;
    if (stat.value) text2(ctx, stat.title, x + 2.82, mid - (stat.note ? 0.6 : 0.3), RIGHT - x - 2.82, 0.6, 18, { bold: true });
    text2(ctx, stat.note, x + 2.82, mid, RIGHT - x - 2.82, 0.66, 14, { color: t.muted });
  });
}
function drawProcess(ctx, item) {
  const t = ctx.theme;
  const gap = 0.28;
  const width = (CONTENT_W + gap) / item.entries.length - gap;
  const y = item.entries.some((step) => step.note) ? 2.3 : 3.02;
  item.entries.forEach((step, i) => {
    const x = MARGIN + (width + gap) * i;
    const nodeX = x + (width - 0.74) / 2;
    if (i < item.entries.length - 1) rect(ctx, nodeX + 0.89, y + 0.26, width + gap - 1.04, 0.22, t.accent, "rightArrow");
    rect(ctx, nodeX, y, 0.74, 0.74, t.accent, "ellipse");
    text2(ctx, serial(item.offset + i + 1), nodeX, y, 0.74, 0.74, 18, { align: "center", bold: true, color: t.onDark });
    text2(ctx, step.title, x, y + 1.06, width, 0.87, 20, { bold: true, align: "center" });
    text2(ctx, step.note, x, y + 2, width, 1.87, 15, { color: t.muted, anchor: "top", align: "center" });
  });
}
function drawTable(ctx, item, x = MARGIN, y = TOP, w = CONTENT_W) {
  const t = ctx.theme;
  const { rows, size, heights, widths, hasHeader } = item.table;
  const height = heights.reduce((sum, h) => sum + h, 0);
  const table = addSlideTable(ctx.slide, {
    ...bounds(x, y, w, height),
    rows,
    colWidths: widths.map((w2) => inches(w2)),
    rowHeights: heights.map((h) => inches(h)),
    firstRow: false,
    bandRow: false
  });
  setTableStyleId(table, TABLE_NO_STYLE);
  getTableCells(table).forEach((cells, i) => {
    const header = hasHeader && i === 0;
    cells.forEach((cell, col) => {
      setTableCellFill(cell, color2(header ? t.darkAlt : i % 2 ? t.canvas : t.surface));
      setTableCellTextFormat(cell, {
        font: "Arial",
        fontEastAsian: ctx.font,
        size,
        bold: header,
        color: color2(header ? t.onDark : t.ink)
      });
      setTableCellMargins(cell, { left: inches(0.09), right: inches(0.09), top: inches(0.04), bottom: inches(0.04) });
      setTableCellAlignment(cell, col ? "center" : "left");
      setTableCellAnchor(cell, "center");
      setTableCellBorders(cell, { bottom: { color: color2(t.line), widthEmu: 6350 } });
    });
  });
  text2(ctx, item.note, x, y + height + 0.1, w, 0.38, 12, { color: t.muted });
}
function drawVisual(ctx, item) {
  const t = ctx.theme;
  const chart = item.type === "chart";
  const aside = !chart && item.entries.length;
  const w = aside ? 7.08 : CONTENT_W;
  const caption = item.caption || item.note;
  const h = HEIGHT - (caption ? 0.48 : 0) - (item.takeaway ? 0.9 : 0);
  if (chart) {
    addSlideChart(ctx.slide, { ...bounds(MARGIN, TOP, w, h), spec: chartSpec(item.chart, t, ctx.font), name: "pb-chart" });
  } else {
    picture2(ctx, item, MARGIN, TOP, w, h);
    if (aside) drawList(ctx, item, MARGIN + w + 0.48, CONTENT_W - w - 0.48, TOP, h);
  }
  text2(ctx, caption, MARGIN, TOP + h + 0.04, CONTENT_W, 0.4, 12, { color: t.muted });
  if (item.takeaway) {
    rect(ctx, MARGIN, BOTTOM - 0.77, CONTENT_W, 0.77, t.accentSoft);
    text2(ctx, item.takeaway, MARGIN + 0.2, BOTTOM - 0.77, CONTENT_W - 0.4, 0.77, 16, { bold: true });
  }
}
function drawBlock(ctx, block, box) {
  const { x, y, w, h } = box;
  const t = ctx.theme;
  if (block.type === "chart") {
    const chart = chartSpec(block.chart, t, ctx.font);
    addSlideChart(ctx.slide, { ...bounds(x, y, w, h), spec: chart, name: block.name || "pb-chart" });
  } else if (block.type === "table") {
    if (!block.table) {
      const pages = tablePages({ ...block, note: "" }, w, h);
      if (pages.length !== 1) throw new Error("\u8868\u683C\u653E\u4E0D\u4E0B\uFF0C\u8BF7\u6269\u5927\u533A\u57DF\u6216\u4F7F\u7528\u81EA\u52A8\u5206\u9875");
      block = pages[0];
    }
    drawTable(ctx, block, x, y, w);
  } else drawElement(ctx, block, box);
}
function drawCanvas(ctx, item) {
  if (!Array.isArray(item.elements) || !item.elements.length) throw new Error("\u81EA\u7531\u753B\u5E03\u9700\u8981\u81F3\u5C11\u4E00\u4E2A\u5143\u7D20");
  const textBoxes = [];
  item.elements.forEach((el, i) => {
    try {
      const { x, y, w, h } = el;
      if (![x, y, w, h].every((v) => Number.isFinite(v) && v >= 0) || x + w > 100.00001 || y + h > 100.00001 || el.type !== "line" && (!w || !h)) {
        throw new Error("\u5143\u7D20\u8D85\u51FA\u9875\u9762\u6216\u7F3A\u5C11\u4F4D\u7F6E\u5C3A\u5BF8\uFF0C\u8BF7\u6309\u9875\u9762\u5BBD\u9AD8\u7684\u767E\u5206\u6BD4\u8C03\u6574");
      }
      if (el.type === "text") {
        const other = textBoxes.find((b) => Math.min(b.x + b.w, x + w) - Math.max(b.x, x) > 0.5 && Math.min(b.y + b.h, y + h) - Math.max(b.y, y) > 0.5);
        if (other) ctx.warnings.push("\u7B2C " + (ctx.index + 1) + " \u9875\u7B2C " + other.ordinal + " \u548C\u7B2C " + (i + 1) + " \u4E2A\u6587\u672C\u6846\u6709\u4EA4\u53E0\uFF0C\u8BF7\u6838\u5BF9\u6587\u5B57\u4F4D\u7F6E");
        textBoxes.push({ x, y, w, h, ordinal: i + 1 });
      }
      drawBlock(ctx, el, { x: x * ctx.size.w / 100, y: y * ctx.size.h / 100, w: w * ctx.size.w / 100, h: h * ctx.size.h / 100 });
    } catch (error) {
      throw new Error("\u7B2C " + (i + 1) + " \u4E2A\u5143\u7D20\uFF0C" + error.message);
    }
  });
}
function drawComposition(ctx, item) {
  const { area, boxes, heading, top, subtitle, caption, foot } = item.composition;
  const t = ctx.theme;
  const { x: left, w: width } = area;
  text2(ctx, item.kicker, left, 0.29, width, 0.39, 13, { bold: true, color: t.accent, name: "pb-kicker" });
  text2(ctx, item.title, left, top, width, heading, 32, { bold: true, name: "pb-title" });
  text2(ctx, item.subtitle, left, top + heading, width, subtitle, 17, { color: t.muted });
  for (const box of boxes) {
    const { block, x, y, w, h } = box;
    if (block.type === "metric") {
      const label = block.label ?? block.title;
      const note = block.text ?? block.note;
      const labelH = label ? lineCount(String(label), w, 18) * 0.365 : 0;
      const noteH = note ? lineCount(String(note), w, 15) * 0.305 : 0;
      const valueH = Math.min(2.2, h - labelH - noteH - 0.18);
      const start = y + (h - valueH - labelH - noteH - 0.18) / 2;
      text2(ctx, block.value, x, start, w, valueH, 78, { bold: true, color: block.color || t.accent });
      text2(ctx, label, x, start + valueH + 0.09, w, labelH, 18, { bold: true });
      text2(ctx, note, x, start + valueH + labelH + 0.18, w, noteH, 15, { color: t.muted });
    } else if (block.type === "text") {
      const titleH = block.title ? lineCount(String(block.title), w, 22) * 0.45 : 0;
      const bodySize = block.size || (boxes.length === 1 ? 34 : 18);
      const bodyH = block.text ? Math.min(h - titleH - (titleH ? 0.14 : 0), lineCount(block.text, w, bodySize) * bodySize * 1.46 / 72) : 0;
      const start = y + Math.max(0, (h - titleH - bodyH - 0.14) / 2);
      text2(ctx, block.title, x, start, w, titleH, 22, { bold: true, color: block.color || t.accent });
      text2(ctx, block.text, x, start + titleH + (titleH ? 0.14 : 0), w, bodyH, bodySize, { bold: block.bold, color: block.color, align: block.align });
    } else drawBlock(ctx, block, box);
  }
  const captionH = caption ? lineCount(String(caption), width, 12) * 12 * 1.46 / 72 : 0;
  const base = area.y + area.h + 0.13;
  text2(ctx, caption, left, base, width, captionH, 12, { color: t.muted });
  if (item.takeaway) {
    rect(ctx, left, base + captionH + 0.08, width, 0.015, t.line);
    text2(ctx, item.takeaway, left, base + captionH + 0.18, width, foot - captionH - 0.18, 17, { bold: true });
  }
  const page = ctx.spec.pageNumbers ? ctx.index + 1 + " / " + ctx.count : item.part;
  text2(ctx, page, left, ctx.size.h - 0.47, width, 0.27, 11, { color: t.muted, align: "right", name: "pb-page" });
}
var drawers = {
  agenda: drawList,
  bullets: drawList,
  cards: drawCards,
  kpi: drawKpi,
  process: drawProcess,
  table: drawTable,
  image: drawVisual,
  chart: drawVisual
};
async function renderDeck(spec, options = {}) {
  const requested = options.theme || spec.theme || "consulting";
  if (!Object.hasOwn(THEMES, requested)) throw new Error("\u672A\u77E5 PPT \u4E3B\u9898\uFF1A" + requested);
  const base = THEMES[requested];
  const size = pageSize(spec.ratio);
  const warnings = [];
  const author = textOf(spec.author || options.author || "iuniva");
  const wide = Math.abs(size.w - SLIDE_W) < 1e-4;
  const slides = planSlides(spec, (item) => compose(item, size), !wide);
  const presentation = createPresentation({ size: "16:9" });
  if (!wide) setSlideSize(presentation, { width: inches(size.w), height: inches(size.h) });
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z");
  setCoreProperties(presentation, {
    title: textOf(spec.title || "\u6F14\u793A\u6587\u7A3F"),
    subject: spec.subtitle ? textOf(spec.subtitle) : null,
    creator: author,
    lastModifiedBy: author,
    created: stamp,
    modified: stamp
  });
  const layout = findSlideLayoutByType(presentation, "blank");
  slides.forEach((item, index) => {
    const slide = addSlide(presentation, { layout });
    const theme = pageColors(base, item, spec);
    const ctx = {
      slide,
      theme,
      index,
      count: slides.length,
      spec,
      author,
      size,
      warnings,
      readImage: options.readImage,
      font: item.font || spec.font || options.font || "Microsoft YaHei"
    };
    try {
      setSlideBackground(slide, color2(theme.canvas));
      if (item.type === "canvas") drawCanvas(ctx, item);
      else if (item.type === "auto") drawComposition(ctx, item);
      else if (["cover", "section", "closing"].includes(item.type)) drawDivider(ctx, item);
      else {
        if (!Object.hasOwn(drawers, item.type)) throw new Error("\u672A\u77E5\u7248\u5F0F\uFF1A" + item.type);
        drawChrome(ctx, item);
        drawers[item.type](ctx, item);
      }
      if (item.notes) appendSlideNotes(slide, textOf(item.notes));
    } catch (error) {
      throw new Error("\u5E7B\u706F\u7247\u7B2C " + (index + 1) + " \u9875\uFF1A" + error.message);
    }
  });
  options.onPlan?.({ slides: slides.length, notes: slides.filter((page) => page.notes).length, warnings });
  return savePresentation(presentation);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SLIDE_H,
  SLIDE_W,
  THEMES,
  renderDeck
});
