(function () {
if (window.__vicPS1) return;
var ST = 11;   // floats per vertex: position 3, normal 3, uv 2, light 3
function pot(n) { var p = 1; while (p < n) p *= 2; return p; }
function texture(c) {
if (c.__ps) return c.__ps;
var w = pot(c.width), h = pot(c.height), s = c;
if ((w - c.width) || (h - c.height)) { s = document.createElement('canvas'); s.width = w; s.height = h; s.getContext('2d').drawImage(c, 0, 0, w, h); }
var d = new Uint32Array(s.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
var T = { w: w, h: h, lv: [d], cut: false }, cw = w, ch = h, src = d;
for (var i = 0; i < d.length; i++) if (d[i] >>> 24 < 250) { T.cut = true; break; }
while (cw > 1 ? ch > 1 : false) {
var nw = cw >> 1, nh = ch >> 1, o = new Uint32Array(nw * nh);
for (var y = 0; y < nh; y++) for (var x = 0; x < nw; x++) {
var q = [src[y * 2 * cw + x * 2], src[y * 2 * cw + x * 2 + 1], src[(y * 2 + 1) * cw + x * 2], src[(y * 2 + 1) * cw + x * 2 + 1]], r = 0, g = 0, b = 0, a = 0;
for (var k = 0; k < 4; k++) { var al = q[k] >>> 24; a += al; r += (q[k] & 255) * al; g += (q[k] >> 8 & 255) * al; b += (q[k] >> 16 & 255) * al; }
if (a > 0) { r /= a; g /= a; b /= a; }
o[y * nw + x] = ((a / 4) << 24 | b << 16 | g << 8 | r) >>> 0;
}
T.lv.push(o); src = o; cw = nw; ch = nh;
}
c.__ps = T; return T;
}
var SOLID = {};
function solid(col) {
if (!SOLID[col]) { var c = document.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1, 1); SOLID[col] = c; }
return SOLID[col];
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function Mesh() { this.v = new Float32Array(ST * 3 * 256); this.n = 0; this.m = []; }
Mesh.prototype = {
clear: function () { this.n = 0; this.m.length = 0; return this; },
vert: function (p, n, u, v) {
var o = this.n * ST;
if (o + ST > this.v.length) { var b = new Float32Array(this.v.length * 2); b.set(this.v); this.v = b; }
var d = this.v; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = n[0]; d[o + 4] = n[1]; d[o + 5] = n[2]; d[o + 6] = u; d[o + 7] = v; d[o + 8] = d[o + 9] = d[o + 10] = 1;
this.n++;
},
tri: function (mat, a, b, c, na, nb, nc, ua, ub, uc) {
var g = cross(sub(b, a), sub(c, a));
if (dot(g, g) < 1e-14) return;
this.m.push(mat);
if (dot(g, na) + dot(g, nb) + dot(g, nc) < 0) { this.vert(a, na, ua[0], ua[1]); this.vert(c, nc, uc[0], uc[1]); this.vert(b, nb, ub[0], ub[1]); }
else { this.vert(a, na, ua[0], ua[1]); this.vert(b, nb, ub[0], ub[1]); this.vert(c, nc, uc[0], uc[1]); }
},
quad: function (mat, p0, p1, p2, p3, o) {
o = o || {};
var n = o.n || norm(cross(sub(p1, p0), sub(p3, p0))), T = mat.t, uv = o.uv || [0, 0, T.width, T.height], s = o.sub || 0.5;
var w = Math.max(Math.sqrt(dot(sub(p1, p0), sub(p1, p0))), Math.sqrt(dot(sub(p2, p3), sub(p2, p3)))), h = Math.max(Math.sqrt(dot(sub(p3, p0), sub(p3, p0))), Math.sqrt(dot(sub(p2, p1), sub(p2, p1))));
var nx = Math.max(1, Math.ceil(w / s)), ny = Math.max(1, Math.ceil(h / s));
function at(i, j) { return lerp(lerp(p0, p1, i / nx), lerp(p3, p2, i / nx), j / ny); }
function uu(i, j) { return [uv[0] + (uv[2] - uv[0]) * i / nx, uv[3] + (uv[1] - uv[3]) * j / ny]; }
for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
var a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1), A = uu(i, j), B = uu(i + 1, j), C = uu(i + 1, j + 1), D = uu(i, j + 1);
this.tri(mat, a, b, c, n, n, n, A, B, C); this.tri(mat, a, c, d, n, n, n, A, C, D);
}
},
box: function (mat, x0, x1, y0, y1, z0, z1, o) {
o = o || {};
var s = this, k = o.tpm || 0, sk = o.skip || '';
function side(id, a, b, c, d, n, w, h) { if (sk.indexOf(id) > -1) return; s.quad(mat, a, b, c, d, { n: n, uv: k ? [0, 0, w * k, h * k] : 0, sub: o.sub }); }
side('X', [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], z1 - z0, y1 - y0);
side('x', [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], z1 - z0, y1 - y0);
side('Y', [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], x1 - x0, z1 - z0);
side('y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], x1 - x0, z1 - z0);
side('Z', [x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1], x1 - x0, y1 - y0);
side('z', [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], x1 - x0, y1 - y0);
},
lathe: function (mat, cx, cz, prof, n, o) {
o = o || {};
var T = mat.t, rep = o.rep || 1, sg = o.inn ? -1 : 1, i, j, len = [0];
for (i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
for (i = 0; i < prof.length - 1; i++) {
var p = prof[i], q = prof[i + 1], sl = Math.hypot(q[1] - p[1], q[0] - p[0]) || 1, ny = -(q[0] - p[0]) / sl * sg, nr = (q[1] - p[1]) / sl * sg;
var v0 = T.height * (1 - len[i] / (len[len.length - 1] || 1)), v1 = T.height * (1 - len[i + 1] / (len[len.length - 1] || 1));
for (j = 0; j < n; j++) {
var a = j / n * 6.28318, b = (j + 1) / n * 6.28318, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
var na = [ca * nr, ny, sa * nr], nb = [cb * nr, ny, sb * nr], ua = j / n * T.width * rep, ub = (j + 1) / n * T.width * rep;
var A = [cx + ca * p[0], p[1], cz + sa * p[0]], B = [cx + cb * p[0], p[1], cz + sb * p[0]], C = [cx + cb * q[0], q[1], cz + sb * q[0]], D = [cx + ca * q[0], q[1], cz + sa * q[0]];
this.tri(mat, A, B, C, na, nb, nb, [ua, v0], [ub, v0], [ub, v1]); this.tri(mat, A, C, D, na, nb, na, [ua, v0], [ub, v1], [ua, v1]);
}
}
},
disc: function (mat, cx, y, cz, r, n, o) {
o = o || {};
var T = mat.t, nn = [0, o.down ? -1 : 1, 0], rings = o.rings || 1, tw = T.width / 2, th = T.height / 2;
for (var k = 0; k < rings; k++) for (var j = 0; j < n; j++) {
var a = j / n * 6.28318, b = (j + 1) / n * 6.28318, r0 = r * k / rings, r1 = r * (k + 1) / rings;
var P = [[a, r0], [b, r0], [b, r1], [a, r1]].map(function (q) { return [[cx + Math.cos(q[0]) * q[1], y, cz + Math.sin(q[0]) * q[1]], [tw + Math.cos(q[0]) * q[1] / r * tw * 0.98, th + Math.sin(q[0]) * q[1] / r * th * 0.98]]; });
this.tri(mat, P[0][0], P[2][0], P[3][0], nn, nn, nn, P[0][1], P[2][1], P[3][1]);
if (k > 0) this.tri(mat, P[0][0], P[1][0], P[2][0], nn, nn, nn, P[0][1], P[1][1], P[2][1]);
}
},
chain: function (mat, pts, rad, n, o) {
o = o || {};
var T = mat.t, m = pts.length, R = [], i, j, tot = 0, L = [0], v0 = o.v0 > -1 ? o.v0 : T.height, v1 = o.v1 > -1 ? o.v1 : 0;
for (i = 1; i < m; i++) { var e = sub(pts[i], pts[i - 1]); tot += Math.sqrt(dot(e, e)); L.push(tot); }
for (i = 0; i < m; i++) {
var t = norm(i > 0 ? (i < m - 1 ? add(norm(sub(pts[i], pts[i - 1])), norm(sub(pts[i + 1], pts[i])), 1) : sub(pts[i], pts[i - 1])) : sub(pts[1], pts[0]));
if (o.dirs) t = o.dirs[i] || t;
var ax = o.axes ? o.axes[i] : (o.axis || (Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
var A = norm(add(ax, t, -dot(ax, t))), B = cross(A, t), r = rad[i], w = r.length ? r[0] : r, f = r.length ? r[1] : r, bk = r.length ? (r.length > 2 ? r[2] : r[1]) : r, ring = [];
for (j = 0; j <= n; j++) {
var ph = o.gap ? o.gap[i] + j / n * (6.283185 - 2 * o.gap[i]) : (j / n - 0.5) * 6.283185, s = -Math.sin(ph), c = Math.cos(ph), dd = c > 0 ? f : bk;
if (o.sq) { var mx = Math.max(Math.abs(s), Math.abs(c)), kk = 1 + (1 / mx - 1) * o.sq; s *= kk; c *= kk; }
ring.push([add(add(pts[i], A, s * w), B, c * dd), norm(add([A[0] * s * dd, A[1] * s * dd, A[2] * s * dd], B, c * w))]);
}
R.push(ring);
}
var tw = T.width * (o.rep || 1);
for (i = 0; i < m - 1; i++) {
var va = v0 + (v1 - v0) * L[i] / (tot || 1), vb = v0 + (v1 - v0) * L[i + 1] / (tot || 1);
if (o.vs) { va = o.vs[i]; vb = o.vs[i + 1]; }
for (j = 0; j < n; j++) {
var p = R[i][j], q = R[i][j + 1], z = R[i + 1][j + 1], y = R[i + 1][j], ua = j / n * tw, ub = (j + 1) / n * tw;
this.tri(mat, p[0], q[0], z[0], p[1], q[1], z[1], [ua, va], [ub, va], [ub, vb]); this.tri(mat, p[0], z[0], y[0], p[1], z[1], y[1], [ua, va], [ub, vb], [ua, vb]);
}
}
if (o.cap) [[0, -1], [m - 1, 1]].forEach(function (e) {
var rg = R[e[0]], d = norm(sub(pts[e[0]], pts[e[0] ? m - 2 : 1])), vv = e[0] ? v1 : v0;
for (var k = 1; k < n - 1; k++) this.tri(mat, rg[0][0], rg[k][0], rg[k + 1][0], d, d, d, [1, vv], [2, vv], [2, vv]);
}, this);
return R;
},
scale: function (from, s) { var d = this.v; for (var i = from * ST; i < this.n * ST; i += ST) { d[i] *= s; d[i + 1] *= s; d[i + 2] *= s; } },
grow: function (from, x, y, z, s) { var d = this.v; for (var i = from * ST; i < this.n * ST; i += ST) { d[i] = x + (d[i] - x) * s; d[i + 1] = y + (d[i + 1] - y) * s; d[i + 2] = z + (d[i + 2] - z) * s; } },
lift: function (from, a, b, f) { var d = this.v; for (var i = from; i < this.n; i++) { if (i - from < a || !(i - from < b)) d[i * ST + 1] += f(d[i * ST + 2]); } },
at: function (i) { var d = this.v, k = i * ST; return [d[k], d[k + 1], d[k + 2]]; },
pick: function (M, clear) { for (var i = 0; i < M.m.length; i++) { if ((M.m[i].mode > 0) ? !clear : clear) continue; while (!((this.n + 3) * ST < this.v.length)) { var b = new Float32Array(this.v.length * 2); b.set(this.v); this.v = b; } this.v.set(M.v.subarray(i * 3 * ST, (i * 3 + 3) * ST), this.n * ST); this.m.push(M.m[i]); this.n += 3; } },
append: function (M) {
var need = (this.n + M.n) * ST; if (need > this.v.length) { var b = new Float32Array(Math.max(need, this.v.length * 2)); b.set(this.v); this.v = b; }
this.v.set(M.v.subarray(0, M.n * ST), this.n * ST); for (var i = 0; i < M.m.length; i++) this.m.push(M.m[i]); this.n += M.n;
},
place: function (from, x, y, z, ry, s) {
var c = Math.cos(ry || 0), n = Math.sin(ry || 0), d = this.v; s = s || 1;
for (var i = from * ST; i < this.n * ST; i += ST) {
var a = d[i] * s, b = d[i + 2] * s; d[i] = x - n * a + c * b; d[i + 1] = d[i + 1] * s + y; d[i + 2] = z + c * a + n * b;
a = d[i + 3]; b = d[i + 5]; d[i + 3] = -n * a + c * b; d[i + 5] = c * a + n * b;
}
for (i = from; i < this.n; i += 3) for (var k = 0; k < 8; k++) { var u = (i + 1) * ST + k, w = (i + 2) * ST + k, tm = d[u]; d[u] = d[w]; d[w] = tm; }
},
spin: function (from, p, ax, a) {
var d = this.v, c = Math.cos(a), n = Math.sin(a), q = 1 - c, x = ax[0], y = ax[1], z = ax[2], k, i, u, v, w;
var m = [c + x * x * q, x * y * q - z * n, x * z * q + y * n, y * x * q + z * n, c + y * y * q, y * z * q - x * n, z * x * q - y * n, z * y * q + x * n, c + z * z * q];
for (i = from * ST; i < this.n * ST; i += ST) for (k = 0; k < 2; k++) {
var o = i + k * 3, px = k ? 0 : p[0], py = k ? 0 : p[1], pz = k ? 0 : p[2]; u = d[o] - px; v = d[o + 1] - py; w = d[o + 2] - pz;
d[o] = px + m[0] * u + m[1] * v + m[2] * w; d[o + 1] = py + m[3] * u + m[4] * v + m[5] * w; d[o + 2] = pz + m[6] * u + m[7] * v + m[8] * w;
}
},
press: function (from, x, y, z, s, kz) { var d = this.v; for (var i = from * ST; i < this.n * ST; i += ST) { d[i] = x + d[i] * s; d[i + 1] = y + d[i + 1] * s; d[i + 2] = z + d[i + 2] * s * kz; } },
lift: function (from, dy) { for (var i = from * ST + 1; i < this.n * ST; i += ST) this.v[i] += dy; },
slide: function (from, dz) { var d = this.v; for (var i = from * ST + 2; i < this.n * ST; i += ST) d[i] += dz; },
model: function (glb, o) {
o = o || {}; var from = this.n, s = this;
glb.parts.forEach(function (p) {
for (var i = 0; i < p.idx.length; i += 3) {
var q = [0, 1, 2].map(function (k) { var j = p.idx[i + k]; return [[-p.pos[j * 3], p.pos[j * 3 + 1], p.pos[j * 3 + 2]], p.nrm ? [-p.nrm[j * 3], p.nrm[j * 3 + 1], p.nrm[j * 3 + 2]] : 0, p.uv ? [p.uv[j * 2] * p.mat.t.width, p.uv[j * 2 + 1] * p.mat.t.height] : [0, 0]]; });
if (!q[0][1]) { var g = norm(cross(sub(q[2][0], q[0][0]), sub(q[1][0], q[0][0]))); q[0][1] = q[1][1] = q[2][1] = g; }
s.tri(p.mat, q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], q[0][2], q[1][2], q[2][2]);
}
});
this.place(from, o.x || 0, o.y || 0, o.z || 0, o.ry || 0, o.s || 1);
},
bake: function (lights, amb, occ, from) {
var d = this.v; occ = occ || [];
function hidden(p, l) {
var dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2];
for (var i = 0; i < occ.length; i++) {
var b = occ[i], t0 = 0.02, t1 = 0.98, ok = true;
for (var k = 0; k < 3; k++) {
var o = p[k], e = k ? (k > 1 ? dz : dy) : dx, lo = b[k * 2], hi = b[k * 2 + 1];
if (Math.abs(e) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } continue; }
var a = (lo - o) / e, c = (hi - o) / e; if (a > c) { var s = a; a = c; c = s; }
if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; }
}
if (ok) return true;
}
return false;
}
for (var i = from || 0; i < this.n; i++) {
var mt = this.m[(i / 3) | 0], o = i * ST, tn = mt.c || [1, 1, 1];
if (mt.lit) { d[o + 8] = tn[0]; d[o + 9] = tn[1]; d[o + 10] = tn[2]; continue; }
var n = [d[o + 3], d[o + 4], d[o + 5]], p = [d[o] + n[0] * 0.03, d[o + 1] + n[1] * 0.03, d[o + 2] + n[2] * 0.03];
var u = Math.max(0, -n[1]), w = Math.max(0, n[1]), r = amb.c[0] + amb.up[0] * u + amb.dn[0] * w, g = amb.c[1] + amb.up[1] * u + amb.dn[1] * w, b = amb.c[2] + amb.up[2] * u + amb.dn[2] * w;
for (var k = 0; k < lights.length; k++) {
var L = lights[k], q = lit(L, p, n);
if (q < 0.004) continue;
if (!L.no) { if (hidden(p, L.p)) continue; }
r += L.c[0] * q; g += L.c[1] * q; b += L.c[2] * q;
}
d[o + 8] = r * tn[0]; d[o + 9] = g * tn[1]; d[o + 10] = b * tn[2];
}
},
shade: function (from, at, lights, amb) {
var d = this.v, best = [];
lights.forEach(function (L) { var v = norm(sub(L.p, at)), q = lit(L, at, v) * (L.c[0] + L.c[1] + L.c[2]); if (q > 0.03) best.push([q, L]); });
best.sort(function (a, b) { return b[0] - a[0]; }); best = best.slice(0, 4).map(function (b) { return b[1]; });
for (var i = from; i < this.n; i++) {
var o = i * ST, mt = this.m[(i / 3) | 0], tn = mt.c;
if (mt.lit) { d[o + 8] = d[o + 9] = d[o + 10] = 1; continue; }
var nx = d[o + 3], ny = d[o + 4], nz = d[o + 5], u = ny < 0 ? -ny : 0, w = ny > 0 ? ny : 0;
var r = amb.c[0] + amb.up[0] * u + amb.dn[0] * w, g = amb.c[1] + amb.up[1] * u + amb.dn[1] * w, b = amb.c[2] + amb.up[2] * u + amb.dn[2] * w;
for (var k = 0; k < best.length; k++) {
var L = best[k], dx = L.p[0] - d[o], dy = L.p[1] - d[o + 1], dz = L.p[2] - d[o + 2], dd = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001, c = (nx * dx + ny * dy + nz * dz) / dd * 0.8 + 0.2, a = 1 - dd / L.r;
if (c < 0) continue; if (a < 0) continue;
if (L.down) { var cn = dy / dd; if (cn < 0.1) continue; a *= Math.min(1, (cn - 0.1) * 1.6); }
a = a * a * c; r += L.c[0] * a; g += L.c[1] * a; b += L.c[2] * a;
}
if (tn) { r *= tn[0]; g *= tn[1]; b *= tn[2]; }
d[o + 8] = r; d[o + 9] = g; d[o + 10] = b;
}
}
};
function lit(L, p, n) {
var dx = L.p[0] - p[0], dy = L.p[1] - p[1], dz = L.p[2] - p[2], dd = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001;
if (dd > L.r) return 0;
var c = (dx * n[0] + dy * n[1] + dz * n[2]) / dd; if (c < 0) return 0;
var a = 1 - dd / L.r; a *= a;
if (L.down) { var cn = dy / dd; if (cn < 0.1) return 0; a *= Math.min(1, (cn - 0.1) * 1.6); }
return a * c;
}
function parseGLB(ab, done, fail) {
try {
var dv = new DataView(ab), off = 12, js = null, bin = 0;
if (dv.getUint32(0, true) - 0x46546C67) throw new Error('not a glb file');
while (off < ab.byteLength) { var len = dv.getUint32(off, true), ty = dv.getUint32(off + 4, true); if (!(ty - 0x4E4F534A)) js = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, off + 8, len))); else if (!(ty - 0x004E4942)) bin = off + 8; off += 8 + len; }
var CN = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, SZ = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, RD = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
var acc = function (i) {
var a = js.accessors[i], bv = js.bufferViews[a.bufferView], n = CN[a.type], s = SZ[a.componentType], st = bv.byteStride || n * s, b = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), o = [];
var dn = a.normalized ? ({ 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 })[a.componentType] : 1;
for (var k = 0; k < a.count; k++) for (var c = 0; c < n; c++) o.push(dv[RD[a.componentType]](b + k * st + c * s, true) / dn);
return o;
};
var imgs = [], left = (js.images || []).length, parts = [];
var finish = function () {
var mats = (js.materials || [{}]).map(function (m) {
var pb = m.pbrMetallicRoughness || {}, f = pb.baseColorFactor || [1, 1, 1, 1], tx = pb.baseColorTexture, c = tx ? imgs[js.textures[tx.index].source] : null;
var g = [0, 1, 2].map(function (k) { return Math.pow(f[k], 1 / 2.2); }), al = String(m.alphaMode || '');
return { t: c || solid('rgb(' + g.map(function (v) { return Math.round(v * 255); }).join(',') + ')'), c: c ? g : 0, two: !!m.doubleSided, mode: al.indexOf('BLEND') > -1 ? 1 : 0, lit: !!(m.extensions ? m.extensions.KHR_materials_unlit : 0) };
});
var mul = function (a, b) { var o = []; for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o.push(s); } return o; };
var loc = function (n) {
if (n.matrix) return n.matrix;
var t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], x = q[0], y = q[1], z = q[2], w = q[3];
return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1];
};
var walk = function (i, M) {
var n = js.nodes[i], W = mul(M, loc(n));
if (n.mesh > -1) js.meshes[n.mesh].primitives.forEach(function (p) {
if (p.mode > -1) { if (p.mode - 4) return; }
var pos = acc(p.attributes.POSITION), nr = p.attributes.NORMAL > -1 ? acc(p.attributes.NORMAL) : null, uv = p.attributes.TEXCOORD_0 > -1 ? acc(p.attributes.TEXCOORD_0) : null, idx = [], k;
if (p.indices > -1) idx = acc(p.indices); else for (k = 0; k < pos.length / 3; k++) idx.push(k);
for (k = 0; k < pos.length; k += 3) {
var a = pos[k], b = pos[k + 1], c = pos[k + 2]; for (var r = 0; r < 3; r++) pos[k + r] = W[r] * a + W[4 + r] * b + W[8 + r] * c + W[12 + r];
if (nr) { a = nr[k]; b = nr[k + 1]; c = nr[k + 2]; var q = norm([W[0] * a + W[4] * b + W[8] * c, W[1] * a + W[5] * b + W[9] * c, W[2] * a + W[6] * b + W[10] * c]); nr[k] = q[0]; nr[k + 1] = q[1]; nr[k + 2] = q[2]; }
}
parts.push({ pos: pos, nrm: nr, uv: uv, idx: idx, mat: mats[p.material || 0] });
});
(n.children || []).forEach(function (c) { walk(c, W); });
};
js.scenes[js.scene || 0].nodes.forEach(function (i) { walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); });
done({ parts: parts });
};
if (!left) { finish(); return; }
js.images.forEach(function (im, i) {
var bv = js.bufferViews[im.bufferView], url = URL.createObjectURL(new Blob([new Uint8Array(ab, bin + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType })), el = new Image();
el.onload = function () { var c = document.createElement('canvas'); c.width = Math.min(256, pot(el.width)); c.height = Math.min(256, pot(el.height)); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); imgs[i] = c; URL.revokeObjectURL(url); left--; if (!left) { try { finish(); } catch (e) { fail(e); } } };
el.onerror = function () { fail(new Error('texture ' + i)); };
el.src = url;
});
} catch (e) { fail(e); }
}
function loadGLB(url, done, fail) {
fail = fail || function () {};
fetch(url).then(function (r) { if (!r.ok) throw new Error('missing ' + url); return r.arrayBuffer(); }).then(function (ab) { parseGLB(ab, done, fail); }).catch(fail);
}
function make(W, H) {
var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
var cx = cv.getContext('2d'), im = cx.createImageData(W, H), px = new Uint32Array(im.data.buffer), Z = new Float32Array(W * H), bpx = new Uint32Array(W * H), bZ = new Float32Array(W * H);
var cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, foc: 256 }, cy = 1, sy = 0, cp = 1, sp = 0, NEAR = 0.12, FOG = [0, 0, 0], F0 = 8, F1 = 60, B0 = 0, B1 = 0, B2 = W, B3 = H, CUT = 1e9, CAX = 0;
var C = new Float64Array(8 * 8), D = new Float64Array(8 * 8), S = new Float64Array(8 * 8);
function look(c) { cam = c; cy = Math.cos(c.yaw); sy = Math.sin(c.yaw); cp = Math.cos(c.pitch); sp = Math.sin(c.pitch); }
function project(p) {
var dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z, X = -dx * sy + dz * cy, f = dx * cy + dz * sy, z = f * cp - dy * sp;
return [W / 2 + X / z * cam.foc, H / 2 - (dy * cp + f * sp) / z * cam.foc, z];
}
function draw(M, pass) {
var d = M.v, n = M.n / 3, foc = cam.foc, mt = null, mode = 0, two = false, T = null, skip = false;
for (var t = 0; t < n; t++) {
switch (M.m[t]) { case mt: break; default: mt = M.m[t]; mode = mt.mode || 0; two = !!mt.two; T = null; skip = pass ? !mode : mode > 0; }
if (skip) continue;
if (CUT < 1e8) { var ct = t * 3 * ST + CAX; if (!(d[ct] < CUT)) if (!(d[ct + ST] < CUT)) if (!(d[ct + ST * 2] < CUT)) continue; }
var o = t * 3 * ST, near = 0, far = 0, L = 0, R = 0, k;
for (k = 0; k < 3; k++) {
var q = o + k * ST, dx = d[q] - cam.x, dy = d[q + 1] - cam.y, dz = d[q + 2] - cam.z, f = dx * cy + dz * sy, X = -dx * sy + dz * cy, z = f * cp - dy * sp, b = k * 8;
C[b] = X; C[b + 1] = dy * cp + f * sp; C[b + 2] = z;
if (z < NEAR) near++; if (X * foc < -z * W / 2) L++; if (X * foc > z * W / 2) R++;
}
if (near > 2 || L > 2 || R > 2) continue;
if (!near) {
var i0 = 1 / C[2], i1 = 1 / C[10], i2 = 1 / C[18], X0 = W / 2 + C[0] * i0 * foc, Y0 = H / 2 - C[1] * i0 * foc, X1 = W / 2 + C[8] * i1 * foc, Y1 = H / 2 - C[9] * i1 * foc, X2 = W / 2 + C[16] * i2 * foc, Y2 = H / 2 - C[17] * i2 * foc;
if (!two) if ((X1 - X0) * (Y2 - Y0) - (Y1 - Y0) * (X2 - X0) > 0) continue;
if (!(Math.min(B3, Math.ceil(Math.max(Y0, Y1, Y2) - 0.5)) > Math.max(B1, Math.ceil(Math.min(Y0, Y1, Y2) - 0.5)))) continue;
}
for (k = 0; k < 3; k++) {
q = o + k * ST; b = k * 8; z = C[b + 2]; C[b + 3] = d[q + 6]; C[b + 4] = d[q + 7];
var fg = z < F0 ? 1 : (z > F1 ? 0.35 : 1 - 0.65 * (z - F0) / (F1 - F0));
C[b + 5] = d[q + 8] * fg * 256; C[b + 6] = d[q + 9] * fg * 256; C[b + 7] = d[q + 10] * fg * 256;
}
var src = C, cnt = 3;
if (near) { cnt = clip(); src = D; if (cnt < 3) continue; }
for (k = 0; k < cnt; k++) {
var a = k * 8, iz = 1 / src[a + 2]; S[a] = W / 2 + src[a] * iz * foc; S[a + 1] = H / 2 - src[a + 1] * iz * foc; S[a + 2] = iz; S[a + 3] = src[a + 3] * iz; S[a + 4] = src[a + 4] * iz; S[a + 5] = src[a + 5]; S[a + 6] = src[a + 6]; S[a + 7] = src[a + 7];
}
if (!T) T = texture(mt.t);
for (k = 1; k < cnt - 1; k++) fill(0, k * 8, k * 8 + 8, T, mode, two, mt.a > 0 ? mt.a : 1, mt.bias || 0, mt.fine);
}
}
function clip() {
var m = 0;
for (var i = 0; i < 3; i++) {
var a = i * 8, b = ((i + 1) % 3) * 8, ia = C[a + 2] > NEAR, ib = C[b + 2] > NEAR, k;
if (ia) { for (k = 0; k < 8; k++) D[m * 8 + k] = C[a + k]; m++; }
if (ia ? !ib : ib) { var t = (NEAR - C[a + 2]) / (C[b + 2] - C[a + 2]); for (k = 0; k < 8; k++) D[m * 8 + k] = C[a + k] + (C[b + k] - C[a + k]) * t; m++; }
}
return m;
}
function fill(i0, i1, i2, T, mode, two, alpha, bias, fine) {
var x0 = S[i0], y0 = S[i0 + 1], x1 = S[i1], y1 = S[i1 + 1], x2 = S[i2], y2 = S[i2 + 1];
var ar = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
if (!two) { if (ar > 0) return; }
if (Math.abs(ar) < 1e-4) return;
var yt = Math.min(y0, y1, y2), yb = Math.max(y0, y1, y2), ys = Math.max(B1, Math.ceil(yt - 0.5)), ye = Math.min(B3, Math.ceil(yb - 0.5));
if (!(ye > ys)) return;
var ia = 1 / ar, ax = (y2 - y0) * ia, bx = (y1 - y0) * ia, ay = (x1 - x0) * ia, by = (x2 - x0) * ia;
var e1 = S[i1 + 2] - S[i0 + 2], e2 = S[i2 + 2] - S[i0 + 2], zx = e1 * ax - e2 * bx, zy = e2 * ay - e1 * by;
e1 = S[i1 + 3] - S[i0 + 3]; e2 = S[i2 + 3] - S[i0 + 3]; var ux = e1 * ax - e2 * bx, uy = e2 * ay - e1 * by;
e1 = S[i1 + 4] - S[i0 + 4]; e2 = S[i2 + 4] - S[i0 + 4]; var vx = e1 * ax - e2 * bx, vy = e2 * ay - e1 * by;
e1 = S[i1 + 5] - S[i0 + 5]; e2 = S[i2 + 5] - S[i0 + 5]; var rx = e1 * ax - e2 * bx, ry = e2 * ay - e1 * by;
e1 = S[i1 + 6] - S[i0 + 6]; e2 = S[i2 + 6] - S[i0 + 6]; var gx = e1 * ax - e2 * bx, gy = e2 * ay - e1 * by;
e1 = S[i1 + 7] - S[i0 + 7]; e2 = S[i2 + 7] - S[i0 + 7]; var lx = e1 * ax - e2 * bx, ly = e2 * ay - e1 * by;
var ua = S[i0 + 3] / S[i0 + 2], va = S[i0 + 4] / S[i0 + 2], ub = S[i1 + 3] / S[i1 + 2] - ua, vb = S[i1 + 4] / S[i1 + 2] - va, uc = S[i2 + 3] / S[i2 + 2] - ua, vc = S[i2 + 4] / S[i2 + 2] - va;
var ta = Math.abs(ub * vc - uc * vb) / Math.abs(ar), lv = 0; if (fine > 1) ta /= 25; if (fine ? fine > 1 : true) while (ta > 2.6 ? lv < T.lv.length - 1 : false) { ta /= 4; lv++; }
var tx = T.lv[lv], tw = T.w >> lv, mu = tw - 1, mv = (T.h >> lv) - 1, sc = 1 / (1 << lv), big = 65536;
for (var y = ys; y < ye; y++) {
var yc = y + 0.5, xl = 1e9, xr = -1e9, xx;
if ((y0 < yc) ? !(y1 < yc) : (y1 < yc)) { xx = x0 + (yc - y0) / (y1 - y0) * (x1 - x0); if (xx < xl) xl = xx; if (xx > xr) xr = xx; }
if ((y1 < yc) ? !(y2 < yc) : (y2 < yc)) { xx = x1 + (yc - y1) / (y2 - y1) * (x2 - x1); if (xx < xl) xl = xx; if (xx > xr) xr = xx; }
if ((y2 < yc) ? !(y0 < yc) : (y0 < yc)) { xx = x2 + (yc - y2) / (y0 - y2) * (x0 - x2); if (xx < xl) xl = xx; if (xx > xr) xr = xx; }
var xs = Math.ceil(xl - 0.5), xe = Math.ceil(xr - 0.5); if (xs < B0) xs = B0; if (xe > B2) xe = B2; if (!(xe > xs)) continue;
var fx = xs + 0.5 - x0, fy = yc - y0, iz = S[i0 + 2] + zx * fx + zy * fy, u = S[i0 + 3] + ux * fx + uy * fy, v = S[i0 + 4] + vx * fx + vy * fy;
var r = S[i0 + 5] + rx * fx + ry * fy, g = S[i0 + 6] + gx * fx + gy * fy, b = S[i0 + 7] + lx * fx + ly * fy;
for (var i = y * W + xs, e = y * W + xe; i < e; i++, iz += zx, u += ux, v += vx, r += rx, g += gx, b += lx) {
if (iz * (1 + bias) < Z[i]) continue;
if (fine) {
var fa = 0, fr = 0, fg2 = 0, fb = 0;
for (var n1 = -2; n1 < 3; n1++) for (var n2 = -2; n2 < 3; n2++) {
var h1 = n1 * 0.2, h2 = n2 * 0.2, q1 = sc / (iz + zx * h1 + zy * h2), tu = (u + ux * h1 + uy * h2) * q1, tv = (v + vx * h1 + vy * h2) * q1;
if (fine > 1) { tu += big; tv += big; } else if (tu < 0 || tv < 0 || tu > mu + 1 || tv > mv + 1) continue;
var c1 = tx[(tv & mv) * tw + (tu & mu)], a1 = c1 >>> 24; fa += a1; fr += (c1 & 255) * a1; fg2 += (c1 >> 8 & 255) * a1; fb += (c1 >> 16 & 255) * a1;
}
if (fa < 200) continue;
var p1 = px[i], w1 = fa / 6375 * alpha, r1 = p1 & 255, g1 = p1 >> 8 & 255, b1 = p1 >> 16 & 255;
r1 += (Math.min(255, fr / fa * r / 256) - r1) * w1; g1 += (Math.min(255, fg2 / fa * g / 256) - g1) * w1; b1 += (Math.min(255, fb / fa * b / 256) - b1) * w1;
px[i] = (0xff000000 | b1 << 16 | g1 << 8 | r1) >>> 0; if (w1 > 0.3) Z[i] = iz;
continue;
}
var q = sc / iz, c = tx[((v * q + big) & mv) * tw + ((u * q + big) & mu)], A = c >>> 24;
if (!mode) {
if (A < 128) continue;
Z[i] = iz;
var cr = (c & 255) * r >> 8, cg = (c >> 8 & 255) * g >> 8, cb = (c >> 16 & 255) * b >> 8;
px[i] = (0xff000000 | (cb > 255 ? 255 : cb) << 16 | (cg > 255 ? 255 : cg) << 8 | (cr > 255 ? 255 : cr)) >>> 0;
} else {
if (A < 3) continue;
var w = A / 255 * alpha, p = px[i], pr = p & 255, pg = p >> 8 & 255, pb = p >> 16 & 255, sr = (c & 255) * r / 256, sg = (c >> 8 & 255) * g / 256, sb = (c >> 16 & 255) * b / 256;
if (mode > 1) { pr += sr * w; pg += sg * w; pb += sb * w; } else { pr += (sr - pr) * w; pg += (sg - pg) * w; pb += (sb - pb) * w; }
px[i] = (0xff000000 | (pb > 255 ? 255 : pb) << 16 | (pg > 255 ? 255 : pg) << 8 | (pr > 255 ? 255 : pr)) >>> 0;
}
}
}
}
function glow(x, y, z, rad, c, a) {
var p = project([x, y, z]); if (p[2] < NEAR) return;
var r = rad / p[2] * cam.foc; if (r < 1) return; if (r > 120) r = 120;
var x0 = Math.max(0, Math.ceil(p[0] - r)), x1 = Math.min(W - 1, Math.floor(p[0] + r)), y0 = Math.max(0, Math.ceil(p[1] - r)), y1 = Math.min(H - 1, Math.floor(p[1] + r)), zz = 1 / Math.max(NEAR, p[2] - 0.12);
for (var j = y0; j <= y1; j++) for (var i = x0; i <= x1; i++) {
var k = j * W + i; if (Z[k] > zz) continue;
var dx = (i - p[0]) / r, dy = (j - p[1]) / r, d = 1 - dx * dx - dy * dy; if (d < 0) continue;
d = d * d * d * a; var q = px[k], cr = (q & 255) + c[0] * d, cg = (q >> 8 & 255) + c[1] * d, cb = (q >> 16 & 255) + c[2] * d;
px[k] = (0xff000000 | (cb > 255 ? 255 : cb) << 16 | (cg > 255 ? 255 : cg) << 8 | (cr > 255 ? 255 : cr)) >>> 0;
}
}
return {
W: W, H: H, canvas: cv, look: look, project: project, glow: glow,
mesh: function () { return new Mesh(); }, texture: texture, solid: solid, loadGLB: loadGLB, parseGLB: parseGLB,
fog: function (a, b) { F0 = a; F1 = b; },
background: function (M, c, sky) { look(c); if (sky) px.set(sky); else px.fill(0xff000000); Z.fill(0); draw(M, 0); draw(M, 1); bpx.set(px); bZ.set(Z); },
air: function (col, a, b, most, all) {
for (var i = 0; i < Z.length; i++) {
var z = Z[i]; if (!z) continue; if (z * a > 1) continue; if (!all) if (!(z > bZ[i])) continue;
var k = Math.min(most, (1 / z - a) / (b - a) * most), p = px[i], r0 = p & 255, g0 = p >> 8 & 255, b0 = p >> 16 & 255;
px[i] = (0xff000000 | (b0 + (col[2] - b0) * k) << 16 | (g0 + (col[1] - g0) * k) << 8 | (r0 + (col[0] - r0) * k)) >>> 0;
}
if (all) bpx.set(px);
},
wet: function (ys, k, soak) {   // soak(x, z): how much of the shine this spot keeps (grass and wood chips drink it)
var src = new Uint32Array(px), cx0 = cam.x, cy0 = cam.y, cz0 = cam.z;
function hash(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }
function pool(x, z) { var a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; }
for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) {
var id = j * W + i, z = Z[id]; if (!z) continue; var d = 1 / z; if (d > 45) continue;
var X = (i + 0.5 - W / 2) / cam.foc, Y = (H / 2 - j - 0.5) / cam.foc, f = cp + Y * sp, dy = Y * cp - sp, dx = f * cy - X * sy, dz = f * sy + X * cy, y = cy0 + dy * d; if (dy > -0.004) continue;
var on = false; for (var e = 0; e < ys.length; e++) if (Math.abs(y - ys[e]) < 0.03) on = true; if (!on) continue;
var gx = cx0 + dx * d, gz = cz0 + dz * d, len = Math.sqrt(dx * dx + dy * dy + dz * dz), gr = 1 + dy / len, w = pool(gx * 0.9, gz * 0.9) * 0.65 + pool(gx * 2.7 + 9, gz * 2.7) * 0.35; w = Math.max(0, Math.min(1, (w - 0.34) * 3));
var a = k * Math.min(0.62, 0.05 + 0.62 * gr * gr * gr) * (0.42 + 0.58 * w) * (soak ? soak(gx, gz, w) : 1), up = -dy + (hash(gx * 31, gz * 17) - 0.5) * 0.05 * len * (1.2 - w), st = d * 0.05 + 0.1, t = st, got = 0, lastS = -1;
for (var n = 0; n < 22; n++) {
var rx = gx + dx * t - cx0, ry = y + up * t - cy0, rz = gz + dz * t - cz0, fw = rx * cy + rz * sy, sd = -rx * sy + rz * cy, D = fw * cp - ry * sp; if (D < 0.1) break;
var qx = W / 2 + sd / D * cam.foc | 0, qy = H / 2 - (fw * sp + ry * cp) / D * cam.foc | 0; if (qx < 0 || qx > W - 1 || qy < 0 || qy > H - 1) break;
var qi = qy * W + qx, qz = Z[qi]; if (!qz) lastS = qi; else { var qd = 1 / qz; if (qd < D) { if (D - qd < 0.6 + t * 0.45) { got = src[qi]; break; } } }
t *= 1.32; if (t > 60) break;
}
if (!got) { if (lastS < 0) continue; got = src[lastS]; }
var p = src[id], r0 = p & 255, g0 = p >> 8 & 255, b0 = p >> 16 & 255; r0 += ((got & 255) - r0) * a; g0 += ((got >> 8 & 255) - g0) * a; b0 += ((got >> 16 & 255) - b0) * a; px[id] = (0xff000000 | b0 << 16 | g0 << 8 | r0) >>> 0;
}
bpx.set(px);
},
begin: function () { px.set(bpx); Z.set(bZ); },
keep: function () { return [new Uint32Array(bpx), new Float32Array(bZ)]; }, use: function (k) { bpx.set(k[0]); bZ.set(k[1]); },
draw: function (M) { draw(M, 0); }, drawClear: function (M) { draw(M, 1); },
end: function (g) { cx.putImageData(im, 0, 0); g.drawImage(cv, 0, 0); },
layer: function (M, c, b) { b = b || [0, 0, W, H]; look(c); px.fill(0, b[1] * W, b[3] * W); Z.fill(0, b[1] * W, b[3] * W); draw(M, 0); cx.putImageData(im, 0, 0, b[0], b[1], b[2] - b[0], b[3] - b[1]); return cv; },
pix: px,
only: function (b, cut, ax) { B0 = b[0]; B1 = b[1]; B2 = b[2]; B3 = b[3]; CUT = cut; CAX = ax || 0; },
plan: function (o, c) {
look(c); var q = [], b = [W, H, 0, 0];
for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) {
var X = (i + 0.5 - W / 2) / cam.foc, Y = (H / 2 - j - 0.5) / cam.foc, f = cp + Y * sp, dy = Y * cp - sp, dx = f * cy - X * sy, dz = f * sy + X * cy, into = o.ax ? dz : dx; if (into < 0.05) continue;
var t = (o.ax ? o.z - c.z : o.x - c.x) / into, y = (c.y + dy * t - o.y) / o.ry, z = (o.ax ? c.x + dx * t - o.x : c.z + dz * t - o.z) / o.rz, e = o.rect ? Math.max(Math.abs(y), Math.abs(z)) : y * y + z * z; if (e > 1 || t < 0) continue;
var k = W - 1 - i; q.push([j * W + i, j * W + k, 1.02 / t, e > 0.9 ? 0.92 : 0.7]); if (k < b[0]) b[0] = k; if (k + 1 > b[2]) b[2] = k + 1; if (j < b[1]) b[1] = j; if (j + 1 > b[3]) b[3] = j + 1;
}
return { q: q, box: b, cam: o.ax ? { x: c.x, y: c.y, z: 2 * o.z - c.z, yaw: -c.yaw, pitch: c.pitch, foc: c.foc } : { x: 2 * o.x - c.x, y: c.y, z: c.z, yaw: Math.PI - c.yaw, pitch: c.pitch, foc: c.foc } };
},
paste: function (pl, from) {
for (var n = 0; n < pl.q.length; n++) {
var a = pl.q[n]; if (Z[a[0]] > a[2]) continue;
var p = from[a[1]], k = a[3], r0 = p & 255, g0 = p >> 8 & 255, b0 = p >> 16 & 255, l0 = r0 * 0.34 + g0 * 0.5 + b0 * 0.16;
r0 = (l0 + (r0 - l0) * 0.7) * k + 3; g0 = (l0 + (g0 - l0) * 0.65) * k + 1; b0 = (l0 + (b0 - l0) * 0.5) * k;   // old glass: a little dimmer and grayer than the room, so it stays behind whoever is at the decks
px[a[0]] = (0xff000000 | (b0 > 255 ? 255 : b0) << 16 | (g0 > 255 ? 255 : g0) << 8 | (r0 > 255 ? 255 : r0)) >>> 0;
}
},
depth: function (x, y) { return 1 / (Z[(y | 0) * W + (x | 0)] || 1e-6); }
};
}
window.__vicPS1 = { make: make, solid: solid, sub: sub, add: add, dot: dot, cross: cross, norm: norm, lerp: lerp };
})();
(function () {
if (window.__vicWeather) return;
var URLS = ['KMDW', 'KORD'].map(function (s) { return 'https://api.weather.gov/stations/' + s + '/observations/latest'; }), KEY = 'vicStreetWx', FRESH = 20 * 60e3, OLD = 3 * 3600e3, busy = false, last = 0, cur = null;
function num(v) { return has(typeof v, 'num'); }
function has(s, k) { return s.indexOf(k) > -1; }
var MADE = {
clear: { sky: 'clear', c: 12 }, partly: { sky: 'partly', c: 12 }, overcast: { sky: 'overcast', c: 8 },
lightrain: { sky: 'overcast', fall: 'rain', amt: 1, wet: true, c: 9 }, rain: { sky: 'overcast', fall: 'rain', amt: 2, wet: true, c: 9 }, wet: { sky: 'partly', wet: true, c: 9 },
lightsnow: { sky: 'overcast', fall: 'snow', amt: 1, c: 1.5, wet: true }, snow: { sky: 'overcast', fall: 'snow', amt: 2, cover: true, c: -4 }, snowcover: { sky: 'clear', cover: true, c: -6 }, fog: { sky: 'overcast', fog: true, c: 5 }
};
function read(p, now) {
if (!p) return null; var at = Date.parse(p.timestamp); if (!(now - at < OLD)) return null;
var raw = ' ' + String(p.rawMessage || '').split(' RMK')[0] + ' ', txt = String(p.textDescription || '').toLowerCase(), tok = raw.split(/\s+/), t = p.temperature ? p.temperature.value : null, w = { sky: '', fall: '', amt: 0, fog: false, wet: false, cover: false, c: null, at: at };
if (num(t)) w.c = t; else tok.some(function (k) { var m = /^(M?)(\d\d)\/(M?\d\d)?$/.exec(k); if (!m) return false; w.c = Number(m[2]) * (m[1] ? -1 : 1); return true; });
var lay = (p.cloudLayers || []).map(function (l) { return String(l ? l.amount : ''); }); tok.forEach(function (k) { var m = /^(CLR|SKC|FEW|SCT|BKN|OVC|VV)(\d{3})?/.exec(k); if (m) lay.push(m[1]); });
if (lay.some(function (a) { return /OVC|BKN|VV/.test(a); })) w.sky = 'overcast'; else if (lay.some(function (a) { return /SCT|FEW/.test(a); })) w.sky = 'partly'; else if (lay.length) w.sky = 'clear';
if (!w.sky) w.sky = /overcast|mostly cloudy|rain|snow|drizzle|fog/.test(txt) ? 'overcast' : (/partly|few clouds|scattered/.test(txt) ? 'partly' : (/clear|fair|sunny/.test(txt) ? 'clear' : ''));
function falls(kind, amt) { if (w.fall.indexOf('snow') > -1) kind = 'snow'; w.fall = kind; w.amt = Math.max(w.amt, amt); }
tok.forEach(function (k) { var m = /^([-+]?)(?:SH|TS|FZ|BL|DR|MI|BC|PR)*((?:RA|DZ|SN|SG|PL|GS|GR|IC|UP)+)(?:BR|FG)?$/.exec(k); if (m) falls(/SN|SG|GS|PL/.test(m[2]) ? 'snow' : 'rain', m[1] ? (has(m[1], '+') ? 3 : 1) : (/DZ|IC|UP/.test(m[2]) ? 1 : 2)); if (/^(FZ|BC|PR|MI)?FG$/.test(k)) w.fog = true; });
(p.presentWeather || []).forEach(function (q) { if (!q) return; if (q.inVicinity) return; var k = String(q.weather || ''), i = String(q.intensity || ''), a = has(i, 'light') ? 1 : (has(i, 'heavy') ? 3 : 2); if (/snow|ice_pellets|snow_grains/.test(k)) falls('snow', a); else if (/rain|drizzle/.test(k)) falls('rain', a); });
if (!w.fall) { if (/snow/.test(txt)) falls('snow', /light/.test(txt) ? 1 : 2); else if (/rain|drizzle|thunderstorm/.test(txt)) if (!/vicinity/.test(txt)) falls('rain', /light|drizzle/.test(txt) ? 1 : 2); }
var v = p.visibility ? p.visibility.value : null; if (num(v)) { if (v < 1000) if (!w.fall) w.fog = true; }
if (!w.sky) return null; if (w.fall) w.sky = 'overcast';
return w;
}
function settle(w, was) {
var cold = w.c < 1, gap = was ? w.at - was.at : 1e12; w.snowAt = was ? was.snowAt || 0 : 0; w.rainAt = was ? was.rainAt || 0 : 0;
if (has(w.fall, 'snow')) { w.snowAt = w.at; w.cover = !num(w.c) ? false : w.c < 0.6; w.wet = !(w.c < -3); }
else if (was) if (was.cover) w.cover = !num(w.c) ? false : (cold ? gap < 3 * 864e5 : false);
if (has(w.fall, 'rain')) { w.rainAt = w.at; w.wet = true; w.cover = false; } else if (w.at - w.rainAt < 90 * 60e3) w.wet = true;
return w;
}
function made() { var o = window.__vicStreetWx; if (!o) return null; if (!has(typeof o, 'str')) return o; return MADE[o] || { off: true }; }
function load() { if (cur) return cur; try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) if (num(s.at)) if (has(typeof s.sky, 'str')) cur = s; } catch (e) {} return cur; }
function get(url, ok, no) {
var done = false, ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (done) return; done = true; if (ctl) ctl.abort(); no(); }, 6000);
function end(f, v) { if (done) return; done = true; clearTimeout(tm); f(v); }
try { fetch(url, ctl ? { signal: ctl.signal, credentials: 'omit' } : { credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { end(ok, j); }, function () { end(no); }); } catch (e) { end(no); }
}
window.__vicWeather = {
read: read, settle: settle, names: Object.keys(MADE),
now: function () { var o = made(); if (o) return o.off ? null : o; var s = load(); return s ? (Date.now() - s.at < OLD ? s : null) : null; },
refresh: function (then) {
if (made() || busy || Date.now() - last < FRESH || !window.fetch) return;
busy = true; last = Date.now(); var i = 0;
(function next() {
if (i > URLS.length - 1) { busy = false; last = Date.now() - FRESH + 5 * 60e3; return; }   // nobody answered: try again in five minutes
get(URLS[i++], function (j) { var w = null; try { w = read(j ? j.properties : null, Date.now()); } catch (e) {} if (!w) { next(); return; } busy = false; cur = settle(w, load()); try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) {} if (then) then(cur); }, next);
})();
}
};
})();
(function () {
if (window.__vicBodies) return;
var K = window.__vicPS1, add = K.add, sub = K.sub, dot = K.dot, cross = K.cross, norm = K.norm, lerp = K.lerp;
function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rng(s) { s = (s >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function sh(c, f) { var a = hx(c); return 'rgb(' + a.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')'; }
function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
function has(s, k) { return String(s || '').indexOf(k) > -1; }
var CLOTH = {};
function cloth(kind, col, col2) {
var key = kind + col + (col2 || ''); if (CLOTH[key]) return CLOTH[key];
var c = mk(64, 64), x = c.getContext('2d'), r = rng(key.length * 77 + key.charCodeAt(key.length - 1)), i;
R(x, col, 0, 0, 64, 64);
for (i = 0; i < 26; i++) { x.globalAlpha = 0.16 + r() * 0.16; var fx = r() * 64, fy = r() * 60; x.strokeStyle = r() < 0.55 ? sh(col, 0.5) : sh(col, 1.5); x.lineWidth = 1 + r() * 2; x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + (r() - 0.5) * 16, fy + 7, fx + (r() - 0.5) * 9, fy + 8 + r() * 16); x.stroke(); }
x.globalAlpha = 1;
for (i = 0; i < 64; i++) { var q = Math.abs(((i + 16) % 32) - 16) / 16; x.fillStyle = 'rgba(0,0,0,' + (0.24 * (1 - q)).toFixed(3) + ')'; x.fillRect(i, 0, 1, 64); }
if (has(kind, 'hem')) { R(x, sh(col, 0.72), 0, 58, 64, 1); for (i = 0; i < 64; i += 2) R(x, sh(col, 0.85), i, 59, 1, 5); }
if (has(kind, 'zip')) { R(x, sh(col, 0.5), 31, 0, 2, 64); R(x, '#a8a8a8', 32, 0, 1, 64); R(x, sh(col, 0.66), 20, 42, 8, 1); R(x, sh(col, 0.66), 37, 42, 8, 1); }
if (has(kind, 'pouch')) { R(x, sh(col, 0.62), 23, 41, 18, 1); R(x, sh(col, 0.62), 22, 42, 1, 13); R(x, sh(col, 0.62), 41, 42, 1, 13); R(x, '#d8d4c8', 29, 8, 1, 14); R(x, '#d8d4c8', 35, 8, 1, 12); }
if (has(kind, 'pocket')) { R(x, sh(col, 0.5), 24, 40, 16, 1); for (i = 0; i < 9; i++) { R(x, sh(col, 0.5), 24 - i * 0.6, 40 + i * 1.5, 1, 2); R(x, sh(col, 0.5), 39 + i * 0.6, 40 + i * 1.5, 1, 2); } R(x, sh(col, 1.35), 24, 41, 16, 1); }
if (has(kind, 'open')) { R(x, col2, 25, 0, 14, 64); R(x, sh(col2, 0.7), 25, 0, 1, 64); R(x, sh(col2, 0.7), 38, 0, 1, 64); R(x, sh(col, 0.6), 24, 0, 1, 64); R(x, sh(col, 0.6), 39, 0, 1, 64); }
if (has(kind, 'plaid')) { for (i = 0; i < 64; i += 8) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(i, 0, 3, 64); x.fillRect(0, i, 64, 3); x.fillStyle = 'rgba(255,240,210,0.22)'; x.fillRect(i + 5, 0, 1, 64); x.fillRect(0, i + 5, 64, 1); } }
if (has(kind, 'stripe')) for (i = 3; i < 64; i += 7) R(x, col2, 0, i, 64, 2);
if (has(kind, 'jersey')) { R(x, col2, 0, 60, 64, 2); R(x, col2, 28, 22, 3, 15); R(x, col2, 33, 22, 5, 2); R(x, col2, 33, 28, 5, 2); R(x, col2, 33, 35, 5, 2); R(x, col2, 36, 22, 2, 15); }
if (has(kind, 'denim')) { for (i = 0; i < 200; i++) { x.globalAlpha = 0.2; R(x, sh(col, 1.5), r() * 64, r() * 64, 1, 2); } x.globalAlpha = 0.3; R(x, sh(col, 1.7), 26, 10, 12, 26); x.globalAlpha = 1; R(x, sh(col, 0.6), 15, 0, 1, 64); R(x, sh(col, 0.6), 48, 0, 1, 64); }
if (has(kind, 'faded')) { for (i = 0; i < 15; i++) { var yy = 25 - Math.sin(i / 14 * 3.14) * 3; R(x, '#8f8f8c', 22 + i * 1.4, yy, 1, 2 + (i % 3)); } for (i = 0; i < 16; i++) R(x, i % 3 ? '#6d6d6b' : '#a3a39f', 27 + r() * 10, 32 + r() * 9, 1 + r() * 2, 1); }
if (has(kind, 'print')) {
x.fillStyle = '#d9d7cf'; x.beginPath(); x.ellipse(32, 30, 9, 15, 0.12, 0, 7); x.fill(); x.beginPath(); x.moveTo(23, 60); x.lineTo(26, 41); x.lineTo(38, 41); x.lineTo(43, 60); x.closePath(); x.fill();
x.fillStyle = col; x.beginPath(); x.ellipse(37, 32, 5, 11, 0.2, 0, 7); x.fill(); R(x, col, 26, 26, 5, 2); R(x, col, 27, 36, 9, 2);
for (i = 0; i < 90; i++) R(x, col, 21 + r() * 24, 14 + r() * 46, 1, 1 + r() * 3);
for (i = 0; i < 18; i++) R(x, '#d9d7cf', 21 + r() * 23, 11 + r() * 6, 2, 1);
}
if (has(kind, 'puffer')) { for (i = 0; i < 64; i++) { var qf = (i % 8) / 8; x.fillStyle = qf < 0.12 ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,' + (0.055 * Math.sin(qf * 3.14)).toFixed(3) + ')'; x.fillRect(0, i, 64, 1); } for (i = 0; i < 46; i++) { x.globalAlpha = 0.16; R(x, '#000000', r() * 64, Math.floor(r() * 8) * 8 + 1, 1, 3); } x.globalAlpha = 1; R(x, sh(col, 0.6), 31, 0, 2, 64); }
if (has(kind, 'under')) { R(x, col2, 24, 0, 16, 64); R(x, sh(col2, 0.8), 27, 1, 10, 2); R(x, sh(col, 0.45), 22, 0, 2, 64); R(x, sh(col, 0.45), 40, 0, 2, 64); R(x, '#9a9aa0', 24, 0, 1, 64); }
if (has(kind, 'camo')) { for (i = 0; i < 74; i++) { x.fillStyle = ['#3c3f2a', '#77704c', '#2a2b20', '#8f8862', '#54563a'][i % 5]; x.globalAlpha = 0.9; x.beginPath(); x.ellipse(r() * 64, r() * 64, 2 + r() * 5, 1.4 + r() * 3, r() * 3, 0, 7); x.fill(); } for (i = 0; i < 20; i++) R(x, '#20211a', r() * 64, r() * 64, 1, 2 + r() * 4); x.globalAlpha = 1; }
if (has(kind, 'bluemark')) { [[30, 27, 4], [29, 30, 6]].forEach(function (q, k) { for (i = 0; i < q[2]; i++) { R(x, '#4b86c8', q[0] + i, q[1] + (i * 2 + k) % 2, 1, 1); if ((i + k) % 2) R(x, '#4274ae', q[0] + i, q[1] + 1, 1, 1); } }); }
if (has(kind, 'paisley')) { for (i = 0; i < 64; i += 6) { R(x, '#dfe9d8', i, 3, 3, 1); R(x, '#dfe9d8', i + 3, 8, 1, 2); } for (i = 0; i < 46; i++) { x.strokeStyle = i % 3 ? '#cfe0c8' : '#0d3a20'; x.lineWidth = 1; x.beginPath(); x.arc(r() * 64, 12 + r() * 50, 1 + r() * 2, r() * 6, r() * 6 + 4); x.stroke(); } }
if (has(kind, 'beard')) for (i = 0; i < 64; i++) for (var bj = 0; bj < 64; bj += 4) R(x, r() < 0.12 + bj / 150 ? sh(col2, 0.7 + r() * 0.5) : sh(col, 0.6 + r() * 0.8), i, bj + (i % 3), 1, 5);
if (has(kind, 'floral')) for (i = 0; i < 34; i++) { var fx2 = r() * 64, fy2 = r() * 64; x.fillStyle = col2; x.beginPath(); x.arc(fx2, fy2, 2 + r() * 1.6, 0, 7); x.fill(); R(x, sh(col, 1.7), fx2, fy2, 1, 1); R(x, '#4f6a44', fx2 + 3, fy2 + 1, 2, 1); }
if (has(kind, 'raylo')) {
R(x, '#1d1d22', 0, 0, 64, 27); for (i = 0; i < 7; i++) { R(x, '#2e2e35', 4 + i * 9, 2, 1, 24); } R(x, sh(col, 0.55), 0, 27, 64, 1); R(x, sh(col, 1.18), 0, 28, 64, 1);
R(x, '#4d6da6', 23, 0, 18, 64); for (i = 1; i < 64; i += 4) R(x, i % 3 ? '#2f4a80' : '#7f9acb', 23, i, 18, 1); R(x, '#3b5890', 31, 0, 2, 64); for (i = 12; i < 64; i += 10) R(x, i % 4 ? '#d8d4cc' : '#b03038', 31, i, 2, 2);
[21, 41].forEach(function (z) { R(x, '#aab4e2', z - (z < 30 ? 1 : 0), 0, 3, 64); R(x, '#5c6796', z + (z < 30 ? 2 : -1), 0, 1, 64); });
}
if (has(kind, 'yoked')) { R(x, '#1d1d22', 0, 0, 64, 12); R(x, sh(col, 0.6), 0, 12, 64, 1); }
if (has(kind, 'vneck')) { x.fillStyle = col2; x.beginPath(); x.moveTo(26, 0); x.lineTo(38, 0); x.lineTo(32, 11); x.fill(); x.strokeStyle = sh(col, 1.7); x.lineWidth = 1; x.beginPath(); x.moveTo(26, 0); x.lineTo(32, 11); x.lineTo(38, 0); x.stroke(); }
if (has(kind, 'corduroy')) for (i = 0; i < 64; i += 3) R(x, sh(col, 0.72), i, 0, 1, 64);
if (has(kind, 'apron')) { R(x, col2, 18, 18, 28, 46); R(x, sh(col2, 0.75), 18, 18, 28, 1); R(x, col2, 24, 4, 2, 15); R(x, col2, 38, 4, 2, 15); R(x, sh(col2, 0.82), 23, 40, 18, 1); R(x, sh(col2, 0.82), 23, 40, 1, 12); R(x, sh(col2, 0.82), 41, 40, 1, 12); }
if (has(kind, 'heather')) { for (i = 0; i < 500; i++) { x.globalAlpha = 0.3; R(x, sh(col, 0.75 + r() * 0.5), r() * 64, r() * 64, 2, 1); } x.globalAlpha = 1; R(x, sh(col, 0.8), 26, 2, 12, 2); }
if (has(kind, 'block')) { R(x, col2, 0, 0, 64, 30); R(x, sh(col, 0.6), 0, 30, 64, 1); }
if (has(kind, 'script')) { x.strokeStyle = '#d9d7cf'; x.lineWidth = 2; x.beginPath(); for (i = 0; i < 40; i++) x.lineTo(16 + Math.sin(i * 1.15) * 5, 6 + i * 1.3); x.stroke(); }
if (has(kind, 'tank')) { x.fillStyle = col2; x.beginPath(); x.moveTo(8, 0); x.lineTo(24, 0); x.quadraticCurveTo(23, 14, 17, 21); x.lineTo(15, 21); x.quadraticCurveTo(9, 14, 8, 0); x.fill(); x.beginPath(); x.moveTo(40, 0); x.lineTo(56, 0); x.quadraticCurveTo(55, 14, 49, 21); x.lineTo(47, 21); x.quadraticCurveTo(41, 14, 40, 0); x.fill(); if (has(kind, 'word')) { x.fillStyle = '#e8e6e0'; x.font = 'bold 6px Arial'; x.textAlign = 'center'; x.fillText('SECURITY', 32, 25, 20); } }
if (has(kind, 'ink')) { for (i = 0; i < 46; i++) { x.globalAlpha = 0.35 + r() * 0.3; x.strokeStyle = i % 7 ? '#3a3a3c' : '#7a3a32'; x.lineWidth = 1 + r() * 2; x.beginPath(); x.arc(r() * 64, r() * 58, 2 + r() * 6, r() * 6, r() * 6 + 3); x.stroke(); } x.globalAlpha = 1; }
if (has(kind, 'three')) {
[32, 36, 40].forEach(function (z, k) { ['111', '..1', '.11', '..1', '111'].forEach(function (w, v) { for (var e = 0; e < 3; e++) if (w.charAt(e).indexOf('1') > -1) R(x, (e + v + k) % 4 ? '#d3e3f6' : '#7ea6da', z + e, 15 + v, 1, 1); }); });
for (i = 0; i < 10; i++) if (i % 5 - 4) R(x, i % 2 ? '#8fb2de' : '#c3d6ee', 32 + i, 21, 1, 2);
}
if (has(kind, 'angel')) {
R(x, sh(col, 0.55), 31, 0, 1, 64); R(x, sh(col, 1.2), 32, 0, 1, 64); R(x, '#d8d6d0', 28, 4, 1, 15); R(x, '#d8d6d0', 35, 4, 1, 12); R(x, '#a8c43a', 32, 7, 1, 3);
x.globalAlpha = 0.9; R(x, '#3c3b3d', 20, 24, 8, 32); R(x, '#5c5a5c', 21, 27, 3, 12); R(x, '#262527', 24, 34, 4, 16); R(x, '#77757a', 21, 42, 3, 2); x.globalAlpha = 1;
for (i = 0; i < 8; i++) R(x, i % 2 ? '#1d1c1e' : '#c9c5c0', 28 + i, 23, 1, 4);
R(x, sh(col, 0.62), 35, 42, 9, 1); R(x, sh(col, 0.62), 35, 42, 1, 6); R(x, sh(col, 0.62), 20, 42, 8, 1);
}
if (has(kind, 'redgrid')) {
for (i = 2; i < 64; i += 9) { R(x, i % 2 ? '#d8322a' : '#e87a70', i, 0, i % 4 < 2 ? 2 : 1, 64); R(x, '#f0b8b0', i + 3, 0, 1, 64); } for (i = 3; i < 64; i += 8) { R(x, '#dc3c32', 0, i, 64, i % 3 ? 2 : 1); R(x, '#f2c4bc', 0, i + 3, 64, 1); }
}
if (has(kind, 'krtee')) { R(x, '#f4f2ee', 0, 0, 64, 64); for (i = 0; i < 16; i++) R(x, '#dedad4', 18 + r() * 28, 32 + r() * 26, 1, 5); [['#c8262e', 26], ['#2a62b8', 30], ['#2c8a48', 34]].forEach(function (q) { R(x, q[0], q[1], 20, 3, 6); R(x, '#ffffff', q[1] + 1, 22, 1, 2); R(x, '#8a8680', q[1], 27, 3, 1); }); R(x, '#cfcbc4', 0, 61, 64, 1); }
CLOTH[key] = c; return c;
}
var LEGT = {};
function pocketLeg(side) {
if (LEGT[side]) return LEGT[side]; var w = 256, h = 512, c = mk(w, h), x = c.getContext('2d'), r = rng(320 + side), i, n, t, col = '#262931';
R(x, col, 0, 0, w, h); for (i = 0; i < 5200; i++) { x.globalAlpha = 0.3; R(x, r() < 0.5 ? '#3f434e' : '#15161b', r() * w, r() * h, 1 + r(), 2 + r() * 5); } x.globalAlpha = 1;
function fold(x0, y0, cx, cy, x1, y1, lw, dark) { [[dark ? '#0b0c10' : '#565b68', lw * 1.5, 0.16], [dark ? '#08090c' : '#5d6270', lw * 0.8, 0.22]].forEach(function (q) { x.globalAlpha = q[2]; x.strokeStyle = q[0]; x.lineWidth = q[1]; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }); x.globalAlpha = 1; }
for (i = 0; i < 9; i++) { var fx = 14 + i * 28 + r() * 10, fy = 20 + r() * 90, fl = 150 + r() * 150; fold(fx, fy, fx + 12 - r() * 24, fy + fl * 0.5, fx + (r() - 0.5) * 30, fy + fl, 8, true); fold(fx + 9, fy + 6, fx + 20 - r() * 20, fy + fl * 0.5, fx + 9 + (r() - 0.5) * 26, fy + fl, 6, false); }
for (i = 0; i < 7; i++) { var sy = 352 + i * 22, sx = r() * 200 - 30, sw = 90 + r() * 90; fold(sx, sy, sx + sw / 2, sy + 26 + r() * 14, sx + sw, sy - 4 + r() * 10, 9, true); fold(sx + 4, sy - 9, sx + sw / 2, sy + 14 + r() * 12, sx + sw, sy - 14 + r() * 10, 6, false); }
function X(a) { a = a * 2 + 18; return side > 0 ? 192 - a : 64 + a; }
function rail(k, v) { return k > 0 ? 8 + Math.sin(Math.pow(v, 0.85) * 3.14159) * 20 : -10 - Math.sin(v * 3.14159) * 9; }
var THREAD = '#8f6c33', SPOT = '#b48a45';
function sew(f, n) { x.strokeStyle = THREAD; x.lineWidth = 1.5; x.beginPath(); for (t = 0; t < n + 1; t++) { var p = f(t / n); if (t) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); } x.stroke(); x.setLineDash([2, 3]); x.strokeStyle = SPOT; x.lineWidth = 1; x.stroke(); x.setLineDash([]); }
for (n = 15; n > -1; n--) {
var v0 = 0.02 + n * 0.05, v1 = v0 + 0.2, a0 = rail(1, v0), a1 = rail(-1, v1), y0 = 12 + v0 * 476, y1 = 12 + v1 * 476, mx = X((a0 + a1) / 2 + 10), my = y1 - 3;
var q = function (o) { return function (u) { var k = 1 - u; return [k * k * X(a0) + 2 * k * u * mx + u * u * X(a1), k * k * (y0 + o) + 2 * k * u * (my + o) + u * u * (y1 + o)]; }; };
[[13, 'rgba(0,0,0,0.2)', 7], [6, 'rgba(0,0,0,0.36)', 4], [-9, 'rgba(120,128,146,0.12)', 8]].forEach(function (s) { x.strokeStyle = s[1]; x.lineWidth = s[2]; x.beginPath(); for (t = 0; t < 13; t++) { var p = q(s[0])(t / 12); if (t) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); } x.stroke(); });
sew(q(0), 12); sew(q(-5), 12);
}
[1, -1].forEach(function (k) { x.strokeStyle = 'rgba(0,0,0,0.42)'; x.lineWidth = 5; x.beginPath(); for (t = 0; t < 41; t++) x.lineTo(X(rail(k, t / 40) + 4 * k), 12 + t / 40 * 476); x.stroke(); [0, 2.6].forEach(function (o) { sew(function (u) { return [X(rail(k, u) + o * k), 12 + u * 476]; }, 40); }); });
for (n = 0; n < 16; n++) { v0 = 0.02 + n * 0.05; v1 = v0 + 0.2; [[rail(1, v0), 12 + v0 * 476], [rail(-1, v1), 12 + v1 * 476]].forEach(function (q) { x.fillStyle = '#0c0c10'; x.beginPath(); x.arc(X(q[0]) + 1, q[1] + 1.5, 3.6, 0, 7); x.fill(); x.fillStyle = '#aeb3ba'; x.beginPath(); x.arc(X(q[0]), q[1], 3, 0, 7); x.fill(); x.fillStyle = '#eef0f4'; x.fillRect(X(q[0]) - 2, q[1] - 2, 2, 2); }); }
LEGT[side] = c; return c;
}
var HEAD = [[-0.004, 0.026, 0.066, 0.0], [0.016, 0.043, 0.082, 0.03], [0.05, 0.057, 0.086, 0.062], [0.088, 0.069, 0.087, 0.08], [0.12, 0.0745, 0.083, 0.093], [0.142, 0.0765, 0.087, 0.098], [0.182, 0.073, 0.08, 0.097], [0.21, 0.053, 0.058, 0.074], [0.226, 0.02, 0.02, 0.03]], HH = 0.23;
function faceTex(o) {
var c = mk(128, 64), x = c.getContext('2d'), r = rng(o.seed || 5), S = o.skin, i;
function Y(m) { return 64 * (1 - m / HH); }
function E(col, a, cx, my, rx, ry) { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.ellipse(64 + cx, Y(my), rx, ry, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
R(x, S, 0, 0, 128, 64);
for (i = 0; i < 128; i++) { var q = Math.abs(i - 64) / 64; x.fillStyle = 'rgba(30,10,0,' + (Math.max(0, q - 0.22) * 0.5).toFixed(3) + ')'; x.fillRect(i, 0, 1, 64); }
E(sh(S, 1.13), 0.7, 0, 0.165, 13, 5); E(sh(S, 1.12), 0.6, -12, 0.085, 5, 4); E(sh(S, 1.12), 0.6, 12, 0.085, 5, 4);
E(sh(S, 0.7), 0.5, -17, 0.06, 5, 8); E(sh(S, 0.7), 0.5, 17, 0.06, 5, 8); E('#a0402a', 0.13, -12, 0.08, 5, 4); E('#a0402a', 0.13, 12, 0.08, 5, 4);
R(x, sh(S, 0.62), 40, Y(0.012), 48, 4);
var eyeY = Y(0.116), wide = o.wide || 9;
[-1, 1].forEach(function (s) {
E(sh(S, 0.62), 0.75, s * wide, 0.121, 6, 3.4);
R(x, '#e6ddd0', 64 + s * wide - 3, eyeY - 1, 6, 2); R(x, o.eyes || '#22140c', 64 + s * wide - 1, eyeY - 1, 3, 2);
R(x, '#1a0f0a', 64 + s * wide - 4 + (s > 0 ? 0 : 0), eyeY - 2, 8, 1); if (o.lash) { R(x, '#120a08', 64 + s * (wide + 4), eyeY - 3, 2, 1); R(x, '#120a08', 64 + s * wide - 4, eyeY - 2, 8, 1); }
if (o.tired) R(x, S, 64 + s * wide - 3, eyeY - 1, 6, 1);
R(x, o.brow || o.hair, 64 + s * wide - (s > 0 ? 4 : 5), Y(0.139), 9, o.brows || 2); R(x, o.brow || o.hair, 64 + s * (wide + 3) - 2, Y(0.139) + (o.kind ? 1 : -1), 4, 1);
});
E(sh(S, 0.68), 0.6, 0, 0.08, 5, 1.6); R(x, sh(S, 0.5), 60, Y(0.079), 2, 1); R(x, sh(S, 0.5), 66, Y(0.079), 2, 1); E(sh(S, 1.2), 0.5, 0, 0.105, 1.5, 6);
var my = Y(0.051), lp = o.lips || '#8e4a3c';
R(x, sh(lp, 0.95), 57, my - 1, 14, 1); R(x, sh(lp, 0.45), 56, my, 16, 1); R(x, sh(lp, 1.15), 58, my + 1, 12, 2); E(sh(S, 0.66), 0.55, 0, 0.034, 6, 1.4);
if (o.smile) { R(x, sh(lp, 0.45), 54, my - 1, 2, 1); R(x, sh(lp, 0.45), 72, my - 1, 2, 1); }
if (o.old) { x.globalAlpha = 0.34 * o.old; [0.166, 0.176].forEach(function (h2, k) { R(x, sh(S, 0.5), 53 + k * 2, Y(h2), 21 - k * 3, 1); }); [-1, 1].forEach(function (s) { for (var k = 0; k < 9; k++) R(x, sh(S, 0.42), 64 + s * (7 + k * 0.62), Y(0.086) + k * 1.25, 1, 2); R(x, sh(S, 0.45), 64 + s * wide - 4, eyeY + 3, 8, 1); R(x, sh(S, 0.5), 64 + s * (wide + 7), eyeY - 1, 3, 1); R(x, sh(S, 0.5), 64 + s * (wide + 7), eyeY + 1, 3, 1); }); x.globalAlpha = 1; }
if (o.freckle) for (i = 0; i < 26; i++) { x.globalAlpha = 0.4; R(x, sh(S, 0.66), 64 + (r() - 0.5) * 30, Y(0.075 + r() * 0.03), 1, 1); } x.globalAlpha = 1;
var fh = o.beard || o.hair;
if (o.stubble) { x.globalAlpha = o.stubble; for (i = 0; i < 260; i++) { var a = (r() - 0.5) * 60, b = r() * 0.062; if (b > 0.03 + Math.abs(a) * 0.002) if (Math.abs(a) < 10) continue; R(x, fh, 64 + a, Y(b), 1, 1); } x.globalAlpha = 1; }
if (o.stache) for (i = -9; i < 10; i++) { var w = Math.abs(i); x.globalAlpha = o.stache > 1 ? 0.95 : 0.72; if (w < 1 ? o.stache < 2 : false) continue; R(x, r() < 0.8 ? fh : sh(S, 0.6), 64 + i, my - 4 + w * 0.32 + (o.stache > 1 ? 0 : 1), 1, (o.stache > 1 ? 3 : 1.6)); }
x.globalAlpha = 1;
if (o.goatee) { for (i = -11; i < 12; i++) { var g = Math.abs(i), top = g > 8 ? my - 1 : my + 4 + (g < 3 ? 0 : 0.5); for (var yy = top; yy < Y(-0.004); yy++) if (r() < (o.goatee > 1 ? 0.96 : 0.82) * (g > 7 ? 0.7 : 1)) R(x, r() < 0.7 ? fh : sh(fh, o.old ? 0.72 : 1.5), 64 + i, yy, 1, 1); } }
if (o.jaw) { for (i = -34; i < 35; i++) { var jg = Math.abs(i); if (jg < 11) continue; for (var y2 = Y(0.016 + (jg - 10) * 0.0024); y2 < Y(0.004 + (jg - 10) * 0.0012); y2++) if (r() < 0.8) R(x, fh, 64 + i, y2, 1, 1); } }
if (o.full) for (i = -44; i < 45; i++) { var fg = Math.abs(i), ft = fg < 10 ? my + 5 : Y(0.047 + (fg - 10) * 0.0019); for (var y3 = ft; y3 < 64; y3++) if (r() < 0.93) R(x, r() < 0.8 ? sh(fh, 0.6 + r() * 0.7) : (o.full > 1 ? '#8d8a86' : sh(fh, 1.7)), 64 + i, y3, 1, 1); }
if (o.grin) { R(x, sh(lp, 0.4), 54, my - 2, 21, 5); R(x, '#efe8dc', 55, my - 1, 19, 3); R(x, sh(lp, 1.15), 57, my + 3, 15, 1); [-1, 1].forEach(function (s) { R(x, sh(S, 0.6), 64 + s * 13, my - 5, 1, 5); }); }
if (o.grin) [-1, 1].forEach(function (s) { var ex2 = 64 + s * wide; R(x, S, ex2 - 5, eyeY - 3, 11, 6); E(sh(S, 0.72), 0.7, s * wide, 0.121, 6, 3); for (i = -4; i < 5; i++) R(x, '#1a100c', ex2 + i, eyeY - 1 + i * i * 0.09, 1, 1.4); R(x, sh(S, 0.55), ex2 + s * 5, eyeY + 1, 2, 1); R(x, sh(S, 0.6), ex2 + s * 6, eyeY - 1, 2, 1); E(sh(S, 1.12), 0.6, s * 11, 0.09, 6, 3.6); E('#a84a34', 0.13, s * 12, 0.086, 7, 4); for (i = 0; i < 6; i++) R(x, sh(S, 0.62), 64 + s * (6 + i * 0.9), Y(0.088) + i * 1.1, 1, 2); });
if (o.specs) { x.strokeStyle = o.specs; x.lineWidth = 1; [-1, 1].forEach(function (s) { x.strokeRect(64 + s * wide - 5.5, eyeY - 3.5, 11, 7); }); R(x, o.specs, 62, eyeY - 2, 4, 1); [-1, 1].forEach(function (s) { R(x, o.specs, s > 0 ? 64 + wide + 5 : 64 - wide - 17, eyeY - 2, 12, 1); }); }
if (o.ring) { R(x, '#e8e8f0', 59, Y(0.083), 1, 2); }
if (o.shade) { x.fillStyle = 'rgba(0,0,0,' + o.shade + ')'; x.fillRect(0, 0, 128, 40); }
return c;
}
var LINES = {
fade: function (a) { return a < 0.27 ? 0.168 : (a < 0.33 ? 0.118 : (a < 0.45 ? 0.112 : 0.05)); },
short: function (a) { return a < 0.26 ? 0.166 : (a < 0.34 ? 0.112 : (a < 0.44 ? 0.108 : 0.035)); },
fringe: function (a) { return a < 0.24 ? 0.144 : (a < 0.33 ? 0.108 : (a < 0.42 ? 0.085 : 0.012)); },
curly: function (a) { return a < 0.27 ? 0.16 : (a < 0.35 ? 0.076 : (a < 0.46 ? 0.07 : 0.015)); },
curlymop: function (a) { return a < 0.24 ? 0.158 : (a < 0.33 ? 0.1 : (a < 0.45 ? 0.085 : 0.02)); },
curlymopback: function (a) { return a < 0.24 ? 0.158 : (a < 0.33 ? 0.1 : (a < 0.45 ? 0.08 : 0.0)); },
long: function (a) { return a < 0.07 ? 0.176 : (a < 0.27 ? 0.176 - (a - 0.07) * 0.16 : (a < 0.33 ? 0.09 : -0.01)); },
wavy: function (a) { return a < 0.1 ? 0.186 - a * 0.1 : (a < 0.27 ? 0.18 - (a - 0.1) * 0.42 : (a < 0.35 ? 0.05 : -0.01)); },
back: function (a) { return a < 0.26 ? 0.17 : (a < 0.4 ? 0.12 : 0.06); },
buzz: function (a) { return a < 0.26 ? 0.172 : (a < 0.34 ? 0.13 : (a < 0.45 ? 0.12 : 0.06)); },
gray: function (a) { return a < 0.3 ? 0.18 : (a < 0.36 ? 0.1 : (a < 0.45 ? 0.095 : 0.04)); },
shag: function (a) { return a < 0.27 ? 0.215 : (a < 0.46 ? 0.075 : -0.004); },
braids: function (a) { return a < 0.05 ? 0.186 : (a < 0.27 ? 0.176 - (a - 0.05) * 0.16 : (a < 0.35 ? 0.1 : 0.03)); },
pony: function (a) { return a < 0.25 ? 0.178 : (a < 0.4 ? 0.128 : 0.045); },
ponyup: function (a) { return a < 0.1 ? 0.2 : (a < 0.3 ? 0.2 - (a - 0.1) * 0.16 : (a < 0.42 ? 0.168 - (a - 0.3) * 0.45 : 0.085)); },
bob: function (a) { return a < 0.2 ? 0.15 : (a < 0.27 ? 0.12 : (a < 0.34 ? 0.05 : -0.01)); }
};
function hairTex(kind, col, seed) {
var c = mk(128, 64), x = c.getContext('2d'), r = rng(seed || 9), f = LINES[kind] || LINES.short, soft = has(kind, 'fade') ? 0.004 : (has(kind, 'fringe') ? 0.017 : (has(kind, 'curly') ? 0.016 : (has(kind, 'ponyup') ? 0.0015 : 0.006)));
for (var i = 0; i < 128; i++) {
var a = Math.abs(i - 63.5) / 64, low = f(a) + (r() - 0.5) * 2 * soft, bot = Math.min(64, 64 * (1 - low / HH)), t = 0.75 + r() * 0.5;
R(x, sh(col, t), i, 0, 1, bot);
for (var k = 0; k < 5; k++) { var hc = sh(col, t * (0.7 + r() * 0.9)), sy0 = r() * bot * 0.9, sl = Math.min(6, bot * 0.1) + (has(kind, 'curly') ? 0 : 5); R(x, hc, i, sy0, 1, has(kind, 'ponyup') ? Math.min(sl, bot - sy0) : sl); }
if (has(kind, 'curly')) for (k = 0; k < 7; k++) R(x, r() < 0.5 ? sh(col, 2.1) : sh(col, 0.4), i, r() * (bot - 2), 1, 2);
}
x.globalCompositeOperation = 'source-atop'; var g = x.createLinearGradient(0, 0, 0, 26); g.addColorStop(0, 'rgba(255,235,210,0.02)'); g.addColorStop(0.5, 'rgba(255,235,210,0.14)'); g.addColorStop(1, 'rgba(255,235,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 26);
return c;
}
function reach(a, target, l1, l2, pole) {
var d = sub(target, a), D = Math.sqrt(dot(d, d)) || 0.001, m = l1 + l2 - 0.004, u = norm(d);
if (D > m) { D = m; target = add(a, u, m); }
var q = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hgt = Math.sqrt(Math.max(0.0004, l1 * l1 - q * q)), p = norm(add(pole, u, -dot(pole, u)));
return [add(add(a, u, q), p, hgt), target];
}
function sn(v) { return Math.sin(v); }
var BEAT = 3.9;
function hash(s) { var v = Math.sin(s * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }
function hold(v, k) { return Math.max(-1, Math.min(1, v * k)); }   // moves, then stays a while
function idle(t, s) {
var a = hash(s), b = hash(s + 7), c = hash(s + 13);
return { b: sn(t * (1.2 + a * 0.7) + s) * (0.004 + b * 0.004), w: hold(sn(t * (0.16 + c * 0.16) + s), 3.5) * (0.012 + a * 0.02), l: hold(sn(t * (0.13 + b * 0.12) + s * 2) + sn(t * 0.071 + s) * 0.6, 1.4) * (0.22 + c * 0.45), n: hold(sn(t * 0.23 + s * 3) - 0.6, 3) > 0 ? 0.09 : 0, a: a, c: c };
}
function mix(a, b, k) {
if (!(k > 0.001)) return a; if (k > 0.999) return b;
var o = {}, n; [a, b].forEach(function (q) { q.er = q.er || [0.55, -0.35, -0.75]; q.el = q.el || [-0.55, -0.35, -0.75]; });
for (n in a) if (!(k > 0.5) ? true : a[n] > -99) o[n] = a[n];
for (n in b) { var u = a[n], v = b[n]; if (v.map) o[n] = u ? v.map(function (q, i) { return u[i] + (q - u[i]) * k; }) : v; else if (has(typeof v, 'number')) o[n] = (u || 0) + (v - (u || 0)) * k; else if (k > 0.5) o[n] = v; }
if (a.hide || b.hide) o.hide = k < 0.18 ? a.hide : (k > 0.82 ? b.hide : false);   // hands show as soon as they leave the pockets
return o;
}
function spell(t, s, every, part) { var pr = every * (0.75 + hash(s + 5) * 0.6), q = t / pr + hash(s + 11), c = Math.floor(q), f = (q - c) * pr, len = pr * part * (0.6 + hash(s + c * 3.7) * 0.8); return Math.max(0, Math.min(1, f / 0.7, (len - f) / 0.7)); }
var P = {
linger: function (t, s, y) { return mix(P[y.cold ? 'cold' : 'pockets'](t, s), P.phone(t, s), spell(t, s, 26, 0.42)); },
chat: function (t, s, y) {
var i = idle(t, s), a = hash(s + 2), g = sn(t * (1.5 + a) + s), g2 = sn(t * (2.6 + a) + s * 2), k = spell(t, s, 11, 0.5), l = spell(t, s + 40, 19, 0.16);
var sp2 = { pel: [i.w, 0.91, 0], side: -i.w, lean: 0.06 - l * 0.14, twist: g * 0.05, hr: [0.19 + g * 0.03, 1.13 + g2 * 0.06, 0.27 + g * 0.03], hl: [-0.2, 1.08 - g * 0.06 + a * 0.04, 0.27 + g2 * 0.03], fr: [0.14, 0.08, 0.05], fl: [-0.12, 0.08, -0.02], head: [0.05 + g2 * 0.05 + i.l * 0.2, 0.03 + g * 0.05 - l * 0.24, g2 * 0.04] };
var o = mix(a < 0.35 ? P.crossed(t, s) : P[y.cold ? 'cold' : 'pockets'](t, s), sp2, k); o.head = [o.head[0] * 0.6, o.head[1] + (1 - k) * Math.max(0, sn(t * 2.2 + s)) * 0.05 * spell(t, s + 9, 7, 0.4), o.head[2]]; return o;
},
lookout: function (t, s, y) { var o = P[y.cold ? 'cold' : 'pockets'](t, s), k = spell(t, s, 15, 0.3), c = { pel: [-0.06, 0.93, 0.02], side: -0.17, lean: 0.03, hr: o.hr, hl: o.hl, er: o.er, el: o.el, hide: true, fr: [0.12, 0.09, 0], fl: [-0.14, 0.09, 0.05], head: [(y.to || 0) * 0.8, -0.06, 0.12] }; return mix(o, c, k); },
barlean: function (t, s, y) { var i = idle(t, s), k = spell(t, s, 12, 0.3); return { pel: [i.w, 0.9, -0.14], lean: 0.2, side: 0.04, twist: 0.08, hr: [0.17, y.table + 0.04 + k * 0.17, 0.4 - k * 0.02], hl: [-0.17, y.table + 0.035, 0.38], er: [0.8, -0.5, -0.2], el: [-0.8, -0.5, -0.2], fr: [0.14, 0.08, 0.02], fl: [-0.1, 0.08, -0.16], head: [i.l * 1.3, 0.02, 0.04] }; },
stoolchat: function (t, s, y) { var o = P.stool(t, s, y), k = spell(t, s, 10, 0.5), g = sn(t * 1.9 + s), h = y.seat + 0.1; o.twist = (y.to || 0) * 0.4; o.lean = 0.12; o.hl = [-0.2 + g * 0.03 * k, y.table + 0.035 + k * (0.17 + g * 0.05), 0.36]; o.head = [(y.to || 0) * (0.55 + 0.2 * k), 0.03 + g * 0.05 * k, 0.04]; return o; },
served: function (t, s, y) {
var o = P.stool(t, s, y), g = y.got || 0, c = y.calm > -1 ? y.calm : 1, q = spell(t, s, 13, 0.24) * c * g, k = spell(t, s + 9, 12, 0.35) * (1 - q), w = [0.04, y.table + 0.035, 0.34], r = [0.16, y.table + 0.057, 0.44]; o.tilt = q * 0.55; o.lean = 0.24 - q * 0.12;
o.hr = [w[0] + (r[0] - w[0]) * g - 0.09 * q, w[1] + (r[1] - w[1]) * g + 0.3 * q, w[2] + (r[2] - w[2]) * g - 0.2 * q]; o.hl = [-0.17, y.table + 0.035 + k * 0.15, 0.4 - k * 0.04]; o.head = [(y.to || 0) * k * 0.8 + o.head[0] * 0.5, 0.05 - q * 0.12, 0.02]; o.cup = g > 0.5; return o;
},
leanbar: function (t, s, y) {
var o = P.barlean(t, s, y), g = y.got || 0, c = y.calm > -1 ? y.calm : 1, q = spell(t, s, 15, 0.22) * c * g, k = spell(t, s + 9, 12, 0.35) * (1 - q), w = [0.06, y.table + 0.035, 0.34], r = [0.16, y.table + 0.057, 0.44], h = s % 2 > 1 ? 1 : -1;
o.tilt = q * 0.55; o.lean = 0.22 - q * 0.16; o.side = h * 0.03; o.hr = [w[0] + (r[0] - w[0]) * g - 0.09 * q, w[1] + (r[1] - w[1]) * g + 0.34 * q, w[2] + (r[2] - w[2]) * g - 0.22 * q]; o.hl = [-0.16, y.table + 0.035 + k * 0.13, 0.38 - k * 0.04];
o.head = [(y.to || 0) * (0.35 + k * 0.6), 0.03 - q * 0.12 + sn(t * 2 + s) * 0.03 * k, 0.03 * h]; o.cup = g > 0.5; return o;
},
brolly: function (t, s) { var o = P.pockets(t, s), i = idle(t, s); o.hide = false; o.hr = [0.13, 1.22 + i.b, 0.2]; o.er = [0.7, -0.6, -0.4]; o.hl = [-0.2, 0.9, 0.06]; o.brolly = 1 + Math.floor(s) % 4; return o; },
bigpants: function (t, s, y) { var i = idle(t, s), k = spell(t, s, 17, 0.22), n = Math.max(0, sn(t * 3.9)) * 0.03; return { pel: [0.03 + i.w * 1.2, 0.905, 0], side: -0.05 - i.w, lean: -0.03 + k * 0.05, twist: 0.08, hr: [0.2, 1.06 + i.b, 0.27], hl: [-0.235, 0.86, 0.1], er: [0.8, -0.3, -0.5], el: [-0.9, 0, -0.5], fr: [0.19, 0.08, 0.09], fl: [-0.19, 0.08, -0.02], head: [i.l * 0.6 * (1 - k), 0.0 + k * 0.36 + n * (1 - k), 0.05], cup: true }; },
stoolwait: function (t, s, y) { var o = P.stool(t, s, y), k = spell(t, s, 14, 0.2); o.cup = false; o.hr = [0.05, y.table + 0.035, 0.36]; o.hl = [-0.07, y.table + 0.05 + k * 0.3, 0.38 - k * 0.2]; o.head[1] = -0.02 + k * 0.08; return o; },
doorway: function (t, s, y) {
var i = idle(t, s), l = y.lean || 0, k = y.talk || 0, g = sn(t * 7.5) * k; return { pel: [0.02 + i.w * 0.5, 0.905 + g * 0.004, -l * 0.08], lean: 0.02 + l * 0.32 + g * 0.012, side: 0.03, twist: (y.look || 0) * 0.25, hl: y.door || [-0.4, 1.12, 0.12], el: [-0.5, -0.8, -0.2], hr: [0.22 - k * 0.04, 0.86 + k * 0.3 + g * 0.02, 0.07 + k * 0.2], er: [0.8, -0.4, -0.5], fr: [0.13, 0.08, 0.05 + l * 0.12], fl: [-0.13, 0.08, -0.03 - l * 0.12], head: [(y.look || 0) * 0.75, 0.02 - k * 0.07 + g * 0.03, i.w] };
},
tend: function (t, s, y) {
var a = String(y.act || ''), k = y.k || 0, T = y.top || 1.09, i = idle(t, s), e = Math.sin(Math.min(1, k) * 3.1416), sm = k * k * (3 - 2 * k);
var o = { pel: [i.w, 0.905, 0], lean: 0.1, side: -i.w, twist: 0, hr: [0.17, T + 0.06, 0.32], hl: [-0.19, T + 0.035, 0.32], er: [0.8, -0.4, -0.4], el: [-0.8, -0.4, -0.4], fr: [0.13, 0.08, 0.02], fl: [-0.13, 0.08, 0], head: [i.l * 0.4, 0.16, 0] };
if (has(a, 'set')) { o.hl = [-0.14 + sm * 0.02, T - 0.16 + sm * 0.2, 0.2 + sm * 0.13]; o.head[1] = 0.25; }
if (has(a, 'rail')) { o.hr = [0.2 - sm * 0.05, T - 0.2 + sm * 0.4, 0.2 + sm * 0.13]; o.head = [-0.15, 0.27, 0]; o.hl = [-0.12, T + 0.04, 0.33]; }
if (has(a, 'reach')) { o.hr = [0.14, 1.12 + e * 0.42, 0.22 + e * 0.27]; o.lean = 0.04 + e * 0.05; o.head = [0.1, 0.1 - e * 0.22, 0]; o.hl = [-0.18, 1.0, 0.24]; }
if (has(a, 'pour')) { o.hr = [0.13, T + 0.22 + e * 0.03, 0.34]; o.hl = [-0.12, T + 0.04, 0.33]; o.head[1] = 0.27; o.lean = 0.12; }
if (has(a, 'tin')) { o.hr = [0.1, T + 0.2, 0.3]; o.hl = [-0.1, T + 0.04, 0.31]; o.head[1] = 0.26; }
if (has(a, 'shake')) { var q = sn(t * 15) * 0.045; o.hr = [0.16, 1.4 + q * 0.7, 0.27 + q]; o.hl = [0.02, 1.27 + q * 0.7, 0.33 + q]; o.er = [0.9, -0.3, -0.1]; o.el = [-0.7, -0.7, 0.1]; o.lean = -0.03; o.side = 0.05; o.head = [-0.3 + i.l * 0.5, 0.0, 0.07]; o.pel[1] -= Math.abs(q) * 0.2; }
if (has(a, 'serve')) { o.hl = [-0.12 + sm * 0.05, T + 0.05, 0.33 + sm * 0.24]; o.hr = [0.19, T + 0.035, 0.34]; o.lean = 0.12 + sm * 0.2; o.head = [0, 0.06 - sm * 0.1, 0.03]; }
if (has(a, 'polish')) { var w = t * 5.5; o.hl = [-0.05, 1.18, 0.28]; o.hr = [0.05 + sn(w) * 0.016, 1.26 + Math.cos(w) * 0.012, 0.29]; o.er = [0.9, -0.2, 0]; o.lean = 0.02; o.head = [i.l * 0.9, 0.2 - Math.abs(i.l) * 0.3, 0.05]; }
if (has(a, 'chat')) { var g = sn(t * 2.1 + s); o.hr = [0.18, T + 0.1 + g * 0.05 + 0.08, 0.32]; o.twist = (y.to || 0) * 0.5; o.head = [(y.to || 0) * 0.7, 0.0 + g * 0.05, 0.05]; o.lean = 0.08; }
if (has(a, 'wipe')) { o.hr = [0.16 + sn(t * 3.2) * 0.13, T + 0.03, 0.33 + Math.cos(t * 3.2) * 0.04]; o.lean = 0.2; o.head[1] = 0.22; }
var z = y.sm, kk = z ? (t - z.t > 0.6 ? 1 : Math.min(1, Math.max(0, t - z.t) * (has(a, 'shake') ? 22 : 11))) : 1; if (z) if (kk < 1) o = mix(z.o, o, kk); y.sm = { t: t, o: o };
return o;
},
caja: function (t, s, y) {
var T = y.top, i = idle(t, s), n = y.nk = (y.nk || 0) + ((y.near || 0) - (y.nk || 0)) * 0.12, w = (y.busy ? 1 : 0) * (1 - (y.give || 0)), k = spell(t, s, n > 0.5 ? 15 : 9, n > 0.5 ? 0.3 : 0.7) * w, q = Math.max(0, sn(t * 6.3)) * 0.035 * k, g = spell(t, s + 9, 14, 0.3) * n * (1 - k), v = y.give || 0;
return { pel: [i.w * 0.6, 0.9, 0], lean: 0.12 + k * 0.08 + v * 0.12, side: -i.w * 0.5, twist: -0.12 * k + 0.1 * v, hl: [-0.17 - k * 0.13, T + 0.035 + k * 0.2 - q, 0.34 + k * 0.13 + q * 0.6], hr: [0.18 + v * 0.1 + g * 0.07, T + 0.035 + v * 0.07 + g * (0.12 + sn(t * 2.4) * 0.025), 0.34 + v * 0.12 + g * 0.05], er: [0.8, -0.4, -0.4], el: [-0.8, -0.4, -0.4], fr: [0.12, 0.08, 0.02], fl: [-0.12, 0.08, -0.02], head: [-0.34 * k + (1 - n) * (1 - k) * i.l * 0.7, 0.2 * k - n * (1 - k) * 0.06 + (1 - n) * 0.08 + v * 0.1, 0.03 + n * (1 - k) * 0.04] };
},
plancha: function (t, s, y) {
var T = y.top, i = idle(t, s), sp1 = y.rush ? 1.5 : 1, a = t * 1.9 * sp1, k = hold(sn(t * 0.33 + s), 2.5) * 0.5 + 0.5, u = spell(t, s, y.rush ? 21 : 13, 0.24), f = Math.max(0, sn(t * 0.8 * sp1 + 1) - 0.72) * 3.4;
return { pel: [i.w, 0.905, 0], lean: 0.2 - u * 0.1, side: -i.w, twist: sn(a) * 0.05, hr: [0.1 + k * 0.14 + sn(a) * 0.035, T + 0.17 + f * 0.05, 0.36 + sn(a * 2) * 0.03], hl: [-0.2 + sn(a * 0.5) * 0.05, T + 0.06 + Math.max(0, sn(a * 0.5 + 2)) * 0.07, 0.4], er: [0.85, -0.35, -0.35], el: [-0.8, -0.4, -0.4], fr: [0.14, 0.08, 0.03], fl: [-0.14, 0.08, -0.02], head: [i.l * u * 0.8 + 0.08 * (1 - u), 0.3 - u * 0.36, 0], cup: true };
},
stand: function (t, s) { var i = idle(t, s); return { pel: [0.03 + i.w, 0.915, 0], side: -0.05, lean: 0.02, twist: 0.05, hr: [0.245 + i.w, 0.83, 0.06], hl: [-0.21, 0.88, 0.1], fr: [0.1, 0.08, -0.02], fl: [-0.15, 0.08, 0.1], head: [i.l * 0.6, 0.06, 0.04] }; },
pockets: function (t, s) { var i = idle(t, s); return { pel: [-0.03 + i.w, 0.91, -0.02], side: 0.05, lean: -0.05, twist: -0.06, hr: [0.185, 0.875, 0.09], hl: [-0.2, 0.875, 0.08], er: [0.8, 0, -0.7], el: [-0.8, 0, -0.7], hide: true, fr: [0.17, 0.08, 0.1], fl: [-0.09, 0.08, -0.03], head: [i.l * 0.7, -0.02, -0.05] }; },
drink: function (t, s) { var i = idle(t, s), k = Math.max(0, Math.min(1, sn(t * 0.31 + s * 1.7) * 3 - 2)); return { pel: [0.03 + i.w, 0.915, 0], side: -0.05, lean: -0.02 - k * 0.04, twist: 0.08, hr: [0.17 - k * 0.12, 1.1 + k * 0.32, 0.29 - k * 0.09], hl: [-0.2, 0.875, 0.08], el: [-0.8, 0, -0.7], fr: [0.1, 0.08, -0.03], fl: [-0.16, 0.08, 0.08], head: [i.l * 0.6 * (1 - k), 0.04 - k * 0.14, 0.03], tilt: k * 0.55, cup: true }; },
talk: function (t, s) { var i = idle(t, s), g = sn(t * 1.7 + s) * 0.5 + sn(t * 2.9 + s) * 0.3; return { pel: [-0.03 + i.w, 0.91, 0], side: 0.05, lean: 0.05, twist: -0.12, hl: [-0.2 - g * 0.03, 1.12 + g * 0.07, 0.3], hr: [0.17, 1.03, 0.26], fr: [0.17, 0.08, 0.07], fl: [-0.09, 0.08, -0.03], head: [0.2 + i.l * 0.4, 0.03 + g * 0.05, 0.05], cup: true }; },
crossed: function (t, s) { var i = idle(t, s); return { pel: [i.w, 0.915, 0], lean: -0.03, hr: [-0.06, 1.17 + i.b, 0.17], hl: [0.06, 1.12 + i.b, 0.21], er: [0.9, -0.7, 0.1], el: [-0.9, -0.7, 0.1], fr: [0.16, 0.08, 0.04], fl: [-0.16, 0.08, 0.02], head: [i.l * 0.8, 0.03, 0] }; },
walkrain: function (t, s) { var o = P.walk(t, s), i = idle(t, s), h = sn(t * 12.08) * 0.008; o.hr = [0.13, 1.22 + i.b + h, 0.2]; o.er = [0.7, -0.6, -0.4]; o.brolly = 1 + Math.floor(s) % 4; o.head = [0, 0.03, 0]; return o; },
walk: function (t, s) { var a = t * 6.04 + s, q = sn(a), c = Math.cos(a); return { pel: [0.01 * q, 0.905 + 0.014 * sn(a * 2 + 1.2), 0], lean: 0.05, twist: 0.1 * q, hr: [0.225, 0.86 + 0.03 * Math.abs(q), 0.05 - 0.2 * q], hl: [-0.225, 0.86 + 0.03 * Math.abs(q), 0.05 + 0.2 * q], er: [0.3, 0, -1], el: [-0.3, 0, -1], fr: [0.085, 0.08 + 0.1 * Math.max(0, c), 0.31 * q], fl: [-0.085, 0.08 + 0.1 * Math.max(0, -c), -0.31 * q], head: [0.12 * sn(t * 0.4 + s), 0.05, 0] }; },
run: function (t, s) { var a = t * 8.17 + s, q = sn(a), c = Math.cos(a), u = Math.max(0, -c), v = Math.max(0, c); return { pel: [0, 0.885 + 0.03 * Math.abs(c), 0], lean: 0.14, twist: 0.16 * q, hr: [0.2, 1.08 + 0.05 * -q, 0.13 - 0.2 * q], hl: [-0.2, 1.08 + 0.05 * q, 0.13 + 0.2 * q], er: [0.4, -0.2, -1], el: [-0.4, -0.2, -1], fr: [0.07, 0.09 + 0.3 * u * (q < 0 ? 1 : 0.55), 0.36 * q - 0.1 * u], fl: [-0.07, 0.09 + 0.3 * v * (q > 0 ? 1 : 0.55), -0.36 * q - 0.1 * v], head: [0, -0.02, 0] }; },
pullup: function (t, s, y) { var k = y.k || 0, u = 0.43 * k, w = sn(t * 1.3 + s) * 0.012; return { pel: [w, 0.86 + u, -0.05 - k * 0.05], lean: 0.02 - k * 0.1, shrug: 0.02 * (1 - k), hr: [0.27, 1.985, 0.06], hl: [-0.27, 1.985, 0.06], er: [0.7, -0.6, -0.1], el: [-0.7, -0.6, -0.1], fr: [0.05, 0.1 + u, -0.16 + w], fl: [-0.04, 0.15 + u, -0.26 + w], head: [0, -0.1 - k * 0.12, 0] }; },
guard: function (t, s) { var i = idle(t, s); return { pel: [i.w * 0.6, 0.905, -0.01], lean: -0.05, side: -i.w * 0.6, hr: [0.035, 0.86 + i.b, 0.235], hl: [-0.03, 0.835 + i.b, 0.255], er: [0.9, 0, -0.25], el: [-0.9, 0, -0.25], fr: [0.19, 0.08, 0.05], fl: [-0.19, 0.08, 0.02], head: [i.l * 1.3, 0.02, 0] }; },
cane: function (t, s) {
var i = idle(t, s), g = Math.max(0, hold(sn(t * 0.42 + s) - 0.35, 4)), wv = sn(t * 5.2) * 0.035 * g;
return { pel: [-0.02 + i.w * 0.5, 0.942, -0.045], lean: 0.27, side: 0.07, twist: 0.1, hunch: 0.05, hl: [-0.1, 0.93, 0.36], el: [-0.75, -0.2, -0.6], hr: [0.21 - 0.12 * g, 0.86 + g * 0.27, 0.13 + g * 0.2 + wv], er: [0.8, -0.3, -0.6], fr: [0.13, 0.08, -0.04], fl: [-0.115, 0.08, 0.05], head: [0.1 + i.l * 0.45, -0.16 + i.n * 0.6 + g * sn(t * 2.6) * 0.03, 0.1], cane: true };
},
smoke: function (t, s, y) { var i = idle(t, s), k = y.lit ? Math.max(0, Math.min(1, sn(t * 0.42 + s) * 2.6 - 1.2)) : 0; return { pel: [-0.045 + i.w, 0.905, 0], side: 0.08, lean: -0.04, twist: -0.1, hr: [0.15 - k * 0.1, 1.08 + k * 0.34, 0.25 - k * 0.07], er: [0.45, -0.8, -0.2], hl: [0.075, 1.02 + i.b, 0.17], el: [-0.9, -0.3, 0], fr: [0.16, 0.08, 0.1], fl: [-0.07, 0.08, -0.03], head: [i.l * 0.8 * (1 - k) + 0.1, 0.03 - k * 0.1, 0.07], cig: true }; },
cold: function (t, s) { var i = idle(t, s), b = Math.max(0, sn(t * 0.3 + s * 2)) * Math.abs(sn(t * 4.4 + s)) * 0.016; return { pel: [i.w, 0.905 + b, -0.01], lean: 0.09, side: -i.w, shrug: 0.024, hr: [0.19, 0.95, 0.12], hl: [-0.19, 0.95, 0.12], er: [0.9, 0, -0.5], el: [-0.9, 0, -0.5], hide: true, fr: [0.08, 0.08, 0.03], fl: [-0.1, 0.08, -0.02], head: [i.l, 0.16, i.w * 2] }; },
hug: function (t, s) { var i = idle(t, s); return { pel: [0.03 + i.w, 0.905, 0], lean: 0.06, side: -0.05, shrug: 0.018, hr: [-0.09, 1.2 + i.b, 0.17], hl: [0.1, 1.09 + i.b, 0.18], er: [0.6, -0.9, 0.1], el: [-0.6, -0.9, 0.1], fr: [0.06, 0.08, 0.06], fl: [-0.11, 0.08, -0.02], head: [i.l * 0.9, 0.1 + i.n, -0.06] }; },
peek: function (t, s) { var i = idle(t, s), k = Math.max(0, hold(sn(t * 0.35 + s), 2)); return { pel: [-0.05 * k, 0.91, 0], side: -0.05 - k * 0.2, lean: 0.03, hr: [0.19, 0.9, 0.1], hl: [-0.19, 0.9, 0.1], er: [0.9, 0, -0.5], el: [-0.9, 0, -0.5], hide: true, fr: [0.12, 0.08, 0], fl: [-0.14, 0.08, 0.06], head: [-0.25 * k + i.l * (1 - k), 0, 0.16 * k] }; },
wall: function (t, s) { var i = idle(t, s); return { pel: [0.02, 0.88, 0.02], lean: -0.17, side: 0.03, hr: [0.17, 0.9, 0.1], hl: [-0.17, 0.9, 0.09], er: [0.9, 0, -0.4], el: [-0.9, 0, -0.4], hide: true, fr: [0.09, 0.08, 0.22], fl: [-0.09, 0.32, -0.1], head: [i.l, 0.14 + i.n, 0.04] }; },
vend: function (t, s) { var i = idle(t, s), g = Math.max(0, hold(sn(t * 0.37 + s) - 0.55, 5)); return { pel: [-0.03 + i.w, 0.9, 0], side: 0.05, lean: 0.03, twist: 0.14, hl: [-0.36, 0.99, 0.12], el: [-0.5, -0.3, -0.9], hr: [0.21 + g * 0.03, 0.87 + g * 0.42, 0.1 + g * 0.2 + sn(t * 7) * 0.02 * g], er: [0.7, -0.6, -0.3], fr: [0.15, 0.08, 0.07], fl: [-0.1, 0.08, -0.02], head: [0.1 + i.l, 0.02 + i.n, 0.04] }; },
phone: function (t, s) { var i = idle(t, s); return { pel: [0.03 + i.w, 0.91, 0], side: -0.05, lean: 0.03, hr: [0.07, 1.15, 0.29], hl: [-0.21, 0.88, 0.07], fr: [0.1, 0.08, -0.03], fl: [-0.15, 0.08, 0.1], head: [0.08, 0.38, 0.02], phone: true }; },
dance: function (t, s) { var a = hash(s), q = t * BEAT / 2 + (a - 0.5) * 0.7, b = Math.abs(sn(q)) * (0.02 + a * 0.02), c = sn(q), m = 0.6 + hash(s + 3) * 0.6; return { pel: [c * 0.05 * m, 0.9 - b, 0], side: -c * 0.1 * m, lean: 0.03 + a * 0.06, twist: sn(q + 0.6) * 0.2 * m, hr: [0.24 + c * 0.03, 1.04 + a * 0.08 + sn(q + 1) * 0.06, 0.25], hl: [-0.24 + c * 0.03, 1.0 + a * 0.08 - sn(q + 1) * 0.06, 0.24], fr: [0.14, 0.08 + Math.max(0, c) * 0.03, 0.02], fl: [-0.14, 0.08 + Math.max(0, -c) * 0.03, 0.05], head: [c * 0.12 + idle(t, s).l * 0.5, 0.05 + b * 3, c * 0.08] }; },
twostep: function (t, s) { var a = hash(s), q = t * BEAT / 2 + (a - 0.5) * 0.6, c = hold(sn(q), 1.5), k = Math.abs(Math.cos(q)); return { pel: [c * 0.09, 0.895 - (1 - k) * 0.014, 0], side: c * 0.07, lean: 0.06, twist: -c * 0.14, hr: [0.2 + c * 0.05, 1.0 + k * 0.05, 0.23 - c * 0.06], hl: [-0.2 + c * 0.05, 1.0 + k * 0.05, 0.23 + c * 0.06], fr: [0.12 + Math.max(0, c) * 0.13, 0.08 + (c > 0 ? 0 : k * 0.03), 0], fl: [-0.12 + Math.min(0, c) * 0.13, 0.08 + (c < 0 ? 0 : k * 0.03), 0.02], head: [idle(t, s).l * 0.7, 0.05 + k * 0.05, c * 0.06] }; },
nod: function (t, s) { var a = hash(s), q = t * BEAT + a, n = 0.5 + 0.5 * sn(q), i = idle(t, s); return { pel: [0.03 + i.w, 0.91 - n * 0.012, 0], side: -0.05, lean: 0.02 + n * 0.02, hr: [0.185, 0.875, 0.09], hl: [-0.19, 0.875, 0.08], er: [0.8, 0, -0.7], el: [-0.8, 0, -0.7], hide: true, fr: [0.09, 0.08, -0.02], fl: [-0.15, 0.08, 0.1], head: [i.l * 0.5, 0.02 + n * 0.13, 0.04] }; },
danceup: function (t, s) { var o = P.dance(t, s), k = Math.max(0, hold(sn(t * 0.33 + s) + 0.35, 3)); o.hr = [0.2, 1.12 + k * 0.52 + sn(t * BEAT + s) * 0.04, 0.24]; o.cup = true; return o; },
handup: function (t, s) { var o = P.dance(t, s); o.hl = [-0.3 + sn(t * BEAT / 2) * 0.04, 1.66 + sn(t * BEAT / 2 + 1) * 0.03, 0.16]; o.el = [-0.9, -0.5, 0.1]; o.head[1] = -0.1; return o; },
sway: function (t, s) { var o = P.dance(t * 0.5, s); o.hr = [0.16, 1.1, 0.28]; o.hl = [-0.21, 0.88, 0.07]; o.cup = true; return o; },
sit: function (t, s, y) { var i = idle(t, s), h = y.seat + 0.1; return { pel: [0, h, -0.02], lean: -0.1, side: i.w, twist: 0.06, hr: [0.14, h + 0.09, 0.3], hl: [-0.12, h + 0.09, 0.27], fr: [0.13, y.foot || 0.08, 0.42], fl: [-0.14, y.foot || 0.08, 0.36], knee: 1, head: [i.l, 0.02, 0.03] }; },
sittable: function (t, s, y) { var i = idle(t, s), h = y.seat + 0.1, q = Math.max(0, Math.min(1, sn(t * 0.27 + s) * 3 - 2)); return { pel: [0, h, 0], lean: 0.2 - q * 0.1, side: i.w, twist: -0.05, tilt: q * 0.55, hr: [0.17 - q * 0.1, y.table + 0.06 + q * 0.33, 0.42 - q * 0.17], hl: [-0.13, y.table + 0.035, 0.36], er: [0.7, -0.6, -0.2], el: [-0.7, -0.6, -0.2], fr: [0.13, 0.08, 0.33], fl: [-0.13, 0.08, 0.42], knee: 1, head: [i.l * 0.9, 0.02 - q * 0.12, 0.04], cup: true }; },
sitback: function (t, s, y) { var i = idle(t, s), h = y.seat + 0.1; return { pel: [0, h, 0.04], lean: -0.22, side: 0.06, twist: 0.1, hr: [0.17, h + 0.1, 0.3], hl: [-0.42, y.seat + 0.42, -0.06], el: [-0.5, 0.2, -0.8], fr: [0.2, 0.08, 0.5], fl: [-0.18, 0.08, 0.4], knee: 1, head: [i.l + 0.1, 0.05, -0.04] }; },
sittalk: function (t, s, y) { var o = P.sittable(t, s, y), g = sn(t * 1.9 + s) * 0.5 + sn(t * 3.1 + s) * 0.3; o.hl = [-0.2, y.table + 0.2 + g * 0.05, 0.36]; o.head = [0.25 + g * 0.05, 0.02 + g * 0.04, 0.05]; return o; },
stool: function (t, s, y) { var i = idle(t, s), h = y.seat + 0.1, q = spell(t, s, 17, 0.2); return { pel: [0, h, 0], lean: 0.24 - q * 0.12, side: i.w, tilt: q * 0.55, hr: [0.16 - q * 0.09, y.table + 0.06 + q * 0.3, 0.44 - q * 0.2], hl: [-0.15, y.table + 0.035, 0.42], er: [0.8, -0.5, -0.2], el: [-0.8, -0.5, -0.2], fr: [0.1, y.foot, 0.24], fl: [-0.1, y.foot, 0.27], knee: 1, head: [i.l * (1 - q), 0.08 - q * 0.14, 0.02], cup: true }; },
dj: function (t, s, y) { var b = sn(t * BEAT), q = Math.abs(b), m = sn(t * 0.7) * 0.5 + sn(t * 0.23) * 0.5; return { pel: [0.02 + b * 0.012, 0.9 - q * 0.012, -0.05], lean: 0.34 + q * 0.015, side: 0.05, twist: 0.12, hr: [0.27 + sn(t * 2.1) * 0.03, y.table + 0.045, 0.42 + Math.cos(t * 2.1) * 0.025], hl: [-0.05 + m * 0.05, y.table + 0.055, 0.44], er: [0.9, -0.1, -0.3], el: [-0.9, -0.1, -0.3], fr: [0.15, 0.08, -0.05], fl: [-0.15, 0.08, 0.06], head: [0.02 + m * 0.1, -0.1 + q * 0.06, 0.04] }; }
};
function sh2(c) { var a = hx(c).map(function (v) { return Math.min(255, Math.round(v * 1.18 + 6)); }); return '#' + a.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
function patchTex() { var c = mk(16, 16), x = c.getContext('2d'); R(x, '#e8e4da', 0, 0, 16, 16); R(x, '#17171b', 1, 1, 14, 14); R(x, '#8e8e96', 6, 5, 4, 6); R(x, '#c9c9ce', 3, 2, 10, 1); return c; }
var WR = null;
function wares() {
if (WR) return WR; var c = mk(64, 32), x = c.getContext('2d'), i, j, k;
x.fillStyle = 'rgba(206,222,226,0.2)'; x.fillRect(0, 0, 64, 32);
for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) for (k = 0; k < 4; k++) { x.strokeStyle = k % 2 ? 'rgba(255,255,255,0.85)' : 'rgba(120,140,150,0.6)'; x.lineWidth = 1.5; x.save(); x.beginPath(); x.rect(i * 16, 6 + j * 12, 16, 12); x.clip(); x.beginPath(); if ((i + j) % 2) { x.moveTo(i * 16 - 2 + k * 5, 18 + j * 12); x.lineTo(i * 16 + 8 + k * 5, 6 + j * 12); } else { x.moveTo(i * 16 - 2 + k * 5, 6 + j * 12); x.lineTo(i * 16 + 8 + k * 5, 18 + j * 12); } x.stroke(); x.restore(); }
x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(0, 0, 64, 2); x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(0, 30, 64, 2);
var a = mk(64, 32), z = a.getContext('2d'), g = z.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, 'rgba(236,176,92,0.62)'); g.addColorStop(0.55, 'rgba(204,122,36,0.8)'); g.addColorStop(1, 'rgba(128,58,12,0.95)'); z.fillStyle = g; z.fillRect(0, 0, 64, 32);
for (j = 0; j < 4; j++) { for (i = 0; i < 16; i++) { z.fillStyle = 'rgba(255,226,160,0.9)'; z.fillRect(i * 4 + (j % 2) * 2, 7 + j * 5, 2, 2); z.fillStyle = 'rgba(88,36,6,0.6)'; z.fillRect(i * 4 + (j % 2) * 2, 9 + j * 5, 2, 1); } } z.fillStyle = 'rgba(255,232,180,0.95)'; z.fillRect(0, 0, 64, 1); z.fillRect(0, 28, 64, 1);
var s = mk(32, 32), v = s.getContext('2d'); for (i = 0; i < 32; i++) { var q = i / 32 * 6.283; R(v, sh('#b4bac2', 0.42 + 0.5 * Math.pow(Math.abs(Math.sin(q)), 2) + (i % 16 > 5 ? (i % 16 < 8 ? 0.7 : 0) : 0)), i, 0, 1, 32); } R(v, 'rgba(20,22,28,0.6)', 0, 10, 32, 1); R(v, 'rgba(255,255,255,0.5)', 0, 11, 32, 1);
var lab = mk(32, 32), l = lab.getContext('2d'); R(l, '#e2d6b8', 0, 0, 32, 32); R(l, '#8a2a20', 0, 5, 32, 4); R(l, '#4a3a2a', 6, 14, 20, 2); R(l, '#4a3a2a', 9, 19, 14, 1); R(l, '#4a3a2a', 8, 23, 16, 1);
function so(col, o) { var m = { t: K.solid(col) }; for (var n in o) m[n] = o[n]; return m; }
WR = { cut: { t: c, mode: 1, two: true, c: [1.35, 1.35, 1.4] }, amber: { t: a, mode: 1, two: true, c: [1.35, 1.25, 1.15] }, rim: so('#ffffff', { mode: 1, a: 0.6, two: true, c: [1.3, 1.3, 1.3] }), arim: so('#ffd690', { mode: 1, a: 0.75, two: true, c: [1.3, 1.3, 1.2] }), foot: so('#c9d6da', { mode: 1, a: 0.5, two: true, c: [1.3, 1.3, 1.3] }), ice: so('#e8eef0', { mode: 1, a: 0.6 }),
drinks: [so('#a8301c', { c: [1.3, 1.1, 1.1] }), so('#b8641c', { c: [1.3, 1.2, 1.1] }), so('#5a2614', { c: [1.3, 1.2, 1.2] }), so('#cdbf8a', { c: [1.2, 1.2, 1.1] }), so('#d0803a', { c: [1.3, 1.2, 1.1] })], steel: { t: s, c: [1.5, 1.5, 1.55] }, paper: so('#e6e1d6', { c: [1.1, 1.1, 1.1] }), sleeve: so('#8a6644'), lid: so('#2a2422'), lab: { t: lab }, neck: so('#1d1a18'), cloth: { t: cloth('plain', '#dcd8cc'), two: true, c: [1.2, 1.2, 1.2] }, bottles: ['#3f6a34', '#7a3a1a', '#c9b27a', '#2f4a5a'].map(function (q2) { return so(q2, { c: [1.3, 1.3, 1.3] }); }), pour: so('#e8c890', { mode: 1, a: 0.75, two: true, c: [1.5, 1.4, 1.2] }) };
return WR;
}
var GH = 0.108, GR = 0.045;   // how tall and how wide. a touch bigger than real, so they still read at 320 pixels
function tumbler(M, x, y, z, kind, full, juice, far) {
var w = wares(), n = far ? 6 : 10, am = has(kind, 'amber'), r = GR, h = am ? GH * 0.94 : GH, r0 = am ? r * 0.8 : r * 0.94;
if (full > 0) { var ty = y + 0.016 + (h - 0.03) * full, dr = w.drinks[(juice || 0) % 5]; M.lathe(dr, x, z, [[r0 * 0.86, y + 0.014], [r * 0.88, ty]], n); M.disc(dr, x, ty, z, r * 0.88, n); if (!far) if (juice % 2) M.lathe(w.ice, x + r * 0.2, z, [[0.016, ty - 0.004], [0.015, ty + 0.012], [0.002, ty + 0.013]], 4); }
if (far > 1) { M.lathe(am ? w.amber : w.cut, x, z, [[r0, y], [r, y + h]], 5, { rep: 1 }); return; }
M.lathe(am ? w.arim : w.foot, x, z, [[r0 * 0.96, y + 0.001], [r0 * 0.99, y + 0.013]], n); M.lathe(am ? w.amber : w.cut, x, z, [[r0, y], [(r0 + r) / 2, y + h * 0.5], [r, y + h]], n, { rep: 2 }); M.lathe(am ? w.arim : w.rim, x, z, [[r + 0.0005, y + h - 0.007], [r + 0.0015, y + h]], n);
}
function bottle(M, x, y, z, n) { var w = wares(); M.lathe(w.bottles[n % 4], x, z, [[0.034, y], [0.036, y + 0.17], [0.014, y + 0.22], [0.013, y + 0.28]], 8); M.lathe(w.lab, x, z, [[0.0372, y + 0.05], [0.0372, y + 0.14]], 8); M.lathe(w.neck, x, z, [[0.0145, y + 0.262], [0.007, y + 0.3]], 6); }
function shaker(M, x, y, z) { var w = wares(); M.lathe(w.steel, x, z, [[0.034, y], [0.046, y + 0.13]], 12); M.disc(w.steel, x, y + 0.001, z, 0.034, 10, { down: true }); M.lathe(w.steel, x, z, [[0.0465, y + 0.118], [0.0465, y + 0.13], [0.043, y + 0.14], [0.034, y + 0.235], [0.001, y + 0.24]], 12); }
function inHand(M, c, it, tilt, seed, far, full, juice) {
var f = M.n, w = wares();
if (has(it, 'cut') || has(it, 'amber')) { tumbler(M, c[0], c[1] - GH / 2, c[2], it, full > -1 ? full : 0.3 + hash(seed + 3) * 0.5, juice > -1 ? juice : Math.floor(hash(seed + 8) * 5), far); if (tilt) M.spin(f, c, [1, 0, 0], -tilt); }
else if (has(it, 'paper')) { M.lathe(w.paper, c[0], c[2], [[0.028, c[1] - 0.06], [0.038, c[1] + 0.05]], far ? 6 : 9); M.lathe(w.sleeve, c[0], c[2], [[0.0325, c[1] - 0.03], [0.037, c[1] + 0.02]], far ? 6 : 9); M.lathe(w.lid, c[0], c[2], [[0.041, c[1] + 0.05], [0.038, c[1] + 0.062], [0.001, c[1] + 0.063]], far ? 6 : 9); if (tilt) M.spin(f, c, [1, 0, 0], -tilt); }
else if (has(it, 'bottle')) { bottle(M, c[0], c[1] - 0.09, c[2], Math.floor(seed)); if (tilt) M.spin(f, c, [0, 0, 1], tilt); }
else if (has(it, 'shaker')) { shaker(M, c[0], c[1] - 0.12, c[2]); if (tilt) M.spin(f, c, [0.5, 0, 0.866], tilt); }
else if (has(it, 'cloth')) { M.chain(w.cloth, [add(c, [0.02, 0.05, 0], 1), add(c, [0, 0.0, 0.01], 1), add(c, [-0.01, -0.06, 0.02], 1), add(c, [0.01, -0.15, 0.02], 1)], [[0.03, 0.03], [0.05, 0.04], [0.045, 0.02], [0.05, 0.008]], 6, { axis: [1, 0, 0], cap: true }); }
}
function rot(v, yaw, pit, rol) {
var x = v[0] * Math.cos(rol) - v[1] * Math.sin(rol), y = v[0] * Math.sin(rol) + v[1] * Math.cos(rol), z = v[2], y2 = y * Math.cos(pit) - z * Math.sin(pit), z2 = y * Math.sin(pit) + z * Math.cos(pit);
return [x * Math.cos(yaw) + z2 * Math.sin(yaw), y2, -x * Math.sin(yaw) + z2 * Math.cos(yaw)];
}
function mats(L) {
if (L.__m) return L.__m;
var m = { skin: { t: cloth('skin', L.skin) }, top: { t: cloth(L.top[0], L.top[1], L.top[2]) }, pants: { t: cloth(L.pants[0], L.pants[1]) }, shoe: { t: K.solid(L.shoes || '#e6e2da') }, sole: { t: K.solid(L.sole || '#d8d4ca') } };
if (!L.sleeves) if (has(L.top[0], 'under') || has(L.top[0], 'apron') || has(L.top[0], 'block')) L.sleeves = [L.top[0].replace(/under|apron|block|zip/g, ''), L.top[1]];
m.sleeve = L.sleeves ? { t: cloth(L.sleeves[0], L.sleeves[1], L.sleeves[2]) } : { t: cloth(L.top[0].replace(/zip|pouch|open|jersey|print|faded|tank|word|bluemark|vneck/g, ''), L.top[1], L.top[2]) };
m.arm = L.ink ? { t: cloth('ink', L.skin) } : m.skin;
m.face = { t: faceTex(L.face) }; m.hair = { t: hairTex(L.hair[0], L.hair[1], L.seed), two: true }; m.strand = { t: cloth('denim', L.strand || L.hair[1]) };
if (L.cap) { m.cap = { t: cloth(L.capKind || 'cap', L.cap) }; m.brim = { t: L.capKind ? m.cap.t : K.solid(L.brim || L.cap), two: true }; }
m.dark = { t: K.solid('#0b0b0e') }; m.shine = { t: K.solid('#aab4cc'), two: true, c: [1.4, 1.4, 1.4] }; m.metal = { t: K.solid('#c9ccd4') };
L.__m = m; return m;
}
function build(M, L, kind, t, seed, y) {
var m = mats(L), q = (P[kind] || P.stand)(t, seed || 0, y || {}), g = L.build || {}, far = y ? Number(y.far || 0) : 0, N = far ? (far > 1 ? 5 : 6) : 10, from = M.n, XX = [1, 0, 0];
var sw = g.sh || 0.172, ch = g.chest || 1, wa = g.waist || 1, ar = g.arm || 1, lg = g.leg || 1, loose = L.loose || 0, i;
var up = norm([Math.sin(q.side || 0), Math.cos(q.lean || 0), Math.sin(q.lean || 0)]), pe = q.pel, tw = q.twist || 0, rt = norm([Math.cos(tw), 0, -Math.sin(tw)]);
rt = norm(add(rt, up, -dot(rt, up)));
var fw = cross(rt, up), hip = [1, 0, 0];
function sp(h, f) { return add(add(pe, up, h), fw, f || 0); }
function ax(k) { return norm(lerp(hip, rt, k)); }
var shr = q.shrug || 0, coat = q.knee ? 0 : (L.coat || 0), bly = g.belly || 0;
var low = L.crop ? 0.02 : -0.09 - coat, T0 = [sp(low), sp(0.02), sp(0.14, -0.004), sp(0.31, 0.012), sp(0.42 + shr, 0.01), sp(0.482 + shr, 0), sp(0.515 + shr * 0.7, 0.002), sp(0.545, 0.01)];
if (q.knee) { T0[0] = add(pe, fw, 0.03); T0[0][1] -= 0.05; }
var e = loose, RR = [[(0.168 + coat * 0.12) * wa + e, (0.12 + coat * 0.1) * wa + e + bly * 0.6, (0.125 + coat * 0.08) * wa + e], [0.163 * wa + e, 0.115 * wa + e + bly, 0.12 * wa + e], [(0.148 + bly * 0.3) * wa + e, 0.106 * wa + e + bly * 0.95, 0.1 * wa + e], [0.166 * ch + e * 0.8, 0.124 * ch + e * 0.6 + bly * 0.25, 0.11 * ch + e * 0.6], [sw * 1.04 * ch + e * 0.4, 0.108 * ch, 0.108 * ch], [sw * 0.93, 0.086, 0.094], [sw * 0.6, 0.066, 0.076], [0.058, 0.056, 0.06]];
if (g.bust) { RR[3][1] += g.bust; RR[2][1] += g.bust * 0.35; RR[4][1] += g.bust * 0.3; }
if (L.over) {
T0[0] = sp(-0.092, 0.004); T0[1] = sp(-0.02, 0.002); RR[0] = [0.206, 0.162, 0.15]; RR[1] = [0.2, 0.152, 0.142]; RR[2] = [0.186, 0.134, 0.13];
if (!m.over) { m.over = { t: cloth(L.over, L.top[1]), two: true }; m.hem = { t: cloth('plain', '#e9ddd6') }; }
var OV = [sp(-0.165, -0.006), sp(-0.06, -0.002), sp(0.1, 0), sp(0.3, 0.008), sp(0.42 + shr, 0.006), sp(0.488 + shr, 0), sp(0.522 + shr * 0.7, 0)], OG = [0.62, 0.6, 0.56, 0.5, 0.46, 0.5, 0.6];
var OR = M.chain(m.over, OV, [[0.242, 0.186, 0.184], [0.232, 0.178, 0.174], [0.216, 0.16, 0.156], [0.206, 0.15, 0.146], [sw * 1.04 + 0.03, 0.128, 0.128], [sw * 0.96, 0.098, 0.104], [sw * 0.64, 0.076, 0.082]], N + 4, { axes: [ax(0), ax(0.1), ax(0.4), ax(0.8), rt, rt, rt], sq: 0.3, gap: OG });
if (!far) { [0, N + 4].forEach(function (k) { M.chain(m.hem, OR.slice(0, 6).map(function (g2) { return g2[k][0]; }), [0.007, 0.007, 0.007, 0.007, 0.007, 0.006], 4, { cap: true }); }); }   // the button edges have some thickness
}
M.chain(m.top, T0, RR, N + 2, { axes: [ax(0), ax(0.1), ax(0.4), ax(0.8), rt, rt, rt, rt], sq: L.over ? 0.32 : 0.18 });
var pb = [add(pe, [0, 1, 0], -0.15), add(pe, [0, 1, 0], -0.07), add(pe, up, 0.05)];
if (L.pockets) { pb = [add(pe, [0, 1, 0], -0.27), add(pe, [0, 1, 0], -0.13), add(pe, [0, 1, 0], -0.02), add(pe, up, 0.045)]; M.chain(m.pants, pb, [[0.1, 0.09], [0.172, 0.12], [0.178, 0.122], [0.168, 0.116]], N, { axis: hip, cap: true }); }   // the waistband sits on the hips, under both shirts
else M.chain(m.pants, pb, [[0.105 * lg, 0.09], [0.16 * wa * lg, 0.115], [0.15 * wa, 0.11]], N, { axis: hip, cap: true });
[1, -1].forEach(function (s) {
var h = add(pe, [s * 0.088, -0.055, 0], 1), an = s > 0 ? q.fr : q.fl, k = reach(h, an, 0.42, 0.415, q.knee ? [s * 0.12, 0.7, 0.7] : [s * 0.16, 0, 1]), kn = k[0]; an = k[1];
var fl = (L.pants[2] || 0), W = [0.09 * lg, 0.083 * lg, (0.063 + fl * 0.5) * lg, (0.06 + fl) * lg, (0.05 + fl) * lg];
if (!q.knee) h = add(h, [0, 0.03, 0], 1);
if (L.pockets) {
if (!m.legR) { m.legR = { t: pocketLeg(1) }; m.legL = { t: pocketLeg(-1) }; m.cuff = { t: cloth('plain', '#a9adb2') }; }
var kb = add(kn, [s * 0.03, 0, 0.012], 1), hem = [an[0] + s * 0.012, 0.075, an[2] + 0.012], Z = far ? 7 : 12;
M.chain(s > 0 ? m.legR : m.legL, [add(h, [s * -0.004, -0.02, 0], 1), add(lerp(h, kb, 0.4), [s * 0.01, 0, 0], 1), kb, add(lerp(kb, hem, 0.45), [s * 0.02, 0, 0.004], 1), add(hem, [s * 0.006, 0.075, 0.004], 1), hem], [[0.088, 0.108], [0.116, 0.122], [0.15, 0.148], [0.168, 0.166], [0.186, 0.188], [0.164, 0.172]], Z, { axis: [-1, 0, 0], v0: 0, v1: 512 });
M.chain(m.cuff, [add(hem, [0, 0.022, 0], 1), add(hem, [0, 0.002, 0], 1), add(hem, [0, -0.026, 0.004], 1)], [[0.17, 0.178], [0.176, 0.184], [0.16, 0.17]], Z, { axis: [-1, 0, 0] });
}
else M.chain(m.pants, [h, lerp(h, kn, 0.45), kn, lerp(kn, an, 0.42), add(an, [0, 0.0, 0], 1)], W, far ? 6 : 8, { axis: [-1, 0, 0], v0: 0, v1: 64 });
var o = L.toe || 0.18, d = norm([s * 0.22, 0, 1]), b = [an[0], an[1] - 0.08, an[2]], rr = [d[2], 0, -d[0]];
function F(f, u) { return [b[0] + d[0] * f, b[1] + u, b[2] + d[2] * f]; }
if (L.puffy) {
if (!m.puff) { m.puff = { t: K.solid('#c01c22'), c: [1.15, 1.1, 1.1] }; m.fold2 = { t: K.solid('#7a0d14') }; m.gloss = { t: K.solid('#ff8f88'), c: [1.4, 1.4, 1.4] }; }
M.chain(m.puff, [F(-0.1, 0.045), F(-0.03, 0.06), F(0.08, 0.062), F(0.17, 0.056), F(0.235, 0.044), F(0.265, 0.036)], [[0.045, 0.04], [0.07, 0.06], [0.08, 0.062], [0.08, 0.054], [0.058, 0.038], [0.02, 0.014]], far ? 6 : 9, { axis: rr, cap: true });
if (!far) { [0.12, 0.185].forEach(function (f2) { M.chain(m.fold2, [add(F(f2 - 0.02, 0.07), rr, -0.075), F(f2 + 0.012, f2 > 0.15 ? 0.103 : 0.118), add(F(f2 - 0.02, 0.07), rr, 0.075)], [0.005, 0.006, 0.005], 4, {}); }); M.chain(m.gloss, [add(F(0.205, 0.088), rr, -0.024), add(F(0.212, 0.087), rr, 0.018)], [0.005, 0.004], 4, { cap: true }); }
return;
}
M.chain(m.shoe, [F(-0.075, 0.05), F(-0.02, 0.062), F(0.06, 0.055), F(0.13, 0.042), F(o, 0.032)], [[0.03, 0.035], [0.041, 0.05], [0.044, 0.045], [0.046, 0.032], [0.028, 0.016]], 6, { axis: rr, cap: true, sq: 0.4 });
if (far < 2) M.chain(m.sole, [F(-0.085, 0.014), F(0.02, 0.014), F(0.12, 0.014), F(o + 0.012, 0.016)], [[0.035, 0.014], [0.045, 0.014], [0.05, 0.014], [0.028, 0.012]], 4, { axis: rr, cap: true, sq: 1 });
});
var HR = null, HL = null;
[1, -1].forEach(function (s) {
var S = add(add(sp(0.425 + shr), rt, s * (sw + 0.014)), fw, 0.002), h = s > 0 ? q.hr : q.hl, k = reach(S, h, 0.285, 0.255, (s > 0 ? q.er : q.el) || [s * 0.55, -0.35, -0.75]), E = k[0], H = k[1];
var a = norm(cross(sub(E, S), sub(H, E))); if (Math.abs(dot(cross(sub(E, S), sub(H, E)), a)) < 0.004) a = [1, 0, 0];
var sl = L.sleeve > -1 ? L.sleeve : 2, wv = 0.062 * ar + e * 0.5, axx = { axis: a, v0: 0, v1: 64 }, inn = add(S, rt, -s * 0.085), n2 = far ? 5 : 7;
inn = add(inn, up, 0.012); var del = add(add(S, rt, -s * 0.022), up, 0.014);
if (sl > 1) M.chain(m.sleeve, [inn, del, lerp(S, E, 0.16), lerp(S, E, 0.5), E, lerp(E, H, 0.5), lerp(E, H, 0.95)], [0.042 * ar, 0.054 * ar + e * 0.22, 0.06 * ar + e * 0.34, 0.054 * ar + e * 0.5, 0.047 * ar + e * 0.7, 0.043 * ar + e * 0.7, 0.034 + e * 0.6], n2, axx);
else {
if (sl > 0) M.chain(m.sleeve, [inn, del, lerp(S, E, 0.16), lerp(S, E, 0.42), lerp(S, E, 0.72)], [0.042 * ar, 0.056 * ar + e * 0.4, wv, 0.058 * ar + e * 0.8, 0.06 * ar + e], n2, { axis: a, v0: 0, v1: 40 });
M.chain(m.arm, [inn, del, lerp(S, E, 0.18), lerp(S, E, 0.45), lerp(S, E, 0.88), lerp(E, H, 0.25), lerp(E, H, 0.65), H], [0.04 * ar, 0.052 * ar, 0.055 * ar, 0.05 * ar, 0.041 * ar, 0.044 * ar, 0.034 * ar, 0.027 + 0.003 * ar], n2, axx);
}
if (s > 0) HR = [H, norm(sub(H, E))]; else HL = [H, norm(sub(H, E))];
if (q.hide) return;
var IT = y ? (s > 0 ? y.r : y.l) : null; if (!IT) if (s > 0) if (q.cup) IT = y ? (y.cup || 'paper') : 'paper'; if (IT) if (has(IT, 'none')) IT = null;
if (IT) {
var D0 = norm(sub(H, E)), dh = norm([D0[0], 0, D0[2] + 0.12]), ot = [s * dh[2], 0, -s * dh[0]], rd = has(IT, 'bottle') ? 0.033 : (has(IT, 'shaker') ? 0.04 : (has(IT, 'paper') ? 0.034 : (has(IT, 'cloth') ? 0.03 : (has(IT, 'grip') ? 0.014 : GR)))), C = add(add(H, dh, 0.066), ot, -rd * 0.6); C[1] += D0[1] * 0.04;
if (y ? y.table : false) { var lo = y.table + 0.003 + GH / 2 - C[1]; if (lo > -0.045) if (has(IT, 'cut') || has(IT, 'amber')) C[1] += lo; }   // it rests on the table until it is lifted
var AR = function (a, k2, u2) { return [C[0] + (ot[0] * Math.cos(a) + dh[0] * Math.sin(a)) * k2, C[1] + u2, C[2] + (ot[2] * Math.cos(a) + dh[2] * Math.sin(a)) * k2]; }, UPV = [0, 1, 0], gt = rd + 0.009;
M.chain(m.skin, [H, AR(-0.5, gt + 0.01, -0.012), AR(0.35, gt + 0.002, -0.016), AR(1.25, gt, -0.016), AR(2.1, gt - 0.002, -0.014)], [[0.022, 0.024], [0.028, 0.017], [0.027, 0.012], [0.024, 0.01], [0.017, 0.007]], far ? 4 : 6, { axis: UPV, cap: true, sq: 0.4 });
if (!far) M.chain(m.skin, [AR(-0.7, gt + 0.008, 0), AR(-1.5, gt + 0.002, 0.006), AR(-2.3, gt, 0.01)], [0.013, 0.012, 0.008], 4, { cap: true });
inHand(M, C, IT, (s > 0 ? (y ? y.tiltR : 0) : (y ? y.tiltL : 0)) || q.tilt || 0, seed || 0, far, y ? (s > 0 ? y.fullR : y.fullL) : -1, y ? y.juice : -1); if (y) { if (s > 0) y.at = C; else y.atL = C; }
return;
}
if (s > 0) if (q.brolly) {
if (!m.brs) m.brs = { t: K.solid('#1a1a1d') }; if (!m.brl) m.brl = { t: K.solid(['#1d2026', '#7a1f26', '#23405c', '#2f4a36'][q.brolly - 1]), two: true, c: [1.05, 1.05, 1.05] };
var bx = H[0] - 0.05, bz = H[2] + 0.03, by = (y ? y.lift || 0 : 0) + 2.12; M.chain(m.brs, [[H[0], H[1] - 0.1, H[2] + 0.02], [H[0], H[1] + 0.1, H[2] + 0.02], [bx, by, bz]], [0.013, 0.009, 0.006], 4, { cap: true });
M.lathe(m.brl, bx, bz, [[0.56, by - 0.24], [0.44, by - 0.12], [0.24, by - 0.03], [0.02, by + 0.005]], 8); M.lathe(m.brs, bx, bz, [[0.012, by], [0.004, by + 0.06]], 4);
}
var D = norm(sub(H, E)), hold = s > 0 ? q.phone : !!q.cane, side = norm(cross(D, [0, 1, 0])), dn = norm(cross(side, D)), rest = Math.abs(D[1]) < 0.75 ? !hold : false;
if (rest) { D = norm([D[0], D[1] * 0.25, D[2]]); side = norm(cross(D, [0, 1, 0])); dn = [0, 1, 0]; }
if (Math.abs(sub(H, E)[1]) > 0.2) { side = norm(add([0, 0, 1], D, -dot([0, 0, 1], D))); dn = cross(D, side); if (dot(dn, [s, 0, 0]) < 0) dn = [-dn[0], -dn[1], -dn[2]]; }
var c1 = add(H, D, 0.045), c2 = add(add(H, D, 0.088), dn, hold ? 0.0 : -0.004), c3 = add(add(H, D, hold ? 0.1 : 0.12), dn, hold ? 0.03 : -0.024), c4 = add(add(H, D, hold ? 0.075 : 0.122), dn, hold ? 0.05 : -0.052);
M.chain(m.skin, [H, c1, c2, c3, c4], [[0.024, 0.02], [0.039, 0.018], [0.041, 0.015], [0.037, 0.013], [0.03, 0.011]], far ? 4 : 6, { axis: side, cap: true, sq: 0.4 });
if (!far) M.chain(m.skin, [add(H, D, 0.018), add(add(H, D, 0.055), side, -s * 0.046), add(add(H, D, 0.09), side, -s * 0.05)], [0.013, 0.012, 0.008], 4, { cap: true });
if (s > 0) {
if (q.phone) { var pc = add(add(H, D, 0.09), [0, 1, 0], 0.045); M.chain(m.dark, [add(pc, [0, 0.8, 0.5], -0.07), add(pc, [0, 0.8, 0.5], 0.07)], [[0.035, 0.005], [0.035, 0.005]], 4, { axis: XX, cap: true, sq: 1 }); var pz = add(pc, [0, 0.5, -0.8], 0.008); M.quad({ t: K.solid('#a9c4ff'), lit: true, two: true }, add(add(pz, XX, -0.03), [0, 0.8, 0.5], -0.06), add(add(pz, XX, 0.03), [0, 0.8, 0.5], -0.06), add(add(pz, XX, 0.03), [0, 0.8, 0.5], 0.06), add(add(pz, XX, -0.03), [0, 0.8, 0.5], 0.06), {}); }
}
});
var hd = q.head || [0, 0, 0], hsW = L.headW || 1, hsL = L.headL || 1, hun = q.hunch || 0, yaw = tw * 0.4 + hd[0] + ((y ? y.turn : 0) || 0), pit = -(hd[1] + (q.lean || 0) * 0.35), rol = (hd[2] || 0), nk = sp(0.545, 0.01), hz = g.head || 1;
var ho = add(add(nk, up, 0.026), [Math.sin(yaw * 0.5), 0, Math.cos(yaw * 0.5)], 0.022 + Math.max(0, hd[1]) * 0.06 + hun);
function Hp(v) { var w = rot([v[0] * hz * hsW, (v[1] - 0.02) * hz * hsL, v[2] * hz], yaw, -pit, rol); return [ho[0] + w[0], ho[1] + 0.02 + w[1], ho[2] + w[2]]; }
var hr = rot([1, 0, 0], yaw, -pit, rol), hu = rot([0, 1, 0], yaw, -pit, rol);
M.chain(m.skin, [sp(0.5, 0), sp(0.55, 0.008), Hp([0, 0.045, -0.012])], [[0.062 * (g.neck || 1), 0.06], [0.053 * (g.neck || 1), 0.054], [0.052 * (g.neck || 1), 0.055]], 8, { axis: rt });
function shell(mat, rings, n, tk, y0, y1) {
var pts = [], rd = [], vs = [], dr = [], axs = [], hw = L.jawW || 1;
rings.forEach(function (r) { if (r[0] < y0 - 0.001 || r[0] > y1) return; var a = tk ? tk(r[0]) : 0; pts.push(Hp([0, r[0] + (r[0] > 0.2 ? a : 0), 0])); rd.push([(r[1] * (r[0] < 0.09 ? hw : 1) + a) * hz * hsW, (r[2] + a) * hz, (r[3] + a) * hz]); vs.push(64 * (1 - Math.max(0, r[0]) / HH)); dr.push(hu); axs.push(hr); });
M.chain(mat, pts, rd, n, { vs: vs, dirs: dr, axes: axs });
}
shell(m.face, HEAD, far ? 8 : 14, 0, -1, 1);
var nf = { t: m.face.t }, A = Hp([0, 0.132, 0.083]), nz = L.nose || 1, B = Hp([0, 0.095 - (nz - 1) * 0.012, 0.107 + (nz - 1) * 0.03]), C1 = Hp([0.0165 * nz, 0.083, 0.083]), C2 = Hp([-0.0165 * nz, 0.083, 0.083]), U = Hp([0, 0.081, 0.09]);
function np(a, b, c, ua, ub, uc) { var n = norm(cross(sub(b, a), sub(c, a))), o = sub(B, Hp([0, 0.1, 0])); if (dot(n, o) < 0) n = [-n[0], -n[1], -n[2]]; n = norm(add(n, norm(o), 0.6)); M.tri(nf, a, b, c, n, n, n, ua, ub, uc); }
if (!far) { np(A, B, C1, [64, 27], [64, 36], [59, 40]); np(A, B, C2, [64, 27], [64, 36], [69, 40]); np(B, C1, U, [64, 40], [60, 42], [64, 42]); np(B, C2, U, [64, 40], [68, 42], [64, 42]); [1, -1].forEach(function (s) { M.chain(m.skin, [Hp([s * 0.073, 0.082, -0.006]), Hp([s * 0.08, 0.105, -0.012]), Hp([s * 0.078, 0.13, -0.014])], [[0.006, 0.01], [0.009, 0.017], [0.006, 0.013]], 5, { axis: hr, cap: true }); }); if (L.earring) [1, -1].forEach(function (s) { M.chain(m.metal, [Hp([s * 0.082, 0.07, -0.004]), Hp([s * 0.082, 0.084, -0.004])], [0.005, 0.005], 4, { cap: true }); }); }
var hk = L.hair[0], big = has(hk, 'fade') ? 0.007 : (has(hk, 'fringe') ? 0.017 : (has(hk, 'curly') ? 0.02 : 0.012));
shell(m.hair, HEAD, far ? 8 : 14, function (h) { return h > 0.13 ? (L.beanie ? -0.004 : (h > 0.17 ? big * (L.cap ? 0.2 : 1) : big * 0.75)) : big * (L.beanie ? 0.5 : 0.75); }, 0, 1);
if (!far) {
var rr2 = rng(L.seed || 3);
if (L.beanie ? false : has(hk, 'fringe')) for (i = 0; i < 15; i++) { var an2 = (i / 14 - 0.5) * 2.5, r0 = 0.09, x0 = Math.sin(an2), z0 = Math.cos(an2), dl = 0.135 + rr2() * 0.016 + Math.abs(an2) * -0.012; M.chain(m.strand, [Hp([x0 * 0.05, 0.225, z0 * 0.045]), Hp([x0 * (r0 - 0.003), 0.19, z0 * (r0 + 0.007)]), Hp([x0 * (r0 - 0.004) + (rr2() - 0.5) * 0.014, dl, z0 * (r0 + 0.011)])], [[0.015, 0.012], [0.014, 0.009], [0.002, 0.002]], 4, { axis: rot([z0, 0, -x0], yaw, -pit, rol) }); }
if (L.beanie ? false : has(hk, 'fringe')) for (i = 0; i < 9; i++) { var an3 = rr2() * 6.28; M.chain(m.strand, [Hp([Math.sin(an3) * 0.045, 0.215, Math.cos(an3) * 0.05 - 0.012]), Hp([Math.sin(an3) * 0.085, (L.tuft || 0.232) + rr2() * 0.02, Math.cos(an3) * 0.1 - 0.012])], [0.02, 0.003], 4, {}); }
if (has(hk, 'mop')) {
var mb = has(hk, 'back'), mp = L.mop || [1, 0], ma, ml, mx, mz, mo;
for (i = 0; i < 54; i++) { ma = i * 2.4 + rr2() * 0.5; ml = i / 54; mo = 0.03 + ml * 0.062; mx = Math.sin(ma); mz = Math.cos(ma); mo *= 1 + (mp[0] - 1) * (1 - ml * 0.4); var my2 = 0.243 + mp[1] * (1 - ml * 0.7) - ml * ml * (mz > 0.2 ? 0.05 : 0.105) + rr2() * 0.014, tw2 = rr2() * 6.28, ox = Math.sin(tw2) * 0.016, oz = Math.cos(tw2) * 0.016; M.chain(m.strand, [Hp([mx * mo * 0.9, my2 - 0.012, mz * mo * 1.1 - 0.008]), Hp([mx * (mo + 0.014) + ox, my2 + 0.007, mz * (mo * 1.12 + 0.014) - 0.008 + oz]), Hp([mx * (mo + 0.02) + ox * 1.5, my2 - 0.02, mz * (mo * 1.12 + 0.018) - 0.008 + oz * 1.4])], [0.016, 0.022, 0.013], 5, { cap: true }); }
for (i = 0; i < 11; i++) { ma = (i / 10 - 0.5) * 2.3; mx = Math.sin(ma); mz = Math.cos(ma); ml = 0.158 + rr2() * 0.02 - (i % 3 ? 0 : 0.012) + Math.abs(ma) * -0.008; M.chain(m.strand, [Hp([mx * 0.066, 0.222, mz * 0.066]), Hp([mx * 0.088, 0.2, mz * 0.098]), Hp([mx * 0.087 + (i % 2 ? 0.007 : -0.007), (ml + 0.2) / 2, mz * 0.1]), Hp([mx * 0.084 - (i % 2 ? 0.006 : -0.006), ml, mz * 0.093])], [0.013, 0.017, 0.013, 0.005], 5, { cap: true }); }
if (mb) for (i = 0; i < 12; i++) { ma = 1.75 + i / 11 * 2.8; mx = Math.sin(ma); mz = Math.cos(ma); ml = -0.012 - rr2() * 0.03; M.chain(m.strand, [Hp([mx * 0.085, 0.13, mz * 0.105 - 0.006]), Hp([mx * 0.094, 0.07, mz * 0.115 - 0.01]), Hp([mx * 0.08, 0.02, mz * 0.1 - 0.012]), Hp([mx * 0.092, ml, mz * 0.108 - 0.014])], [0.016, 0.022, 0.018, 0.006], 5, { cap: true }); }
}
if (has(hk, 'curly')) for (i = 0; i < 22; i++) { var ac = (i % 2 ? 1 : -1) * (1.25 + rr2() * 1.7), hc = 0.045 + rr2() * 0.1; M.chain(m.strand, [Hp([Math.sin(ac) * 0.083, hc, Math.cos(ac) * 0.1 - 0.006]), Hp([Math.sin(ac) * 0.104, hc + 0.008, Math.cos(ac) * 0.12 - 0.006]), Hp([Math.sin(ac) * 0.1, hc - 0.016, Math.cos(ac) * 0.116 - 0.006])], [0.012, 0.015, 0.006], 5, { cap: true }); }
}
if (has(hk, 'long')) {
M.chain(m.strand, [Hp([0, 0.19, -0.04]), Hp([0, 0.1, -0.062]), add(Hp([0, -0.02, -0.07]), fw, -0.0), add(sp(0.4, -0.12), up, 0), sp(0.27 - (L.hairLen || 0), -0.135)], [[0.06, 0.05], [0.087, 0.055], [0.094, 0.052], [0.105, 0.034], [0.07, 0.014]], 8, { axis: hr, v0: 0, v1: 64 });
[1, -1].forEach(function (s) { M.chain(m.strand, [Hp([s * 0.055, 0.19, 0.03]), Hp([s * 0.081, 0.12, 0.028]), Hp([s * 0.086, 0.03, 0.018]), add(sp(0.44, 0.075), rt, s * 0.095), add(sp(0.32 - (L.hairLen || 0), 0.115), rt, s * 0.085)], [[0.012, 0.03], [0.013, 0.036], [0.018, 0.036], [0.03, 0.02], [0.014, 0.008]], 5, { axis: hr, v0: 0, v1: 64 }); });
}
if (has(hk, 'back')) { M.chain(m.strand, [Hp([0, 0.15, -0.09]), Hp([0, 0.17, -0.125]), Hp([0, 0.15, -0.15]), Hp([0, 0.11, -0.145])], [0.02, 0.036, 0.034, 0.014], 7, { cap: true }); }
if (has(hk, 'wavy')) {
var wr = rng((L.seed || 3) + 5), wl = L.hairLen || 0;
for (i = 0; i < (far ? 6 : 11); i++) {
var wa2 = 1.18 + i / (far ? 5 : 10) * 3.92, wx = Math.sin(wa2), wz = Math.cos(wa2), wp = wr() * 6, k3, pp = [], rr3 = [], ln = 0.33 + wl + wr() * 0.05;
for (k3 = 0; k3 < 6; k3++) { var f3 = k3 / 5, bow = Math.sin(f3 * 9 + wp) * 0.02 * f3, out = 0.079 + 0.03 * Math.sin(f3 * 2.5) + bow; pp.push(Hp([wx * out, 0.2 - f3 * ln, wz * (out + 0.012) - 0.012 - (wz > 0 ? 0 : 0.01)])); rr3.push([[0.02, 0.012], [0.032, 0.018], [0.036, 0.022], [0.036, 0.022], [0.028, 0.018], [0.006, 0.005]][k3]); }
M.chain(m.strand, pp, rr3, 5, { axis: rot([wz, 0, -wx], yaw, -pit, rol), cap: true });
}
[[-0.022, 1], [-0.022, -1]].forEach(function (q3) { M.chain(m.strand, [Hp([q3[0], 0.232, 0.05]), Hp([q3[0] + q3[1] * 0.036, 0.212, 0.082]), Hp([q3[0] + q3[1] * (q3[1] > 0 ? 0.094 : 0.064), 0.158, 0.05]), Hp([q3[0] * 0.2 + q3[1] * 0.087, 0.09, 0.03])], [[0.02, 0.01], [0.024, 0.012], [0.022, 0.013], [0.014, 0.012]], 5, { axis: hu, cap: true }); });
}
if (has(hk, 'shag')) { var sr = rng(L.seed || 3), shn = far ? 8 : 34; if (!m.strand2) m.strand2 = { t: cloth('denim', '#a3a09b') }; for (i = 0; i < shn; i++) { var sa = (i % 2 ? 1 : -1) * (1.3 + i / shn * 1.8), sx = Math.sin(sa), sz = Math.cos(sa), so2 = 0.003 + sr() * 0.013, sy = 0.066 + sr() * 0.05, cu = (sr() - 0.25) * 0.03; M.chain(i % 3 ? m.strand : m.strand2, [Hp([sx * 0.08, 0.15, sz * 0.094 - 0.006]), Hp([sx * (0.085 + so2), (sy + 0.15) / 2, sz * (0.1 + so2) - 0.006]), Hp([sx * (0.085 + so2 * 1.9), sy, sz * (0.1 + so2 * 1.8) - 0.008]), Hp([sx * (0.093 + so2 * 2.4), sy + cu, sz * (0.106 + so2 * 2) - 0.008])], far ? [0.014, 0.016, 0.012, 0.004] : [0.008, 0.0085, 0.006, 0.002], 4, { cap: true }); } }
if (L.beardLen) {
var bL = L.beardLen, br = rng((L.seed || 3) + 9); if (!m.beard) { m.beard = { t: cloth('beard', L.beardCol[0], L.beardCol[1]) }; m.lockA = { t: cloth('beard', L.beardCol[0], sh2(L.beardCol[0])) }; m.lockB = { t: cloth('beard', '#5a5653', '#96928c') }; }
M.chain(m.beard, [Hp([0, 0.052, 0.026]), Hp([0, 0.012, 0.044]), Hp([0, -0.026, 0.052]), Hp([0, -bL * 0.62, 0.055]), Hp([0, -bL * 0.92, 0.052])], [[0.071, 0.034, 0.03], [0.077, 0.046, 0.04], [0.07, 0.046, 0.04], [0.048, 0.036, 0.03], [0.018, 0.018]], far ? 6 : 10, { axis: hr, cap: true, v0: 0, v1: 64 });
for (i = 0; i < (far ? 9 : 40); i++) { var rw = i % 20, row = i > 19 ? 1 : 0, ba2 = (rw / 19 - 0.5) * 3.0 + (br() - 0.5) * 0.1, bx2 = Math.sin(ba2), bz2 = Math.cos(ba2), ab = Math.abs(ba2), b0 = (row ? 0.0 : (ab < 0.5 ? 0.018 : 0.03 + ab * 0.03)) - br() * 0.01, tp2 = -bL * (row ? 1.08 - bx2 * bx2 * 0.55 : 0.62 - bx2 * bx2 * 0.35) - br() * 0.026, wv2 = (br() - 0.5) * 0.026, lm = br() < (row ? 0.55 : 0.12) + (bz2 > 0.8 ? 0.12 : 0) ? m.lockB : ((i * 5) % 3 ? m.lockA : m.beard), fz = far ? 1.6 : 1; M.chain(lm, [Hp([bx2 * 0.07, b0, 0.016 + bz2 * 0.066]), Hp([bx2 * 0.081, b0 - 0.026, 0.024 + bz2 * 0.072]), Hp([bx2 * 0.068 + wv2, (b0 + tp2) / 2 - 0.014, 0.034 + bz2 * 0.062]), Hp([bx2 * 0.032 + wv2 * 1.7, tp2, 0.044 + bz2 * 0.034])], [0.007 * fz, 0.0125 * fz, 0.0105 * fz, 0.002], 4, { cap: true, v0: 0, v1: 50 }); }
if (!far) [1, -1].forEach(function (s) { M.chain(m.lockA, [Hp([s * 0.002, 0.074, 0.093]), Hp([s * 0.02, 0.073, 0.091]), Hp([s * 0.038, 0.063, 0.078]), Hp([s * 0.046, 0.038, 0.068])], [0.004, 0.0065, 0.0085, 0.006], 5, { cap: true }); });
}
if (L.bandana) {
if (!m.band) m.band = { t: cloth('paisley', L.bandana), two: true, c: [1.3, 1.22, 1.25] }; M.chain(m.band, [sp(0.478, 0.02), sp(0.512, 0.026), sp(0.548, 0.02)], [[0.13, 0.118, 0.096], [0.116, 0.112, 0.096], [0.084, 0.09, 0.08]], far ? 7 : 10, { axis: rt, v0: 12, v1: 0 });
var bp = [add(sp(0.505, 0.115), rt, 0.118), add(sp(0.505, 0.115), rt, -0.118), sp(0.235, 0.172), sp(0.44, 0.17)], bnn = add(fw, up, 0.2); M.tri(m.band, bp[0], bp[3], bp[2], bnn, bnn, bnn, [10, 8], [32, 14], [32, 62]); M.tri(m.band, bp[3], bp[1], bp[2], bnn, bnn, bnn, [32, 14], [54, 8], [32, 62]); M.tri(m.band, bp[0], bp[1], bp[3], bnn, bnn, bnn, [10, 8], [54, 8], [32, 14]);
if (!far) { M.chain({ t: K.solid('#e6e4da') }, [sp(0.35, 0.165), sp(0.385, 0.165), sp(0.405, 0.163)], [[0.016, 0.006], [0.016, 0.006], [0.004, 0.005]], 4, { axis: rt, cap: true, sq: 1 }); [1, -1].forEach(function (s) { M.chain(m.dark, [add(sp(0.36, 0.166), rt, s * 0.006), add(sp(0.27, 0.163 + bly), rt, s * 0.012), add(sp(0.2 - s * 0.012, 0.15 + bly), rt, s * 0.012)], [0.0045, 0.0045, 0.0045], 4, {}); M.chain(m.metal, [add(sp(0.2 - s * 0.012, 0.15 + bly), rt, s * 0.012), add(sp(0.165 - s * 0.012, 0.147 + bly), rt, s * 0.012)], [0.007, 0.006], 5, { cap: true }); }); }
}
if (has(hk, 'braids')) [1, -1].forEach(function (s) { var bp2 = [], bw = []; for (i = 0; i < 9; i++) { var bf = i / 8; bp2.push(i < 3 ? Hp([s * (0.072 + i * 0.008), 0.09 - i * 0.04, -0.03 + i * 0.012]) : add(sp(0.5 - bf * 0.24, 0.05 + Math.min(1, (bf - 0.2) * 2.2) * 0.085), rt, s * 0.1)); bw.push(i > 7 ? 0.005 : 0.013 + (i % 2) * 0.006); } M.chain(m.strand, bp2, bw, 5, { cap: true }); });
if (has(hk, 'pony')) if (L.ponyLen) { M.chain(m.strand, [Hp([0, 0.215, -0.07]), Hp([-0.01, 0.245, -0.115]), Hp([-0.04, 0.17, -0.165]), Hp([-0.085, 0.03, -0.125]), add(sp(0.5, -0.045), rt, -0.125), add(sp(0.44, 0.09), rt, -0.128), add(sp(0.44 - L.ponyLen * 0.6, 0.158), rt, -0.112), add(sp(0.44 - L.ponyLen, 0.166), rt, -0.1)], [[0.02, 0.018], [0.034, 0.03], [0.042, 0.036], [0.044, 0.036], [0.044, 0.03], [0.044, 0.028], [0.036, 0.022], [0.006, 0.006]], 7, { axis: hr, cap: true }); if (!far) M.chain(m.dark, [Hp([0, 0.222, -0.082]), Hp([-0.004, 0.234, -0.096])], [0.03, 0.03], 7, {}); }
if (has(hk, 'pony')) if (!L.ponyLen) M.chain(m.strand, [Hp([0, 0.16, -0.095]), Hp([0, 0.155, -0.14]), Hp([0, 0.08, -0.155]), Hp([0.01, -0.02, -0.14])], [0.018, 0.026, 0.026, 0.008], 6, { cap: true });
if (has(hk, 'bob')) { M.chain(m.strand, [Hp([0, 0.17, -0.05]), Hp([0, 0.09, -0.062]), Hp([0, 0.0, -0.056])], [[0.07, 0.05], [0.09, 0.058], [0.088, 0.045]], 8, { axis: hr, cap: true }); [1, -1].forEach(function (s) { M.chain(m.strand, [Hp([s * 0.06, 0.18, 0.02]), Hp([s * 0.084, 0.1, 0.024]), Hp([s * 0.086, 0.005, 0.02])], [[0.012, 0.034], [0.015, 0.042], [0.014, 0.036]], 5, { axis: hr, cap: true }); }); }
if (L.gaiter) M.chain({ t: K.solid(L.gaiter) }, [sp(0.488, 0.022), sp(0.52, 0.03), sp(0.552, 0.034)], [[0.082, 0.086, 0.07], [0.072, 0.08, 0.066], [0.06, 0.066, 0.058]], 9, { axis: rt });
if (L.scarf) { var sf = { t: cloth('plain corduroy', L.scarf) }; M.chain(sf, [sp(0.49, 0.012), sp(0.53, 0.02), sp(0.565, 0.026)], [[0.095, 0.1, 0.085], [0.1, 0.108, 0.09], [0.078, 0.086, 0.074]], 9, { axis: rt }); M.chain(sf, [sp(0.5, 0.1), sp(0.4, 0.15), sp(0.26, 0.15)], [[0.03, 0.018], [0.036, 0.014], [0.036, 0.01]], 5, { axis: rt, cap: true }); }
if (L.collar) { var cm = { t: cloth('plain', L.collar) }; [1, -1].forEach(function (s) { M.chain(cm, [add(sp(0.545, -0.095), rt, s * 0.012), add(sp(0.572, -0.05), rt, s * 0.085), add(sp(0.545, 0.03), rt, s * 0.1), add(sp(L.collarS ? 0.5 : 0.455, L.collarS ? 0.1 : 0.115), rt, s * 0.076), add(sp(L.collarS ? 0.43 : 0.36, L.collarS ? 0.13 : 0.135), rt, s * (L.collarS ? 0.095 : 0.07))], L.collarS ? [[0.034, 0.014], [0.036, 0.014], [0.04, 0.014], [0.042, 0.014], [0.01, 0.008]] : [[0.05, 0.03], [0.042, 0.026], [0.034, 0.022], [0.024, 0.016], [0.012, 0.01]], 6, { cap: true }); }); }
if (L.stud) if (!far) [1, -1].forEach(function (s) { M.chain(m.metal, [Hp([s * 0.076, 0.084, 0.004]), Hp([s * 0.087, 0.084, 0.006])], [0.0065, 0.005], 5, { cap: true }); });
if (L.wchain) if (!q.knee) M.chain(m.metal, [add(add(pe, hip, -0.1), fw, 0.125), add(add(add(pe, hip, -0.155), up, -0.16), fw, 0.1), add(add(add(pe, hip, -0.19), up, -0.13), fw, 0.02), add(add(pe, hip, -0.17), fw, -0.05)], [0.006, 0.006, 0.006, 0.006], 4, {});
if (L.beads) L.beads.forEach(function (c, k) { var bm = { t: K.solid(c) }, dp = 0.3 - k * 0.075, w3 = 0.055 + k * 0.01; [1, -1].forEach(function (s) { M.chain(bm, [add(sp(0.5, 0.075), rt, s * 0.052), add(sp((0.5 + dp) / 2 + 0.02, 0.138), rt, s * w3), add(sp(dp, 0.148 + bly), rt, s * 0.006)], [0.0055, 0.0065, 0.0065], 4, { cap: true }); }); });
if (L.beanie) {
var bz0 = L.beanieUp ? 0.03 : 0; if (!m.knit) { m.knit = { t: cloth('plain corduroy', L.beanie) }; m.fold = { t: cloth('plain corduroy', sh2(L.beanie)) }; }
shell(m.knit, [[0.15, 0.081, 0.09, 0.104], [0.19, 0.08, 0.086, 0.104], [0.222, 0.066, 0.07, 0.088], [0.246 + bz0, 0.036, 0.038, 0.052], [0.256 + bz0, 0.006, 0.006, 0.01]], far ? 8 : 12, 0, -1, 1);
shell(m.fold, [[0.142, 0.083, 0.094, 0.106], [0.15, 0.087, 0.098, 0.111], [0.178, 0.087, 0.096, 0.111], [0.184, 0.08, 0.088, 0.104]], far ? 8 : 12, 0, -1, 1);
}
if (L.cap) {
shell(m.cap, [[0.146, 0.077, 0.091, 0.1], [0.178, 0.078, 0.088, 0.103], [0.215, 0.07, 0.074, 0.092], [0.243, 0.042, 0.044, 0.056], [0.25, 0.008, 0.008, 0.01]], far ? 8 : 12, 0, -1, 1);
var bl = L.brimLen || 0.07, bn = 8, prev = null, bd = L.flat ? 0.004 : 0.018;
if (L.patch) { if (!m.patch) m.patch = { t: patchTex() }; M.quad(m.patch, Hp([-0.026, 0.172, 0.094]), Hp([0.026, 0.172, 0.094]), Hp([0.024, 0.222, 0.079]), Hp([-0.024, 0.222, 0.079]), { n: rot([0, 0.2, 1], yaw, -pit, rol) }); }
for (i = 0; i <= bn; i++) { var ba = (i / bn - 0.5) * 2.3, bx = Math.sin(ba), bz = Math.cos(ba), ip = Hp([bx * 0.077, 0.152, bz * 0.09]), op = Hp([bx * 0.088, 0.143 - Math.abs(bx) * bd, bz * 0.092 + bl * Math.pow(bz > 0 ? bz : 0, 0.5)]); if (prev) { M.quad(m.brim, prev[1], op, ip, prev[0], { n: hu }); } prev = [ip, op]; }
if (L.tag) { if (!m.tag) { var tc = mk(32, 16), tx2 = tc.getContext('2d'); R(tx2, '#1a1517', 0, 0, 32, 16); tx2.strokeStyle = '#c8322c'; tx2.lineWidth = 2; tx2.beginPath(); for (i = 0; i < 24; i++) tx2.lineTo(4 + i, 7 + Math.sin(i * 1.3) * 2.6); tx2.stroke(); R(tx2, '#d8a03a', 5, 12, 22, 2); m.tag = { t: tc }; } M.quad(m.tag, Hp([0.028, 0.184, 0.091]), Hp([-0.028, 0.184, 0.091]), Hp([-0.026, 0.211, 0.0805]), Hp([0.026, 0.211, 0.0805]), { n: rot([0, 0.25, 1], yaw, -pit, rol) }); }
if (L.shades) [1, -1].forEach(function (s) {
var cc = [s * 0.034, 0.183, 0.094], pr = null, pts = [];
for (var j = 0; j < 9; j++) { var ga = j / 8 * 6.283, gx = cc[0] + Math.cos(ga) * 0.036; pts.push(Hp([gx, cc[1] + Math.sin(ga) * 0.027, 0.106 - Math.abs(gx) * Math.abs(gx) * 5.5])); }
for (j = 1; j < 8; j++) { var gn = rot([s * 0.3, 0.1, 1], yaw, -pit, rol); M.tri({ t: m.dark.t, two: true }, pts[0], pts[j], pts[j + 1], gn, gn, gn, [0, 0], [0, 0], [0, 0]); }
M.quad(m.shine, Hp([cc[0] - 0.018, 0.192, 0.1055]), Hp([cc[0] + 0.004, 0.194, 0.1055]), Hp([cc[0] + 0.001, 0.198, 0.1045]), Hp([cc[0] - 0.013, 0.197, 0.1045]), {});
M.chain(m.dark, [Hp([s * 0.063, 0.186, 0.08]), Hp([s * 0.084, 0.184, 0.03]), Hp([s * 0.084, 0.178, -0.02])], [0.005, 0.005, 0.004], 4, {});
});
if (L.shades) M.chain(m.dark, [Hp([-0.01, 0.186, 0.104]), Hp([0.01, 0.186, 0.104])], [0.005, 0.005], 4, {});
}
if (L.hood) M.chain(m.top, [sp(0.47, -0.075), sp(0.53, -0.095), sp(0.565, -0.07)], [[0.1, 0.045], [0.105, 0.05], [0.07, 0.03]], 8, { axis: rt, cap: true, v0: 30, v1: 40 });
if (L.chainN) M.chain(m.metal, [sp(0.52, 0.045), sp(0.44, 0.118), sp(0.4, 0.128)], [0.005, 0.004, 0.006], 4, { cap: true });
if (L.watch) { var wk = q.hl; M.chain(m.metal, [add(wk, [0, 0.02, -0.03], 1), add(wk, [0, 0.026, -0.05], 1)], [0.036, 0.036], 7, { axis: XX }); }
if (q.cane) { var cw = { t: K.solid('#4a3020') }, h0 = add(HL[0], [0.01, -0.02, 0.075], 1); M.chain(cw, [h0, [h0[0] + 0.01, 0.01, h0[2] + 0.07]], [0.012, 0.009], 6, { cap: true }); M.chain(cw, [add(h0, [0, 0.012, -0.055], 1), add(h0, [0, 0.022, 0.0], 1), add(h0, [0, 0.008, 0.045], 1)], [0.012, 0.014, 0.01], 6, { cap: true }); M.chain(m.metal, [add(h0, [0, -0.05, 0.003], 1), add(h0, [0, -0.075, 0.005], 1)], [0.0145, 0.0145], 6, {}); }
M.tip = -1;
if (q.cig) { var c0 = add(add(HR[0], HR[1], 0.115), [0.012, 0.012, 0.01], 1), cd = norm([0.2, 0.35, 1]), c1 = add(c0, cd, 0.075); M.chain({ t: K.solid('#efeade') }, [c0, c1], [0.0052, 0.0052], 4, { cap: true }); if (y ? y.lit : false) { M.chain({ t: K.solid('#ff7a30'), lit: true }, [c1, add(c1, cd, 0.01)], [0.0056, 0.005], 4, { cap: true }); M.tip = M.n - 2; } }
if (L.height) M.scale(from, L.height / 1.745);
return from;
}
function face(skin, hair, o) { var f = { skin: skin, hair: hair }; for (var k in o) f[k] = o[k]; return f; }
var LOOKS = {
victor: { seed: 4, height: 1.75, skin: '#c98f68', face: face('#c98f68', '#1c120d', { stache: 2, stubble: 0.22, lips: '#a8564c', seed: 3, tired: true }), hair: ['curly', '#1b120e'], cap: '#34343a', brim: '#1c1c20', brimLen: 0.062, shades: true, top: ['faded', '#1f1f22'], sleeve: 1, loose: 0.014, pants: ['denim', '#1d2430', 0.02], shoes: '#151515' },
mani: { seed: 11, tuft: 0.205, headW: 0.93, headL: 1.03, jawW: 0.9, nose: 0.94, height: 1.74, skin: '#d3a077', face: face('#d3a077', '#0f0b0b', { stache: 1, lips: '#c0625a', ring: true, brows: 2, seed: 8, tired: true }), hair: ['fringe', '#121015'], earring: true, top: ['print hem', '#131315'], sleeves: ['script', '#131315'], loose: 0.022, build: { sh: 0.166, chest: 0.95, waist: 0.93 }, pants: ['plain', '#20263a', 0.035], shoes: '#dcd8ce' },
ivan: { seed: 21, mop: [1.1, 0.012], headW: 0.95, headL: 1.07, jawW: 1.08, nose: 1.12, height: 1.9, skin: '#c08a5e', face: face('#c08a5e', '#120c0a', { lips: '#b4604e', seed: 12, tired: true, brows: 2, brow: '#1d1310' }), hair: ['curlymop', '#17100e'], stud: true, hood: true, top: ['hem three pocket', '#29282d'], sleeves: ['plain', '#29282d'], loose: 0.034, build: { sh: 0.176 }, pants: ['denim', '#3a4252', 0.036], shoes: '#dcd8ce' },
angel: { seed: 31, mop: [0.92, -0.014], headW: 1.0, headL: 0.98, jawW: 0.93, nose: 1.24, height: 1.83, skin: '#dcab88', face: face('#dcab88', '#1a1210', { lips: '#b56a5e', seed: 15, brows: 3, tired: true, stubble: 0.13 }), hair: ['curlymopback', '#1a1311'], stud: true, wchain: true, top: ['angel hem', '#a3a3a0'], sleeves: ['heather', '#a3a3a0'], hood: true, loose: 0.032, build: { sh: 0.166, chest: 0.93, waist: 0.92, arm: 0.92, leg: 0.95 }, pants: ['denim', '#17171a', 0.045], shoes: '#1a1a1c' },
orlando: { seed: 41, height: 1.88, skin: '#bd8259', face: face('#bd8259', '#120d0b', { stache: 1, goatee: 2, jaw: true, lips: '#a05a4e', seed: 18, smile: true }), hair: ['fade', '#120d0b'], jawW: 1.13, top: ['tank word', '#121214', '#bd8259'], sleeve: 0, ink: true, watch: true, build: { sh: 0.205, chest: 1.2, waist: 1.1, arm: 1.5, leg: 1.12, neck: 1.3, head: 1.03 }, pants: ['plain', '#17171a', 0.02], shoes: '#111113', sole: '#1c1c1e' }
};
LOOKS.chandler = { seed: 47, height: 1.84, skin: '#c08564', face: face('#c08564', '#2b2321', { full: 2, grin: true, tired: true, stache: 2, beard: '#2b2523', brow: '#2a201c', brows: 3, lips: '#a85a4c', old: 0.45, seed: 52, wide: 9.2 }), hair: ['shag', '#5f5a56'], headW: 1.12, headL: 1.0, jawW: 1.06, nose: 1.24, cap: '#6b6a4a', capKind: 'camo', brimLen: 0.068, tag: true, beardLen: 0.115, beardCol: ['#2f2a29', '#b6b2ac'], bandana: '#17914a', top: ['bluemark', '#5b5c64'], sleeve: 1, loose: 0.03, build: { sh: 0.196, chest: 1.13, waist: 1.16, arm: 1.12, leg: 1.08, neck: 1.1, belly: 0.035 }, pants: ['denim', '#23272f', 0.026], shoes: '#1a1a1c' };
LOOKS.karrey = { seed: 131, height: 1.82, skin: '#8f6142', face: face('#8f6142', '#120d0b', { lips: '#8a4c42', brows: 2, seed: 71, smile: true, specs: '#cfc9bc' }), hair: ['buzz', '#b98a45'], nose: 1.1, earring: true, top: ['krtee', '#f4efea'], over: 'redgrid', sleeves: ['redgrid', '#f4efea'], collar: '#d8241c', collarS: true, loose: 0.036, coat: 0.12, build: { sh: 0.178, arm: 1.04 }, pants: ['denim', '#23252c', 0.05], pockets: true, puffy: true, shoes: '#c01c22' };
LOOKS.bar1 = { seed: 101, height: 1.66, skin: '#b67d57', face: face('#b67d57', '#1a1110', { lash: true, brows: 1, lips: '#a0403c', seed: 61, wide: 8.8 }), hair: ['pony', '#1c1210'], headW: 0.97, nose: 0.95, top: ['apron', '#1b1b1f', '#6f5a3e'], sleeve: 1, loose: 0.01, earring: true, build: { sh: 0.152, chest: 0.94, waist: 0.92, arm: 0.86, leg: 0.98 }, pants: ['denim', '#1c2029', 0.02], shoes: '#141416' };
LOOKS.bar2 = { seed: 103, height: 1.8, skin: '#8a5a3e', face: face('#8a5a3e', '#120d0b', { goatee: 2, jaw: true, stubble: 0.3, brows: 2, lips: '#7a4238', seed: 63, specs: '#2a2420' }), hair: ['buzz', '#0f0c0b'], jawW: 1.06, nose: 1.15, top: ['plaid', '#33473f'], sleeve: 1, loose: 0.018, ink: true, build: { sh: 0.182, chest: 1.06, waist: 1.02, arm: 1.12, leg: 1.02, neck: 1.1 }, pants: ['plain', '#1c1c20', 0.025], shoes: '#1a1a1c' };
LOOKS.bar3 = { seed: 107, height: 1.73, skin: '#d2a37c', face: face('#d2a37c', '#5e2a1c', { stache: 1, brows: 2, lips: '#b0665a', seed: 67, smile: true }), hair: ['curly', '#4a261a'], headL: 1.03, top: ['stripe', '#d8d2c2', '#2b3340'], sleeve: 1, loose: 0.018, build: { sh: 0.165, chest: 0.94, waist: 0.92, arm: 0.92, leg: 0.95 }, pants: ['corduroy', '#3b3328', 0.03], shoes: '#5a4030' };
var COLD = {
guard: { seed: 51, height: 1.88, skin: '#6d4630', face: face('#6d4630', '#0e0b0a', { stubble: 0.4, lips: '#5a332a', seed: 23, brows: 2, tired: true }), hair: ['buzz', '#0f0c0b'], beanie: '#141417', headW: 1.05, jawW: 1.14, nose: 1.2, top: ['puffer', '#1d1d22'], loose: 0.04, coat: 0.12, build: { sh: 0.196, chest: 1.12, waist: 1.14, arm: 1.2, leg: 1.12, neck: 1.25, belly: 0.05 }, pants: ['plain', '#1a1b20', 0.03], shoes: '#111113', sole: '#26262a' },
andrea: { seed: 61, height: 1.61, skin: '#cf9d78', face: face('#cf9d78', '#17100f', { lash: true, brow: '#3a2a22', lips: '#a5564f', smile: true, seed: 27 }), hair: ['wavy', '#33231b'], headW: 1.04, jawW: 1.1, top: ['puffer under', '#1b1b20', '#a7a9ad'], loose: 0.026, coat: 0.05, build: { sh: 0.152, chest: 0.98, waist: 1.02, arm: 0.92, leg: 1.02 }, pants: ['denim', '#23262f', 0.022], shoes: '#1a1a1c', sole: '#d8d4ca' },
raylo: { seed: 71, height: 1.7, skin: '#ad7450', face: face('#ad7450', '#8d8780', { old: 1, tired: true, stache: 2, goatee: 2, beard: '#b9b2a6', brow: '#5a4a40', lips: '#8a4a40', seed: 33, wide: 9 }), hair: ['gray', '#7d7872'], headW: 0.97, headL: 1.04, nose: 1.32, cap: '#8fb6ae', brim: '#7fa49d', brimLen: 0.085, flat: true, patch: true, top: ['raylo', '#8d99cc'], sleeves: ['yoked', '#8d99cc'], collar: '#a9b3e0', gaiter: '#cfcabd', beads: ['#ece8de', '#141418', '#d9d4c8'], loose: 0.036, coat: 0.13, build: { sh: 0.17, chest: 0.98, waist: 1.0, arm: 1.02, leg: 0.92, belly: 0.008 }, pants: ['denim', '#2a2f3d', 0.03], shoes: '#1c1c20', sole: '#c9c5ba' },
tamalero: { seed: 81, height: 1.67, skin: '#9d6947', face: face('#9d6947', '#1c1614', { old: 0.7, stache: 2, stubble: 0.2, lips: '#8a4c3e', seed: 37 }), hair: ['short', '#1f1a18'], beanie: '#6e2226', headW: 1.05, jawW: 1.1, nose: 1.15, top: ['corduroy apron', '#7c2d2a', '#ded6c4'], scarf: '#3e4a3a', loose: 0.034, coat: 0.05, build: { sh: 0.168, chest: 1.04, waist: 1.12, belly: 0.05, arm: 1.05 }, pants: ['denim', '#2e3645', 0.026], shoes: '#3b2a1e', sole: '#241a14' }
};
Object.keys(COLD).forEach(function (k) { LOOKS[k] = COLD[k]; });
LOOKS.andrea2 = { seed: 61, height: 1.61, skin: '#cf9d78', face: LOOKS.andrea.face, hair: LOOKS.andrea.hair, headW: 1.04, jawW: 1.1, top: ['heather hem', '#a7a9ad'], loose: 0.028, build: LOOKS.andrea.build, pants: ['denim', '#39455c', 0.022], shoes: '#e4e0d6' };
LOOKS.guard2 = { seed: 51, height: 1.88, skin: '#6d4630', face: LOOKS.guard.face, hair: LOOKS.guard.hair, headW: 1.05, jawW: 1.14, nose: 1.2, beanie: '#141417', top: ['zip hem', '#1b1b1f'], loose: 0.026, build: LOOKS.guard.build, pants: LOOKS.guard.pants, shoes: '#111113', sole: '#26262a' };
LOOKS.paletero = { seed: 91, height: 1.71, skin: '#8e5b3b', face: face('#8e5b3b', '#2a2220', { old: 0.9, stubble: 0.25, stache: 1, beard: '#5a524c', lips: '#7f463a', seed: 39, tired: true }), hair: ['gray', '#4a433e'], headW: 0.96, headL: 1.05, nose: 1.25, cap: '#e9e4d6', brim: '#d6d0c0', brimLen: 0.075, top: ['apron', '#cfd8dc', '#f1ece0'], sleeve: 1, loose: 0.02, build: { sh: 0.16, chest: 0.93, waist: 0.95, arm: 0.92, leg: 0.92 }, pants: ['denim', '#5b6b80', 0.028], shoes: '#5a4636', sole: '#2a211a' };
LOOKS.cajera = { seed: 211, height: 1.55, skin: '#dfb18f', face: face('#dfb18f', '#17100f', { lash: true, brows: 1, brow: '#3a2620', lips: '#cc2434', smile: true, kind: true, old: 0.14, seed: 83, wide: 9.6, specs: '#7c3a3c' }), hair: ['ponyup', '#171214'], strand: '#3b2e2f', ponyLen: 0.27, headW: 1.07, headL: 0.96, jawW: 0.96, nose: 0.88, earring: true, stud: true, top: ['vneck hem', '#19191c', '#dfb18f'], sleeve: 1, loose: 0.014, build: { sh: 0.162, chest: 1.14, waist: 1.14, arm: 1.1, leg: 1.08, neck: 1.02, belly: 0.018, bust: 0.034 }, pants: ['plain', '#151517', 0.022], shoes: '#121214', sole: '#1b1b1d' };
LOOKS.taquero = { seed: 223, height: 1.72, skin: '#a9724d', face: face('#a9724d', '#17100d', { stubble: 0.16, brows: 2, lips: '#85483c', seed: 89, wide: 9.1, smile: true }), hair: ['short', '#17110f'], headW: 1.03, jawW: 1.05, nose: 1.08, cap: '#1d1e22', brim: '#131417', brimLen: 0.066, top: ['apron', '#8b8e93', '#19191c'], sleeve: 1, loose: 0.018, build: { sh: 0.18, chest: 1.06, waist: 1.08, arm: 1.08, belly: 0.012 }, pants: ['denim', '#1d2026', 0.02], shoes: '#121214', sole: '#1b1b1d' };
var SUMMER = [
{ skin: '#b9805a', hair: ['wavy', '#2a1a13'], top: ['plain', '#5a1f2c'], sleeve: 1, crop: true, pants: ['denim', '#5c6f8c', 0.03], w: 1, h: 1.6, b: [0.146, 0.88, 0.86, 0.78, 0.95, 0], f: [0.96, 1.0, 0.94, 0.9] },
{ skin: '#8f5d3f', hair: ['fade', '#120d0b'], top: ['jersey', '#d9d2c2', '#7a2226'], sleeve: 1, loose: 0.025, pants: ['plain', '#2b2b2f', 0.04], stache: 1, h: 1.77, b: [0.182, 1.08, 1.05, 1.15, 1.08, 0.02], f: [1.05, 0.98, 1.1, 1.15] },
{ skin: '#d6a67e', hair: ['bob', '#3a2016'], top: ['zip hem', '#1c1c20'], loose: 0.014, pants: ['denim', '#2a3342', 0.02], w: 1, h: 1.66, b: [0.15, 0.92, 0.9, 0.84, 0.98, 0], f: [1.0, 1.02, 1.0, 1.0] },
{ skin: '#a06c49', hair: ['curly', '#1a110d'], top: ['plaid', '#6f2f26'], loose: 0.022, pants: ['corduroy', '#4a4334', 0.035], stubble: 0.3, h: 1.72, b: [0.166, 0.95, 0.94, 0.95, 0.95, 0], f: [0.98, 1.03, 1.0, 1.2] },
{ skin: '#c4906a', hair: ['pony', '#241610'], top: ['tank', '#e2dccf', '#c4906a'], sleeve: 0, pants: ['plain', '#1b1b1f', 0.03], w: 1, h: 1.63, b: [0.152, 0.96, 0.98, 0.95, 1.08, 0.012], f: [1.03, 0.97, 1.05, 0.95] },
{ skin: '#7d5036', hair: ['buzz', '#0f0b0a'], top: ['hem pouch', '#25405a'], hood: true, loose: 0.022, pants: ['denim', '#1d222b', 0.03], h: 1.84, b: [0.17, 0.96, 0.9, 0.98, 0.96, 0], f: [0.95, 1.05, 1.02, 1.1] },
{ skin: '#cf9a72', hair: ['short', '#1a120e'], top: ['stripe', '#e0d9c8', '#2f4a3c'], sleeve: 1, loose: 0.02, pants: ['denim', '#6c7c90', 0.035], stache: 1, h: 1.69, b: [0.17, 1.03, 1.1, 1.02, 1.02, 0.035], f: [1.07, 0.96, 1.08, 1.05] },
{ skin: '#ad7650', hair: ['long', '#120c0c'], top: ['open', '#2a2a2e', '#b9b2a4'], sleeves: ['plain', '#2a2a2e'], loose: 0.016, pants: ['plain', '#33302c', 0.04], w: 1, h: 1.7, b: [0.148, 0.88, 0.84, 0.8, 0.92, 0], f: [0.94, 1.05, 0.95, 1.12], hairLen: 0.08 },
{ skin: '#956446', hair: ['fade', '#120d0b'], top: ['zip hem', '#4b5340'], loose: 0.024, pants: ['plain', '#1a1a1e', 0.03], cap: '#7f7864', brim: '#5f5a4a', h: 1.74, b: [0.176, 1.02, 0.98, 1.05, 1.0, 0], f: [1.02, 1.0, 1.05, 1.1], goatee: 1 },
{ skin: '#dcae88', hair: ['fringe', '#2a1a14'], top: ['faded', '#34343a'], sleeve: 1, loose: 0.018, pants: ['denim', '#3a4658', 0.03], h: 1.78, b: [0.156, 0.86, 0.84, 0.84, 0.88, 0], f: [0.94, 1.04, 0.92, 1.0] },
{ skin: '#a87350', hair: ['bob', '#0f0b0d'], top: ['stripe', '#26262b', '#a9a498'], sleeve: 2, loose: 0.012, pants: ['corduroy', '#6b4a34', 0.045], w: 1, h: 1.57, b: [0.15, 1.0, 1.06, 0.98, 1.1, 0.02], f: [1.07, 0.95, 1.1, 0.95], ring: true },
{ skin: '#b88560', hair: ['short', '#130e0c'], top: ['open', '#6a4a35', '#e0dacb'], sleeves: ['corduroy', '#6a4a35'], loose: 0.026, pants: ['plain', '#23232a', 0.035], stubble: 0.4, goatee: 1, h: 1.81, b: [0.18, 1.06, 1.08, 1.08, 1.04, 0.03], f: [1.04, 1.01, 1.12, 1.18] },
{ skin: '#a5704d', hair: ['braids', '#17100e'], top: ['floral', '#2f3f52', '#d8a8a0'], sleeve: 1, loose: 0.012, pants: ['denim', '#7c8ca4', 0.04], w: 1, h: 1.59, b: [0.15, 0.98, 1.0, 0.92, 1.04, 0.015], f: [1.02, 0.98, 1.02, 1.0] },
{ skin: '#b98660', hair: ['gray', '#8d8a86'], top: ['plaid', '#4a5a6a'], sleeve: 1, loose: 0.022, pants: ['denim', '#3b4656', 0.022], old: 0.9, stache: 2, specs: '#3a3330', h: 1.71, b: [0.172, 1.06, 1.16, 1.0, 0.98, 0.05], f: [1.03, 1.02, 1.06, 1.22] },
{ skin: '#6b442f', hair: ['curlymop', '#120d0c'], top: ['plain hem', '#c9893a'], sleeve: 1, loose: 0.024, pants: ['plain', '#3b3f34', 0.04], h: 1.8, b: [0.168, 0.94, 0.9, 0.96, 0.94, 0], f: [0.96, 1.03, 0.98, 1.12] },
{ skin: '#d9b08c', hair: ['bob', '#6e4630'], top: ['plain', '#e4ddce'], sleeve: 1, loose: 0.016, pants: ['corduroy', '#7a4a36', 0.05], w: 1, specs: '#5a2a22', h: 1.68, b: [0.156, 1.06, 1.12, 1.04, 1.14, 0.03], f: [1.06, 0.98, 1.06, 0.98] },
{ skin: '#c39370', hair: ['long', '#8a5a34'], top: ['tank', '#17171a', '#c39370'], sleeve: 0, pants: ['denim', '#20242e', 0.03], w: 1, ink: true, h: 1.65, b: [0.148, 0.9, 0.88, 0.82, 0.96, 0], f: [0.97, 1.02, 0.96, 0.94], hairLen: 0.02 },
{ skin: '#9a6846', hair: ['back', '#171110'], top: ['open', '#8d7f66', '#1f1f22'], sleeve: 1, loose: 0.026, pants: ['plain', '#2d2c30', 0.045], stache: 1, stubble: 0.25, h: 1.76, b: [0.168, 0.96, 0.94, 0.98, 0.96, 0], f: [0.98, 1.03, 1.02, 1.14] },
{ skin: '#c58e66', hair: ['gray', '#a9a49d'], top: ['heather zip', '#6f3a46'], loose: 0.022, pants: ['plain', '#3a3733', 0.018], w: 1, old: 0.8, specs: '#8a7a5a', h: 1.56, b: [0.156, 1.08, 1.16, 1.0, 1.06, 0.045], f: [1.05, 0.96, 1.05, 1.04] },
{ skin: '#83563a', hair: ['short', '#0f0c0b'], top: ['block hem', '#c7c1b2', '#33513f'], sleeves: ['plain', '#33513f'], sleeve: 1, loose: 0.03, pants: ['denim', '#8493a8', 0.045], h: 1.82, b: [0.186, 1.12, 1.18, 1.14, 1.1, 0.05], f: [1.08, 0.98, 1.14, 1.12], cap: '#8a2f2a', brim: '#6f2420' },
{ skin: '#e0b592', hair: ['wavy', '#8f3f2a'], top: ['stripe', '#3b2f45', '#8a7a9a'], sleeve: 2, loose: 0.014, pants: ['plain', '#1d1c20', 0.035], w: 1, ring: true, h: 1.71, b: [0.15, 0.92, 0.9, 0.84, 0.94, 0], f: [0.95, 1.04, 0.92, 0.98] },
{ skin: '#b17a55', hair: ['fringe', '#191211'], top: ['hem pocket', '#5d6b52'], sleeve: 1, loose: 0.028, pants: ['corduroy', '#29292c', 0.045], specs: '#1c1a19', h: 1.7, b: [0.16, 0.9, 0.88, 0.88, 0.9, 0], f: [0.97, 1.0, 0.95, 1.05] },
{ skin: '#75492f', hair: ['braids', '#0e0b0b'], top: ['plain', '#b8503a'], sleeve: 1, crop: true, pants: ['plain', '#4b4a3a', 0.05], w: 1, h: 1.73, b: [0.152, 0.92, 0.88, 0.88, 1.0, 0], f: [0.95, 1.04, 0.95, 1.05] },
{ skin: '#cc9a74', hair: ['curly', '#3b241a'], top: ['denim', '#5f7896'], sleeve: 2, loose: 0.03, pants: ['denim', '#23262e', 0.025], stubble: 0.35, stache: 2, h: 1.79, b: [0.174, 1.0, 1.02, 1.02, 0.98, 0.015], f: [1.0, 1.04, 1.04, 1.16] },
{ skin: '#a87552', hair: ['buzz', '#3a2a22'], top: ['stripe', '#d9d3c4', '#a23a30'], sleeve: 1, loose: 0.026, pants: ['plain', '#5a5546', 0.035], old: 0.5, stubble: 0.3, h: 1.66, b: [0.18, 1.12, 1.24, 1.08, 1.04, 0.07], f: [1.1, 0.95, 1.14, 1.1] },
{ skin: '#d4a27a', hair: ['pony', '#0f0c0d'], top: ['jersey', '#24304a', '#d9d2c2'], sleeve: 1, loose: 0.03, pants: ['denim', '#93a1b4', 0.045], w: 1, h: 1.62, b: [0.152, 0.96, 0.96, 0.9, 1.0, 0], f: [0.99, 0.98, 0.98, 0.96] }
];
var WINTER = [
{ skin: '#b9805a', hair: ['wavy', '#2a1a13'], top: ['puffer', '#7a2f38'], loose: 0.03, pants: ['denim', '#56688a', 0.03], w: 1, h: 1.61, b: [0.148, 0.94, 0.94, 0.86, 0.95, 0], f: [0.96, 1.0, 0.94, 0.9], beanie: '#d8cfbd' },
{ skin: '#8f5d3f', hair: ['fade', '#120d0b'], top: ['block', '#2a2c33', '#7c7f86'], coat: 0.04, loose: 0.036, pants: ['plain', '#33343a', 0.04], stache: 1, h: 1.77, b: [0.184, 1.08, 1.06, 1.12, 1.08, 0.02], f: [1.05, 0.98, 1.1, 1.15], cap: '#22283a', brim: '#1a1f2e' },
{ skin: '#d6a67e', hair: ['bob', '#3a2016'], top: ['corduroy', '#8a7152'], coat: 0.3, loose: 0.024, scarf: '#3d4a45', pants: ['plain', '#1d1d22', 0.01], w: 1, h: 1.67, b: [0.152, 0.94, 0.94, 0.88, 0.95, 0], f: [1.0, 1.02, 1.0, 1.0], shoes: '#2a1c16' },
{ skin: '#a06c49', hair: ['curly', '#1a110d'], top: ['plaid', '#53603f'], coat: 0.06, loose: 0.036, hood: true, pants: ['corduroy', '#4a4334', 0.035], stubble: 0.3, h: 1.72, b: [0.168, 0.98, 0.98, 1.0, 0.95, 0], f: [0.98, 1.03, 1.0, 1.2] },
{ skin: '#c4906a', hair: ['pony', '#241610'], top: ['puffer', '#26282e'], coat: 0.34, loose: 0.03, pants: ['plain', '#1b1b1f', 0.01], w: 1, h: 1.63, b: [0.154, 0.98, 1.0, 0.95, 1.05, 0.01], f: [1.03, 0.97, 1.05, 0.95], shoes: '#e6e1d6' },
{ skin: '#7d5036', hair: ['buzz', '#0f0b0a'], top: ['puffer', '#2d4a63'], loose: 0.04, pants: ['denim', '#1d222b', 0.03], h: 1.85, b: [0.172, 0.98, 0.92, 1.0, 0.96, 0], f: [0.95, 1.05, 1.02, 1.1], beanie: '#1c1d22', beanieUp: true },
{ skin: '#cf9a72', hair: ['short', '#1a120e'], top: ['open', '#5b5a4c', '#a33f34'], sleeves: ['corduroy', '#5b5a4c'], coat: 0.08, loose: 0.034, pants: ['denim', '#6c7c90', 0.035], stache: 1, h: 1.68, b: [0.172, 1.06, 1.14, 1.05, 1.02, 0.045], f: [1.07, 0.96, 1.08, 1.05], beanie: '#8a5a2a' },
{ skin: '#ad7650', hair: ['long', '#120c0c'], top: ['open', '#2a2a2e', '#b9b2a4'], sleeves: ['plain', '#2a2a2e'], coat: 0.36, loose: 0.026, scarf: '#7a2c2c', pants: ['plain', '#33302c', 0.04], w: 1, h: 1.71, b: [0.15, 0.9, 0.86, 0.84, 0.92, 0], f: [0.94, 1.05, 0.95, 1.12], hairLen: 0.08 },
{ skin: '#956446', hair: ['fade', '#120d0b'], top: ['zip hem', '#6b6250'], hood: true, coat: 0.02, loose: 0.036, pants: ['plain', '#1a1a1e', 0.035], cap: '#3a2a22', brim: '#2a1e18', h: 1.75, b: [0.178, 1.04, 1.0, 1.08, 1.0, 0.01], f: [1.02, 1.0, 1.05, 1.1], goatee: 1 },
{ skin: '#dcae88', hair: ['fringe', '#2a1a14'], top: ['corduroy zip', '#3f3a52'], coat: 0.04, loose: 0.026, pants: ['denim', '#3a4658', 0.03], h: 1.79, b: [0.158, 0.9, 0.88, 0.88, 0.88, 0], f: [0.94, 1.04, 0.92, 1.0], scarf: '#b9b1a0' },
{ skin: '#a87350', hair: ['bob', '#0f0b0d'], top: ['puffer', '#a08a5e'], loose: 0.04, crop: true, pants: ['corduroy', '#54382a', 0.045], w: 1, h: 1.57, b: [0.152, 1.02, 1.06, 1.0, 1.1, 0.02], f: [1.07, 0.95, 1.1, 0.95], beanie: '#2f3a34' },
{ skin: '#b88560', hair: ['short', '#130e0c'], top: ['block', '#6a4a35', '#2a2522'], coat: 0.1, loose: 0.036, pants: ['plain', '#23232a', 0.035], stubble: 0.4, goatee: 1, h: 1.82, b: [0.182, 1.08, 1.1, 1.1, 1.04, 0.035], f: [1.04, 1.01, 1.12, 1.18] },
{ skin: '#a5704d', hair: ['braids', '#17100e'], top: ['puffer', '#b86a78'], loose: 0.036, pants: ['denim', '#7c8ca4', 0.035], w: 1, h: 1.6, b: [0.152, 1.0, 1.02, 0.95, 1.04, 0.015], f: [1.02, 0.98, 1.02, 1.0], beanie: '#efe6d6' },
{ skin: '#b98660', hair: ['gray', '#8d8a86'], top: ['corduroy', '#4a3e30'], coat: 0.24, loose: 0.036, pants: ['denim', '#3b4656', 0.022], old: 0.9, stache: 2, specs: '#3a3330', h: 1.72, b: [0.174, 1.08, 1.16, 1.04, 0.98, 0.05], f: [1.03, 1.02, 1.06, 1.22], beanie: '#3a3f4a', scarf: '#6a5a4a' },
{ skin: '#6b442f', hair: ['curlymop', '#120d0c'], top: ['open', '#7a5a2c', '#26262b'], sleeves: ['corduroy', '#7a5a2c'], coat: 0.05, loose: 0.036, hood: true, pants: ['plain', '#3b3f34', 0.04], h: 1.81, b: [0.17, 0.98, 0.94, 1.0, 0.94, 0], f: [0.96, 1.03, 0.98, 1.12] },
{ skin: '#d9b08c', hair: ['bob', '#6e4630'], top: ['plain zip', '#6f2430'], coat: 0.32, loose: 0.028, pants: ['corduroy', '#2a2526', 0.03], w: 1, specs: '#5a2a22', h: 1.69, b: [0.158, 1.06, 1.12, 1.04, 1.1, 0.03], f: [1.06, 0.98, 1.06, 0.98], scarf: '#d8c9a8' },
{ skin: '#c39370', hair: ['long', '#8a5a34'], top: ['block', '#1b1b1f', '#3a3a42'], loose: 0.03, pants: ['denim', '#20242e', 0.03], w: 1, h: 1.66, b: [0.15, 0.94, 0.92, 0.88, 0.96, 0], f: [0.97, 1.02, 0.96, 0.94], hairLen: 0.02, collar: '#c9bfae' },
{ skin: '#9a6846', hair: ['back', '#171110'], top: ['denim', '#46586e'], coat: 0.02, loose: 0.036, hood: true, pants: ['plain', '#2d2c30', 0.045], stache: 1, stubble: 0.25, h: 1.77, b: [0.17, 1.0, 0.98, 1.02, 0.96, 0], f: [0.98, 1.03, 1.02, 1.14] },
{ skin: '#c58e66', hair: ['gray', '#a9a49d'], top: ['puffer', '#54415e'], coat: 0.26, loose: 0.034, pants: ['plain', '#3a3733', 0.018], w: 1, old: 0.8, specs: '#8a7a5a', h: 1.57, b: [0.158, 1.1, 1.18, 1.02, 1.06, 0.045], f: [1.05, 0.96, 1.05, 1.04], scarf: '#a8a08e' },
{ skin: '#83563a', hair: ['short', '#0f0c0b'], top: ['puffer', '#33513f'], loose: 0.044, pants: ['denim', '#8493a8', 0.045], h: 1.83, b: [0.188, 1.12, 1.18, 1.14, 1.1, 0.05], f: [1.08, 0.98, 1.14, 1.12], cap: '#8a2f2a', brim: '#6f2420' },
{ skin: '#e0b592', hair: ['wavy', '#8f3f2a'], top: ['corduroy', '#2f3b33'], coat: 0.3, loose: 0.026, pants: ['plain', '#1d1c20', 0.02], w: 1, ring: true, h: 1.72, b: [0.152, 0.94, 0.92, 0.88, 0.94, 0], f: [0.95, 1.04, 0.92, 0.98], beanie: '#a8472e' },
{ skin: '#b17a55', hair: ['fringe', '#191211'], top: ['hem pouch', '#5d6b52'], hood: true, loose: 0.036, pants: ['corduroy', '#29292c', 0.045], specs: '#1c1a19', h: 1.71, b: [0.162, 0.96, 0.94, 0.94, 0.9, 0], f: [0.97, 1.0, 0.95, 1.05] },
{ skin: '#75492f', hair: ['braids', '#0e0b0b'], top: ['under puffer', '#c9b48a', '#2a2a30'], sleeves: ['puffer', '#c9b48a'], loose: 0.036, pants: ['plain', '#4b4a3a', 0.05], w: 1, h: 1.74, b: [0.154, 0.96, 0.92, 0.92, 1.0, 0], f: [0.95, 1.04, 0.95, 1.05] },
{ skin: '#cc9a74', hair: ['curly', '#3b241a'], top: ['corduroy', '#6a4030'], coat: 0.1, loose: 0.036, pants: ['denim', '#23262e', 0.025], stubble: 0.35, stache: 2, h: 1.8, b: [0.176, 1.02, 1.04, 1.04, 0.98, 0.015], f: [1.0, 1.04, 1.04, 1.16], collar: '#d8cdb4', beanie: '#24262b', beanieUp: true },
{ skin: '#a87552', hair: ['buzz', '#3a2a22'], top: ['zip hem', '#7d7f84'], hood: true, coat: 0.03, loose: 0.04, pants: ['plain', '#5a5546', 0.035], old: 0.5, stubble: 0.3, h: 1.67, b: [0.182, 1.14, 1.26, 1.1, 1.04, 0.07], f: [1.1, 0.95, 1.14, 1.1], beanie: '#2f4a6a' },
{ skin: '#d4a27a', hair: ['pony', '#0f0c0d'], top: ['block', '#d8d0be', '#24304a'], coat: 0.03, loose: 0.036, pants: ['denim', '#93a1b4', 0.045], w: 1, h: 1.63, b: [0.154, 1.0, 1.0, 0.95, 1.0, 0], f: [0.99, 0.98, 0.98, 0.96], scarf: '#8a2f38' }
];
function finish(list, base) {
return list.map(function (L, i) {
var b = L.b, f = L.f; if (!L.shoes) { L.shoes = ['#d9d4c8', '#1d1d20', '#5a4030', '#e4e0d6', '#2a2a30', '#8a7a5e', '#33241c'][(i * 3 + base) % 7]; L.sole = i % 2 ? '#cfcabd' : '#1c1a18'; } L.seed = base + i * 7; L.height = L.h; L.headW = f[0]; L.headL = f[1]; L.jawW = f[2]; L.nose = f[3];
L.face = face(L.skin, L.hair[1], { seed: base + 10 + i, stache: L.stache, stubble: L.stubble, goatee: L.goatee, ring: L.ring, lash: L.w, old: L.old, specs: L.specs, beard: L.old ? sh2(L.hair[1]) : null, freckle: i % 5 ? 0 : 1, smile: i % 3 ? 0 : 1, tired: i % 4 ? 0 : 1, wide: 8.4 + (i % 3) * 0.5, brows: L.w ? 1 : 2, lips: L.w ? ['#a84a48', '#8e4a44', '#b05a50'][i % 3] : '#955246' });
L.build = { sh: b[0], chest: b[1], waist: b[2], arm: b[3], leg: b[4], belly: b[5] };
return L;
});
}
var CROWD = finish(SUMMER, 50), COATS = finish(WINTER, 50);
var CM = null;
function cartMats() {
if (CM) return CM; var r = rng(18);
function sign(w, h, bg, ink, word, tape) { var c = mk(w, h), x = c.getContext('2d'); R(x, bg, 0, 0, w, h); for (var i = 0; i < 60; i++) { x.globalAlpha = 0.18; R(x, r() < 0.5 ? '#000000' : '#ffffff', r() * w, r() * h, 1 + r() * 6, 1); } x.globalAlpha = 1; x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold ' + Math.round(w * 0.19) + 'px "Comic Sans MS","Marker Felt",Arial'; x.save(); x.translate(w / 2, h / 2 + 1); x.rotate(tape ? -0.035 : 0); x.fillText(word, 0, 0, w - 14); x.restore(); if (tape) { R(x, '#b9b39f', 0, 0, 9, 4); R(x, '#b9b39f', w - 9, 0, 9, 4); } return { t: c }; }
var um = mk(64, 16), ux = um.getContext('2d'); ['#b03a30', '#e8dfc8', '#2f6a58', '#e8dfc8', '#b03a30', '#e8dfc8', '#2f6a58', '#e8dfc8'].forEach(function (c, i) { R(ux, c, i * 8, 0, 8, 16); });
var st = mk(64, 32), sx = st.getContext('2d'); R(sx, '#f0ece0', 0, 0, 64, 32); [['#d8483a', 6], ['#e8a23a', 17], ['#6aa84a', 28], ['#e06a9a', 39], ['#7a4a2a', 50]].forEach(function (p) { R(sx, p[0], p[1], 6, 8, 12); R(sx, sh(p[0], 1.3), p[1] + 1, 7, 2, 10); R(sx, '#c9a878', p[1] + 3, 18, 2, 6); });
var tub = mk(32, 32), tx = tub.getContext('2d'); for (var i = 0; i < 32; i++) R(tx, sh('#b9bcc2', 0.6 + Math.abs(Math.sin(i / 32 * 6.28)) * 0.6), i, 0, 1, 32); R(tx, '#8a8d94', 0, 6, 32, 1);
CM = { umb: { t: um, two: true }, sticker: { t: st }, steel: { t: tub }, frame: { t: K.solid('#5a5d63') }, red: { t: cloth('plain', '#a8322a') }, blue: { t: cloth('plain', '#2c5a8a') }, white: { t: cloth('plain', '#e9e5da') }, wheel: { t: K.solid('#17171a'), two: true }, foil: { t: cloth('heather', '#c9ccd0') }, cloth: { t: cloth('plaid', '#b06a5a') }, tam: sign(128, 64, '#c9a877', '#8a1f1a', 'TAMALES', true), pal: sign(128, 32, '#f3efe4', '#b02a3a', 'PALETAS', false), bell: { t: K.solid('#c9a24a') } };
return CM;
}
function wheel(M, m, x, z, rad) { var k, a, p = []; for (k = 0; k <= 12; k++) { a = k / 12 * 6.2832; p.push([x + Math.cos(a) * rad, rad + Math.sin(a) * rad, z]); } M.chain(m.wheel, p, p.map(function () { return 0.018; }), 5, { axes: p.map(function () { return [0, 0, 1]; }) }); for (k = 0; k < 4; k++) { a = k * 0.785; M.chain(m.steel, [[x - Math.cos(a) * rad, rad - Math.sin(a) * rad, z], [x + Math.cos(a) * rad, rad + Math.sin(a) * rad, z]], [0.005, 0.005], 4, {}); } }
function cart(M, cold) {
var m = cartMats(), X = -0.42, W2 = 1.12, x0 = X - W2, z0 = -0.22, z1 = 0.36, k;
if (cold) {
M.box(m.frame, x0, X, 0.42, 0.46, z0, z1, {}); [[x0 + 0.02, z0 + 0.02], [X - 0.02, z0 + 0.02], [x0 + 0.02, z1 - 0.02], [X - 0.02, z1 - 0.02]].forEach(function (c) { M.chain(m.frame, [[c[0], 0.12, c[1]], [c[0], 0.86, c[1]]], [0.013, 0.013], 4, {}); });
M.box(m.frame, x0, X, 0.84, 0.87, z0, z1, {});
M.box(m.blue, x0 + 0.06, x0 + 0.5, 0.46, 0.76, z0 + 0.05, z1 - 0.05, {}); M.box(m.white, x0 + 0.05, x0 + 0.51, 0.76, 0.82, z0 + 0.04, z1 - 0.04, {});
M.lathe(m.steel, X - 0.34, 0.07, [[0.21, 0.87], [0.215, 1.2], [0.225, 1.21], [0.225, 1.23]], 14); M.disc(m.foil, X - 0.34, 1.235, 0.07, 0.22, 14); M.lathe(m.cloth, X - 0.34, 0.07, [[0.235, 1.14], [0.232, 1.24], [0.12, 1.28], [0.01, 1.285]], 12);
M.lathe(m.red, X - 0.83, 0.05, [[0.13, 0.87], [0.135, 1.12]], 12); M.lathe(m.white, X - 0.83, 0.05, [[0.14, 1.12], [0.14, 1.17], [0.01, 1.18]], 12);
M.quad(m.tam, [X - 0.02, 0.46, z1 + 0.02], [x0 + 0.12, 0.46, z1 + 0.02], [x0 + 0.12, 0.83, z1 + 0.012], [X - 0.02, 0.83, z1 + 0.012], { n: [0, 0, 1], uv: [0, 0, 128, 64] });
M.chain(m.steel, [[x0 + 0.08, 0.46, z0 + 0.03], [x0 + 0.08, 2.2, z0 + 0.03]], [0.013, 0.013], 5, {}); M.lathe(m.umb, x0 + 0.08, z0 + 0.03, [[0.82, 1.9], [0.8, 1.94], [0.44, 2.13], [0.02, 2.24]], 16, {});
wheel(M, m, x0 + 0.16, z1 - 0.02, 0.12); wheel(M, m, X - 0.16, z1 - 0.02, 0.12); wheel(M, m, x0 + 0.16, z0 + 0.02, 0.12); wheel(M, m, X - 0.16, z0 + 0.02, 0.12);
} else {
M.box(m.white, x0, X, 0.4, 0.9, z0, z1, {}); M.box(m.steel, x0 - 0.015, X + 0.015, 0.9, 0.93, z0 - 0.015, z1 + 0.015, {}); M.box(m.white, x0 + 0.12, x0 + 0.5, 0.93, 0.96, z0 + 0.1, z1 - 0.1, {}); M.box(m.steel, x0 + 0.27, x0 + 0.35, 0.96, 0.985, 0.04, 0.08, {});
M.quad(m.pal, [X - 0.06, 0.62, z1 + 0.004], [x0 + 0.06, 0.62, z1 + 0.004], [x0 + 0.06, 0.88, z1 + 0.004], [X - 0.06, 0.88, z1 + 0.004], { n: [0, 0, 1], uv: [0, 0, 128, 32] }); M.quad(m.sticker, [X - 0.12, 0.41, z1 + 0.004], [x0 + 0.12, 0.41, z1 + 0.004], [x0 + 0.12, 0.61, z1 + 0.004], [X - 0.12, 0.61, z1 + 0.004], { n: [0, 0, 1], uv: [0, 0, 64, 32] });
M.box(m.red, x0 - 0.002, X + 0.002, 0.4, 0.44, z0 - 0.002, z1 + 0.006, {});
M.chain(m.steel, [[X, 0.86, z0 + 0.06], [X + 0.12, 1.0, z0 + 0.06], [X + 0.12, 1.0, z1 - 0.06], [X, 0.86, z1 - 0.06]], [0.013, 0.013, 0.013, 0.013], 5, {});
M.chain(m.steel, [[x0 + 0.06, 0.93, z1 - 0.05], [x0 + 0.06, 1.14, z1 - 0.05], [X - 0.06, 1.14, z1 - 0.05], [X - 0.06, 0.93, z1 - 0.05]], [0.008, 0.008, 0.008, 0.008], 4, {}); for (k = 0; k < 5; k++) M.lathe(m.bell, x0 + 0.24 + k * 0.16, z1 - 0.05, [[0.034, 1.06], [0.026, 1.1], [0.008, 1.125]], 7);
wheel(M, m, x0 + 0.3, z1 + 0.03, 0.27); wheel(M, m, x0 + 0.3, z0 - 0.03, 0.27); wheel(M, m, X - 0.14, 0.07, 0.12);
}
}
window.__vicBodies = { build: build, LOOKS: LOOKS, CROWD: CROWD, COATS: COATS, POSES: P, cloth: cloth, cart: cart, tumbler: tumbler, bottle: bottle, shaker: shaker, wares: wares };
})();
(function () {
if (window.__vicPunch) return;
function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rng(s) { return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sh(c, f) { var a = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; return 'rgb(' + a.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')'; }
function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
function pk(r, a) { return a[Math.floor(r() * a.length)]; }
function paint(w, h, f) { var c = mk(w, h); f(c.getContext('2d'), w, h); return c; }
function speck(x, w, h, col, n, r, a, b, sz) { for (var i = 0; i < n; i++) { x.globalAlpha = 0.5; R(x, sh(col, a + r() * (b - a)), r() * w, r() * h, 1 + r() * sz, 1 + r() * sz * 0.6); } x.globalAlpha = 1; }
function materials(E) {
var r = rng(1886), r2 = rng(727), T = {};
T.panel = paint(256, 128, function (x, w, h) {
var bx = 0;
while (bx < w) {
var bw = Math.min(w - bx, 9 + Math.floor(r() * 7)), col = pk(r, ['#a8623a', '#b56d40', '#9a5732', '#bd7a4a', '#a45d38', '#8f4f2e']), i;
R(x, col, bx, 0, bw, h);
for (i = 0; i < 9; i++) { x.globalAlpha = 0.3; x.strokeStyle = sh(col, 0.6 + r() * 0.75); x.lineWidth = 1; x.beginPath(); var gx = bx + 1 + r() * (bw - 2), gy = r() * h * 0.6; x.moveTo(gx, gy); x.quadraticCurveTo(gx + (r() - 0.5) * 4, gy + 25, gx + (r() - 0.5) * 2, gy + 40 + r() * 50); x.stroke(); }
x.globalAlpha = 1;
for (i = 0; i < 3; i++) if (r() < 0.62) { var kx = bx + bw / 2 + (r() - 0.5) * 4, ky = r() * h; x.fillStyle = sh(col, 0.42); x.beginPath(); x.ellipse(kx, ky, 1.4, 2.4, 0, 0, 7); x.fill(); x.strokeStyle = sh(col, 0.66); x.beginPath(); x.ellipse(kx, ky, 2.8, 4.6, 0, 0, 7); x.stroke(); }
R(x, '#3a1a0c', bx, 0, 1, h); R(x, sh(col, 1.18), bx + 1, 0, 1, h);
bx += bw;
}
});
T.floor = paint(256, 256, function (x) {
for (var j = 0; j < 8; j++) for (var i = 0; i < 8; i++) {
var c = (i + j) % 2 ? pk(r, ['#a8806a', '#b48c74', '#97705c', '#ad8a72', '#a0745e']) : pk(r, ['#434b42', '#3b4441', '#5b5140', '#4a5145', '#635642', '#39403f']);
R(x, c, i * 32, j * 32, 32, 32);
x.save(); x.beginPath(); x.rect(i * 32, j * 32, 32, 32); x.clip();
for (var k = 0; k < 16; k++) { x.globalAlpha = 0.2; x.fillStyle = sh(c, 0.6 + r() * 0.9); x.beginPath(); x.ellipse(i * 32 + r() * 32, j * 32 + r() * 32, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, 7); x.fill(); }
x.globalAlpha = 1; x.restore();
R(x, 'rgba(18,12,8,0.75)', i * 32, j * 32, 32, 1); R(x, 'rgba(18,12,8,0.75)', i * 32, j * 32, 1, 32); R(x, 'rgba(255,230,200,0.10)', i * 32 + 1, j * 32 + 1, 30, 1);
}
});
T.ceil = paint(128, 128, function (x, w, h) { R(x, '#29262a', 0, 0, w, h); speck(x, w, h, '#29262a', 420, r2, 0.72, 1.3, 5); for (var i = 0; i < 26; i++) { x.globalAlpha = 0.22; x.strokeStyle = i % 2 ? '#3d383c' : '#1a181b'; x.lineWidth = 1 + r2() * 2; x.beginPath(); x.arc(r2() * w, r2() * h, 6 + r2() * 20, r2() * 6, r2() * 6 + 1.6); x.stroke(); } x.globalAlpha = 1; }); for (var burn = 0; burn < 1500; burn++) r();
T.leather = paint(64, 64, function (x, w, h) { for (var i = 0; i < w; i++) { var q = Math.sin(((i % 16) + 0.5) / 16 * 3.1416); R(x, sh('#3b3a40', 0.18 + Math.pow(q, 1.5) * 0.95), i, 0, 1, h); if ((i % 16) - 5) continue; x.globalAlpha = 0.5; R(x, '#8d8c98', i, 6, 1, 44); x.globalAlpha = 1; } R(x, 'rgba(0,0,0,0.6)', 0, 0, w, 3); R(x, 'rgba(0,0,0,0.45)', 0, 58, w, 6); });
T.redv = paint(32, 32, function (x, w, h) { R(x, '#7e1d20', 0, 0, w, h); speck(x, w, h, '#7e1d20', 90, r2, 0.75, 1.35, 4); });
T.vinyl = paint(32, 32, function (x, w, h) { R(x, '#2a292e', 0, 0, w, h); speck(x, w, h, '#2a292e', 90, r, 0.7, 1.4, 4); });
T.tuft = paint(128, 64, function (x, w, h) {
var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b54a2a'); g.addColorStop(1, '#8c3018'); x.fillStyle = g; x.fillRect(0, 0, w, h); speck(x, w, h, '#a43f22', 260, r, 0.7, 1.3, 4);
for (var j = 0; j < 5; j++) for (var i = -1; i < 9; i++) { var X = i * 16 + (j % 2) * 8, Y = 5 + j * 12; x.strokeStyle = 'rgba(60,14,4,0.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 8, Y + 12); x.moveTo(X, Y); x.lineTo(X - 8, Y + 12); x.stroke(); x.strokeStyle = 'rgba(255,150,110,0.35)'; x.beginPath(); x.moveTo(X + 1, Y); x.lineTo(X + 9, Y + 12); x.stroke(); R(x, '#4a1408', X - 1, Y - 1, 3, 3); R(x, '#e08a62', X, Y - 1, 1, 1); }
R(x, '#d06a44', 0, 0, w, 2); R(x, '#5a1c0c', 0, 2, w, 1);
x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(64, 63, 24, 9, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
});
T.sofa = paint(128, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6d5a30'); g.addColorStop(1, '#46401f'); x.fillStyle = g; x.fillRect(0, 0, w, h); speck(x, w, h, '#5c5029', 260, r2, 0.65, 1.35, 4); for (var j = 0; j < 5; j++) for (var i = -1; i < 9; i++) { var X = i * 16 + (j % 2) * 8, Y = 5 + j * 12; x.strokeStyle = 'rgba(24,18,4,0.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 8, Y + 12); x.moveTo(X, Y); x.lineTo(X - 8, Y + 12); x.stroke(); x.strokeStyle = 'rgba(190,170,100,0.3)'; x.beginPath(); x.moveTo(X + 1, Y); x.lineTo(X + 9, Y + 12); x.stroke(); R(x, '#241c08', X - 1, Y - 1, 3, 3); } });
T.sofap = paint(32, 32, function (x, w, h) { R(x, '#584c28', 0, 0, w, h); speck(x, w, h, '#584c28', 110, r2, 0.65, 1.35, 5); });
T.brick = paint(64, 64, function (x, w, h) { R(x, '#6e5a4a', 0, 0, w, h); for (var j = 0; j < 11; j++) for (var i = -1; i < 5; i++) { var c = pk(r2, ['#8a5238', '#9b5f42', '#7a4630', '#a56a4c', '#6b4232', '#93705a']); R(x, c, i * 16 + (j % 2) * 8 + 1, j * 6, 15, 5); R(x, sh(c, 1.2), i * 16 + (j % 2) * 8 + 1, j * 6, 15, 1); } });
T.land = paint(128, 96, function (x, w, h) { R(x, '#7a4526', 0, 0, w, h); R(x, '#b98a4c', 3, 3, w - 6, h - 6); R(x, '#cfc3a6', 6, 6, w - 12, h - 12); x.save(); x.beginPath(); x.rect(20, 17, 88, 62); x.clip(); var g = x.createLinearGradient(0, 17, 0, 79); g.addColorStop(0, '#a4a8a4'); g.addColorStop(1, '#6a706e'); x.fillStyle = g; x.fillRect(20, 17, 88, 62); x.fillStyle = '#4b5250'; x.beginPath(); x.moveTo(20, 40); x.lineTo(38, 24); x.lineTo(52, 27); x.lineTo(66, 34); x.lineTo(88, 40); x.lineTo(108, 43); x.lineTo(108, 48); x.lineTo(20, 48); x.fill(); R(x, '#8f9794', 20, 48, 88, 10); for (var i = 0; i < 9; i++) R(x, '#b4bab4', 24 + r2() * 70, 49 + r2() * 8, 8 + r2() * 12, 1); x.fillStyle = '#2b302e'; x.beginPath(); x.moveTo(20, 60); x.quadraticCurveTo(50, 52, 76, 60); x.lineTo(108, 56); x.lineTo(108, 80); x.lineTo(20, 80); x.fill(); x.strokeStyle = '#1d2220'; x.lineWidth = 2; x.beginPath(); x.moveTo(84, 66); x.quadraticCurveTo(86, 54, 78, 46); x.moveTo(84, 54); x.lineTo(94, 44); x.stroke(); x.fillStyle = '#262c29'; [[76, 44, 9], [92, 42, 10], [84, 40, 8]].forEach(function (q) { x.beginPath(); x.ellipse(q[0], q[1], q[2], q[2] * 0.45, 0, 0, 7); x.fill(); }); x.restore(); });
T.books = paint(64, 32, function (x, w, h) { R(x, '#160c08', 0, 0, w, h); for (var b = 0; b < w;) { var bw = 3 + Math.floor(r2() * 4), bh = 20 + r2() * 11, c = pk(r2, ['#6a2a1e', '#8a7a4a', '#2f4a4a', '#b0a078', '#3a3a5a', '#7a4a24', '#1e2a22']); R(x, c, b, h - bh, bw, bh); R(x, sh(c, 1.4), b, h - bh, 1, bh); R(x, '#d8c890', b + 1, h - bh + 4, Math.max(1, bw - 2), 1); b += bw; } });
T.puff = paint(64, 64, function (x, w, h) { for (var i = 0; i < 64; i++) { var up = 0.5 + 0.5 * Math.cos(i / 64 * 6.2832); R(x, up > 0.42 ? sh('#c9a04a', 0.78 + up * 0.42) : sh('#efe3c2', 0.8 + up * 0.55), i, 0, 1, 64); } for (i = 0; i < 64; i++) { var u = ((r2() - 0.5) * 34 + 64) % 64, v = 8 + r2() * 52; x.fillStyle = r2() < 0.6 ? '#5a3a1c' : '#7d5526'; x.beginPath(); x.ellipse(u, v, 1.2 + r2() * 1.6, 1.2 + r2() * 1.8, 0, 0, 7); x.fill(); } });
T.redseat = paint(32, 32, function (x, w, h) { R(x, '#a23c20', 0, 0, w, h); speck(x, w, h, '#a23c20', 80, r, 0.75, 1.3, 4); });
T.granite = paint(64, 64, function (x, w, h) { R(x, '#a8a4a4', 0, 0, w, h); for (var i = 0; i < 2600; i++) R(x, pk(r, ['#5a5660', '#d8d4d0', '#77737a', '#efeae4', '#3c3a42']), r() * w, r() * h, 1, 1); });
function wood(w, h, col, a) { return paint(w, h, function (x) { R(x, col, 0, 0, w, h); for (var i = 0; i < h * 1.6; i++) { x.globalAlpha = a || 0.35; R(x, sh(col, 0.55 + r()), r() * w * 0.7 - 6, r() * h, 12 + r() * w * 0.7, 1); } x.globalAlpha = 1; }); }
T.round = wood(64, 64, '#9c3a22'); T.dark = wood(64, 64, '#4a2616'); T.hood = wood(64, 64, '#5e3420'); T.black = paint(16, 16, function (x) { R(x, '#1d1c20', 0, 0, 16, 16); speck(x, 16, 16, '#1d1c20', 30, r, 0.7, 1.5, 3); });
T.table = paint(128, 64, function (x, w, h) { for (var b = 0; b < 4; b++) { var c = pk(r, ['#7a3a20', '#6c3019', '#824226', '#743620']); R(x, c, 0, b * 16, w, 16); for (var i = 0; i < 26; i++) { x.globalAlpha = 0.35; R(x, sh(c, 0.5 + r()), r() * w - 10, b * 16 + r() * 16, 14 + r() * 50, 1); } x.globalAlpha = 1; R(x, '#2c0f06', 0, b * 16, w, 1); } });
T.barfront = paint(128, 64, function (x, w, h) { R(x, '#3a1d12', 0, 0, w, h); for (var i = 0; i < 4; i++) { R(x, '#2a130b', i * 32 + 3, 8, 26, 48); R(x, '#4b2818', i * 32 + 6, 12, 20, 40); R(x, '#6a3c26', i * 32 + 3, 8, 26, 1); R(x, '#160904', i * 32 + 3, 55, 26, 1); } speck(x, w, h, '#3a1d12', 200, r, 0.6, 1.5, 5); R(x, '#120806', 0, 58, w, 6); });
T.flute = paint(32, 32, function (x, w, h) { for (var i = 0; i < w; i++) R(x, sh('#6a3c24', 0.35 + Math.abs(Math.sin(i / 8 * 3.1416)) * 0.85), i, 0, 1, h); });
T.shelf = paint(128, 128, function (x, w, h) {
R(x, '#1c0f0a', 0, 0, w, h);
for (var s = 0; s < 3; s++) {
var y = 40 + s * 42, g = x.createLinearGradient(0, y - 38, 0, y); g.addColorStop(0, 'rgba(255,170,80,0)'); g.addColorStop(1, 'rgba(255,170,80,0.42)'); x.fillStyle = g; x.fillRect(0, y - 38, w, 38);
for (var b = 2; b < w - 4;) { var bw = 4 + Math.floor(r() * 3), bh = 16 + r() * 13, c = pk(r, ['#7d9a3c', '#b8641e', '#d9c077', '#3f6d86', '#8f2a24', '#e6dcc4', '#c78a34', '#2f5a3a', '#5b2c1a']); R(x, c, b, y - bh, bw, bh); R(x, sh(c, 1.5), b + 1, y - bh + 2, 1, bh - 3); R(x, sh(c, 0.6), b + bw - 1, y - bh, 1, bh); R(x, sh(c, 0.75), b + bw / 2 - 1, y - bh - 6, 2, 6); R(x, pk(r, ['#f0e8d4', '#d8c49a', '#1e1a18', '#b03a2a']), b, y - bh * 0.6, bw, bh * 0.3); b += bw + 1 + Math.floor(r() * 3); }
R(x, '#6a3f24', 0, y, w, 2); R(x, '#241208', 0, y + 2, w, 2);
}
});
T.tank = paint(256, 64, function (x, w, h) {
var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f8cff'); g.addColorStop(0.14, '#3a49ea'); g.addColorStop(0.7, '#2a22b4'); g.addColorStop(1, '#241a86'); x.fillStyle = g; x.fillRect(0, 0, w, h);
var i, k; for (i = 0; i < 12; i++) { x.globalAlpha = 0.1; x.fillStyle = '#b8ccff'; x.beginPath(); var bx = r() * w; x.moveTo(bx, 0); x.lineTo(bx + 5, 0); x.lineTo(bx + 16, h); x.lineTo(bx - 4, h); x.fill(); } x.globalAlpha = 1;
function rock(cx, ww, hh) { for (k = 0; k < 46; k++) { var q = r(), yy = h - 3 - q * hh, wd = ww * (1 - q * 0.62); x.fillStyle = pk(r, ['#cfc8ee', '#a79fd6', '#e9e2fb', '#8a80c4', '#d9b9e4']); x.beginPath(); x.ellipse(cx + (r() - 0.5) * wd, yy, 1.5 + r() * 3, 1 + r() * 2.4, r() * 3, 0, 7); x.fill(); } }
function frond(cx, hh, c) { for (k = 0; k < hh; k += 2) { var s = Math.sin(k * 0.4 + cx) * 1.5; R(x, sh(c, 0.7 + r() * 0.7), cx + s, h - 3 - k, 1, 2); R(x, c, cx + s - 2 - r(), h - 3 - k, 2, 1); R(x, sh(c, 1.2), cx + s + 1, h - 4 - k, 2 + r(), 1); } }
[[26, 26, 20], [66, 20, 26], [104, 16, 42], [138, 30, 18], [176, 22, 27], [214, 30, 19], [244, 14, 24]].forEach(function (q) { rock(q[0], q[1], q[2]); });
[[12, 34, '#3fae5a'], [40, 42, '#4fc46a'], [47, 33, '#37985a'], [80, 36, '#e05a8a'], [88, 28, '#c8487a'], [120, 30, '#45b867'], [156, 36, '#3fae5a'], [192, 40, '#55c870'], [200, 30, '#d05a9a'], [230, 38, '#43b062']].forEach(function (q) { frond(q[0], q[1], q[2]); });
R(x, '#f1ecfb', 0, h - 4, w, 4); for (i = 0; i < 60; i++) R(x, '#c2b8e6', r() * w, h - 4 + r() * 4, 2, 1);
R(x, '#e8f0ff', 0, 0, w, 1); R(x, '#a9bcff', 0, 1, w, 1);
});
T.orange = paint(64, 64, function (x, w, h) { R(x, '#a9582f', 0, 0, w, h); speck(x, w, h, '#a9582f', 260, r, 0.86, 1.12, 7); });
T.olive = paint(64, 64, function (x, w, h) { R(x, '#7b6a34', 0, 0, w, h); speck(x, w, h, '#7b6a34', 220, r, 0.85, 1.14, 7); });
T.tile = paint(64, 16, function (x, w, h) { R(x, '#d6ccb4', 0, 0, w, h); for (var i = 0; i < 4; i++) { R(x, sh('#d6ccb4', 0.9 + r() * 0.15), i * 16, 0, 15, h); R(x, '#8d8268', i * 16 + 15, 0, 1, h); } R(x, '#efe7d2', 0, 0, w, 1); });
[0, 1, 2].forEach(function (n) {
T['print' + n] = paint(64, 128, function (x, w, h) {
R(x, '#1a0f0a', 0, 0, w, h); R(x, '#e4d6b4', 4, 4, w - 8, h - 8);
function fly(cx, cy, s, a, c1, c2) {
x.save(); x.translate(cx, cy); x.rotate(a);
[1, -1].forEach(function (d) {
x.save(); x.scale(d, 1);
x.fillStyle = c1; x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(s * 0.5, -s * 0.9, s * 1.25, -s * 0.85, s * 1.1, -s * 0.25); x.quadraticCurveTo(s * 0.8, s * 0.1, 0, 1); x.fill();
x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 0.8, s * 0.1, s * 0.85, s * 0.6, s * 0.5, s * 0.85); x.quadraticCurveTo(s * 0.2, s * 0.8, 0, 2); x.fill();
x.fillStyle = c2; for (var i = 0; i < 5; i++) { x.beginPath(); x.ellipse(s * (0.35 + i * 0.13), -s * (0.32 + (i % 2) * 0.17), s * 0.09, s * 0.05, 0.5, 0, 7); x.fill(); } x.beginPath(); x.ellipse(s * 0.42, s * 0.42, s * 0.14, s * 0.1, 0.7, 0, 7); x.fill();
x.restore();
});
R(x, '#140c08', -1, -s * 0.4, 2, s * 0.9); x.restore();
}
var C = [['#2a1c18', '#d8b478'], ['#a04a1c', '#2a1410'], ['#37506e', '#d9d2b8'], ['#1c1614', '#c8652a'], ['#b07a2c', '#241610']], P = [[[31, 30, 23, 0.16], [33, 68, 21, -0.14], [31, 103, 19, 0.1]], [[33, 28, 21, -0.18], [31, 66, 24, 0.08], [33, 103, 18, -0.1]], [[31, 28, 20, 0.12], [33, 64, 23, -0.16], [31, 102, 21, 0.1]]][n];
P.forEach(function (p, i) { var c = C[(i * 2 + n * 3) % 5]; fly(p[0], p[1], p[2], p[3], c[0], c[1]); });
});
});
T.ship = paint(64, 64, function (x) {
x.strokeStyle = '#2e1a10'; x.lineWidth = 2; x.beginPath(); [[14, 14], [32, 2], [50, 14]].forEach(function (m) { x.moveTo(m[0], 50); x.lineTo(m[0], m[1]); }); x.moveTo(32, 2); x.lineTo(1, 44); x.moveTo(50, 14); x.lineTo(63, 44); x.stroke();
[[14, 16, 6], [32, 5, 8], [50, 16, 6]].forEach(function (m, n) { var h = n % 2 ? 16 : 11; for (var i = 0; i < 2; i++) { var y = m[1] + i * (h + 3), w = m[2] - 1 + i * 1.5; x.fillStyle = '#f0dcb4'; x.beginPath(); x.moveTo(m[0] - w, y); x.lineTo(m[0] + w - 1, y); x.quadraticCurveTo(m[0] + w + 2, y + h / 2, m[0] + w - 1, y + h); x.lineTo(m[0] - w, y + h); x.quadraticCurveTo(m[0] - w + 3, y + h / 2, m[0] - w, y); x.fill(); R(x, '#c4a270', m[0] - w, y, 2, h); } });
x.fillStyle = '#5a2c16'; x.beginPath(); x.moveTo(1, 45); x.lineTo(63, 44); x.quadraticCurveTo(58, 60, 48, 61); x.lineTo(14, 61); x.quadraticCurveTo(5, 58, 1, 45); x.fill(); R(x, '#d0a058', 5, 49, 54, 2); R(x, '#2a1208', 12, 58, 40, 3);
});
T.cut = paint(64, 32, function (x, w, h) { x.fillStyle = 'rgba(225,190,165,0.16)'; x.fillRect(0, 0, w, h); for (var i = -1; i < 5; i++) for (var j = 0; j < 3; j++) { var X = i * 16 + (j % 2) * 8, Y = j * 11; x.strokeStyle = 'rgba(255,226,196,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + 8, Y); x.lineTo(X + 15, Y + 5.5); x.lineTo(X + 8, Y + 11); x.lineTo(X + 1, Y + 5.5); x.closePath(); x.stroke(); x.fillStyle = 'rgba(255,240,215,0.8)'; x.fillRect(X + 7, Y + 3, 2, 2); x.fillStyle = 'rgba(60,24,16,0.35)'; x.fillRect(X + 6, Y + 7, 4, 2); } x.fillStyle = 'rgba(255,238,214,0.6)'; x.fillRect(0, 0, w, 2); });
T.punch = paint(32, 32, function (x, w, h) { R(x, '#c01c26', 0, 0, w, h); for (var i = 0; i < 26; i++) { x.globalAlpha = 0.4; x.fillStyle = pk(r, ['#ea3a3a', '#8a0f1c', '#ff6a50']); x.beginPath(); x.ellipse(r() * w, r() * h, 3 + r() * 5, 1 + r() * 2, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; [[9, 12], [21, 8], [19, 22], [8, 23]].forEach(function (p, i) { x.fillStyle = i % 3 ? '#f0912a' : '#e8c83a'; x.beginPath(); x.arc(p[0], p[1], 3.6, 0, 7); x.fill(); x.fillStyle = i % 3 ? '#ffc672' : '#fff0a0'; x.beginPath(); x.arc(p[0], p[1], 2.5, 0, 7); x.fill(); }); });
T.china = paint(32, 16, function (x, w, h) { R(x, '#f4ecdc', 0, 0, w, h); R(x, '#cfa050', 0, 0, w, 1); R(x, '#d8cdb8', 0, 11, w, 5); });
T.shade = paint(16, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffc255'); g.addColorStop(0.45, '#fff1c0'); g.addColorStop(1, '#ffb545'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
T.votive = paint(32, 16, function (x, w, h) { R(x, '#d8281c', 0, 0, w, h); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff9a4a'); g.addColorStop(0.5, '#ea3a1e'); g.addColorStop(1, '#a01412'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
T.cone = paint(32, 32, function (x, w, h) { for (var i = 0; i < w; i++) R(x, sh('#b9b2a8', 0.5 + Math.abs(Math.sin(i / 16 * 3.14)) * 0.7), i, 0, 1, h); for (i = 0; i < 4; i++) for (var j = 0; j < 8; j++) R(x, '#fff3c8', j * 4 + (i % 2) * 2, 15 + i * 4, 1, 2); });
T.menu = [0, 1].map(function (n) { return paint(64, 128, function (x, w, h) { R(x, '#9a948c', 0, 0, w, h); R(x, '#0e0d0f', 3, 3, w - 6, h - 6); x.fillStyle = '#d8d4ca'; x.textAlign = 'center'; x.font = 'bold 8px Arial'; (n ? ['PUNCH HOUSE', '', 'EAT', '&', 'DRINK'] : ['WELCOME TO', 'PUNCH HOUSE', '', '', '']).forEach(function (t, i) { x.fillText(t, w / 2, 18 + i * 13, w - 12); }); for (var i = 0; i < 5; i++) R(x, '#77736c', 14 + (i % 2) * 5, 88 + i * 6, 36 - (i % 2) * 10, 1); }); });
T.deck = paint(256, 128, function (x, w, h) {
R(x, '#141417', 0, 0, w, h); R(x, '#2b2b30', 0, 0, w, 3); R(x, '#08080a', 0, h - 3, w, 3);
[52, 204].forEach(function (cx, n) {
x.fillStyle = '#4a4a52'; x.beginPath(); x.arc(cx, 62, 34, 0, 7); x.fill(); x.fillStyle = '#98989f'; for (var i = 0; i < 30; i++) { var a = i / 30 * 6.283; x.fillRect(cx + Math.cos(a) * 31 - 1, 62 + Math.sin(a) * 31 - 1, 2, 2); } x.fillStyle = '#0a0a0c'; x.beginPath(); x.arc(cx, 62, 27, 0, 7); x.fill(); x.strokeStyle = '#2f2f36'; x.lineWidth = 1; [23, 18, 13].forEach(function (q) { x.beginPath(); x.arc(cx, 62, q, 0, 7); x.stroke(); }); x.fillStyle = '#3a6ad0'; x.beginPath(); x.arc(cx, 62, 6, 0, 7); x.fill(); x.fillStyle = '#d8602a'; x.fillRect(cx - 2, 58, 3, 5);
for (i = 0; i < 8; i++) R(x, i % 3 ? '#ff8a2a' : '#ffb35a', cx - 24 + (i % 4) * 12, 102 + (i > 3 ? 9 : 0), 10, 6);
R(x, '#38e070', cx - 42, 108, 7, 7); R(x, '#ffae2a', cx - 42, 97, 7, 7); R(x, '#5aa8ff', cx + 32, 100, 6, 4); R(x, '#33333a', cx + 38, 30, 4, 50); R(x, '#d8d8de', cx + 36, 56, 8, 5);
});
R(x, '#1d1d21', 96, 40, 64, 86); for (var c = 0; c < 4; c++) { for (var k = 0; k < 4; k++) { R(x, '#070708', 102 + c * 14, 46 + k * 9, 7, 7); R(x, '#c4c4cc', 104 + c * 14, 47 + k * 9, 2, 4); } R(x, '#060607', 105 + c * 14, 86, 2, 28); R(x, '#dcdce4', 102 + c * 14, 90 + ((c * 11) % 17), 8, 4); for (k = 0; k < 7; k++) R(x, k > 1 ? '#3ae06a' : '#ff4a2a', 111 + c * 14, 88 + k * 3, 1, 2); }
R(x, '#060607', 112, 119, 32, 2); R(x, '#dcdce4', 124, 117, 5, 6);
R(x, '#050507', 92, 3, 72, 36);
});
T.screen = paint(64, 32, function (x, w, h) { R(x, '#0b1a22', 0, 0, w, h); for (var i = 0; i < 64; i++) { R(x, i % 9 < 2 ? '#ff7a3a' : '#3aa8ff', i, 6 - r() * 4, 1, 1 + r() * 7); R(x, '#48e0b0', i, 14 - r() * 2, 1, 1 + r() * 4); } for (i = 0; i < 4; i++) { R(x, i - 1 ? '#7a8a94' : '#e8f0f4', 4, 20 + i * 3, 20 + r() * 22, 1); R(x, '#3ad06a', 1, 20 + i * 3, 2, 1); } });
T.sail = paint(128, 64, function (x, w, h) {
function cut() { x.beginPath(); x.moveTo(3, 63); x.lineTo(7, 25); x.quadraticCurveTo(20, 19, 34, 22); x.quadraticCurveTo(50, 4, 78, 1); x.quadraticCurveTo(104, 4, 113, 24); x.quadraticCurveTo(112, 44, 124, 63); x.closePath(); }
var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a89a58'); g.addColorStop(0.2, '#5a5f86'); g.addColorStop(0.42, '#38419c'); g.addColorStop(1, '#262a62'); cut(); x.fillStyle = g; x.fill();
x.save(); cut(); x.clip(); x.strokeStyle = 'rgba(20,20,60,0.55)'; x.lineWidth = 1; for (var i = 0; i < 15; i++) { x.beginPath(); x.moveTo(8 + i * 8, 63); x.lineTo(4 + i * 7.6, 0); x.stroke(); } x.restore();
});
T.fishskin = paint(32, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#232b4e'); g.addColorStop(0.14, '#2f3a66'); g.addColorStop(0.26, '#8a8f9e'); g.addColorStop(0.5, '#c9c6c2'); g.addColorStop(0.74, '#8a8f9e'); g.addColorStop(0.86, '#2f3a66'); g.addColorStop(1, '#232b4e'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
T.exit = paint(32, 16, function (x, w, h) { R(x, '#e9e2d6', 0, 0, w, h); x.fillStyle = '#b3211c'; x.font = 'bold 12px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 16, 9, 27); });
T.relief = paint(64, 32, function (x, w, h) { R(x, '#3a2412', 0, 0, w, h); R(x, '#8a6428', 3, 3, w - 6, h - 6); speck(x, w, h, '#8a6428', 140, r2, 0.7, 1.35, 5); x.globalAlpha = 0.5; x.fillStyle = '#5c3f16'; x.beginPath(); x.ellipse(32, 17, 9, 5, 0, 0, 7); x.fill(); x.globalAlpha = 1; R(x, '#1c1008', 0, 0, w, 2); R(x, '#1c1008', 0, h - 2, w, 2); R(x, '#1c1008', 0, 0, 2, h); R(x, '#1c1008', w - 2, 0, 2, h); });
T.pool = paint(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
T.shadow = paint(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.55, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
var m = {}; Object.keys(T).forEach(function (k) { if (T[k].getContext) m[k] = { t: T[k] }; });
m.menu = { t: paint(32, 32, function (x, w, h) { R(x, '#e4d8bd', 0, 0, w, h); R(x, '#7a2a20', 6, 4, 20, 3); for (var i = 0; i < 6; i++) R(x, '#6a5a48', 5, 11 + i * 3, 12 + (i * 7) % 10, 1); }) }; m.jacket = { t: paint(32, 32, function (x, w, h) { R(x, '#3b4a63', 0, 0, w, h); speck(x, w, h, '#3b4a63', 160, r, 0.75, 1.25, 3); R(x, '#2b374b', 15, 0, 1, h); }) };
m.menu0 = { t: T.menu[0] }; m.menu1 = { t: T.menu[1] };
['tank', 'screen', 'shade', 'votive', 'exit'].forEach(function (k) { m[k].lit = true; });
m.ship.c = [1.5, 1.4, 1.3]; m.china.c = [1.5, 1.5, 1.5]; m.tuft.two = true; m.sail.two = true; m.ship.two = true; m.cut.mode = 1; m.cut.two = true; m.shadow.mode = 1; m.shadow.lit = true; m.shadow.bias = 0.006;
m.chrome = { t: E.solid('#c2c2ca'), c: [1.7, 1.65, 1.6] }; m.iron = { t: E.solid('#26242a') }; m.lampbase = { t: E.solid('#2b2320') }; m.spot = { t: E.solid('#fff0cc'), lit: true }; m.brass = { t: E.solid('#b08a48') }; m.can = { t: E.solid('#ffb45a'), lit: true }; m.canr = { t: E.solid('#7a3a14'), lit: true }; m.white = { t: E.solid('#cfcac2') }; m.hole = { t: E.solid('#0c0b0d') };
return m;
}
window.__vicPunch = function (A) {
var E = A.E, M = E.mesh(), G = E.mesh(), m = materials(E), X1 = 17.6, Z0 = -3.5, Z1 = 3.6, CH = 2.45, LI = [], OCC = [], GLO = [], FLK = [], FISH = [], N = A.people, i, j, r = rng(77);
function light(p, c, k, rad, o) { var L = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var q in o) L[q] = o[q]; LI.push(L); return L; }
function shadow(x, z, w, d, y) { y = y || 0.012; M.quad(m.shadow, [x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d], { n: [0, 1, 0], sub: 9 }); }
function group(fn, turn, dx, dz) {
var a = M.n, b = G.n, l = LI.length, g = GLO.length, f = FLK.length, o = OCC.length, n = N.length; fn();
function to(x, z) { return turn ? [dx - z, x + dz] : [x + dx, z + dz]; }
[[M, a], [G, b]].forEach(function (q) { if (turn) q[0].spin(q[1], [0, 0, 0], [0, 1, 0], -1.5707963); q[0].press(q[1], dx, 0, dz, 1, 1); });
function mv(p) { var q = to(p[0], p[2]); p[0] = q[0]; p[2] = q[1]; }
LI.slice(l).forEach(function (q) { mv(q.p); }); GLO.slice(g).forEach(mv); FLK.slice(f).forEach(function (q) { mv(q.p); });
OCC.slice(o).forEach(function (q) { var c = to(q[0], q[4]), d = to(q[1], q[5]); q[0] = Math.min(c[0], d[0]); q[1] = Math.max(c[0], d[0]); q[4] = Math.min(c[1], d[1]); q[5] = Math.max(c[1], d[1]); });
N.slice(n).forEach(function (p) { var q = to(p.x, p.z); p.x = q[0]; p.z = q[1]; if (turn) p.face += 1.5707963; });
}
var WARM = [1, 0.72, 0.42], AMBER = [1, 0.64, 0.33], CAN = [1, 0.75, 0.49], BLUE = [0.35, 0.42, 1], RED = [1, 0.25, 0.1], AMB = { c: [0.235, 0.185, 0.175], up: [0.075, 0.06, 0.105], dn: [0.07, 0.055, 0.045] }, GAMB = { c: [0.45, 0.36, 0.33], up: [0, 0, 0], dn: [0.1, 0.1, 0.1] };
function sign(x, y, z, w, h) { M.box(m.white, x - w, x + w, y - h, y + h, z - 0.05, z - 0.002, {}); M.quad(m.exit, [x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], { n: [0, 0, 1] }); }
function can(c) { M.disc(m.canr, c[0], CH - 0.004, c[1], 0.075, 12, { down: true }); M.disc(m.can, c[0], CH - 0.008, c[1], 0.05, 10, { down: true }); light([c[0], CH - 0.05, c[1]], CAN, 1.75, 4.1, { down: true }); GLO.push([c[0], CH - 0.05, c[1], 0.15, [255, 150, 60], 0.34]); }
var bk = window.__vicBodies, TMP = E.mesh();
function still(fn) { TMP.clear(); fn(TMP); M.pick(TMP, false); G.pick(TMP, true); }   // a drink standing around: solid part into the room, glass on top
function glassAt(x, y, z, kind, full, juice) { still(function (T) { bk.tumbler(T, x, y, z, kind, full, juice, false); }); }
function so(c) { return { t: E.solid(c) }; }
var OB = { pin: so('#d8cfbc'), red: so('#8f2a22'), green: so('#40583a'), blue: so('#3d6a80'), brown: so('#5c3a22'), clay: so('#a8643a'), bone: so('#cbb893'), dark: so('#1c1715'), glow: { t: E.solid('#ffd08a'), lit: true }, face: so('#e6dcc2') };
function thing(k, x, y, z) {
var i; if (k.indexOf('glasses') > -1) { for (i = 0; i < 6; i++) M.lathe(i % 2 ? m.brass : OB.pin, x - 0.08 + (i % 3) * 0.08, z - 0.04 + (i > 2 ? 0.08 : 0), [[0.026, y], [0.03, y + 0.09]], 7); }
else if (k.indexOf('pins') > -1) { for (i = 0; i < 4; i++) { M.lathe(OB.pin, x - 0.075 + i * 0.05, z + (i % 2) * 0.03, [[0.013, y], [0.02, y + 0.05], [0.009, y + 0.1], [0.012, y + 0.125], [0.002, y + 0.14]], 6); M.lathe(OB.red, x - 0.075 + i * 0.05, z + (i % 2) * 0.03, [[0.0115, y + 0.09], [0.0112, y + 0.1]], 6); } }
else if (k.indexOf('books') > -1) M.quad(m.books, [x - 0.14, y, z + 0.05], [x + 0.14, y, z + 0.05], [x + 0.14, y + 0.17, z + 0.05], [x - 0.14, y + 0.17, z + 0.05], { n: [0, 0.2, 1] });
else if (k.indexOf('stack') > -1) { M.box(OB.bone, x - 0.09, x + 0.09, y, y + 0.03, z - 0.06, z + 0.06, {}); M.box(OB.red, x - 0.08, x + 0.085, y + 0.03, y + 0.06, z - 0.05, z + 0.06, {}); M.box(OB.blue, x - 0.085, x + 0.07, y + 0.06, y + 0.085, z - 0.055, z + 0.05, {}); }
else if (k.indexOf('globe') > -1) { M.lathe(OB.brown, x, z, [[0.05, y], [0.045, y + 0.012], [0.008, y + 0.03], [0.008, y + 0.05]], 8); M.lathe(OB.blue, x, z, [[0.012, y + 0.045], [0.06, y + 0.075], [0.078, y + 0.12], [0.06, y + 0.165], [0.008, y + 0.195]], 9); M.quad(OB.green, [x - 0.04, y + 0.09, z + 0.078], [x + 0.02, y + 0.1, z + 0.08], [x + 0.03, y + 0.15, z + 0.074], [x - 0.02, y + 0.16, z + 0.07], { n: [0, 0.3, 1] }); }
else if (k.indexOf('clock') > -1) { M.lathe(OB.brown, x, z, [[0.045, y], [0.05, y + 0.02]], 8); M.chain(OB.brown, [[x, y + 0.075, z - 0.025], [x, y + 0.075, z + 0.025]], [0.062, 0.062], 10, { cap: true }); M.chain(OB.face, [[x, y + 0.075, z + 0.02], [x, y + 0.075, z + 0.029]], [0.048, 0.048], 10, { cap: true }); M.quad(OB.dark, [x - 0.004, y + 0.075, z + 0.031], [x + 0.004, y + 0.075, z + 0.031], [x + 0.004, y + 0.112, z + 0.031], [x - 0.004, y + 0.112, z + 0.031], { n: [0, 0, 1] }); }
else if (k.indexOf('lamp') > -1) { M.lathe(OB.brown, x, z, [[0.035, y], [0.012, y + 0.03], [0.01, y + 0.075]], 6); M.lathe(OB.glow, x, z, [[0.05, y + 0.07], [0.026, y + 0.15]], 8); light([x, y + 0.13, z + 0.1], AMBER, 0.55, 0.9, { no: true }); GLO.push([x, y + 0.11, z + 0.03, 0.2, [255, 170, 80], 0.5]); }
else if (k.indexOf('bongo') > -1) { [-0.05, 0.05].forEach(function (d) { M.lathe(OB.clay, x + d, z, [[0.034, y], [0.046, y + 0.12]], 8); M.disc(OB.face, x + d, y + 0.121, z, 0.045, 8); }); }
else if (k.indexOf('mug') > -1) { M.lathe(OB.face, x, z, [[0.032, y], [0.036, y + 0.08]], 8); M.lathe(OB.blue, x, z, [[0.0365, y + 0.03], [0.0368, y + 0.055]], 8); }
else if (k.indexOf('urn') > -1) M.lathe(OB.bone, x, z, [[0.03, y], [0.022, y + 0.015], [0.055, y + 0.08], [0.05, y + 0.12], [0.022, y + 0.14], [0.034, y + 0.16]], 9);
else if (k.indexOf('kettle') > -1) { M.lathe(m.iron, x, z, [[0.06, y], [0.068, y + 0.05], [0.03, y + 0.09], [0.008, y + 0.105]], 9); M.chain(m.iron, [[x - 0.05, y + 0.07, z], [x, y + 0.16, z], [x + 0.05, y + 0.07, z]], [0.006, 0.006, 0.006], 4, {}); M.chain(m.iron, [[x + 0.05, y + 0.04, z], [x + 0.11, y + 0.085, z]], [0.012, 0.007], 5, {}); }
else if (k.indexOf('ship') > -1) M.quad(m.ship, [x - 0.24, y - 0.01, z], [x + 0.24, y - 0.01, z], [x + 0.24, y + 0.4, z], [x - 0.24, y + 0.4, z], { n: [0, 0, 1] });
else if (k.indexOf('fig') > -1) M.lathe(OB.dark, x, z, [[0.035, y], [0.03, y + 0.02], [0.018, y + 0.05], [0.03, y + 0.1], [0.012, y + 0.13], [0.02, y + 0.15], [0.003, y + 0.17]], 7);
else if (k.indexOf('candle') > -1) { M.lathe(OB.glow, x, z, [[0.024, y], [0.03, y + 0.02], [0.03, y + 0.045]], 7); light([x, y + 0.1, z + 0.08], AMBER, 0.34, 0.75, { no: true }); FLK.push({ p: [x, y + 0.045, z + 0.02], r: 0.13, c: [255, 160, 60], a: 0.6, v: 5 + x % 2, s: x * 5 + y }); }
else if (k.indexOf('b') > -1) { var c = [OB.green, OB.clay, OB.dark, OB.blue][Math.floor(r() * 4)], h = 0.13 + r() * 0.07; M.lathe(c, x, z, [[0.026, y], [0.028, y + h * 0.6], [0.01, y + h * 0.8], [0.009, y + h]], 7); }
}
m.gilt = m.gilt || { t: paint(32, 16, function (x, w, h) { R(x, '#7a5426', 0, 0, w, h); R(x, '#b98a45', 0, 4, w, 5); R(x, '#4a3014', 0, 13, w, 3); speck(x, w, h, '#8a6230', 40, r, 0.7, 1.3, 3); }) };
m.glass = { t: E.solid('#5a4438') };
function votive(x, y, z, k) { M.lathe(m.votive, x, z, [[0.026, y], [0.044, y + 0.022], [0.044, y + 0.055], [0.032, y + 0.075]], 8); light([x, y + 0.16, z], RED, 0.42 * k, 1.0, { no: true }); FLK.push({ p: [x, y + 0.07, z], r: 0.2, c: [255, 110, 40], a: 0.55, v: 5 + x % 3, s: x * 3 + z }); }
function lamp(x, y, z, h, w, k) { M.lathe(m.lampbase, x, z, [[0.07, y], [0.075, y + 0.02], [0.03, y + h * 0.4], [0.014, y + h]], 8); M.lathe(m.shade, x, z, [[w, y + h - 0.02], [w * 0.92, y + h + w * 1.65]], 12); M.disc(m.spot, x, y + h + w * 1.6, z, w * 0.9, 12); light([x, y + h + 0.1, z], AMBER, k, 2.9, { no: true }); GLO.push([x, y + h + w * 0.8, z, w * 3.6, [255, 150, 50], 0.42]); }
function chair(x, z, f) {
var from = M.n, k, a; M.chain(m.dark, [[0, 0.435, -0.19], [0, 0.45, -0.1], [0, 0.45, 0.1], [0, 0.435, 0.2]], [[0.15, 0.018], [0.195, 0.022], [0.205, 0.022], [0.16, 0.016]], 8, { axis: [1, 0, 0], cap: true, sq: 0.6 });
[[-0.15, 0.16], [0.15, 0.16]].forEach(function (l) { M.chain(m.dark, [[l[0], 0.44, l[1]], [l[0] * 1.15, 0, l[1] * 1.2]], [0.018, 0.013], 5, {}); });
[-1, 1].forEach(function (s) { M.chain(m.dark, [[s * 0.18, 0, -0.24], [s * 0.165, 0.44, -0.17], [s * 0.17, 0.8, -0.235]], [0.014, 0.018, 0.014], 5, {}); });
var P = []; for (k = 0; k < 7; k++) { a = (k / 6 - 0.5) * 2.2; P.push([Math.sin(a) * 0.205, 0.8, -0.16 - Math.cos(a) * 0.11]); } M.chain(m.dark, P, P.map(function (p, j) { return [0.012, 0.075 - Math.abs(j - 3) * 0.012]; }), 6, { axes: P.map(function (p) { return [p[0], 0, p[2] + 0.1]; }), cap: true });
M.place(from, x, 0, z, f, 1); shadow(x, z, 0.33, 0.33);
}
function ladle(px, py, pz, c, n, k, up) { M.chain(m.chrome, up ? [[px, py, pz], [px + c * 0.09 * k, py + 0.1, pz + n * 0.09 * k], [px + c * 0.18 * k, 0.75 + up, pz + n * 0.18 * k], [px + c * 0.225 * k, 0.75 + up + 0.045, pz + n * 0.225 * k], [px + c * 0.26 * k, 0.75 + up + 0.02, pz + n * 0.26 * k]] : [[px, py + 0.012, pz], [px + c * 0.05, py + 0.034, pz + n * 0.05], [px + c * 0.16, py + 0.014, pz + n * 0.16], [px + c * 0.26, py + 0.008, pz + n * 0.26]], up ? [0.009, 0.009, 0.0095, 0.0105, 0.008] : [0.008, 0.008, 0.007, 0.008], 5, { cap: true }); M.lathe(m.chrome, px, pz, [[0.014, py - 0.008], [0.036, py + 0.006], [0.042, py + 0.026]], 8); }
function bowl(x, z, s, full, lad, o) {
o = o || {}; var y = 0.75, k = s, w = k * (o.w || 1), hh = k * (o.h || 1), gl = o.g || m.cut;
G.lathe(gl, x, z, [[0.075 * k, y], [0.05 * k, y + 0.018 * hh], [0.06 * k, y + 0.03 * hh], [0.125 * w, y + 0.07 * hh], [0.165 * w, y + 0.135 * hh], [0.18 * w, y + 0.19 * hh]], 14, { rep: o.cut || 3 });
var rim = [], q; for (q = 0; q <= 18; q++) rim.push([x + Math.cos(q / 18 * 6.2832) * 0.18 * w, y + 0.19 * hh + (q % 2) * (o.cut > 3 ? 0 : 0.004), z + Math.sin(q / 18 * 6.2832) * 0.18 * w]); G.chain({ t: E.solid('#fff0dc'), mode: 1, a: 0.42 }, rim, rim.map(function () { return 0.005; }), 4, { axes: rim.map(function () { return [0, 1, 0]; }) });
var top = y + (0.05 + full * 0.1) * hh, tr = full < 0.25 ? (0.07 + full * 0.18) * w : (0.112 + full * 0.045) * w;
if (full > 0) { M.lathe(m.punch, x, z, full < 0.25 ? [[0.04 * k, y + 0.032 * hh], [tr, top]] : [[0.045 * k, y + 0.032 * hh], [0.112 * w, y + 0.07 * hh], [tr, top]], 12); M.disc(m.punch, x, top, z, tr, 14); (o.fruit || []).forEach(function (f) { M.disc({ t: E.solid(f[2]) }, x + f[0] * tr, top + 0.003, z + f[1] * tr, 0.026, 7); M.disc({ t: E.solid('#f1d9a0') }, x + f[0] * tr, top + 0.004, z + f[1] * tr, 0.012, 6); }); }
if (lad ? lad > -9 : false) ladle(x + Math.cos(lad) * 0.02, Math.max(top - 0.005, y + 0.05), z + Math.sin(lad) * 0.02, Math.cos(lad), Math.sin(lad), w, 0.27 * hh);
if (lad ? lad.a > -9 : false) ladle(lad.x, 0.762, lad.z, Math.cos(lad.a), Math.sin(lad.a), 1, 0);
shadow(x, z, 0.23 * w, 0.23 * w, y + 0.004);
}
function cup(x, z, full, turn) {
var y = 0.75, from = M.n; M.lathe(m.china, x, z, [[0.03, y + 0.002], [0.05, y + 0.007], [0.062, y + 0.013]], 10); M.disc(m.china, x, y + 0.01, z, 0.052, 10);
M.lathe(m.china, x, z, [[0.018, y + 0.012], [0.032, y + 0.028], [0.039, y + 0.06]], 10); M.disc(full ? m.punch : m.china, x, y + (full ? 0.05 : 0.02), z, full ? 0.0365 : 0.026, 10); M.lathe(m.china, x, z, [[0.036, y + 0.06], [0.03, y + 0.03]], 10, { inn: true });
var c = Math.cos(turn), n = Math.sin(turn); M.chain(m.china, [[x + c * 0.036, y + 0.054, z + n * 0.036], [x + c * 0.056, y + 0.046, z + n * 0.056], [x + c * 0.034, y + 0.026, z + n * 0.034]], [0.005, 0.005, 0.005], 4, {});
M.grow(from, x, y, z, 1.22);
}
function captain(x, z, f) {
var from = M.n, k, P = [], W = []; M.chain(OB.vin, [[0, 0.44, -0.22], [0, 0.452, -0.14], [0, 0.452, 0.14], [0, 0.44, 0.23]], [[0.2, 0.03], [0.245, 0.042], [0.25, 0.042], [0.22, 0.03]], 8, { axis: [1, 0, 0], cap: true, sq: 0.6 });
[[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (l) { M.chain(OB.leg, [[l[0] * 0.18, 0.42, l[1] * 0.15], [l[0] * 0.2, 0.34, l[1] * 0.168], [l[0] * 0.215, 0.25, l[1] * 0.18], [l[0] * 0.23, 0.17, l[1] * 0.195], [l[0] * 0.26, 0, l[1] * 0.225]], [0.016, 0.024, 0.015, 0.024, 0.013], 6, {}); });
for (k = 0; k < 11; k++) { var a = (k / 10 - 0.5) * 4.0; P.push([Math.sin(a) * 0.275, 0.69 + (Math.abs(k - 5) < 3 ? 0.05 - Math.abs(k - 5) * 0.012 : 0), 0.0 - Math.cos(a) * 0.24]); W.push([0.024, 0.026 + (Math.abs(k - 5) < 3 ? 0.05 - Math.abs(k - 5) * 0.014 : 0)]); } M.chain(OB.vin, P, W, 6, { axes: P.map(function (p) { return [p[0], 0, p[2]]; }), cap: true });
[0, 2, 4, 6, 8, 10].forEach(function (j) { var p = P[j]; M.chain(OB.leg, [[p[0] * 0.82, 0.45, p[2] * 0.8], [p[0] * 0.92, 0.56, p[2] * 0.92], [p[0], 0.68, p[2]]], [0.01, 0.016, 0.01], 5, {}); }); M.place(from, x, 0, z, f, 1); shadow(x, z, 0.36, 0.36);
}
OB.vin = { t: m.redv.t }; OB.leg = so('#8a6440');
var DR0 = 1.55, DR1 = 2.75, DRH = 2.14, PX = -11.6, PZ = -4.62;
group(function () {
var x0 = 12.5, x1 = 19.5, z0 = -3.5, z1 = 0.9, a = DR0 - PX, b = DR1 - PX, X1 = 19.5;
M.quad(m.floor, [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], { n: [0, 1, 0], uv: [x0 / 3.2 * 256, 0, x1 / 3.2 * 256, (z1 - z0) / 3.2 * 256], sub: 0.3 });
M.quad(m.ceil, [x0, CH, z0], [x1, CH, z0], [x1, CH, z1], [x0, CH, z1], { n: [0, -1, 0], uv: [0, 0, 280, 176], sub: 0.45 });
M.quad(m.orange, [x0, 0, z0], [x1, 0, z0], [x1, CH, z0], [x0, CH, z0], { n: [0, 0, 1], uv: [0, 0, 224, 80], sub: 0.3 });
M.quad(m.orange, [x1, 0, z0], [x1, 0, z1], [x1, CH, z1], [x1, CH, z0], { n: [-1, 0, 0], uv: [0, 0, 141, 80], sub: 0.25 });
M.quad(m.orange, [x0, 0, z0], [x0, 0, z1], [x0, CH, z1], [x0, CH, z0], { n: [1, 0, 0], uv: [0, 0, 141, 80], sub: 0.4 });
[[x0, a, 0, CH], [b, x1, 0, CH], [a, b, DRH, CH]].forEach(function (w) { M.quad(m.orange, [w[0], w[2], z1], [w[1], w[2], z1], [w[1], w[3], z1], [w[0], w[3], z1], { n: [0, 0, -1], uv: [0, 0, (w[1] - w[0]) * 32, (w[3] - w[2]) * 32], sub: 0.3 }); });
M.box(m.tile, x0, x1, 0, 0.13, z0, z0 + 0.025, { tpm: 64 }); M.box(m.tile, x1 - 0.025, x1, 0, 0.13, z0, z1, { tpm: 64 }); M.box(m.tile, b, x1, 0, 0.13, z1 - 0.025, z1, { tpm: 64 }); M.box(m.tile, x0, a, 0, 0.13, z1 - 0.025, z1, { tpm: 64 });
[[13.9, 0.2], [16.0, 0.35], [18.2, 0.2]].forEach(can);
var TX0 = 14.75, TX1 = 18.2, TZ = -1.45, TW = 0.5, TY = 0.75;
[[TX0, (TX0 + TX1) / 2 - 0.006], [(TX0 + TX1) / 2 + 0.006, TX1]].forEach(function (t) {
M.box(m.table, t[0], t[1], TY - 0.045, TY, TZ - TW, TZ + TW, { sub: 0.2 }); M.box(m.dark, t[0] + 0.06, t[1] - 0.06, TY - 0.13, TY - 0.045, TZ - TW + 0.06, TZ + TW - 0.06, {});
[t[0] + 0.1, t[1] - 0.1].forEach(function (x) { [-1, 1].forEach(function (s) { M.chain(m.dark, [[x, TY - 0.05, TZ + s * (TW - 0.09)], [x, 0, TZ + s * (TW - 0.09)]], [0.036, 0.024], 6, { sq: 0.7 }); }); });
});
OCC.push([TX0, TX1, TY - 0.05, TY - 0.005, TZ - TW, TZ + TW]); shadow((TX0 + TX1) / 2, TZ, 2.2, 0.95);
var N1 = 1.5708, CZ = [TZ - 0.74, TZ + 0.74];
[[15.1, 0, 0.0, 0.16], [16.06, 0, -0.05, -0.1], [16.72, 0, -0.3, 0.62], [17.74, 0, -0.02, -0.14], [15.02, 1, 0.42, 0.75], [15.98, 1, 0.05, -0.32], [16.8, 1, 0.0, 0.08], [17.55, 1, 0.07, -0.2]].forEach(function (c) { chair(c[0], CZ[c[1]] + c[2], (c[1] ? -N1 : N1) + c[3]); });
var jf = M.n; M.chain(m.jacket, [[0, 0.86, -0.27], [0, 0.88, -0.24], [0, 0.6, -0.33], [0, 0.3, -0.31]], [[0.19, 0.03], [0.22, 0.05], [0.235, 0.04], [0.2, 0.025]], 8, { axis: [1, 0, 0], cap: true }); [-1, 1].forEach(function (s) { M.chain(m.jacket, [[s * 0.21, 0.82, -0.27], [s * 0.26, 0.56, -0.29], [s * 0.24, 0.3, -0.26]], [0.045, 0.05, 0.036], 6, { cap: true }); }); M.place(jf, 16.72, 0, CZ[0] - 0.3, N1 + 0.62, 1);
m.cutA = { t: m.cut.t, mode: m.cut.mode, a: m.cut.a, c: [1.05, 0.8, 0.55], two: m.cut.two }; m.cutB = { t: m.cut.t, mode: m.cut.mode, a: m.cut.a, c: [0.8, 0.95, 1], two: m.cut.two };
var LEMON = '#d9b23a', ORG = '#d2752a';
bowl(15.47, TZ - 0.12, 1.2, 0.72, 2.35, { w: 1.05, fruit: [[0.4, -0.3, ORG], [-0.45, 0.2, LEMON], [0.05, 0.55, ORG]] });
bowl(15.93, TZ + 0.27, 0.74, 0.38, -0.95, { h: 1.1, cut: 5, g: m.cutB });
bowl(16.3, TZ - 0.24, 0.92, 0, { x: 16.02, z: TZ - 0.02, a: 0.35 }, { w: 1.12, h: 0.8, cut: 2 });
bowl(16.86, TZ + 0.1, 1.12, 0.95, 0.6, { cut: 4, g: m.cutA, fruit: [[-0.3, -0.4, LEMON], [0.4, 0.1, LEMON]] });
bowl(17.34, TZ - 0.27, 0.7, 0.6, null, { w: 1.1, cut: 6 });
bowl(17.86, TZ + 0.18, 0.98, 0.18, 3.7, { h: 0.88, g: m.cutB });
[[14.86, 0.3, 0.9, 3.6], [15.0, -0.33, 1, 2.6], [15.13, 0.02, 0, 5.1], [15.3, 0.4, 1, 1.2], [15.72, -0.38, 1, 4.2], [15.8, -0.26, 0, 0.4], [16.22, 0.4, 1, 0.7], [16.5, 0.34, 0, 2.9], [16.66, -0.36, 1, 5], [17.12, 0.41, 1, 1.1], [17.62, -0.4, 1, 3.8], [17.6, 0.02, 0, 5]].forEach(function (c) { cup(c[0], TZ + c[1], c[2] > 0.5, c[3]); });
cup(16.58, TZ - 0.02, 0, 1.3); var cf = M.n; M.lathe(m.china, 16.585, TZ - 0.015, [[0.022, TY + 0.052], [0.039, TY + 0.082], [0.046, TY + 0.112]], 10); M.lathe(m.china, 16.585, TZ - 0.015, [[0.043, TY + 0.112], [0.036, TY + 0.075]], 10, { inn: true });
[[15.18, -0.18, 0.4], [17.08, 0.32, -0.5]].forEach(function (q) { var from = M.n; M.quad(m.menu, [-0.05, 0, 0.035], [0.05, 0, 0.035], [0.05, 0.13, 0], [-0.05, 0.13, 0], { n: [0, 0.3, 1] }); M.quad(m.menu, [0.05, 0, -0.035], [-0.05, 0, -0.035], [-0.05, 0.13, 0], [0.05, 0.13, 0], { n: [0, 0.3, -1] }); M.place(from, q[0], TY + 0.002, TZ + q[1], 3.14 + q[2], 1); });
[[16.6, 0.2, '#2f4a2c', 0.27], [17.52, -0.12, '#6a3a18', 0.24]].forEach(function (b) { M.lathe({ t: E.solid(b[2]) }, b[0], TZ + b[1], [[0.036, TY], [0.038, TY + b[3] * 0.6], [0.014, TY + b[3] * 0.78], [0.014, TY + b[3]]], 8); M.lathe({ t: E.solid('#d9cfb4') }, b[0], TZ + b[1], [[0.0392, TY + b[3] * 0.18], [0.0392, TY + b[3] * 0.46]], 8); });
M.quad(m.china, [15.52, TY + 0.003, TZ + 0.42], [15.66, TY + 0.003, TZ + 0.4], [15.64, TY + 0.003, TZ + 0.27], [15.5, TY + 0.003, TZ + 0.3], { n: [0, 1, 0] });
votive(15.72, TY, TZ + 0.04, 1.4); votive(16.6, TY, TZ - 0.15, 1.4); votive(17.62, TY, TZ + 0.3, 1.2); votive(14.98, TY, TZ - 0.02, 1.2);
M.box(m.dark, X1 - 0.5, X1 - 0.02, 0.08, 0.86, TZ - 0.95, TZ + 0.95, { sub: 0.3 }); M.box(m.hood, X1 - 0.53, X1 - 0.02, 0.86, 0.89, TZ - 0.98, TZ + 0.98, { sub: 0.3 });
for (i = 0; i < 3; i++) for (var j = 0; j < 4; j++) { var dz = TZ - 0.92 + j * 0.465; M.box(m.hood, X1 - 0.512, X1 - 0.49, 0.14 + i * 0.235, 0.35 + i * 0.235, dz, dz + 0.44, {}); M.box(m.brass, X1 - 0.525, X1 - 0.51, 0.24 + i * 0.235, 0.255 + i * 0.235, dz + 0.19, dz + 0.25, {}); }
OCC.push([X1 - 0.5, X1, 0, 0.86, TZ - 0.95, TZ + 0.95]);
[[-0.64, 0.56, 0.02], [0.0, 0.5, -0.03], [0.63, 0.58, 0.03]].forEach(function (s) { var x = X1 - 0.28 + s[2], w = s[1] / 2 + 0.05; M.quad(m.ship, [x, 0.885, TZ + s[0] - w], [x, 0.885, TZ + s[0] + w], [x, 0.885 + s[1], TZ + s[0] + w], [x, 0.885 + s[1], TZ + s[0] - w], { n: [-1, 0, 0] }); M.chain(m.dark, [[x, 0.93, TZ + s[0] - w + 0.02], [x, 0.93, TZ + s[0]], [x, 0.94, TZ + s[0] + w - 0.02]], [[0.012, 0.02], [0.045, 0.035], [0.008, 0.02]], 6, { axis: [1, 0, 0], cap: true }); });
[-0.64, 0, 0.64].forEach(function (z, n) { M.box(m['print' + n], X1 - 0.05, X1 - 0.004, 1.3, 2.3, TZ + z - 0.28, TZ + z + 0.28, { sub: 0.25 }); });
[TZ - 1.42, TZ + 1.42].forEach(function (z) {
var x = X1 - 0.3, q; [0.18, 0.52, 0.84].forEach(function (y) { M.box(m.black, x - 0.17, x + 0.17, y, y + 0.012, z - 0.27, z + 0.27, {}); M.chain(m.brass, [[x - 0.17, y + 0.05, z - 0.27], [x - 0.17, y + 0.05, z + 0.27]], [0.008, 0.008], 4, {}); });
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { M.chain(m.brass, [[x + c[0] * 0.17, 0, z + c[1] * 0.27], [x + c[0] * 0.17, 0.94, z + c[1] * 0.27]], [0.009, 0.009], 4, {}); });
for (q = 0; q < 4; q++) M.lathe({ t: E.solid(['#3f6a34', '#8a4a1c', '#c9b27a', '#5a1c18'][q]) }, x, z - 0.17 + q * 0.1, [[0.032, 0.532], [0.032, 0.68], [0.012, 0.74]], 6);
M.lathe(m.lampbase, x, z, [[0.09, 0.852], [0.1, 0.89], [0.07, 0.94], [0.018, 0.97], [0.016, 1.09]], 10); M.lathe(m.shade, x, z, [[0.165, 1.07], [0.15, 1.4]], 14); M.disc(m.spot, x, 1.37, z, 0.14, 12);
light([x - 0.05, 1.28, z], AMBER, 1.75, 3.5, { no: true }); light([x + 0.1, 1.5, z], AMBER, 1.05, 1.6, { no: true }); GLO.push([x - 0.1, 1.24, z, 0.55, [255, 160, 84], 0.3]);
});
light([16.4, 2.2, TZ], [1, 0.6, 0.3], 0.95, 3.2, {}); light([13.6, 1.95, -0.7], [1, 0.74, 0.55], 1.7, 3.6, { no: true });
M.box(m.dark, 17.55, 18.35, 0.1, 0.62, z0 + 0.04, z0 + 0.5, { sub: 0.3 }); M.box(m.hood, 17.5, 18.4, 0.62, 0.65, z0 + 0.02, z0 + 0.53, { sub: 0.3 }); thing('ship', 17.95, 0.655, z0 + 0.26);
[18.05, 19.1].forEach(function (x) { [z1 - 0.32, z1 - 0.04].forEach(function (z) { M.box(m.iron, x - 0.012, x + 0.012, 0, 1.95, z - 0.012, z + 0.012, { sub: 0.4 }); }); });
[[0.42, ['urn', 'fig']], [0.88, ['b', 'mug', 'b']], [1.34, ['kettle', 'b']], [1.8, ['globe', 'urn']]].forEach(function (s) { M.box(m.iron, 18.04, 19.11, s[0] - 0.018, s[0], z1 - 0.33, z1 - 0.03, { sub: 0.3 }); s[1].forEach(function (t, k) { thing(t, 18.28 + k * 0.62 / (s[1].length - 1), s[0], z1 - 0.18); }); });
}, 0, PX, PZ);
M.bake(LI, AMB, OCC); G.bake(LI, GAMB, []);
var P1 = { lights: LI, glows: GLO, flicker: FLK, v: M.n, g: G.n }; LI = []; OCC = []; GLO = []; FLK = [];
var BP = 2.2, HW = 1.08, BX = [4.25, 6.45, 8.65, 10.85, 13.05], PW0 = 3.12, PW1 = 14.2;   // the five booths, their spacing and half width; the wood paneling runs behind them
var B0 = 3.95, B1 = 13.48, CO = 13.7;   // the bar: its low end by the decks, its front at the top end, the edge of the counter there
M.quad(m.floor, [0, 0, Z0], [X1, 0, Z0], [X1, 0, Z1], [0, 0, Z1], { n: [0, 1, 0], uv: [0, 0, X1 / 3.2 * 256, (Z1 - Z0) / 3.2 * 256], sub: 0.3 });
M.quad(m.ceil, [0, CH, Z0], [X1, CH, Z0], [X1, CH, Z1], [0, CH, Z1], { n: [0, -1, 0], uv: [0, 0, X1 * 40, 7.1 * 40], sub: 0.45 });
function wall(mat, x0, x1, y0, y1, z, f) { M.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { n: [0, 0, f], uv: [0, 0, (x1 - x0) * 32, (y1 - y0) * 32], sub: 0.25 }); }
M.quad(m.panel, [PW0, 0, Z0], [PW1, 0, Z0], [PW1, CH, Z0], [PW0, CH, Z0], { n: [0, 0, 1], uv: [0, 0, (PW1 - PW0) / 4.6 * 256, 128], sub: 0.3 });
M.box(m.dark, PW0, PW1, CH - 0.07, CH, Z0, Z0 + 0.05, { tpm: 32 });
wall(m.orange, PW1, X1, 0, CH, Z0, 1); wall(m.orange, CO, X1, 0, CH, Z1, -1); wall(m.orange, 3.18, B0 - 0.1, 0, CH, Z1, -1);
M.quad(m.orange, [X1, 0, Z0], [X1, 0, Z1], [X1, CH, Z1], [X1, CH, Z0], { n: [-1, 0, 0], uv: [0, 0, 7.1 * 32, 80], sub: 0.25 });
M.quad(m.orange, [0, 0, Z0], [0, 0, Z1], [0, CH, Z1], [0, CH, Z0], { n: [1, 0, 0], uv: [0, 0, 7.1 * 32, 80], sub: 0.3 });
M.box(m.tile, PW1, X1, 0, 0.13, Z0, Z0 + 0.025, { tpm: 64 }); M.box(m.tile, X1 - 0.025, X1, 0, 0.13, -1.95, Z1, { tpm: 64 }); M.box(m.tile, CO, X1, 0, 0.13, Z1 - 0.025, Z1, { tpm: 64 }); M.box(m.tile, 0, 0.025, 0, 0.13, Z0, Z1, { tpm: 64 });
[[2.1, -1.7], [4.6, 0.2], [5.6, 2.6], [6.9, -0.9], [8.8, 0.2], [11.1, -0.9], [12.6, 2.6], [13.9, 0.3], [15.2, 2.2], [15.6, -2.2], [16.5, 0.2]].forEach(can);
[[3.6, -0.5], [7.6, 1.0], [10.1, -0.7], [14.8, -0.9]].forEach(function (c) { M.disc(m.white, c[0], CH - 0.003, c[1], 0.135, 16, { down: true }); M.disc(m.hole, c[0], CH - 0.006, c[1], 0.112, 16, { down: true }); });
[[5.4, -0.9], [9.7, 1.0], [15.9, 1.3]].forEach(function (c) { M.quad(m.hole, [c[0] - 0.26, CH - 0.004, c[1] - 0.11], [c[0] + 0.26, CH - 0.004, c[1] - 0.11], [c[0] + 0.26, CH - 0.004, c[1] + 0.11], [c[0] - 0.26, CH - 0.004, c[1] + 0.11], { n: [0, -1, 0] }); });
BX.forEach(function (bx, n) {
var path = [[-HW, 1.32], [-HW, 0.9], [-HW, 0.62]], k; for (k = 1; k < 7; k++) { var a = k / 7 * 1.5708; path.push([-HW + 0.58 * (1 - Math.cos(a)), 0.62 - 0.58 * Math.sin(a)]); }
path.push([-HW + 0.58, 0.04]); path.push([-0.23, 0.04]); var half = path.slice(); half.reverse().forEach(function (p) { path.push([-p[0], p[1]]); });
var nr = path.map(function (p, j) { var a = path[Math.max(0, j - 1)], b = path[Math.min(path.length - 1, j + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; });
function pt(j, off, y) { return [bx + path[j][0] + nr[j][0] * off, y, Z0 + path[j][1] + nr[j][1] * off]; }
function strip(mat, j, o0, y0, o1, y1, n0, n1, u0, u1, v0, v1) { var A2 = pt(j, o0, y0), B = pt(j + 1, o0, y0), C = pt(j + 1, o1, y1), D = pt(j, o1, y1); M.tri(mat, A2, B, C, n0, n1, n1, [u0, v0], [u1, v0], [u1, v1]); M.tri(mat, A2, C, D, n0, n1, n0, [u0, v0], [u1, v1], [u0, v1]); }
var u = 0;
for (k = 0; k < path.length - 1; k++) {
var l = Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]), u1 = u + l / 0.42 * 64, a0 = [nr[k][0], 0.12, nr[k][1]], a1 = [nr[k + 1][0], 0.12, nr[k + 1][1]], up = [0, 1, 0], tU = u / 2, tV = u1 / 2;
strip(m.leather, k, 0.13, 0.44, 0.1, 0.74, a0, a1, u, u1, 63, 32); strip(m.leather, k, 0.1, 0.74, 0.07, 1.04, a0, a1, u, u1, 32, 1);
strip(m.vinyl, k, 0.07, 1.04, 0.0, 1.075, [a0[0], 0.8, a0[2]], [a1[0], 0.8, a1[2]], tU, tV, 0, 8); strip(m.vinyl, k, 0, 1.075, -0.05, 1.04, up, up, tU, tV, 8, 12);
strip(m.vinyl, k, 0.12, 0.47, 0.5, 0.475, up, up, tU, tV, 0, 24); strip(m.vinyl, k, 0.5, 0.475, 0.565, 0.43, [a0[0], 0.9, a0[2]], [a1[0], 0.9, a1[2]], tU, tV, 24, 28); strip(m.vinyl, k, 0.565, 0.43, 0.55, 0.32, a0, a1, tU, tV, 28, 32); strip(m.black, k, 0.55, 0.32, 0.5, 0.29, a0, a1, tU, tV, 0, 2); strip(m.black, k, 0.5, 0.29, 0.5, 0, a0, a1, tU, tV, 2, 16);
u = u1;
}
[0, path.length - 1].forEach(function (j) {
var f = [0, 0, 1], prof = [[-0.05, 0], [-0.05, 1.04], [0, 1.075], [0.07, 1.04], [0.13, 0.47], [0.5, 0.475], [0.565, 0.43], [0.55, 0.3], [0.5, 0.29], [0.5, 0]];
[[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 9], [4, 5, 9], [5, 6, 7], [5, 7, 9]].forEach(function (t) { var P = t.map(function (q) { return pt(j, prof[q][0], prof[q][1]); }), V = t.map(function (q) { return [prof[q][0] * 60 + 8, 30 - prof[q][1] * 28]; }); M.tri(m.vinyl, P[0], P[1], P[2], f, f, f, V[0], V[1], V[2]); });
});
if (n < BX.length - 1) M.box(m.vinyl, bx + HW - 0.07, bx + BP - HW + 0.07, 1.03, 1.062, Z0, Z0 + 1.3, {});
OCC.push([bx - HW, bx - HW + 0.07, 0, 1.03, Z0, Z0 + 1.3]); OCC.push([bx + HW - 0.07, bx + HW, 0, 1.03, Z0, Z0 + 1.3]);
var tz = Z0 + 1.12;
M.disc(m.round, bx, 0.75, tz, 0.53, 20, { rings: 3 }); M.lathe(m.black, bx, tz, [[0.5, 0.715], [0.53, 0.725], [0.53, 0.75]], 20); M.lathe(m.iron, bx, tz, [[0.045, 0.03], [0.04, 0.715]], 8); M.lathe(m.iron, bx, tz, [[0.29, 0], [0.28, 0.02], [0.05, 0.05]], 16);
OCC.push([bx - 0.42, bx + 0.42, 0.72, 0.745, tz - 0.42, tz + 0.42]); shadow(bx, tz, 0.75, 0.7);
votive(bx + (n % 2 ? 0.13 : -0.1), 0.75, tz - 0.05, 0.9);
var py = 1.62; M.chain(m.iron, [[bx, CH, tz], [bx, py + 0.36, tz]], [0.006, 0.006], 4, {}); M.lathe(m.cone, bx, tz, [[0.085, py], [0.034, py + 0.2], [0.05, py + 0.36]], 10); M.disc(m.spot, bx, py + 0.012, tz, 0.075, 10, { down: true });
light([bx, py - 0.02, tz], WARM, 2.6, 2.7, { down: true }); light([bx, py + 0.02, tz + 0.1], WARM, 1.9, 2.7, { no: true }); GLO.push([bx, py - 0.03, tz, 0.2, [255, 206, 130], 0.45]);
if (!(n - 3)) { var hp = [[0, 0.42], [0.3, 0], [0, -0.42], [-0.3, 0]]; for (k = 0; k < 4; k++) { var e = hp[k], g = hp[(k + 1) % 4]; M.chain(m.dark, [[bx + e[0], 1.72 + e[1], Z0 + 0.05], [bx + g[0], 1.72 + g[1], Z0 + 0.05]], [[0.02, 0.028], [0.02, 0.028]], 4, { sq: 1, cap: true }); } }
});
[4.4, 7.4, 10.0, 12.6].forEach(function (x) { light([x, 1.7, 0.1], [1, 0.78, 0.6], 0.85, 3.0, { no: true }); });
(function () {
var x = 7.62, y = 1.68, z = Z0 + 0.1, c = -1, s = 0;
function at(u, v, w) { return [x + u * c + v * s, y - u * s - v * c, z + (w || 0)]; }   // u runs toward the bill
M.chain(m.fishskin, [at(-0.76, -0.2, 0.02), at(-0.55, -0.09, 0.03), at(-0.25, 0.03, 0.05), at(0.08, 0.075, 0.055), at(0.34, 0.03, 0.045), at(0.52, -0.05, 0.03), at(0.62, -0.1, 0.02), at(1.0, -0.27, 0.02)], [[0.016, 0.02], [0.03, 0.055], [0.05, 0.1], [0.055, 0.115], [0.045, 0.09], [0.026, 0.045], [0.012, 0.016], [0.004, 0.005]], 8, { axis: [0, 0, 1], cap: true });
M.quad(m.sail, at(-0.46, -0.02, 0.03), at(0.36, 0.03, 0.03), at(0.36, 0.66, 0.06), at(-0.46, 0.66, 0.06), { n: [0, 0, 1], uv: [128, 0, 0, 64], sub: 0.3 });
var fin = { t: E.solid('#2a3158'), two: true }, f = [0, 0, 1], q = [0, 0]; [[[-0.72, -0.16], [-1.16, -0.13], [-0.8, -0.24]], [[-0.72, -0.18], [-0.75, -0.58], [-0.82, -0.23]], [[0.3, -0.05], [0.2, -0.2], [0.12, -0.03]], [[-0.36, -0.06], [-0.42, -0.24], [-0.47, -0.1]]].forEach(function (v) { M.tri(fin, at(v[0][0], v[0][1], 0.07), at(v[1][0], v[1][1], 0.05), at(v[2][0], v[2][1], 0.07), f, f, f, q, q, q); });
M.quad({ t: E.solid('#0c0c10') }, at(0.44, -0.005, 0.09), at(0.465, -0.005, 0.09), at(0.465, 0.02, 0.09), at(0.44, 0.02, 0.09), { n: f });
light([7.4, 2.2, Z0 + 0.7], [0.6, 0.55, 1], 0.5, 1.4, { no: true });
})();
[4.62, 5.18].forEach(function (x, n) { M.quad(m['menu' + n], [x + 0.26, 1.28, Z0 + 0.03], [x - 0.26, 1.28, Z0 + 0.03], [x - 0.26, 2.16, Z0 + 0.03], [x + 0.26, 2.16, Z0 + 0.03], { n: [0, 0, 1], uv: [64, 0, 0, 128] }); });
[[3.78, 1.3, 0.72], [13.05, 1.24, 0.9]].forEach(function (p) { M.quad(m.land, [p[0] - p[2] / 2, p[1], Z0 + 0.03], [p[0] + p[2] / 2, p[1], Z0 + 0.03], [p[0] + p[2] / 2, p[1] + p[2] * 0.75, Z0 + 0.03], [p[0] - p[2] / 2, p[1] + p[2] * 0.75, Z0 + 0.03], { n: [0, 0, 1], sub: 0.2 }); });
(function (x) { M.box(OB.blue, x - 0.09, x + 0.09, 1.062, 1.1, Z0 + 0.3, Z0 + 0.6, {}); M.box(OB.red, x - 0.08, x + 0.08, 1.1, 1.14, Z0 + 0.32, Z0 + 0.61, {}); M.box(m.black, x - 0.07, x + 0.07, 1.062, 1.34, Z0 + 0.12, Z0 + 0.14, {}); M.quad(OB.face, [x - 0.055, 1.08, Z0 + 0.142], [x + 0.055, 1.08, Z0 + 0.142], [x + 0.055, 1.325, Z0 + 0.142], [x - 0.055, 1.325, Z0 + 0.142], { n: [0, 0, 1] }); })(9.75);
captain(3.72, Z0 + 1.78, -1.1); captain(7.0, Z0 + 1.76, -2.2); captain(10.52, Z0 + 1.82, -1.3);
BX.forEach(function (bx, n) { var tz = Z0 + 1.12, q = M.n; M.quad(m.menu, [-0.045, 0, 0.03], [0.045, 0, 0.03], [0.045, 0.12, 0], [-0.045, 0.12, 0], { n: [0, 0.3, 1] }); M.quad(m.menu, [0.045, 0, -0.03], [-0.045, 0, -0.03], [-0.045, 0.12, 0], [0.045, 0.12, 0], { n: [0, 0.3, -1] }); M.place(q, bx + 0.22 - n % 2 * 0.36, 0.752, tz - 0.16, -1.6 + n * 0.5, 1); M.lathe(m.iron, bx + 0.06 + n % 2 * 0.14, tz + 0.18, [[0.05, 0.752], [0.055, 0.775], [0.045, 0.772]], 8); });
[[4.1, -0.12, 'amber', 0.5, 1], [6.17, 0.3, 'cut', 0.35, 0], [10.9, 0.28, 'amber', 0.2, 2], [8.42, 0.26, 'cut', 0, 0], [13.3, 0.24, 'cut', 0.55, 4]].forEach(function (g) { glassAt(g[0], 0.752, Z0 + 1.12 + g[1], g[2], g[3], g[4]); });
var LM = { x: X1 - 0.05, y: 1.36, z: -0.14, ry: 0.27, rz: 1.34, rect: true };
group(function () {
M.box(m.black, -3.24, -3.16, 0, 2.16, 0, 0.09, { sub: 0.4 }); M.box(m.black, -2.12, -2.04, 0, 2.16, 0, 0.09, { sub: 0.4 }); M.box(m.black, -3.24, -2.04, 2.08, 2.16, 0, 0.09, { sub: 0.4 });
M.box(m.black, -3.16, -2.12, 0.01, 2.08, 0.005, 0.03, { sub: 0.3 }); M.box(m.iron, -3.02, -2.26, 1.02, 1.07, 0.06, 0.1, {}); [-3.0, -2.3].forEach(function (x) { M.box(m.iron, x - 0.02, x + 0.02, 1.01, 1.08, 0.03, 0.07, {}); });
sign(-2.64, 2.28, 0.06, 0.17, 0.085); light([-2.64, 2.2, 0.3], [1, 0.42, 0.3], 0.5, 1.2, { no: true });
(function () {
var a = -1.6, b = 1.32, z = 0.13, i; M.box(m.sofap, a + 0.05, b - 0.05, 0.1, 0.3, z, z + 0.62, { sub: 0.2 });
for (i = 0; i < 3; i++) { var x0 = a + 0.14 + i * (b - a - 0.28) / 3, x1 = x0 + (b - a - 0.28) / 3 - 0.012; M.chain(m.sofap, [[x0, 0.365, z + 0.4], [x0 + 0.03, 0.37, z + 0.4], [x1 - 0.03, 0.37, z + 0.4], [x1, 0.365, z + 0.4]], [[0.23, 0.05], [0.26, 0.075], [0.26, 0.075], [0.23, 0.05]], 8, { axis: [0, 0, 1], cap: true, sq: 0.7 }); }
M.quad(m.sofa, [a + 0.1, 0.4, z + 0.2], [b - 0.1, 0.4, z + 0.2], [b - 0.1, 0.8, z + 0.06], [a + 0.1, 0.8, z + 0.06], { n: [0, 0.3, 0.95], uv: [0, 64, (b - a) / 1.0 * 128, 0], sub: 0.2 });
M.chain(m.sofap, [[a, 0.79, z + 0.05], [b, 0.79, z + 0.05]], [0.07, 0.07], 8, { cap: true }); [a + 0.06, b - 0.06].forEach(function (x) { M.box(m.sofa, x - 0.07, x + 0.07, 0.12, 0.6, z + 0.02, z + 0.62, { sub: 0.2 }); M.chain(m.sofap, [[x, 0.62, z], [x, 0.62, z + 0.64]], [0.095, 0.095], 9, { cap: true }); });
OCC.push([a, b, 0, 0.62, z, z + 0.6]); shadow((a + b) / 2, z + 0.4, 1.8, 0.6);
})();
M.box(m.gilt, LM.z - LM.rz - 0.06, LM.z + LM.rz + 0.06, LM.y - LM.ry - 0.06, LM.y + LM.ry + 0.06, 0, 0.035, { sub: 0.3 }); M.quad(m.glass, [LM.z - LM.rz, LM.y - LM.ry, 0.037], [LM.z + LM.rz, LM.y - LM.ry, 0.037], [LM.z + LM.rz, LM.y + LM.ry, 0.037], [LM.z - LM.rz, LM.y + LM.ry, 0.037], { n: [0, 0, 1], sub: 0.3 });
M.box(m.hood, -1.62, 1.34, 1.83, 1.86, 0.01, 0.3, { sub: 0.2 }); [-1.5, -0.14, 1.22].forEach(function (x) { M.box(m.iron, x - 0.012, x + 0.012, 1.68, 1.83, 0.01, 0.03, {}); M.box(m.iron, x - 0.012, x + 0.012, 1.81, 1.83, 0.01, 0.26, {}); });
[-1.3, -0.72, 0.42, 1.02].forEach(function (x) { thing('ship', x, 1.865, 0.15); }); thing('candle', -0.36, 1.865, 0.2); thing('urn', -0.14, 1.865, 0.14); thing('candle', 0.1, 1.865, 0.2);
[0.62, 1.0, 1.38, 1.76].forEach(function (y, k) { M.box(m.hood, 1.86, 3.36, y - 0.03, y, 0.01, 0.27, { sub: 0.2 }); [['books', 'b', 'kettle', 'b'], ['b', 'candle', 'urn', 'clock'], ['pins', 'lamp', 'b', 'stack'], ['ship', 'fig', 'ship']][k].forEach(function (t, n, all) { thing(t, 1.86 + 1.5 * (n + 0.6) / (all.length + 0.2), y, 0.14); }); });
[2.1, 3.12].forEach(function (x) { M.box(m.iron, x - 0.015, x + 0.015, 0, 1.76, 0.02, 0.05, { sub: 0.4 }); });
M.lathe(m.iron, 1.6, 0.1, [[0.02, 1.72], [0.05, 1.8], [0.03, 1.9], [0.06, 1.98], [0.02, 2.08]], 8); M.box(m.brass, 1.575, 1.625, 1.2, 1.75, 0.01, 0.03, {}); light([1.6, 2.0, 0.3], [1, 0.5, 0.14], 2.4, 1.7, { no: true }); GLO.push([1.6, 2.02, 0.12, 0.42, [255, 130, 30], 0.6]); GLO.push([1.6, 1.98, 0.14, 0.15, [255, 210, 130], 0.6]);
M.box(m.dark, -1.98, -1.7, 0.5, 0.53, 0.06, 0.4, {}); [-1.96, -1.72].forEach(function (x) { [0.08, 0.38].forEach(function (z) { M.box(m.dark, x - 0.012, x + 0.012, 0, 0.5, z - 0.012, z + 0.012, {}); }); }); lamp(-1.84, 0.53, 0.23, 0.2, 0.1, 1.1);
[[-0.86, 0], [0.62, 1]].forEach(function (t) { var x = t[0], z = 1.32, y = 0.56; M.disc(m.round, x, y, z, 0.37, 18, { rings: 2 }); M.lathe(m.black, x, z, [[0.35, y - 0.03], [0.37, y - 0.02], [0.37, y]], 18); M.lathe(m.iron, x, z, [[0.035, 0.03], [0.03, y - 0.03]], 8); M.lathe(m.iron, x, z, [[0.22, 0], [0.21, 0.02], [0.04, 0.045]], 14); OCC.push([x - 0.3, x + 0.3, y - 0.03, y - 0.005, z - 0.3, z + 0.3]); shadow(x, z, 0.52, 0.5); votive(x + 0.04, y, z + 0.03, 1.3); glassAt(x - 0.17, y + 0.002, z + (t[1] ? 0.12 : -0.14), t[1] ? 'amber' : 'cut', 0.4, t[1] ? 1 : 4); });
captain(-0.1, 1.86, -1.5708);
light([-0.2, 2.25, 1.3], WARM, 1.5, 2.6, { no: true }); light([-0.15, 2.3, 0.5], AMBER, 1.0, 1.9, { no: true });
}, 1, X1, 0);
M.quad(m.barfront, [B0, 0, 1.68], [B1, 0, 1.68], [B1, 1.02, 1.68], [B0, 1.02, 1.68], { n: [0, 0, -1], uv: [0, 0, (B1 - B0) / 2 * 128, 64], sub: 0.3 });
M.quad(m.barfront, [B1, 0, 1.68], [B1, 0, Z1], [B1, 1.02, Z1], [B1, 1.02, 1.68], { n: [1, 0, 0], uv: [0, 0, (Z1 - 1.68) / 2 * 128, 64], sub: 0.3 });
M.quad(m.barfront, [B0, 0, 1.68], [B0, 0, 2.2], [B0, 1.02, 2.2], [B0, 1.02, 1.68], { n: [-1, 0, 0], uv: [0, 0, 32, 64], sub: 0.3 });
M.box(m.granite, B0 - 0.05, CO, 1.02, 1.09, 1.46, 2.24, { tpm: 64, sub: 0.25 }); M.box(m.granite, CO - 0.78, CO, 1.02, 1.09, 2.24, Z1, { tpm: 64, sub: 0.25, skip: 'z' });
M.chain(m.brass, [[B0, 0.2, 1.52], [CO - 0.06, 0.2, 1.52], [CO - 0.06, 0.2, Z1 - 0.02]], [0.022, 0.022, 0.022], 6, { cap: true }); for (i = B0 + 0.3; i < B1; i += 1.5) M.chain(m.brass, [[i, 0.2, 1.52], [i, 0.2, 1.68]], [0.012, 0.012], 4, {}); [2.2, 3.2].forEach(function (z) { M.chain(m.brass, [[CO - 0.06, 0.2, z], [B1, 0.2, z]], [0.012, 0.012], 4, {}); });
OCC.push([B0, CO - 0.04, 0, 1.08, 1.5, 2.2]); OCC.push([CO - 0.74, CO - 0.04, 0, 1.08, 2.2, Z1]);
function stool(x, z, n) {
var y = 0.76, k, a; M.lathe(m.redseat, x, z, [[0.17, y - 0.1], [0.215, y - 0.07], [0.225, y - 0.02], [0.2, y + 0.015]], 12); M.disc(m.redseat, x, y + 0.015, z, 0.2, 12);
var N = 7, C = []; for (k = 0; k <= N; k++) { a = n + 3.14159 + (k / N - 0.5) * 3.0; var ed = Math.pow(Math.abs(k / N - 0.5) * 2, 2.4), tp = 1.27 - ed * 0.3; C.push([[x + Math.cos(a) * 0.215, y - 0.04, z + Math.sin(a) * 0.215], [x + Math.cos(a) * (0.285 - ed * 0.03), tp, z + Math.sin(a) * (0.285 - ed * 0.03)], [Math.cos(a), 0.1, Math.sin(a)]]); }
for (k = 0; k < N; k++) { var p = C[k], q = C[k + 1], u0 = k / N * 128, u1 = (k + 1) / N * 128; M.tri(m.tuft, p[0], q[0], q[1], p[2], q[2], q[2], [u0, 63], [u1, 63], [u1, 0]); M.tri(m.tuft, p[0], q[1], p[1], p[2], q[2], p[2], [u0, 63], [u1, 0], [u0, 0]); }
M.chain(m.redseat, C.map(function (c) { return c[1]; }), C.map(function () { return 0.017; }), 5, { cap: true });
for (k = 0; k < 4; k++) { a = n + 0.785 + k * 1.5708; M.chain(m.iron, [[x + Math.cos(a) * 0.07, y - 0.09, z + Math.sin(a) * 0.07], [x + Math.cos(a) * 0.25, 0, z + Math.sin(a) * 0.25]], [0.017, 0.013], 5, {}); }
var ring = [], ax = []; for (k = 0; k <= 14; k++) { a = k / 14 * 6.2832; ring.push([x + Math.cos(a) * 0.2, 0.28, z + Math.sin(a) * 0.2]); ax.push([0, 1, 0]); } M.chain(m.chrome, ring, ring.map(function () { return 0.012; }), 5, { axes: ax });
shadow(x, z, 0.36, 0.34);
}
var ST = []; for (i = 0; i < 15; i++) { var sx = 1.45 + i * 0.79; ST.push(sx); if (i > 3) stool(sx, 1.1, 1.5708 + (r() - 0.5) * 0.5); }
M.quad(m.dark, [B0 - 0.1, 0, Z1], [CO, 0, Z1], [CO, CH, Z1], [B0 - 0.1, CH, Z1], { n: [0, 0, -1], uv: [0, 0, 400, 64], sub: 0.5 });
M.quad(m.dark, [B0 - 0.1, 0, 3.05], [B0 - 0.1, 0, Z1], [B0 - 0.1, CH, Z1], [B0 - 0.1, CH, 3.05], { n: [-1, 0, 0], sub: 0.4 }); M.quad(m.dark, [B0 - 0.1, 0, 3.05], [B0, 0, 3.05], [B0, CH, 3.05], [B0 - 0.1, CH, 3.05], { n: [0, 0, -1], sub: 0.4 }); M.quad(m.dark, [B0, 0, 3.05], [B0, 0, Z1], [B0, CH, Z1], [B0, CH, 3.05], { n: [1, 0, 0], sub: 0.4 });
[[4.1, 5.8], [6.0, 8.2]].forEach(function (s) { M.quad(m.shelf, [s[1], 0.98, Z1 - 0.14], [s[0], 0.98, Z1 - 0.14], [s[0], 2.3, Z1 - 0.14], [s[1], 2.3, Z1 - 0.14], { n: [0, 0, -1], uv: [0, 0, (s[1] - s[0]) / 1.32 * 128, 128], sub: 0.3 }); light([(s[0] + s[1]) / 2, 1.75, Z1 - 0.7], AMBER, 0.75, 1.7, { no: true }); });
[5.9, 8.3, 12.72].forEach(function (c) { M.box(m.flute, c - 0.1, c + 0.1, 0.95, 2.3, Z1 - 0.3, Z1 - 0.12, {}); M.box(m.hood, c - 0.14, c + 0.14, 2.3, CH, Z1 - 0.34, Z1 - 0.1, {}); M.box(m.hood, c - 0.13, c + 0.13, 2.22, 2.27, Z1 - 0.33, Z1 - 0.1, {}); });
M.box(m.dark, B0, CO - 0.78, 0.02, 0.94, 3.05, Z1, { tpm: 40, sub: 0.6 }); M.box(m.black, B0, CO - 0.78, 0.94, 0.98, 3.02, Z1, { sub: 0.6 });
var t0 = 8.85, t1 = 12.35, tz0 = Z1 - 0.78;
M.box(m.hood, t0 - 0.06, t1 + 0.06, 2.0, CH, tz0 - 0.03, Z1, { tpm: 40, sub: 0.4 }); M.box(m.hood, t0 - 0.06, t1 + 0.06, 0.98, 1.3, tz0 - 0.03, Z1, { tpm: 40, sub: 0.4 });
M.quad(m.tank, [t1, 1.3, tz0], [t0, 1.3, tz0], [t0, 2.0, tz0], [t1, 2.0, tz0], { n: [0, 0, -1], uv: [0, 0, 256, 64], sub: 0.6 });
[[t0, -1], [t1, 1]].forEach(function (s) { M.quad(m.tank, [s[0], 1.3, tz0], [s[0], 1.3, Z1], [s[0], 2.0, Z1], [s[0], 2.0, tz0], { n: [s[1], 0, 0], uv: [0, 0, 56, 64] }); });
[t0, (t0 + t1) / 2, t1].forEach(function (x) { M.box(m.iron, x - 0.012, x + 0.012, 1.3, 2.0, tz0 - 0.012, tz0 + 0.012, {}); });
[9.5, 10.6, 11.7].forEach(function (x) { light([x, 1.65, tz0 - 0.25], BLUE, 0.95, 3.0, { no: true }); }); light([10.6, 1.9, 0.6], BLUE, 0.35, 4.2, { no: true });
GLO.push([9.7, 1.65, tz0 - 0.2, 1.0, [60, 70, 210], 0.2]); GLO.push([11.5, 1.65, tz0 - 0.2, 1.0, [60, 70, 210], 0.2]);
[['#ffa640', 0.075], ['#f4f2ea', 0.05], ['#ffd84a', 0.085], ['#4ad8f0', 0.055], ['#ff6a9a', 0.05], ['#ff8a3a', 0.06], ['#e8f0ff', 0.042], ['#ffd84a', 0.05], ['#58e0c0', 0.06]].forEach(function (f, n) { FISH.push({ m: { t: E.solid(f[0]), lit: true, two: true }, s: f[1], y: 1.42 + ((n * 7) % 9) * 0.055, v: 0.09 + (n % 4) * 0.035, o: n * 1.9 }); });
lamp(8.45, 1.09, 1.98, 0.24, 0.14, 1.0); lamp(12.98, 1.09, 1.86, 0.24, 0.14, 1.0); lamp(4.2, 1.09, 1.98, 0.22, 0.13, 0.8);
[9.6, 10.1, 11.1].forEach(function (x) { M.lathe(m.chrome, x, 2.06, [[0.035, 1.09], [0.03, 1.32], [0.05, 1.34], [0.05, 1.37], [0.01, 1.39]], 8); M.chain(m.black, [[x, 1.38, 2.06], [x, 1.52, 2.05]], [[0.014, 0.01], [0.022, 0.012]], 5, { cap: true }); M.chain(m.chrome, [[x, 1.3, 2.05], [x, 1.3, 1.97], [x, 1.25, 1.95]], [0.012, 0.012, 0.01], 5, {}); });
[4.85, 7.35, 9.85, 12.4].forEach(function (x) { votive(x, 1.09, 1.72, 1); }); votive(13.42, 1.09, 2.42, 1); votive(13.44, 1.09, 3.36, 1);
[[4.62, '#3f6a34'], [4.74, '#7a3a1a'], [7.02, '#2f4a5a'], [11.5, '#3f6a34'], [11.62, '#8a5a24']].forEach(function (b) { M.lathe({ t: E.solid(b[1]) }, b[0], 2.1, [[0.036, 1.09], [0.036, 1.27], [0.014, 1.32], [0.013, 1.39]], 8); M.lathe({ t: E.solid('#d9ccae') }, b[0], 2.1, [[0.0375, 1.14], [0.0375, 1.22]], 8); });
var DZ = 2.05, DX = 16.1, BW = 17.55, BZ = 0.42, MR; function DJ(x, y, z) { return [Z1 - z, y, x + Z1 - BW]; }
group(function () {
M.box(m.black, DX - 0.36, DX + 0.32, 0.8, 0.84, DZ - 0.95, DZ + 0.95, { sub: 0.3 }); M.box(m.vinyl, DX - 0.35, DX - 0.33, 0.03, 0.8, DZ - 0.94, DZ + 0.94, { sub: 0.3 }); [-1, 1].forEach(function (s) { M.box(m.vinyl, DX - 0.34, DX + 0.3, 0.03, 0.8, DZ + s * 0.93 - 0.01, DZ + s * 0.93 + 0.01, { sub: 0.3 }); });
OCC.push([DX - 0.35, DX + 0.31, 0, 0.84, DZ - 0.94, DZ + 0.94]); shadow(DX, DZ, 0.75, 1.35);
M.box(m.black, DX - 0.26, DX + 0.25, 0.84, 0.93, DZ - 0.6, DZ + 0.6, {});
m.deck.c = [2.1, 2.1, 2.1]; M.quad(m.deck, [DX + 0.25, 0.934, DZ + 0.6], [DX + 0.25, 0.934, DZ - 0.6], [DX - 0.26, 0.952, DZ - 0.6], [DX - 0.26, 0.952, DZ + 0.6], { n: [0, 1, 0], sub: 0.15 });
M.quad(m.screen, [DX - 0.13, 0.952, DZ + 0.17], [DX - 0.13, 0.952, DZ - 0.17], [DX - 0.24, 1.03, DZ - 0.17], [DX - 0.24, 1.03, DZ + 0.17], { n: [0.6, 0.8, 0] }); M.quad(m.black, [DX - 0.25, 0.94, DZ - 0.18], [DX - 0.25, 0.94, DZ + 0.18], [DX - 0.243, 1.035, DZ + 0.18], [DX - 0.243, 1.035, DZ - 0.18], { n: [-1, 0, 0] });
[-0.36, 0.36].forEach(function (z) { M.lathe(m.chrome, DX - 0.01, DZ + z, [[0.15, 0.945], [0.15, 0.962], [0.135, 0.966]], 18); M.disc(m.black, DX - 0.01, 0.966, DZ + z, 0.135, 18); M.disc({ t: E.solid('#4a8cff'), lit: true }, DX - 0.01, 0.968, DZ + z, 0.03, 8); GLO.push([DX - 0.01, 0.99, DZ + z, 0.13, [70, 130, 255], 0.4]); });
for (i = 0; i < 8; i++) { [-0.36, 0.36].forEach(function (z) { M.box({ t: E.solid(i % 3 ? '#ff8a2a' : '#ffc06a'), lit: true }, DX + 0.165 + (i > 3 ? 0.035 : 0), DX + 0.19 + (i > 3 ? 0.035 : 0), 0.936, 0.946, DZ + z - 0.09 + (i % 4) * 0.048, DZ + z - 0.052 + (i % 4) * 0.048, {}); }); }
for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) M.lathe(m.chrome, DX - 0.07 + j * 0.036, DZ - 0.1 + i * 0.066, [[0.009, 0.94], [0.007, 0.966]], 5);
M.chain(m.iron, [[DX + 0.02, 0.86, DZ - 0.72], [DX - 0.1, 0.89, DZ - 0.78], [DX + 0.02, 0.9, DZ - 0.87], [DX + 0.14, 0.87, DZ - 0.8]], [0.012, 0.012, 0.012, 0.012], 5, {}); [[0.02, -0.71], [0.14, -0.79]].forEach(function (h) { M.lathe(m.black, DX + h[0], DZ + h[1], [[0.04, 0.842], [0.045, 0.865], [0.03, 0.885]], 8); M.disc(m.iron, DX + h[0], 0.885, DZ + h[1], 0.03, 8); });
M.box(m.black, DX - 0.2, DX + 0.12, 0.84, 0.9, DZ + 0.66, DZ + 0.88, {}); for (i = 0; i < 8; i++) M.lathe(m.chrome, DX - 0.14 + (i % 4) * 0.06, DZ + 0.71 + (i > 3 ? 0.08 : 0), [[0.01, 0.9], [0.008, 0.92]], 5);
M.chain(m.iron, [[DX - 0.26, 0.88, DZ + 0.3], [DX - 0.37, 0.8, DZ + 0.34], [DX - 0.37, 0.3, DZ + 0.4], [DX - 0.5, 0.012, DZ + 0.6], [DX - 0.3, 0.012, DZ + 1.3]], [0.008, 0.008, 0.008, 0.008, 0.008], 4, {});
light([DX - 0.1, 1.15, DZ], [0.45, 0.62, 1], 0.8, 1.2, { no: true }); light([DX - 1.0, 2.3, DZ - 0.5], [1, 0.74, 0.58], 2.3, 3.3, { no: true }); light([DX + 1.0, 2.1, DZ + 1.2], [1, 0.46, 0.38], 0.6, 2.4, { no: true });
M.quad(m.orange, [BW, 0, BZ], [BW, 0, Z1], [BW, CH, Z1], [BW, CH, BZ], { n: [-1, 0, 0], uv: [0, 0, (Z1 - BZ) * 32, 80], sub: 0.2 }); M.box(m.tile, BW - 0.025, BW, 0, 0.13, BZ, Z1, { tpm: 64 });
MR = { x: BW - 0.03, y: 1.61, z: 1.64, ry: 0.5, rz: 0.78 }, rim = [], rw = []; for (i = 0; i <= 36; i++) { var ra = i / 36 * 6.28319; rim.push([BW - 0.03, MR.y + Math.sin(ra) * (MR.ry + 0.025), MR.z + Math.cos(ra) * (MR.rz + 0.025)]); rw.push([0.045, 0.04]); }
M.chain(m.gilt, rim, rw, 6, { axis: [1, 0, 0] });
light([BW - 0.95, 2.3, 1.5], WARM, 1.15, 2.7, { no: true });
}, 1, Z1, Z1 - BW);
MR = { ax: 2, x: Z1 - MR.z, y: MR.y, z: Z1 - 0.03, ry: MR.ry, rz: MR.rz };
[[4.98, 1.66, 'amber', 0.4, 1], [7.95, 1.64, 'cut', 0.5, 4], [10.42, 1.6, 'amber', 0.55, 2], [13.36, 3.12, 'amber', 0.5, 0]].forEach(function (g) { glassAt(g[0], 1.09, g[1], g[2], g[3], g[4]); });
for (i = 0; i < 8; i++) glassAt(6.72 + (i % 4) * 0.1, 1.09, 2.05 + (i > 3 ? 0.1 : 0), i % 4 > 1 ? 'amber' : 'cut', 0, 0); for (i = 0; i < 6; i++) glassAt(10.4 + (i % 3) * 0.1, 1.09, 2.05 + (i > 2 ? 0.1 : 0), i % 3 ? 'cut' : 'amber', 0, 0);
[7.62, 8.05, 11.35].forEach(function (x, n) { still(function (T) { bk.shaker(T, x, 1.09, 2.14); if (n % 2) bk.bottle(T, x + 0.11, 1.09, 2.16, n); }); });
[[0.34, DR0 - 0.07, 0, CH], [DR1 + 0.07, PW0, 0, CH], [DR0 - 0.07, DR1 + 0.07, DRH + 0.07, CH]].forEach(function (w) { wall(m.olive, w[0], w[1], w[2], w[3], Z0, 1); });
M.box(m.brick, 0, 0.34, 0, CH, Z0, Z0 + 0.3, { tpm: 64, sub: 0.25 }); M.box(m.olive, DR1 + 0.1, PW0 + 0.02, 0, CH, Z0, Z0 + 0.09, { tpm: 32, sub: 0.25 }); [[0.34, DR0 - 0.07, 0.025], [DR1 + 0.1, PW0, 0.115]].forEach(function (b) { M.box(m.tile, b[0], b[1], 0, 0.13, Z0, Z0 + b[2], { tpm: 64 }); });
M.box(m.black, DR0 - 0.07, DR0, 0, DRH + 0.07, PZ + 0.9, Z0 + 0.05, { sub: 0.3 }); M.box(m.black, DR1, DR1 + 0.07, 0, DRH + 0.07, PZ + 0.9, Z0 + 0.05, { sub: 0.3 }); M.box(m.black, DR0, DR1, DRH, DRH + 0.07, PZ + 0.9, Z0 + 0.05, { sub: 0.3 }); M.box(m.dark, DR0, DR1, 0, 0.012, PZ + 0.9, Z0 + 0.03, { sub: 0.3 });
sign(1.19, 2.12, Z0 + 0.05, 0.17, 0.09); M.box(m.white, 0.42, 0.72, 2.02, 2.12, Z0, Z0 + 0.07, {}); [0.48, 0.66].forEach(function (x) { M.chain(m.chrome, [[x, 2.17, Z0 + 0.04], [x, 2.165, Z0 + 0.12]], [0.045, 0.05], 8, { cap: true }); });
M.box(m.relief, 0.56, 1.24, 1.3, 1.66, Z0, Z0 + 0.03, { sub: 0.3 }); M.chain(OB.face, [[2.42, 2.3, Z0 + 0.005], [2.42, 2.3, Z0 + 0.03]], [0.065, 0.062], 12, { cap: true });
(function () {
var x = 2.86, y = 1.55, z = Z0 + 0.1, k, P = [], W = []; for (k = 0; k <= 18; k++) { var a = k / 18 * 6.2832; P.push([x + Math.cos(a) * 0.075, y + Math.sin(a) * 0.15, z + 0.01]); W.push([0.024 + 0.008 * Math.abs(Math.sin(a * 2)), 0.018]); } M.chain(m.dark, P, W, 6, { axis: [0, 0, 1] }); [1, -1].forEach(function (s) { M.chain(m.dark, [[x, y + s * 0.16, z + 0.01], [x, y + s * 0.24, z + 0.01], [x, y + s * 0.3, z + 0.01]], [[0.05, 0.014], [0.035, 0.014], [0.008, 0.01]], 6, { axis: [1, 0, 0], cap: true }); });
M.chain(OB.face, [[x, y - 0.13, z + 0.003], [x, y, z + 0.003], [x, y + 0.13, z + 0.003]], [[0.03, 0.004], [0.07, 0.004], [0.03, 0.004]], 6, { axis: [1, 0, 0], cap: true });
M.chain(m.black, [[3.03, 1.72, z], [3.03, 1.72, z + 0.02]], [0.085, 0.075], 14, { cap: true }); M.box(m.brass, 2.96, 3.1, 1.36, 1.52, z, z + 0.02, {}); M.box(OB.dark, 2.985, 3.075, 1.385, 1.49, z + 0.02, z + 0.024, {});
})();
light([1.7, 2.1, Z0 + 1.0], [1, 0.8, 0.45], 1.35, 2.3, { no: true }); light([0.9, 2.15, Z0 + 0.6], [1, 0.8, 0.5], 0.5, 1.4, { no: true });
var LF = { v: M.n, f: FLK.length, g: GLO.length, piv: 1.62, a: 0, to: 0 };
(function () {
var a = DR0 + 0.015, b = DR1 - 0.015, zb = Z0 - 0.09, zf = Z0 + 0.17;
M.box(m.dark, a, b, 0.02, DRH - 0.015, zb - 0.03, zb, { sub: 0.25 }); [a, b - 0.035].forEach(function (x) { M.box(m.black, x, x + 0.035, 0.02, DRH - 0.015, zb, zf - 0.02, { sub: 0.25 }); }); M.box(m.black, a, b, DRH - 0.05, DRH - 0.015, zb, zf - 0.02, { sub: 0.25 });
[[0.1, ['stack', 'b', 'globe', 'b']], [0.52, ['kettle', 'books', 'urn']], [0.93, ['books', 'stack', 'candle', 'mug']], [1.32, ['b', 'candle', 'fig', 'clock', 'fig']], [1.72, ['glasses', 'globe', 'candle', 'bongo']]].forEach(function (s) { M.box(m.hood, a + 0.03, b - 0.03, s[0] - 0.035, s[0], zb, zf, { sub: 0.2 }); s[1].forEach(function (t, k) { thing(t, a + 0.17 + k * (b - a - 0.34) / (s[1].length - 1), s[0], (zb + zf) / 2 + 0.02); }); });
[a + 0.2, b - 0.2].forEach(function (x) { M.box(m.iron, x - 0.011, x + 0.011, 0.02, DRH - 0.03, zf, zf + 0.022, { sub: 0.4 }); });
})();
M.bake(LI, AMB, OCC, P1.v); G.bake(LI, GAMB, [], P1.g);
var LEAF = E.mesh(), LMV = E.mesh(), MALL = M.n, MSOL = M.m; LEAF.v = M.v.slice(LF.v * 11, M.n * 11); LEAF.n = M.n - LF.v; LEAF.m = M.m.slice(LF.v / 3);
var WASH = light(DJ(DX - 1.4, 2.3, DZ + 0.1), [0, 0, 0], 1, 3.4, { no: true });
var UPZ = 1.5708;
function who(o) { N.push(o); return o; }
function guest(id, name, x, z, face, look, pose, y) { return who({ id: id, name: name, x: x, z: z, face: face, hh: 1.75, body: { look: look, pose: pose, s: N.length * 1.7, y: y || {} } }); }
var T1 = { seat: 0.46, table: 0.75 }, BO = { seat: 0.47, table: 0.75 }, SB = { seat: 0.77, table: 1.09, foot: 0.33 }, priv = N.length;
group(function () {
var TZ = -1.45, CZ = [TZ - 0.74, TZ + 0.74], TY = 0.75;
guest('ivan', 'ivan', 15.5, TZ + 1.1, -2.75, 'ivan', 'drink');
guest('mani', 'mani', 15.1, CZ[0], UPZ + 0.35, 'mani', 'sittalk', { seat: 0.46, table: TY, turn: 0.35 });
guest('angel', 'angel', 16.8, CZ[1], -UPZ - 0.55, 'angel', 'sittable', { seat: 0.46, table: TY, turn: -0.85 });
guest('g1', '', 16.06, CZ[0] - 0.05, UPZ + 0.1, 0, 'sittable', T1); guest('g2', '', 17.74, CZ[0] - 0.02, UPZ - 0.14, 6, 'sitback', T1); guest('g3', '', 17.55, CZ[1] + 0.07, -UPZ - 0.2, 2, 'sittalk', T1);
}, 0, PX, PZ);
N.slice(priv).forEach(function (p) { p.room = 1; p.lamps = P1.lights; p.only = true; });
guest('g4', '', 6.17, Z0 + 0.4, UPZ - 0.12, 3, 'sittable', BO); guest('g5', '', 6.75, Z0 + 0.4, UPZ + 0.25, 7, 'sittalk', BO); guest('g6', '', 10.52, Z0 + 0.42, UPZ - 0.3, 4, 'sitback', BO); guest('g7', '', 11.15, Z0 + 0.4, UPZ + 0.35, 5, 'sittalk', BO); guest('g8', '', 8.38, Z0 + 0.4, UPZ, 9, 'sittable', BO);
guest('g13', '', 8.96, Z0 + 0.42, UPZ + 0.4, 12, 'sittalk', BO); guest('g14', '', 12.74, Z0 + 0.4, UPZ - 0.3, 14, 'sittalk', BO); guest('g15', '', 13.36, Z0 + 0.42, UPZ + 0.35, 17, 'sitback', BO); guest('g16', '', 10.52, Z0 + 1.86, -1.3, 21, 'sittable', { seat: 0.46, table: 0.75 });
guest('f11', '', 4.0, Z0 + 0.4, UPZ - 0.2, 9, 'sitback', BO); guest('f17', '', 4.56, Z0 + 0.42, UPZ + 0.3, 14, 'sittalk', BO);
guest('g17', '', X1 - 0.6, -0.95, 3.1416 - 0.3, 19, 'sittalk', { seat: 0.4, table: 0.56 }); guest('g18', '', X1 - 0.6, -0.28, 3.1416 + 0.3, 24, 'sitback', { seat: 0.4, table: 0.56 }); guest('g26', '', X1 - 1.86, -0.1, 0.0, 11, 'sittable', { seat: 0.45, table: 0.56 });
function sb(o) { var y = { seat: 0.77, table: 1.09, foot: 0.33 }; for (var k in o) y[k] = o[k]; return y; }
guest('g9', '', ST[4], 1.12, UPZ - 0.1, 1, 'stoolchat', sb({ to: -0.7 })); guest('g10', '', ST[5], 1.12, UPZ + 0.12, 13, 'served', sb({ to: 0.8 })); guest('g19', '', ST[6], 1.12, UPZ - 0.05, 16, 'served', sb({ to: -0.5 })); guest('g20', '', ST[7], 1.12, UPZ + 0.3, 20, 'stool', sb());
guest('g21', '', ST[9], 1.12, UPZ - 0.08, 22, 'served', sb({ to: -0.6 })); guest('g11', '', ST[10], 1.12, UPZ + 0.12, 8, 'served', sb({ to: 0.6 })); guest('g12', '', ST[12], 1.12, UPZ - 0.2, 0, 'stoolchat', sb({ to: -0.7 })); guest('g22', '', ST[13], 1.12, UPZ + 0.15, 15, 'served', sb({ to: 0.7 }));
guest('g24', '', ST[14], 1.12, UPZ + 0.5, 23, 'stool', sb());
guest('g25', '', 14.06, 2.02, 3.1416 + 0.06, 25, 'leanbar', { table: 1.09, to: 0.5 }); guest('g23', '', 14.06, 2.86, 3.1416 - 0.16, 18, 'leanbar', { table: 1.09, got: 1, calm: 1, fullR: 0.6, to: -0.6 });
[[14.06, 0.63, 0.47, 10, 'handup'], [13.88, 1.21, 0.37, 3, 'dance'], [14.51, 0.29, 0.62, 7, 'sway'], [14.6, 0.73, 0.52, 0, 'twostep'], [14.47, 1.69, 0.27, 4, 'dance'], [15.02, 0.38, 0.67, 8, 'nod'], [14.74, 2.26, 0.07, 1, 'twostep'], [15.74, 0.63, 0.97, 6, 'danceup'], [15.12, 2.62, -0.03, 2, 'dance'], [15.58, 0.05, 1.17, 11, 'talk'], [14.18, 2.71, 0.17, 5, 'nod'], 0, [13.45, 2.2, 0.0, 9, 'danceup'], [13.5, 1.75, 0.15, 2, 'sway'], [13.28, 1.12, 0.3, 17, 'nod'], [14.0, 3.2, -0.1, 21, 'talk'], [14.7, 3.12, -0.15, 12, 'twostep']].forEach(function (q, n) { if (!q) return; var p = DJ(q[0], 0, q[1]); guest('f' + n, '', p[0], p[2], q[2] + UPZ, q[3], q[4]); });
guest('g27', '', 7.62, 0.42, -0.35, 13, 'talk'); guest('g28', '', 8.32, 0.3, 3.1416 - 0.5, 18, 'lean');
guest('karrey', A.L('pantalones enormes', 'big pants'), 14.85, 1.0, 1.2, 'karrey', 'bigpants', { turn: -0.5 }).lamps = [{ p: [15.7, 2.2, 2.0], c: [0.95, 0.85, 0.72], r: 2.6 }];
N.forEach(function (p, n) { p.body.y = p.body.y || {}; var y = {}; for (var k in p.body.y) y[k] = p.body.y[k]; if (!y.cup) y.cup = n % 3 ? 'cut' : 'amber'; p.body.y = y; });
who({ id: 'shelf', name: A.L('el librero', 'the bookshelf'), thing: true, shrine: true, x: (DR0 + DR1) / 2, z: Z0 + 0.2, y0: 0, hh: 2.0, hw: 0.5, face: UPZ });
var BAR = E.mesh(), CREW = [], TOP = 1.09, last = -1, HOME = -1.5708;
function rnd(a, b) { return a + Math.random() * (b - a); }
function person(id) { return N.filter(function (p) { return !(p.id.length - id.length) ? p.id.indexOf(id) > -1 : false; })[0]; }
function hand(p, c) { var cs = Math.cos(p.face), sn = Math.sin(p.face); return [p.x + c[2] * cs - c[0] * sn, c[1] - GHH + (p.y0 || 0), p.z + c[2] * sn + c[0] * cs]; }
var GHH = 0.054;
[['bar1', 6.2, 2.5, ['g19', 'g10'], true, 'cut'], ['bar2', 9.0, 2.53, ['g21', 'g11'], false, 'amber'], ['bar3', 12.1, 2.5, ['g22', 'g25'], false, 'cut']].forEach(function (b, n) {
var p = who({ id: b[0], name: '', x: b[1], z: b[2], face: HOME, hh: 1.75, lamps: [{ p: [b[1] + 0.3, 2.25, 1.55], c: [1.35, 0.98, 0.66], r: 2.1 }], body: { look: b[0], pose: 'tend', s: n * 5 + 1, y: { act: 'wipe', top: TOP, table: TOP, r: 'cloth', l: 'none' } } });
var c = { p: p, back: b[4], kind: b[5], i: 0, t: rnd(0, 1.5), jobs: [], seats: b[3].map(function (id, k) { var q = person(id), has = k ? n % 2 : (n + 1) % 2; q.body.y.cup = b[5]; q.body.y.got = has ? 1 : 0; q.body.y.calm = 1; q.body.y.fullR = has ? 0.7 : 0; q.body.y.juice = (n * 2 + k) % 5; return { p: q, left: has ? rnd(16, 34) : 0, st: has ? 2 : 0 }; }), g: null, turn: 0, n: n };
c.jobs = [[['wipe', 'polish', 'chat'][n], 2 + n * 1.7]]; CREW.push(c);
});
function spot(s) { return hand(s.p, [0.16, TOP + 0.057, 0.44]); }
function plan(c) {
var w = c.seats.filter(function (s) { return !s.st; })[0], e = c.seats.filter(function (s) { return !(s.st - 4); })[0], J = [];
if (e) J.push(['take', 0.8, e], ['down', 0.6]);
else if (w) { c.shaken = Math.random() < 0.5; c.juice = Math.floor(Math.random() * 5); c.p.body.y.juice = c.juice; J.push(['set', 0.8]); if (c.shaken) J.push(['tins', 0.8], ['shake', rnd(2.6, 4.2)], ['tin', 1.9]); else J.push([c.back ? 'reach' : 'rail', c.back ? 2.6 : 0.8], ['pour', 2.0]); J.push(['stow', 0.7], ['serve', 0.9, w], ['chat', rnd(2, 4), w]); }
else J.push([['chat', 'polish', 'wipe', 'look'][Math.floor(Math.random() * 4)], rnd(3, 7)]);
return J;
}
function face(c, x, z) { var a = Math.atan2(z - c.p.z, x - c.p.x) - HOME; return Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)))); }
function crew(t) {
var dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, t - last)); last = t; BAR.clear();
CREW.forEach(function (c) {
var from = BAR.n, y = c.p.body.y, j = c.jobs[0]; c.t += dt; while (c.t > j[1]) { c.t -= j[1]; finish(c, j); c.jobs.shift(); if (!c.jobs.length) c.jobs = plan(c); j = c.jobs[0]; begin(c, j); }
var a = j[0], k = Math.min(1, c.t / j[1]), e = Math.sin(k * 3.1416); y.k = k; y.act = a; y.tiltR = 0; y.to = 0; c.p.face = HOME;
if (a.indexOf('reach') > -1) { var u = k < 0.2 ? k / 0.2 : (k > 0.8 ? (1 - k) / 0.2 : 1); u = u * u * (3 - 2 * u); c.p.face = HOME + 3.1416 * u; y.k = Math.max(0, Math.min(1, (k - 0.22) / 0.56)); y.r = k > 0.5 ? 'bottle' : 'none'; if (k > 0.5) y.tiltR = 0; }
if (a.indexOf('pour') > -1) { y.tiltR = 2.0 * Math.min(1, e * 1.8); y.fullL = Math.max(0, Math.min(1, (k - 0.25) * 2)) * 0.72; }
if (a.indexOf('tin') > -1) if (a.length < 4) { y.tiltR = 2.0 * Math.min(1, e * 1.8); y.fullL = Math.max(0, Math.min(1, (k - 0.25) * 2)) * 0.72; }
if (a.indexOf('shake') > -1) y.tiltR = -0.9; if (a.indexOf('tins') > -1) y.act = 'rail'; if (a.indexOf('stow') > -1) { y.act = 'rail'; y.k = 1 - k; } if (a.indexOf('take') > -1) { y.act = 'serve'; y.k = 1 - k; } if (a.indexOf('down') > -1) { y.act = 'set'; y.k = 1 - k; }
if (a.indexOf('chat') > -1) y.to = j[2] ? face(c, j[2].p.x, j[2].p.z) : face(c, c.seats[c.n % 2].p.x, 1.1); if (a.indexOf('look') > -1) { y.act = 'chat'; y.to = c.n > 1 ? -0.95 : 0.95; if (!(c.n - 1)) y.to = Math.sin(t * 0.2) > 0 ? 0.95 : -0.95; }
if (c.g) if (!c.held) put(c.g.p, c.kind, c.g.full, c.juice);
if (y.at) if (y.atL) if (y.tiltR > 1.6) if (y.fullL > 0.02) if (k < 0.8) { var h = hand(c.p, y.atL); BAR.chain(WA.pour, [[h[0] + 0.005, h[1] + 0.02, h[2]], [h[0] + 0.012, h[1] + 0.16, h[2]]], [0.006, 0.005], 4, {}); }
c.seats.forEach(function (s) { seat(c, s, dt); });
BAR.shade(from, [c.p.x, 1.2, 1.85], NEARBY, AMB);
});
}
var WA = bk.wares(); var NEARBY = LI.filter(function (L) { return L.p[2] > 0.4 ? L.p[0] < 14 : false; });
function put(p, kind, full, juice) { bk.tumbler(BAR, p[0], TOP + 0.001, p[2], kind, full, juice, false); }
function begin(c, j) {
var y = c.p.body.y, a = j[0]; c.held = false; y.r = 'none'; y.l = 'none';
if (a.indexOf('wipe') > -1) y.r = 'cloth'; if (a.indexOf('polish') > -1) { y.r = 'cloth'; y.l = c.n % 2 ? 'cut' : 'amber'; y.fullL = 0; }
if (a.indexOf('set') > -1) { y.l = c.kind; y.fullL = 0; c.held = true; }
if (a.indexOf('rail') > -1) y.r = 'bottle'; if (a.indexOf('tins') > -1) y.r = 'shaker'; if (a.indexOf('shake') > -1) y.r = 'shaker'; if (a.indexOf('stow') > -1) y.r = c.shaken ? 'shaker' : 'bottle';
if (a.indexOf('pour') > -1) { y.r = 'bottle'; y.l = c.kind; y.fullL = 0; c.held = true; } if (a.length < 4) if (a.indexOf('tin') > -1) { y.r = 'shaker'; y.l = c.kind; y.fullL = 0; c.held = true; }
if (a.indexOf('serve') > -1) { y.l = c.kind; y.fullL = 0.72; c.held = true; } if (a.indexOf('take') > -1) { y.l = c.kind; y.fullL = 0; c.held = true; j[2].st = 0; j[2].g = null; } if (a.indexOf('down') > -1) { y.l = c.kind; y.fullL = 0; c.held = true; }
}
function finish(c, j) {
var y = c.p.body.y, a = j[0], h = y.atL ? hand(c.p, y.atL) : [c.p.x, TOP, c.p.z - 0.33];
if (a.indexOf('set') > -1) c.g = { p: h, full: 0 }; if (a.indexOf('pour') > -1) c.g = { p: h, full: 0.72 }; if (a.length < 4) if (a.indexOf('tin') > -1) c.g = { p: h, full: 0.72 };
if (a.indexOf('serve') > -1) { c.g = null; j[2].st = 1; j[2].t = 0; j[2].from = h; j[2].juice = c.juice; j[2].full = 0.72; }
}
function seat(c, s, dt) {
var y = s.p.body.y, q; if (s.st < 1) { y.got = 0; return; }
if (s.st < 2) { s.t += dt / 0.55; q = Math.min(1, s.t); q = 1 - (1 - q) * (1 - q); var a = spot(s); put([s.from[0] + (a[0] - s.from[0]) * q, 0, s.from[2] + (a[2] - s.from[2]) * q], c.kind, s.full, s.juice); y.fullR = s.full; y.juice = s.juice; y.calm = 1; if (s.t > 1.25) { s.st = 2; s.left = rnd(22, 46); s.all = s.left; y.got = 0; } return; }
if (s.st < 3) { y.got = Math.min(1, (y.got || 0) + dt / 0.7); if (y.got < 0.5) put(spot(s), c.kind, s.full || 0.7, s.juice); s.left -= dt; y.fullR = 0.72 * Math.max(0.04, Math.min(1, s.left / (s.all || 34))); y.calm = Math.max(0, Math.min(1, s.left / 2.2)); if (s.left < 0) s.st = 3; return; }
if (s.st < 4) { y.got = Math.max(0, y.got - dt / 0.7); y.calm = 0; if (y.got < 0.5) put(spot(s), c.kind, 0, 0); if (y.got < 0.01) { s.st = 4; s.t = 0; } return; }
s.t += dt / 0.6; q = Math.min(1, s.t); var b = spot(s), o = [c.p.x - 0.07, 0, c.p.z - 0.57]; put([b[0] + (o[0] - b[0]) * q, 0, b[2] + (o[2] - b[2]) * q], c.kind, 0, 0);
}
var PF = { x: 10.2, y: 1.62, a: 0, to: 9.6, ty: 1.66, rest: 2, sp: 0.05 }, PM = E.mesh(), pm = { b: { t: m.puff.t, lit: true, c: [0.92, 0.94, 1] }, fin: { t: E.solid('#c89a42'), lit: true, two: true }, eye: { t: E.solid('#f4eeda'), lit: true }, pup: { t: E.solid('#0d1018'), lit: true }, lip: { t: E.solid('#e0c896'), lit: true } }, lastP = -1;
function puffer(D, t) {
var dt = lastP < 0 ? 0 : Math.max(0, Math.min(0.1, t - lastP)), i; lastP = t;
var want = PF.to > PF.x ? 0 : 3.1416, da = want - PF.a; if (PF.rest > 0) PF.rest -= dt; else { if (Math.abs(da) > 0.02) PF.a += Math.max(-1, Math.min(1, da * 2.5)) * dt * 0.9; var sp = PF.sp * Math.max(0, 1 - Math.abs(da)); PF.x += (PF.to > PF.x ? 1 : -1) * sp * dt; PF.y += (PF.ty - PF.y) * dt * 0.12; if (Math.abs(PF.to - PF.x) < 0.02) { PF.rest = rnd(1.5, 5); PF.to = PF.x > 10.3 ? rnd(9.25, 9.95) : rnd(10.75, 11.35); PF.ty = rnd(1.52, 1.78); PF.sp = rnd(0.035, 0.075); } }
var f = PM, br = 1 + Math.sin(t * 1.3) * 0.02, w = Math.sin(t * 9), w2 = Math.sin(t * 3.2); f.clear();
f.chain(pm.b, [[0.112, -0.004, 0], [0.1, 0, 0], [0.066, 0.004, 0], [0.01, 0.002, 0], [-0.05, 0.004, 0], [-0.088, 0.007, 0], [-0.112, 0.008, 0]], [0.014, 0.036, 0.066 * br, 0.078 * br, 0.056 * br, 0.026, 0.013], 10, { axis: [0, 0, 1], cap: true, v0: 0, v1: 64 });
f.lathe(pm.lip, 0.113, 0, [[0.013, -0.013], [0.016, -0.004], [0.013, 0.006]], 6);
[1, -1].forEach(function (s) {
f.chain(pm.eye, [[0.068, 0.03, s * 0.052], [0.07, 0.031, s * 0.066]], [0.02, 0.015], 8, { cap: true }); f.chain(pm.pup, [[0.071, 0.031, s * 0.064], [0.072, 0.031, s * 0.069]], [0.0095, 0.009], 7, { cap: true });
var z = s * 0.07, b = 0.5 + w * 0.4 * s; f.tri(pm.fin, [0.012, 0.006, z], [-0.03 - b * 0.012, 0.034, z + s * 0.045 * b], [-0.034 - b * 0.012, -0.03, z + s * 0.045 * b], [0, 0, s], [0, 0, s], [0, 0, s], [0, 0], [0, 0], [0, 0]);
});
f.quad(pm.fin, [-0.108, -0.002, 0], [-0.108, 0.018, 0], [-0.156, 0.036, w2 * 0.02], [-0.156, -0.022, w2 * 0.02], { n: [0, 0, -1] }); f.tri(pm.fin, [-0.06, 0.05, 0], [-0.088, 0.03, 0], [-0.1, 0.066, w * 0.01], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0], [0, 0], [0, 0]); f.tri(pm.fin, [-0.062, -0.04, 0], [-0.088, -0.018, 0], [-0.1, -0.05, -w * 0.01], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0], [0, 0], [0, 0]);
f.spin(0, [0, 0, 0], [0, 1, 0], PF.a); f.press(0, PF.x, PF.y + Math.sin(t * 0.9) * 0.012, tz0 - 0.03, 1.12, 0.14); D.append(f);
}
var KEY = { p: DJ(DX - 0.75, 2.2, DZ - 0.75), c: [1.75, 1.42, 1.18], r: 2.6 };
who({ id: 'dj', name: 'victor internet', dj: true, x: DJ(DX + 0.6, 0, DZ)[0], z: DJ(DX + 0.6, 0, DZ)[2], face: -1.5708, hh: 1.55, lamps: [KEY], body: { look: 'victor', pose: 'dj', s: 0, y: { table: 0.95, turn: 0.42 } } });
function closed() { return LF.a < 0.001 ? !LF.to : false; }
function still2(on) { LF.shut = on; M.n = on ? MALL : LF.v; }   // the still picture with or without the bookshelf in it
var CUR = null, FL2 = FLK.slice(LF.f), GL2 = GLO.slice(LF.g), FL1 = FLK.slice(0, LF.f), GL1 = GLO.slice(0, LF.g);
function lists() { if (CUR.room) { PS.glows = P1.glows; PS.flicker = P1.flicker; return; } var op = !closed(); PS.glows = op ? GL1.concat(P1.glows) : GLO; PS.flicker = op ? FL1.concat(P1.flicker) : FLK; }
var PS = {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: FLK, mirror: null,
wash: function (t, glow) {
var u = t * 0.11, a = 0.5 + 0.5 * Math.sin(u * 6.283), b = 0.5 + 0.5 * Math.sin(u * 6.283 * 0.62 + 2), k = 0.82 + 0.18 * Math.sin(t * 0.975);
var c = [1 - b * 0.55, 0.34 + a * 0.2 + b * 0.06, 0.2 + b * 0.8];
WASH.c = [c[0] * 0.95 * k, c[1] * 0.95 * k, c[2] * 0.95 * k];
if (CUR.room) return; var a1 = DJ(BW - 0.12, 1.75, 1.1), a2 = DJ(16.9, 1.7, Z1 - 0.12), a3 = DJ(DX + 0.2, CH - 0.05, DZ); glow(a1[0], a1[1], a1[2], 1.3, [c[0] * 255, c[1] * 255, c[2] * 255], 0.15 * k); glow(a2[0], a2[1], a2[2], 1.4, [c[2] * 230, c[1] * 200, c[0] * 255], 0.12 * k); glow(a3[0], a3[1], a3[2], 1.1, [c[0] * 255, c[1] * 255, c[2] * 255], 0.07 * k);
},
over: BAR, t0: -1, run: function (D, t) {
crew(t); if (!CUR.room) D.append(BAR);
if (Math.abs(LF.to - LF.a) > 0.0001) { var dt = Math.min(0.1, Math.max(0, t - (LF.t || t))); LF.a = LF.to > LF.a ? Math.min(LF.to, LF.a + dt / 1.5) : Math.max(LF.to, LF.a - dt / 1.2); if (LF.shut ? !closed() : closed()) { still2(closed()); PS.key = ''; lists(); } } LF.t = t;
if (!closed()) if (CUR.shelf) { var k = LF.a * LF.a * (3 - 2 * LF.a); LMV.clear(); LMV.append(LEAF); LMV.spin(0, [LF.piv, 0, Z0 + 0.04], [0, 1, 0], -k * 1.78); D.append(LMV); }
},
hides: function (pp) { return pp.room ? !(CUR.room ? true : (CUR.shelf ? !closed() : false)) : !!CUR.room; },
touch: function (pp) { return pp.room ? !!CUR.room : !CUR.room; },
view: function (i) {
var s = PS.shots[i]; if (!s) return; CUR = s; if (!s.shelf) { LF.a = LF.to = 0; } else if (PS.back) { LF.a = 1; LF.to = 0; }
PS.back = false; still2(closed()); PS.key = ''; PS.mirror = s.mirror ? (s.mirror > 1 ? MR : LM) : null; lists();
},
door: function (open) { LF.to = open ? 1 : 0; }, doorAt: function () { return LF.a; },
extra: function (D, t) {
if (!CUR.tank) return;
puffer(D, t);
FISH.forEach(function (f) {
var u = Math.sin(t * f.v + f.o), d = Math.cos(t * f.v + f.o) > 0 ? 1 : -1, x = (t0 + t1) / 2 + u * 1.55, y = f.y + Math.sin(t * 1.1 + f.o) * 0.025, z = tz0 - 0.015, s = f.s, w = Math.sin(t * 7 + f.o) * 0.35, n = [0, 0, -1], q = [0, 0];
D.tri(f.m, [x - s * d, y, z], [x, y + s * 0.42, z], [x + s * d, y + s * 0.05, z], n, n, n, q, q, q); D.tri(f.m, [x - s * d, y, z], [x + s * d, y + s * 0.05, z], [x, y - s * 0.42, z], n, n, n, q, q, q);
D.tri(f.m, [x - s * 0.8 * d, y, z], [x - s * (1.55 - w * 0.4) * d, y + s * 0.42, z], [x - s * (1.55 - w * 0.4) * d, y - s * 0.42, z], n, n, n, q, q, q);
});
},
shots: [
{ n: A.L('la entrada', 'the way in'), cam: [17.1, -2.35, 1.56, 7.6, -0.35, 1.02, 235], tank: true },
{ n: A.L('el sillón', 'the lounge'), cam: [13.1, -1.3, 1.55, 17.6, -0.35, 0.98, 250], mirror: 1 },
{ n: A.L('la punta de la barra', 'the end of the bar'), cam: [17.3, 2.5, 1.5, 13.6, 1.62, 0.8, 235], who: ['karrey'], tank: true },
{ n: A.L('la pecera', 'the fish tank'), cam: [9.0, -1.25, 1.5, 10.55, 3.4, 1.38, 262], tank: true },
{ n: A.L('los gabinetes', 'the booths'), cam: [5.35, 0.55, 1.42, 8.85, -3.3, 0.98, 255] },
{ n: A.L('el librero', 'the bookshelf'), cam: [1.86, -0.62, 1.45, 2.42, -3.5, 1.1, 205], who: ['shelf'], shelf: true },
{ n: A.L('la cabina', 'the dj'), cam: [DJ(12.9, 0, 0.15)[0], DJ(12.9, 0, 0.15)[2], 2.12, DJ(16.75, 0, 2.1)[0], DJ(16.75, 0, 2.1)[2], 1.16, 380], who: ['dj'], mirror: 2 },
{ n: A.L('la mesa larga', 'the long table'), cam: [13.15 + PX, -1.2 + PZ, 1.62, 18.6 + PX, -1.42 + PZ, 0.93, 270], who: ['ivan', 'angel', 'mani'], room: 1, exit: 5 },
{ n: A.L('todo el salón', 'the whole room'), cam: [2.98, -0.62, 1.66, 14, 0.2, 1.08, 232], mirror: 1, tank: true }
],
info: { spawn: [16.5, -2.5, 3.14], x0: -10, x1: 30, spots: {}, looks: [], indoor: true }
};
CUR = PS.shots[0]; return PS;
};
})();
(function () {
if (window.__vicKit) return;
function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rng(s) { return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sh(c, f) { var a = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; return 'rgb(' + a.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')'; }
function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
function pk(r, a) { return a[Math.floor(r() * a.length)]; }
function paint(w, h, f) { var c = mk(w, h); f(c.getContext('2d'), w, h); return c; }
function speck(x, w, h, col, n, r, a, b, sz) { for (var i = 0; i < n; i++) { x.globalAlpha = 0.5; R(x, sh(col, a + r() * (b - a)), r() * w, r() * h, 1 + r() * sz, 1 + r() * sz * 0.6); } x.globalAlpha = 1; }
function cutHole(x, a, b, w, h) { x.clearRect(a, b, w, h); }
window.__vicKit = function (E, env) {
var r = rng(1857), K = { R: R, sh: sh, rng: rng, paint: paint, speck: speck, pk: pk, ROAD: -0.15, BT: 40 }, T = {}, m = {}, NT = env.night, LIT = env.night ? true : env.dusk;
K.m = m;
K.brick = function (col, mort, vary, odd) {
return { t: paint(128, 64, function (x, w, h) {
R(x, mort, 0, 0, w, h); speck(x, w, h, mort, 120, r, 0.85, 1.1, 3);
for (var j = 0; j < h / 4; j++) for (var i = -1; i < w / 9; i++) { var bx = i * 9.142 + (j % 2) * 4.5, f = 1 + (r() - 0.5) * vary; if (r() < (odd || 0.06)) f *= 0.78; R(x, sh(col, f), bx, j * 4, 8, 3); if (r() < 0.5) R(x, sh(col, f * 1.1), bx, j * 4, 8, 1); }
for (i = 0; i < 9; i++) { x.globalAlpha = 0.1; R(x, '#000000', r() * w, r() * h, 6 + r() * 30, 3 + r() * 18); } x.globalAlpha = 1;
}) };
};
K.stone = function (col, joints) {
return { t: paint(128, 64, function (x, w, h) {
R(x, col, 0, 0, w, h); speck(x, w, h, col, 500, r, 0.9, 1.08, 4);
if (joints) for (var j = 0; j < 4; j++) { R(x, sh(col, 0.72), 0, j * 16, w, 1); R(x, sh(col, 1.08), 0, j * 16 + 1, w, 1); for (var i = 0; i < 4; i++) R(x, sh(col, 0.75), i * 32 + (j % 2) * 16, j * 16, 1, 16); }
for (i = 0; i < 16; i++) { x.globalAlpha = 0.09; R(x, '#3a2f22', r() * w, r() * h * 0.6, 1 + r() * 3, 8 + r() * 28); } x.globalAlpha = 1;
}) };
};
K.flat = function (col, n) { return { t: paint(32, 32, function (x, w, h) { R(x, col, 0, 0, w, h); speck(x, w, h, col, n || 60, r, 0.88, 1.1, 4); }) }; };
T.asphalt = paint(128, 128, function (x, w, h) {
R(x, '#4a4b4f', 0, 0, w, h); speck(x, w, h, '#4a4b4f', 1500, r, 0.78, 1.25, 2);
for (var i = 0; i < 4; i++) { x.globalAlpha = 0.35; R(x, r() < 0.5 ? '#3a3b3f' : '#595a5d', r() * 100, r() * 110, 14 + r() * 40, 6 + r() * 14); } x.globalAlpha = 1;
for (i = 0; i < 5; i++) { var cx = r() * w, cy = r() * h; for (var k = 0; k < 40; k++) { R(x, '#2f3034', cx, cy, 1, 1); cx += r() < 0.6 ? 1 : 0; cy += r() * 2.4 - 1.0; } }
});
T.walk = paint(128, 128, function (x, w, h) {
for (var j = 0; j < 2; j++) for (var i = 0; i < 2; i++) { var c = pk(r, ['#a9a69e', '#a19e97', '#b0ada4', '#9b9992']); R(x, c, i * 64, j * 64, 64, 64); x.save(); x.beginPath(); x.rect(i * 64, j * 64, 64, 64); x.clip(); x.translate(i * 64, j * 64); speck(x, 64, 64, c, 240, r, 0.9, 1.07, 3); for (var g = 0; g < 5; g++) { x.globalAlpha = 0.45; R(x, '#5d5b56', r() * 62, r() * 62, 2, 1); } x.globalAlpha = 1; x.restore(); R(x, '#7b7871', i * 64, j * 64, 64, 1); R(x, '#7b7871', i * 64, j * 64, 1, 64); R(x, '#bfbcb3', i * 64 + 1, j * 64 + 1, 62, 1); }
var px = 70, py = 0; for (i = 0; i < 64; i++) { R(x, '#6f6c66', px, py, 1, 1); py += 1; px += r() * 2.2 - 1.1; }
});
T.curb = paint(64, 16, function (x, w, h) { R(x, '#b5b2a9', 0, 0, w, h); speck(x, w, h, '#b5b2a9', 90, r, 0.75, 1.1, 4); R(x, '#8b8880', 0, 0, 1, h); R(x, '#c6c3ba', 0, 0, w, 2); });
T.bar = paint(32, 64, function (x, w, h) { R(x, '#d9d8d0', 0, 0, w, h); speck(x, w, h, '#d9d8d0', 80, r, 0.88, 1.05, 4); for (var i = 0; i < 36; i++) cutHole(x, r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); for (i = 0; i < 20; i++) cutHole(x, r() < 0.5 ? 0 : w - 1 - r() * 2, r() * h, 3, 1 + r() * 4); });
T.line = paint(64, 16, function (x, w, h) { R(x, '#c39a34', 0, 1, w, 5); R(x, '#c39a34', 0, 10, w, 5); for (var i = 0; i < 26; i++) cutHole(x, r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); });
T.snow = paint(128, 64, function (x, w, h) {
for (var i = 0; i < w; i++) { var a = 8 + Math.sin(i * 0.11) * 4 + Math.sin(i * 0.4) * 3 + r() * 4, b = h - 8 + Math.sin(i * 0.09 + 2) * 4 + Math.sin(i * 0.5) * 2 - r() * 4; R(x, '#dfe4ea', i, a, 1, b - a); R(x, '#b4b8bd', i, a, 1, 2); R(x, '#aeb2b6', i, b - 2, 1, 2); }
x.globalCompositeOperation = 'source-atop'; speck(x, w, h, '#d3d8de', 260, r, 0.86, 1.08, 6); for (i = 0; i < 26; i++) { x.globalAlpha = 0.3; R(x, '#7d7b78', r() * w, r() * h, 2 + r() * 5, 2); } x.globalAlpha = 1;
x.globalCompositeOperation = 'source-over'; for (i = 0; i < 10; i++) cutHole(x, r() * w, r() * h, 3 + r() * 9, 2 + r() * 5);
});
if (env.wet) [['asphalt', 0.5], ['walk', 0.36], ['curb', 0.32], ['bar', 0.22], ['line', 0.25]].forEach(function (q) { var x = T[q[0]].getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(10,14,22,' + q[1] + ')'; x.fillRect(0, 0, 200, 200); x.globalCompositeOperation = 'source-over'; });   // rain darkens the ground; ps1.js adds the shine
['asphalt', 'walk', 'curb', 'bar', 'line', 'snow'].forEach(function (k) { m[k] = { t: T[k] }; });
m.bar.bias = m.line.bias = 0.004; m.snow.bias = 0.006;
m.lump = K.flat('#cfd4da', 90); m.dirty = K.flat('#a5a6a6', 120); m.iron = K.flat('#26282b'); m.pole = K.flat('#6c7075'); m.bark = { t: paint(16, 64, function (x, w, h) { R(x, '#4a4038', 0, 0, w, h); for (var i = 0; i < 40; i++) R(x, sh('#4a4038', 0.7 + r() * 0.6), r() * w, r() * h, 1, 4 + r() * 12); }) };
m.black = K.flat('#17181a'); m.white = K.flat('#e6e4dc');
function glassTex(kind) {
return paint(32, 64, function (x, w, h) {
if (kind > 1) { var c = pk(r, ['#e2a558', '#d9964a', '#e8bd7a', '#c98a52']); R(x, c, 0, 0, w, h); R(x, sh(c, 1.12), 0, 0, w, h * 0.4); R(x, sh(c, 0.6), 0, h * 0.72, w, h * 0.28); if (r() < 0.6) { R(x, sh(c, 0.72), 0, 0, 7, h); R(x, sh(c, 0.72), w - 7, 0, 7, h); } else R(x, sh(c, 0.8), 0, 0, w, h * (0.2 + r() * 0.4)); R(x, sh(c, 0.4), 6 + r() * 14, h * 0.62, 6, h * 0.38); return; }
if (kind > 0) { R(x, '#141a26', 0, 0, w, h); R(x, '#1d2636', 0, 0, w, h * 0.45); R(x, '#26324a', 4, 5, 3, 18); if (r() < 0.6) R(x, '#1f2431', 0, 0, w, h * (0.25 + r() * 0.35)); return; }
R(x, '#3a4654', 0, 0, w, h); R(x, '#7d90a2', 0, 0, w, h * 0.3); R(x, '#59697a', 0, h * 0.3, w, h * 0.16); R(x, '#2a333d', 0, h * 0.74, w, h * 0.26); if (r() < 0.65) { var s = pk(r, ['#cfc8b8', '#b9b3a6', '#8a8f94']); R(x, s, 0, 0, w, h * (0.18 + r() * 0.4)); } x.globalAlpha = 0.25; for (var i = 0; i < 14; i++) R(x, '#c4d2de', 2 + i, 6 + i * 2.6, 3, 2); x.globalAlpha = 1;
});
}
var GL = [], GD = []; for (var gi = 0; gi < 4; gi++) { GL.push({ t: glassTex(2), lit: true, c: [0.86, 0.8, 0.72] }); GD.push({ t: glassTex(LIT ? 1 : 0) }); }
K.pane = function (p) { return LIT ? (r() < p ? pk(r, GL) : pk(r, GD)) : pk(r, GD); };
K.face = function (ox, oz, ux, uz, nx, nz) { return { u: [ux, 0, uz], n: [nx, 0, nz], at: function (s, y, d) { return [ox + ux * s + nx * (d || 0), y, oz + uz * s + nz * (d || 0)]; } }; };
K.wall = function (M, mat, F, s0, s1, y0, y1, holes, o) {
o = o || {}; var k = o.tpm || K.BT, S = [s0, s1], Y = [y0, y1], num = function (a, b) { return a - b; };
(holes || []).forEach(function (h) { S.push(Math.max(s0, h[0]), Math.min(s1, h[1])); Y.push(Math.max(y0, h[2]), Math.min(y1, h[3])); });
S.sort(num); Y.sort(num);
for (var i = 0; i < S.length - 1; i++) for (var j = 0; j < Y.length - 1; j++) {
var a = S[i], b = S[i + 1], c = Y[j], d = Y[j + 1], mx = (a + b) / 2, my = (c + d) / 2; if (b - a < 0.002) continue; if (d - c < 0.002) continue;
var out = false; (holes || []).forEach(function (h) { if (mx > h[0]) if (mx < h[1]) if (my > h[2]) if (my < h[3]) out = true; }); if (out) continue;
M.quad(mat, F.at(a, c, o.d), F.at(b, c, o.d), F.at(b, d, o.d), F.at(a, d, o.d), { n: F.n, uv: [a * k, -d * k, b * k, -c * k], sub: o.sub || 0.8 });
}
};
K.slab = function (M, mat, F, s0, s1, y0, y1, d0, d1, o) {
o = o || {}; var k = o.tpm || K.BT, sb = o.sub || 0.8, A = F.at, u = F.u, neg = [-u[0], 0, -u[2]];
M.quad(mat, A(s0, y0, d1), A(s1, y0, d1), A(s1, y1, d1), A(s0, y1, d1), { n: F.n, uv: [s0 * k, -y1 * k, s1 * k, -y0 * k], sub: sb });
M.quad(mat, A(s0, y1, d1), A(s1, y1, d1), A(s1, y1, d0), A(s0, y1, d0), { n: [0, 1, 0], uv: [s0 * k, 0, s1 * k, (d1 - d0) * k], sub: sb });
M.quad(mat, A(s0, y0, d0), A(s1, y0, d0), A(s1, y0, d1), A(s0, y0, d1), { n: [F.n[0] * 0.75, -0.66, F.n[2] * 0.75], uv: [s0 * k, 0, s1 * k, (d1 - d0) * k], sub: sb });   // undersides are lit as if rounded, or thin ledges turn into black dashes at night
M.quad(mat, A(s0, y0, d0), A(s0, y0, d1), A(s0, y1, d1), A(s0, y1, d0), { n: neg, uv: [0, -y1 * k, (d1 - d0) * k, -y0 * k], sub: sb });
M.quad(mat, A(s1, y0, d1), A(s1, y0, d0), A(s1, y1, d0), A(s1, y1, d1), { n: u, uv: [0, -y1 * k, (d1 - d0) * k, -y0 * k], sub: sb });
if (env.snow) if (o.snow) M.quad(m.lump, A(s0 + 0.02, y1 + 0.03, d1 - 0.02), A(s1 - 0.02, y1 + 0.03, d1 - 0.02), A(s1 - 0.02, y1 + 0.05, d0), A(s0 + 0.02, y1 + 0.05, d0), { n: [0, 1, 0], sub: 0.8 });
};
K.window = function (M, F, s0, s1, y0, y1, o) {
o = o || {}; var A = F.at, dp = o.depth || 0.16, fr = o.frame || m.white, rv = o.reveal || fr, f = 0.055, p = K.pane(o.p > -1 ? o.p : 0.35), u = F.u, my = (y0 + y1) / 2;
M.quad(rv, A(s0, y0, 0), A(s0, y0, -dp), A(s0, y1, -dp), A(s0, y1, 0), { n: u }); M.quad(rv, A(s1, y0, -dp), A(s1, y0, 0), A(s1, y1, 0), A(s1, y1, -dp), { n: [-u[0], 0, -u[2]] }); M.quad(rv, A(s0, y1, -dp), A(s1, y1, -dp), A(s1, y1, 0), A(s0, y1, 0), { n: [0, -1, 0] });
M.quad(p, A(s0, y0, -dp), A(s1, y0, -dp), A(s1, y1, -dp), A(s0, y1, -dp), { n: F.n });
[[s0, s0 + f, y0, y1], [s1 - f, s1, y0, y1], [s0, s1, y1 - f, y1], [s0, s1, y0, y0 + f], [s0, s1, my - 0.03, my + 0.03]].forEach(function (b) { M.quad(fr, A(b[0], b[2], 0.03 - dp), A(b[1], b[2], 0.03 - dp), A(b[1], b[3], 0.03 - dp), A(b[0], b[3], 0.03 - dp), { n: F.n }); });
if (o.sill) K.slab(M, o.sill, F, s0 - 0.08, s1 + 0.08, y0 - 0.12, y0, -0.05, 0.09, { snow: true });
if (o.lintel) K.slab(M, o.lintel, F, s0 - 0.1, s1 + 0.1, y1, y1 + 0.2, -0.05, 0.04);
return [s0, s1, y0, y1];
};
K.house = function (M, F, w, h, o) {
var fl = Math.max(1, Math.round((h - 4.2) / 3.1)), n = o.n || 3, holes = [], W = [], i, j, gh = 3.5, ww = 0.95;
for (j = 0; j < fl; j++) for (i = 0; i < n; i++) { var c = w * (i + 0.5) / n, y = 4.75 + j * 3.1; holes.push([c - ww / 2, c + ww / 2, y, y + 1.75]); }
var shop = o.shop ? [[0.45, w - 1.75, 0.55, 2.95], [w - 1.45, w - 0.45, 0.05, 2.95]] : [[0.6, 1.6, 0.12, 2.5], [2.4, 3.4, 1.1, 2.7], [w - 1.7, w - 0.7, 1.1, 2.7]];
K.wall(M, o.mat, F, 0, w, 0, h, holes.concat(shop), { sub: 1.6 });
holes.forEach(function (q) { K.window(M, F, q[0], q[1], q[2], q[3], { frame: o.frame || m.white, sill: o.trim, lintel: o.trim, p: 0.4 }); });
shop.forEach(function (q, k) { K.window(M, F, q[0], q[1], q[2], q[3], { frame: o.wood || m.iron, p: o.shop ? 0.45 : 0.3, depth: 0.22 }); });
if (o.shop) { K.slab(M, o.wood || m.iron, F, 0.2, w - 0.2, 3.0, gh, 0, 0.1, { snow: true }); }
K.slab(M, o.trim, F, -0.02, w + 0.02, h - 0.55, h - 0.32, 0, 0.12); K.slab(M, o.trim, F, -0.04, w + 0.04, h - 0.32, h, 0, 0.34, { snow: true });
var u = F.u, dp = o.depth || 14, L = K.face(F.at(0, 0, -dp)[0], F.at(0, 0, -dp)[2], F.n[0], F.n[2], -u[0], -u[2]), Rr = K.face(F.at(w, 0, 0)[0], F.at(w, 0, 0)[2], -F.n[0], -F.n[2], u[0], u[2]);
K.wall(M, o.mat, L, 0, dp, 0, h - 0.4, [], { sub: 3 }); K.wall(M, o.mat, Rr, 0, dp, 0, h - 0.4, [], { sub: 3 });
};
K.pave = function (M, x0, x1, z0, z1, sub) { M.quad(m.walk, [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], { n: [0, 1, 0], uv: [x0 * 40, -z1 * 40, x1 * 40, -z0 * 40], sub: sub || 0.8 }); };
K.road = function (M, x0, x1, z0, z1, sub) { M.quad(m.asphalt, [x0, K.ROAD, z0], [x1, K.ROAD, z0], [x1, K.ROAD, z1], [x0, K.ROAD, z1], { n: [0, 1, 0], uv: [x0 * 30, -z1 * 30, x1 * 30, -z0 * 30], sub: sub || 1.6 }); };
K.curb = function (M, side, a0, a1, c) {
var w = 0.16, Y = K.ROAD, up = side.indexOf('+') > -1 ? 1 : -1, F = side.indexOf('z') > -1 ? K.face(0, c, 1, 0, 0, up) : K.face(c, 0, 0, 1, up, 0);
M.quad(m.curb, F.at(a0, Y, 0), F.at(a1, Y, 0), F.at(a1, 0.012, 0), F.at(a0, 0.012, 0), { n: F.n, uv: [a0 * 32, 0, a1 * 32, 8], sub: 1 }); M.quad(m.curb, F.at(a0, 0.012, 0), F.at(a1, 0.012, 0), F.at(a1, 0.012, -w), F.at(a0, 0.012, -w), { n: [0, 1, 0], uv: [a0 * 32, 0, a1 * 32, 8], sub: 1 });
};
K.flatQ = function (M, mat, x0, x1, z0, z1, y, o) { o = o || {}; M.quad(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], { n: [0, 1, 0], uv: o.uv, sub: o.sub || 1 }); };
K.cross = function (M, along, a0, a1, b0, b1) { for (var a = a0; a < a1 - 0.3; a += 0.92) { if (along.indexOf('x') > -1) K.flatQ(M, m.bar, a, a + 0.42, b0, b1, K.ROAD + 0.006, {}); else M.quad(m.bar, [b0, K.ROAD + 0.006, a + 0.42], [b0, K.ROAD + 0.006, a], [b1, K.ROAD + 0.006, a], [b1, K.ROAD + 0.006, a + 0.42], { n: [0, 1, 0], sub: 1 }); } };
K.bank = function (M, a0, a1, c, along, seed) {
if (!env.snow) return; var q = rng(seed), a = a0;
while (a < a1) { var l = 1.2 + q() * 2.6, k, P = [], W = [], n = 6; for (k = 0; k <= n; k++) { var t = k / n, hh = Math.sin(t * 3.14) * (0.13 + q() * 0.16) + 0.02, p = a + l * t, off = (q() - 0.5) * 0.14; P.push(along.indexOf('x') > -1 ? [p, K.ROAD + 0.02, c + off] : [c + off, K.ROAD + 0.02, p]); W.push([0.18 + Math.sin(t * 3.14) * (0.2 + q() * 0.18), hh + 0.05]); } M.chain(q() < 0.35 ? m.dirty : m.lump, P, W, 7, { axis: along.indexOf('x') > -1 ? [0, 0, 1] : [1, 0, 0], cap: true }); a += l + 0.4 + q() * 1.9; }
};
K.drift = function (M, x0, x1, z0, z1) { if (!env.snow) return; M.quad(m.snow, [x0, 0.012, z0], [x1, 0.012, z0], [x1, 0.012, z1], [x0, 0.012, z1], { n: [0, 1, 0], sub: 0.8 }); };
var LEAF = ['#4c6a36', '#3e5a2e', '#5a7440'].map(function (c) { return { two: true, t: paint(32, 32, function (x) { for (var i = 0; i < 74; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 14; R(x, sh(c, 0.65 + r() * 0.7), 16 + Math.cos(a) * d - 1, 16 + Math.sin(a) * d - 1, 2 + r() * 2, 2 + r() * 2); } }) }; });
K.tree = function (M, x, z, h, seed) {
var q = rng(seed), tips = [];
function limb(p, d, len, rad, lv) {
var a = [p], w = [rad], n = 3, c = p, k; for (k = 1; k <= n; k++) { d = [d[0] + (q() - 0.5) * 0.28, d[1] + 0.05, d[2] + (q() - 0.5) * 0.28]; c = [c[0] + d[0] * len / n, c[1] + d[1] * len / n, c[2] + d[2] * len / n]; a.push(c); w.push(rad * (1 - k / n * 0.45)); }
M.chain(m.bark, a, w, lv > 1 ? 3 : (lv ? 4 : 7), {});
if (lv > 2) { tips.push(c); return; }
var b = lv ? 2 : 4, s0 = q() * 6.28; for (k = 0; k < b; k++) { var an = s0 + k / b * 6.28 + q() * 0.7, sp = lv ? 0.55 : 0.62; limb(k % 2 ? c : a[2], [d[0] * 0.5 + Math.cos(an) * sp, 0.72, d[2] * 0.5 + Math.sin(an) * sp], len * (lv ? 0.72 : 0.62), rad * 0.52, lv + 1); }
if (lv > 0) tips.push(c);
}
limb([x, -0.05, z], [(q() - 0.5) * 0.1, 1, (q() - 0.5) * 0.1], h * 0.42, 0.11, 0);
if (!env.bare) tips.forEach(function (p) { for (var k = 0; k < 3; k++) { var a = q() * 3.14, s = 0.5 + q() * 0.4, c = [p[0] + (q() - 0.5) * 0.9, p[1] + (q() - 0.3) * 0.7, p[2] + (q() - 0.5) * 0.9], ux = Math.cos(a) * s, uz = Math.sin(a) * s, tl = (q() - 0.5) * 0.5; M.quad(LEAF[k], [c[0] - ux, c[1] - s, c[2] - uz - tl], [c[0] + ux, c[1] - s, c[2] + uz - tl], [c[0] + ux, c[1] + s, c[2] + uz + tl], [c[0] - ux, c[1] + s, c[2] - uz + tl], { n: [0.2, 0.9, 0.3], sub: 2 }); } });
M.quad(m.dirt || (m.dirt = K.flat('#4d4238', 120)), [x - 0.6, 0.006, z - 0.6], [x + 0.6, 0.006, z - 0.6], [x + 0.6, 0.006, z + 0.6], [x - 0.6, 0.006, z + 0.6], { n: [0, 1, 0] });
};
K.lamp = function (M, x, z, dir, GLO) {
M.chain(m.pole, [[x, 0, z], [x, 0.5, z], [x, 7.2, z]], [0.12, 0.085, 0.06], 7, {}); M.chain(m.pole, [[x, 7.1, z], [x, 7.7, z + dir * 0.5], [x, 7.9, z + dir * 1.7]], [0.045, 0.04, 0.035], 5, {});
M.chain(m.pole, [[x, 7.92, z + dir * 1.6], [x, 7.9, z + dir * 2.0], [x, 7.86, z + dir * 2.3]], [[0.09, 0.05], [0.15, 0.07], [0.06, 0.03]], 6, { cap: true, axis: [1, 0, 0] });
if (LIT) { M.quad({ t: E.solid('#fff1cc'), lit: true, two: true }, [x - 0.11, 7.83, z + dir * 1.75], [x + 0.11, 7.83, z + dir * 1.75], [x + 0.11, 7.81, z + dir * 2.2], [x - 0.11, 7.81, z + dir * 2.2], { n: [0, -1, 0] }); GLO.push([x, 7.75, z + dir * 1.98, 1.5, [255, 220, 160], NT ? 0.5 : 0.3]); }
};
K.post = function (M, x, z, h, sign, w, sh2, yaw, back) {
M.chain(m.pole, [[x, 0, z], [x, h, z]], [0.03, 0.03], 5, {}); if (!sign) return;
var c = Math.cos(yaw), s = Math.sin(yaw), F = K.face(x - c * w / 2 + s * 0 + -s * 0.035, z - s * w / 2 + c * 0.035, c, s, -s, c), t = h - sh2 - 0.05;
M.quad(sign, F.at(0, t, 0), F.at(w, t, 0), F.at(w, t + sh2, 0), F.at(0, t + sh2, 0), { n: F.n }); M.quad(back || m.pole, F.at(w, t, -0.004), F.at(0, t, -0.004), F.at(0, t + sh2, -0.004), F.at(w, t + sh2, -0.004), { n: [-F.n[0], 0, -F.n[2]] });
};
var GLS = { t: paint(32, 32, function (x, w, h) { R(x, LIT ? '#10141d' : '#26303a', 0, 0, w, h); R(x, LIT ? '#1e2636' : '#6d7f90', 0, 0, w, 9); R(x, LIT ? '#161c28' : '#465462', 0, 9, w, 6); }) }, CH = K.flat('#a9adb1'), TIRE = K.flat('#141415'), HUB = K.flat('#8c9094');
var HEAD = { t: E.solid(LIT ? '#fff3d2' : '#dfe3e4'), lit: LIT }, TAIL = { t: E.solid(LIT ? '#ff3524' : '#8c1a18'), lit: LIT };
K.car = function (col, kind) {
var M = E.mesh(), low = kind.indexOf('low') > -1, B = { t: paint(64, 32, function (x, w, h) { R(x, col, 0, 0, w, h); R(x, sh(col, 1.25), 0, 0, w, 3); R(x, sh(col, 0.72), 0, 20, w, 12); x.globalAlpha = 0.2; for (var i = 0; i < 30; i++) R(x, '#8d877c', r() * w, 24 + r() * 8, 2 + r() * 6, 1); x.globalAlpha = 1; }) };
if (kind.indexOf('bus') > -1) {
var sd = { t: paint(256, 64, function (x, w, h) { R(x, '#e6e8ea', 0, 0, w, h); R(x, '#1b2531', 8, 8, w - 14, 24); for (var i = 0; i < 11; i++) { if (LIT) R(x, '#e3d6a4', 10 + i * 22, 9, 19, 22); else R(x, '#33414f', 10 + i * 22, 9, 19, 12); R(x, '#d5d9dc', 29 + i * 22, 8, 2, 24); } R(x, '#1d4f9c', 0, 46, w, 4); R(x, '#b9252f', 0, 51, w, 3); R(x, '#2a2c2f', 0, 60, w, 4); }), lit: false };
[1, -1].forEach(function (s) { M.quad(sd, [s * 1.27, 0.32, s * 6], [s * 1.27, 0.32, -s * 6], [s * 1.27, 3.1, -s * 6], [s * 1.27, 3.1, s * 6], { n: [s, 0, 0], sub: 2 }); });
M.quad(m.white, [-1.27, 3.1, -6], [1.27, 3.1, -6], [1.27, 3.1, 6], [-1.27, 3.1, 6], { n: [0, 1, 0], sub: 3 }); M.quad(GLS, [-1.27, 0.32, 6], [1.27, 0.32, 6], [1.27, 3.1, 6], [-1.27, 3.1, 6], { n: [0, 0, 1] }); M.quad(m.white, [-1.27, 0.32, 6.01], [1.27, 0.32, 6.01], [1.27, 1.15, 6.01], [-1.27, 1.15, 6.01], { n: [0, 0, 1] });
var rt = { t: paint(64, 16, function (x, w, h) { R(x, '#0c0c0c', 0, 0, w, h); x.fillStyle = '#ff9a2a'; x.font = 'bold 13px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(env.bus || '18', w / 2, h / 2 + 1); }), lit: true }; M.quad(rt, [0.8, 2.65, 6.02], [-0.8, 2.65, 6.02], [-0.8, 3.02, 6.02], [0.8, 3.02, 6.02], { n: [0, 0, 1] });
M.quad(m.white, [-1.27, 0.32, -6], [1.27, 0.32, -6], [1.27, 3.1, -6], [-1.27, 3.1, -6], { n: [0, 0, -1] }); wheels([4.1, -3.4], 1.18, 0.48); [0.95, -0.95].forEach(function (x) { M.box(HEAD, x - 0.14, x + 0.14, 0.7, 0.86, 6.0, 6.03, {}); M.box(TAIL, x - 0.12, x + 0.12, 0.9, 1.2, -6.03, -6, {}); });
return M;
}
var L = low ? 2.75 : 2.28, w = low ? 0.94 : 0.88, drop = low ? -0.1 : 0;
var P = low ? [[-L, 0.5], [-L - 0.06, 0.76], [-L + 0.2, 0.84], [-1.2, 0.88], [0.9, 0.86], [L - 0.2, 0.8], [L + 0.04, 0.7], [L, 0.44]] : [[-L, 0.44], [-L - 0.03, 0.8], [-L + 0.22, 0.95], [-1.3, 0.98], [0.95, 0.95], [L - 0.35, 0.8], [L, 0.64], [L, 0.4]], i, y0 = 0.28 + drop;
for (i = 0; i < P.length - 1; i++) {
var a = P[i], b = P[i + 1], n = [0, b[0] - a[0], a[1] - b[1]], wa = w - (i ? 0 : 0.05), wb = w - (i > 5 ? 0.05 : 0); if (!i) n = [0, 0, -1]; if (i > 5) n = [0, 0, 1];
M.quad(B, [-wa, a[1] + drop, a[0]], [wa, a[1] + drop, a[0]], [wb, b[1] + drop, b[0]], [-wb, b[1] + drop, b[0]], { n: n, uv: [0, 0, 64, i ? (i > 5 ? 28 : 6) : 28], sub: 1.5 });
[1, -1].forEach(function (s) { M.quad(B, [s * wa, y0, a[0]], [s * wb, y0, b[0]], [s * wb, b[1] + drop, b[0]], [s * wa, a[1] + drop, a[0]], { n: [s, 0.15, 0], uv: [(a[0] + 3) * 10, 0, (b[0] + 3) * 10, 32], sub: 1.5 }); });
}
[[L - 0.02, 1], [-L + 0.02, -1]].forEach(function (e) { M.box(low ? CH : m.black, -w + 0.02, w - 0.02, 0.34 + drop, 0.5 + drop, Math.min(e[0], e[0] + e[1] * 0.1), Math.max(e[0], e[0] + e[1] * 0.1), {}); [w - 0.2, -w + 0.2].forEach(function (x) { M.box(e[1] > 0 ? HEAD : TAIL, x - 0.15, x + 0.15, 0.55 + drop, 0.7 + drop, Math.min(e[0], e[0] + e[1] * 0.05), Math.max(e[0], e[0] + e[1] * 0.05), {}); }); });
if (low) {
M.box(K.flat('#dcd3c2'), -0.72, 0.72, 0.5, 0.78, -1.1, -0.85, {}); M.box(K.flat('#dcd3c2'), -0.72, 0.72, 0.5, 0.8, 0.05, 0.25, {}); M.quad({ t: GLS.t, two: true, mode: 1, a: 0.55 }, [-0.74, 0.76, 0.95], [0.74, 0.76, 0.95], [0.66, 1.14, 0.62], [-0.66, 1.14, 0.62], { n: [0, 0.6, 0.8] }); M.chain(CH, [[-0.76, 0.76, 0.95], [-0.68, 1.15, 0.62], [0.68, 1.15, 0.62], [0.76, 0.76, 0.95]], [0.018, 0.018, 0.018, 0.018], 4, {});
} else {
var t0 = 0.86, t1 = 0.68, g = [[-1.72, 0.96], [-1.18, 1.4], [0.22, 1.42], [1.02, 0.95]];
M.quad(GLS, [-t0, g[2][1] * 0 + 0.95, g[3][0]], [t0, 0.95, g[3][0]], [t1, 1.4, g[2][0]], [-t1, 1.4, g[2][0]], { n: [0, 0.8, 0.6] }); M.quad(GLS, [t0, 0.96, g[0][0]], [-t0, 0.96, g[0][0]], [-t1, 1.38, g[1][0]], [t1, 1.38, g[1][0]], { n: [0, 0.8, -0.6] }); M.quad(B, [-t1, 1.39, g[1][0]], [t1, 1.39, g[1][0]], [t1, 1.41, g[2][0]], [-t1, 1.41, g[2][0]], { n: [0, 1, 0], uv: [0, 0, 64, 5] });
[1, -1].forEach(function (s) { M.quad(GLS, [s * t0, 0.955, g[0][0]], [s * t0, 0.955, g[3][0]], [s * t1, 1.39, g[2][0]], [s * t1, 1.39, g[1][0]], { n: [s, 0.35, 0] }); [-0.42].forEach(function (z) { M.quad(B, [s * (t0 + 0.006), 0.955, z - 0.05], [s * (t0 + 0.006), 0.955, z + 0.05], [s * (t1 + 0.006), 1.4, z + 0.04], [s * (t1 + 0.006), 1.4, z - 0.04], { n: [s, 0.35, 0] }); }); });
if (env.snow) M.quad(m.lump, [-t1 + 0.03, 1.44, g[1][0] + 0.05], [t1 - 0.03, 1.44, g[1][0] + 0.05], [t1 - 0.03, 1.45, g[2][0] - 0.1], [-t1 + 0.03, 1.45, g[2][0] - 0.1], { n: [0, 1, 0] });
}
M.wh0 = M.n; wheels(low ? [1.75, -1.6] : [1.42, -1.36], w - 0.07, low ? 0.3 : 0.33); M.wh1 = M.n;
function wheels(zs, x, rad) {
zs.forEach(function (z) { [1, -1].forEach(function (s) {
var c = [], k, xo = x + 0.074; for (k = 0; k <= 8; k++) { var an = k / 8 * 3.1416; c.push([Math.cos(an) * (rad + 0.07), Math.sin(an) * (rad + 0.07)]); } for (k = 0; k < 8; k++) M.tri(m.black, [s * xo, rad, z], [s * xo, rad + c[k][1], z + c[k][0]], [s * xo, rad + c[k + 1][1], z + c[k + 1][0]], [s, 0, 0], [s, 0, 0], [s, 0, 0], [1, 1], [2, 2], [3, 1]);
M.chain(TIRE, [[s * (x - 0.12), rad, z], [s * (x + 0.082), rad, z]], [rad, rad], 10, { axis: [0, 1, 0], cap: true }); M.chain(low ? CH : HUB, [[s * (x + 0.06), rad, z], [s * (x + 0.092), rad, z]], [rad * (low ? 0.72 : 0.6), rad * 0.5], 8, { axis: [0, 1, 0], cap: true });
}); });
}
return M;
};
m.sh = { mode: 1, a: LIT ? 0.55 : 0.4, lit: true, t: paint(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(8,8,14,1)'); g.addColorStop(1, 'rgba(8,8,14,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) };
K.shadow = function (N, x, z, a, b, y) { N.quad(m.sh, [x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], { n: [0, 1, 0], sub: 9 }); };
K.park = function (M, OCC, x, z, dir, col) { var f = M.n; M.append(K.car(col, 'car')); M.place(f, x, K.ROAD, z, dir > 0 ? 0 : 3.14159, 1); OCC.push([x - 2.3, x + 2.3, K.ROAD + 0.25, 1.0, z - 0.95, z + 0.95]); K.shadow(M, x, z, 2.9, 1.35, K.ROAD + 0.01); };
K.traffic = function (LI, AMB) {
var cars = {}, G2 = E.mesh();
return { clear: function () { G2.clear(); return G2; }, mover: function (D, mv, x, z, t) {
var k = mv.kind + mv.col; if (!cars[k]) { cars[k] = K.car(mv.col, mv.kind); if (mv.riders) mv.riders.forEach(function (q, n) { var f = cars[k].n, B = window.__vicBodies; B.build(cars[k], B.CROWD[(n * 5 + k.length) % 12], 'sitback', n * 2, n * 3, { seat: 0.5, table: 0.7, far: true }); cars[k].place(f, n % 2 ? 0.4 : -0.4, -0.05, n > 1 ? -0.85 : 0.0, 1.5708, 1); }); }
var f0 = D.n; D.append(cars[k]);
if (mv.riders) if (mv.hop) { var a = Math.max(0, Math.sin(t * 6 + mv.ph)) * 0.34, b = Math.max(0, Math.sin(t * 6 + mv.ph + 1.9)) * 0.2; D.lift(f0, cars[k].wh0, cars[k].wh1, function (zz) { return b + (a - b) * (zz / 5.5 + 0.5); }); }   // hydraulics: the wheels stay down
D.place(f0, x, K.ROAD, z, mv.dir > 0 ? 0 : 3.14159, 1); D.shade(f0, [x, 1, z], LI, AMB); K.shadow(G2, x, z, mv.len * 0.62, 1.4, K.ROAD + 0.012);
} };
};
K.passers = function (N, looks, late) {
var L = []; return {
add: function (o) { if (late) return; var al = o.ax.indexOf('x') > -1, dry = env.rain ? L.length % 3 > 1 : true; N.push({ id: 'pas' + L.length, name: '', x: o.x, z: o.z, y0: o.y0 || 0, face: al ? (o.dir > 0 ? 0 : 3.14159) : (o.dir > 0 ? 1.5708 : -1.5708), hh: 1.7, walks: true, lamps: o.lamps, body: { look: looks + o.look, pose: dry ? 'walk' : 'walkrain', s: o.look * 2.3, y: {} } }); o.p = N[N.length - 1]; o.al = al; L.push(o); },
run: function (t, sh) { L.forEach(function (w) { var d = ((t - w.at) % w.every + w.every) % w.every * 1.25, p = w.p; p.away = d > w.len; if (p.away) return; if (w.al) p.x = w.x + w.dir * d; else p.z = w.z + w.dir * d; if (sh) K.shadow(sh, p.x, p.z, 0.36, 0.36, (w.y0 || 0) + 0.014); }); }
};
};
return K;
};
})();
(function () {
if (window.__vicThalia) return;
window.__vicThalia = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, pk = K.pk, r = K.rng(1892), L = A.L, PI = Math.PI;
var M = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, SUNNY = LIT ? false : !env.gray, i, k;
function light(p, c, q, rad, o) { var l = { p: p, c: [c[0] * q, c[1] * q, c[2] * q], r: rad }; if (o) for (var a in o) l[a] = o[a]; LI.push(l); return l; }
var STONE = '#d3c2a5';
m.rock = { t: paint(256, 128, function (x, w, h) {
R(x, sh(STONE, 0.94), 0, 0, w, h); var y = 0;
[14, 6, 14, 6, 14, 14, 6, 14, 6, 14, 6, 14].forEach(function (ch) {
if (ch < 10) { R(x, sh(STONE, 0.99 + r() * 0.04), 0, y, w, ch); for (var a = r() * 30; a < w; a += 18 + r() * 26) { R(x, sh(STONE, 0.94 + r() * 0.1), a, y, 14 + r() * 16, ch); R(x, sh(STONE, 0.76), a, y, 1, ch); } R(x, sh(STONE, 0.8), 0, y + ch - 1, w, 1); y += ch; return; }
for (var b = -r() * 20; b < w;) {
var bw = 16 + r() * 24, f = 0.93 + r() * 0.13, n, q; x.save(); x.beginPath(); x.rect(Math.max(0, Math.round(b)), y, Math.round(Math.min(w, b + bw)) - Math.max(0, Math.round(b)), ch); x.clip();
R(x, sh(STONE, f), b, y, bw, ch); for (n = 0; n < bw; n += 3) { R(x, sh(STONE, f * 1.1), b + n, y + 1, 3, 2 + r() * 3); R(x, sh(STONE, f * 0.86), b + n, y + ch - 2 - r() * 4, 3, 5); }
for (n = 0; n < bw / 4; n++) { q = r(); x.fillStyle = sh(STONE, f * (q < 0.5 ? 1.06 + r() * 0.1 : 0.78 + r() * 0.12)); var ex = b + r() * bw, ey = y + 1 + r() * 11, ew = 2 + r() * 6; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + ew, ey - 2 + r() * 3); x.lineTo(ex + ew * (0.2 + r() * 0.6), ey + 2 + r() * 4); x.fill(); }
R(x, sh(STONE, 0.72), b, y + ch - 1, bw, 1); R(x, sh(STONE, 0.66), b, y, 1, ch); x.restore(); b += bw;
}
y += ch;
});
for (var g = 0; g < 26; g++) { x.globalAlpha = 0.06; R(x, '#4a3626', r() * w, r() * h, 1 + r() * 4, 10 + r() * 40); } x.globalAlpha = 1;
}) };
m.ash = K.stone('#d6c6a9', true); m.smooth = { t: paint(64, 64, function (x, w, h) { R(x, '#d9caae', 0, 0, w, h); speck(x, w, h, '#d9caae', 260, r, 0.93, 1.05, 5); }) }; m.dkst = K.flat('#a5957c', 80);
m.check = { t: paint(32, 16, function (x, w, h) { R(x, sh(STONE, 0.92), 0, 0, w, h); for (var a = 0; a < 4; a++) for (var b = 0; b < 2; b++) { if ((a + b) % 2) { R(x, sh(STONE, 1.12), a * 8, b * 8, 8, 8); R(x, sh(STONE, 0.7), a * 8, b * 8 + 7, 8, 1); R(x, sh(STONE, 0.78), a * 8 + 7, b * 8, 1, 8); } else R(x, sh(STONE, 0.8), a * 8, b * 8, 8, 3); } }) };
function vines(x, X, Y, w, h, seed) {
var q = K.rng(seed); x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); R(x, sh(STONE, 0.76), X, Y, w, h);
for (var n = 0; n < w * h / 46; n++) { var cx = X + q() * w, cy = Y + q() * h, ra = 2 + q() * 4, a = q() * 6.28; x.lineWidth = 1.6; x.strokeStyle = sh(STONE, 0.6); x.beginPath(); x.arc(cx + 0.7, cy + 1, ra, a, a + 3.8); x.stroke(); x.strokeStyle = sh(STONE, 1.0 + q() * 0.2); x.beginPath(); x.arc(cx, cy, ra, a, a + 3.8); x.stroke(); }
x.restore();
}
m.carve = { t: paint(64, 32, function (x, w, h) { vines(x, 0, 0, w, h, 7); }) };
m.dent = { t: paint(16, 16, function (x) { R(x, sh(STONE, 0.6), 0, 0, 16, 16); R(x, sh(STONE, 1.06), 2, 0, 9, 13); R(x, sh(STONE, 0.78), 2, 11, 9, 2); R(x, sh(STONE, 1.12), 0, 0, 16, 2); }) };
m.flute = { t: paint(32, 32, function (x, w, h) { for (var a = 0; a < 4; a++) { [0.7, 0.92, 1.1, 1.16, 1.12, 1.0, 0.86, 0.68].forEach(function (f, n) { R(x, sh(STONE, f), a * 8 + n, 0, 1, h); }); } }) };
function slateTex(cols) { return paint(128, 64, function (x, w, h) { for (var j = 0; j < 8; j++) for (var a = -1; a < 11; a++) { var c = pk(r, cols), X = a * 12.8 + (j % 2) * 6.4; R(x, sh(c, 0.88 + r() * 0.26), X, j * 8, 12.4, 8); R(x, sh(c, 0.62), X, j * 8 + 7, 12.8, 1); R(x, sh(c, 0.66), X, j * 8, 1, 8); } if (env.snow) for (j = 0; j < 40; j++) { x.globalAlpha = 0.85; R(x, '#dfe5ec', r() * w, Math.floor(r() * 8) * 8, 6 + r() * 26, 3 + r() * 4); } x.globalAlpha = 1; }); }
m.slate = { t: slateTex(['#7d8890', '#8a949b', '#6f7a83', '#7b8379']) }; m.cone = { t: slateTex(['#6e7a80', '#7c8786', '#66747c', '#75706a']) };
m.gold = { t: paint(64, 64, function (x, w, h) { for (var j = 0; j < 8; j++) for (var a = -1; a < 6; a++) { var f = 0.86 + r() * 0.24, X = a * 12 + (j % 2) * 6; R(x, sh('#c9a93f', f), X, j * 8, 12, 8); R(x, sh('#e6cf74', f), X + 2, j * 8 + 1, 7, 2); R(x, sh('#7d6320', f), X, j * 8 + 7, 12, 1); R(x, sh('#8f7328', f), X, j * 8, 1, 8); } if (env.snow) for (j = 0; j < 14; j++) R(x, '#e2e6ea', r() * w, Math.floor(r() * 8) * 8, 8 + r() * 20, 4); }) };
m.goldtrim = K.flat('#c8a83c', 30); m.blk = K.flat('#1b1c1e', 40); m.esc = { t: E.solid('#1d1f22'), two: true }; m.dark = K.flat('#0e0e10', 20); m.sash = K.flat('#2d2c2c', 30); m.wht = K.flat('#e2dfd5', 40); m.board = K.flat('#6e5a34', 80); m.brass = K.flat('#c59a4a', 20);
m.cedar = { t: paint(64, 32, function (x, w, h) { for (var j = 0; j < 4; j++) { R(x, sh('#9a8264', 0.85 + r() * 0.3), 0, j * 8, w, 7); R(x, '#4c3c2a', 0, j * 8 + 7, w, 1); } speck(x, w, h, '#9a8264', 60, r, 0.75, 1.15, 8); }) };
var CX = -7.8, CZ = -5.5, AF = K.face(CX, CZ, 0, -1, 1, 0), EF = K.face(CX, CZ, -1, 0, 0, 1); EF.mir = true;
function shift(F, d) { var o = F.at(0, 0, d), G = K.face(o[0], o[2], F.u[0], F.u[2], F.n[0], F.n[2]); G.mir = F.mir; return G; }
function sign(mat, F, s0, s1, y0, y1, d, o) { var a = F.mir ? s1 : s0, b = F.mir ? s0 : s1; M.quad(mat, F.at(a, y0, d), F.at(b, y0, d), F.at(b, y1, d), F.at(a, y1, d), { n: F.n, uv: o ? o.uv : 0, sub: (o ? o.sub : 0) || 1 }); }
var UPLIT = 0.1;   // the upper windows stay mostly dark at night
function sashes(F, s0, s1, y0, y1, o) { o = o || {}; var t = o.t || 0.45, fr = o.fr || m.sash; K.window(M, F, s0, s1, y0, y1, { frame: fr, reveal: m.smooth, sill: m.smooth, p: UPLIT, depth: 0.2 }); K.slab(M, m.smooth, F, s0 - 0.12, s1 + 0.12, y1, y1 + 0.13, -0.2, 0.05); if (o.board) { M.quad(m.board, F.at(s0, y1 + 0.13, -0.14), F.at(s1, y1 + 0.13, -0.14), F.at(s1, y1 + 0.13 + t, -0.14), F.at(s0, y1 + 0.13 + t, -0.14), { n: F.n }); K.slab(M, fr, F, s0, s1, y1 + 0.13 + t - 0.07, y1 + 0.13 + t, -0.14, -0.1); [s0, s1 - 0.06].forEach(function (a) { K.slab(M, fr, F, a, a + 0.06, y1 + 0.13, y1 + 0.13 + t, -0.14, -0.1); }); } else K.window(M, F, s0, s1, y1 + 0.13, y1 + 0.13 + t, { frame: fr, reveal: m.smooth, p: UPLIT, depth: 0.2 }); if (o.bars) bars(F, s0, s1, y0, y1); return [s0, s1, y0, y1 + 0.13 + t]; }
m.grille = { two: true, mode: 1, a: 1, fine: true, t: paint(32, 64, function (x, w, h) { for (var a = 1; a < w; a += 6) R(x, '#1a1b1d', a, 0, 2, h); [4, 30, 58].forEach(function (y) { R(x, '#1a1b1d', 0, y, w, 2); }); }) };
function bars(F, s0, s1, y0, y1) { M.quad(m.grille, F.at(s0, y0, 0.07), F.at(s1, y0, 0.07), F.at(s1, y1, 0.07), F.at(s0, y1, 0.07), { n: F.n, sub: 2 }); }
function over(mat, F, c, ra, ys, yt, o) {
o = o || {}; var N = o.n || 10, e = o.e || ra, d = o.d || 0, dp = o.dp || 0.2, T = 40, j; function X(a) { return c - Math.cos(a) * ra; } function Y(a) { return ys + Math.sin(a) * e; }
for (j = 0; j < N; j++) { var a = j / N * PI, b = (j + 1) / N * PI, n = F.n; M.quad(mat, F.at(X(a), Y(a), d), F.at(X(b), Y(b), d), F.at(X(b), yt, d), F.at(X(a), yt, d), { n: n, uv: [X(a) * T, -yt * T, X(b) * T, -(Y(a) + Y(b)) / 2 * T], sub: 1.2 }); M.quad(o.under || m.smooth, F.at(X(a), Y(a), d), F.at(X(b), Y(b), d), F.at(X(b), Y(b), d - dp), F.at(X(a), Y(a), d - dp), { n: [0, -1, 0], sub: 2 }); }
}
function round(F, c, ra, y0, ys, o) {
o = o || {}; var N = 8, e = o.e || ra, d = (o.d || 0) - 0.18, p = K.pane(o.p > -1 ? o.p : UPLIT), fr = o.fr || m.sash, j, P = []; function X(a, q) { return c - Math.cos(a) * ra * q; } function Y(a, q) { return ys + Math.sin(a) * e * q; }
K.window(M, shift(F, o.d || 0), c - ra, c + ra, y0, ys, { frame: fr, reveal: m.smooth, sill: o.nosill ? 0 : m.smooth, p: o.p > -1 ? o.p : UPLIT, depth: 0.18 });
for (j = 0; j < N; j++) { var a = j / N * PI, b = (j + 1) / N * PI; M.tri(p, F.at(c, ys, d), F.at(X(a, 1), Y(a, 1), d), F.at(X(b, 1), Y(b, 1), d), F.n, F.n, F.n, [16, 20], [16 - Math.cos(a) * 14, 20 - Math.sin(a) * 16], [16 - Math.cos(b) * 14, 20 - Math.sin(b) * 16]); }
for (j = 0; j < N + 1; j++) P.push(j / N * PI); band(fr, F, c, ra * 0.86, ra, e * 0.86, e, ys, d + 0.03, N); if (o.hood) band(o.mat || m.smooth, F, c, ra + 0.04, ra + o.hood, e + 0.04, e + o.hood, ys, (o.d || 0) + 0.06, N, 0.06);
}
function band(mat, F, c, r0, r1, e0, e1, ys, d, N, th, from, to) {
var a0 = from || 0, a1 = to || PI, T = 40, j; for (j = 0; j < N; j++) { var a = a0 + (a1 - a0) * j / N, b = a0 + (a1 - a0) * (j + 1) / N, P = function (q, rr, ee, dd) { return F.at(c - Math.cos(q) * rr, ys + Math.sin(q) * ee, dd); }, u = (a - a0) * r1 * T, v = (b - a0) * r1 * T, nn = (a + b) / 2, out = [F.u[0] * -Math.cos(nn), Math.sin(nn), F.u[2] * -Math.cos(nn)];
M.quad(mat, P(a, r0, e0, d), P(b, r0, e0, d), P(b, r1, e1, d), P(a, r1, e1, d), { n: F.n, uv: [u, 0, v, (r1 - r0) * T], sub: 2 }); if (th) { M.quad(mat, P(a, r1, e1, d), P(b, r1, e1, d), P(b, r1, e1, d - th), P(a, r1, e1, d - th), { n: out, sub: 2 }); M.quad(mat, P(a, r0, e0, d), P(b, r0, e0, d), P(b, r0, e0, d - th), P(a, r0, e0, d - th), { n: [-out[0], -out[1], -out[2]], sub: 2 }); } }
}
function course(F, a, b, y0, y1, d, o) { K.slab(M, m.smooth, F, a, b, y0, y1, -0.1, d, o || { snow: d > 0.1 }); }
var B1 = 10.2, B2 = 9.2;
function cornerBlock(F, W, wins, c4) {
var H = [], q = shift(F, 0);
wins.forEach(function (s) { H.push(sashes(F, s, s + 0.98, 4.98, 6.72, { board: true })); H.push(sashes(F, s, s + 0.98, 8.42, 10.02, { board: true })); });
K.wall(M, m.rock, F, 2.2, W, 4.72, 11.12, H, {});
var H4 = [[c4 - 2.05, 0.42], [c4, 0.72], [c4 + 2.05, 0.42]].map(function (g) { var ys = 13.1 + (g[1] < 0.5 ? 0.0 : 0.02); round(F, g[0], g[1], 11.95, ys, { hood: 0.16 }); over(m.ash, F, g[0], g[1], ys, 13.95, {}); if (g[1] > 0.5) K.slab(M, m.sash, F, g[0] - 0.05, g[0] + 0.05, 11.95, ys, -0.18, -0.1); return [g[0] - g[1], g[0] + g[1], 11.95, 13.95]; });
K.wall(M, m.ash, F, 2.2, W, 11.5, 14.6, H4, {}); [c4 - 1.18, c4 + 1.18].forEach(function (s) { K.slab(M, m.flute, F, s - 0.36, s + 0.36, 11.95, 12.85, 0, 0.07); K.slab(M, m.carve, F, s - 0.4, s + 0.4, 12.85, 13.08, 0, 0.1); });
course(F, 2.2, W, 11.12, 11.32, 0.14); course(F, 2.2, W, 11.32, 11.5, 0.06); course(F, 2.2, W, 11.8, 11.95, 0.1); course(F, 2.2, W, 7.86, 8.06, 0.12); course(F, 2.2, W, 14.42, 14.56, 0.08);
var g0 = c4 - 2.75, g1 = c4 + 2.75, ya = 14.56, yp = 17.05, N = 12, n = F.n; for (var j = 0; j < N; j++) { var a = g0 + (g1 - g0) * j / N, b = g0 + (g1 - g0) * (j + 1) / N, t = function (s) { return ya + 0.5 + (yp - ya - 0.5) * (1 - Math.abs(s - c4) / 2.75); }; M.quad(m.ash, F.at(a, ya, 0), F.at(b, ya, 0), F.at(b, t(b), 0), F.at(a, t(a), 0), { n: n, uv: [a * 40, -t((a + b) / 2) * 40, b * 40, -ya * 40], sub: 1.5 }); }
[[g0 - 0.15, g1 * 0 + c4], [g1 + 0.15, c4]].forEach(function (e) { M.chain(m.smooth, [F.at(e[0], ya + 0.45, 0.1), F.at(e[1], yp + 0.12, 0.1)], [[0.2, 0.32], [0.2, 0.32]], 4, { axis: [0, 1, 0], sq: 1, cap: true }); if (env.snow) M.chain(m.lump, [F.at(e[0], ya + 0.7, 0.1), F.at(e[1], yp + 0.36, 0.1)], [[0.05, 0.28], [0.05, 0.28]], 4, { axis: [0, 1, 0], sq: 1 }); });
[[2.0, g0 + 0.25], [g1 - 0.25, W + 0.1]].forEach(function (e) { K.slab(M, m.dent, F, e[0], e[1], 14.56, 14.86, 0, 0.16, { tpm: 44 }); course(F, e[0], e[1] + 0.1, 14.86, 15.02, 0.3); course(F, e[0], e[1] + 0.16, 15.02, 15.26, 0.46, { snow: true }); });
}
cornerBlock(AF, B1, [3.0, 5.35, 7.7], 6.1); cornerBlock(EF, B2, [2.95, 5.0, 7.05], 5.7);
var RX = CX - B2, RZ = CZ - B1, ap = [CX - 4.6, 17.9, CZ - 5.1]; [[[CX - 0.6, CZ - 0.6], [CX - 0.6, RZ], [0.6, 0.75, 0]], [[RX, CZ - 0.6], [CX - 0.6, CZ - 0.6], [0, 0.75, 0.6]], [[CX - 0.6, RZ], [RX, RZ], [0, 0.75, -0.6]], [[RX, RZ], [RX, CZ - 0.6], [-0.6, 0.75, 0]]].forEach(function (q) { M.tri(m.slate, [q[0][0], 15.0, q[0][1]], [q[1][0], 15.0, q[1][1]], ap, q[2], q[2], q[2], [0, 256], [400, 256], [200, 0]); });
[[CX - 3.2, CZ - 0.95], [CX - 0.95, CZ - 3.35]].forEach(function (q) { M.box(m.ash, q[0] - 0.42, q[0] + 0.42, 15, 18.15, q[1] - 0.42, q[1] + 0.42, { tpm: 40, sub: 1 }); M.box(m.smooth, q[0] - 0.56, q[0] + 0.56, 18.15, 18.4, q[1] - 0.56, q[1] + 0.56, {}); M.box(m.blk, q[0] - 0.36, q[0] + 0.36, 18.4, 18.6, q[1] - 0.36, q[1] + 0.36, {}); });
K.wall(M, m.ash, K.face(CX, RZ, -1, 0, 0, -1), 0, B2, 11.3, 15.2, [], { sub: 1.6 }); K.wall(M, m.ash, K.face(RX, CZ, 0, -1, -1, 0), 0, B1, 11.3, 15.2, [], { sub: 1.6 });
var TX = CX - 1.1, TZ = CZ - 1.1, TR = 1.92, DG = PI / 4;
function facet(a, b, ra) { var p = [TX + Math.cos(DG + a) * ra, TZ + Math.sin(DG + a) * ra], q = [TX + Math.cos(DG + b) * ra, TZ + Math.sin(DG + b) * ra], l = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (a + b) / 2 + DG, F = K.face(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, Math.cos(c), Math.sin(c)); F.len = l; F.a = a; return F; }
(function () {
var W = 0.29, edges = [-2.35, -2.12, -1.9, -1.68, -1.47, -1.31, -0.9 - W, -0.9 + W, -0.45, -W, W, 0.45, 0.9 - W, 0.9 + W, 1.31, 1.47, 1.68, 1.9, 2.12, 2.35], j;
for (j = 0; j < edges.length - 1; j++) {
var F = facet(edges[j], edges[j + 1], TR), w = F.len, H = [], H4 = [], off = Math.round(edges[j] * 77) / 40;
if (w > 1.0) { var s0 = w / 2 - 0.44, s1 = w / 2 + 0.44; H.push(sashes(F, s0, s1, 4.98, 6.72, { board: true })); H.push(sashes(F, s0, s1, 8.42, 10.02, { board: true })); H4.push(sashes(F, s0, s1, 12.0, 13.35, { board: true, t: 0.4 })); K.slab(M, m.flute, F, s0 - 0.05, s1 + 0.05, 11.42, 11.76, 0, 0.05); K.slab(M, m.carve, F, s0 - 0.1, s1 + 0.1, 7.46, 7.8, 0, 0.05); }
var G = { u: F.u, n: F.n, at: (function (F, o) { return function (s, y, d) { return F.at(s - o, y, d); }; })(F, off) }, mv = function (h) { return [h[0] + off, h[1] + off, h[2], h[3]]; };
K.wall(M, m.rock, G, off, off + w, 4.7, 11.12, H.map(mv), {}); K.wall(M, m.ash, G, off, off + w, 11.12, 14.6, H4.map(mv), {});
}
var S = function (P, mat, rep) { M.lathe(mat || m.smooth, TX, TZ, P, 32, { rep: rep || 4 }); };
S([[TR + 0.02, 7.84], [TR + 0.14, 7.9], [TR + 0.14, 8.04], [TR + 0.02, 8.1]]); S([[TR + 0.02, 11.1], [TR + 0.16, 11.16], [TR + 0.16, 11.32], [TR + 0.03, 11.38]]); S([[TR + 0.02, 11.78], [TR + 0.12, 11.82], [TR + 0.12, 11.94], [TR + 0.02, 11.98]]);
S([[TR + 0.02, 14.4], [TR + 0.1, 14.46], [TR + 0.1, 14.56], [TR + 0.05, 14.58]]); S([[TR + 0.16, 14.56], [TR + 0.16, 14.88]], m.dent, 30); S([[TR + 0.18, 14.86], [TR + 0.34, 14.92], [TR + 0.38, 15.04], [TR + 0.5, 15.12], [TR + 0.52, 15.3], [TR + 0.1, 15.4]]);
m.panel = { t: paint(32, 32, function (x) { R(x, sh(STONE, 1.05), 0, 0, 32, 32); [[3, 3], [3, 18]].forEach(function (q) { R(x, sh(STONE, 0.62), q[0], q[1], 26, 11); R(x, sh(STONE, 0.8), q[0] + 3, q[1] + 3, 23, 8); }); }) };
S([[TR - 0.02, 15.34], [TR - 0.02, 16.05]], m.panel, 18); S([[TR, 16.03], [TR + 0.12, 16.08], [TR + 0.2, 16.2], [TR + 0.18, 16.3], [TR - 0.16, 16.36]]); S([[TR - 0.1, 16.3], [TR - 0.42, 17.4], [0.86, 19.1], [0.08, 21.35]], m.cone, 3); S([[0.13, 21.1], [0.11, 21.4], [0.02, 21.85]], m.dkst, 1); if (env.snow) S([[TR + 0.5, 15.31], [TR + 0.12, 15.42]], m.lump, 1);
S([[1.5, 3.86], [1.62, 3.95], [1.86, 4.12], [1.96, 4.24]], m.carve, 10); S([[1.96, 4.22], [2.06, 4.26], [2.06, 4.36], [1.98, 4.4]]); S([[1.98, 4.38], [1.98, 4.7]], m.ash, 3); S([[1.98, 4.68], [2.16, 4.74], [2.16, 4.86], [1.94, 4.92]]); for (j = -8; j < 9; j++) { var bf = facet(j * 0.2 - 0.045, j * 0.2 + 0.045, 1.98); K.slab(M, m.smooth, bf, 0, bf.len, 4.42, 4.72, -0.02, 0.13); }
M.disc(m.dkst, TX, 3.87, TZ, 1.52, 24, { down: true });
})();
function pier(x0, x1, z0, z1, o) { o = o || {}; var w = 0.07; M.box(m.rock, x0 - w, x1 + w, 0, 1.32, z0 - w, z1 + w, { tpm: 40, sub: 0.8 }); M.box(m.smooth, x0 - w - 0.05, x1 + w + 0.05, 1.32, 1.46, z0 - w - 0.05, z1 + w + 0.05, {}); M.box(m.flute, x0 + 0.03, x1 - 0.03, 1.46, 2.42, z0 + 0.03, z1 - 0.03, { tpm: 42 }); M.box(m.carve, x0 - 0.04, x1 + 0.04, 2.42, 2.72, z0 - 0.04, z1 + 0.04, { tpm: 44 }); M.box(m.smooth, x0 - 0.1, x1 + 0.1, 2.72, 2.84, z0 - 0.1, z1 + 0.1, {}); M.box(m.rock, x0 - 0.02, x1 + 0.02, 2.84, o.top || 3.9, z0 - 0.02, z1 + 0.02, { tpm: 40, sub: 0.8 }); }
pier(CX - 0.55, CX + 0.42, CZ - 0.55, CZ + 0.42);                                         // the corner pier
pier(CX - 0.8, CX + 0.16, CZ - 3.02, CZ - 2.3, { top: 4.3 }); pier(CX - 2.9, CX - 2.2, CZ - 0.8, CZ + 0.16, { top: 4.3 });   // the ones beside the shop windows
M.box(m.rock, CX - 0.7, CX + 0.1, 3.12, 3.9, CZ - 2.4, CZ - 0.4, { tpm: 40, sub: 0.8 }); M.box(m.rock, CX - 2.4, CX - 0.4, 3.12, 3.9, CZ - 0.7, CZ + 0.1, { tpm: 40, sub: 0.8 });   // lintels
var DOOR = LIT ? 1 : 0.5, hall = { lit: true, c: [DOOR, DOOR * 0.8, DOOR * 0.58], t: paint(64, 64, function (x, w, h) { R(x, '#4a2a1a', 0, 0, w, h); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c98a4c'); g.addColorStop(0.5, '#7a4a2a'); g.addColorStop(1, '#2c1a12'); x.fillStyle = g; x.fillRect(6, 0, w - 12, h); for (var q = 0; q < 7; q++) R(x, sh('#4a2e1e', 1 - q * 0.08), 14, 40 + q * 4, w - 28, 2); R(x, '#e9c07c', 30, 8, 4, 5); }) };   // light from inside and the first steps going down
M.quad(m.dark, [CX - 2.6, 0.02, CZ - 0.55], [CX - 0.55, 0.02, CZ - 0.55], [CX - 0.55, 0.02, CZ - 2.6], [CX - 2.6, 0.02, CZ - 2.6], { n: [0, 1, 0] });
function porchDoor(F, open) {
var d = -0.62, a = 0.48, b = 2.34, y1 = 3.12; M.quad(m.blk, F.at(a, 0, d), F.at(b, 0, d), F.at(b, y1, d), F.at(a, y1, d), { n: F.n }); [a, b].forEach(function (s, q) { M.quad(m.dkst, F.at(s, 0, d), F.at(s, 0, 0.05), F.at(s, y1, 0.05), F.at(s, y1, d), { n: q ? [-F.u[0], 0, -F.u[2]] : F.u }); });
var f = shift(F, d); K.slab(M, m.blk, f, a, a + 0.12, 0, y1, 0, 0.1); K.slab(M, m.blk, f, b - 0.12, b, 0, y1, 0, 0.1); K.slab(M, m.blk, f, a, b, 2.36, 2.48, 0, 0.1); K.slab(M, m.blk, f, a, b, y1 - 0.1, y1, 0, 0.1);
var gls = { t: paint(32, 64, function (x, w, h) { R(x, LIT ? '#2b1c14' : '#20262c', 0, 0, w, h); R(x, LIT ? '#5a3822' : '#4c5a66', 0, 0, w, 16); R(x, LIT ? '#3a2418' : '#2f3941', 4, 16, 8, 40); }), lit: LIT, c: LIT ? [0.8, 0.7, 0.6] : 0 }; if (!gls.c) delete gls.c;
M.quad(gls, f.at(a + 0.12, 0.22, 0.03), f.at(a + 0.78, 0.22, 0.03), f.at(a + 0.78, 2.36, 0.03), f.at(a + 0.12, 2.36, 0.03), { n: F.n }); K.slab(M, m.blk, f, a + 0.76, a + 0.86, 0, 2.4, 0, 0.1); K.slab(M, m.blk, f, a, b, 0, 0.22, 0, 0.09);
if (open) M.quad(hall, f.at(a + 0.86, 0.03, 0.035), f.at(b - 0.12, 0.03, 0.035), f.at(b - 0.12, 2.36, 0.035), f.at(a + 0.86, 2.36, 0.035), { n: F.n }); else M.quad(gls, f.at(a + 0.98, 0.22, 0.035), f.at(b - 0.22, 0.22, 0.035), f.at(b - 0.22, 2.26, 0.035), f.at(a + 0.98, 2.26, 0.035), { n: F.n });
m.n1227 = m.n1227 || { t: paint(64, 32, function (x, w, h) { R(x, LIT ? '#20150f' : '#14171a', 0, 0, w, h); x.fillStyle = '#d8a93c'; x.font = 'bold 24px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1227', w / 2, h / 2 + 1, 58); }), fine: true, mode: 1, a: 1, lit: LIT }; sign(m.n1227, f, a + 0.88, b - 0.14, 2.49, 3.0, 0.06);
if (open) { var lf = K.face(f.at(a + 0.9, 0, 0.07)[0], f.at(a + 0.9, 0, 0.07)[2], F.u[0] * 0.5 + F.n[0] * 0.86, F.u[2] * 0.5 + F.n[2] * 0.86, F.n[0] * 0.5 - F.u[0] * 0.86, F.n[2] * 0.5 - F.u[2] * 0.86), bk = { t: gls.t, two: true, lit: gls.lit }; if (gls.c) bk.c = gls.c; K.slab(M, m.blk, lf, 0, 0.66, 0.03, 0.3, -0.03, 0.03); K.slab(M, m.blk, lf, 0, 0.66, 2.2, 2.34, -0.03, 0.03); [0, 0.55].forEach(function (s) { K.slab(M, m.blk, lf, s, s + 0.11, 0.03, 2.34, -0.03, 0.03); }); M.quad(bk, lf.at(0.11, 0.3, 0), lf.at(0.55, 0.3, 0), lf.at(0.55, 2.2, 0), lf.at(0.11, 2.2, 0), { n: lf.n }); [0.09, -0.09].forEach(function (o) { M.chain(m.brass, [lf.at(0.6, 0.86, o * 0.4), lf.at(0.6, 0.95, o), lf.at(0.6, 1.25, o), lf.at(0.6, 1.36, o * 0.4)], [0.022, 0.022, 0.022, 0.022], 5, {}); }); }
}
porchDoor(AF, false); porchDoor(EF, false);
var ball = AF.at(0.98, 2.82, 0.08); M.chain(m.blk, [[ball[0], 3.14, ball[2]], [ball[0], 2.98, ball[2]]], [0.02, 0.02], 4, {}); M.lathe({ t: E.solid(LIT ? '#ffeec4' : '#e9e4d8'), lit: LIT }, ball[0], ball[2], [[0.02, 2.62], [0.12, 2.65], [0.18, 2.74], [0.2, 2.82], [0.18, 2.91], [0.11, 2.99], [0.02, 3.02]], 12, {}); if (LIT) GLO.push([ball[0] + 0.1, 2.82, ball[2], 1.0, [255, 214, 150], NT ? 0.5 : 0.35]);
function shopGlass(F, s0, s1, y0, y1, n, o) {
o = o || {}; var g = { t: paint(128, 64, function (x, w, h) { R(x, LIT ? '#15161c' : '#1f252b', 0, 0, w, h); if (LIT) { R(x, o.warm ? '#6b4224' : '#241d1c', 0, 8, w, 34); for (var q = 0; q < 14; q++) R(x, o.warm ? pk(r, ['#d79a52', '#8a5228', '#3a2216', '#b5763c']) : pk(r, ['#38291f', '#1c1a20', '#463224']), r() * w, 10 + r() * 34, 3 + r() * 10, 3 + r() * 12); R(x, '#14121a', 0, 48, w, 16); } else { R(x, '#4f5e6a', 0, 0, w, 14); R(x, '#36424c', 0, 14, w, 12); for (q = 0; q < 6; q++) { x.globalAlpha = 0.3; R(x, '#8b9aa6', r() * w, 0, 2 + r() * 8, h); } x.globalAlpha = 1; R(x, '#12161a', 0, 50, w, 14); } }), lit: LIT, c: LIT ? (o.warm ? [0.95, 0.85, 0.7] : [0.8, 0.8, 0.85]) : 0 }; if (!g.c) delete g.c;
M.quad(g, F.at(s0, y0, -0.16), F.at(s1, y0, -0.16), F.at(s1, y1, -0.16), F.at(s0, y1, -0.16), { n: F.n, sub: 2 }); K.slab(M, m.blk, F, s0, s0 + 0.09, y0, y1, -0.18, 0.0); K.slab(M, m.blk, F, s1 - 0.09, s1, y0, y1, -0.18, 0.0); K.slab(M, m.blk, F, s0, s1, y1 - 0.1, y1, -0.18, 0.02); K.slab(M, m.blk, F, s0, s1, y0, y0 + 0.09, -0.18, 0.02);
for (var q = 1; q < n; q++) { var s = s0 + (s1 - s0) * q / n; K.slab(M, m.blk, F, s - 0.04, s + 0.04, y0, y1, -0.18, -0.02); } if (o.bar) K.slab(M, m.blk, F, s0, s1, o.bar - 0.05, o.bar + 0.05, -0.18, -0.02); return [s0, s1, y0, y1];
}
function lettering(w, h, f, lit) { return { t: paint(w, h, f), mode: 1, a: 1, fine: true, lit: lit ? LIT : false }; }
m.marble = { t: paint(64, 16, function (x, w, h) { R(x, '#6f6a94', 0, 0, w, h); for (var q = 0; q < 46; q++) R(x, pk(r, ['#a8794e', '#54527e', '#8b87b4', '#b48a5e', '#4c4a74']), r() * w, r() * h, 2 + r() * 8, 1 + r() * 2); }) };
var GH = [shopGlass(AF, 3.2, 7.1, 0.42, 3.98, 2, { bar: 3.32 })]; K.slab(M, m.marble, AF, 3.12, 7.18, 0, 0.42, -0.1, 0.05, { tpm: 32 }); K.slab(M, m.blk, AF, 3.12, 7.18, 3.98, 4.3, -0.1, 0.06);
sign(lettering(256, 32, function (x, w, h) { x.font = 'bold 29px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['#5b4410', '#e0b02c'].forEach(function (c, q) { x.fillStyle = c; x.fillText('THALIA', 66 + (q ? 0 : 2), 17 + (q ? 0 : 2), 112); x.fillText('HALL', 190 + (q ? 0 : 2), 17 + (q ? 0 : 2), 84); }); }, true), AF, 3.35, 6.95, 3.4, 3.86, -0.1);
sign({ t: paint(32, 64, function (x) { for (var q = 0; q < 20; q++) { if (q > 0) if (q < 3) continue; var w = 14 + r() * 14; R(x, '#b08a2c', 16 - w / 2, 2 + q * 3, w, 1); } }), mode: 1, a: 0.9 }, AF, 3.75, 4.65, 1.05, 2.95, -0.12);
K.wall(M, m.rock, AF, 2.95, B1, 0, 4.3, GH.concat([[3.12, 7.18, 0, 4.3], [8.15, 9.15, 2.75, 3.95]]), {}); K.window(M, AF, 8.15, 9.15, 2.75, 3.95, { frame: m.sash, reveal: m.dkst, sill: m.smooth, p: 0.1, depth: 0.25 });
[[AF, 1.5], [AF, 3.6], [AF, 6.6], [EF, 1.5], [EF, 3.4], [EF, 6.4]].forEach(function (q, n) { var o = q[1] < 2 ? 0.75 : 0, a = q[0].at(q[1], 4.9, 0.05 + o), b = q[0].at(q[1], 5.12, 0.42 + o); M.chain(m.blk, [a, [b[0], 5.1, b[2]], b], [0.018, 0.018, 0.018], 4, {}); K.slab(M, m.blk, q[0], q[1] - 0.12, q[1] + 0.12, 4.98, 5.16, 0.38 + o, 0.5 + o); });
var P0 = 18.0, P1 = 24.3, S1 = 30.0;
function triple(F, a, w, o) {                                                                       // three lights below, three round heads above, the shape both long sides repeat
var H = [], j, c, W = o.fr || m.sash; for (j = 0; j < 3; j++) { var s = a + j * w / 3; H.push(sashes(F, s + 0.07, s + w / 3 - 0.07, 4.98, 6.55, { t: 0.42, fr: W })); c = s + w / 6; round(F, c, w / 6 - 0.09, 8.3, 9.62, { fr: W, hood: 0.18 }); over(m.rock, F, c, w / 6 - 0.09, 9.62, 10.3, { n: 8 }); H.push([c - w / 6 + 0.09, c + w / 6 - 0.09, 8.3, 10.3]); if (o.bars) if (j < 2) bars(F, c - w / 6 + 0.09, c + w / 6 - 0.09, 8.3, 9.7); }
for (j = 1; j < 3; j++) { var p = F.at(a + j * w / 3, 0, 0.02); M.chain(m.smooth, [[p[0], 8.3, p[2]], [p[0], 9.5, p[2]]], [0.07, 0.07], 7, {}); K.slab(M, m.smooth, F, a + j * w / 3 - 0.12, a + j * w / 3 + 0.12, 9.5, 9.64, -0.1, 0.1); }
K.slab(M, m.smooth, F, a, a + w, 7.42, 8.1, -0.05, 0.03); for (j = 0; j < 4; j++) K.slab(M, m.smooth, F, a + j * w / 3 - 0.06, a + j * w / 3 + 0.06, 7.45, 8.1, 0, 0.07); return H;
}
function single(F, s, o) { return [sashes(F, s, s + 0.92, 4.98, 6.55, { t: 0.42, fr: o.fr }), sashes(F, s, s + 0.92, 8.4, 9.95, { t: 0.36, fr: o.fr, bars: o.bars })]; }
var WF = { fr: m.wht, bars: true }, HM = single(AF, 10.75, WF).concat(single(AF, 16.3, WF), triple(AF, 12.45, 2.6, WF));
K.wall(M, m.rock, AF, B1, P0, 4.72, 11.1, HM, {}); var small = [12.55, 13.4, 14.25].map(function (s) { K.window(M, AF, s, s + 0.72, 2.95, 3.95, { frame: m.sash, reveal: m.dkst, p: 0.6, depth: 0.25 }); return [s, s + 0.72, 2.95, 3.95]; });
K.wall(M, m.rock, AF, B1, P0, 0, 4.3, small.concat([[16.15, 17.05, 0, 3.4]]), {}); K.slab(M, m.dkst, AF, 12.4, 15.1, 2.8, 2.95, -0.1, 0.08);
K.slab(M, m.blk, AF, 16.15, 17.05, 0, 3.4, -0.3, -0.18); K.slab(M, m.blk, AF, 16.15, 17.05, 2.28, 2.4, -0.2, -0.1); sign(lettering(64, 128, function (x, w, h) { x.fillStyle = '#d6a93a'; x.font = 'bold 17px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['THE', 'WAY', 'IN IS', 'OVER', 'THERE', '\u2190'].forEach(function (t, q) { x.fillText(t, 32, 14 + q * 20, 60); }); }), AF, 16.25, 16.95, 0.95, 2.2, -0.17);
function bands(F, a, b, gap) { K.wall(M, m.check, F, a, b, 4.3, 4.72, gap || [], { d: 0.03, tpm: 40 }); course(F, a, b, 4.22, 4.32, 0.1); course(F, a, b, 4.7, 4.84, 0.14, { snow: true }); }
bands(AF, 2.7, P0); bands(EF, 2.7, 31);
function eave(F, a, b) { course(F, a, b, 11.08, 11.2, 0.08); K.slab(M, m.ash, F, a, b, 11.2, 11.44, -0.1, 0.04); course(F, a, b, 11.44, 11.62, 0.2, { snow: true }); var n = Math.floor((b - a) / 0.42), q; for (q = 0; q < n; q++) K.slab(M, m.dkst, F, a + 0.12 + q * 0.42, a + 0.24 + q * 0.42, 11.26, 11.38, 0.04, 0.065); }
function mansard(F, a, b) {
var y0 = 11.6, y1 = 14.35, d = -1.35, n = [F.n[0] * 0.9, 0.43, F.n[2] * 0.9]; M.quad(m.slate, F.at(a, y0, 0.02), F.at(b, y0, 0.02), F.at(b, y1, d), F.at(a, y1, d), { n: n, uv: [a * 34, 0, b * 34, 104], sub: 1.2 }); K.slab(M, m.goldtrim, F, a, b, y1 - 0.04, y1 + 0.14, d - 0.1, d + 0.12, { snow: false }); K.slab(M, m.dkst, F, a, b, y1 - 0.6, y1 + 0.05, d - 9, d - 0.05, { sub: 4 });
if (env.snow) M.quad(m.lump, F.at(a, y1 + 0.1, d - 0.1), F.at(b, y1 + 0.1, d - 0.1), F.at(b, y1 + 0.1, d - 9), F.at(a, y1 + 0.1, d - 9), { n: [0, 1, 0], sub: 4 });
}
function dormer(F, c, w, y0, y1, yp, o) {
o = o || {}; var a = c - w / 2, b = c + w / 2, d = o.d || 0.04, bk = -1.3, H = [], n = F.n, U = F.u;
if (o.two) [c - 0.34, c + 0.34].forEach(function (s) { round(F, s, 0.24, y0 + 0.5, y0 + 1.25, { d: d }); H.push([s - 0.24, s + 0.24, y0 + 0.5, y0 + 1.25]); M.quad(m.dkst, F.at(s - 0.24, y0 + 1.25, d - 0.17), F.at(s + 0.24, y0 + 1.25, d - 0.17), F.at(s + 0.24, y0 + 1.25, d), F.at(s - 0.24, y0 + 1.25, d), { n: [0, 1, 0] }); });
else { K.window(M, shift(F, d), c - 0.48, c + 0.48, y0 + 0.28, y1 - 0.12, { frame: m.wht, reveal: m.smooth, sill: m.smooth, p: UPLIT, depth: 0.15 }); H.push([c - 0.48, c + 0.48, y0 + 0.28, y1 - 0.12]); }
K.wall(M, m.ash, F, a, b, y0, y1, H, { d: d }); M.tri(m.ash, F.at(a, y1, d), F.at(b, y1, d), F.at(c, yp, d), n, n, n, [0, 60], [w * 40, 60], [w * 20, 0]);
[[a, [-U[0], 0, -U[2]]], [b, U]].forEach(function (e) { M.quad(m.slate, F.at(e[0], y0, d), F.at(e[0], y0, bk), F.at(e[0], y1, bk), F.at(e[0], y1, d), { n: e[1], sub: 2 }); M.quad(m.slate, F.at(e[0] + (e[0] < c ? -0.14 : 0.14), y1 - 0.12, d + 0.1), F.at(c, yp + 0.03, d + 0.1), F.at(c, yp + 0.03, bk), F.at(e[0] + (e[0] < c ? -0.14 : 0.14), y1 - 0.12, bk), { n: [e[1][0] * 0.7, 0.7, e[1][2] * 0.7], sub: 2 }); M.chain(m.smooth, [F.at(e[0] + (e[0] < c ? -0.12 : 0.12), y1 - 0.06, d + 0.04), F.at(c, yp + 0.04, d + 0.04)], [[0.09, 0.09], [0.09, 0.09]], 4, { axis: [0, 1, 0], sq: 1, cap: true }); });
if (o.fin) { var f = F.at(c, 0, d); M.lathe(m.smooth, f[0], f[2], [[0.1, yp], [0.07, yp + 0.2], [0.13, yp + 0.3], [0.02, yp + 0.55]], 7, {}); }
}
eave(AF, B1, P0); mansard(AF, B1, P0); dormer(AF, 13.75, 1.5, 11.66, 13.2, 13.95);
var PF = shift(AF, 0.3), AC = (P0 + P1) / 2 - 0.02, AR = 2.0, AY = 2.42;
[[P0, [0, 0, 1]], [P1, [0, 0, -1]]].forEach(function (e) { M.quad(m.rock, AF.at(e[0], 0, -1.2), AF.at(e[0], 0, 0.3), AF.at(e[0], 15.0, 0.3), AF.at(e[0], 15.0, -1.2), { n: e[1], uv: [0, -600, 60, 0], sub: 1 }); });
[P0 + 0.02, P1 - 1.14].forEach(function (a) { var b = a + 1.12, j; K.slab(M, m.rock, PF, a, b, 0, 1.0, -0.3, 0.1); course(PF, a - 0.03, b + 0.03, 1.0, 1.14, 0.14); K.slab(M, m.dkst, PF, a + 0.05, b - 0.05, 1.14, 1.92, -0.3, -0.08); for (j = 0; j < 3; j++) { var p = PF.at(a + 0.24 + j * 0.32, 0, -0.02); M.chain(m.smooth, [[p[0], 1.14, p[2]], [p[0], 1.92, p[2]]], [0.145, 0.145], 9, {}); } K.slab(M, m.carve, PF, a - 0.02, b + 0.02, 1.92, 2.22, -0.3, 0.12, { tpm: 44 }); course(PF, a - 0.07, b + 0.07, 2.22, 2.42, 0.2, { snow: true }); });
var RO = 3.06; over(m.rock, PF, AC, RO, AY, 5.6, { n: 20, dp: 0.02 }); [[P0, AC - RO], [AC + RO, P1]].forEach(function (e) { if (e[1] - e[0] > 0.02) K.wall(M, m.rock, PF, e[0], e[1], AY, 5.6, [], {}); });
m.wedge = { t: paint(64, 32, function (x, w, h) { for (var a = 0; a < 2; a++) { var f = 0.95 + a * 0.08; R(x, sh(STONE, f), a * 32, 0, 32, h); R(x, sh(STONE, f * 1.14), a * 32 + 2, 1, 28, 6); for (var n = 0; n < 16; n++) { x.fillStyle = sh(STONE, f * (n % 2 ? 1.16 : 0.78)); var X = a * 32 + 2 + r() * 24, Y = 3 + r() * 22; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 4 + r() * 5, Y + r() * 3); x.lineTo(X + 2, Y + 3 + r() * 5); x.fill(); } R(x, sh(STONE, 0.55), a * 32, 0, 1, h); R(x, sh(STONE, 0.7), a * 32, h - 2, 32, 2); } }) };
(function () { var N = 17, j; for (j = 0; j < N; j++) { var a = j / N * PI, b = (j + 1) / N * PI, P = function (q, rr, d) { return PF.at(AC - Math.cos(q) * rr, AY + Math.sin(q) * rr, d); }, h = j % 2 ? 0.1 : 0.13, mat = j < 1 ? m.carve : (j > N - 2 ? m.carve : m.wedge); M.quad(mat, P(a, 2.2, 0.06), P(b, 2.2, 0.06), P(b, 2.92, h), P(a, 2.92, h), { n: PF.n, uv: [j * 32, 32, j * 32 + 32, 0], sub: 0.7 }); }
band(m.smooth, PF, AC, 2.9, RO + 0.04, 2.9, RO + 0.04, AY, 0.2, 24, 0.2); band(m.carve, PF, AC, 2.0, 2.2, 2.0, 2.2, AY, 0.05, 24, 0.12);
for (j = 0; j < 20; j++) { a = j / 20 * PI; b = (j + 1) / 20 * PI; M.quad(m.smooth, P(a, AR, 0.05), P(b, AR, 0.05), P(b, AR, -0.75), P(a, AR, -0.75), { n: PF.u.map(function (u, q) { return q > 0 ? (q > 1 ? u * Math.cos((a + b) / 2) : -Math.sin((a + b) / 2)) : u * Math.cos((a + b) / 2); }), sub: 1 }); } [[AC - AR, 1], [AC + AR, -1]].forEach(function (e) { M.quad(m.smooth, PF.at(e[0], 0, 0.05), PF.at(e[0], 0, -0.75), PF.at(e[0], AY, -0.75), PF.at(e[0], AY, 0.05), { n: [0, 0, -e[1]], sub: 1 }); }); })();
m.span = { two: false, t: paint(128, 64, function (x, w, h) { vines(x, 0, 0, w, h, 21); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(64, 64 + 3.0 * 28 - 6, 3.2 * 28, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }), bias: 0.002 }; sign(m.span, PF, AC - 2.28, AC + 2.28, 3.9, 5.52, 0.03, { sub: 1 });
var name = paint(256, 32, function (x, w, h) { R(x, sh(STONE, 0.9), 0, 0, w, h); vines(x, 0, 3, 34, 26, 5); vines(x, w - 34, 3, 34, 26, 6); x.font = 'bold 28px Arial'; x.textBaseline = 'middle'; x.textAlign = 'center'; [['#54462f', 2, 2], ['#6a5b42', 1, 1], [sh(STONE, 1.28), 0, 0]].forEach(function (c) { x.fillStyle = c[0]; x.fillText('THALIA', 88 + c[1], 17 + c[2], 98); x.fillText('HALL', 182 + c[1], 17 + c[2], 66); }); }); sign({ t: name }, PF, AC - 2.28, AC + 2.28, 5.66, 6.2, 0.08);
sign({ t: name, fine: true, mode: 1, a: 1, bias: 0.001 }, PF, AC - 2.28, AC + 2.28, 5.66, 6.2, 0.085);
K.slab(M, m.smooth, PF, P0, P1, 5.6, 6.24, -0.3, 0.07); [P0 + 0.08, P1 - 0.82].forEach(function (a) { K.slab(M, m.ash, PF, a, a + 0.74, 5.68, 6.18, 0, 0.1); }); course(PF, P0 - 0.04, P1 + 0.04, 5.54, 5.64, 0.14); course(PF, P0 - 0.06, P1 + 0.06, 6.24, 6.38, 0.22); course(PF, P0 - 0.12, P1 + 0.12, 6.38, 6.54, 0.36, { snow: true });
m.face = { t: paint(32, 64, function (x, w, h) {
R(x, sh(STONE, 0.86), 0, 0, w, h); var D = sh(STONE, 0.5), H = sh(STONE, 1.2), S = sh(STONE, 1.04), q; for (q = 0; q < 7; q++) { R(x, q % 2 ? H : sh(STONE, 0.7), 3 + q * 4, 3 + Math.abs(q - 3) * 2, 3, 13 - Math.abs(q - 3)); } R(x, D, 5, 16, 22, 1);
x.fillStyle = S; x.beginPath(); x.ellipse(16, 27, 10, 13, 0, 0, 7); x.fill(); R(x, H, 9, 17, 14, 4); [8, 18].forEach(function (a) { R(x, D, a, 22, 6, 2); R(x, sh(STONE, 0.72), a, 24, 6, 3); R(x, H, a + 2, 25, 3, 1); }); R(x, H, 15, 23, 3, 8); R(x, D, 13, 31, 7, 1); R(x, sh(STONE, 0.7), 18, 24, 1, 7); R(x, H, 8, 33, 7, 3); R(x, H, 17, 33, 7, 3); R(x, D, 11, 36, 10, 2);
for (q = 0; q < 9; q++) { x.strokeStyle = q % 2 ? H : sh(STONE, 0.62); x.lineWidth = 2; x.beginPath(); x.moveTo(16 + (q - 4) * 1.4, 38); x.lineTo(16 + (q - 4) * 2.7, 58 - Math.abs(q - 4) * 1.6); x.stroke(); } R(x, D, 0, 0, 1, h); R(x, D, w - 1, 0, 1, h); }) };
(function () { var a = 0.36, b = 0.27, y0 = 4.32, y1 = 5.62, d0 = 0.3, d1 = 0.4, p = function (s, y, d) { return PF.at(AC + s, y, d); }; M.quad(m.face, p(-b, y0, d0), p(b, y0, d0), p(a, y1, d1), p(-a, y1, d1), { n: PF.n, sub: 1 }); [[-1, [0, 0, 1]], [1, [0, 0, -1]]].forEach(function (e) { M.quad(m.dkst, p(e[0] * b, y0, 0), p(e[0] * b, y0, d0), p(e[0] * a, y1, d1), p(e[0] * a, y1, 0), { n: e[1] }); }); M.quad(m.dkst, p(-b, y0, 0), p(b, y0, 0), p(b, y0, d0), p(-b, y0, d0), { n: [0, -1, 0] }); M.chain(m.smooth, [p(0, 5.16, 0.4), p(0, 5.0, 0.47), p(0, 4.94, 0.4)], [0.03, 0.055, 0.04], 5, {}); [-0.1, 0.1].forEach(function (s) { M.chain(m.smooth, [p(s * 0.3, 4.93, 0.4), p(s * 2.1, 4.84, 0.38)], [0.045, 0.02], 5, {}); }); M.chain(m.ash, [p(0, 4.8, 0.36), p(0, 4.62, 0.44), p(0, 4.38, 0.33)], [[0.1, 0.05], [0.18, 0.08], [0.22, 0.03]], 7, { axis: PF.u }); K.slab(M, m.smooth, PF, AC - 0.42, AC + 0.42, 5.6, 5.7, 0, 0.44); })();
function doorsTex(night) { return paint(256, 256, function (x, w, h) {
var U = 64, Y = function (y) { return h - y * 256 / 4.42; }, q; R(x, '#141517', 0, 0, w, h); x.save(); x.beginPath(); x.arc(128, Y(AY), 126, 0, 7); x.fill();
x.fillStyle = night ? '#4a2c18' : '#27313a'; x.beginPath(); x.arc(128, Y(2.98), 104, PI, 0); x.fill(); x.fillStyle = '#141517'; x.beginPath(); x.arc(128, Y(2.98), 74, PI, 0); x.fill(); x.fillStyle = night ? '#6d4a2a' : '#3a4440'; x.beginPath(); x.arc(128, Y(2.98), 66, PI, 0); x.fill();
x.lineWidth = 5; x.strokeStyle = '#141517'; [0.7, 1.15, 1.99, 2.44].forEach(function (a) { x.beginPath(); x.moveTo(128 - Math.cos(a) * 70, Y(2.98) - Math.sin(a) * 70); x.lineTo(128 - Math.cos(a) * 130, Y(2.98) - Math.sin(a) * 130); x.stroke(); }); x.lineWidth = 1; x.strokeStyle = night ? '#c79a5a' : '#8d978c'; for (q = 0; q < 13; q++) { var a = q / 12 * PI; x.beginPath(); x.moveTo(128 - Math.cos(a) * 24, Y(2.98) - Math.sin(a) * 24); x.lineTo(128 - Math.cos(a) * 66, Y(2.98) - Math.sin(a) * 66); x.stroke(); } [40, 53].forEach(function (rr) { x.beginPath(); x.arc(128, Y(2.98), rr, PI, 0); x.stroke(); });
for (q = 0; q < 7; q++) { a = (q + 0.6) / 7.2 * PI; x.fillStyle = night ? '#5fc3c9' : '#5aa3ad'; x.beginPath(); x.moveTo(128 - Math.cos(a - 0.12) * 26, Y(2.98) - Math.sin(a - 0.12) * 26); x.lineTo(128 - Math.cos(a - 0.15) * 44, Y(2.98) - Math.sin(a - 0.15) * 44); x.lineTo(128 - Math.cos(a + 0.15) * 44, Y(2.98) - Math.sin(a + 0.15) * 44); x.lineTo(128 - Math.cos(a + 0.12) * 26, Y(2.98) - Math.sin(a + 0.12) * 26); x.fill(); } x.fillStyle = '#f0ede2'; x.font = 'bold 14px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('726-728', 128, Y(2.98) - 9, 48);
R(x, '#26282b', 0, Y(3.0), w, 5); R(x, '#1a1b1e', 0, Y(2.94), w, 34); [[10, 46], [62, 46], [150, 46], [202, 44]].forEach(function (b) { [0, 1].forEach(function (j) { R(x, '#2e3034', b[0], Y(2.88) + j * 15, b[1], 12); R(x, '#17181a', b[0] + 2, Y(2.88) + j * 15 + 2, b[1] - 3, 9); }); }); [15, 11, 6].forEach(function (rr, j) { x.fillStyle = ['#303338', '#191a1d', '#3a3d42'][j]; x.beginPath(); x.arc(128, Y(2.6), rr, 0, 7); x.fill(); });
R(x, '#222428', 0, Y(2.34), w, 6); [[6, 54], [64, 56], [138, 56], [198, 54]].forEach(function (b, j) { R(x, '#090a0b', b[0] - 3, Y(2.26), b[1] + 6, 256); R(x, night ? '#5a3620' : '#1c2125', b[0], Y(2.2), b[1], 112); if (night) { R(x, '#a8713c', b[0] + 6, Y(2.1), b[1] - 14, 34); R(x, '#e2b06a', b[0] + 14 + (j % 2) * 14, Y(2.0), 8, 9); R(x, '#38241a', b[0] + 3, Y(1.1), b[1] - 6, 50); } else { R(x, '#46545f', b[0] + 3, Y(2.16), 10, 90); R(x, '#2f3b44', b[0] + 18, Y(2.16), 20, 60); } R(x, '#e8e4d6', b[0] + b[1] / 2 - 15, Y(1.75), 30, 9); R(x, '#0b0b0c', b[0] + b[1] / 2 - 14, Y(1.75) + 1, 28, 7); x.fillStyle = '#f2efe4'; x.font = 'bold 6px Arial'; x.fillText('THALIA HALL', b[0] + b[1] / 2, Y(1.75) + 5, 25); });
R(x, '#6e7276', 122, Y(2.26), 13, 256); R(x, '#4c5054', 122, Y(1.0), 13, 3); [[60, 1], [194, 1]].forEach(function (b) { [-6, 3].forEach(function (o) { R(x, '#d0a14e', b[0] + o, Y(1.28), 3, 20); }); }); x.restore(); }); }
m.doors = { t: doorsTex(LIT), lit: LIT, c: LIT ? [0.95, 0.9, 0.82] : [1.5, 1.5, 1.5] }; M.quad(m.doors, PF.at(AC - 2.0, 0, -0.72), PF.at(AC + 2.0, 0, -0.72), PF.at(AC + 2.0, 4.42, -0.72), PF.at(AC - 2.0, 4.42, -0.72), { n: PF.n, sub: 1 });
var BA = 1.8, BE = 1.2, BY = 9.15; over(m.rock, PF, AC, BA + 0.42, BY, 11.1, { n: 16, e: BE + 0.42, dp: 0.02 }); K.wall(M, m.rock, PF, P0, P1, 6.54, BY, [[AC - 1.45, AC + 1.45, 6.74, 7.18], [AC - BA, AC + BA, 8.3, BY]], {}); [[P0, AC - BA - 0.42], [AC + BA + 0.42, P1]].forEach(function (e) { K.wall(M, m.rock, PF, e[0], e[1], BY, 11.1, [], {}); });
M.quad(m.dark, PF.at(AC - 1.45, 6.74, -0.3), PF.at(AC + 1.45, 6.74, -0.3), PF.at(AC + 1.45, 7.18, -0.3), PF.at(AC - 1.45, 7.18, -0.3), { n: PF.n }); [-1.38, -0.46, 0.46, 1.38].forEach(function (s) { var p = PF.at(AC + s, 0, -0.06); M.chain(m.smooth, [[p[0], 6.72, p[2]], [p[0], 7.02, p[2]]], [0.1, 0.1], 8, {}); K.slab(M, m.carve, PF, AC + s - 0.15, AC + s + 0.15, 7.02, 7.2, -0.2, 0.08); });
(function () { var N = 14, j; for (j = 0; j < N; j++) { var a = -2.05 + j * 4.1 / N, b = -2.05 + (j + 1) * 4.1 / N, D = function (s) { return 0.62 * Math.sqrt(Math.max(0, 1 - s * s / 4.4)); }, n = [0.97, -0.2, 0]; [[7.6, 0.25, 7.82, 0.6], [7.82, 0.62, 8.0, 0.74], [8.0, 0.86, 8.2, 1.0], [8.2, 1.1, 8.34, 1.1]].forEach(function (q, z) { M.quad(m.smooth, PF.at(AC + a, q[0], D(a) * q[1]), PF.at(AC + b, q[0], D(b) * q[1]), PF.at(AC + b, q[2], D(b) * q[3]), PF.at(AC + a, q[2], D(a) * q[3]), { n: z > 2 ? PF.n : n, sub: 1 }); }); M.quad(env.snow ? m.lump : m.smooth, PF.at(AC + a, 8.34, D(a) * 1.1), PF.at(AC + b, 8.34, D(b) * 1.1), PF.at(AC + b, 8.34, -0.3), PF.at(AC + a, 8.34, -0.3), { n: [0, 1, 0] }); } })();
band(m.wedge, PF, AC, BA, BA + 0.44, BE, BE + 0.44, BY, 0.07, 18, 0.07); (function () { var N = 14, j, d = -0.4, gl = { t: paint(64, 32, function (x, w, h) { R(x, LIT ? '#141a26' : '#2c3640', 0, 0, w, h); R(x, LIT ? '#1d2636' : '#66788a', 0, 0, w, 8); R(x, LIT ? '#1a2130' : '#43505c', 0, 8, w, 5); if (!LIT) { R(x, '#cfd6da', 0, 0, 14, 18); R(x, '#cfd6da', 50, 0, 14, 18); } }) }, X = function (a) { return AC - Math.cos(a) * BA; }, Y = function (a) { return BY + Math.sin(a) * BE; }; for (j = 0; j < N; j++) { var a = j / N * PI, b = (j + 1) / N * PI; M.quad(gl, PF.at(X(a), 8.3, d), PF.at(X(b), 8.3, d), PF.at(X(b), Y(b), d), PF.at(X(a), Y(a), d), { n: PF.n, uv: [j * 64 / N, 0, j * 64 / N + 64 / N, 32], sub: 3 }); M.quad(m.smooth, PF.at(X(a), Y(a), 0.05), PF.at(X(b), Y(b), 0.05), PF.at(X(b), Y(b), d), PF.at(X(a), Y(a), d), { n: [0, -1, 0], sub: 2 }); } band(m.wht, PF, AC, BA - 0.1, BA, BE - 0.1, BE, BY, d + 0.04, 14); [-0.62, 0.62, -1.24, 1.24].forEach(function (s) { K.slab(M, m.wht, PF, AC + s - 0.035, AC + s + 0.035, 8.3, BY + BE * Math.sqrt(1 - s * s / BA / BA) - 0.05, d, d + 0.05); }); K.slab(M, m.wht, PF, AC - BA, AC + BA, BY - 0.04, BY + 0.03, d, d + 0.05); K.slab(M, m.wht, PF, AC - 0.45, AC + 0.45, 8.3, 10.0, d, d + 0.03); [AC - BA, AC + BA].forEach(function (s, q) { M.quad(m.smooth, PF.at(s, 8.3, 0), PF.at(s, 8.3, d), PF.at(s, BY, d), PF.at(s, BY, 0), { n: [0, 0, q ? 1 : -1] }); }); })();
var T3 = [AC - 1.42, AC, AC + 1.42].map(function (c) { round(PF, c, 0.41, 12.25, 13.45, { hood: 0.2, fr: m.wht }); over(m.ash, PF, c, 0.41, 13.45, 14.1, { n: 8 }); return [c - 0.41, c + 0.41, 12.25, 14.1]; }); K.wall(M, m.ash, PF, P0, P1, 11.1, 14.9, T3, {}); course(PF, P0, P1, 11.06, 11.2, 0.1); K.slab(M, m.dent, PF, P0 + 0.4, P1 - 0.4, 11.86, 12.06, 0, 0.1, { tpm: 44 }); course(PF, P0 + 0.4, P1 - 0.4, 12.06, 12.18, 0.14);
[P0 + 0.16, P1 - 0.16].forEach(function (s) { var p = PF.at(s, 0, 0.02); M.lathe(m.carve, p[0], p[2], [[0.05, 10.2], [0.18, 10.45], [0.29, 10.85]], 10, { rep: 2 }); M.lathe(m.smooth, p[0], p[2], [[0.3, 10.85], [0.3, 11.02], [0.24, 11.08], [0.24, 14.7], [0.32, 14.86]], 12, { rep: 2 }); var q = PF.at(s, 0, 0.1); M.lathe(m.flute, q[0], q[2], [[0.3, 15.7], [0.3, 16.5]], 12, { rep: 3 }); M.lathe(m.smooth, q[0], q[2], [[0.3, 16.48], [0.4, 16.56], [0.4, 16.68], [0.28, 16.74], [0.2, 16.9], [0.02, 17.0]], 12, {}); });
K.slab(M, m.dent, PF, P0 - 0.05, P1 + 0.05, 14.86, 15.12, -1, 0.16, { tpm: 44 }); course(PF, P0 - 0.15, P1 + 0.15, 15.12, 15.28, 0.32); K.slab(M, m.smooth, PF, P0 - 0.3, P1 + 0.3, 15.28, 15.56, -4.8, 0.52, { snow: true }); K.slab(M, m.ash, PF, P0, P1, 11.3, 15.2, -5, -0.6, { sub: 2 });
(function () { var a = AC - 1.95, b = AC + 1.95, y = 15.62, yp = 17.75, n = PF.n, d = 0.18; M.quad(m.smooth, PF.at(P0 + 0.4, 15.56, 0.1), PF.at(P1 - 0.4, 15.56, 0.1), PF.at(P1 - 0.4, 16.2, 0.1), PF.at(P0 + 0.4, 16.2, 0.1), { n: n, sub: 1 }); [-2.72, -2.4, 2.4, 2.72].forEach(function (s) { K.slab(M, m.dkst, PF, AC + s - 0.1, AC + s + 0.1, 15.68, 16.05, 0.08, 0.115); }); K.slab(M, m.smooth, PF, P0 + 0.4, P1 - 0.4, 16.16, 16.28, 0, 0.2, { snow: true }); M.tri(m.ash, PF.at(a, y, d), PF.at(b, y, d), PF.at(AC, yp, d), n, n, n, [0, 86], [156, 86], [78, 0]); [[a - 0.1, 1], [b + 0.1, 1]].forEach(function (e) { M.chain(m.smooth, [PF.at(e[0], y + 0.06, 0.2), PF.at(AC, yp + 0.14, 0.2)], [[0.14, 0.2], [0.14, 0.2]], 4, { axis: [0, 1, 0], sq: 1, cap: true }); }); var c = PF.at(AC, 16.5, d + 0.01), rg = function (ra, mt, o) { for (var j = 0; j < 14; j++) { var p = j / 14 * 6.2832, q = (j + 1) / 14 * 6.2832; M.tri(mt, PF.at(AC, 16.5, d + o), PF.at(AC + Math.cos(p) * ra, 16.5 + Math.sin(p) * ra, d + o), PF.at(AC + Math.cos(q) * ra, 16.5 + Math.sin(q) * ra, d + o), n, n, n, [8, 8], [1, 1], [9, 1]); } }; rg(0.44, m.smooth, 0.012); rg(0.33, m.dark, 0.024); var f = PF.at(AC, 0, 0.2); M.lathe(m.smooth, f[0], f[2], [[0.12, 17.8], [0.08, 18.0], [0.16, 18.1], [0.02, 18.3]], 8, {}); })();
(function () { var a = P0 + 0.45, b = P1 - 0.45, d0 = -0.35, d1 = -5.4, Y = [[15.5, 0], [16.5, 0.06], [17.4, 0.3], [18.1, 0.72], [18.6, 1.3], [18.85, 1.85]], j; for (j = 0; j < Y.length - 1; j++) { var p = Y[j], q = Y[j + 1], up = (q[1] - p[1]) / (q[0] - p[0]), V = 34, u0 = [p[0] * V * 1.4, q[0] * V * 1.4], C = function (s, d, e) { return [s ? b - e : a + e, d ? d1 + e : d0 - e]; }; [[0, 0, 1, 0, PF.n], [1, 0, 1, 1, PF.u], [1, 1, 0, 1, [-PF.n[0], 0, -PF.n[2]]], [0, 1, 0, 0, [-PF.u[0], 0, -PF.u[2]]]].forEach(function (g) { var A0 = C(g[0], g[1], p[1]), A1 = C(g[2], g[3], p[1]), B1b = C(g[2], g[3], q[1]), B0b = C(g[0], g[1], q[1]), l = 5.4 * V; M.quad(m.gold, PF.at(A0[0], p[0], A0[1]), PF.at(A1[0], p[0], A1[1]), PF.at(B1b[0], q[0], B1b[1]), PF.at(B0b[0], q[0], B0b[1]), { n: [g[4][0] * 0.8, 0.3 + up * 0.6, g[4][2] * 0.8], uv: [p[1] * V, -u0[1], l - p[1] * V, -u0[0]], sub: 1.2 }); }); } K.slab(M, m.gold, PF, a + 1.85, b - 1.85, 18.8, 18.95, d1 + 1.85, d0 - 1.85); var c = PF.at((a + b) / 2, 0, (d0 + d1) / 2); M.lathe(m.gold, c[0], c[2], [[0.5, 18.9], [0.34, 19.15], [0.05, 19.7]], 8, {}); })();
var HE = single(AF, 25.15, WF).concat(single(AF, 27.1, WF)); K.wall(M, m.rock, AF, P1, S1, 4.72, 11.1, HE, {}); K.wall(M, m.rock, AF, P1, S1, 0, 4.3, [[24.62, 29.1, 0, 4.14]], {}); bands(AF, P1, S1); eave(AF, P1, S1 - 0.5); mansard(AF, P1, S1 - 0.5); dormer(AF, 27.0, 1.5, 11.66, 13.2, 13.95);
GH.push(shopGlass(AF, 24.62, 29.1, 0.0, 3.72, 5, { bar: 2.5 })); K.slab(M, m.iron, AF, 24.55, 29.17, 3.72, 4.14, -0.1, 0.05); m.curtain = { t: paint(64, 32, function (x, w, h) { for (var a = 0; a < w; a++) R(x, sh('#5b6245', 0.62 + 0.4 * Math.abs(Math.sin(a * 0.42)) + r() * 0.1), a, 0, 1, h); }), lit: LIT, c: LIT ? [0.62, 0.52, 0.38] : [0.6, 0.6, 0.6] }; [[24.75, 25.4], [25.62, 26.3], [27.45, 28.15], [28.35, 28.98]].forEach(function (q) { M.quad(m.curtain, AF.at(q[0], 0.12, -0.15), AF.at(q[1], 0.12, -0.15), AF.at(q[1], 2.42, -0.15), AF.at(q[0], 2.42, -0.15), { n: AF.n }); });
m.shoe = { t: paint(32, 32, function (x) { x.lineWidth = 2.4; x.strokeStyle = '#f4f1e8'; x.beginPath(); x.moveTo(9, 28); x.quadraticCurveTo(2, 4, 16, 3); x.quadraticCurveTo(30, 4, 23, 28); x.stroke(); x.strokeStyle = '#e0453a'; x.beginPath(); x.moveTo(13, 20); x.lineTo(13, 11); x.lineTo(20, 10); x.lineTo(20, 19); x.stroke(); R(x, '#e0453a', 10, 19, 4, 3); R(x, '#e0453a', 17, 18, 4, 3); }), lit: LIT, mode: 1, a: 1 }; sign(m.shoe, AF, 26.45, 27.25, 2.68, 3.58, -0.1); if (LIT) { var gs = AF.at(26.85, 3.1, 0.1); GLO.push([gs[0], 3.1, gs[2], 0.8, [255, 190, 170], 0.22]); }
[29.34, 29.56, 29.78].forEach(function (s) { var p = AF.at(s, 0, 0.0); M.chain(m.smooth, [[p[0], 1.2, p[2]], [p[0], 2.1, p[2]]], [0.1, 0.1], 7, {}); }); K.slab(M, m.carve, AF, 29.2, 29.94, 2.1, 2.38, 0, 0.12, { tpm: 44 }); course(AF, 29.16, 29.98, 1.04, 1.18, 0.14); course(AF, 29.16, 29.98, 2.38, 2.5, 0.16);
var SF2 = K.face(CX, CZ - S1, -1, 0, 0, -1), side = K.brick('#a08a6c', '#7d6c55', 0.18); K.wall(M, side, SF2, 0.3, 27, 0, 12.6, [], { sub: 2.5 }); K.slab(M, m.rock, AF, S1 - 0.5, S1, 11.1, 14.0, -1.4, 0.04); K.slab(M, m.smooth, AF, S1 - 0.56, S1 + 0.06, 14.0, 14.2, -2.4, 0.1, { snow: true }); K.slab(M, m.rock, AF, S1 - 0.5, S1, 11.1, 14.6, -9, -1.4, { sub: 2 });
var LE = 31, Q0 = 26.4, HQ = triple(EF, 10.0, 2.4, {}).concat(triple(EF, 16.6, 2.4, {}), triple(EF, 23.0, 2.3, {}));
[14.0, 20.4].forEach(function (s) { [0, 0.72].forEach(function (o) { HQ.push(sashes(EF, s + o, s + o + 0.56, 4.98, 6.55, { t: 0.42 })); HQ.push(sashes(EF, s + o, s + o + 0.56, 8.4, 9.85, { t: 0.36 })); }); K.slab(M, m.smooth, EF, s - 0.2, s + 1.48, 7.86, 8.1, 0, 0.22, { snow: true }); K.slab(M, m.carve, EF, s - 0.05, s + 1.33, 10.4, 10.9, 0, 0.08, { tpm: 44 }); });
K.wall(M, m.rock, EF, B2, LE, 4.72, 11.1, HQ.concat([27.1, 28.3, 29.5].map(function (s) { return sashes(EF, s, s + 0.7, 4.98, 6.55, { t: 0.42 }); }), [27.4, 29.2].map(function (s) { return sashes(EF, s, s + 0.8, 8.4, 9.85, { t: 0.36 }); })), {});
eave(EF, B2, Q0); mansard(EF, B2, Q0); dormer(EF, 14.65, 2.1, 11.4, 13.5, 15.6, { two: true, fin: true, d: 0.14 }); dormer(EF, 21.05, 2.1, 11.4, 13.5, 15.6, { two: true, fin: true, d: 0.14 }); [11.2, 12.6, 17.2, 18.6, 23.4, 24.8].forEach(function (s) { M.quad(K.pane(UPLIT), EF.at(s, 12.2, -0.24), EF.at(s + 0.62, 12.2, -0.24), EF.at(s + 0.62, 13.5, -0.88), EF.at(s, 13.5, -0.88), { n: [0, 0.43, 0.9] }); });
var HZ = [27.6, 28.7, 29.8].map(function (c) { round(EF, c, 0.32, 11.9, 12.85, { hood: 0.16 }); over(m.ash, EF, c, 0.32, 12.85, 13.3, { n: 8 }); return [c - 0.32, c + 0.32, 11.9, 13.3]; }); K.wall(M, m.ash, EF, Q0, LE, 11.1, 14.0, HZ, {}); course(EF, Q0, LE, 11.05, 11.25, 0.14); K.slab(M, m.dent, EF, Q0, LE, 14.0, 14.24, -0.1, 0.14, { tpm: 44 }); course(EF, Q0 - 0.1, LE + 0.1, 14.24, 14.5, 0.4, { snow: true }); K.wall(M, m.ash, K.face(CX - Q0, CZ, 0, -1, 1, 0), 0, 5, 11.4, 14.2, [], { sub: 2 });
(function () { var x0 = CX - LE, x1 = CX - Q0, z1 = CZ - 0.2, z0 = CZ - 5, a = [(x0 + x1) / 2, 17.2, (z0 + z1) / 2]; [[[x0, z1], [x1, z1], [0, 0.7, 0.7]], [[x1, z1], [x1, z0], [0.7, 0.7, 0]], [[x1, z0], [x0, z0], [0, 0.7, -0.7]], [[x0, z0], [x0, z1], [-0.7, 0.7, 0]]].forEach(function (q) { M.tri(m.slate, [q[0][0], 14.4, q[0][1]], [q[1][0], 14.4, q[1][1]], a, q[2], q[2], q[2], [0, 128], [180, 128], [90, 0]); }); })();
var EH = [], shops = [[3.05, 7.6, 2], [10.1, 13.4, 2], [15.95, 19.3, 2], [21.8, 25.0, 2], [27.2, 30.5, 2]]; shops.forEach(function (s, q) { EH.push([s[0] - 0.05, s[1] + 0.05, 0, 4.2]); shopGlass(EF, s[0], s[1], 0.5, 3.86, s[2], { bar: 3.2, warm: q < 1 }); K.slab(M, m.dkst, EF, s[0] - 0.05, s[1] + 0.05, 0, 0.5, -0.1, 0.06); K.slab(M, m.blk, EF, s[0] - 0.05, s[1] + 0.05, 3.86, 4.2, -0.1, 0.1, { snow: true }); });
[8.95, 14.7, 20.55, 26.1].forEach(function (c) { over(m.rock, EF, c, 0.62, 2.5, 3.4, { dp: 0.5 }); EH.push([c - 0.62, c + 0.62, 0, 3.4]); M.quad(m.blk, EF.at(c - 0.62, 0, -0.45), EF.at(c + 0.62, 0, -0.45), EF.at(c + 0.62, 3.2, -0.45), EF.at(c - 0.62, 3.2, -0.45), { n: EF.n }); [-1, 1].forEach(function (e) { M.quad(m.dkst, EF.at(c + e * 0.62, 0, 0), EF.at(c + e * 0.62, 0, -0.45), EF.at(c + e * 0.62, 2.5, -0.45), EF.at(c + e * 0.62, 2.5, 0), { n: [e, 0, 0] }); }); band(m.wedge, EF, c, 0.62, 0.95, 0.62, 0.95, 2.5, 0.05, 12, 0.05); K.window(M, shift(EF, -0.42), c - 0.36, c + 0.36, 0.9, 2.2, { frame: m.sash, p: 0.3, depth: 0.02 }); });
K.wall(M, m.rock, EF, 2.9, LE, 0, 4.24, EH, {}); [7.85, 9.85, 13.6, 15.75, 19.5, 21.6, 25.2, 27.0].forEach(function (s) { K.slab(M, m.flute, EF, s - 0.16, s + 0.16, 1.4, 2.3, 0, 0.09, { tpm: 42 }); K.slab(M, m.carve, EF, s - 0.2, s + 0.2, 2.3, 2.58, 0, 0.13, { tpm: 44 }); K.slab(M, m.smooth, EF, s - 0.22, s + 0.22, 1.28, 1.4, 0, 0.14); });
sign(lettering(256, 32, function (x, w, h) { x.font = 'bold 21px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#cfe0c0'; x.fillText('MICHELADA', 64, 17, 112); x.fillStyle = '#e8d8c8'; x.fillText('CERVEZA', 192, 17, 92); }, true), EF, 3.1, 7.55, 3.26, 3.74, -0.1); sign(lettering(64, 16, function (x) { x.font = 'bold 13px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ecebe2'; x.fillText('MARISCOS', 32, 9, 60); }, true), EF, 5.55, 7.1, 1.7, 2.1, -0.1);
var SUN = [0.52, 0.76, -0.38]; m.cast = { mode: 1, a: 0.42, lit: true, t: E.solid('#4a3a2c'), two: true };
function bar(F, a, b, w) {                                                                          // a, b: [s, y, d]
var ds = b[0] - a[0], dy = b[1] - a[1], dd = b[2] - a[2], l = Math.hypot(ds, dy); w = w || 0.055;
if (l > 0.03) { var nx = -dy / l * w / 2, ny = ds / l * w / 2; M.quad(m.esc, F.at(a[0] - nx, a[1] - ny, a[2]), F.at(b[0] - nx, b[1] - ny, b[2]), F.at(b[0] + nx, b[1] + ny, b[2]), F.at(a[0] + nx, a[1] + ny, a[2]), { n: F.n, sub: 3 }); }
if (Math.abs(dd) > 0.03) M.quad(m.esc, F.at(a[0], a[1] - w / 2, a[2]), F.at(b[0], b[1] - w / 2, b[2]), F.at(b[0], b[1] + w / 2, b[2]), F.at(a[0], a[1] + w / 2, a[2]), { n: F.u, sub: 3 });
if (SUNNY) if (!F.mir) { var S = function (p) { return [p[0] - p[2] * 0.38 / 0.52, p[1] - p[2] * 0.76 / 0.52]; }, p = S(a), q = S(b), e0 = q[0] - p[0], e1 = q[1] - p[1], z = Math.hypot(e0, e1); if (z > 0.05) if (Math.min(p[1], q[1]) > 0) { var mx = -e1 / z * w / 2, my = e0 / z * w / 2, g = 0.035; M.quad(m.cast, F.at(p[0] - mx, p[1] - my, g), F.at(q[0] - mx, q[1] - my, g), F.at(q[0] + mx, q[1] + my, g), F.at(p[0] + mx, p[1] + my, g), { n: F.n, sub: 4 }); } }
}
function iron(w, h, f) { var c = paint(w, h, function (x) { x.fillStyle = '#1a1c1f'; f(x, w, h); }), s = paint(w, h, function (x) { x.fillStyle = '#4a3a2c'; f(x, w, h); }); return { m: { t: c, mode: 1, a: 1, two: true, fine: true }, s: { t: s, mode: 1, a: 0.45, two: true, lit: true, fine: true } }; }
var RAIL = iron(64, 64, function (x, w, h) { [0, 32].forEach(function (a) { x.fillRect(a, 0, 5, h); }); [10, 21, 42, 53].forEach(function (a) { x.fillRect(a, 0, 3, h); }); x.fillRect(0, 0, w, 7); x.fillRect(0, 29, w, 4); x.fillRect(0, 54, w, 10); }), RUN = iron(64, 64, function (x, w, h) { x.fillRect(0, 0, w, 6); x.fillRect(0, 24, w, 4); x.fillRect(0, 49, w, 11); x.fillRect(0, 0, 5, h); x.fillRect(32, 0, 4, h); x.fillRect(16, 0, 2, h); x.fillRect(48, 0, 2, h); for (var a = 0; a < 4; a++) x.fillRect(a * 16 + 2, 46, 11, 4); });
m.grate = { two: true, mode: 1, a: 1, t: paint(32, 32, function (x) { for (var a = 0; a < 32; a += 4) R(x, '#1d1f22', a, 0, 2, 32); R(x, '#1d1f22', 0, 0, 32, 3); R(x, '#1d1f22', 0, 29, 32, 3); }) };
function sheet(F, I, a, b, h0, h1, len) {                                                            // a, b: [s, y, d], the panel stands from y + h0 to y + h1 over the line between them
var o = { n: F.n, uv: [0, 0, len * 48, 64], sub: 1.6 }, P = [[a[0], a[1] + h0, a[2]], [b[0], b[1] + h0, b[2]], [b[0], b[1] + h1, b[2]], [a[0], a[1] + h1, a[2]]]; if (Math.abs(a[0] - b[0]) < 0.01) o.n = F.u; var q = P.map(function (p) { return F.at(p[0], p[1], p[2]); }); M.quad(I.m, q[0], q[1], q[2], q[3], o);
if (SUNNY) if (!F.mir) { q = P.map(function (p) { return F.at(p[0] - p[2] * 0.38 / 0.52, p[1] - p[2] * 0.76 / 0.52, 0.05); }); if (Math.min(q[0][1], q[1][1]) > 0) M.quad(I.s, q[0], q[1], q[2], q[3], { n: F.n, uv: o.uv, sub: 3 }); }
}
function landing(F, a, b, y, d, o) {
o = o || {}; var D0 = o.d0 || 0.08, s, n = Math.max(1, Math.round((b - a) / 1.2)), j; M.quad(m.grate, F.at(a, y, D0), F.at(b, y, D0), F.at(b, y, d), F.at(a, y, d), { n: [0, 1, 0], uv: [0, 0, (b - a) * 40, 32], sub: 2 }); if (env.snow) M.quad(m.snow, F.at(a, y + 0.03, D0), F.at(b, y + 0.03, D0), F.at(b, y + 0.03, d - 0.05), F.at(a, y + 0.03, d - 0.05), { n: [0, 1, 0], sub: 2 });
sheet(F, RAIL, [a, y, d], [b, y, d], -0.06, 1.0, b - a); [a, b].forEach(function (e, q) { sheet(F, RAIL, [e, y, D0], [e, y, d], -0.06, 1.0, d - D0); }); bar(F, [a, y, d], [b, y, d], 0.11);
for (j = 0; j < n + 1; j++) { s = a + (b - a) * j / n; M.quad(m.esc, F.at(s - 0.03, y - 0.85, D0), F.at(s + 0.03, y - 0.85, D0), F.at(s + 0.03, y, d), F.at(s - 0.03, y, d), { n: [0.5, -0.8, 0] }); M.quad(m.esc, F.at(s, y - 0.9, D0), F.at(s, y - 0.06, d), F.at(s, y + 0.02, d), F.at(s, y - 0.78, D0), { n: F.u }); }
}
function stair(F, a, y0, b, y1, d0, d1) {
var l = b - a, h = y1 - y0, len = Math.hypot(l, h), n = Math.max(3, Math.round(h / 0.27)), j; sheet(F, RUN, [a, y0, d1], [b, y1, d1], -0.16, 0.98, len); sheet(F, RUN, [a, y0, d0], [b, y1, d0], -0.16, 0.98, len); [d0, d1].forEach(function (d) { bar(F, [a, y0, d], [b, y1, d], 0.1); });
m.tread = m.tread || { t: E.solid('#1d1f22'), two: true, mode: 1, a: 0.85 }; for (j = 0; j < n + 1; j++) { var s = a + l * j / n, y = y0 + h * j / n; M.quad(m.tread, F.at(s - 0.12, y, d0), F.at(s + 0.12, y, d0), F.at(s + 0.12, y, d1), F.at(s - 0.12, y, d1), { n: [0, 1, 0], sub: 2 }); if (env.snow) if (j % 2) M.quad(m.lump, F.at(s - 0.11, y + 0.03, d0 + 0.04), F.at(s + 0.11, y + 0.03, d0 + 0.04), F.at(s + 0.11, y + 0.03, d1 - 0.04), F.at(s - 0.11, y + 0.03, d1 - 0.04), { n: [0, 1, 0], sub: 2 }); }
}
var LAD = iron(32, 32, function (x, w, h) { x.fillRect(0, 0, 5, h); x.fillRect(27, 0, 5, h); x.fillRect(0, 4, w, 4); x.fillRect(0, 20, w, 4); });
function ladder(F, s, y0, y1, d) { M.quad(LAD.m, F.at(s, y0, d), F.at(s + 0.45, y0, d), F.at(s + 0.45, y1, d), F.at(s, y1, d), { n: F.n, uv: [0, 0, 32, (y1 - y0) * 54], sub: 2 }); if (SUNNY) if (!F.mir) M.quad(LAD.s, F.at(s - d * 0.73, y0 - d * 1.46, 0.05), F.at(s + 0.45 - d * 0.73, y0 - d * 1.46, 0.05), F.at(s + 0.45 - d * 0.73, y1 - d * 1.46, 0.05), F.at(s - d * 0.73, y1 - d * 1.46, 0.05), { n: F.n, uv: [0, 0, 32, (y1 - y0) * 54], sub: 2 }); }
landing(AF, 7.45, 9.9, 11.7, 1.05, { open: '' }); stair(AF, 7.9, 11.7, 9.7, 8.3, 0.55, 1.0); landing(AF, 8.6, 10.9, 8.3, 1.05); stair(AF, 10.3, 8.3, 8.2, 4.92, 0.2, 0.62); landing(AF, 7.3, 9.9, 4.92, 1.05); ladder(AF, 9.4, 11.7, 15.4, 0.3);
function drop(F, a, ya, b, yb, d0, d1) { [d0, d1].forEach(function (d) { sheet(F, RUN, [a, ya, d], [b, yb, d], -0.14, 0.76, Math.abs(b - a)); bar(F, [a, ya, d], [b, yb, d], 0.15); }); M.quad(m.grate, F.at(a, ya, d0), F.at(b, yb, d0), F.at(b, yb, d1), F.at(a, ya, d1), { n: [0, 1, 0], uv: [0, 0, Math.abs(b - a) * 26, 32], sub: 2 }); }
drop(AF, 3.3, 3.95, 9.2, 4.55, 1.05, 1.5); K.slab(M, m.blk, AF, 9.1, 10.6, 4.46, 4.64, 1.2, 1.36); M.chain(m.blk, [AF.at(10.2, 4.4, 1.28), AF.at(10.2, 4.0, 1.28)], [0.17, 0.17], 9, { cap: true });
drop(AF, 9.6, 3.35, 13.6, 3.55, 1.3, 1.75); landing(AF, 11.9, 15.2, 4.92, 1.2); stair(AF, 11.0, 3.5, 12.2, 4.92, 0.7, 1.15); stair(AF, 15.1, 4.92, 19.1, 8.4, 0.75, 1.25); landing(AF, 18.95, 23.3, 8.4, 1.45, { d0: 0.35 }); stair(AF, 23.2, 8.4, 26.4, 11.85, 0.75, 1.25); landing(AF, 26.3, 28.7, 11.85, 1.25);
landing(AF, 27.6, 29.7, 4.92, 0.85); ladder(AF, 28.75, 3.0, 10.4, 0.45);
landing(EF, 13.7, 16.4, 4.92, 0.9); landing(EF, 13.7, 16.4, 8.32, 0.9); landing(EF, 13.9, 15.4, 11.9, 0.8); ladder(EF, 16.7, 4.9, 14.6, 0.4);
var ZS = -2.2, ZN = 10.2, CN = 13.5, AW = 4.5, BL = 7.8, NE = 62, SE = -74;
K.road(M, -74, 74, ZS, ZN); K.road(M, -AW, AW, SE, ZS); K.road(M, -AW, AW, ZN, NE, 2.4);
[[-74, -AW, CZ, ZS], [AW, 74, CZ, ZS], [-74, -AW, ZN, CN], [AW, 74, ZN, CN], [-BL, -AW, SE, CZ], [AW, BL, SE, CZ], [-BL, -AW, CN, NE], [AW, BL, CN, NE]].forEach(function (q, n) { K.pave(M, q[0], q[1], q[2], q[3], n > 1 ? 1.1 : 0.9); });
M.quad(m.walk, [CX - 32, -0.002, CZ - 33], [CX, -0.002, CZ - 33], [CX, -0.002, CZ - 30], [CX - 32, -0.002, CZ - 30], { n: [0, 1, 0], uv: [0, 0, 1280, 120], sub: 4 }); K.pave(M, CX - 30, CX, CZ - 38, CZ - 30, 4);
K.curb(M, 'z+', -74, -AW, ZS); K.curb(M, 'z+', AW, 74, ZS); K.curb(M, 'z-', -74, -AW, ZN); K.curb(M, 'z-', AW, 74, ZN); K.curb(M, 'x+', SE, ZS, -AW); K.curb(M, 'x-', SE, ZS, AW); K.curb(M, 'x+', ZN, NE, -AW); K.curb(M, 'x-', ZN, NE, AW);
[[-74, -8.6], [8.6, 74]].forEach(function (q) { for (var a = q[0]; a < q[1] - 0.1; a += 5) K.flatQ(M, m.line, a, Math.min(q[1], a + 5), 3.85, 4.15, K.ROAD + 0.005, { sub: 2.5 }); });
K.cross(M, 'z', ZS + 0.3, ZN - 0.2, -7.3, -4.9); K.cross(M, 'z', ZS + 0.3, ZN - 0.2, 4.9, 7.3); K.cross(M, 'x', -AW + 0.3, AW, -5.1, -2.7); K.cross(M, 'x', -AW + 0.3, AW, 10.7, 13.1);
K.bank(M, -40, -9, ZS + 0.32, 'x', 3); K.bank(M, 9, 40, ZS + 0.32, 'x', 11); K.bank(M, -40, -9, ZN - 0.35, 'x', 5); K.bank(M, 9, 40, ZN - 0.35, 'x', 7); K.bank(M, -44, -14, -AW + 0.35, 'z', 8); K.bank(M, -44, -8, AW - 0.35, 'z', 9); K.drift(M, -26, -12, -3.2, -2.4); K.drift(M, 10, 30, -3.3, -2.45); K.drift(M, -30, -12, 10.4, 11.2); K.drift(M, 11, 26, 10.4, 11.3); if (env.snow) [[-5.4, -4.75, -11], [-5.4, -4.75, -25], [6.9, 7.7, -30], [4.75, 5.5, -16]].forEach(function (q) { M.quad(m.snow, [q[0], 0.012, q[2]], [q[0], 0.012, q[2] - 11], [q[1], 0.012, q[2] - 11], [q[1], 0.012, q[2]], { n: [0, 1, 0], sub: 0.9 }); });
var PF5 = { p: ['111', '1.1', '111', '1..', '1..'], u: ['1.1', '1.1', '1.1', '1.1', '111'], n: ['1..1', '11.1', '1.11', '1..1', '1..1'], c: ['111', '1..', '1..', '1..', '111'], h: ['1.1', '1.1', '111', '1.1', '1.1'], o: ['111', '1.1', '1.1', '1.1', '111'], s: ['111', '1..', '111', '..1', '111'], e: ['111', '1..', '11.', '1..', '111'] };
var low = { p: ['...', '...', '110', '101', '101', '110', '100'], u: ['...', '...', '101', '101', '101', '011', '...'], n: ['...', '...', '110', '101', '101', '101', '...'], c: ['..', '..', '01', '10', '10', '01', '..'], h: ['100', '100', '110', '101', '101', '101', '...'], o: ['...', '...', '010', '101', '101', '010', '...'], s: ['..', '..', '11', '10', '01', '11', '..'], e: ['...', '...', '010', '111', '100', '011', '...'] };
function word(x, t, y, col, q) { var w = -1, a; t.split('').forEach(function (c) { w += low[c][0].length + 1; }); a = Math.round((x.canvas.width - w * q) / 2); t.split('').forEach(function (c) { low[c].forEach(function (row, j) { for (var e = 0; e < row.length; e++) if (row.charAt(e).indexOf('1') > -1) R(x, col, a + e * q, y + j * q, q, q); }); a += (low[c][0].length + 1) * q; }); }
function wayTex(left) { return { t: paint(128, 128, function (x, w, h) { R(x, '#e9e5d9', 0, 0, w, h); speck(x, w, h, '#e9e5d9', 60, r, 0.92, 1.03, 5); word(x, 'punch', 12, '#17181a', 6); word(x, 'house', 50, '#17181a', 6); x.save(); if (left) { x.translate(w, 0); x.scale(-1, 1); } R(x, '#b3272c', 26, 104, 62, 7); x.fillStyle = '#b3272c'; x.beginPath(); x.moveTo(84, 94); x.lineTo(106, 107); x.lineTo(84, 121); x.fill(); x.restore(); }) }; }
var WS = [CX + 1.4, CZ - (AC - 3.05)], WY = -0.16, wF = K.face(WS[0], WS[1], Math.sin(WY), -Math.cos(WY), Math.cos(WY), Math.sin(WY)); (function () { var a = -0.36, b = 0.36, y0 = 0.2, y1 = 0.98; K.slab(M, m.blk, wF, a - 0.04, b + 0.04, y0 - 0.04, y1 + 0.04, -0.03, 0.03); M.quad(wayTex(false), wF.at(a, y0, 0.034), wF.at(b, y0, 0.034), wF.at(b, y1, 0.034), wF.at(a, y1, 0.034), { n: wF.n, sub: 1 }); M.quad(wayTex(true), wF.at(b, y0, -0.034), wF.at(a, y0, -0.034), wF.at(a, y1, -0.034), wF.at(b, y1, -0.034), { n: [-wF.n[0], 0, -wF.n[2]], sub: 1 }); [-0.24, 0.24].forEach(function (s) { M.chain(m.blk, [wF.at(s, 0.06, 0), wF.at(s, 0.2, 0)], [0.03, 0.03], 5, {}); }); K.slab(M, m.black, wF, -0.4, 0.4, 0, 0.075, -0.24, 0.24, {}); if (env.snow) K.slab(M, m.lump, wF, a, b, y1 + 0.03, y1 + 0.065, -0.03, 0.03); })(); OCC.push([WS[0] - 0.25, WS[0] + 0.25, 0.15, 1.0, WS[1] - 0.3, WS[1] + 0.3]);
var WARMS = !env.bare, FLR = WARMS ? ['#4f7a34', '#6b9440', '#d8742e', '#e2a23a', '#b84a5e', '#7c9a52'] : ['#5b6470', '#6d6a78', '#4c5548', '#7a6a58', '#606e62']; m.plant = { two: true, t: paint(64, 32, function (x, w, h) { for (var a = 0; a < 190; a++) { var X = r() * w, Y = 6 + r() * 24; R(x, sh(pk(r, FLR), 0.75 + r() * 0.5), X, Y, 2 + r() * 3, 2 + r() * 3); } }) };
function box(F, a, b, y, d, mat, o) { o = o || {}; K.slab(M, mat, F, a, b, y, y + (o.h || 0.24), d - 0.16, d + 0.16); for (var j = 0; j < 3; j++) M.quad(m.plant, F.at(a - 0.04, y + (o.h || 0.24) - 0.12, d - 0.14 + j * 0.14), F.at(b + 0.04, y + (o.h || 0.24) - 0.12, d - 0.14 + j * 0.14), F.at(b + 0.04, y + (o.h || 0.24) + 0.3, d - 0.12 + j * 0.13), F.at(a - 0.04, y + (o.h || 0.24) + 0.3, d - 0.12 + j * 0.13), { n: [F.n[0] * 0.7, 0.7, F.n[2] * 0.7], uv: [j * 9, 0, j * 9 + (b - a) * 48, 32], sub: 1 }); if (env.snow) M.quad(m.lump, F.at(a, y + (o.h || 0.24) + 0.16, d - 0.1), F.at(b, y + (o.h || 0.24) + 0.16, d - 0.1), F.at(b, y + (o.h || 0.24) + 0.1, d + 0.12), F.at(a, y + (o.h || 0.24) + 0.1, d + 0.12), { n: [0, 1, 0] }); }
K.slab(M, m.blk, AF, 10.7, 17.6, 2.6, 2.68, 0, 0.5); for (i = 0; i < 5; i++) box(AF, 10.85 + i * 1.36, 12.05 + i * 1.36, 2.68, 0.3, m.cedar); K.slab(M, m.cedar, AF, 10.8, 15.9, 0.4, 0.47, 0.08, 0.5, { snow: true }); [10.9, 12.5, 14.1, 15.8].forEach(function (s) { K.slab(M, m.blk, AF, s - 0.04, s + 0.04, 0, 0.4, 0.12, 0.46); });
for (i = 0; i < 12; i++) { var bp = AF.at(10.8 + i * 0.6, 2.5 - Math.sin((i % 4) / 3 * PI) * 0.1, 1.0); M.box({ t: E.solid(LIT ? '#ffe2a4' : '#d9d2bf'), lit: LIT }, bp[0] - 0.035, bp[0] + 0.035, bp[1] - 0.05, bp[1] + 0.03, bp[2] - 0.035, bp[2] + 0.035, {}); if (LIT) if (i % 2) GLO.push([bp[0], bp[1], bp[2], 0.32, [255, 205, 130], 0.4]); }
[17.75, 24.4].forEach(function (s) { K.slab(M, m.blk, AF, s - 0.2, s + 0.2, 0, 1.06, 0.75, 1.15); var p = AF.at(s, 0, 0.95), c = WARMS ? '#d2822a' : '#6d6a5c'; m.mum = m.mum || { t: paint(32, 32, function (x, w, h) { R(x, sh(c, 0.7), 0, 0, w, h); for (var a = 0; a < 110; a++) R(x, sh(a % 4 ? c : '#4f6a30', 0.8 + r() * 0.5), r() * w, r() * h, 2, 2); }) }; M.lathe(env.snow ? m.lump : m.mum, p[0], p[2], [[0.17, 1.02], [0.3, 1.14], [0.3, 1.26], [0.18, 1.38], [0.02, 1.43]], 10, { rep: 2 }); });
[6.3, 7.7, 9.1].forEach(function (s) { M.chain(m.blk, [AF.at(s, 0, 2.55), AF.at(s, 0.78, 2.55), AF.at(s + 0.1, 0.88, 2.55), AF.at(s + 0.5, 0.88, 2.55), AF.at(s + 0.6, 0.78, 2.55), AF.at(s + 0.6, 0, 2.55)], [0.035, 0.035, 0.035, 0.035, 0.035, 0.035], 5, {}); });
function bike(s, d, col, tilt) { var t = { two: true, t: paint(128, 64, function (x) { x.strokeStyle = '#17181a'; x.lineWidth = 3; [[26, 40], [98, 40]].forEach(function (c) { x.beginPath(); x.arc(c[0], c[1], 21, 0, 7); x.stroke(); x.lineWidth = 1; for (var a = 0; a < 6; a++) { x.beginPath(); x.moveTo(c[0] - Math.cos(a) * 20, c[1] - Math.sin(a) * 20); x.lineTo(c[0] + Math.cos(a) * 20, c[1] + Math.sin(a) * 20); x.stroke(); } x.lineWidth = 3; }); x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.moveTo(26, 40); x.lineTo(44, 14); x.lineTo(82, 12); x.lineTo(58, 42); x.lineTo(26, 40); x.moveTo(58, 42); x.lineTo(42, 8); x.moveTo(98, 40); x.lineTo(80, 4); x.stroke(); x.strokeStyle = '#17181a'; x.beginPath(); x.moveTo(34, 7); x.lineTo(50, 7); x.moveTo(78, 4); x.lineTo(92, 2); x.stroke(); }) }; M.quad(t, AF.at(s, 0.0, d), AF.at(s + 1.75, 0.0, d), AF.at(s + 1.75, 1.0, d - tilt), AF.at(s, 1.0, d - tilt), { n: AF.n, sub: 1 }); }
if (!env.snow) bike(5.6, 2.4, '#26282b', 0.12); bike(8.5, 2.42, '#3f9a8c', 0.14);
m.nopark = { t: paint(16, 32, function (x) { R(x, '#e6e4dc', 0, 0, 16, 32); R(x, '#b3272c', 0, 0, 16, 1); R(x, '#b3272c', 3, 3, 10, 9); R(x, '#e6e4dc', 5, 5, 6, 5); [15, 18, 21, 26].forEach(function (y) { R(x, '#b3272c', 3, y, 10, 1); }); }) }; m.stk = { t: paint(16, 64, function (x, w, h) { R(x, '#5d6166', 0, 0, w, h); for (var a = 0; a < 34; a++) R(x, pk(r, ['#e6e2d6', '#c4483a', '#2c2e32', '#d8b63e', '#5a8aa0', '#d98aa8']), r() * w, 14 + r() * 40, 3 + r() * 5, 2 + r() * 4); }) };
K.post(M, -4.95, -17.4, 2.7, m.nopark, 0.32, 0.62, -PI / 2, m.pole); K.post(M, -4.95, -10.6, 2.75, { t: paint(32, 32, function (x) { x.fillStyle = '#a7adb1'; x.beginPath(); for (var a = 0; a < 8; a++) x.lineTo(16 + Math.cos(a * 0.785 + 0.39) * 16, 16 + Math.sin(a * 0.785 + 0.39) * 16); x.fill(); }) }, 0.72, 0.72, 0, { t: paint(64, 64, function (x) { x.fillStyle = '#b3232a'; x.beginPath(); for (var a = 0; a < 8; a++) x.lineTo(32 + Math.cos(a * 0.785 + 0.39) * 32, 32 + Math.sin(a * 0.785 + 0.39) * 32); x.fill(); x.fillStyle = '#f0eee6'; x.font = 'bold 19px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STOP', 32, 33, 52); }) });
M.chain(m.stk, [[-10.9, 0, -2.75], [-10.9, 2.3, -2.75]], [0.13, 0.12], 8, { rep: 1 }); M.chain(m.pole, [[-10.9, 2.3, -2.75], [-10.9, 9.2, -2.75]], [0.12, 0.09], 7, {}); M.chain(m.pole, [[-10.9, 4.15, -2.75], [-10.3, 4.2, -2.75], [-10.3, 4.4, -2.75]], [0.04, 0.04, 0.06], 5, {}); M.lathe({ t: E.solid(LIT ? '#fff0cc' : '#e9e7df'), lit: LIT }, -10.3, -2.75, [[0.09, 4.4], [0.2, 4.55], [0.22, 4.8], [0.12, 5.0], [0.03, 5.12]], 9, {}); if (LIT) GLO.push([-10.3, 4.75, -2.7, 1.3, [255, 226, 176], NT ? 0.5 : 0.3]);
K.lamp(M, -21, -2.65, 1, GLO); K.lamp(M, -44, -2.65, 1, GLO); K.lamp(M, 14, -2.65, 1, GLO); K.lamp(M, 33, -2.65, 1, GLO); K.lamp(M, 9.4, 10.65, -1, GLO); K.lamp(M, -30, 10.65, -1, GLO); K.lamp(M, 30, 10.65, -1, GLO);
function lampX(x, z) { M.chain(m.pole, [[x, 0, z], [x, 0.5, z], [x, 7.2, z]], [0.12, 0.085, 0.06], 7, {}); M.chain(m.pole, [[x, 7.1, z], [x - 0.5, 7.7, z], [x - 1.7, 7.9, z]], [0.045, 0.04, 0.035], 5, { axis: [0, 0, 1] }); M.chain(m.pole, [[x - 1.6, 7.92, z], [x - 2.0, 7.9, z], [x - 2.3, 7.86, z]], [[0.09, 0.05], [0.15, 0.07], [0.06, 0.03]], 6, { cap: true, axis: [0, 0, 1] }); if (LIT) { M.quad({ t: E.solid('#fff1cc'), lit: true, two: true }, [x - 2.2, 7.82, z - 0.11], [x - 1.75, 7.82, z - 0.11], [x - 1.75, 7.82, z + 0.11], [x - 2.2, 7.82, z + 0.11], { n: [0, -1, 0] }); GLO.push([x - 1.98, 7.75, z, 1.5, [255, 220, 160], NT ? 0.5 : 0.3]); } }
lampX(4.9, -20.5); lampX(4.9, -47);
K.tree(M, -17.6, -3.0, 5.0, 21); K.tree(M, -29.5, -3.0, 5.8, 5); K.tree(M, -39.5, -3.0, 7.2, 15); K.tree(M, 17.8, -2.9, 6.8, 9); K.tree(M, 27, -2.9, 7.2, 12); K.tree(M, 37.5, -2.9, 6.8, 23); [15, 25, 36, -31, -41].forEach(function (x, n) { K.tree(M, x, 11.0, 7, 30 + n * 7); }); K.tree(M, -5.2, -41, 7, 3); K.tree(M, -5.2, -50, 6.6, 8); K.tree(M, 5.2, -38, 7, 14); K.tree(M, 5.2, -52, 7, 19); K.tree(M, -5.2, 28, 7, 33); K.tree(M, 5.2, 24, 7, 35); K.tree(M, 5.2, 38, 7, 37);
var red = K.brick('#8c3f30', '#6d3a2e', 0.2), b1 = K.brick('#8a5a40', '#6d5444', 0.25), b2 = K.brick('#a58a68', '#8a765c', 0.16), b3 = K.brick('#5f3a34', '#4a302c', 0.28), b4 = K.brick('#93705a', '#75604f', 0.2), gst = K.stone('#a99b84', true), tan = K.flat('#9a8468', 160);
(function () { var F = K.face(CX - 45, CZ, 1, 0, 0, 1), w = 13.9, H = [], j, q; [[5.0, 6.5], [8.4, 10.0]].forEach(function (y) { for (j = 0; j < 7; j++) { var s = 0.9 + j * 1.86; K.window(M, F, s, s + 0.86, y[0], y[1], { frame: m.wht, sill: gst, p: 0.15, depth: 0.14 }); H.push([s, s + 0.86, y[0], y[1]]); } }); [[0.5, 4.4], [4.9, 8.9], [9.4, 13.4]].forEach(function (s) { shopGlass(F, s[0], s[1], 0.4, 3.5, 3, {}); H.push([s[0], s[1], 0.4, 3.5]); }); K.wall(M, red, F, 0, w, 0, 12.6, H, { sub: 1.4 }); K.slab(M, gst, F, 0, w, 7.55, 7.7, 0, 0.08); for (j = 0; j < 9; j++) { var c = 0.8 + j * 1.54, P = []; for (q = 0; q < 7; q++) P.push(F.at(c - Math.cos(q / 6 * PI) * 0.6, 7.0 + Math.sin(q / 6 * PI) * 0.5, 0.05)); M.chain(gst, P, P.map(function () { return 0.06; }), 4, {}); } K.slab(M, b3, F, 0, w, 12.0, 12.6, 0, 0.16, { snow: true }); K.wall(M, b2, K.face(CX - 31.1, CZ, 0, -1, 1, 0), 0, 14, 10, 12.6, [], { sub: 2 }); K.slab(M, m.blk, F, 0.3, w - 0.3, 3.6, 4.0, 0, 0.12, { snow: true }); })();
(function () { var z = CZ - 38.5, F = K.face(CX, z, 0, -1, 1, 0), H = [[0.7, 1.7, 0.1, 2.5], [2.7, 3.7, 0.9, 2.6], [4.6, 5.6, 0.9, 2.6], [0.9, 1.8, 4.2, 5.9], [2.8, 3.7, 4.2, 5.9], [4.7, 5.6, 4.2, 5.9]], j; H.forEach(function (h) { K.window(M, F, h[0], h[1], h[2], h[3], { frame: m.wht, sill: gst, lintel: gst, p: 0.3 }); }); K.wall(M, red, F, 0, 6.4, 0, 7.2, H, {}); M.tri(red, F.at(0, 7.2, 0), F.at(6.4, 7.2, 0), F.at(3.2, 10.4, 0), F.n, F.n, F.n, [0, 128], [256, 128], [128, 0]); [[0.3, 7.6], [1.25, 8.6], [2.2, 9.6], [3.2, 10.6], [4.2, 9.6], [5.15, 8.6], [6.1, 7.6]].forEach(function (q) { K.slab(M, gst, F, q[0] - 0.32, q[0] + 0.32, q[1] - 0.12, q[1] + 0.12, -0.1, 0.1, { snow: true }); }); K.wall(M, tan, K.face(CX, z, -1, 0, 0, 1), 0, 16, 0, 7.2, [], { sub: 2.5 }); M.quad(m.board, [CX, 7.2, z + 0.3], [CX - 16, 7.2, z + 0.3], [CX - 16, 10.4, z - 3.2], [CX, 10.4, z - 3.2], { n: [0, 0.7, 0.7], sub: 3 }); OCC.push([CX - 16, CX - 0.1, 0, 9, z - 6.4, z - 0.1]); var fe = K.face(CX - 0.2, CZ - 30.1, 0, -1, 1, 0); m.link = { two: true, mode: 1, a: 0.8, t: paint(32, 32, function (x) { x.strokeStyle = '#8b9094'; x.lineWidth = 1.4; for (var a = -32; a < 64; a += 8) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 32, 32); x.moveTo(a + 32, 0); x.lineTo(a, 32); x.stroke(); } }) }; M.quad(m.link, fe.at(0, 0.05, 0), fe.at(8.3, 0.05, 0), fe.at(8.3, 1.7, 0), fe.at(0, 1.7, 0), { n: fe.n, uv: [0, 0, 330, 66], sub: 2 }); for (j = 0; j < 5; j++) M.chain(m.pole, [fe.at(j * 2.07, 0, 0), fe.at(j * 2.07, 1.8, 0)], [0.035, 0.035], 5, {}); K.tree(M, CX - 2.6, CZ - 34.4, 7, 41); })();
function row(list, ox, oz, ux, uz, nx, nz, trim) { var at = 0; list.forEach(function (h) { var F = K.face(ox + ux * at, oz + uz * at, ux, uz, nx, nz); K.house(M, F, h[0] - 0.05, h[1], { mat: h[2], trim: trim || gst, n: 3, shop: h[3] }); var a = F.at(0, 0, -0.1), b = F.at(h[0], 0, -12); OCC.push([Math.min(a[0], b[0]), Math.max(a[0], b[0]), 0, h[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])]); at += h[0]; }); }
row([[7, 9.4, b2, 0], [7.4, 8.2, b1, 0], [7.4, 10, b4, 0]], CX, CZ - 45, 0, -1, 1, 0);                                         // allport south, east side
row([[7.4, 10.4, b1, 1], [7.2, 8.6, b4, 0], [7.4, 11, b3, 1]], CX - 45.1 - 22, CZ, 1, 0, 0, 1);                               // 18th, farther east
row([[7.2, 10.2, b4, 1], [7, 8.6, b1, 0], [7.4, 11.2, b3, 1], [7, 9, b2, 0], [7.4, 10.4, b1, 1]], 38.8, CZ, 1, 0, 0, 1);       // 18th, west of takumi's block
row([[7, 8.8, b4, 0], [7.2, 9.8, b1, 0], [7.4, 8.4, b2, 0], [7, 10, b3, 0], [7.4, 9, b1, 0]], BL, -66, 0, 1, -1, 0);          // allport south, west side, up to 606
row([[7.2, 9.4, b1, 0], [7, 8.4, b4, 0], [7.2, 10, b3, 0], [7, 8.8, b2, 0], [7.4, 9.6, b1, 0], [7.2, 8.6, b4, 0]], BL + 0.05, CN + 0.05, 0, 1, -1, 0);   // allport north, west side
row([[7.6, 10.8, b3, 1], [7, 8.8, b2, 0], [7.4, 10.4, b1, 1], [7, 9.2, b4, 0], [7.2, 11, b3, 1], [7.4, 8.8, b2, 0], [7, 10, b1, 1], [7.4, 9, b4, 0], [7, 10.6, b3, 0]].reverse(), 72.8, CN, -1, 0, 0, -1);
row([[7, 9.4, b1, 0], [7.4, 8.4, b4, 1], [7, 10.4, b2, 0], [7.4, 9, b3, 1], [7, 10.2, b4, 0], [7, 9, b1, 0]], -27.1, CN, -1, 0, 0, -1); row([[7, 9, b4, 0], [7, 8.4, b1, 0]], -BL, 63, 0, -1, 1, 0);
function pow(c) { if (!c) return null; if (c.__pow) return c.__pow; var w = 1, h = 1; while (w < c.width) w *= 2; while (h < c.height) h *= 2; var o = document.createElement('canvas'); o.width = w; o.height = h; var x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, w, h); o.kx = w / c.width; o.ky = h / c.height; c.__pow = o; return o; }
var MT = []; A.old.quads.forEach(function (q) {
var o = pow(q.img), e; MT.forEach(function (z) { if (Object.is(z.key, q.img)) if (Object.is(z.b, !q.cull)) e = z; }); if (!e) { e = { key: q.img, b: !q.cull, m: { t: o, two: !q.cull } }; if (q.img.glow) e.g = { t: pow(q.img.glow), lit: true, two: !q.cull, mode: 1, a: 1, bias: 0.002 }; MT.push(e); }
var P = q.p.map(function (p) { return [p[0], p[1] - 0.15, p[2]]; }), uv = [q.uv[0][0] * o.kx, q.uv[2][1] * o.ky, q.uv[1][0] * o.kx, q.uv[0][1] * o.ky]; M.quad(e.m, P[0], P[1], P[2], P[3], { uv: uv, sub: 1.4 }); if (e.g) M.quad(e.g, P[0], P[1], P[2], P[3], { uv: uv, sub: 6 });
});
A.old.flats.forEach(function (f) { var c = 'rgb(' + f.col.map(Math.round).join(',') + ')', mt = { t: E.solid(c), two: !f.cull, lit: f.lit }, P = f.p.map(function (p) { return [p[0], p[1] - 0.15, p[2]]; }), j; if (P.length > 3) if (P.length < 5) { M.quad(mt, P[0], P[1], P[2], P[3], { sub: 1.6, uv: [0, 0, 1, 1] }); return; } var a = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], b = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; for (j = 1; j < P.length - 1; j++) M.tri(mt, P[0], P[j], P[j + 1], n, n, n, [0, 0], [1, 0], [1, 1]); });
A.old.glows.forEach(function (g) { var c = g.col.split(',').map(Number); GLO.push([g.x, g.y - 0.15, g.z, g.r, c, g.a]); });
function car(x, z, turn, col) { var f = M.n; M.append(K.car(col, 'car')); M.place(f, x, K.ROAD, z, turn, 1); var a = Math.abs(Math.sin(turn)) > 0.5 ? [0.95, 2.3] : [2.3, 0.95]; OCC.push([x - a[0], x + a[0], K.ROAD + 0.25, 1.0, z - a[1], z + a[1]]); K.shadow(M, x, z, a[0] + 0.55, a[1] + 0.5, K.ROAD + 0.01); }
[[-14.6, -1.15, 0, '#2c3036'], [-20.4, -1.12, 0, '#5b5f66'], [-26.2, -1.15, 0, '#8b8f94'], [-34, -1.15, 0, '#6b2a26'], [12.6, -1.15, 0, '#33414f'], [18.8, -1.12, 0, '#8c8a82'], [29, -1.15, 0, '#2f4a44'], [13.5, 9.15, PI, '#b9b7ae'], [20.2, 9.12, PI, '#33363c'], [27, 9.15, PI, '#5e2a26'], [-31, 9.15, PI, '#3c4a5c'], [-38, 9.15, PI, '#a7a9a8'], [3.45, -27.5, PI / 2, '#30405a'], [3.45, -33.6, PI / 2, '#8f9398'], [-3.45, -38.5, -PI / 2, '#e2e2dc'], [-3.45, -45, -PI / 2, '#3a3d42'], [3.45, 20, PI / 2, '#5a4a3a'], [-3.45, 24, -PI / 2, '#2e3136'], [-3.45, 31, -PI / 2, '#7d8287']].forEach(function (c) { car(c[0], c[1], c[2], c[3]); });
OCC.push([CX - 31, CX - 0.25, 0, 11.4, CZ - 29.8, CZ - 0.25], [CX - B2, CX - 0.3, 11, 15, CZ - B1, CZ - 0.3], [CX - 5, CX - 0.05, 11, 18, CZ - P1 + 0.4, CZ - P0 - 0.4], [BL + 0.1, BL + 24, 0, 8.4, CZ - 9.9, CZ - 0.1], [BL + 24, BL + 31, 0, 8.8, CZ - 12, CZ - 0.1], [BL + 0.1, BL + 12, 0, 5.6, CZ - 17, CZ - 10], [BL + 0.1, BL + 12, 0, 9, CZ - 24.5, CZ - 17], [-26.8, -12.8, 0, 13, CN + 0.2, CN + 34], [-12.4, -7.9, 0, 25, CN + 0.2, CN + 4.6], [CX - 45, CX - 31.2, 0, 12.4, CZ - 14, CZ - 0.1]);
var AMB, WM = [1, 0.76, 0.48], ST = [1, 0.8, 0.54];
if (NT) {
AMB = { c: [0.185, 0.195, 0.285], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
light([-10.3, 4.7, -2.0], ST, 1.35, 11, { no: true }); light([2.9, 7.6, -20.5], ST, 2.1, 19, {}); light([2.9, 7.6, -47], ST, 2.0, 18, { no: true }); light([9.4, 7.6, 8.7], ST, 1.9, 19, { no: true }); light([-1.6, 7.8, 0.4], ST, 1.7, 17, { no: true }); light([14, 7.7, -0.6], ST, 2.0, 16, { no: true }); light([-21, 7.7, -0.6], ST, 2.0, 16, { no: true }); light([-30, 7.6, 8.7], ST, 1.9, 17, { no: true }); light([30, 7.6, 8.7], ST, 1.8, 17, { no: true }); light([33, 7.7, -0.6], ST, 1.8, 15, { no: true }); light([-44, 7.7, -0.6], ST, 1.8, 16, { no: true });
light([CX + 0.85, 2.7, CZ - 1.3], WM, 1.45, 5.4, { no: true }); light([CX + 2.9, 2.9, CZ + 0.6], WM, 0.75, 3.8, { no: true });
[[CX + 1.35, CZ + 0.4], [CX + 0.9, CZ - 3.6], [CX + 0.9, CZ - 6.6], [CX - 3.4, CZ + 0.9], [CX - 6.4, CZ + 0.9], [CX + 0.2, CZ + 1.35]].forEach(function (p) { light([p[0], 4.6, p[1]], WM, 1.05, 6.4, { no: true }); });
light([CX + 1.5, 2.3, CZ - 12.2], WM, 1.0, 4.6, { no: true }); light([CX + 1.5, 2.3, CZ - 15.6], WM, 1.0, 4.6, { no: true }); light([CX + 1.7, 3.1, CZ - 21.1], WM, 1.9, 6.4, { no: true }); light([CX + 1.5, 7.2, CZ - 21.1], WM, 0.7, 7, { no: true }); light([CX + 1.0, 1.9, CZ - 26.8], [1, 0.8, 0.55], 0.8, 4.4, { no: true });
light([CX - 5.2, 2.0, CZ + 1.4], [1, 0.72, 0.42], 1.2, 5, { no: true }); light([BL - 0.6, 3.2, -1.4], [1, 0.82, 0.56], 1.3, 7, { no: true }); light([BL - 1.2, 3.0, CZ - 4.5], [1, 0.8, 0.5], 1.2, 7, { no: true }); light([BL - 1, 3.6, CZ - 13.5], [0.45, 1, 0.66], 0.7, 5, { no: true }); light([-16, 3.4, 10.6], [1, 0.78, 0.5], 1.4, 8, { no: true }); light([-14.6, 1.0, 12.4], [1, 0.7, 0.36], 1.0, 4, { no: true });
} else if (DK) {
AMB = { c: [0.38, 0.35, 0.46], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] };
light([4000, 800, 1200], env.gray ? [0.8, 0.76, 0.86] : [1, 0.66, 0.46], env.gray ? 0.22 : 0.62, 1e6, {}); light([CX + 0.75, 2.75, CZ - 1.15], WM, 1.5, 4.8, { no: true }); light([2.9, 7.6, -20.5], ST, 1.1, 16, { no: true }); light([-10.3, 4.7, -2.0], ST, 0.9, 9, { no: true }); light([CX + 1.5, 2.3, CZ - 13.8], WM, 0.8, 5, { no: true }); light([CX + 1.7, 3.1, CZ - 21.1], WM, 1.1, 5.6, { no: true }); light([9.4, 7.6, 8.7], ST, 1.0, 16, { no: true });
} else if (env.gray) { AMB = { c: [0.67, 0.7, 0.76], up: [-0.08, -0.09, -0.11], dn: [0.1, 0.1, 0.11] }; light([2600, 3600, -900], [1, 0.96, 0.9], 0.28, 1e6, {}); light([600, 2600, 2600], [0.9, 0.95, 1], 0.12, 1e6, { no: true }); }
else { AMB = { c: [0.54, 0.59, 0.69], up: [0.05, 0.02, -0.04], dn: [0.05, 0.05, 0.05] }; light([SUN[0] * 5000, SUN[1] * 5000, SUN[2] * 5000], [1, 0.93, 0.78], 0.98, 1e6, {}); light([600, 1500, 2600], [0.85, 0.93, 1], 0.14, 1e6, { no: true }); }
m.ao = { mode: 1, lit: true, t: paint(32, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(38,28,18,0.6)'); g.addColorStop(0.5, 'rgba(38,28,18,0.2)'); g.addColorStop(1, 'rgba(38,28,18,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) };
[[AF, B1, P0, 10.72, 11.08, 0.012], [AF, P1, S1, 10.72, 11.08, 0.012], [EF, B2, LE, 10.72, 11.08, 0.012], [AF, 2.7, B1, 14.1, 14.44, 0.012], [EF, 2.7, B2, 14.1, 14.44, 0.012], [PF, P0, P1, 14.4, 14.86, 0.02], [PF, P0, P1, 5.2, 5.54, 0.09], [AF, B1, P0, 3.9, 4.22, 0.012]].forEach(function (q) { M.quad(m.ao, q[0].at(q[1], q[3], q[5]), q[0].at(q[2], q[3], q[5]), q[0].at(q[2], q[4], q[5]), q[0].at(q[1], q[4], q[5]), { n: q[0].n, sub: 4 }); });
var N = A.people, CO = env.cold, WL = CO ? 'w' : 'c'; function reg(o) { N.push(o); return o; }
function wallLamp(s, d, c, q) { var p = AF.at(s, 2.4, d); return { p: p, c: [c[0] * q, c[1] * q, c[2] * q], r: 5 }; }
reg({ id: 'jose', x: CX + 1.0, z: CZ - (AC - 1.95), name: 'security', hh: 1.88, y0: 0, face: 0.12, body: { look: CO ? 'guard' : 'guard2', pose: 'guard', s: 11 }, lamps: LIT ? [{ p: [CX + 3.0, 2.3, CZ - AC + 2.6], c: [3.3, 2.5, 1.75], r: 5 }] : [] });
reg({ id: 'andrea', x: CX + 0.95, z: CZ - (AC + 2.05), name: 'andrea', hh: 1.61, y0: 0, face: 0.3, body: { look: CO ? 'andrea' : 'andrea2', pose: 'smoke', s: 4 }, lamps: LIT ? [{ p: [CX + 2.6, 2.7, CZ - AC - 1], c: [2.3, 1.65, 1.1], r: 5 }] : [] });
A.civ([[CX + 0.55, CZ - 4.2, -0.9, 16, 'chat', 'paper'], [CX + 1.1, CZ - 4.95, 2.2, 22, 'chat']], 0, 'a');
if (A.crowd) {
[[AF.at(12.1, 0, 0.36), 0.15, 9, 'sitback', { seat: 0.46, table: 0.75 }], [AF.at(12.95, 0, 0.36), -0.25, 5, 'sittalk', { seat: 0.46, table: 0.75 }], [AF.at(29.4, 0, 0.75), 0.5, 14, CO ? 'cold' : 'phone', {}], [AF.at(26.5, 0, 0.75), -1.1, 2, 'talk', {}], [AF.at(27.2, 0, 1.2), 1.95, 19, 'hug', {}], [EF.at(8.3, 0, 0.5), 1.7, 7, 'lean', {}]].forEach(function (q, n) { reg({ id: (q[3].indexOf('talk') > -1 ? 'g' : 'th') + n, grp: n < 2 ? 't' : (n > 2 ? (n < 5 ? 'd' : '') : ''), name: '', x: q[0][0], z: q[0][2], y0: 0, face: q[1], hh: 1.7, body: { look: WL + q[2] % 12, pose: q[3], s: n * 3.7 + 1, y: q[4] } }); });
}
var PS = K.passers(N, WL, env.late); function passer(ax, x, z, dir, len, look, at, every) { PS.add({ ax: ax, x: x, z: z, dir: dir, len: len, at: at, every: every, look: look }); }
passer('x', -46, -3.35, 1, 38.5, 3, -8, 70); passer('x', 40, -3.0, -1, 35, 10, -30, 86); passer('z', -5.75, -52, 1, 46.5, 6, -22, 92); passer('x', 34, 11.9, -1, 68, 1, -12, 104);
N.forEach(function (p) { if (p.walks) return; if (p.thing) return; if (p.body) K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var FLK = []; N.forEach(function (p) { if (!p.shrine) return; for (var q = 0; q < 5; q++) { var x = p.x - 0.9 + q * 0.45, z = p.z - 0.12; M.lathe(m.vela = m.vela || { t: E.solid('#f3ead2'), lit: true, c: [0.9, 0.86, 0.76] }, x, z, [[0.035, 0.18], [0.035, 0.36], [0.005, 0.37]], 6, {}); FLK.push({ p: [x, 0.44, z - 0.02], r: 0.26, c: [255, 190, 90], a: LIT ? 0.6 : 0.45, v: 9, s: q * 2, vela: true }); } });
M.bake(LI, AMB, OCC);
var TF = K.traffic(LI, AMB);
return {
mesh: M, lights: LI, amb: AMB, glows: GLO, flicker: FLK, hides: function () { return false; }, outdoor: true, roadY: K.ROAD, dz: 0, mover: TF.mover, clear: TF.clear, t0: -1,
run: function (dyn, t, late) { PS.run(t, late); },
shots: [
{ n: 'punch house', who: ['jose', 'andrea'], spot: 'victor', cam: [0.6, CZ - AC + 1.9, 1.5, CX, CZ - AC - 0.1, 2.35, 262] },
{ n: 'takumi', who: ['raylo'], spot: 'raylo', cam: [4.6, -0.6, 1.4, 12.2, -9.6, 2.45, 256] },
{ n: 'st. procopius', who: ['virgen'], spot: 'church', cam: [-11.0, 10.4, 1.6, -15.2, 13.1, 1.9, 256] },
{ n: 'thalia hall', cam: [7.0, 12.4, 1.65, -10.6, -7.4, 8.6, 200] },
{ n: L('la torre', 'the tower'), cam: [7.2, -12.8, 1.6, -7.8, -15.6, 8.4, 138] },
{ n: L('el gran arco', 'the great arch'), cam: [6.2, -25.4, 1.6, -7.8, -26.4, 4.3, 236] },
{ n: L('por la 18', 'looking down 18th'), cam: [46, 3.6, 1.8, -12, 4.5, 15.5, 256] },
{ n: L('bajo la torre', 'under the tower'), cam: [-0.7, -4.1, 1.5, -7.9, -7.35, 1.95, 262] }
],
info: { spawn: [-6.0, -9.0, -PI / 2], x0: -74, x1: 74, spots: {}, looks: [] }
};
};
})();
(function () {
if (window.__vicBean) return;
window.__vicBean = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, r = K.rng(1439), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, OPEN = !NT, i;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
m.stone = K.stone('#cdbf9f', true); m.smooth = K.stone('#d2c5a7', false); m.pale = K.brick('#d0c3ae', '#c4b8a4', 0.07, 0.015); m.goth = K.brick('#6b3128', '#4b2a24', 0.34);
m.gstone = K.stone('#a08d76', false); m.blue = K.flat('#1f4d96', 80); m.blueD = K.flat('#173a72', 80); m.pink = K.flat('#d8497c', 60); m.sof = K.flat('#b8274a', 60);
m.pil = { t: paint(32, 128, function (x, w, h) { R(x, '#6e1f22', 0, 0, w, h); speck(x, w, h, '#6e1f22', 90, r, 0.8, 1.15, 4); x.strokeStyle = '#d58a34'; x.lineWidth = 1.6; x.beginPath(); for (var y = 6; y < h - 6; y++) x.lineTo(16 + Math.sin(y * 0.19) * 6, y); x.stroke(); for (y = 10; y < h - 8; y += 9) { R(x, '#e0a548', 16 + Math.sin(y * 0.19) * 6 + (y % 2 ? 3 : -5), y, 3, 3); } R(x, '#4d1416', 0, 0, 2, h); R(x, '#4d1416', w - 2, 0, 2, h); }) };
m.dome = { t: paint(64, 64, function (x, w, h) { for (var j = 0; j < 16; j++) for (var q = 0; q < 9; q++) R(x, sh('#454a50', 0.8 + r() * 0.4), q * 8 - (j % 2) * 4, j * 4, 7, 3); }) };
m.pipe = K.flat('#9fb4b2', 30); m.concrete = K.flat('#8f8a80', 140); m.wood = { t: paint(64, 16, function (x, w, h) { R(x, '#9a7348', 0, 0, w, h); for (var q = 0; q < 5; q++) R(x, sh('#9a7348', 0.7), 0, q * 4, w, 1); speck(x, w, h, '#9a7348', 60, r, 0.75, 1.2, 7); }) };
m.lattice = { t: paint(64, 32, function (x, w, h) { R(x, '#122f5c', 0, 0, w, h); x.strokeStyle = '#2f66b8'; x.lineWidth = 2; [0, 32].forEach(function (o) { x.save(); x.beginPath(); x.rect(o, 0, 32, 32); x.clip(); for (var a = 0; a < 7; a++) { var t = 3.14159 + a / 6 * 3.14159; x.beginPath(); x.moveTo(o + 16, 32); x.lineTo(o + 16 + Math.cos(t) * 40, 32 + Math.sin(t) * 40); x.stroke(); } x.beginPath(); x.arc(o + 16, 32, 13, 3.1416, 6.2832); x.stroke(); x.restore(); R(x, '#2f66b8', o, 0, 32, 2); R(x, '#2f66b8', o, 0, 2, 32); }); R(x, '#2f66b8', 0, 30, w, 2); }) };
m.rail = { two: true, t: paint(32, 32, function (x, w, h) { [0, 8, 16, 24].forEach(function (o) { R(x, '#cdbf9f', o + 2, 0, 4, 4); R(x, '#c2b392', o + 3, 4, 2, 5); R(x, '#d6c9ab', o + 1, 9, 6, 13); R(x, '#a8997a', o + 6, 9, 1, 13); R(x, '#c2b392', o + 3, 22, 2, 5); R(x, '#cdbf9f', o + 2, 27, 4, 5); }); }) };
var gl = paint(64, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#aebfce'); g.addColorStop(0.45, '#6f8295'); g.addColorStop(1, '#39434c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 0.5; x.fillStyle = '#dbe6ee'; x.beginPath(); x.moveTo(10, 0); x.lineTo(24, 0); x.lineTo(8, 64); x.lineTo(-6, 64); x.fill(); x.beginPath(); x.moveTo(34, 0); x.lineTo(39, 0); x.lineTo(23, 64); x.lineTo(18, 64); x.fill(); });
m.glass = { t: gl, mode: 1, a: LIT ? 0.07 : 0.34 }; m.frost = { t: paint(32, 32, function (x, w, h) { R(x, '#c9cfcb', 0, 0, w, h); speck(x, w, h, '#c9cfcb', 60, r, 0.86, 1.06, 6); }), lit: false };
var warm = LIT ? (OPEN ? 1 : 0.42) : 0.62;   // how bright the room behind the window is
function inside(c, k) { return { t: c, lit: true, c: [k, k * 0.95, k * 0.88] }; }
var BX0 = -12.3, BX1 = -3.3, ZC = 3.3, ZN = 15.7;
K.road(M, -46, 60, ZC, ZN); K.road(M, BX0, BX1, -48, ZC); K.road(M, BX0, BX1, ZN, 40, 3);
K.pave(M, 0, 60, 0, ZC); K.pave(M, BX1, 0, -48, ZC); K.pave(M, -15.6, BX0, -48, ZC, 1.4); K.pave(M, -46, -15.6, 0, ZC, 2); K.pave(M, BX1, 60, ZN, 19, 1.8); K.pave(M, -46, BX0, ZN, 19, 2);
K.curb(M, 'z+', BX1, 60, ZC); K.curb(M, 'x-', -48, ZC, BX1); K.curb(M, 'x+', -48, ZC, BX0); K.curb(M, 'z+', -46, BX0, ZC); K.curb(M, 'z-', BX1, 60, ZN); K.curb(M, 'z-', -46, BX0, ZN);
[[-46, -15.5], [0.6, 60]].forEach(function (q) { for (var a = q[0]; a < q[1]; a += 5) K.flatQ(M, m.line, a, Math.min(q[1], a + 5), 9.38, 9.68, K.ROAD + 0.005, { sub: 2.5 }); });
K.cross(M, 'x', BX0 + 0.4, BX1, 0.4, 2.9); K.cross(M, 'z', ZC + 0.5, ZN - 0.3, -3.0, -0.6); K.cross(M, 'z', ZC + 0.5, ZN - 0.3, -15.0, -12.7);
K.bank(M, 0.6, 26, ZC + 0.32, 'x', 3); K.bank(M, -28, -3.6, BX1 - 0.35, 'z', 8); K.bank(M, 1, 30, ZN - 0.35, 'x', 5);
K.drift(M, 7.8, 14, 0.05, 1.0); K.drift(M, 3.2, 8.4, 2.3, 3.2); K.drift(M, 12, 24, 2.2, 3.15); if (env.snow) M.quad(m.snow, [-0.05, 0.012, -4.6], [-0.05, 0.012, -19], [-1.0, 0.012, -19], [-1.0, 0.012, -4.6], { n: [0, 1, 0], sub: 0.9 });
var FR = K.face(0, 0, 1, 0, 0, 1), BS = K.face(0, 0, 0, -1, -1, 0), W = 7.6, D = 20, GY = 3.72, UP = 4.62, TOP = 8.05;
OCC.push([0.7, W, GY, TOP, -D, -0.7], [2.4, W, 0, GY, -D, -5.2], [0.1, W, 0, GY, -D, -5.2]);
[[FR, 2.7, W], [BS, 2.7, 4.6]].forEach(function (q) { var F = q[0], a = q[1], b = q[2];
K.slab(M, m.smooth, F, a, b, GY, 4.12, -0.3, 0.06); K.slab(M, m.smooth, F, a, b, 4.12, 4.28, -0.3, 0.16); K.slab(M, m.smooth, F, a, b, 4.28, 4.55, -0.3, 0.34); K.slab(M, m.smooth, F, a, b, 4.55, UP, -0.6, 0.4, { snow: true }); });
var CX = 1.62, CZ = -1.62, RR = 1.66, DG = 0.70711;
M.lathe(m.smooth, CX, CZ, [[2.0, GY], [2.03, 4.1], [2.12, 4.14], [2.14, 4.26], [2.3, 4.34], [2.36, 4.52], [2.36, 4.6], [2.0, UP]], 28, { rep: 3 }); M.disc(m.sof, CX, GY, CZ, 2.0, 28, { down: true });
M.disc(m.concrete, CX, UP, CZ, 2.3, 24);
M.lathe(m.stone, CX, CZ, [[RR, UP], [RR, 7.45]], 24, { rep: 3 }); M.lathe(m.smooth, CX, CZ, [[RR + 0.1, UP], [RR + 0.1, UP + 0.2], [RR, UP + 0.26]], 24, { rep: 3 });
M.lathe(m.smooth, CX, CZ, [[RR + 0.02, 7.4], [RR + 0.13, 7.46], [RR + 0.13, 7.6], [RR + 0.05, 7.64], [RR + 0.05, 7.98], [RR + 0.16, 8.02], [RR + 0.2, 8.14], [RR + 0.42, 8.26], [RR + 0.46, 8.42], [RR + 0.1, 8.52]], 28, { rep: 4 });
M.lathe(m.stone, CX, CZ, [[1.5, 8.48], [1.5, 8.72], [1.42, 8.78], [1.42, 9.72]], 24, { rep: 3 }); M.lathe(m.smooth, CX, CZ, [[1.42, 9.7], [1.53, 9.76], [1.6, 9.96], [1.47, 10.04]], 24, { rep: 3 });
M.lathe(m.smooth, CX, CZ, [[1.46, 10.0], [1.44, 10.36], [1.34, 10.76]], 24, { rep: 3 }); M.lathe(m.dome, CX, CZ, [[1.35, 10.74], [1.18, 11.16], [0.92, 11.52], [0.58, 11.78], [0.24, 11.9]], 20, { rep: 3 }); M.lathe(m.smooth, CX, CZ, [[0.26, 11.86], [0.32, 12.0], [0.2, 12.1], [0.25, 12.3], [0.16, 12.45], [0.02, 12.72]], 9, {});
if (env.snow) { M.lathe(m.lump, CX, CZ, [[RR + 0.44, 8.44], [RR + 0.12, 8.56]], 28, {}); M.lathe(m.lump, CX, CZ, [[1.58, 9.98], [1.46, 10.07]], 24, {}); }
m.ao = { mode: 1, lit: true, t: paint(32, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(38,28,18,0.6)'); g.addColorStop(0.5, 'rgba(38,28,18,0.2)'); g.addColorStop(1, 'rgba(38,28,18,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) };
m.aoUp = { mode: 1, lit: true, t: paint(32, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(38,28,18,0)'); g.addColorStop(1, 'rgba(38,28,18,0.42)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) };
[[RR + 0.012, 6.95, 7.42], [RR + 0.062, 7.7, 7.99], [1.432, 9.5, 9.7]].forEach(function (q) { M.lathe(m.ao, CX, CZ, [[q[0], q[1]], [q[0], q[2]]], 28, {}); });
[[RR + 0.012, UP + 0.26, UP + 0.62], [1.432, 8.78, 9.0], [2.015, 3.7, 4.1]].forEach(function (q, k) { M.lathe(k > 1 ? m.ao : m.aoUp, CX, CZ, [[q[0], q[1]], [q[0], q[2]]], 28, {}); });
function ring(an) { var a = 2.35619 - an, nx = Math.cos(a), nz = Math.sin(a); return { n: [nx, 0, nz], u: [nz, 0, -nx], at: function (rad, s, y) { return [CX + nx * rad + nz * s, y, CZ + nz * rad - nx * s]; } }; }
[-0.62, 0.62, -1.72, 1.72].forEach(function (an) { var g = ring(an); [-0.13, 0.13].forEach(function (s) { M.quad(m.smooth, g.at(RR + 0.12, s - 0.1, UP + 0.2), g.at(RR + 0.12, s + 0.1, UP + 0.2), g.at(RR + 0.12, s + 0.1, 7.3), g.at(RR + 0.12, s - 0.1, 7.3), { n: g.n, sub: 1 }); }); M.chain(m.gstone, [g.at(RR + 0.14, 0, 7.36), g.at(RR + 0.2, 0, 7.05), g.at(RR + 0.17, 0, 6.6), g.at(RR + 0.13, 0, 6.25)], [0.13, 0.12, 0.08, 0.02], 6, { cap: true }); M.box(m.smooth, g.at(RR + 0.1, 0, 0)[0] - 0.17, g.at(RR + 0.1, 0, 0)[0] + 0.17, 7.26, 7.44, g.at(RR + 0.1, 0, 0)[2] - 0.17, g.at(RR + 0.1, 0, 0)[2] + 0.17, {}); });
m.reveal = K.flat('#9c8d70', 40);
function archWin(an, w, y0, y1) {
var g = ring(an), p = K.pane(an ? 0.2 : (NT ? 0 : 1)), d = RR + 0.045, k, N = 8, hw = w / 2, ya = y1 - hw; function V(s, y, e) { return g.at(d + (e || 0), s, y); }
M.quad(p, V(-hw, y0), V(hw, y0), V(hw, ya), V(-hw, ya), { n: g.n });
for (k = 0; k < N; k++) { var a = k / N * 3.14159, b = (k + 1) / N * 3.14159; M.tri(p, V(0, ya), V(Math.cos(a) * hw, ya + Math.sin(a) * hw), V(Math.cos(b) * hw, ya + Math.sin(b) * hw), g.n, g.n, g.n, [16, 10], [16 + Math.cos(a) * 14, 10 - Math.sin(a) * 8], [16 + Math.cos(b) * 14, 10 - Math.sin(b) * 8]); }
M.chain(m.reveal, [V(-hw - 0.13, y0, 0.0)].concat([8, 7, 6, 5, 4, 3, 2, 1, 0].map(function (k2) { var a2 = k2 / 8 * 3.14159; return V(Math.cos(a2) * (hw + 0.13), ya + Math.sin(a2) * (hw + 0.13), 0.0); }), [V(hw + 0.13, y0, 0.0)]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function () { return 0.05; }), 5, {});
var P = [V(-hw - 0.05, y0, 0.04), V(-hw - 0.05, ya, 0.04)]; for (k = N; k > -1; k--) { a = k / N * 3.14159; P.push(V(Math.cos(a) * (hw + 0.05), ya + Math.sin(a) * (hw + 0.05), 0.04)); } P.push(V(hw + 0.05, y0, 0.04)); M.chain(m.white, P, P.map(function () { return 0.05; }), 5, {});
M.quad(m.white, V(-hw, ya - 0.04, 0.02), V(hw, ya - 0.04, 0.02), V(hw, ya + 0.05, 0.02), V(-hw, ya + 0.05, 0.02), { n: g.n }); M.quad(m.white, V(-hw, (y0 + ya) / 2 - 0.03, 0.02), V(hw, (y0 + ya) / 2 - 0.03, 0.02), V(hw, (y0 + ya) / 2 + 0.03, 0.02), V(-hw, (y0 + ya) / 2 + 0.03, 0.02), { n: g.n });
[-1, 0, 1].forEach(function (z) { M.chain(m.white, [V(0, ya, 0.02), V(z * hw * 0.62, ya + hw * (z ? 0.7 : 0.95), 0.02)], [0.014, 0.014], 4, {}); });
}
archWin(0, 1.02, 5.0, 7.05); archWin(-1.16, 0.74, 5.05, 6.9); archWin(1.16, 0.74, 5.05, 6.9);
m.blind = { t: paint(32, 32, function (x, w, h) { R(x, '#cbbd9d', 0, 0, w, h); x.fillStyle = '#84765c'; x.beginPath(); x.arc(16, 15, 10, 3.1416, 6.2832); x.lineTo(26, 32); x.lineTo(6, 32); x.fill(); x.fillStyle = '#ab9c7e'; x.beginPath(); x.arc(17, 17, 8, 3.1416, 6.2832); x.lineTo(25, 32); x.lineTo(9, 32); x.fill(); }) };
for (i = -4; i < 5; i++) { var bg = ring(i * 0.42); M.quad(m.blind, bg.at(1.435, -0.29, 8.85), bg.at(1.435, 0.29, 8.85), bg.at(1.435, 0.29, 9.5), bg.at(1.435, -0.29, 9.5), { n: bg.n }); }
function rail(P, n) { var a = P[0], b = P[1], len = Math.hypot(b[0] - a[0], b[2] - a[2]); M.quad(m.rail, [a[0], UP + 0.08, a[2]], [b[0], UP + 0.08, b[2]], [b[0], UP + 0.62, b[2]], [a[0], UP + 0.62, a[2]], { n: n, uv: [0, 0, len * 58, 32] }); M.chain(m.smooth, [[a[0], UP + 0.68, a[2]], [b[0], UP + 0.68, b[2]]], [[0.09, 0.07], [0.09, 0.07]], 4, { axis: [n[2], 0, -n[0]], cap: true, sq: 1 }); M.chain(m.smooth, [[a[0], UP + 0.05, a[2]], [b[0], UP + 0.05, b[2]]], [[0.09, 0.05], [0.09, 0.05]], 4, { axis: [n[2], 0, -n[0]], sq: 1 }); }
for (i = -7; i < 7; i++) { var ra = ring(i * 0.2), rb = ring((i + 1) * 0.2), rm = ring((i + 0.5) * 0.2); rail([ra.at(2.16, 0, 0), rb.at(2.16, 0, 0)], rm.n); }
rail([[3.72, 0, 0.18], [6.45, 0, 0.18]], [0, 0, 1]);
m.studio = { t: paint(128, 128, function (x, w, h) { R(x, LIT ? '#121823' : '#5d6e7e', 0, 0, w, h); for (var j = 0; j < 4; j++) for (var q = 0; q < 6; q++) { var f = 0.75 + r() * 0.5; R(x, sh(LIT ? '#1b2433' : '#6d8092', f), q * 21.3 + 1, j * 32 + 1, 20, 30); if (!LIT) R(x, sh('#a9bccb', f), q * 21.3 + 1, j * 32 + 1, 20, 8); } for (j = 0; j < 5; j++) R(x, '#1b1d20', 0, j * 32 - 1, w, 2); for (q = 0; q < 7; q++) R(x, '#1b1d20', q * 21.3 - 1, 0, 2, h); }) };
M.quad(m.studio, [2.9, UP + 0.2, -0.4], [6.5, UP + 0.2, -0.4], [6.5, 7.95, -1.75], [2.9, 7.95, -1.75], { n: [0, 0.38, 0.92], sub: 1 });
M.tri(m.smooth, [6.5, UP, -0.38], [6.5, UP, -1.8], [6.5, 7.98, -1.8], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [0, 64], [60, 64], [60, 0]);
var UF = K.face(0, -1.7, 1, 0, 0, 1); K.slab(M, m.smooth, UF, 2.6, W, 7.9, 8.2, -0.5, 0.1); K.slab(M, m.smooth, UF, 2.6, W, 8.2, 8.46, -0.5, 0.36, { snow: true });
K.slab(M, m.stone, FR, 6.5, W, UP, 7.5, -2.0, 0.0); K.slab(M, m.smooth, FR, 6.42, W + 0.06, 7.5, 7.66, -2.0, 0.14); K.slab(M, m.smooth, FR, 6.5, W, 7.66, 7.95, -2.0, 0.04); K.slab(M, m.smooth, FR, 6.36, W + 0.1, 7.95, 8.2, -2.0, 0.3, { snow: true });
M.chain(m.gstone, [[7.05, 7.5, 0.1], [7.05, 7.3, 0.22], [7.05, 6.9, 0.16], [7.05, 6.4, 0.1], [7.05, 6.1, 0.03]], [[0.24, 0.1], [0.27, 0.13], [0.2, 0.1], [0.13, 0.07], [0.04, 0.03]], 7, { axis: [1, 0, 0], cap: true });
K.wall(M, m.stone, BS, 2.7, 4.6, UP, 7.9, [], {}); K.slab(M, m.smooth, BS, 2.7, 4.7, 7.6, 7.98, 0, 0.07); K.slab(M, m.smooth, BS, 2.7, 4.8, 7.98, 8.42, -0.4, 0.34, { snow: true });
var HO = [[6.0, 6.95, 5.0, 6.7], [9.2, 10.15, 5.0, 6.7], [12.6, 13.55, 5.0, 6.7], [16.2, 17.15, 5.0, 6.7], [7.4, 8.3, 1.5, 2.6], [11.4, 12.4, 0.02, 2.25], [14.8, 15.7, 1.5, 2.6]];
K.wall(M, m.pale, BS, 4.6, D, 0, 7.9, HO, { sub: 0.9 }); HO.forEach(function (h, k) { K.window(M, BS, h[0], h[1], h[2], h[3], { sill: k < 4 ? m.gstone : 0, lintel: k < 4 ? m.gstone : 0, frame: k > 4 ? (k > 5 ? m.white : m.iron) : m.white, p: 0.3, depth: 0.14 }); }); K.slab(M, m.gstone, BS, 4.6, D, 7.9, 8.12, -0.3, 0.1, { snow: true }); K.slab(M, m.concrete, BS, 4.6, D, 0, 0.32, 0, 0.05);
M.chain(m.pipe, [[-0.09, 7.8, -4.95], [-0.09, 0.35, -4.95], [-0.24, 0.14, -4.95]], [0.055, 0.055, 0.055], 7, {}); [1.6, 4.4, 6.9].forEach(function (y) { M.box(m.pipe, -0.17, 0, y, y + 0.07, -5.03, -4.87, {}); });
OCC.push([0.05, W, 0, 7.9, -D, -4.6]);
var PT = { L0: [0.06, -2.25], L1: [0.93, -1.86], D1: [1.86, -0.93], R0: [2.25, -0.06] };
function seg(a, b) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, F = K.face(a[0], a[1], ux, uz, -uz, ux); F.len = l; return F; }
function panes(F, s0, s1, y0, y1, nx, ny, fr, o) {
o = o || {}; var A = F.at, f = o.f || 0.07, k; M0(fr, F, s0, s0 + f, y0, y1); M0(fr, F, s1 - f, s1, y0, y1); M0(fr, F, s0, s1, y0, y0 + f); M0(fr, F, s0, s1, y1 - f, y1);
for (k = 1; k < nx; k++) { var s = s0 + (s1 - s0) * k / nx; M0(fr, F, s - f / 2, s + f / 2, y0, y1); } for (k = 1; k < ny; k++) { var y = y0 + (y1 - y0) * k / ny; M0(fr, F, s0, s1, y - f / 2, y + f / 2); }
if (o.frost) M.quad(m.frost, A(s0, y0, -0.05), A(s1, y0, -0.05), A(s1, y1, -0.05), A(s0, y1, -0.05), { n: F.n }); else G.quad(m.glass, A(s0, y0, -0.03), A(s1, y0, -0.03), A(s1, y1, -0.03), A(s0, y1, -0.03), { n: F.n, sub: 2, uv: [0, 0, 64 * (s1 - s0) / 2, 64] });
}
function M0(mat, F, s0, s1, y0, y1) { K.slab(M, mat, F, s0, s1, y0, y1, -0.05, 0.03, { sub: 2 }); }
var fL = seg([0.06, -4.25], PT.L0), rL = seg(PT.L0, PT.L1), dF = seg(PT.L1, PT.D1), rR = seg(PT.D1, PT.R0), fR = seg(PT.R0, [6.6, -0.06]);
K.slab(M, m.blue, fL, 0, fL.len, 0, 0.14, -0.1, 0.06); M.quad(m.lattice, fL.at(0, 0.14, 0), fL.at(fL.len, 0.14, 0), fL.at(fL.len, 0.72, 0), fL.at(0, 0.72, 0), { n: fL.n, uv: [0, 0, 128, 32] }); K.slab(M, m.blue, fL, 0, fL.len, 0.7, 0.8, -0.1, 0.07, { snow: true });
panes(fL, 0, fL.len, 0.8, 2.56, 2, 2, m.blue); panes(fL, 0, fL.len, 2.68, 3.4, 2, 1, m.blue, { frost: true }); K.slab(M, m.blue, fL, 0, fL.len, 2.54, 2.7, -0.08, 0.06); M.quad(m.pink, fL.at(0.05, 2.76, 0.045), fL.at(fL.len - 0.05, 2.76, 0.045), fL.at(fL.len - 0.05, 2.79, 0.045), fL.at(0.05, 2.79, 0.045), { n: fL.n });
[rL, rR].forEach(function (F, k) { K.slab(M, m.blue, F, 0, F.len, 0.1, 0.8, -0.1, 0.03); panes(F, 0, F.len, 0.8, 2.56, 1, 2, m.blue); panes(F, 0, F.len, 2.68, 3.4, 1, 1, m.blue, { frost: true }); K.slab(M, m.blue, F, 0, F.len, 2.54, 2.7, -0.08, 0.05);
var q = K.rng(40 + k); for (var y = 0.92; y < 2.4; y += 0.32) for (var s = 0.12; s < F.len - 0.2; s += 0.25) { if (q() < 0.2) continue; var pw = 0.17 + q() * 0.07, ph = 0.22 + q() * 0.08, c = K.pk(q, ['#e7e1d0', '#d8b63e', '#c4483a', '#8fb5b0', '#e2a4b4', '#ded6c2', '#5b8a6a', '#2b2b30']), ink = K.pk(q, ['#2c2a2a', '#7a2a2a', '#f0e8d4']), oy = q() * 0.05; (function (c, ink, z) { var t = { t: paint(16, 16, function (x, w, h) { R(x, c, 0, 0, w, h); R(x, ink, 2, 2, 12, 3); if (z < 0.5) R(x, ink, 4, 7, 8, 5); else for (var e = 7; e < 14; e += 2) R(x, ink, 3, e, 6 + z * 5, 1); }), c: LIT ? [1.05, 0.95, 0.8] : 0 }; if (!t.c) delete t.c; M.quad(t, F.at(s, y + oy, -0.015), F.at(s + pw, y + oy, -0.015), F.at(s + pw, y + oy + ph, -0.015), F.at(s, y + oy + ph, -0.015), { n: F.n }); })(c, ink, q()); } });
var dw = dF.len; K.slab(M, m.blue, dF, 0, 0.13, 0.14, 3.4, -0.1, 0.03); K.slab(M, m.blue, dF, dw - 0.13, dw, 0.14, 3.4, -0.1, 0.03); K.slab(M, m.blue, dF, 0, dw, 2.34, 2.52, -0.1, 0.03); K.slab(M, m.blueD, dF, 0.13, dw - 0.13, 0.17, 2.34, -0.14, -0.06); K.slab(M, m.blueD, dF, 0.1, dw - 0.1, 2.52, 3.4, -0.14, -0.07);
[[0.13, 0.27], [dw - 0.27, dw - 0.13]].forEach(function (s) { K.slab(M, m.blue, dF, s[0], s[1], 0.17, 2.34, -0.1, -0.04); }); K.slab(M, m.blue, dF, 0.13, dw - 0.13, 0.17, 0.42, -0.1, -0.04); K.slab(M, m.blue, dF, 0.13, dw - 0.13, 2.2, 2.34, -0.1, -0.04);
var dc = dw / 2, dgm = LIT ? inside(paint(16, 32, function (x, w, h) { R(x, '#e0a25a', 0, 0, w, h); R(x, '#8a4a2c', 0, 20, w, 12); R(x, '#f3efe2', 8, 9, 5, 7); }), warm * 1.1) : { t: paint(16, 32, function (x, w, h) { R(x, '#27303a', 0, 0, w, h); R(x, '#5f7182', 0, 0, w, 11); R(x, '#eceadf', 8, 11, 5, 7); }) };
function dia(k, mat, d) { var a = dF.at(dc, 0.72 + 0.62 - 0.62 * k, d), b = dF.at(dc + 0.33 * k, 1.34, d), c = dF.at(dc, 1.34 + 0.62 * k, d), e = dF.at(dc - 0.33 * k, 1.34, d), n = dF.n; M.tri(mat, a, b, c, n, n, n, [8, 31], [15, 16], [8, 0]); M.tri(mat, a, c, e, n, n, n, [8, 31], [8, 0], [1, 16]); } dia(1.13, m.pink, -0.05); dia(1, dgm, -0.043);
K.slab(M, m.white, dF, dc - 0.15, dc + 0.15, 0.52, 0.59, -0.06, -0.035); M.chain(K.flat('#c7b98a'), [dF.at(0.24, 1.12, 0), dF.at(0.24, 0.98, 0)], [0.018, 0.018], 5, { cap: true });
m.ac = { t: paint(32, 32, function (x, w, h) { R(x, '#cfcabb', 0, 0, w, h); for (var j = 4; j < 28; j += 3) R(x, '#77746b', 4, j, 24, 1); R(x, '#a39f92', 0, 28, w, 4); }) }; K.slab(M, m.ac, dF, dc - 0.33, dc + 0.33, 2.62, 3.08, -0.1, 0.32, { sub: 2, tpm: 48 });
K.slab(M, m.blue, fR, 0, fR.len, 0, 0.6, -0.1, 0.05); for (i = 0; i < 4; i++) K.slab(M, m.blueD, fR, 0.12 + i * fR.len / 4, (i + 1) * fR.len / 4 - 0.12, 0.13, 0.5, 0, 0.065); K.slab(M, m.pink, fR, 0, fR.len, 0.6, 0.66, -0.1, 0.09, { snow: true });
panes(fR, 0, fR.len, 0.66, 2.36, 4, 1, m.blue, { f: 0.09 }); K.slab(M, m.blue, fR, 0, fR.len, 1.32, 1.37, -0.04, 0.02); K.slab(M, m.blue, fR, 0, fR.len, 2.34, 2.5, -0.08, 0.07);
var tw = fR.len, tr = { t: paint(256, 64, function (x, w, h) {
R(x, LIT ? '#2a2f3c' : '#c3c9c5', 0, 0, w, h); for (var q = 0; q < w; q += 16) R(x, LIT ? '#20242e' : '#a9b0ae', q, 0, 1, h);
x.beginPath(); x.ellipse(128, 66, 122, 58, 0, 3.1416, 6.2832); x.fillStyle = LIT ? '#eed9a8' : '#d9dcd4'; x.fill(); x.save(); x.clip(); for (q = 0; q < w; q += 14) R(x, LIT ? '#cfae72' : '#b2b9b5', q, 0, 1, h); x.restore();
x.strokeStyle = '#c43a68'; x.lineWidth = 4; x.beginPath(); x.ellipse(128, 66, 122, 58, 0, 3.1416, 6.2832); x.stroke(); x.strokeStyle = '#17335f'; x.lineWidth = 2; x.beginPath(); x.ellipse(128, 66, 117, 54, 0, 3.1416, 6.2832); x.stroke();
x.fillStyle = '#1d2230'; x.beginPath(); x.arc(128, 34, 23, 0, 7); x.fill(); x.fillStyle = LIT ? '#f3e0b0' : '#dcd8c6'; x.beginPath(); x.arc(128, 34, 18, 0, 7); x.fill(); x.strokeStyle = '#3a2f2a'; x.lineWidth = 2; for (q = 0; q < 8; q++) { x.beginPath(); x.moveTo(128, 34); x.lineTo(128 + Math.cos(q * 0.785) * 18, 34 + Math.sin(q * 0.785) * 18); x.stroke(); } x.fillStyle = '#7a3a2c'; x.beginPath(); x.arc(128, 34, 6, 0, 7); x.fill(); }) };
if (LIT) { tr.lit = true; tr.c = [warm * 0.95, warm * 0.86, warm * 0.72]; } M.quad(tr, fR.at(0, 2.5, -0.02), fR.at(tw, 2.5, -0.02), fR.at(tw, 3.44, -0.02), fR.at(0, 3.44, -0.02), { n: fR.n, sub: 1 });
K.slab(M, m.blue, FR, 0.0, 6.62, 3.42, GY + 0.01, -0.14, 0.05); K.slab(M, m.blue, BS, 0.0, 4.25, 3.42, GY + 0.01, -0.14, 0.05); M.quad(m.sof, [0, 3.68, -2.4], [2.6, 3.68, -2.4], [2.6, 3.68, 0], [0, 3.68, 0], { n: [0, -1, 0] }); K.slab(M, m.pink, FR, 0.0, 6.62, 3.42, 3.46, 0, 0.062); K.slab(M, m.pink, BS, 0.0, 4.25, 3.42, 3.46, 0, 0.062);
K.slab(M, m.pil, FR, 6.62, 7.12, 0.3, 3.4, -0.1, 0.12, { sub: 3, tpm: 41 }); K.slab(M, m.gstone, FR, 6.56, 7.18, 0, 0.3, -0.1, 0.18); K.slab(M, m.gstone, FR, 6.56, 7.18, 3.4, GY, -0.1, 0.18); K.wall(M, m.stone, FR, 7.12, W, 0, GY, [], {});
K.slab(M, m.pink, BS, 4.25, 4.6, 0, 3.42, -0.1, 0.1); K.slab(M, m.blue, BS, 4.31, 4.54, 0.5, 3.2, 0.1, 0.115); K.slab(M, m.pink, BS, 4.19, 4.66, 0, 0.3, -0.1, 0.17); K.wall(M, m.smooth, BS, 4.25, 4.6, 3.42, GY, [], {});
function step(rad, y) { var N = 14, c = [2.25, -2.25], a0 = 1.5708, k, up = [0, 1, 0]; for (k = 0; k < N; k++) { var a = a0 + k / N * 1.5708, b = a0 + (k + 1) / N * 1.5708, p = [c[0] + Math.cos(a) * rad, y, c[1] + Math.sin(a) * rad], q = [c[0] + Math.cos(b) * rad, y, c[1] + Math.sin(b) * rad], na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)]; M.tri(m.concrete, [c[0], y, c[1]], p, q, up, up, up, [0, 0], [30, 4], [30, 20]); M.tri(m.concrete, p, q, [q[0], 0, q[2]], na, nb, nb, [k * 4, 0], [k * 4 + 4, 0], [k * 4 + 4, 4]); M.tri(m.concrete, p, [q[0], 0, q[2]], [p[0], 0, p[2]], na, nb, na, [k * 4, 0], [k * 4 + 4, 4], [k * 4, 4]); } }
step(2.5, 0.08); step(2.2, 0.16);
var KX = 0.3, KZ = -0.3; M.lathe(m.concrete, KX, KZ, [[0.25, 0], [0.24, 0.3], [0.16, 0.36]], 8); M.lathe(m.blueD, KX, KZ, [[0.13, 0.34], [0.1, 0.5], [0.095, 1.9], [0.09, 3.3], [0.14, 3.42], [0.17, 3.68]], 10, { rep: 2 }); [1.95, 3.0].forEach(function (y) { M.lathe(m.pink, KX, KZ, [[0.118, y], [0.118, y + 0.06]], 10); });
var PF = { C: ['111', '1..', '1..', '1..', '111'], A: ['111', '1.1', '111', '1.1', '1.1'], F: ['111', '1..', '11.', '1..', '1..'], E: ['111', '1..', '11.', '1..', '111'], J: ['..1', '..1', '..1', '1.1', '111'], U: ['1.1', '1.1', '1.1', '1.1', '111'], M: ['1...1', '11.11', '1.1.1', '1...1', '1...1'], P: ['111', '1.1', '111', '1..', '1..'], I: ['1', '1', '1', '1', '1'], N: ['1..1', '11.1', '1.11', '1..1', '1..1'], G: ['111', '1..', '1.1', '1.1', '111'], B: ['11.', '1.1', '11.', '1.1', '11.'] };
function pix(x, word, y, col, k) { var w = -1, a; word.split('').forEach(function (c) { w += PF[c][0].length + 1; }); a = Math.round((x.canvas.width - w * k) / 2); word.split('').forEach(function (c) { PF[c].forEach(function (row, q) { for (var e = 0; e < row.length; e++) if (row.charAt(e).indexOf('1') > -1) R(x, col, a + e * k, y + q * k, k, k); }); a += (PF[c][0].length + 1) * k; }); }
m.ban = { two: true, t: paint(128, 128, function (x, w, h) { R(x, '#141416', 0, 0, w, h); R(x, '#ece8dc', 6, 6, w - 12, 2); R(x, '#ece8dc', 6, h - 8, w - 12, 2); pix(x, 'CAFE', 15, '#ece8dc', 4); pix(x, 'JUMPING', 50, '#ece8dc', 4); pix(x, 'BEAN', 85, '#ece8dc', 6); }) };
var bnF = { u: [DG, 0, DG], n: [-DG, 0, DG] }; function bA(s, y) { return [KX + 0.1 + DG * s, y, KZ + 0.1 * 0 + DG * s + 0.1]; } M.quad(m.ban, bA(0.0, 2.55), bA(0.76, 2.55), bA(0.76, 3.37), bA(0.0, 3.37), { n: bnF.n }); M.chain(m.iron, [bA(-0.05, 3.38), bA(0.8, 3.38)], [0.014, 0.014], 4, {});
var IW = paint(256, 128, function (x, w, h) {
R(x, '#c2552e', 0, 0, w, h); speck(x, w, h, '#c2552e', 300, r, 0.9, 1.08, 8); R(x, '#8c3a22', 0, 98, w, 30); R(x, '#5a2618', 0, 97, w, 2);
[[10, 30, 22, 28], [38, 24, 16, 20], [40, 52, 14, 16], [62, 28, 26, 34], [214, 26, 20, 26], [238, 40, 14, 18]].forEach(function (f, k) { R(x, '#2a1c14', f[0] - 2, f[1] - 2, f[2] + 4, f[3] + 4); var c = ['#e4d5ad', '#6f9a9a', '#d9b04a', '#3f5d7a', '#c98f9d', '#8fa05c'][k]; R(x, c, f[0], f[1], f[2], f[3]); R(x, sh(c, 0.55), f[0] + 4, f[1] + f[3] * 0.35, f[2] - 8, f[3] * 0.4); });
R(x, '#23262a', 104, 14, 96, 26); for (var q = 0; q < 6; q++) { R(x, '#d8d4c4', 109, 18 + q * 3.4, 18 + (q * 7) % 12, 1); R(x, '#d8d4c4', 142, 18 + q * 3.4, 16 + (q * 5) % 14, 1); R(x, '#c9a24a', 176, 18 + q * 3.4, 12 + (q * 3) % 9, 1); }
R(x, '#5a3820', 104, 58, 96, 3); R(x, '#5a3820', 104, 76, 96, 3); for (q = 0; q < 22; q++) { R(x, K.pk(r, ['#e8e2d2', '#7a4a2a', '#c9a24a', '#3f6a5a', '#b0412e']), 106 + q * 4.2, 51 + (q % 3), 3, 7 - (q % 3)); R(x, K.pk(r, ['#e8e2d2', '#4a2a1a', '#a9b8ba', '#d8b46a']), 106 + q * 4.2, 69 + (q % 2), 3, 7 - (q % 2)); }
});
var wk = warm, wm = inside(IW, wk * 0.86), fl = inside(paint(64, 64, function (x, w, h) { for (var q = 0; q < 8; q++) R(x, sh('#8a5a38', 0.8 + r() * 0.35), 0, q * 8, w, 7); }), wk * 0.6), ce = inside(paint(8, 8, function (x) { R(x, '#cbb795', 0, 0, 8, 8); }), wk * 0.62), sw = inside(paint(64, 64, function (x, w, h) { R(x, '#b04c2a', 0, 0, w, h); R(x, '#7f341e', 0, 48, w, 16); R(x, '#2a1c14', 18, 12, 24, 22); R(x, '#d9c998', 20, 14, 20, 18); R(x, '#5a7a86', 24, 19, 12, 8); }), wk * 0.7);
M.quad(wm, [0.5, 0.15, -5.1], [7.0, 0.15, -5.1], [7.0, 3.35, -5.1], [0.5, 3.35, -5.1], { n: [0, 0, 1], sub: 2 }); [[fl, 0.15, 1], [ce, 3.38, -1]].forEach(function (q) { var y = q[1], up = [0, q[2], 0];
M.quad(q[0], [2.25, y, -5.1], [7.0, y, -5.1], [7.0, y, -0.1], [2.25, y, -0.1], { n: up, uv: [0, 0, 128, 128], sub: 1.2 }); M.quad(q[0], [0.2, y, -5.1], [2.25, y, -5.1], [2.25, y, -2.25], [0.2, y, -2.25], { n: up, uv: [0, 0, 64, 64], sub: 1.2 }); M.tri(q[0], [0.95, y, -1.95], [1.95, y, -0.95], [2.25, y, -2.25], up, up, up, [0, 0], [32, 32], [32, 0]); });
M.quad(sw, [6.98, 0.15, -5.1], [6.98, 0.15, -0.1], [6.98, 3.35, -0.1], [6.98, 3.35, -5.1], { n: [-1, 0, 0], sub: 2 }); M.quad(sw, [0.5, 0.15, -4.4], [0.5, 0.15, -5.1], [0.5, 3.35, -5.1], [0.5, 3.35, -4.4], { n: [1, 0, 0] });
var cnt = inside(paint(64, 32, function (x, w, h) { R(x, '#4a2c1a', 0, 0, w, h); for (var q = 0; q < 8; q++) R(x, '#5f3a22', q * 8 + 1, 6, 6, 24); R(x, '#d6c9a8', 0, 0, w, 4); }), wk * 0.75), ch = inside(paint(8, 8, function (x) { R(x, '#b9bcbe', 0, 0, 8, 8); R(x, '#5d6063', 0, 5, 8, 3); }), wk * 0.8), wd = inside(paint(8, 8, function (x) { R(x, '#7a4a2a', 0, 0, 8, 8); }), wk * 0.75), dkc = inside(paint(8, 8, function (x) { R(x, '#2c1c14', 0, 0, 8, 8); }), wk * 0.8);
M.box(cnt, 2.9, 6.0, 0.15, 1.2, -4.3, -3.7, { sub: 2 }); M.box(ch, 3.4, 4.2, 1.2, 1.62, -4.2, -3.8, {}); M.lathe(ch, 5.2, -4.0, [[0.09, 1.2], [0.1, 1.5], [0.03, 1.58]], 8);
function tbl(x, z) { M.disc(wd, x, 0.88, z, 0.34, 12); M.chain(dkc, [[x, 0.87, z], [x, 0.17, z]], [0.03, 0.03], 5, {}); M.lathe(inside(paint(4, 4, function (q) { R(q, '#efe9da', 0, 0, 4, 4); }), wk), x + 0.12, z, [[0.03, 0.88], [0.045, 0.96]], 7); }
function seat(x, z, s) { M.box(dkc, x - 0.19, x + 0.19, 0.58, 0.62, z - 0.19, z + 0.19, {}); [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(function (l) { M.chain(dkc, [[x + l[0], 0.6, z + l[1]], [x + l[0], 0.16, z + l[1]]], [0.015, 0.015], 4, {}); }); M.box(dkc, x + s * 0.17 - 0.015, x + s * 0.17 + 0.015, 0.8, 1.05, z - 0.18, z + 0.18, {}); }
tbl(3.55, -1.15); tbl(5.45, -1.25); seat(2.95, -1.15, -1); seat(4.15, -1.15, 1); seat(4.85, -1.25, -1); seat(6.05, -1.25, 1); tbl(1.4, -3.1);
[[3.5, -1.3], [5.4, -1.4], [4.4, -3.2], [2.2, -3.1]].forEach(function (p) { M.chain(dkc, [[p[0], 3.36, p[1]], [p[0], 2.62, p[1]]], [0.008, 0.008], 4, {}); M.lathe(inside(paint(4, 4, function (q) { R(q, '#ffdf9a', 0, 0, 4, 4); }), LIT ? (OPEN ? 1.15 : 0.5) : 0.9), p[0], p[1], [[0.15, 2.42], [0.1, 2.56], [0.03, 2.64]], 9); if (LIT) GLO.push([p[0], 2.46, p[1], 0.45, [255, 196, 110], OPEN ? 0.4 : 0.14]); });
m.bench = { t: paint(64, 16, function (x, w, h) { R(x, '#b98a3e', 0, 0, w, h); for (var q = 0; q < 26; q++) R(x, K.pk(r, ['#3a2a1c', '#e0b85a', '#8a3a24', '#40584a']), r() * w, r() * h, 2 + r() * 6, 1 + r() * 2); }) };
M.box(m.bench, 3.3, 6.1, 0.4, 0.46, 0.18, 0.55, { sub: 1, tpm: 40 }); M.box(m.bench, 3.3, 6.1, 0.52, 0.86, 0.13, 0.17, { sub: 1, tpm: 40 }); [3.45, 4.7, 5.95].forEach(function (x) { M.box(m.iron, x - 0.03, x + 0.03, 0, 0.4, 0.2, 0.5, {}); M.box(m.iron, x - 0.02, x + 0.02, 0.4, 0.84, 0.11, 0.15, {}); });
OCC.push([3.3, 6.1, 0.38, 0.46, 0.18, 0.55]);
m.can = { t: paint(128, 64, function (x, w, h) { R(x, '#2a1a12', 0, 0, w, h); for (var q = 0; q < 32; q++) R(x, sh('#c25a2a', 0.85 + (q % 2) * 0.2), q * 4, 0, 3, h); R(x, '#c25a2a', 0, 0, w, 6); R(x, '#c25a2a', 0, 56, w, 8); R(x, '#2f6b4a', 0, 12, w, 17); x.translate(w, 0); x.scale(-1, 1); x.fillStyle = '#f0e2b8'; x.font = 'bold 14px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PILSEN', 32, 21, 46); x.fillText('PILSEN', 96, 21, 46); }) };
M.lathe(m.can, 2.95, 2.45, [[0.24, 0], [0.27, 0.45], [0.3, 0.86], [0.27, 0.9]], 14, { rep: 1 }); M.disc(m.black, 2.95, 0.84, 2.45, 0.26, 12); OCC.push([2.75, 3.15, 0, 0.85, 2.25, 2.65]);
function planter(x, z, s) { M.box(m.wood, x - 0.28 * s, x + 0.28 * s, 0, 0.55 * s, z - 0.24 * s, z + 0.24 * s, {}); var q = K.rng(x * 9 + 2), k; for (k = 0; k < (env.bare ? 9 : 16); k++) { var a = q() * 6.28, h = 0.25 + q() * 0.35; M.chain(env.bare ? m.bark : K.leaf || (K.leaf = K.flat('#4f7a34', 80)), [[x + Math.cos(a) * 0.08, 0.5 * s, z + Math.sin(a) * 0.08], [x + Math.cos(a) * 0.18, 0.5 * s + h * 0.7, z + Math.sin(a) * 0.18], [x + Math.cos(a) * 0.3, 0.5 * s + h * (env.bare ? 1.1 : 0.7), z + Math.sin(a) * 0.3]], env.bare ? [0.008, 0.006, 0.003] : [0.012, 0.05, 0.006], 3, {}); } if (env.snow) M.quad(m.lump, [x - 0.24 * s, 0.56 * s, z - 0.2 * s], [x + 0.24 * s, 0.56 * s, z - 0.2 * s], [x + 0.24 * s, 0.57 * s, z + 0.2 * s], [x - 0.24 * s, 0.57 * s, z + 0.2 * s], { n: [0, 1, 0] }); }
planter(2.68, 0.36, 1); planter(6.55, 0.5, 0.9);
m.dne = { t: paint(64, 64, function (x, w, h) { R(x, '#e4e4e0', 0, 0, w, h); x.fillStyle = '#b81f2c'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); R(x, '#eeeeea', 10, 26, 44, 12); x.fillStyle = '#eeeeea'; x.font = 'bold 11px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DO NOT', 32, 17, 40); x.fillText('ENTER', 32, 48, 36); [['#2b2b2e', 5, 54, 9, 6], ['#d8b63e', 18, 55, 6, 6], ['#3f7a9a', 27, 56, 6, 5], ['#2b2b2e', 44, 55, 9, 6]].forEach(function (q) { R(x, q[0], q[1], q[2], q[3], q[4]); }); }) };
K.post(M, -2.7, -5.6, 2.95, m.dne, 0.76, 0.76, 0.35, m.pole); m.stk = K.flat('#d9d4c4'); [[1.3, '#d8b63e'], [1.5, '#c4483a'], [1.72, '#dfe0da'], [1.05, '#5b8a6a']].forEach(function (q) { M.box(K.flat(q[1]), -2.735, -2.665, q[0], q[0] + 0.1, -5.635, -5.565, {}); });
m.nm = { t: paint(128, 32, function (x, w, h) { R(x, '#166044', 0, 0, w, h); R(x, '#dfe6e0', 0, 0, w, 1); R(x, '#dfe6e0', 0, h - 1, w, 1); x.fillStyle = '#eef2ee'; x.font = 'bold 17px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S BISHOP ST', w / 2, h / 2 + 1, 116); }) }; K.post(M, -13.0, 2.5, 3.1, m.nm, 1.15, 0.28, 0.3, m.nm);
K.tree(M, 12.6, 2.45, 7.2, 21); K.tree(M, 22.5, 2.4, 7.6, 5); K.tree(M, 32.5, 2.4, 7, 9); K.tree(M, 8.5, 16.7, 7.4, 13); K.tree(M, 19.5, 16.7, 7.2, 31); K.tree(M, 30, 16.7, 7.6, 17);
K.lamp(M, 17.6, 2.85, 1, GLO); K.lamp(M, 5.0, 16.15, -1, GLO); K.lamp(M, 26, 16.15, -1, GLO); K.lamp(M, -2.75, -19, -1, GLO);
var NX = W, NW = 6.5, NB = K.face(NX, -0.12, 1, 0, 0, 1), EA = 8.9, PK = 12.2;
var nh = [[0.75, 2.75, 0.95, 2.75], [4.2, 5.4, 0.1, 2.75], [1.0, 2.0, 5.0, 6.75], [2.75, 3.75, 5.0, 6.75], [4.5, 5.5, 5.0, 6.75], [2.05, 2.95, 8.15, 9.75], [3.55, 4.45, 8.15, 9.75]];
K.wall(M, m.goth, NB, 0, NW, 0, EA, nh, { sub: 1 }); nh.forEach(function (h, k) { if (k > 4) return; K.window(M, NB, h[0], h[1], h[2], h[3], { sill: k - 1 ? m.gstone : 0, lintel: m.gstone, frame: k > 1 ? m.white : m.iron, p: k ? 0.35 : 1, depth: 0.2 }); });
(function () { for (var k = 0; k < 13; k++) { var a = k / 13, b = (k + 1) / 13, s = a * NW, e = b * NW, t = function (q) { return EA + (PK - EA) * (1 - Math.abs(q * 2 - 1)); }, n = NB.n; M.tri(m.goth, NB.at(s, EA, 0), NB.at(e, EA, 0), NB.at(e, t(b), 0), n, n, n, [s * 40, -EA * 40], [e * 40, -EA * 40], [e * 40, -t(b) * 40]); M.tri(m.goth, NB.at(s, EA, 0), NB.at(e, t(b), 0), NB.at(s, t(a), 0), n, n, n, [s * 40, -EA * 40], [e * 40, -t(b) * 40], [s * 40, -t(a) * 40]); } })();
nh.forEach(function (h, k) { if (k < 5) return; K.slab(M, m.gstone, NB, h[0] - 0.12, h[1] + 0.12, h[2] - 0.12, h[3] + 0.14, 0, 0.05); M.quad(K.pane(0.4), NB.at(h[0], h[2], 0.06), NB.at(h[1], h[2], 0.06), NB.at(h[1], h[3], 0.06), NB.at(h[0], h[3], 0.06), { n: NB.n }); K.slab(M, m.white, NB, h[0], h[1], (h[2] + h[3]) / 2 - 0.03, (h[2] + h[3]) / 2 + 0.03, 0.05, 0.08); });
[[0, PK - 3.1], [1, PK]].forEach(function (q, k) { }); [[0.02, EA, NW / 2, PK], [NW - 0.02, EA, NW / 2, PK]].forEach(function (q) { M.chain(m.gstone, [NB.at(q[0], q[1], 0.05), NB.at(q[2], q[3], 0.05)], [[0.16, 0.13], [0.16, 0.13]], 4, { axis: [0, 0, 1], sq: 1, cap: true }); });
[[0.0, 10.3], [NW, 10.3], [NW / 2, 13.3]].forEach(function (q) { var p = NB.at(q[0], 0, 0.05); M.lathe(m.gstone, p[0], p[2], [[0.24, q[1] - 1.8], [0.24, q[1] - 0.8], [0.3, q[1] - 0.72], [0.2, q[1] - 0.6], [0.02, q[1]]], 6, {}); }); K.slab(M, m.gstone, NB, 0, NW, 3.3, 3.62, 0, 0.12, { snow: true }); K.slab(M, m.gstone, NB, 0, NW, EA - 1.1, EA - 0.95, 0, 0.07); K.slab(M, m.gstone, NB, 0, NW, 0, 0.6, 0, 0.06);
OCC.push([NX, NX + NW, 0, EA, -14, -0.12]);
M.quad(m.dome, [NX, EA, -0.1], [NX, EA, -14], [NX + NW / 2, PK, -14], [NX + NW / 2, PK, -0.1], { n: [-0.7, 0.7, 0], sub: 3, uv: [0, 0, 512, 128] }); K.wall(M, m.goth, K.face(NX, 0, 0, -1, -1, 0), 0.12, 14, 7.9, EA, [], { sub: 2 });
var b1 = K.brick('#8a5a40', '#6d5444', 0.25), b2 = K.brick('#a58a68', '#8a765c', 0.16), b3 = K.brick('#5f3a34', '#4a302c', 0.28), b4 = K.brick('#93705a', '#75604f', 0.2), gs = K.stone('#a99b84', true);
[[14.4, 7.4, 8.6, b2, 3, 1], [21.8, 6.6, 11.4, b1, 3, 0], [28.4, 7.6, 10.2, b3, 3, 1], [36, 7, 8.4, b4, 3, 0], [43, 8, 11.6, b1, 3, 1]].forEach(function (h) { K.house(M, K.face(h[0], 0, 1, 0, 0, 1), h[1] - 0.05, h[2], { mat: h[3], trim: m.gstone, n: h[4], shop: h[5] }); OCC.push([h[0], h[0] + h[1], 0, h[2], -12, -0.1]); });
[[2, 7.4, 10.4, b3, 3, 1], [9.4, 7, 8.6, b4, 3, 0], [16.4, 7.6, 11.2, b2, 3, 1], [24, 6.8, 9.2, b1, 3, 0], [30.8, 7.4, 11.4, b3, 3, 1], [38.2, 8, 8.6, b2, 3, 0]].forEach(function (h) { K.house(M, K.face(h[0] + h[1], 19, -1, 0, 0, -1), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: h[4], shop: h[5] }); });
[[-15.6, 9, 9.8, b1, 3], [-15.6, 8, 8.4, b4, 3], [-15.6, 9, 10.6, b3, 3]].forEach(function (h, k) { K.house(M, K.face(h[0], -9 * k - 9.1 + (k > 1 ? 1 : 0), 0, 1, 1, 0), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: h[4] }); });
[[-20.2, 7, 7.6, b3], [-27.2, 7, 9.4, b2], [-34.2, 8, 8.2, b1]].forEach(function (h) { K.house(M, K.face(0, h[0], 0, -1, -1, 0), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: 3 }); });
m.gym = { t: paint(16, 64, function (x, w, h) { R(x, LIT ? '#9fd2ee' : '#6aa3c4', 0, 0, w, h); x.fillStyle = '#17324a'; x.font = 'bold 13px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['G', 'Y', 'M'].forEach(function (c, k) { x.fillText(c, 8, 14 + k * 18); }); }), lit: LIT, two: true }; M.quad(m.gym, [-0.9, 3.2, -26], [-0.2, 3.2, -26], [-0.2, 5.6, -26], [-0.9, 5.6, -26], { n: [0, 0, 1] }); if (LIT) GLO.push([-0.55, 4.4, -25.9, 1.6, [120, 190, 235], 0.25]);
[[10.4, 4.35, 1.5708, '#2b2f36'], [16.0, 4.38, 1.5708, '#7f868c'], [22.4, 4.3, 1.5708, '#5e2a26'], [28.4, 4.35, 1.5708, '#3c4a5c'], [9.5, 14.65, -1.5708, '#b9b7ae'], [15.6, 14.6, -1.5708, '#2f4a44'], [26.5, 14.65, -1.5708, '#33363c'], [-4.35, -14, 0, '#a7a9a8'], [-4.3, -20.5, 0, '#30405a']].forEach(function (c) { var f = M.n; M.append(K.car(c[3], 'car')); var ca = Math.cos(c[2]); M.place(f, c[0], K.ROAD, c[1], Math.abs(ca) > 0.5 ? -1.5708 : (c[2] > 0 ? 3.14159 : 0), 1); var sx = Math.abs(ca) > 0.5 ? 0.95 : 2.3, sz = Math.abs(ca) > 0.5 ? 2.3 : 0.95; OCC.push([c[0] - sx, c[0] + sx, K.ROAD + 0.25, 1.0, c[1] - sz, c[1] + sz]); });
var AMB;
if (NT) {
AMB = { c: [0.2, 0.21, 0.3], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
light([1.8, 5.4, 9.2], [1, 0.76, 0.46], 3.05, 19, {}); light([-8.4, 7.4, 5.6], [1, 0.78, 0.5], 1.15, 20, {}); light([5.0, 7.7, 14.1], [1, 0.78, 0.5], 1.7, 17, {}); light([17.6, 7.7, 4.9], [1, 0.78, 0.5], 2.0, 15, {}); light([26, 7.7, 14.1], [1, 0.78, 0.5], 1.7, 17, { no: true }); light([-2.9, 7.6, -20], [1, 0.8, 0.56], 1.8, 15, { no: true });
light([0.9, 3.3, -0.8], [1, 0.74, 0.44], 1.5, 4.6, { no: true }); light([4.3, 1.9, 1.1], [1, 0.62, 0.32], 1.0, 4.4, { no: true });
} else if (DK) {
AMB = { c: [0.36, 0.33, 0.44], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] };
light([4000, 900, 2600], env.gray ? [0.8, 0.76, 0.86] : [1, 0.52, 0.32], env.gray ? 0.2 : 0.62, 1e6, {}); light([-6.5, 9.2, 8.5], [1, 0.74, 0.42], 1.3, 22, {}); light([17.6, 7.7, 4.9], [1, 0.78, 0.5], 1.2, 14, {}); light([1.0, 3.2, -0.9], [1, 0.72, 0.42], 1.0, 3.6, { no: true }); light([4.3, 2.0, 0.8], [1, 0.62, 0.32], 1.2, 4.2, { no: true });
} else if (env.gray) { AMB = { c: [0.66, 0.69, 0.75], up: [-0.12, -0.12, -0.12], dn: [0.1, 0.1, 0.11] }; light([-2600, 3600, 2600], [1, 0.96, 0.9], 0.3, 1e6, {}); }
else { AMB = { c: [0.55, 0.6, 0.69], up: [-0.08, -0.08, -0.08], dn: [0.04, 0.04, 0.04] }; light([-3600, 3900, 1500], [1, 0.93, 0.78], 0.92, 1e6, {}); light([0, 1.0, 6], [1, 0.95, 0.85], 0.12, 16, { no: true }); }
[[10.4, 4.35], [16.0, 4.38], [22.4, 4.3], [28.4, 4.35], [9.5, 14.65], [15.6, 14.6], [26.5, 14.65]].forEach(function (c) { K.shadow(M, c[0], c[1], 2.9, 1.35, K.ROAD + 0.01); }); [[2.95, 2.45, 0.5, 0.5], [4.7, 0.4, 1.9, 0.5], [2.68, 0.36, 0.5, 0.45], [6.55, 0.5, 0.45, 0.4], [0.3, -0.3, 0.45, 0.45]].forEach(function (c) { K.shadow(M, c[0], c[1], c[2], c[3], 0.014); });
M.bake(LI, AMB, OCC); G.bake(LI, { c: LIT ? [0.8, 0.8, 0.9] : [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
var N = A.people, UP2 = 1.5708, WM = env.cold ? 'w' : 'c', inL = [{ p: [3.5, 2.5, -1.2], c: [2.0 * warm, 1.45 * warm, 0.85 * warm], r: 4 }, { p: [5.4, 2.4, -1.4], c: [2.0 * warm, 1.45 * warm, 0.85 * warm], r: 4 }, { p: [4.2, 2.4, -3.0], c: [1.5 * warm, 1.1 * warm, 0.7 * warm], r: 4 }];
A.friend({ x: 4.15, z: 0.38, face: UP2 + 0.15, y0: 0, body: { look: WM + '2', pose: 'sitback', s: 3, y: { seat: 0.46, table: 0.75, turn: -0.3 } } });
A.friend({ x: 7.5, z: 1.15, face: 2.3, y0: 0, body: { look: WM + '6', pose: env.cold ? 'cold' : 'phone', s: 8 } });
var PS = K.passers(N, WM, env.late); PS.add({ ax: 'x', x: 34, z: 2.25, dir: -1, len: 60, at: -14, every: 74, look: 5 }); PS.add({ ax: 'x', x: -26, z: 2.65, dir: 1, len: 64, at: -46, every: 97, look: 10 }); PS.add({ ax: 'z', x: -2.0, z: -34, dir: 1, len: 32, at: -20, every: 83, look: 1 });
if (!env.late) N.push({ id: 'g1', name: '', x: 12.1, z: 0.32, y0: 0, face: 1.35, hh: 1.7, body: { look: WM + 11, pose: 'wall', s: 6, y: { cold: env.cold, cup: 'paper' } } });
function reg(id, x, z, face, look, pose, y) { N.push({ id: id, name: '', x: x, z: z, y0: 0.15, face: face, hh: 1.7, lamps: inL, only: true, body: { look: look, pose: pose, s: N.length * 3.1 + 1, y: y || {} } }); }
if (OPEN) { reg('in1', 2.98, -1.15, 0.1, 'c3', 'sittable', { seat: 0.46, table: 0.75 }); reg('in2', 4.12, -1.15, 3.1, 'c7', 'sittalk', { seat: 0.46, table: 0.75 }); reg('in3', 6.02, -1.25, 3.0, 'c9', 'phone', { seat: 0.46, table: 0.75 }); N[N.length - 1].body.pose = 'sittable'; reg('in4', 4.7, -4.55, UP2, 'c10', 'stand'); }
N.forEach(function (p) { if (p.y0) return; K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var TR = K.traffic(LI, AMB);
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, roadY: K.ROAD, dz: 5.5, run: function (D, t, late) { PS.run(t, late); },
mover: TR.mover, clear: TR.clear,
shots: [
{ n: L('la esquina', 'the corner'), cam: [-13.6, 16.5, 1.65, 1.9, -1.6, 5.35, 318] },
{ n: L('la puerta', 'the door'), cam: [-2.5, 4.9, 1.55, 2.75, -1.1, 1.85, 250] },
{ n: L('por la 18', 'down 18th'), cam: [0.7, 1.75, 1.6, 14, 1.9, 2.5, 225] }
],
info: { spawn: [-6, 4, 0], x0: -46, x1: 60, spots: {}, looks: [] }
};
};
})();
(function () {
if (window.__vicWhistle) return;
window.__vicWhistle = function (A) {
var E = A.E, env = A.env, OPEN = A.open, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, pk = K.pk, r = K.rng(1854), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, i, W = 16.4, BY = 4.35;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
var ST = 48;   // texels per meter; the sheet is 10.7 m wide and 5.3 m tall
m.field = { t: paint(512, 256, function (x, w, h) {
var im = x.createImageData(w, h), d = im.data, P = [], y = h + 4, q = K.rng(77);
var C = [[190, 171, 141], [180, 159, 127], [197, 181, 153], [168, 145, 115], [159, 129, 99], [177, 161, 137], [153, 121, 91], [184, 161, 126]];   // one family of tan stone, a few browner ones
while (y > -14) {
var low = y > h - 118, gh = low ? 13 + q() * 8 : 6.5 + q() * 4.5, gw = low ? 24 : 27, n = Math.round(w / gw), o = q() * gw;
for (var a = 0; a < n; a++) { var big = q() < (low ? 0.2 : 0.12) ? 1.45 : 1, an = (q() - 0.5) * (low ? 1.3 : 0.6), c = C[Math.floor(q() * 8)], f = 0.92 + q() * 0.14; P.push({ x: (o + (a + (q() - 0.5) * 0.7) * w / n + w) % w, y: y + (q() - 0.5) * gh * 0.8, a: gw * 0.62 * big * (0.7 + q() * 0.6), b: gh * 0.62 * big * (0.75 + q() * 0.5), c: Math.cos(an), s: Math.sin(an), k: [c[0] * f, c[1] * f, c[2] * f], g: q() * 6.28, m: 0.1 + q() * 0.22 }); }
y -= gh;
}
for (var j = 0; j < h; j++) {
var near = P.filter(function (p) { return Math.abs(p.y - j) < 34; });
for (var e = 0; e < w; e++) {
var d1 = 1e9, d2 = 1e9, b = null, bu = 0, bv = 0;
for (var t = 0, ex = e + Math.sin(j * 0.7 + e * 0.23) * 1.1, jy = j + Math.sin(e * 0.52 + j * 0.31) * 0.9; t < near.length; t++) { var p = near[t], dx = ex - p.x, dy = jy - p.y; if (dx > w / 2) dx -= w; if (dx < -w / 2) dx += w; var u = (dx * p.c + dy * p.s) / p.a, v = (dy * p.c - dx * p.s) / p.b, au = Math.abs(u), av = Math.abs(v), dd = 0.5 * (au + av) + 0.5 * Math.max(au, av); dd *= dd; if (dd < d1) { d2 = d1; d1 = dd; b = p; bu = u; bv = v; } else if (dd < d2) d2 = dd; }
var gap = Math.sqrt(d2) - Math.sqrt(d1), z = (j * w + e) * 4, l, col;
if (gap < 0.05) { l = bv < 0 ? 0.68 : 0.78; col = [150, 134, 110]; }   // the joint: a narrow shadow, not a black outline
else {
l = 1.0 - bv * 0.13 - bu * 0.04 + (Math.cos(b.g) * bu + Math.sin(b.g) * bv > b.m ? -0.08 : 0.03) + (Math.sin(bv * 9 + bu * 2 + b.g * 3) > 0.72 ? -0.07 : 0) + (q() - 0.5) * 0.08; if (gap < 0.15) l *= bv > 0 ? 0.87 : 1.03; col = b.k;
}
l *= 1 - Math.max(0, (j - h + 16) / 16) * 0.22;
d[z] = Math.min(255, col[0] * l); d[z + 1] = Math.min(255, col[1] * l); d[z + 2] = Math.min(255, col[2] * l); d[z + 3] = 255;
}
}
x.putImageData(im, 0, 0);
}) };
var RED = '#a63a2e';
m.red = { t: paint(64, 64, function (x, w, h) { R(x, RED, 0, 0, w, h); speck(x, w, h, RED, 130, r, 0.86, 1.1, 5); for (var q = 0; q < 10; q++) { x.globalAlpha = 0.16; R(x, '#4a120e', r() * w, r() * 40, 1, 8 + r() * 26); } x.globalAlpha = 1; }) };
m.rb = { t: paint(128, 64, function (x, w, h) { R(x, '#a99a88', 0, 0, w, h); for (var j = 0; j < 16; j++) for (var q = -1; q < 14; q++) { var bx = q * 9.142 + (j % 2) * 4.5, c = r() < 0.2 ? pk(r, ['#4a3a38', '#5a4644', '#3e3434']) : pk(r, ['#96493a', '#a35242', '#8a4032', '#9c5a48']); R(x, c, bx, j * 4, 8, 3); if (r() < 0.6) R(x, sh(c, 1.14), bx, j * 4, 8, 1); } }) };
m.sold = { t: paint(128, 16, function (x, w, h) { R(x, '#a99a88', 0, 0, w, h); for (var q = 0; q < 32; q++) { var c = r() < 0.16 ? '#54413e' : pk(r, ['#96493a', '#a35242', '#8a4032', '#a85f4c']); R(x, c, q * 4, 1, 3, 14); R(x, sh(c, 1.18), q * 4, 1, 3, 1); R(x, sh(c, 0.75), q * 4 + 2, 2, 1, 13); } }) };
m.sill = K.stone('#b9ab92', false); m.cream = K.brick('#cbbfa6', '#b9ad95', 0.08, 0.02); m.slate = K.flat('#4d5a66', 60);
m.clap = { t: paint(32, 64, function (x, w, h) { R(x, '#a7b6c4', 0, 0, w, h); for (var j = 0; j < h; j += 8) { R(x, '#6f7f8e', 0, j, w, 1); R(x, '#bccad6', 0, j + 1, w, 2); } speck(x, w, h, '#a7b6c4', 50, r, 0.9, 1.05, 5); }) };
m.rope = { t: paint(32, 16, function (x, w, h) { R(x, sh(RED, 0.62), 0, 0, w, h); for (var q = -2; q < 8; q++) { x.strokeStyle = sh(RED, 1.18); x.lineWidth = 2; x.beginPath(); x.moveTo(q * 8, 14); x.quadraticCurveTo(q * 8 + 6, 12, q * 8 + 8, 2); x.stroke(); } R(x, sh(RED, 1.1), 0, 0, w, 1); R(x, sh(RED, 0.5), 0, 15, w, 1); }) };
function iron(wide) {
return { t: paint(wide ? 64 : 32, 256, function (x, w, h) {
R(x, RED, 0, 0, w, h); speck(x, w, h, RED, 180, r, 0.88, 1.08, 4); var e = wide ? 7 : 4, D = sh(RED, 0.55), H2 = sh(RED, 1.28), q;
for (q = e; q < w - e; q += wide ? 6 : 5) { R(x, D, q, 40, 1, 128); R(x, H2, q + 1, 40, 1, 128); }
for (q = 0; q < 16; q++) { x.globalAlpha = 0.6; R(x, pk(r, ['#6f2018', '#c07a6a']), e + r() * (w - 2 * e), 44 + r() * 118, 1, 3 + r() * 10); } x.globalAlpha = 1;
R(x, H2, 0, 8, w, 2); R(x, D, 0, 11, w, 2); R(x, D, e, 14, w - 2 * e, 20); x.strokeStyle = H2; x.lineWidth = 1.4; for (q = 0; q < 6; q++) { x.beginPath(); x.ellipse(w / 2 + Math.cos(q * 1.047) * w * 0.17, 24 + Math.sin(q * 1.047) * 5, w * 0.1, 3, q * 1.047, 0, 7); x.stroke(); } R(x, H2, 0, 36, w, 2); R(x, D, 0, 38, w, 1);
if (wide) { R(x, '#8b8178', 8, 158, w - 16, 14); R(x, '#5f564f', 8, 172, w - 16, 1); R(x, '#a59b90', 8, 158, w - 16, 1); }
R(x, H2, 0, 176, w, 2); R(x, D, 0, 178, w, 1); if (wide) { for (q = 7; q < w - 8; q += 7) { R(x, D, q, 182, 1, 40); R(x, H2, q + 1, 182, 1, 40); } } else for (var j = 0; j < 4; j++) for (q = 0; q < 2; q++) { R(x, D, 4 + q * 13, 184 + j * 11, 11, 9); R(x, H2, 6 + q * 13, 186 + j * 11, 8, 6); }
R(x, H2, 0, 226, w, 2); R(x, D, 0, 229, w, 2); R(x, sh(RED, 0.8), 0, 240, w, 16); x.globalAlpha = 0.6; for (q = 0; q < 26; q++) R(x, '#b9aa9a', r() * w, 236 + r() * 20, 1 + r() * 4, 1 + r() * 2); x.globalAlpha = 1;
}) };
}
m.colA = iron(false); m.colB = iron(true);
m.lat = { two: true, t: paint(64, 64, function (x, w, h) { x.strokeStyle = '#141416'; x.lineWidth = 1.25; for (var q = -64; q < 64; q += 16) { x.beginPath(); x.moveTo(q, 64); x.lineTo(q + 64, 0); x.moveTo(q, 0); x.lineTo(q + 64, 64); x.stroke(); } }) };
m.grate = { two: true, t: paint(32, 32, function (x, w, h) { for (var q = 0; q < 32; q += 4) R(x, '#1a1a1d', q, 0, 2, h); R(x, '#1a1a1d', 0, 0, w, 2); R(x, '#1a1a1d', 0, 15, w, 2); }) };
var ZC = 3.3, ZN = 15.7, CX0 = -31, CX1 = -22.4;   // 18th street crosses far to the left
K.road(M, -60, 60, ZC, ZN); K.road(M, CX0, CX1, -40, ZC, 2.5); K.road(M, CX0, CX1, ZN, 40, 3);
K.pave(M, CX1, 60, 0, ZC); K.pave(M, -60, CX0, 0, ZC, 2.5); K.pave(M, CX1, 60, ZN, 19, 1.8); K.pave(M, -60, CX0, ZN, 19, 2.5);
K.curb(M, 'z+', CX1, 60, ZC); K.curb(M, 'z+', -60, CX0, ZC); K.curb(M, 'z-', CX1, 60, ZN); K.curb(M, 'z-', -60, CX0, ZN);
m.paver = K.brick('#8d6a5c', '#7d7168', 0.25, 0.1); K.flatQ(M, m.paver, -16, 34, 2.62, 3.12, 0.008, { uv: [0, 0, 2000, 20], sub: 1 });   // the strip of pavers along the curb
for (i = -20; i < 58; i += 5) K.flatQ(M, m.line, i, i + 5, 9.38, 9.68, K.ROAD + 0.005, { sub: 2.5 });
K.cross(M, 'x', CX0 + 0.4, CX1, 0.4, 2.9); K.cross(M, 'z', ZC + 0.5, ZN - 0.3, -21.6, -19.2);
K.bank(M, -14, 2, ZC + 0.32, 'x', 3); K.bank(M, 10.8, 34, ZC + 0.32, 'x', 18); K.bank(M, -14, 32, ZN - 0.35, 'x', 5);
K.drift(M, 11.2, 15.6, 0.05, 0.6); K.drift(M, -13, -4, 0.05, 0.9); K.drift(M, 0.6, 5.2, 2.4, 3.2); K.drift(M, 10.6, 21, 2.3, 3.2); K.drift(M, -16, -7, 2.3, 3.2); K.drift(M, 19, 27, 0.05, 0.8);
[[1.3, 2.0, 0.5], [6.4, 1.7, 0.35], [9.9, 2.2, 0.3]].forEach(function (q) { if (env.snow) return; m.stain = m.stain || { mode: 1, a: 0.3, t: paint(32, 32, function (x) { for (var e = 0; e < 26; e++) { x.fillStyle = 'rgba(50,46,40,0.4)'; x.beginPath(); x.ellipse(16 + (r() - 0.5) * 18, 16 + (r() - 0.5) * 18, 2 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); x.fill(); } }) }; G.quad(m.stain, [q[0] - 0.9, 0.012, q[1] - q[2]], [q[0] + 0.9, 0.012, q[1] - q[2]], [q[0] + 0.9, 0.012, q[1] + q[2]], [q[0] - 0.9, 0.012, q[1] + q[2]], { n: [0, 1, 0] }); });
var F = K.face(0, 0, 1, 0, 0, 1), D1 = [4.25, 5.55, 2.5], D2 = [7.52, 9.56, 2.55], WL = [[0.95, 1.95], [2.15, 3.12]], WR = [[10.95, 12.65], [13.35, 15.05]], PH = [[9.36, 3.62], [13.9, 3.62]], pr = 0.36, holes = [[D1[0], D1[1], 0, D1[2]], [D2[0], D2[1], 0, D2[2]]];
WL.concat(WR).forEach(function (q) { holes.push([q[0], q[1], 1.0, 2.5]); }); PH.forEach(function (p) { holes.push([p[0] - pr, p[0] + pr, p[1] - pr, p[1] + pr]); });
K.wall(M, m.field, F, 0, W, 0, BY, holes, { tpm: ST, sub: 0.7 }); OCC.push([0, W, 0, 8.6, -14, -0.9], [0, 4.2, 0, 8.6, -14, -0.2], [9.7, W, 0, 8.6, -14, -0.2], [0, W, 2.6, 8.6, -14, -0.2]);
function br(a, b, c, d) { K.slab(M, m.rb, F, a, b, c, d, -0.05, 0.035); }
[[0.68, 0.95], [1.95, 2.15], [3.12, 3.4]].forEach(function (q) { br(q[0], q[1], 0.82, 2.5); }); [[10.62, 10.95], [12.65, 13.35], [15.05, 15.36]].forEach(function (q) { br(q[0], q[1], 0.8, 2.5); });
br(3.92, D1[0], 0, 2.5); br(D1[1], 5.74, 0, 2.5); br(7.16, D2[0], 0, 2.55); br(D2[1], 9.92, 0, 2.55);
function course(a, b, y) { K.slab(M, m.sold, F, a, b, y, y + 0.21, -0.05, 0.04, { sub: 2, tpm: 40 }); M.quad(m.sold, F.at(a, y, 0.043), F.at(b, y, 0.043), F.at(b, y + 0.21, 0.043), F.at(a, y + 0.21, 0.043), { n: F.n, uv: [a * 40, 0, b * 40, 16], sub: 0.8 }); }
course(0.68, 5.74, 2.5); course(7.16, 15.36, 2.55); course(0.68, 3.4, 0.79); course(10.62, 15.36, 0.77);
if (env.snow) [[0.7, 3.38], [10.64, 15.34]].forEach(function (q) { M.quad(m.lump, F.at(q[0], 1.0, 0.045), F.at(q[1], 1.0, 0.045), F.at(q[1], 1.025, 0), F.at(q[0], 1.025, 0), { n: [0, 1, 0], sub: 1 }); });
var wrm = OPEN ? (LIT ? 1 : 0.5) : 0.22;
function pl(c, k) { return { t: c, lit: true, c: [k, k * 0.93, k * 0.84] }; }
var dayG = paint(32, 64, function (x, w, h) { R(x, '#232a31', 0, 0, w, h); R(x, '#5a6a78', 0, 0, w, 14); R(x, '#38434d', 0, 14, w, 12); R(x, '#171b20', 0, 44, w, 20); x.globalAlpha = 0.3; for (var q = 0; q < 12; q++) R(x, '#9fb0be', 4 + q, 4 + q * 3, 4, 2); x.globalAlpha = 1; });
function body(x, cx, y, s, t) { x.beginPath(); x.ellipse(cx + t * s, y + 5 * s, 3.6 * s, 4.8 * s, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - 1.8 * s, y + 8 * s); x.lineTo(cx - 2.2 * s, y + 11 * s); x.quadraticCurveTo(cx - 9 * s, y + 12 * s, cx - 9.5 * s, y + 18 * s); x.lineTo(cx - 8 * s, y + 70 * s); x.lineTo(cx + 8 * s, y + 70 * s); x.lineTo(cx + 9.5 * s, y + 18 * s); x.quadraticCurveTo(cx + 9 * s, y + 12 * s, cx + 2.2 * s, y + 11 * s); x.lineTo(cx + 1.8 * s, y + 8 * s); x.fill(); }
function bar(sd) { return paint(64, 64, function (x, w, h) { var q = K.rng(sd), e; var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a1c10'); g.addColorStop(0.4, '#a3582a'); g.addColorStop(0.75, '#7a3a1e'); g.addColorStop(1, '#2a120c'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (e = 0; e < 15; e++) R(x, pk(q, ['#5a2a16', '#c98a4a', '#3f2414', '#8a4a24']), 2 + e * 4, 22 + q() * 3, 2, 8); R(x, '#2a140c', 0, 30, w, 2); x.fillStyle = '#ffd591'; x.beginPath(); x.arc(14 + q() * 34, 9, 3.4, 0, 7); x.fill(); x.fillStyle = '#1b0d09'; for (e = 0; e < 3; e++) body(x, 9 + e * 19 + q() * 10, 30 + q() * 9, 0.85 + q() * 0.25, q() * 2 - 1); }); }
function win(s0, s1, mat) {
var y0 = 1.0, y1 = 2.5, dp = 0.13, f = 0.07, ty = 2.06; K.slab(M, m.white, F, s0, s1, y0, y0 + 0.07, -dp, 0.02);
M.quad(m.rb, F.at(s0, y0, 0), F.at(s0, y0, -dp), F.at(s0, y1, -dp), F.at(s0, y1, 0), { n: [1, 0, 0], uv: [0, 0, 5, 60] }); M.quad(m.rb, F.at(s1, y0, -dp), F.at(s1, y0, 0), F.at(s1, y1, 0), F.at(s1, y1, -dp), { n: [-1, 0, 0], uv: [0, 0, 5, 60] }); M.quad(m.rb, F.at(s0, y1, -dp), F.at(s1, y1, -dp), F.at(s1, y1, 0), F.at(s0, y1, 0), { n: [0, -1, 0], uv: [0, 0, 40, 5] });
M.quad(mat, F.at(s0, y0, -dp), F.at(s1, y0, -dp), F.at(s1, y1, -dp), F.at(s0, y1, -dp), { n: F.n });
[[s0, s0 + f, y0, y1], [s1 - f, s1, y0, y1], [s0, s1, y1 - f, y1], [s0, s1, ty - 0.05, ty + 0.05], [s0 + f, s0 + f + 0.04, y0, ty], [s1 - f - 0.04, s1 - f, y0, ty]].forEach(function (b, k) { K.slab(M, m.white, F, b[0], b[1], b[2], b[3], -dp, k > 3 ? -0.06 : -0.075, { sub: 2 }); });
}
var dkG = { t: LIT ? paint(32, 64, function (x, w, h) { R(x, '#12161f', 0, 0, w, h); R(x, '#1c2432', 0, 0, w, 24); R(x, '#27314a', 5, 6, 3, 14); }) : dayG };
WL.forEach(function (q) { win(q[0], q[1], dkG); }); WR.forEach(function (q, k) { win(q[0], q[1], LIT ? pl(bar(5 + k * 7), (OPEN ? 0.95 : 0.16) * (k ? 0.72 : 0.9)) : dkG); });
WR.forEach(function (q) { var a = q[0] - 0.24, b = q[1] + 0.24, y0 = 0.86, y1 = 2.86, d = 0.17, k, n = 7; M.quad(m.lat, F.at(a, y0, d), F.at(b, y0, d), F.at(b, y1 - 0.15, d), F.at(a, y1 - 0.15, d), { n: F.n, uv: [0, 0, 96, 64], sub: 1 });
[[a, a], [b, b]].forEach(function (e) { M.chain(m.black, [F.at(e[0], y0, d), F.at(e[1], y1, d)], [0.022, 0.022], 4, {}); [y0 + 0.2, y1 - 0.3].forEach(function (y) { M.chain(m.black, [F.at(e[0], y, 0), F.at(e[0], y, d)], [0.014, 0.014], 4, {}); }); }); [y0 + 0.02, y1 - 0.17].forEach(function (y) { M.chain(m.black, [F.at(a, y, d), F.at(b, y, d)], [0.016, 0.016], 4, {}); });
for (k = 0; k < n; k++) { var s = a + (b - a) * (k + 0.5) / n, hw = (b - a) / n / 2; M.chain(m.black, [F.at(s - hw, y1 - 0.17, d), F.at(s, y1, d), F.at(s + hw, y1 - 0.17, d)], [0.011, 0.011, 0.011], 4, {}); } });
var ring = { t: paint(64, 16, function (x, w, h) { R(x, '#a99a88', 0, 0, w, h); for (var q = 0; q < 16; q++) { var c = r() < 0.18 ? '#5a4440' : pk(r, ['#a8604c', '#b36c56', '#9a4e3e']); R(x, c, q * 4, 1, 3, 14); R(x, sh(c, 0.78), q * 4 + 2, 1, 1, 14); } }) };
var frost = { t: paint(32, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); if (LIT) { g.addColorStop(0, '#d89450'); g.addColorStop(1, '#a35a2a'); } else { g.addColorStop(0, '#a9bcc8'); g.addColorStop(1, '#6f8290'); } x.fillStyle = g; x.fillRect(0, 0, w, h); }) }; if (LIT) { frost.lit = true; frost.c = [0.85 * wrm, 0.8 * wrm, 0.74 * wrm]; }
PH.forEach(function (p) {
var n = 20, k, ri = 0.235, ro = 0.35; function V(a, rad, d) { return F.at(p[0] + Math.cos(a) * rad, p[1] + Math.sin(a) * rad, d); } function sq(a) { var c = Math.cos(a), s = Math.sin(a), g = pr / Math.max(Math.abs(c), Math.abs(s)); return [c * g, s * g]; }
function uv(x, y) { return [(p[0] + x) * ST, -(p[1] + y) * ST]; }
for (k = 0; k < n; k++) {
var a = k / n * 6.28319 + 0.7854, b = (k + 1) / n * 6.28319 + 0.7854, A1 = sq(a), B1 = sq(b), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), u = (a + b) / 2, inn = [-Math.cos(u), -Math.sin(u), 0];
M.tri(m.field, V(a, ro, 0), F.at(p[0] + A1[0], p[1] + A1[1], 0), F.at(p[0] + B1[0], p[1] + B1[1], 0), F.n, F.n, F.n, uv(ca * ro, sa * ro), uv(A1[0], A1[1]), uv(B1[0], B1[1])); M.tri(m.field, V(a, ro, 0), F.at(p[0] + B1[0], p[1] + B1[1], 0), V(b, ro, 0), F.n, F.n, F.n, uv(ca * ro, sa * ro), uv(B1[0], B1[1]), uv(cb * ro, sb * ro));
var u0 = k / n * 96, u1 = (k + 1) / n * 96; M.tri(ring, V(a, ri, 0.04), V(a, ro + 0.01, 0.04), V(b, ro + 0.01, 0.04), F.n, F.n, F.n, [u0, 15], [u0, 0], [u1, 0]); M.tri(ring, V(a, ri, 0.04), V(b, ro + 0.01, 0.04), V(b, ri, 0.04), F.n, F.n, F.n, [u0, 15], [u1, 0], [u1, 15]);
M.quad(ring, V(a, ri, 0.04), V(b, ri, 0.04), V(b, ri, -0.16), V(a, ri, -0.16), { n: inn, uv: [u0, 0, u1, 16] }); M.tri(frost, F.at(p[0], p[1], -0.16), V(a, ri, -0.16), V(b, ri, -0.16), F.n, F.n, F.n, [16, 16], [16 + ca * 15, 16 - sa * 15], [16 + cb * 15, 16 - sb * 15]);
}
if (LIT) if (OPEN) GLO.push([p[0], p[1], 0.1, 0.55, [255, 170, 90], 0.22]);
});
function recess(d, dp) {
var s0 = d[0], s1 = d[1], y1 = d[2]; M.quad(m.rb, F.at(s0, 0, 0), F.at(s0, 0, -dp), F.at(s0, y1, -dp), F.at(s0, y1, 0), { n: [1, 0, 0], uv: [0, 0, dp * 40, y1 * 40], sub: 0.4 }); M.quad(m.rb, F.at(s1, 0, -dp), F.at(s1, 0, 0), F.at(s1, y1, 0), F.at(s1, y1, -dp), { n: [-1, 0, 0], uv: [0, 0, dp * 40, y1 * 40], sub: 0.4 });
M.quad(m.black, F.at(s0, y1, -dp), F.at(s1, y1, -dp), F.at(s1, y1, 0), F.at(s0, y1, 0), { n: [0, -1, 0], sub: 0.5 }); M.quad(m.sill, F.at(s0, 0.025, 0.04), F.at(s1, 0.025, 0.04), F.at(s1, 0.03, -dp), F.at(s0, 0.03, -dp), { n: [0, 1, 0], sub: 0.4 }); M.quad(m.sill, F.at(s0, 0, 0.04), F.at(s1, 0, 0.04), F.at(s1, 0.025, 0.04), F.at(s0, 0.025, 0.04), { n: F.n });
}
recess(D1, 0.62); recess(D2, 0.8);
m.tag = { t: paint(128, 256, function (x, w, h) {
R(x, '#17181a', 0, 0, w, h); speck(x, w, h, '#17181a', 160, r, 0.7, 1.5, 6); R(x, '#08090a', 78, 0, 2, h); R(x, '#2b2d30', 80, 0, 1, h); R(x, '#26282b', 0, 0, w, 3); R(x, '#26282b', 0, 0, 3, h); R(x, '#0c0d0e', 0, 152, w, 1);
function scrawl(col, lw, x0, y0, n, sx, sy, sd) { var q = K.rng(sd), a; x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(x0, y0); for (a = 0; a < n; a++) x.quadraticCurveTo(x0 + a * sx + q() * 14 - 4, y0 + (q() - 0.6) * sy * 2, x0 + (a + 1) * sx, y0 + (q() - 0.5) * sy); x.stroke(); }
scrawl('#c565b8', 2.4, 20, 52, 5, 9, 20, 4); scrawl('#c565b8', 2, 26, 104, 3, 8, 14, 9); scrawl('#8f9398', 1.4, 14, 82, 7, 8, 15, 12); scrawl('#8f9398', 1.3, 12, 74, 5, 9, 12, 21); x.strokeStyle = '#c6d048'; x.lineWidth = 2.6; x.beginPath(); for (var a = 0; a < 46; a++) x.lineTo(44 + Math.sin(a * 0.9) * (8 + a * 0.18), 176 + a * 1.25 + Math.cos(a * 1.7) * 8); x.stroke();
R(x, '#dcdad2', 96, 70, 8, 10); R(x, '#d2cfc6', 100, 168, 18, 34); for (var e = 0; e < 7; e++) R(x, '#55534f', 103, 172 + e * 4, 9 + (e * 5) % 5, 2); x.fillStyle = '#b9bcc0'; x.beginPath(); x.arc(86, 140, 3.4, 0, 7); x.fill(); R(x, '#8a8d92', 84, 128, 4, 5);
}) };
M.quad(m.tag, F.at(D1[0], 0.03, -0.6), F.at(D1[1], 0.03, -0.6), F.at(D1[1], D1[2], -0.6), F.at(D1[0], D1[2], -0.6), { n: F.n, sub: 0.6 });
var LIVE = NT ? OPEN : false, LF = E.mesh(), LG = E.mesh();
var dz = -0.76, hall = paint(128, 128, function (x, w, h) {
if (LIT) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a2314'); g.addColorStop(0.35, '#c06a30'); g.addColorStop(0.7, '#8a4422'); g.addColorStop(1, '#34180f'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd79a'; [[30, 30], [70, 24], [101, 32]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 4, 0, 7); x.fill(); }); x.fillStyle = '#1c0d08'; [[17, 58, 0.95, 1], [31, 64, 0.85, -1], [80, 52, 1.12, -0.6], [112, 66, 0.8, 0.8]].forEach(function (p) { body(x, p[0], p[1], p[2], p[3]); }); }
else { R(x, '#1a1e22', 0, 0, w, h); R(x, '#46545f', 0, 0, w, 26); R(x, '#2c363e', 0, 26, w, 22); R(x, '#5b6670', 40, 68, 88, 12); R(x, '#3a444e', 30, 78, 98, 14); R(x, '#0f1114', 48, 90, 16, 9); R(x, '#0f1114', 98, 90, 16, 9); R(x, '#3b3a37', 0, 100, w, 28); }
if (LIVE) return;
x.globalAlpha = LIT ? 0.2 : 0.16; x.strokeStyle = LIT ? '#1a0e08' : '#aeb8c0'; x.lineWidth = 0.7; for (var q = -128; q < 128; q += 5) { x.beginPath(); x.moveTo(q, 128); x.lineTo(q + 128, 0); x.moveTo(q, 0); x.lineTo(q + 128, 128); x.stroke(); } x.globalAlpha = 1;
});
var mid = (D2[0] + D2[1]) / 2, HZ = dz - 2.1;
if (LIVE) {
m.wire = { mode: 1, two: true, a: 0.75, t: paint(64, 128, function (x, w, h) { x.fillStyle = 'rgba(120,70,40,0.16)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(24,14,9,0.42)'; x.lineWidth = 0.8; for (var q = -128; q < 128; q += 5) { x.beginPath(); x.moveTo(q, 128); x.lineTo(q + 128, 0); x.moveTo(q, 0); x.lineTo(q + 128, 128); x.stroke(); } x.fillStyle = 'rgba(255,220,170,0.1)'; x.beginPath(); x.moveTo(8, 0); x.lineTo(26, 0); x.lineTo(4, 70); x.lineTo(0, 70); x.fill(); }) };
m.hallw = { lit: true, t: paint(64, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#43210f'); g.addColorStop(0.32, '#a85a2a'); g.addColorStop(0.62, '#7c3d1f'); g.addColorStop(1, '#35190e'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.3)'; for (var q = 0; q < 8; q++) x.fillRect(q * 8, 40, 1, 24); x.fillRect(0, 39, w, 1); R(x, '#2a130b', 14, 16, 12, 15); R(x, '#d8a05c', 16, 18, 8, 11); R(x, '#2a130b', 38, 18, 14, 11); R(x, '#8f9a7a', 40, 20, 10, 7); }), c: [0.92, 0.86, 0.8] };
m.hallf = { lit: true, t: paint(32, 32, function (x, w, h) { for (var q = 0; q < 8; q++) R(x, pk(r, ['#5a3018', '#4b2713', '#66381d']), q * 4, 0, 4, 32); R(x, '#8a4c26', 6, 0, 8, 32); }), c: [0.9, 0.85, 0.8] };
var a0 = D2[0] - 0.5, a1 = D2[1] + 0.35;
M.quad(pl(hall, 0.95), [a0, 0.03, HZ], [a1, 0.03, HZ], [a1, 2.55, HZ], [a0, 2.55, HZ], { n: F.n, sub: 0.6 }); M.quad(m.hallw, [a0, 0.03, dz], [a0, 0.03, HZ], [a0, 2.55, HZ], [a0, 2.55, dz], { n: [1, 0, 0], sub: 0.6 }); M.quad(m.hallw, [a1, 0.03, HZ], [a1, 0.03, dz], [a1, 2.55, dz], [a1, 2.55, HZ], { n: [-1, 0, 0], sub: 0.6 });
M.quad(m.hallf, [a0, 0.03, dz], [a1, 0.03, dz], [a1, 0.03, HZ], [a0, 0.03, HZ], { n: [0, 1, 0], sub: 0.6 }); M.quad({ t: E.solid('#2a140b'), lit: true }, [a0, 2.55, HZ], [a1, 2.55, HZ], [a1, 2.55, dz], [a0, 2.55, dz], { n: [0, -1, 0], sub: 0.6 }); GLO.push([mid - 0.5, 2.2, HZ + 0.7, 0.5, [255, 190, 110], 0.5]);
G.quad(m.wire, F.at(D2[0], 0.1, dz - 0.012), F.at(mid, 0.1, dz - 0.012), F.at(mid, 2.5, dz - 0.012), F.at(D2[0], 2.5, dz - 0.012), { n: F.n, sub: 0.7 }); LG.quad(m.wire, F.at(mid, 0.1, dz - 0.012), F.at(D2[1], 0.1, dz - 0.012), F.at(D2[1], 2.5, dz - 0.012), F.at(mid, 2.5, dz - 0.012), { n: F.n, sub: 0.7 });
} else M.quad(LIT ? pl(hall, OPEN ? 0.95 : 0.16) : { t: hall }, F.at(D2[0], 0.03, dz - 0.03), F.at(D2[1], 0.03, dz - 0.03), F.at(D2[1], D2[2], dz - 0.03), F.at(D2[0], D2[2], dz - 0.03), { n: F.n, sub: 0.6 });
function leaf(MM, s0, s1) {
function b2(a, b, c, d, t) { MM.box(m.black, a, b, c, d, dz - 0.03, dz + (t || 0.02), { sub: 1 }); }
b2(s0, s0 + 0.09, 0.035, 2.54); b2(s1 - 0.09, s1, 0.035, 2.54); b2(s0, s1, 0.035, 0.2); b2(s0, s1, 2.42, 2.54); [0.76, 1.32, 1.88].forEach(function (y) { b2(s0, s1, y - 0.022, y + 0.022, 0.01); }); b2((s0 + s1) / 2 - 0.022, (s0 + s1) / 2 + 0.022, 0.1, 2.5, 0.01);
}
leaf(M, D2[0], mid - 0.01); leaf(LF, mid + 0.01, D2[1]);
LF.chain(m.iron, [F.at(mid + 0.05, 1.0, dz + 0.02), F.at(mid + 0.05, 1.02, dz + 0.08), F.at(mid + 0.05, 1.4, dz + 0.08), F.at(mid + 0.05, 1.42, dz + 0.02)], [0.013, 0.013, 0.013, 0.013], 5, {}); LF.box(m.iron, mid + 0.04, D2[1] - 0.06, 0.99, 1.03, dz - 0.075, dz - 0.05, {});
m.logo = { two: true, t: paint(64, 128, function (x, w, h) {
function c(cl, rad) { x.fillStyle = cl; x.beginPath(); x.arc(32, 32, rad, 0, 7); x.fill(); } c('#e6b45a', 28); c('#17130f', 26.4); c('#f0dfa8', 21); x.strokeStyle = '#c9b27a'; x.lineWidth = 1; [17, 13, 9].forEach(function (q) { x.beginPath(); x.arc(32, 32, q, 0, 7); x.stroke(); }); c('#17130f', 4); x.fillStyle = '#17130f'; x.beginPath(); x.moveTo(32, 32); x.lineTo(40, 4); x.lineTo(60, 14); x.lineTo(56, 31); x.fill(); x.strokeStyle = '#ea6a2c'; x.lineWidth = 5; x.beginPath(); x.moveTo(33, 30); x.lineTo(40, 11); x.stroke();
function script(cl, y, lw) { x.strokeStyle = cl; x.lineWidth = lw; x.beginPath(); for (var a = 0; a < 54; a++) x.lineTo(5 + a, y + Math.sin(a * 0.95) * 3.4 + Math.sin(a * 0.31) * 2); x.stroke(); } script('#ea6a2c', 73, 2); script('#e6b45a', 94, 2.4); for (var q = 0; q < 9; q++) R(x, '#e6b45a', 6 + q * 6, 108, 4, 6);
}) }; if (LIT) { m.logo.lit = true; m.logo.c = [0.8, 0.78, 0.74]; }
m.note = { t: paint(32, 32, function (x) { R(x, '#dfe3e0', 0, 0, 32, 32); x.fillStyle = '#2a2624'; x.beginPath(); x.arc(16, 8, 4, 0, 7); x.fill(); [15, 19, 23, 27].forEach(function (y, k) { R(x, '#6a6966', 7 + k % 2 * 2, y, 18 - k % 2 * 4, 2); }); }) };
var FN = '"Montreal Neue","Neue Montreal","Helvetica Neue",Helvetica,Arial,sans-serif', torn = K.rng(2027);
function sheet(w, h, bg, tape, draw) {
var t = paint(w, h, function (x) {
function text(s, cx, y, size, col, wt, al, max) { x.font = (wt || 400) + ' ' + size + 'px ' + FN; x.fillStyle = col; x.textAlign = al || 'center'; x.textBaseline = 'alphabetic'; if (max) x.fillText(s, cx, y, max); else x.fillText(s, cx, y); }
R(x, bg, 0, 0, w, h); draw(x, w, h, text); var i, q = torn;
for (i = 0; i < 60; i++) { x.globalAlpha = 0.05 + q() * 0.06; R(x, q() < 0.5 ? '#000000' : '#ffffff', q() * w, q() * h, 1 + q() * 10, 1 + q() * 2); }
x.globalAlpha = 0.16; R(x, '#000000', 0, h * (0.48 + q() * 0.04), w, 1); R(x, '#ffffff', 0, h * 0.52, w, 1); R(x, '#000000', w * (0.47 + q() * 0.06), 0, 1, h); x.globalAlpha = 1;
var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,240,200,0.14)'); g.addColorStop(0.5, 'rgba(120,90,50,0.02)'); g.addColorStop(1, 'rgba(60,40,20,0.24)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
for (i = 0; i < 4; i++) { x.fillStyle = 'rgba(70,50,30,0.09)'; x.beginPath(); x.ellipse(q() * w, h * (0.7 + q() * 0.3), 6 + q() * 16, 3 + q() * 8, q() * 3, 0, 7); x.fill(); }
x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(w, h); x.lineTo(w - 5 - q() * 9, h); x.lineTo(w, h - 4 - q() * 9); x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(2 + q() * 5, 0); x.lineTo(0, 3 + q() * 6); x.fill(); for (i = 0; i < 7; i++) x.fillRect(q() * w, h - 1 - q() * 2, 2 + q() * 6, 3); x.globalCompositeOperation = 'source-over';
if (tape) [[w * 0.5, 0, 0.04], [w * 0.5, h, -0.06]].forEach(function (p) { x.save(); x.translate(p[0], p[1]); x.rotate(p[2]); x.fillStyle = tape; x.fillRect(-w * 0.13, -h * 0.045, w * 0.26, h * 0.09); x.restore(); });
});
return { t: t, mode: 1, fine: true, two: true };
}
var TAPE = 'rgba(206,196,160,0.72)', BLUE = 'rgba(92,132,176,0.92)';
m.gp = sheet(128, 128, '#d9d4da', TAPE, function (x, w, h, text) { var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e6dfe6'); g.addColorStop(0.45, '#cbb9d2'); g.addColorStop(0.7, '#e3d3d6'); g.addColorStop(1, '#b9c4d6'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (var q = 0; q < 170; q++) { x.globalAlpha = 0.25 + torn() * 0.6; R(x, pk(torn, ['#ffffff', '#f6d8ec', '#d8ecff', '#a893b8']), torn() * w, torn() * h, 1, 1); } x.globalAlpha = 1; text('glitter pop', 10, 54, 23, '#1b161d', 500, 'left', 110); text('coming 2027', 10, 76, 16, '#1b161d', 400, 'left', 100); });
m.gp2 = sheet(128, 128, '#16141a', BLUE, function (x, w, h, text) { for (var q = 0; q < 260; q++) { var a = torn() * 6.283, d = Math.sqrt(torn()) * 38; x.globalAlpha = 0.3 + torn() * 0.7; R(x, pk(torn, ['#ffffff', '#e8b8dc', '#b8d4f0', '#8a6fa8']), 64 + Math.cos(a) * d, 46 + Math.sin(a) * d, 1 + torn(), 1); } x.globalAlpha = 1; text('victor internet', 64, 104, 17, '#efeaf0', 500, 'center', 112); text('glitter pop 2027', 64, 118, 10, '#b9aebf', 400); });
m.set = env.before ? sheet(128, 128, '#b0412f', TAPE, function (x, w, h, text) { text('victor', 8, 27, 26, '#f3ead8', 700, 'left', 90); text('internet', 8, 49, 26, '#f3ead8', 700, 'left', 108); text('+ one', 8, 68, 16, '#1c1210', 500, 'left'); R(x, '#f3ead8', 8, 76, 112, 1); text('dj set', 8, 91, 13, '#f3ead8', 500, 'left'); text('punch house', 8, 106, 13, '#f3ead8', 500, 'left'); text('thu 1.14', 121, 68, 14, '#1c1210', 700, 'right'); text('1227 w 18th', 8, 119, 9, '#f0cdbf', 400, 'left'); }) : m.gp2;
function press(x, w, h, text, outlet, lines, day, sd) { var q = K.rng(sd), y = 17; text(outlet, 8, y, 13, '#191817', 700, 'left', 112); R(x, '#191817', 8, 21, 112, 1); lines.forEach(function (l, k) { text(l, 8, 35 + k * 12, 11.5, '#191817', 600, 'left', 112); }); y = 32 + lines.length * 12; text(day, 8, y + 1, 7, '#6a665e', 400, 'left'); y += 6; R(x, '#8d897f', 8, y, 50, 128 - y - 10); R(x, '#5b5851', 14, y + 14, 38, 128 - y - 24); R(x, '#a5a196', 24, y + 6, 17, 17); for (var k = y; k < 116; k += 5) R(x, '#8f8b81', 64, k, 44 + q() * 12, 1.4); }
m.cbs = sheet(128, 128, '#e6e0cf', TAPE, function (x, w, h, text) { press(x, w, h, text, 'CBS News Chicago', ['Chicago musician Victor', 'Internet blends his Mexican', 'American heritage and Little', 'Village roots into his sound'], 'October 6, 2026', 3); });
m.rs = sheet(128, 128, '#dfdacb', BLUE, function (x, w, h, text) { press(x, w, h, text, 'Rolling Stone en Español', ['Artistas que debes', 'conocer: Victor Internet'], '21 de julio de 2026', 9); });
m.rest = sheet(64, 64, '#c9c3b2', '', function (x, w, h) { R(x, '#7f8f86', 0, 0, 64, 22); for (var q = 0; q < 6; q++) R(x, '#8d877a', 6, 28 + q * 5, 30 + q * 3, 2); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, 20); x.lineTo(14, 34); x.lineTo(26, 26); x.lineTo(40, 46); x.lineTo(64, 38); x.lineTo(64, 64); x.lineTo(0, 64); x.fill(); x.globalCompositeOperation = 'source-over'; });
m.back = K.flat('#cfcabb', 30);
function post(MM, mt, s, y, w, h, tl, d, bk) { var c = Math.cos(tl || 0), n = Math.sin(tl || 0), cx = s + w / 2, cy = y + h / 2; function p(a, b, o) { return F.at(cx + (a * w * c - b * h * n) / 2, cy + (a * w * n + b * h * c) / 2, d + (o || 0)); } MM.quad(mt, p(-1, -1), p(1, -1), p(1, 1, 0.004), p(-1, 1), { n: F.n }); if (bk) MM.quad(m.back, p(1, -1, -0.006), p(-1, -1, -0.006), p(-1, 1, -0.006), p(1, 1, -0.006), { n: [0, 0, -1] }); }
function stick(mt, s, y, w, h) { M.quad(mt, F.at(s, y, dz - 0.01), F.at(s + w, y, dz - 0.01), F.at(s + w, y + h, dz - 0.01), F.at(s, y + h, dz - 0.01), { n: F.n }); } stick(m.note, 7.68, 1.38, 0.32, 0.42); stick(m.logo, 8.1, 1.02, 0.36, 0.82);
post(LG, m.set, 8.66, 1.36, 0.36, 0.46, 0.02, dz + 0.012, true); post(LG, m.gp, 9.12, 1.4, 0.3, 0.3, -0.05, dz + 0.012, true);
post(M, m.cbs, 2.24, 1.1, 0.34, 0.44, 0.03, -0.122); post(M, m.gp2, 10.02, 1.36, 0.36, 0.48, -0.03, 0.02); post(M, m.rs, 3.5, 1.3, 0.32, 0.42, 0.05, 0.02); post(M, m.rest, 9.64, 1.05, 0.2, 0.26, 0.1, 0.045);
if (!LIVE) { M.append(LF); G.append(LG); }   // a quiet door is part of the wall
M.lathe(m.white, D2[0] + 0.16, -0.5, [[0.02, 2.36], [0.06, 2.42], [0.06, 2.55]], 8);
function pil(a, b, d, mt) { K.slab(M, m.red, F, a, b, 0, BY, -0.1, d, { sub: 1 }); M.quad(mt, F.at(a, 0, d + 0.004), F.at(b, 0, d + 0.004), F.at(b, BY, d + 0.004), F.at(a, BY, d + 0.004), { n: F.n, sub: 0.7 }); K.slab(M, m.red, F, a - 0.03, b + 0.03, 3.62, 3.7, 0, d + 0.05); K.slab(M, m.red, F, a - 0.04, b + 0.04, BY - 0.16, BY, 0, d + 0.07); K.slab(M, m.red, F, a - 0.02, b + 0.02, 0.44, 0.5, 0, d + 0.04); K.slab(M, m.sill, F, a - 0.03, b + 0.03, 0, 0.13, 0, d + 0.06); }
pil(5.74, 6.28, 0.14, m.colA); pil(6.32, 7.12, 0.24, m.colB); OCC.push([5.74, 7.12, 0, BY, -0.1, 0.2]);
K.slab(M, m.red, F, -0.02, W + 0.02, BY, 4.92, -0.1, 0.17, { sub: 0.8 }); K.slab(M, m.red, F, -0.03, W + 0.03, 4.92, 4.98, -0.1, 0.24, { snow: true }); K.slab(M, m.red, F, -0.02, W + 0.02, BY, BY + 0.05, 0, 0.21);
m.redD = K.flat(sh(RED, 0.8).indexOf('rgb') > -1 ? '#842c23' : RED, 40); function ros(s, y, d) { M.chain(m.redD, [F.at(s, y, d - 0.01), F.at(s, y, d + 0.05)], [0.085, 0.07], 10, { axis: [1, 0, 0], cap: true }); M.chain(m.red, [F.at(s, y, d + 0.04), F.at(s, y, d + 0.075)], [0.036, 0.022], 7, { axis: [1, 0, 0], cap: true }); }
[0.5, 2.7, 4.9, 6.05, 6.72, 9.4, 12.1, 14.8].forEach(function (s) { ros(s, 4.66, 0.17); });
K.slab(M, m.red, F, 6.1, W, 4.98, 5.56, -0.1, 0.13, { sub: 0.8 }); [5.06, 5.3].forEach(function (y) { M.quad(m.rope, F.at(6.1, y, 0.16), F.at(W, y, 0.16), F.at(W, y + 0.17, 0.16), F.at(6.1, y + 0.17, 0.16), { n: F.n, uv: [0, 0, (W - 6.1) * 90, 16], sub: 0.8 }); K.slab(M, m.redD, F, 6.1, W, y - 0.02, y, 0.1, 0.17); });
K.slab(M, m.red, F, 6.02, W + 0.06, 5.56, 5.68, -0.1, 0.26); K.slab(M, m.red, F, 5.96, W + 0.1, 5.68, 5.8, -0.1, 0.4); K.slab(M, m.sill, F, 5.94, W + 0.12, 5.8, 5.87, -0.1, 0.43, { snow: true });
M.chain(m.iron, [F.at(6.4, 4.86, 0.2), F.at(8.2, 5.02, 0.2), F.at(11.4, 5.02, 0.2)], [0.012, 0.012, 0.012], 4, {});
[[4.86, 0], [5.16, 1]].forEach(function (q) { M.chain(m.white, [F.at(q[0], 4.1, 0.1), F.at(q[0], 4.02, 0.2)], [0.055, 0.05], 7, { cap: true, axis: [1, 0, 0] }); M.chain(m.white, [F.at(q[0], 4.16, 0), F.at(q[0], 4.14, 0.12)], [0.03, 0.03], 5, {}); });
var TOP = 9.0, uh = [], u; [7.1, 9.35, 11.6, 13.85].forEach(function (s) { uh.push([s, s + 1.05, 6.35, 8.05]); }); K.wall(M, m.cream, F, 0, W, 4.92, TOP, uh.concat([[1.2, 5.0, 5.8, 8.3]]), { d: -0.02, sub: 1 }); uh.forEach(function (q) { K.window(M, F, q[0], q[1], q[2], q[3], { sill: m.sill, lintel: m.sill, frame: m.white, p: 0.4 }); });
K.slab(M, m.sill, F, -0.02, W + 0.02, TOP - 0.42, TOP - 0.26, 0, 0.1); K.slab(M, m.sill, F, -0.05, W + 0.05, TOP - 0.18, TOP, -0.3, 0.3, { snow: true });
var BP = [[0.85, 0], [1.6, 0.86], [4.6, 0.86], [5.35, 0]]; function fc(a, b) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, f = K.face(a[0], a[1], ux, uz, -uz, ux); f.len = l; return f; }
for (i = 0; i < 3; i++) {
var f = fc(BP[i], BP[i + 1]), l = f.len, wh = i % 2 ? [[0.34, 1.3, 6.2, 8.0], [l - 1.3, l - 0.34, 6.2, 8.0]] : [[l / 2 - 0.36, l / 2 + 0.36, 6.2, 8.0]];
K.wall(M, m.clap, f, 0, l, 5.86, 8.5, wh, { sub: 0.9, tpm: 44 }); wh.forEach(function (q, k) { K.window(M, f, q[0], q[1], q[2], q[3], { frame: m.white, p: i - 1 ? 0 : (k ? 1 : 0.2), depth: 0.08 }); K.slab(M, m.white, f, q[0] - 0.09, q[0], q[2] - 0.05, q[3] + 0.09, 0, 0.03); K.slab(M, m.white, f, q[1], q[1] + 0.09, q[2] - 0.05, q[3] + 0.09, 0, 0.03); K.slab(M, m.white, f, q[0], q[1], q[3], q[3] + 0.09, 0, 0.03); });
K.slab(M, m.red, f, 0, l, 5.12, 5.76, -0.2, 0.02, { sub: 1 }); K.slab(M, m.slate, f, -0.04, l + 0.04, 5.76, 5.86, -0.2, 0.1, { snow: true }); K.slab(M, m.red, f, 0, l, 5.12, 5.18, 0, 0.05); K.slab(M, m.white, f, -0.02, l + 0.02, 8.5, 8.66, -0.2, 0.1, { snow: true });
}
M.quad(m.redD, [BP[0][0], 4.98, 0.02], [BP[3][0], 4.98, 0.02], [BP[2][0], 5.13, 0.86], [BP[1][0], 5.13, 0.86], { n: [0, -1, 0.2], sub: 0.8 }); M.quad(m.slate, [BP[1][0], 8.66, 0.86], [BP[2][0], 8.66, 0.86], [BP[3][0], 8.95, 0], [BP[0][0], 8.95, 0], { n: [0, 1, 0.3], sub: 1 }); [[0, 1], [3, 2]].forEach(function (q) { var a = BP[q[0]], b = BP[q[1]], n = [q[0] ? 1 : -1, -0.3, 0.6]; M.tri(m.redD, [a[0], 4.98, 0.02], [b[0], 5.13, 0.86], [a[0], 5.13, 0.02], n, n, n, [0, 0], [30, 0], [0, 20]); });
OCC.push([1.2, 5.0, 5.0, 8.6, 0, 0.75]);
var FA = -2.5, FB = 0.75, FY = 4.98; M.quad(m.grate, [FA, FY, 0], [FB, FY, 0], [FB, FY, 1.0], [FA, FY, 1.0], { n: [0, -1, 0], uv: [0, 0, 160, 32], sub: 1.2 }); M.quad(m.grate, [FA, FY, 1.0], [FB, FY, 1.0], [FB, FY + 0.24, 1.0], [FA, FY + 0.24, 1.0], { n: [0, 0, 1], uv: [0, 0, 100, 16], sub: 1.2 });
[[FY, 0.03], [FY + 0.55, 0.014], [FY + 0.98, 0.018]].forEach(function (q) { M.chain(m.iron, [[FA, q[0], 0], [FA, q[0], 1.0], [FB, q[0], 1.0], [FB, q[0], 0]], [q[1], q[1], q[1], q[1]], 4, {}); }); for (i = 0; i < 9; i++) M.chain(m.iron, [[FA + (FB - FA) * i / 8, FY, 1.0], [FA + (FB - FA) * i / 8, FY + 0.98, 1.0]], [0.01, 0.01], 4, {}); [FA + 0.1, FB - 0.1].forEach(function (x) { M.chain(m.iron, [[x, FY + 2.3, 0], [x, FY + 0.02, 1.0]], [0.014, 0.014], 4, {}); M.chain(m.iron, [[x, FY - 0.7, 0], [x, FY, 0.85]], [0.016, 0.016], 4, {}); });
OCC.push([FA, FB, FY, FY + 0.05, 0.1, 0.95]);
var PX = 12.1, PZ = 2.86; M.chain(m.black, [[PX, 0, PZ], [PX, 0.5, PZ], [PX, 2.0, PZ], [PX, 8.2, PZ]], [0.17, 0.15, 0.135, 0.09], 10, {}); M.lathe(m.iron, PX, PZ, [[0.24, 0], [0.24, 0.05], [0.18, 0.09]], 10); M.chain(m.black, [[PX, 8.0, PZ], [PX, 8.5, PZ + 0.6], [PX, 8.65, PZ + 1.9]], [0.05, 0.045, 0.04], 5, {}); M.chain(m.pole, [[PX, 8.66, PZ + 1.7], [PX, 8.64, PZ + 2.1], [PX, 8.6, PZ + 2.4]], [[0.09, 0.05], [0.15, 0.07], [0.06, 0.03]], 6, { cap: true, axis: [1, 0, 0] });
if (LIT) { M.quad({ t: E.solid('#fff1cc'), lit: true, two: true }, [PX - 0.11, 8.57, PZ + 1.85], [PX + 0.11, 8.57, PZ + 1.85], [PX + 0.11, 8.55, PZ + 2.3], [PX - 0.11, 8.55, PZ + 2.3], { n: [0, -1, 0] }); GLO.push([PX, 8.5, PZ + 2.05, 1.5, [255, 220, 160], NT ? 0.5 : 0.3]); }
[[m.rest, 1.12, 1.4, -0.5, 0.9, 64, 0.144], [m.gp, 1.4, 1.72, -0.98, 0.98, 128, 0.1455]].forEach(function (e) { var n = 6, k; function p(a, y) { return [PX + Math.sin(a) * e[6], y, PZ + Math.cos(a) * e[6]]; } for (k = 0; k < n; k++) { var a = e[3] + (e[4] - e[3]) * k / n, b = e[3] + (e[4] - e[3]) * (k + 1) / n; M.quad(e[0], p(a, e[1]), p(b, e[1]), p(b, e[2]), p(a, e[2]), { n: [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)], uv: [k * e[5] / n, 0, (k + 1) * e[5] / n, e[5]] }); } });
m.pay = { t: paint(64, 64, function (x, w, h) { R(x, '#17694a', 0, 0, w, h); x.fillStyle = '#eef2ee'; x.font = 'bold 19px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PAY TO', 32, 21, 56); x.fillText('PARK', 32, 44, 52); }) }; K.post(M, -4.2, 2.8, 2.6, m.pay, 0.42, 0.42, 0.25, m.pole);
m.nm = { t: paint(128, 32, function (x, w, h) { R(x, '#166044', 0, 0, w, h); R(x, '#dfe6e0', 0, 0, w, 1); R(x, '#dfe6e0', 0, h - 1, w, 1); x.fillStyle = '#eef2ee'; x.font = 'bold 17px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('W 18TH ST', w / 2, h / 2 + 1, 104); }) }; K.post(M, CX1 + 0.6, 2.5, 3.1, m.nm, 1.15, 0.28, 1.1, m.nm);
K.tree(M, -8.6, 2.4, 7.2, 21); K.tree(M, 22.4, 2.4, 7.4, 5); K.tree(M, 32, 2.4, 7, 9); K.tree(M, -5, 16.8, 7.4, 13); K.tree(M, 16.6, 16.8, 7.2, 31); K.tree(M, 27, 16.8, 7.6, 17);
K.lamp(M, -12.4, 2.85, 1, GLO); K.lamp(M, 1.6, 16.15, -1, GLO); K.lamp(M, 27.5, 2.85, 1, GLO); K.lamp(M, 20, 16.15, -1, GLO);
var b1 = K.brick('#8a5a40', '#6d5444', 0.25), b2 = K.brick('#b09672', '#97835f', 0.14), b3 = K.brick('#5f3a34', '#4a302c', 0.28), b4 = K.brick('#93705a', '#75604f', 0.2), gs = K.stone('#a99b84', true);
[[-7.0, 6.95, 10.2, b2, 3, 1], [-14.2, 7.1, 8.4, b3, 3, 0], [-22.0, 7.7, 11.0, b1, 3, 1], [-39, 7.6, 9.6, b4, 3, 1], [-47, 7.9, 8.2, b1, 3, 0], [16.5, 7.2, 8.0, b4, 3, 1], [23.8, 6.6, 10.8, b3, 3, 0], [30.5, 7.6, 8.8, b2, 3, 1], [38.2, 7, 10.4, b1, 3, 0], [45.3, 8, 9, b4, 3, 1]].forEach(function (h) { K.house(M, K.face(h[0], 0, 1, 0, 0, 1), h[1], h[2], { mat: h[3], trim: gs, n: h[4], shop: h[5] }); OCC.push([h[0], h[0] + h[1], 0, h[2], -12, -0.1]); });
[[-20, 7.4, 10.4, b3, 3, 1], [-12.6, 7, 8.6, b4, 3, 0], [-5.6, 7.6, 11.2, b2, 3, 1], [2, 6.8, 9.2, b1, 3, 0], [8.8, 7.4, 11.4, b3, 3, 1], [16.2, 8, 8.6, b2, 3, 0], [24.2, 7.4, 10.6, b1, 3, 1], [31.6, 8, 9.2, b4, 3, 0]].forEach(function (h) { K.house(M, K.face(h[0] + h[1], 19, -1, 0, 0, -1), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: h[4], shop: h[5] }); });
var AMB, wk = OPEN ? 1 : 0.15;
if (NT) {
AMB = { c: [0.2, 0.21, 0.3], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
light([PX, 8.3, PZ + 2.6], [1, 0.78, 0.5], 2.5, 17, {}); light([-12.4, 7.7, 4.9], [1, 0.78, 0.5], 2.0, 15, {}); light([1.6, 8.2, 11.5], [1, 0.76, 0.48], 2.1, 19, {}); light([20, 7.7, 14.1], [1, 0.78, 0.5], 1.7, 17, { no: true }); light([27.5, 7.7, 4.9], [1, 0.78, 0.5], 1.9, 15, { no: true });
} else if (DK) {
AMB = { c: [0.36, 0.33, 0.44], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] };
light([4000, 900, 2600], env.gray ? [0.8, 0.76, 0.86] : [1, 0.52, 0.32], env.gray ? 0.2 : 0.62, 1e6, {}); light([PX, 8.3, PZ + 2.6], [1, 0.76, 0.46], 1.4, 15, {}); light([1.6, 8.2, 11.5], [1, 0.74, 0.44], 1.0, 18, { no: true });
} else if (env.gray) { AMB = { c: [0.66, 0.69, 0.75], up: [-0.12, -0.12, -0.12], dn: [0.1, 0.1, 0.11] }; light([-2600, 3600, 2600], [1, 0.96, 0.9], 0.3, 1e6, {}); }
else { AMB = { c: [0.55, 0.6, 0.69], up: [-0.08, -0.08, -0.08], dn: [0.04, 0.04, 0.04] }; light([-3000, 3900, 2100], [1, 0.93, 0.78], 0.86, 1e6, {}); light([4, 1.0, 6], [1, 0.95, 0.85], 0.12, 16, { no: true }); }
if (LIT) { light([mid, 1.7, -0.35], [1, 0.6, 0.3], 1.5 * wk, 3.4, { no: true }); light([mid, 2.3, 1.2], [1, 0.68, 0.4], 0.75 * wk, 3.6, { no: true }); light([13.0, 1.8, 0.9], [1, 0.6, 0.3], 0.55 * wk, 3.4, { no: true }); if (OPEN) GLO.push([mid, 1.6, -0.5, 1.5, [255, 160, 84], 0.13]); }
[[-1.9, 4.35, 1, '#4b3f3c'], [-8.3, 4.38, 1, '#8b9196'], [17.4, 4.32, 1, '#22252a'], [23.6, 4.35, 1, '#5e2a26'], [-1.0, 14.65, -1, '#b9b7ae'], [18.6, 14.6, -1, '#2f4a44'], [25.2, 14.65, -1, '#33363c']].forEach(function (c) { K.park(M, OCC, c[0], c[1], c[2], c[3]); });
[[PX, PZ, 0.5, 0.5], [6.45, 0.2, 1.1, 0.4]].forEach(function (c) { K.shadow(M, c[0], c[1], c[2], c[3], 0.014); });
m.foot = { mode: 1, a: 0.42, lit: true, t: paint(8, 32, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(8,8,12,1)'); g.addColorStop(1, 'rgba(8,8,12,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) };
[[0, D1[0]], [D1[1], D2[0]], [D2[1], W]].forEach(function (q) { M.quad(m.foot, [q[0], 0.013, 0.45], [q[1], 0.013, 0.45], [q[1], 0.013, 0], [q[0], 0.013, 0], { n: [0, 1, 0], sub: 1 }); });
M.bake(LI, AMB, OCC); G.bake(LI, { c: LIT ? [0.8, 0.8, 0.9] : [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []); if (LIVE) { LF.bake(LI, AMB, OCC); LG.bake(LI, { c: [0.34, 0.31, 0.32], up: [0, 0, 0], dn: [0, 0, 0] }, []); }
var N = A.people, WM = env.cold ? 'w' : 'c', co = env.cold, DL = { p: [mid, 2.4, 0.9], c: [2.6, 1.75, 1.0], r: 4.5 };
N.push({ id: 'orlando', x: 7.12, z: 0.82, name: 'orlando', hh: 1.88, face: 1.95, lamps: LIT ? [DL, { p: [8.2, 2.6, 3.6], c: [1.5, 1.25, 0.95], r: 4 }] : null, body: { look: 'orlando', pose: 'crossed', s: 2 } });
var LN = [
{ p: [[5.95, 0.92]], f: 0.05, w: [1], a: ['lookout'] }, { p: [[5.2, 0.5], [4.62, 1.0]], w: [4, 13], a: ['chat', 'chat'] }, { p: [[3.9, 0.66]], f: 0.35, w: [7], a: ['linger'] },
{ p: [[3.3, 0.42], [2.55, 0.5], [2.95, 1.2]], w: [6, 16, 2], a: ['chat', 'linger', 'chat'] }, { p: [[1.9, 0.62]], f: 0.6, w: [9], a: ['phone'] }, { p: [[1.3, 0.38], [0.72, 0.9]], w: [10, 19], a: ['chat', 'chat'] },
{ p: [[0.1, 0.27]], f: 1.4, w: [5], a: ['wall'] }, { p: [[-0.5, 0.72]], f: 0.15, w: [17], a: ['lookout'] }, { p: [[-1.3, 0.42], [-2.0, 0.6], [-1.55, 1.24]], w: [11, 14, 22], a: ['linger', 'chat', 'chat'] },
{ p: [[-2.85, 0.5], [-3.4, 0.95]], w: [12, 15], a: ['chat', co ? 'hug' : 'crossed'] }, { p: [[-4.1, 0.6]], f: -0.2, w: [20], a: ['linger'] }, { p: [[-4.75, 0.27]], f: 1.7, w: [8], a: ['wall'] },
{ p: [[-5.55, 0.45], [-6.1, 0.98]], w: [23, 0], a: ['chat', 'chat'] }, { p: [[-6.85, 0.62]], f: 0.2, w: [18], a: [co ? 'cold' : 'linger'] }, { p: [[-7.65, 0.45], [-8.35, 0.62], [-7.95, 1.26]], w: [21, 24, 3], a: ['chat', 'linger', 'chat'] }
];
if (OPEN) LN.slice(0, NT ? 15 : (DK ? 6 : 1)).forEach(function (g, k) {
var cx = 0, cz = 0; g.p.forEach(function (p) { cx += p[0] / g.p.length; cz += p[1] / g.p.length; });
g.p.forEach(function (p, j) {
var one = g.p.length < 2, fc = one ? g.f : Math.atan2(cz - p[1], cx - p[0]) + ((k * 3 + j * 5) % 5 - 2) * 0.09, to = -Math.atan2(Math.sin(0 - fc), Math.cos(0 - fc));
N.push({ id: 'line', grp: 'l' + k, x: p[0], z: p[1], name: '', hh: 1.7, face: fc, body: { look: WM + g.w[j], pose: g.a[j], s: k * 13 + j * 5 + 2, y: { cold: co, cup: 'none', to: Math.max(-1.1, Math.min(1.1, to)) } }, lamps: LIT ? [p[0] > 3 ? DL : { p: [p[0] + 1.6, 3.0, 3.2], c: [0.92, 0.72, 0.5], r: 5 }, { p: [3.4, 3.2, 3.6], c: [1.3, 1.02, 0.72], r: 6 }] : null });
});
});
A.friend({ x: 10.75, z: 0.75, face: 1.75, y0: 0, body: { look: WM + '25', pose: co ? 'cold' : 'phone', s: 8 } });
if (LIVE) N.push({ id: 'in1', name: '', only: true, x: 8.02, z: -1.75, y0: 0.03, face: -1.2, hh: 1.7, body: { look: 'c9', pose: 'chat', s: 71, y: { cup: 'none' } }, lamps: [{ p: [8.3, 2.3, -1.4], c: [1.5, 0.85, 0.42], r: 3 }] });
N.forEach(function (p) { K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var PS = K.passers(N, WM, env.late); PS.add({ ax: 'x', x: 32, z: 2.45, dir: -1, len: 60, at: -15, every: 81, look: 8, lamps: LIT ? [DL] : null }); PS.add({ ax: 'x', x: -20, z: 2.75, dir: 1, len: 58, at: -50, every: 103, look: 0 });
var TR = K.traffic(LI, AMB);
var CH = { st: 0, next: -1, t: 0, a: 0, stay: 0, lean: 0, last: -1, look: 0, talk: 0, n: 0 }, OVER = E.mesh(), HX = 8.93, ZIN = -2.0, OP = 1.45, cp = null;
if (LIVE) { cp = { id: 'chandler', name: '', x: HX, z: ZIN, face: 1.5708, hh: 1.86, y0: 0.02, away: true, walks: true, lamps: [{ p: [mid - 0.6, 2.3, 1.7], c: [1.9, 1.4, 0.95], r: 4 }, { p: [mid, 2.2, -1.5], c: [1.3, 0.72, 0.36], r: 2.6 }], body: { look: 'chandler', pose: 'walk', s: 0, y: {} } }; N.push(cp); }
function ease(v, to, k) { return v + (to - v) * Math.min(1, k); }
function chandler(t, late) {
var dt = CH.last < 0 ? 0 : Math.max(0, Math.min(0.12, t - CH.last)), y = cp.body.y, busy = A.busy ? A.busy('chandler') : false, want = 0; CH.last = t;
if (CH.next < 0) CH.next = t + 28 + Math.random() * 4;
if (CH.st < 1) { if (t > CH.next) { CH.st = 1; CH.t = 0; CH.n++; CH.lean = CH.n > 1 ? (Math.random() < 0.45 ? 1 : 0) : 0; CH.stay = (CH.lean ? 7.5 : 10) + Math.random() * 4; CH.f = Math.random() * 9; cp.z = ZIN; cp.face = 1.5708; cp.away = false; } }
if (CH.st > 0) CH.t += dt;
var goal = CH.lean ? -0.36 : 0.1;
if (!(CH.st - 1)) { cp.body.pose = 'walk'; cp.z += dt * 1.25; if (cp.z > goal) { cp.z = goal; CH.st = 2; CH.t = 0; } }
else if (!(CH.st - 2)) {
cp.body.pose = 'doorway'; if (busy) CH.t = Math.min(CH.t, CH.stay - 1.6);   // he stays until you are done talking, and a moment longer
var u = CH.t + CH.f, lk = busy ? 0.42 : (CH.t < 0.8 ? 0 : [0.95, 0.35, -0.85, -0.2, 0.7, -0.95, 0.1][Math.floor(u / 1.7) % 7]); CH.look = ease(CH.look, lk, dt * 4); CH.talk = ease(CH.talk, busy ? 1 : 0, dt * 5);
y.look = CH.look; y.talk = CH.talk; y.lean = ease(y.lean || 0, CH.lean, dt * 3); if (CH.t > CH.stay) { CH.st = 3; CH.t = 0; }
} else if (!(CH.st - 3)) { cp.body.pose = CH.t < 0.25 ? 'doorway' : 'stand'; y.look = CH.look = ease(CH.look, 0, dt * 8); y.lean = ease(y.lean || 0, 0, dt * 8); cp.face = 1.5708 + 3.1416 * Math.min(1, CH.t / 0.8); if (CH.t > 0.85) CH.st = 4; }
else if (!(CH.st - 4)) { cp.body.pose = 'walk'; cp.z -= dt * 1.25; if (cp.z < ZIN) { cp.away = true; if (CH.a < 0.01) { CH.st = 0; CH.next = t + 38 + Math.random() * Math.random() * 150; } } }
cp.name = CH.st > 0 ? (CH.st < 3 ? (cp.z > -0.62 ? 'chandler' : '') : '') : '';
if (!(CH.st - 1)) want = cp.z < -1.2 ? 0 : Math.min(OP, Math.atan((cp.z + 1.2) / 0.4)); else if (CH.st > 1) want = CH.st > 3 ? (cp.z > -1.0 ? OP : 0) : OP;
if (want > CH.a) CH.a = CH.st > 1 ? ease(CH.a, want, dt * 5) : want; else CH.a = Math.max(want, CH.a - dt * (CH.a > 0.22 ? 0.95 : 0.34));
var ex = D2[1] - Math.cos(CH.a) * 0.96, ez = dz + Math.sin(CH.a) * 0.96, hx = -(ex - cp.x) + 0.02, hz = ez - cp.z - 0.06; y.door = [Math.max(-0.56, Math.min(-0.24, hx)), 1.16, Math.max(-0.1, Math.min(0.42, hz))];
if (!cp.away) if (cp.z > -0.7) K.shadow(late, cp.x, cp.z, 0.45, 0.42, 0.045);
}
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, roadY: K.ROAD, dz: 5.5, mover: TR.mover, clear: TR.clear, t0: -1, over: LIVE ? OVER : null,
arrive: function () { if (!cp) return; CH.st = 0; CH.next = -1; CH.last = -1; CH.a = 0; CH.look = CH.talk = 0; cp.away = true; cp.name = ''; cp.body.y = {}; },
run: function (D, t, late) {
PS.run(t, late); if (!LIVE) return; chandler(t, late); var h = [D2[1] - 0.01, 0, dz], f = D.n; D.append(LF); D.spin(f, h, [0, 1, 0], CH.a); OVER.clear(); OVER.append(LG); OVER.spin(0, h, [0, 1, 0], CH.a);
}, door: CH,
shots: [
{ n: 'penny whistle', cam: [13.3, 5.75, 1.72, 6.3, 0, 2.62, 228] },
{ n: 'the door', cam: [7.0, 5.0, 1.6, 8.35, -0.2, 1.62, 262], who: ['orlando', 'chandler'] },
{ n: L('desde enfrente', 'across the street'), cam: [5.4, 16.6, 1.75, 8.6, 0, 3.35, 300] }
],
info: { spawn: [6, 5, 0], x0: -60, x1: 60, spots: {}, looks: [] }
};
};
})();
(function () {
window.__vicLines = {
street: [
['', 'ahorita voy por unos tacos', "i'm about to grab some tacos"],
['', '¿caminamos por la 18?', 'you wanna walk down 18th?'],
['', 'hace un buen que no venía', "i haven't been here in forever"],
['', 'ya voy, estoy a dos cuadras', "i'm coming, i'm like two blocks away"],
['', 'no encontré estacionamiento, di como cuatro vueltas', 'i circled the block like four times for parking'],
['', '¿ya comiste?', 'did you eat yet?', 'más o menos', 'kind of'],
['', 'mi mamá me encargó tortillas', 'my mom asked me to pick up tortillas'],
['', 'tengo 6 por ciento de pila', "i'm at six percent", 'siempre andas así', "you're always at six percent"],
['', '¿tú manejas o yo?', 'you driving or am i?'],
['', 'dale, te aviso', 'ok, i\'ll text you'],
['', 'no manches, se me olvidó la cartera', 'i forgot my wallet. again.'],
['', 'mi prima se acaba de mudar aquí a la vuelta', 'my cousin just moved in around the corner'],
['', 'el semáforo de aquí tarda un siglo', 'this light takes forever'],
['', 'órale pues, saludos a tu familia', ''],
['', 'tu perro me reconoció antes que tú', 'your dog recognized me before you did'],
['day !cold clear', 'qué bonito día', 'it is so nice out'],
['day', '¿vamos por un café primero?', "let's get coffee first"],
['day', 'tengo que regresar al trabajo en veinte minutos', 'i have to be back at work in twenty minutes'],
['early', 'ni me hables, no he tomado café', "don't talk to me, i haven't had coffee"],
['hot day clear', 'está pegando bien fuerte el sol', 'this sun is not playing'],
['hot', 'se me antoja algo frío', 'i need something cold'],
['cold !rain', 'hace un chingo de frío', "it's cold as hell out here"],
['cold', '¿por qué no trajiste guantes?', 'where are your gloves?', 'están en el carro', 'in the car'],
['cold', 'ya no siento la cara', "i can't feel my face"],
['snow', 'todavía no quitan la nieve de mi cuadra', "they still haven't plowed my block"],
['snow', 'cuidado, ahí está resbaloso', 'watch it, that part is ice'],
['snowing', 'ya empezó otra vez', "there it goes again"],
['snowing', '¿cuánto dicen que va a caer?', 'how much are we supposed to get?', 'ni idea, ya no les creo', "no idea. i don't believe them anymore"],
['snowing', 'se ve bonito, pero al rato hay que palear', "it's pretty until you gotta shovel it"],
['rain', '¿no que no iba a llover?', 'you said it wasn\'t gonna rain', 'eso decía el teléfono', "that's what my phone said"],
['rain', 'métete, te estás mojando', "get under here, you're getting soaked"],
['rain', 'mis tenis nuevos, no puede ser', 'my new shoes. come on.'],
['rain', '¿quién trajo paraguas?', 'who brought an umbrella?'],
['wet !rain', 'cuidado con el charco', 'watch the puddle'],
['fog', 'no se ve ni la esquina', "you can't even see the corner"],
['fog night', 'parece película', 'this looks like a movie'],
['clear day cold', 'hay sol pero no calienta nada', "it's sunny and it's doing nothing"],
['gray day !rain !snowing', 'está bien gris el cielo', "sky's been gray all day"],
['night wknd', '¿vas a salir hoy?', 'you going out tonight?', 'ya estoy afuera', 'i am out'],
['night wknd', 'hoy anda todo mundo en la calle', "everybody's out tonight"],
['night', '¿vas a ir al punch house al rato?', 'you going to punch house later?'],
['night', 'una y ya', 'one drink', 'eso dijiste ayer', "that's what you said yesterday"],
['night penny wknd', 'la fila del penny whistle está cabrona', 'damn the line at pennywhistle is crazy'],
['late', 'ya me voy, mañana trabajo', "i'm heading out, i work tomorrow"],
['late', 'avísame cuando llegues', 'text me when you get home'],
['late', '¿quién tiene hambre?', "who's hungry?", 'yo', 'me']
],
whistle: [
['night rain', 'llueva o truene, yo de aquí no me muevo', "rain or not, i'm not losing this spot"],
['night snowing', 'me está cayendo nieve en el trago… ah no, todavía no tengo trago', "there's snow in my drink. oh wait. no drink yet."],
['night', 'la fila va lenta hoy', "line's moving slow tonight"],
['night', 'dicen que hay dj adentro', "heard there's a dj inside"],
['night', 'ya mero entramos', 'almost in'],
['night cold', 'hace un frío…', "it's freezing out here…"],
['night', '¿traes identificación? orlando no perdona.', "you got ID? orlando don't play."],
['night', '¿cuánto llevamos aquí?', 'how long have we been standing here?', 'ni idea', 'i stopped counting'],
['night', '¿sí trajiste tu ID?', 'you brought your ID, right?', '...', '...'],
['night', 'ella ya está adentro, dice que sí vale la pena', "she's already inside. she says it's worth it"],
['night', 'se está moviendo. creo.', "it's moving. i think."],
['night', '¿quién toca hoy?', "who's djing tonight?"],
['night', 'si en diez minutos no entramos, vamos por tacos', 'if we\'re not in there in ten minutes we\'re getting tacos'],
['night', 'guárdame el lugar tantito', 'hold my spot for a sec'],
['night', 'somos cuatro. bueno, cinco.', "there's four of us. ok, five."],
['night', 'me encanta tu chamarra', 'i love your jacket', 'era de mi tío', "it was my uncle's"],
['night', '¿y si mejor vamos al punch house?', 'should we just go to punch house?'],
['night', 'la última vez me quedé hasta que prendieron las luces', 'last time i stayed until the lights came on'],
['night', 'esa canción se oye hasta acá', 'you can hear the song from out here'],
['night cold', 'debí traer otro suéter', "should've worn another sweater"],
['night cold', 'brinca, se quita el frío', 'jump around, it helps', 'no voy a brincar', "i'm not jumping"],
['night !cold', 'está perfecta la noche', 'the weather is perfect right now'],
['day', 'de noche no se puede ni pasar por aquí', "at night you can't even walk through here"]
],
pink: [
['', 'te juro que se me acaba de ir el tren', 'i swear i just missed the train'],
['', '¿este va al loop?', 'is this one going to the loop?', 'el de enfrente', 'other side'],
['', 'dice cuatro minutos', 'it says four minutes', 'hace rato también decía cuatro', 'it said four a while ago'],
['', 'los murales de esta estación nunca me cansan', 'i never get tired of the murals in this station'],
['', '¿me alcanza en la tarjeta?', 'do i have enough on my card?'],
['', 'hoy sí agarré asiento', 'i actually got a seat today'],
['', 'voy tarde, voy tardísimo', "i'm late. i'm so late."],
['', 'nos bajamos en western', "we're getting off at western"],
['day', 'salí temprano del trabajo', 'i got out of work early'],
['night', 'todavía hay tren, ¿verdad?', "trains are still running, right?"],
['cold', 'párate debajo del calentador', 'stand under the heater', 'no sirve', "it's broken"],
['cold', 'aquí arriba pega más el viento', "it's way windier up here"]
],
bean: [
['day', '¿quieres sentarte afuera?', 'you wanna sit outside?'],
['day !cold', 'la banca está libre', "the bench is open"],
['day', 'pídeme lo de siempre', 'get me the usual', 'nunca pides lo mismo', 'you never get the same thing'],
['day', '¿ya viste lo que hay en las paredes?', 'did you see what they have up on the walls?'],
['early', 'uno más y ya soy persona', 'one more cup and i\'ll be a person'],
['day', 'quedamos de vernos aquí a las doce', 'we said noon, right?'],
['day', 'terminé mi tarea aquí todo el semestre', 'i did a whole semester of homework in there'],
['cold', 'algo caliente, lo que sea', 'something hot, anything'],
['night', 'ya cerraron. mañana.', "they're closed. tomorrow."]
],
anti: [
['day', 'huele a café hasta la esquina', 'you can smell the coffee from the corner'],
['day', 'compré una bolsa para la casa', 'i got a bag to take home'],
['day', '¿con leche o sin leche?', 'milk or no milk?', 'así solo', 'just black'],
['day', 'vengo en bici cuando se puede', 'i bike here when i can'],
['early', 'llegamos antes que todos', 'we beat the rush'],
['day', 'no, tú pagaste la otra vez', 'no, you paid last time'],
['night', 'mañana temprano pasamos por café', "let's come back for coffee in the morning"]
],
allport: [
['night', '¿ya bajaste al punch house?', 'you been down to punch house yet?', 'ahorita voy', "going now"],
['night', 'hay concierto en thalia, ¿no?', "there's a show at thalia, right?"],
['night', '¿quién toca hoy?', "who's djing tonight?"],
['day', 'mis papás se casaron en esa iglesia', 'my parents got married in that church'],
['', 'quedamos en la esquina de takumi', 'she said the corner by takumi'],
['', 'mira nada más ese edificio', 'i always look up at that building'],
['night', 'nos vemos abajo', 'meet me downstairs'],
['!night', 'aquí nos vemos al rato', "we'll meet back here later"]
],
donpedro: [
['day', 'media libra de maciza y ya', 'half a pound and that\'s it', 'nunca es media libra', "it's never half a pound"],
['day', '¿quién se formó?', "who's holding our spot?"],
['day wknd', 'los domingos hay que llegar temprano', 'on weekends you have to get here early'],
['day', 'no se te olvide la salsa', "don't forget the salsa"],
['night', 'se me antojaron las carnitas y ya cerraron', "i want carnitas and they're closed"],
['', 'llevo para toda la casa', "i'm bringing some home for everybody"],
['hot', 'una paleta de limón, porfa', 'a lime paleta, please'],
['cold', 'un champurrado y se me quita todo', 'a champurrado fixes everything']
],
coyotes: [
['', 'yo quiero de pastor', 'i want al pastor', 'yo de asada', 'asada for me'],
['', 'pide unos para llevar, para mi mamá', 'get some to go, for my mom'],
['night', 'unos tacos y ya nos vamos', 'a few tacos and then we go home'],
['', '¿verde o roja?', 'green or red?', 'las dos', 'both'],
['cold', 'métete, adentro está calientito', "let's go in, it's warm in there"]
],
coyin: [
['', 'pásame los limones', 'pass me the limes'],
['', '¿otro?', 'one more?', 'uno más y ya', 'one more and i\'m done'],
['', 'esta salsa sí pica', 'this salsa is actually hot'],
['', 'provecho', 'enjoy your food'],
['', 'siempre pedimos lo mismo', 'we always get the same thing'],
['cold', 'con este frío se antoja un caldo', 'this is soup weather'],
['', 'yo pago, tú pagaste la otra vez', "i got it, you paid last time"]
],
park: [
['day', '¿jugamos o nomás vamos a platicar?', 'are we playing or are we just talking?'],
['day', '¿ya fuiste al museo?', 'have you been to the museum lately?', 'desde la prepa no', 'not since high school'],
['', 'aquí aprendí a andar en bici', 'i learned how to ride a bike right here'],
['day !cold', 'hay que traer una cobija la próxima', "next time we're bringing a blanket"],
['day', 'suéltalo, déjalo correr', 'let him off, let him run'],
['cold', 'una vuelta más y nos vamos', 'one more lap and we go'],
['night', 'qué callado está', "it's so quiet"],
['night', 'ya vámonos, mañana regresamos', "let's go, we'll come back tomorrow"]
],
punch: [
['', '¿otro?', 'another one?', 'otro', 'another one'],
['', 'no te oigo', "i can't hear you", '¡que no te oigo!', "I CAN'T HEAR YOU"],
['', 'esta es mi canción', 'this is my song'],
['', 'el pez globo me está viendo', 'the pufferfish is looking at me'],
['', 'ponche para la mesa', 'punch for the table'],
['', '¿bailas?', 'you dancing?', 'dame cinco minutos', 'give me five minutes'],
['', '¿es tu cumpleaños?', 'is it your birthday?', 'no', 'no'],
['', 'vámonos cerca de las bocinas', "let's get closer to the speakers"],
['', 'cuídame la bolsa', 'watch my bag for a sec'],
['', 'está buenísimo este vaso', 'i like this glass'],
['', 'aquí me quedaría a vivir', 'i could live in here'],
['', 'pregúntale qué tiene', "ask what's in it", 'ron. creo.', 'rum. i think.'],
['', 'hace un buen que no te veía', "i haven't seen you in so long"],
['', 'el sillón de allá atrás está libre', 'nobody ever checks the couch in the back'],
['cold', 'no me quiero volver a poner la chamarra', "i don't wanna put my coat back on"],
['late', 'la última y nos vamos', 'last one and we go', 'ajá', 'sure']
]
};
})();
(function () {
if (window.__vicCorner) return;
var LIST = [['dino', 'un dinosaurio chiquito', 'a tiny dinosaur'], ['marble', 'una canica', 'a marble'], ['car', 'un carrito', 'a toy car'], ['die', 'un dado', 'a lucky die'], ['bracelet', 'una pulsera de la amistad', 'a friendship bracelet'], ['ring', 'un anillo', 'a little ring'], ['key', 'un llavero', 'a keychain'], ['cap', 'un dije de corcholata', 'a bottle-cap charm'], ['smile', 'una calcomanía de carita', 'a smiley sticker'], ['duck', 'un patito de hule', 'a rubber duck']];
function icon(k) {
var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 20; function F(col, a, b, w, h) { x.fillStyle = col; x.fillRect(a, b, w, h); } function O(col, a, b, q) { x.fillStyle = col; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); } function R(col, a, b, q, w) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(a, b, q, 0, 7); x.stroke(); }
({
dino: function () { F('#3f8f4a', 4, 9, 9, 6); F('#3f8f4a', 11, 4, 6, 4); F('#3f8f4a', 10, 6, 4, 5); F('#3f8f4a', 1, 11, 4, 2); F('#2f6f3a', 5, 15, 2, 3); F('#2f6f3a', 10, 15, 2, 3); F('#e2b33c', 5, 7, 2, 2); F('#e2b33c', 8, 7, 2, 2); F('#111', 14, 5, 1, 1); },
marble: function () { O('#2f6fb0', 10, 10, 7); O('#6fb0e0', 8, 8, 4); F('#e8a23c', 9, 7, 2, 7); F('#fff', 6, 5, 2, 2); },
car: function () { F('#c22b2b', 1, 9, 18, 5); F('#c22b2b', 5, 5, 9, 4); F('#cfe4ee', 6, 6, 3, 3); F('#cfe4ee', 10, 6, 3, 3); O('#1b1b1e', 5, 15, 2.4); O('#1b1b1e', 15, 15, 2.4); },
die: function () { F('#f1efe6', 3, 3, 14, 14); F('#c9c5b8', 3, 15, 14, 2); [[5, 5], [12, 5], [9, 9], [5, 12], [12, 12]].forEach(function (q) { F('#1b1b1e', q[0], q[1], 2, 2); }); },
bracelet: function () { for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283; F(['#d8437a', '#f0b43a', '#2fa39a', '#5a5ac0'][i % 4], 9 + Math.cos(a) * 7, 9 + Math.sin(a) * 5, 3, 3); } },
ring: function () { R('#d9b24a', 10, 12, 5, 2); F('#5fd0c0', 8, 3, 4, 4); F('#c9fff4', 8, 3, 2, 2); },
key: function () { R('#c9ced2', 7, 6, 4, 2); F('#c9ced2', 10, 9, 1, 3); F('#e0568a', 8, 11, 7, 7); F('#ffd0e0', 10, 13, 3, 3); },
cap: function () { O('#b8322a', 10, 11, 7); O('#e4e0d2', 10, 11, 4.5); F('#b8322a', 9, 8, 2, 6); F('#b8322a', 7, 10, 6, 2); R('#c9ced2', 10, 3, 2, 1); },
smile: function () { O('#f3cf2f', 10, 10, 8); F('#1b1b1e', 6, 6, 2, 3); F('#1b1b1e', 12, 6, 2, 3); x.strokeStyle = '#1b1b1e'; x.lineWidth = 1.6; x.beginPath(); x.arc(10, 10.5, 4.6, 0.3, 2.8); x.stroke(); },
duck: function () { O('#f4cf2c', 9, 13, 5.5); O('#f4cf2c', 13, 7, 4); F('#f4cf2c', 3, 9, 3, 4); F('#e8782a', 16, 7, 3, 2); F('#111', 14, 5, 1, 2); }
})[k]();
c.style.cssText = 'width:20px;height:20px;image-rendering:pixelated;vertical-align:middle;'; return c;
}
window.__vicCorner = function (o) {
var E = o.E, K = o.K, env = o.env, L = o.L, M = o.M, R = K.R, sh = K.sh, paint = K.paint, r = K.rng(77), PX = o.PX, PZ = o.PZ, m = K.m, BADW = env.rain > 0 ? true : env.falls > 0, LIT = env.night ? true : env.dusk;
function has(a, b) { return a.indexOf(b) > -1; }
var X0 = PX + 0.1, X1 = X0 + 0.2, YB = 1.14, YT = 1.5, HZ = 0.17, SH = 1.32, col = K.flat('#2c8f8a', 40), colD = K.flat('#1f6d69', 30), trim = K.flat('#d9a63c', 40), roof = K.flat('#a8452f', 50), steel = K.flat('#9aa0a4', 20);
var wood = { t: paint(32, 32, function (x, w, h) { R(x, '#b98a56', 0, 0, w, h); for (var q = 0; q < 22; q++) { x.globalAlpha = 0.5; R(x, sh('#b98a56', 0.72 + r() * 0.4), 0, r() * h, w, 1); } x.globalAlpha = 1; }) };
M.box(col, X0, X0 + 0.014, YB, YT, PZ - HZ, PZ + HZ, {}); [[-HZ, -HZ + 0.014], [HZ - 0.014, HZ]].forEach(function (z) { M.box(col, X0, X1, YB, YT, PZ + z[0], PZ + z[1], {}); }); M.box(col, X0, X1, YB, YB + 0.014, PZ - HZ, PZ + HZ, {}); M.box(col, X0, X1, YT - 0.014, YT, PZ - HZ, PZ + HZ, {});
M.quad(wood, [X0 + 0.016, YB, PZ + HZ], [X0 + 0.016, YB, PZ - HZ], [X0 + 0.016, YT, PZ - HZ], [X0 + 0.016, YT, PZ + HZ], { n: [1, 0, 0] }); M.box(wood, X0 + 0.015, X1 - 0.02, SH - 0.012, SH, PZ - HZ + 0.014, PZ + HZ - 0.014, {}); M.quad(wood, [X0, YB + 0.0145, PZ + HZ], [X1, YB + 0.0145, PZ + HZ], [X1, YB + 0.0145, PZ - HZ], [X0, YB + 0.0145, PZ - HZ], { n: [0, 1, 0] });
[1, -1].forEach(function (s) { M.quad(roof, [X0 - 0.03, YT - 0.02, PZ + s * (HZ + 0.045)], [X1 + 0.05, YT - 0.02, PZ + s * (HZ + 0.045)], [X1 + 0.05, YT + 0.12, PZ], [X0 - 0.03, YT + 0.12, PZ], { n: [0, 0.8, s * 0.6] }); M.quad({ t: roof.t, two: true }, [X1 + 0.05, YT - 0.035, PZ + s * (HZ + 0.045)], [X1 + 0.05, YT + 0.105, PZ], [X1 + 0.05, YT + 0.125, PZ], [X1 + 0.05, YT - 0.015, PZ + s * (HZ + 0.045)], { n: [1, 0, 0] }); if (env.snow) M.quad(m.lump, [X0 - 0.03, YT - 0.005, PZ + s * (HZ + 0.04)], [X1 + 0.05, YT - 0.005, PZ + s * (HZ + 0.04)], [X1 + 0.05, YT + 0.145, PZ], [X0 - 0.03, YT + 0.145, PZ], { n: [0, 0.8, s * 0.6] }); });
M.tri(col, [X1, YT, PZ + HZ], [X1, YT, PZ - HZ], [X1, YT + 0.11, PZ], [1, 0, 0], [1, 0, 0], [1, 0, 0], [0, 0], [32, 0], [16, 16]); M.tri(col, [X0, YT, PZ + HZ], [X0, YT, PZ - HZ], [X0, YT + 0.11, PZ], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [0, 0], [32, 0], [16, 16]);
[YB + 0.05, YT - 0.06].forEach(function (y) { M.chain(steel, [[PX, y, PZ], [PX, y + 0.025, PZ]], [0.098, 0.098], 10, { cap: true }); M.box(steel, PX + 0.06, X0 + 0.004, y, y + 0.025, PZ - 0.05, PZ + 0.05, {}); });
var sign = { fine: true, t: paint(256, 112, function (x, w, h) { R(x, '#e9dfc4', 0, 0, w, h); for (var q = 0; q < 30; q++) { x.globalAlpha = 0.25; R(x, '#b9a67c', 0, r() * h, w, 1); } x.globalAlpha = 1; R(x, '#2c8f8a', 0, 0, w, 6); R(x, '#2c8f8a', 0, h - 6, w, 6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7a2a20'; x.font = 'bold 47px "Comic Sans MS","Trebuchet MS",Verdana,sans-serif'; x.fillText('take one,', w / 2, 34, w - 18); x.fillText('leave one.', w / 2, 80, w - 18); }) };
M.box(wood, X1 - 0.02, X1 - 0.006, YB - 0.155, YB - 0.02, PZ - 0.155, PZ + 0.155, {}); M.quad(sign, [X1 - 0.004, YB - 0.152, PZ + 0.152], [X1 - 0.004, YB - 0.152, PZ - 0.152], [X1 - 0.004, YB - 0.023, PZ - 0.152], [X1 - 0.004, YB - 0.023, PZ + 0.152], { n: [1, 0, 0], sub: 9 }); [-0.12, 0.12].forEach(function (z) { M.chain(steel, [[X1 - 0.012, YB - 0.03, PZ + z], [X1 - 0.012, YB + 0.01, PZ + z]], [0.004, 0.004], 4, {}); });
o.light([X1 + 0.75, 1.34, PZ + 0.25], [1, 0.95, 0.86], env.night ? 0.3 : 0.5, 1.15, { no: true });   // its door faces away from the sun
if (LIT) o.light([X1 - 0.03, YT - 0.05, PZ], [1, 0.8, 0.5], env.night ? 1.1 : 0.6, 0.9, { no: true });
var DM = E.mesh(), dz0 = PZ - HZ + 0.006, dz1 = PZ + HZ - 0.006, face = { fine: true, t: paint(96, 104, function (x, w, h) { R(x, '#2c8f8a', 0, 0, w, h); K.speck(x, w, h, '#2c8f8a', 60, r, 0.85, 1.12, 4); x.strokeStyle = '#d9a63c'; x.lineWidth = 4; x.strokeRect(6, 6, w - 12, h - 12); for (var q = 0; q < 10; q++) { var a = q / 10 * 6.283; x.fillStyle = q % 2 ? '#d8437a' : '#f0b43a'; x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * 17, h / 2 - 4 + Math.sin(a) * 17, 11, 6, a, 0, 7); x.fill(); } x.fillStyle = '#7a2a20'; x.beginPath(); x.arc(w / 2, h / 2 - 4, 8, 0, 7); x.fill(); x.fillStyle = '#3f8f4a'; x.beginPath(); x.ellipse(w / 2 - 12, h - 20, 12, 4, 0.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(w / 2 + 12, h - 20, 12, 4, -0.5, 0, 7); x.fill(); }) };
DM.box(colD, X1 + 0.001, X1 + 0.014, YB + 0.004, YT - 0.004, dz0, dz1, {}); DM.quad(face, [X1 + 0.0155, YB + 0.004, dz1], [X1 + 0.0155, YB + 0.004, dz0], [X1 + 0.0155, YT - 0.004, dz0], [X1 + 0.0155, YT - 0.004, dz1], { n: [1, 0, 0] }); DM.quad(wood, [X1, YB + 0.004, dz0], [X1, YB + 0.004, dz1], [X1, YT - 0.004, dz1], [X1, YT - 0.004, dz0], { n: [-1, 0, 0] }); DM.chain(trim, [[X1 + 0.014, 1.32, dz0 + 0.03], [X1 + 0.036, 1.32, dz0 + 0.03]], [0.011, 0.014], 7, { cap: true, axis: [0, 1, 0] }); [YB + 0.06, YT - 0.08].forEach(function (y) { DM.box(steel, X1 + 0.012, X1 + 0.018, y, y + 0.03, dz1 - 0.05, dz1 + 0.004, {}); });
var C = {}; function fl(c) { return C[c] || (C[c] = K.flat(c, 8)); }
function thing(D, k, x, y, z) {
var f = D.n; function ball(c, X, Y, Z, q) { D.lathe(fl(c), X, Z, [[0.001, Y - q], [q * 0.7, Y - q * 0.7], [q, Y], [q * 0.7, Y + q * 0.7], [0.001, Y + q]], 9, {}); }
function hoop(c, cy, q, w, flat) { var P = [], n; for (n = 0; n < 13; n++) { var a = n / 12 * 6.2832; P.push(flat ? [Math.cos(a) * q, cy, Math.sin(a) * q] : [Math.cos(a) * q, cy + Math.sin(a) * q, 0]); } D.chain(fl(c), P, P.map(function () { return w; }), 5, { axis: flat ? [0, 1, 0] : [0, 0, 1] }); }
if (has(k, 'dino')) { D.chain(fl('#3f8f4a'), [[-0.055, 0.02, 0], [-0.028, 0.03, 0], [0, 0.038, 0], [0.022, 0.05, 0], [0.032, 0.075, 0]], [0.004, 0.013, 0.02, 0.014, 0.01], 7, {}); D.chain(fl('#3f8f4a'), [[0.02, 0.078, 0], [0.036, 0.081, 0], [0.056, 0.074, 0]], [0.008, 0.013, 0.007], 7, { cap: true }); [-0.012, 0.014].forEach(function (a) { [-0.01, 0.01].forEach(function (b) { D.chain(fl('#2f6f3a'), [[a, 0.03, b], [a, 0, b * 1.3]], [0.008, 0.007], 5, {}); }); }); for (var n = 0; n < 4; n++) D.box(fl('#e2b33c'), -0.028 + n * 0.014, -0.021 + n * 0.014, 0.05 + n * 0.003, 0.063 + n * 0.004, -0.003, 0.003, {}); D.box(fl('#111111'), 0.036, 0.04, 0.082, 0.087, 0.009, 0.013, {}); }
if (has(k, 'marble')) { ball('#2f6fb0', 0, 0.022, 0, 0.022); D.chain(fl('#e8a23c'), [[-0.012, 0.012, 0.019], [0.002, 0.024, 0.023], [0.012, 0.034, 0.016]], [0.005, 0.006, 0.004], 4, {}); D.box(fl('#ffffff'), -0.012, -0.006, 0.03, 0.036, 0.015, 0.02, {}); }
if (has(k, 'car')) { D.box(fl('#c22b2b'), -0.05, 0.05, 0.012, 0.03, -0.02, 0.02, {}); D.box(fl('#cfe4ee'), -0.026, 0.02, 0.03, 0.046, -0.016, 0.016, {}); D.box(fl('#c22b2b'), -0.022, 0.016, 0.046, 0.05, -0.017, 0.017, {}); D.box(fl('#c22b2b'), -0.006, -0.001, 0.03, 0.046, -0.0165, 0.0165, {}); [-0.03, 0.03].forEach(function (a) { D.chain(fl('#1b1b1e'), [[a, 0.012, -0.024], [a, 0.012, 0.024]], [0.012, 0.012], 8, { cap: true, axis: [0, 1, 0] }); }); D.box(fl('#f3e9b0'), 0.05, 0.052, 0.018, 0.025, 0.006, 0.015, {}); }
if (has(k, 'die')) { D.box(fl('#f1efe6'), -0.022, 0.022, 0, 0.044, -0.022, 0.022, {}); [[-0.012, 0.01], [0.012, 0.01], [0, 0.022], [-0.012, 0.034], [0.012, 0.034]].forEach(function (q) { D.box(fl('#1b1b1e'), q[0] - 0.0045, q[0] + 0.0045, q[1] - 0.0045, q[1] + 0.0045, 0.022, 0.025, {}); }); }
if (has(k, 'bracelet')) for (n = 0; n < 16; n++) { var a = n / 16 * 6.2832, b = (n + 1) / 16 * 6.2832; D.chain(fl(['#d8437a', '#f0b43a', '#2fa39a', '#5a5ac0'][n % 4]), [[Math.cos(a) * 0.044, 0.012 + Math.max(0, -Math.sin(a)) * 0.03, Math.sin(a) * 0.03], [Math.cos(b) * 0.044, 0.012 + Math.max(0, -Math.sin(b)) * 0.03, Math.sin(b) * 0.03]], [0.0085, 0.0085], 5, { axis: [0, 1, 0] }); }
if (has(k, 'ring')) { hoop('#d9b24a', 0.024, 0.02, 0.0045); D.lathe(fl('#5fd0c0'), 0, 0, [[0.004, 0.043], [0.012, 0.052], [0.008, 0.06], [0.001, 0.062]], 6, {}); }
if (has(k, 'key')) { hoop('#c9ced2', 0.058, 0.018, 0.003); D.chain(fl('#c9ced2'), [[0, 0.04, 0], [0, 0.03, 0]], [0.003, 0.003], 4, {}); D.box(fl('#e0568a'), -0.02, 0.02, 0, 0.032, -0.004, 0.004, {}); D.box(fl('#ffd0e0'), -0.009, 0.009, 0.008, 0.024, 0.004, 0.005, {}); }
if (has(k, 'cap')) { D.chain(fl('#b8322a'), [[0, 0.03, -0.005], [0, 0.03, 0.005]], [0.03, 0.026], 14, { cap: true, axis: [0, 1, 0] }); D.chain(fl('#e4e0d2'), [[0, 0.03, 0.005], [0, 0.03, 0.0065]], [0.018, 0.018], 12, { cap: true, axis: [0, 1, 0] }); D.box(fl('#b8322a'), -0.012, 0.012, 0.027, 0.033, 0.0066, 0.0075, {}); D.box(fl('#b8322a'), -0.003, 0.003, 0.018, 0.042, 0.0066, 0.0075, {}); hoop('#c9ced2', 0.066, 0.007, 0.002); }
if (has(k, 'smile')) { m.smile = m.smile || { mode: 1, two: true, fine: true, t: paint(48, 48, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#f7f4ea'; x.beginPath(); x.arc(24, 24, 23, 0, 7); x.fill(); x.fillStyle = '#f3cf2f'; x.beginPath(); x.arc(24, 24, 20, 0, 7); x.fill(); R(x, '#1b1b1e', 15, 14, 5, 8); R(x, '#1b1b1e', 28, 14, 5, 8); x.strokeStyle = '#1b1b1e'; x.lineWidth = 3.4; x.beginPath(); x.arc(24, 25, 11.5, 0.35, 2.8); x.stroke(); }) }; D.quad(m.smile, [-0.034, 0.001, 0.008], [0.034, 0.001, 0.008], [0.034, 0.067, -0.018], [-0.034, 0.067, -0.018], { n: [0, 0.3, 0.95] }); }
if (has(k, 'duck')) { D.lathe(fl('#f4cf2c'), 0, 0, [[0.012, 0], [0.028, 0.008], [0.03, 0.02], [0.018, 0.034], [0.002, 0.036]], 9, {}); D.chain(fl('#f4cf2c'), [[-0.02, 0.022, 0], [-0.042, 0.036, 0]], [0.012, 0.004], 6, { cap: true }); ball('#f4cf2c', 0.014, 0.047, 0, 0.017); D.chain(fl('#e8782a'), [[0.028, 0.045, 0], [0.043, 0.043, 0]], [[0.009, 0.005], [0.007, 0.003]], 6, { cap: true, axis: [0, 0, 1] }); D.box(fl('#111111'), 0.02, 0.024, 0.05, 0.055, 0.013, 0.016, {}); }
D.place(f, x, y, z, ({ dino: 0.4, car: 0.45, duck: 0.6, die: 0.3 }[k] || 0), 1.12);
}
var SPOT = [[SH + 0.001, 0.078], [SH + 0.001, -0.078], [YB + 0.016, 0.078], [YB + 0.016, -0.078]], IN = [null, null, null, null], DO = { a: 0, to: 0, near: false };
function box(D, dt) {
if (DO.a < DO.to) DO.a = Math.min(DO.to, DO.a + dt / 0.75); else DO.a = Math.max(DO.to, DO.a - dt / 0.55);
var k = DO.a * DO.a * (3 - 2 * DO.a), f = D.n, LA = o.lights(), am = o.amb(); D.append(DM); D.spin(f, [X1 + 0.008, 0, dz1], [0, 1, 0], k * 1.95); D.shade(f, [X1 + 0.12, 1.32, PZ + 0.1], LA, am);
if (DO.a > 0.05) { f = D.n; IN.forEach(function (q, n) { if (q) thing(D, q, X0 + 0.11, SPOT[n][0], PZ + SPOT[n][1]); }); D.shade(f, [X1 + 0.02, 1.36, PZ], LA, { c: am.c.map(function (v) { return Math.max(0.42, v * 1.1); }), up: [0.1, 0.1, 0.1], dn: [0, 0, 0] }); }
}
var fur = { t: paint(64, 64, function (x, w, h) { R(x, '#8f7354', 0, 0, w, h); for (var q = 0; q < 260; q++) { x.globalAlpha = 0.5; R(x, sh('#8f7354', 0.78 + r() * 0.45), r() * w, r() * h, 3, 1); } x.globalAlpha = 1; for (q = 0; q < 8; q++) { for (var e = 0; e < 16; e++) R(x, '#4a3626', e * 4, q * 8 + 2 + Math.sin(e * 0.9 + q) * 1.6, 4, 2.4 + r()); } R(x, '#4a3626', 28, 0, 8, h); R(x, '#cdb99a', 0, 0, 7, h); R(x, '#cdb99a', 57, 0, 7, h); }) }, fr2 = K.flat('#8f7354', 60), frD = K.flat('#4a3626', 20), wh = K.flat('#e9e2d4', 20), pink = K.flat('#c98078', 4), eyeM = K.flat('#a9c04a', 4), blk = K.flat('#15130f', 4);
function catFace(shut) { return { fine: true, t: paint(64, 64, function (x, w, h) {
R(x, '#8f7354', 0, 0, w, h); for (var q = 0; q < 150; q++) { x.globalAlpha = 0.5; R(x, sh('#8f7354', 0.8 + r() * 0.4), r() * w, r() * h, 1, 3); } x.globalAlpha = 1;
x.strokeStyle = '#4a3626'; x.lineWidth = 3; [[24, 2, 26, 18], [32, 0, 32, 19], [40, 2, 38, 18], [2, 30, 13, 33], [1, 40, 13, 41], [62, 30, 51, 33], [63, 40, 51, 41]].forEach(function (l) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); });
x.fillStyle = '#e9e2d4'; x.beginPath(); x.ellipse(32, 47, 15, 12, 0, 0, 7); x.fill(); x.fillStyle = '#b89a76'; x.fillRect(29, 20, 6, 20);
[-1, 1].forEach(function (e) { var cx = 32 + e * 13; if (shut) { x.strokeStyle = '#2a1c12'; x.lineWidth = 2.4; x.beginPath(); x.arc(cx, 27, 6, 0.35, 2.8); x.stroke(); return; } x.fillStyle = '#2a1c12'; x.beginPath(); x.ellipse(cx, 30, 8.4, 7, -e * 0.25, 0, 7); x.fill(); x.fillStyle = '#b9cf52'; x.beginPath(); x.ellipse(cx, 30, 6.6, 5.4, -e * 0.25, 0, 7); x.fill(); x.fillStyle = '#12100c'; x.beginPath(); x.ellipse(cx, 30, LIT ? 4 : 2.1, 5, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(cx - 3, 26, 2, 2); });
}) }; }
var FC = [catFace(false), catFace(true)];
var PO = {
stand: { r: [0, 0.215, -0.16], m: [0, 0.21, -0.02], c: [0, 0.215, 0.12], h: [0, 0.31, 0.21], ff: [0.045, 0.12, 0], bf: [0.05, -0.17, 0], t: [[0, 0.24, -0.22], [0, 0.31, -0.3], [0, 0.42, -0.33], [0.01, 0.5, -0.3]], q: 1 },
sit: { r: [0, 0.095, -0.1], m: [0, 0.16, -0.045], c: [0, 0.235, 0.035], h: [0, 0.355, 0.075], ff: [0.034, 0.085, 0], bf: [0.085, 0.02, 0], t: [[0.02, 0.05, -0.19], [0.12, 0.03, -0.17], [0.175, 0.026, -0.05], [0.14, 0.026, 0.08]], q: 1.12 },
low: { r: [0, 0.112, -0.14], m: [0, 0.112, -0.03], c: [0, 0.1, 0.095], h: [0, 0.15, 0.185], ff: [0.05, 0.105, 0], bf: [0.062, -0.1, 0], t: [[0.01, 0.09, -0.23], [0.04, 0.05, -0.3], [0.1, 0.034, -0.34], [0.16, 0.034, -0.32]], q: 1.05 },
stretch: { r: [0, 0.255, -0.15], m: [0, 0.185, -0.03], c: [0, 0.1, 0.12], h: [0, 0.135, 0.235], ff: [0.05, 0.3, 0], bf: [0.05, -0.17, 0], t: [[0, 0.3, -0.2], [0, 0.4, -0.25], [0, 0.5, -0.24], [0.02, 0.57, -0.2]], q: 1 }
};
function mixP(a, b, k) { function v(p, q) { return p.map ? p.map(function (u, n) { return v(u, q[n]); }) : p + (q - p) * k; } var u = {}, n; for (n in a) u[n] = v(a[n], b[n]); return u; }
function cat(D, p, t, s) {
var f = D.n, q = p.q, br = 1 + Math.sin(t * 2.1) * 0.012, sc = q * br, n;
D.chain(fur, [[p.r[0] * 1.02, p.r[1], p.r[2] - 0.045], p.r, p.m, p.c, [p.c[0] + (p.h[0] - p.c[0]) * 0.45, p.c[1] + (p.h[1] - p.c[1]) * 0.45, p.c[2] + (p.h[2] - p.c[2]) * 0.45]], [0.035, 0.074 * sc, 0.077 * sc, 0.066 * sc, 0.046], 10, { cap: true, rep: 1 });
[-1, 1].forEach(function (e) {
[[p.ff, p.c, 0, 0.026], [p.bf, p.r, 1.6, 0.034]].forEach(function (l, b) {
var a = s.g * 2.8 * t * 3.6 + l[2] + (e > 0 ? 3.1416 : 0), up = Math.max(0, Math.cos(a)) * 0.035 * s.g, dz = Math.sin(a) * 0.055 * s.g, X = l[1][0] * 0.4 + e * l[0][0], Z = l[0][1] + dz, hid = l[0][2]; if (hid > 0.6) return; var top = [l[1][0] + e * 0.04, l[1][1] - 0.02, l[1][2] + (b ? 0 : 0.01)], kn = [X + e * 0.004, (top[1] + 0.02) * 0.5, (top[2] + Z) / 2 + (b ? -0.018 : 0.006)];
D.chain(fr2, [top, kn, [X, 0.05 + up, Z]], [l[3] * 1.25, l[3], 0.017], 6, {}); D.chain(wh, [[X, 0.056 + up, Z], [X, 0.02 + up, Z + 0.004]], [0.0175, 0.018], 6, {}); D.chain(wh, [[X, 0.017 + up, Z - 0.012], [X, 0.016 + up, Z + 0.032]], [0.017, 0.013], 6, { cap: true });
});
if (p.q > 1.06) if (p.bf[2] < 0.5) D.chain(fr2, [[e * 0.055, 0.085, -0.095], [e * 0.075, 0.09, -0.04], [e * 0.08, 0.05, 0.005]], [0.045, 0.062, 0.03], 8, { cap: true });
});
var tp = p.t.map(function (v, k) { var w = Math.sin(t * 1.7 + k) * 0.012 * k + s.flick * 0.035 * Math.max(0, k - 1.5) * Math.sin(t * 9); return [v[0] + w, v[1] + (k > 2 ? Math.abs(w) * 0.6 : 0), v[2]]; }); D.chain(fur, [[p.r[0], p.r[1], p.r[2] - 0.03]].concat(tp), [0.024, 0.021, 0.019, 0.018, 0.012], 7, { cap: true });
var h = D.n, fm = FC[s.blink > 0.5 ? 1 : 0], n2 = 12; D.chain(fur, [[0, 0, -0.054], [0, 0.004, -0.034], [0, 0.004, 0.0], [0, 0.0, 0.028]], [0.026, 0.05, 0.0575, 0.05], 12, { cap: true });
for (n = 0; n < n2; n++) { var a0 = n / n2 * 6.2832, a1 = (n + 1) / n2 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), q0 = [c0 * 0.056, s0 * 0.052, 0.02], q1 = [c1 * 0.056, s1 * 0.052, 0.02], w0 = [c0 * 0.03, s0 * 0.028, 0.046], w1 = [c1 * 0.03, s1 * 0.028, 0.046], C0 = [0, -0.004, 0.052]; function U(p) { return [32 - p[0] * 540, 32 - p[1] * 580]; } var N0 = [c0 * 0.5, s0 * 0.5, 0.7], N1 = [c1 * 0.5, s1 * 0.5, 0.7], ZZ = [0, 0, 1]; D.tri(fm, q0, q1, w1, N0, N1, N1, U(q0), U(q1), U(w1)); D.tri(fm, q0, w1, w0, N0, N1, N0, U(q0), U(w1), U(w0)); D.tri(fm, w0, w1, C0, N0, N1, ZZ, U(w0), U(w1), U(C0)); }
D.chain(wh, [[0, -0.02, 0.036], [0, -0.021, 0.057], [0, -0.022, 0.064]], [[0.022, 0.014], [0.018, 0.0125], [0.01, 0.007]], 8, { cap: true, axis: [1, 0, 0] }); D.box(pink, -0.006, 0.006, -0.0135, -0.0075, 0.058, 0.066, {}); D.box(frD, -0.0012, 0.0012, -0.027, -0.0135, 0.063, 0.0655, {});
[-1, 1].forEach(function (e) {
var tw = e > 0 ? s.ear : 0, fl = s.flat || 0; D.chain(fr2, [[e * 0.034, 0.032, -0.008], [e * (0.041 + fl * 0.013), 0.06 - fl * 0.012, -0.01 - tw * 0.01 - fl * 0.006], [e * (0.045 + tw * 0.012 + fl * 0.031), 0.089 - fl * 0.03, -0.012 - fl * 0.014]], [[0.021, 0.011], [0.014, 0.008], [0.002, 0.002]], 5, { axis: [1, 0, 0] }); D.chain(pink, [[e * 0.036, 0.042, 0.003], [e * (0.043 + tw * 0.008 + fl * 0.022), 0.072 - fl * 0.02, -0.003 - fl * 0.006]], [[0.011, 0.004], [0.002, 0.002]], 4, { axis: [1, 0, 0] });
[-0.2, 0.15].forEach(function (y) { D.chain(wh, [[e * 0.016, -0.02, 0.056], [e * 0.075, -0.02 + y * 0.06, 0.044]], [0.0011, 0.0005], 3, {}); });
});
D.spin(h, [0, 0, 0], [1, 0, 0], s.nod); D.spin(h, [0, 0, 0], [0, 0, 1], s.tilt || 0); D.spin(h, [0, 0, 0], [0, 1, 0], s.look); D.press(h, p.h[0], p.h[1], p.h[2], 1, 1);
return f;
}
var A1 = [1.32, 1.28, 0.55], A2 = [-0.62, 0.3, 0.5], DRY = [0.86, 0.02, 0.62], NIGHTY = env.late, CT = { x: A1[0], z: A1[1], face: A1[2], pose: 'sit', prev: 'sit', k: 1, g: 0, hold: 0, pet: 0, t0: 0, i: 0, yaw: 0, lookTo: 0, nod: 0 }, PLAN = [['sit', 15], ['stretch', 2.6], ['walk', A2], ['sit', 11], ['low', 7], ['sit', 9], ['walk', A1], ['sit', 13], ['low', 5]];
if (BADW) { PLAN = [['low', 24], ['sit', 9], ['low', 30], ['sit', 7]]; CT.x = DRY[0]; CT.z = DRY[1]; CT.face = DRY[2]; CT.pose = CT.prev = 'low'; } else if (NIGHTY) { PLAN = [['low', 30], ['sit', 12], ['stretch', 2.4], ['sit', 8]]; CT.pose = CT.prev = 'low'; }
var P0 = { id: 'gato', name: L('un gatito', 'a little cat'), thing: true, shrine: true, hh: 0.45, hw: 0.32, y0: 0, x: CT.x, z: CT.z, face: 0, close: 'gato' }; o.people.push(P0);
o.people.push({ id: 'cajita', name: L('la cajita de tesoritos', 'the trinket box'), thing: true, shrine: true, x: (X0 + X1) / 2, z: PZ, y0: YB - 0.16, hh: 0.82, hw: 0.26, face: 0, close: 'cajita' });
SPOT.forEach(function (q, n) { o.people.push({ id: 'cosa' + n, name: '', slot: n, thing: true, shrine: true, x: X0 + 0.12, z: PZ + q[1], y0: q[0] - 0.01, hh: 0.11, hw: 0.075, face: 0 }); });
var things = o.people.filter(function (p) { return p.slot > -1; });
CT.prev = PO[CT.prev];
function to(ps) { if (Object.is(CT.pose, ps)) return; CT.prev = CT.cur || PO[CT.pose]; CT.pose = ps; CT.k = 0; }
var glove = K.flat(env.cold ? '#6d7076' : '#a8744f', 30), slv = K.flat('#26262b', 20);
function kitty(D, t, dt, late, c) {
var s = PLAN[CT.i], hold = DO.cat; if (!CT.t0) CT.t0 = t; if (!CT.cur) CT.cur = PO[CT.pose];
if (hold) { CT.g = Math.max(0, CT.g - dt * 5); if (CT.g < 0.05) if (CT.want) { to(CT.want); CT.want = ''; } if (CT.calm > 0) { CT.calm -= dt; if (!(CT.calm > 0)) to('sit'); } CT.t0 += dt; if (Math.cos(CT.face) < 0.3) CT.face += Math.atan2(Math.sin(0.5 - CT.face), Math.cos(0.5 - CT.face)) * Math.min(1, dt * 5); }
else if (s[0].indexOf('walk') > -1) {
var dx = s[1][0] - CT.x, dz = s[1][1] - CT.z, d = Math.hypot(dx, dz); to('stand'); CT.g = Math.min(1, CT.g + dt * 3); var want = d > 0.06 ? Math.atan2(dx, dz) : s[1][2], df = Math.atan2(Math.sin(want - CT.face), Math.cos(want - CT.face)); CT.face += Math.max(-dt * 2.6, Math.min(dt * 2.6, df));
if (d > 0.06) { var v = 0.42 * CT.g * Math.max(0, Math.cos(df)) * dt; CT.x += Math.sin(CT.face) * v; CT.z += Math.cos(CT.face) * v; } else { CT.g = 0; if (Math.abs(df) < 0.06) next(t); }
} else { CT.g = Math.max(0, CT.g - dt * 5); to(s[0]); if (t - CT.t0 > s[1]) next(t); }
CT.k = Math.min(1, CT.k + dt / 0.7); var kk = CT.k * CT.k * (3 - 2 * CT.k); CT.cur = mixP(CT.prev, PO[CT.pose], kk);
var low = CT.pose.indexOf('low') > -1, CTf = CT.fl || 0, h1 = Math.sin(t * 0.37 + 1) + Math.sin(t * 0.83), up = hold ? 1 : Math.max(0, Math.sin(t * 0.29) - 0.6) * 2;
CT.fl = CTf + ((low ? 1 : 0) - CTf) * Math.min(1, dt * 5); if (low) h1 = Math.sin(t * 0.9) + Math.sin(t * 2.3 + 1);   // it checks both ways a lot more often
CT.lookTo = (hold ? Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(Math.atan2(c.x - CT.x, c.z - CT.z) - CT.face), Math.cos(Math.atan2(c.x - CT.x, c.z - CT.z) - CT.face)))) : Math.max(-0.9, Math.min(0.9, h1 > 0.5 ? 0.75 : (h1 < -0.7 ? -0.7 : 0)))); CT.yaw += (CT.lookTo - CT.yaw) * Math.min(1, dt * (low ? 7 : 4)); CT.nod += ((hold ? -0.42 : (low ? -0.1 : -0.3 * up)) - CT.nod) * Math.min(1, dt * 4);
var bl = (t % 4.3 < 0.14 ? 1 : 0) + (hold ? (low ? 0 : (t % 6 < 0.9 ? 1 : 0)) : 0), pt = CT.pet > 0 ? Math.min(1, CT.pet, (2.8 - CT.pet) * 2) : 0; if (CT.pet > 0) CT.pet = Math.max(0, CT.pet - dt); if (pt > 0.3) bl = 1;
var f = cat(D, CT.cur, t, { g: CT.g, look: -CT.yaw * (1 - pt * 0.4), nod: CT.nod - pt * 0.12, tilt: pt * Math.sin(t * 3.4) * 0.2, blink: bl, flick: Math.max(0, Math.sin(t * 0.7) - 0.3) + pt, ear: Math.max(0, Math.sin(t * 1.9) - 0.86) * 7, flat: CT.fl * (1 - pt) });
D.place(f, CT.x, 0, CT.z, 1.5708 - CT.face, 1.08); D.shade(f, [CT.x, 0.25, CT.z], o.lights(), o.amb()); K.shadow(late, CT.x, CT.z, 0.2, 0.24, 0.016); P0.x = CT.x; P0.z = CT.z; P0.hh = low ? 0.3 : 0.45;
if (pt > 0.02) { f = D.n; var hd = CT.cur.h, cs = Math.cos(CT.face), sn = Math.sin(CT.face), hx = CT.x + (hd[2] * sn - hd[0] * cs) * 1.08, hz = CT.z + (hd[2] * cs + hd[0] * sn) * 1.08, hy = hd[1] * 1.08 + 0.085 + (1 - pt) * 0.3, rt = [-(c.z - hz), c.x - hx], l = Math.hypot(rt[0], rt[1]), w = Math.sin(t * 7) * 0.016; rt = [-rt[0] / l, -rt[1] / l]; var bx = [(c.x - hx) / l, (c.z - hz) / l], W = [hx + bx[0] * 0.12 + rt[0] * 0.07 + bx[0] * w, hy + 0.05, hz + bx[1] * 0.12 + rt[1] * 0.07 + bx[1] * w];
D.chain(glove, [W, [W[0] - bx[0] * 0.05 - rt[0] * 0.02, hy + 0.034, W[2] - bx[1] * 0.05 - rt[1] * 0.02], [W[0] - bx[0] * 0.085 - rt[0] * 0.035, hy + 0.02, W[2] - bx[1] * 0.085 - rt[1] * 0.035]], [[0.027, 0.02], [0.036, 0.017], [0.034, 0.012]], 9, { cap: true, axis: [rt[0], 0, rt[1]] }); [-1.4, -0.5, 0.4, 1.3].forEach(function (e, n) { var B = [W[0] - bx[0] * 0.08 - rt[0] * (0.035 - e * 0.019), hy + 0.022, W[2] - bx[1] * 0.08 - rt[1] * (0.035 - e * 0.019)], cu = Math.sin(t * 7 + n * 0.5) * 0.006; D.chain(glove, [B, [B[0] - bx[0] * 0.04, hy + 0.016, B[2] - bx[1] * 0.04], [B[0] - bx[0] * 0.066, hy - 0.008 + cu, B[2] - bx[1] * 0.066]], [0.0105, 0.01, 0.008], 6, { cap: true }); });
D.chain(env.cold ? slv : glove, [W, [W[0] + bx[0] * 0.24 + rt[0] * 0.12, W[1] + 0.2, W[2] + bx[1] * 0.24 + rt[1] * 0.12], [W[0] + bx[0] * 0.6 + rt[0] * 0.34, W[1] + 0.52, W[2] + bx[1] * 0.6 + rt[1] * 0.34]], [0.028, 0.042, 0.055], 9, {}); D.shade(f, [hx, 0.7, hz], o.lights(), o.amb()); }
}
function next(t) { CT.i = (CT.i + 1) % PLAN.length; CT.t0 = t; }
var lastT = -1;
return {
run: function (D, t, late, c) { var dt = lastT < 0 ? 0.03 : Math.max(0, Math.min(0.1, t - lastT)); lastT = t; box(D, dt); kitty(D, t, dt, late, c); },
view: function (s) { var g = s ? String(s.then || '') : ''; DO.near = g.indexOf('cajita') > -1; DO.cat = g.indexOf('gato') > -1; if (!DO.near) { DO.to = 0; DO.a = 0; } if (!DO.cat) { CT.pet = 0; CT.calm = 0; CT.want = ''; } },
nearCat: function () { var a = (Math.cos(CT.face) > 0.35 ? CT.face : 0.5) - 0.2, d = 0.98; return [CT.x + Math.sin(a) * d, CT.z + Math.cos(a) * d, 0.62, CT.x, CT.z, CT.pose.indexOf('low') > -1 ? 0.2 : 0.25, 240]; },
meet: function (n) { if (BADW || NIGHTY) { CT.calm = 0; CT.want = 'low'; return true; } if (n > 0) { CT.calm = 0; CT.want = 'sit'; } else { CT.want = 'low'; CT.calm = 2.4; } return false; },
pet: function () { CT.pet = 2.8; CT.calm = 0; CT.want = 'sit'; }, hey: function () { CT.pet = 0; }, door: function (v) { if (v > -1) DO.to = v ? 1 : 0; return DO.a; },
fill: function (a, name) { IN = a.slice(); things.forEach(function (p) { p.name = IN[p.slot] ? name(IN[p.slot]) : ''; }); },
hides: function (p) { if (p.slot > -1) return !(DO.near ? (DO.a > 0.8 ? IN[p.slot] : false) : false); return false; },
cam: [X1 + 0.95, PZ + 0.07, 1.36, X1, PZ + 0.012, 1.3, 244]
};
};
window.__vicTrinkets = { list: LIST, icon: icon };
})();
(function () {
if (window.__vicPedro) return;
window.__vicPedro = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, r = K.rng(1113), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, i;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
var ZC = 3.3, ZN = 15.7, ZP = 19, W = 7.8, H = 13.3;
m.red = K.brick('#8f3d2c', '#5f3129', 0.2, 0.05); m.redD = K.brick('#7f3426', '#552a22', 0.22, 0.06); m.up = K.brick('#7a5546', '#5d463b', 0.2, 0.08); m.old = K.brick('#a88d74', '#cfc8b8', 0.75, 0.3); m.tan = K.brick('#a38a6a', '#85705a', 0.16, 0.04);
m.lime = K.stone('#c9b896', false); m.gst = K.stone('#a89c86', true); m.conc = K.flat('#9a958a', 160); m.blk = K.flat('#1b1c1f', 60); m.wbar = K.flat('#e4e2da', 60); m.rust = { t: paint(16, 64, function (x, w, h) { R(x, '#8a7a5e', 0, 0, w, h); speck(x, w, h, '#7a4526', 120, r, 0.7, 1.3, 5); }) };
m.dirt2 = K.flat('#6f6455', 300); m.wood = { t: paint(64, 64, function (x, w, h) { for (var q = 0; q < 10; q++) { R(x, sh('#7c654c', 0.8 + r() * 0.35), q * 6.4, 0, 6, h); R(x, '#4a3b2c', q * 6.4, 0, 1, h); } }) };
var B1 = '#2743bd'; m.blue = K.flat(B1, 50); m.blueT = K.flat('#3a50c4', 60); m.blueD = K.flat('#1d3396', 50);
m.carve = { t: paint(64, 64, function (x, w, h) { R(x, '#c4b28f', 0, 0, w, h); speck(x, w, h, '#c4b28f', 90, r, 0.88, 1.08, 4); [16, 48].forEach(function (cx) { x.fillStyle = '#857452'; x.beginPath(); x.ellipse(cx + 1, 34, 12, 19, 0, 0, 7); x.fill(); x.fillStyle = '#d6c6a3'; x.beginPath(); x.ellipse(cx, 32, 10, 17, 0, 0, 7); x.fill(); x.strokeStyle = '#94835f'; x.lineWidth = 2; for (var k = -2; k < 3; k++) { x.beginPath(); x.moveTo(cx, 46); x.quadraticCurveTo(cx + k * 5, 32, cx + k * 3.5, 18); x.stroke(); } }); R(x, '#8d7c5b', 0, 0, w, 3); R(x, '#dccdab', 0, 60, w, 3); }) };
K.road(M, -62, 62, ZC, ZN); K.pave(M, -62, 62, 0, ZC, 1.6); K.pave(M, -24, 20, ZN, ZP); K.pave(M, -62, -24, ZN, ZP, 2); K.pave(M, 20, 39.5, ZN, ZP, 2); K.pave(M, 48.5, 62, ZN, ZP, 2); K.road(M, 39.5, 48.5, ZN, 44, 3);
K.curb(M, 'z+', -62, 62, ZC); K.curb(M, 'z-', -62, 39.5, ZN); K.curb(M, 'z-', 48.5, 62, ZN);
for (i = -62; i < 62; i += 5) K.flatQ(M, m.line, i, i + 5, 9.38, 9.68, K.ROAD + 0.005, { sub: 2.5 });
K.bank(M, -24, 24, ZN - 0.35, 'x', 11); K.bank(M, -30, 30, ZC + 0.32, 'x', 4); K.drift(M, -7, 1, 18.2, 18.95); K.drift(M, 5.6, 14, 18.1, 18.95); K.drift(M, -20, -8.6, 16.0, 17.1);
var F = K.face(0, ZP, -1, 0, 0, -1), P = F.at, GY = 4.75;
var wE = [0.72, 1.74, 1.42, 2.9], wW = [4.78, 5.72, 1.42, 2.9], dr = [6.3, 7.24, 0.18, 2.72];
K.wall(M, m.red, F, 0, W, 0, GY, [wE, wW, dr], { sub: 0.7 });
[[0, 0.44, GY], [1.86, 2.2, GY], [5.8, 6.22, GY], [7.32, W, GY]].forEach(function (q) { K.slab(M, m.red, F, q[0], q[1], 0, q[2] - 0.32, 0, 0.13, { sub: 0.7 }); K.slab(M, m.red, F, q[0] + 0.05, q[1] - 0.05, q[2] - 0.32, q[2], 0, 0.07, { sub: 0.7 }); });
K.slab(M, m.conc, F, 0, 2.0, 0, 0.16, 0, 0.17); K.slab(M, m.conc, F, 4.7, 6.26, 0, 0.14, 0, 0.16);
[wE, wW].forEach(function (h) {
K.window(M, F, h[0], h[1], h[2], h[3], { sill: m.lime, frame: m.wbar, p: NT ? 0.7 : 0.3, depth: 0.2 });
[[h[0], h[1], h[2] + 0.05, h[2] + 0.09], [h[0], h[1], h[3] - 0.32, h[3] - 0.28]].forEach(function (b) { K.slab(M, m.wbar, F, b[0], b[1], b[2], b[3], 0.0, 0.03); });
for (var s = h[0] + 0.07; s < h[1]; s += 0.125) M.chain(m.wbar, [P(s, h[2] + 0.03, 0.02), P(s, h[3] - 0.06, 0.02)], [0.011, 0.011], 4, {});
});
m.sdoor = { t: paint(32, 64, function (x, w, h) { R(x, '#3a2620', 0, 0, w, h); R(x, '#523730', 3, 4, 26, 56); R(x, '#2a1a16', 6, 8, 20, 24); R(x, '#46505a', 7, 9, 18, 22); R(x, '#6d7a86', 7, 9, 18, 7); R(x, '#2a1a16', 6, 37, 20, 18); R(x, '#5e4138', 7, 38, 18, 16); R(x, '#c8b98a', 25, 34, 2, 3); }) };
K.slab(M, m.conc, F, dr[0] - 0.05, dr[1] + 0.05, 0, 0.18, -0.75, 0.34); M.quad(m.sdoor, P(dr[0], 0.18, -0.7), P(dr[1], 0.18, -0.7), P(dr[1], 2.72, -0.7), P(dr[0], 2.72, -0.7), { n: F.n });
M.quad(m.redD, P(dr[0], 0.18, 0), P(dr[0], 0.18, -0.7), P(dr[0], 2.72, -0.7), P(dr[0], 2.72, 0), { n: F.u, sub: 0.7 }); M.quad(m.redD, P(dr[1], 0.18, -0.7), P(dr[1], 0.18, 0), P(dr[1], 2.72, 0), P(dr[1], 2.72, -0.7), { n: [1, 0, 0], sub: 0.7 }); M.quad(m.redD, P(dr[0], 2.72, -0.7), P(dr[1], 2.72, -0.7), P(dr[1], 2.72, 0), P(dr[0], 2.72, 0), { n: [0, -1, 0] });
K.slab(M, m.lime, F, -0.04, W + 0.04, GY, GY + 0.16, -0.1, 0.17); M.quad(m.carve, P(0, GY + 0.16, 0.08), P(W, GY + 0.16, 0.08), P(W, GY + 0.86, 0.08), P(0, GY + 0.86, 0.08), { n: F.n, uv: [0, 0, 64 * 7, 64], sub: 0.8 });
K.slab(M, m.lime, F, -0.05, W + 0.05, GY + 0.86, GY + 1.0, -0.1, 0.24); K.slab(M, m.lime, F, -0.1, W + 0.1, GY + 1.0, GY + 1.2, -0.1, 0.44, { snow: true });
var UPW = []; [6.75, 9.85].forEach(function (y) { [0.85, 3.4, 5.95].forEach(function (s) { UPW.push([s, s + 1.0, y, y + 1.85]); }); });
K.wall(M, m.up, F, 0, W, GY + 1.2, H, UPW, { sub: 1.4 }); UPW.forEach(function (h) { K.window(M, F, h[0], h[1], h[2], h[3], { sill: m.lime, lintel: m.lime, p: 0.4 }); }); K.slab(M, m.gst, F, -0.05, W + 0.05, H - 0.75, H - 0.45, 0, 0.16); K.slab(M, m.gst, F, -0.08, W + 0.08, H - 0.45, H, -0.2, 0.42, { snow: true });
var WS = K.face(-W, ZP, 0, 1, -1, 0), ES = K.face(0, ZP + 19, 0, -1, 1, 0); K.wall(M, m.old, WS, 0.0, 19, 0, H - 0.3, [], { sub: 1.4 }); K.wall(M, m.old, ES, 0, 19, 0, H - 0.3, [], { sub: 1.6 }); K.slab(M, m.rust, WS, 0.04, 0.26, 2.55, GY, 0, 0.07);
OCC.push([-W, 0, 0, H, ZP + 0.05, ZP + 19]);
var b0 = 2.14, b1 = 4.62, BD = 1.02, BY = 0.16, BF = 2.72, BB = 3.32;
K.slab(M, m.conc, F, b0 - 0.2, b1 + 0.22, 0, BY, 0, BD + 0.08); K.slab(M, m.wood, F, b0 + 0.5, b1 - 0.1, 0.05, BY + 0.02, BD, BD + 0.09);
var room = LIT ? '#d9a860' : '#3d4a58', fw = 300, fh = Math.round(fw * (BF - BY) / (b1 - b0));
m.boxF = { t: paint(512, 512, function (x) {   // sides have to be powers of two
var w = fw, h = fh; x.scale(512 / w, 512 / h);
R(x, B1, 0, 0, w, h); speck(x, w, h, B1, 260, r, 0.94, 1.05, 9);
function glassy(X, Y, WW, HH, bar) { R(x, '#1c2436', X - 3, Y - 3, WW + 6, HH + 6); var g = x.createLinearGradient(0, Y, 0, Y + HH); if (LIT) { g.addColorStop(0, '#e0b06a'); g.addColorStop(1, '#8a5a30'); } else { g.addColorStop(0, '#8fa2ae'); g.addColorStop(0.5, '#4f5d68'); g.addColorStop(1, '#2c353e'); } x.fillStyle = g; x.fillRect(X, Y, WW, HH); if (!LIT) { R(x, '#6d3a30', X, Y + HH * 0.12, WW * 0.4, HH * 0.34); R(x, '#b9c7cf', X + WW * 0.62, Y + 3, 3, HH - 6); R(x, '#dfe4e6', X + WW * 0.1, Y + HH * 0.8, WW * 0.7, HH * 0.07); } else { R(x, '#6a4526', X, Y + HH * 0.62, WW, HH * 0.05); } if (bar) R(x, '#d9dde2', X, Y + HH * 0.46, WW, 3); }
glassy(20, 62, 46, 112, true); glassy(w - 62, 72, 44, 96, true);
R(x, '#17256e', 88, 26, 2, h - 34); R(x, '#17256e', w - 88, 26, 2, h - 34); R(x, '#17256e', 88, 26, w - 174, 2); R(x, '#3b57d2', 90, 28, 1, h - 38);
glassy(108, 52, w - 216, 124, false); R(x, '#eef0f2', 116, 64, 26, 40); R(x, '#c9ced4', 119, 70, 20, 2); R(x, '#c9ced4', 119, 76, 20, 2); R(x, '#c9ced4', 119, 82, 14, 2); R(x, '#d4d8de', 104, 180, w - 208, 3); R(x, '#aeb6c6', w - 98, 186, 4, 18);
x.fillStyle = '#f2f3f6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 15px Georgia,serif'; x.fillText('Desde 1981', w / 2, 16); x.font = 'bold 13px Georgia,serif'; x.fillText('1113 W. 18th St.', w / 2, 198); x.font = 'bold 8px Arial'; x.fillText('CARNITAS Y CARNICERIA', w / 2, 213, 112);
x.font = 'bold 24px Georgia,"Times New Roman",serif'; x.fillText('Don Pedro', w / 2, 233, 104); R(x, '#f2f3f6', w / 2 - 52, 219, 104, 2); R(x, '#f2f3f6', w / 2 - 52, 246, 104, 2);
for (var q = 0; q < 9; q++) R(x, '#dfe3ee', 43 - (q % 2 ? 17 : 13), 192 + q * 7, q % 2 ? 34 : 26, q % 2 ? 2 : 3);
}) };
m.boxS = { t: paint(64, 256, function (x) { var w = 96, h = 256; x.scale(64 / 96, 1); R(x, sh(B1, 0.9), 0, 0, w, h); speck(x, w, h, B1, 60, r, 0.84, 0.95, 8); R(x, '#17225a', 22, 74, 52, 104); R(x, room, 25, 77, 46, 98); if (!LIT) { R(x, '#7f929e', 25, 77, 46, 34); R(x, '#6d3a30', 30, 96, 30, 24); } }) };
if (LIT) { m.boxF.c = [1.15, 1.15, 1.15]; }
M.quad(m.boxF, P(b0, BY, BD), P(b1, BY, BD), P(b1, BF, BD), P(b0, BF, BD), { n: F.n, sub: 0.7 });
[[b0, F.u.map(function (v) { return -v; })], [b1, F.u]].forEach(function (q, k) {
var a = P(q[0], BY, k ? BD : 0), b = P(q[0], BY, k ? 0 : BD), c = P(q[0], k ? BB : BF, k ? 0 : BD), d = P(q[0], k ? BF : BB, k ? BD : 0), n = q[1], v = 256 * (1 - (BF - BY) / (BB - BY)); M.tri(m.boxS, a, b, c, n, n, n, [0, 256], [64, 256], [64, k ? 0 : v]); M.tri(m.boxS, a, c, d, n, n, n, [0, 256], [64, k ? 0 : v], [0, k ? v : 0]);
});
M.quad(m.blueT, P(b0 - 0.03, BF, BD + 0.04), P(b1 + 0.03, BF, BD + 0.04), P(b1 + 0.03, BB, 0), P(b0 - 0.03, BB, 0), { n: [0, 0.87, -0.5], sub: 0.8 }); K.slab(M, m.blueD, F, b0 - 0.03, b1 + 0.03, BF - 0.05, BF + 0.01, BD - 0.02, BD + 0.045);
if (env.snow) M.quad(m.lump, P(b0, BF + 0.04, BD + 0.02), P(b1, BF + 0.04, BD + 0.02), P(b1, BB + 0.04, 0), P(b0, BB + 0.04, 0), { n: [0, 0.87, -0.5], sub: 0.8 });
OCC.push([-b1, -b0, 0, BB, ZP - BD, ZP]); K.shadow(M, -(b0 + b1) / 2, ZP - BD, 1.5, 0.35, 0.014);
var sx = 5.25, d0 = 0.42, d1 = 2.72, y0 = 3.86, y1 = 5.44;
m.sign = { t: paint(512, 256, function (x) { var w = 288, h = 192; x.scale(512 / w, 256 / h);
R(x, '#ece6d2', 0, 0, w, h); speck(x, w, h, '#ece6d2', 120, r, 0.94, 1.03, 10); R(x, '#26305f', 0, 65, w, 62); x.textAlign = 'center'; x.textBaseline = 'middle';
x.fillStyle = '#c0313a'; x.font = 'bold 46px Arial,Helvetica,sans-serif'; x.fillText('CARNITAS', w / 2, 35, 236); x.font = 'italic bold 44px Arial,Helvetica,sans-serif'; x.fillText('CARNICERIA', w / 2, 161, 244);
x.fillStyle = '#efe9d6'; x.font = 'bold 56px Georgia,"Times New Roman",serif'; x.fillText('Don Pedro', w / 2, 97, 250); R(x, '#efe9d6', 14, 71, w - 28, 2); R(x, '#efe9d6', 14, 119, w - 28, 2);
for (var q = 0; q < 7; q++) { x.globalAlpha = 0.08; R(x, '#5a4a2a', r() * w, r() * h, 2 + r() * 3, 20 + r() * 50); } x.globalAlpha = 1;
}), lit: LIT }; if (LIT) m.sign.c = NT ? [0.98, 0.93, 0.8] : [0.9, 0.87, 0.78];
m.bulb = LIT ? { t: E.solid('#fff0bd'), lit: true } : K.flat('#dcd8c8', 6);
M.box(m.blk, -sx - 0.11, -sx + 0.11, y0 - 0.13, y1 + 0.13, ZP - d1 - 0.13, ZP - d0 + 0.13, { sub: 1 });
[1, -1].forEach(function (k) {
var X = -sx + k * 0.116, FF = K.face(X, k > 0 ? ZP - d1 : ZP - d0, 0, k, k, 0), n = 0, sl = d1 - d0; // seen from the east the street end is on the right, from the west on the left
FF = k > 0 ? K.face(X, ZP - d0, 0, -1, 1, 0) : K.face(X, ZP - d1, 0, 1, -1, 0);
M.quad(m.sign, FF.at(0, y0, 0.002), FF.at(sl, y0, 0.002), FF.at(sl, y1, 0.002), FF.at(0, y1, 0.002), { n: FF.n, sub: 1 });
function bulb(s, y) { M.chain(m.bulb, [FF.at(s, y, -0.01), FF.at(s, y, 0.022), FF.at(s, y, 0.045)], [0.032, 0.036, 0.014], 5, { cap: true, axis: [0, 1, 0] }); n++; }
for (var q = 0; q < 13; q++) { bulb(-0.065 + q * (sl + 0.13) / 12, y0 - 0.065); bulb(-0.065 + q * (sl + 0.13) / 12, y1 + 0.065); } for (q = 1; q < 8; q++) { bulb(-0.065, y0 - 0.065 + q * (y1 - y0 + 0.13) / 8); bulb(sl + 0.065, y0 - 0.065 + q * (y1 - y0 + 0.13) / 8); }
});
[y0 - 0.17, y1 + 0.17].forEach(function (y) { M.box(m.blk, -sx - 0.03, -sx + 0.03, y - 0.03, y + 0.03, ZP - d1 - 0.1, ZP + 0.05, {}); }); K.slab(M, m.blk, F, sx - 0.09, sx + 0.09, y0 + 0.2, y0 + 0.62, 0.13, 0.3);
[[-sx, ZP - d1, -sx - 1.6, 7.4], [-sx, ZP - d1, -sx + 1.9, 7.3], [-sx, ZP - 1.2, -sx + 0.1, 7.0]].forEach(function (c) { var Q = [], w = [], k; for (k = 0; k < 9; k++) { var t = k / 8; Q.push([c[0] + (c[2] - c[0]) * t, y1 + 0.13 + (c[3] - y1 - 0.13) * t - Math.sin(t * 3.14) * 0.1, c[1] + (ZP - 0.02 - c[1]) * t]); w.push(k % 2 ? 0.017 : 0.011); } M.chain(m.blk, Q, w, 4, {}); });
[[-sx - 2.35, 4.2], [-sx + 3.4, 4.35]].forEach(function (c) { M.chain(m.blk, [[-sx, y0 + 0.1, ZP - d1 + 0.1], [(-sx + c[0]) / 2, 3.98, ZP - 1.3], [c[0], c[1], ZP - 0.12]], [0.009, 0.009, 0.009], 3, {}); });
function pier(x) { M.box(m.redD, x - 0.24, x + 0.24, 0, 2.62, ZP - 0.02, ZP + 0.46, { tpm: 40 }); M.box(m.conc, x - 0.3, x + 0.3, 2.62, 2.74, ZP - 0.08, ZP + 0.52, {}); OCC.push([x - 0.24, x + 0.24, 0, 2.7, ZP, ZP + 0.46]); }
[-8.05, -9.75, -13.9, -18.1, -22.4].forEach(pier);
[[-9.5, -8.3], [-13.65, -10.0], [-17.85, -14.15], [-22.15, -18.35]].forEach(function (g) { for (var x = g[0] + 0.06; x < g[1]; x += 0.15) { M.chain(m.blk, [[x, 0.1, ZP + 0.2], [x, 2.42, ZP + 0.2]], [0.012, 0.012], 4, {}); M.chain(m.blk, [[x, 2.42, ZP + 0.2], [x, 2.47, ZP + 0.2], [x, 2.58, ZP + 0.2]], [0.012, 0.03, 0.003], 4, {}); } [0.16, 1.2, 2.34].forEach(function (y) { M.box(m.blk, g[0], g[1], y, y + 0.05, ZP + 0.18, ZP + 0.22, {}); }); });
K.flatQ(M, m.dirt2, -24, -W, ZP, 38, 0.0, { sub: 2 }); K.flatQ(M, m.dirt2, 0, 5.2, ZP, 38, 0.0, { sub: 1.4 }); if (env.snow) { K.drift(M, -23, -8.4, 19.6, 30); K.drift(M, 0.2, 5, 19.2, 26); }
K.wall(M, m.wood, K.face(5.2, 26, -1, 0, 0, -1), 0, 5.2, 0, 1.9, [], { sub: 1 }); K.wall(M, m.old, K.face(-W, 38, -1, 0, 0, -1), 0, 16.2, 0, 6.2, [], { sub: 2.5 });
var NX0 = 5.2, NX1 = 36.5, NW = NX1 - NX0, NH = 14.7, NF = K.face(NX1, ZP, -1, 0, 0, -1), bays = [1.9, 13.2, 24.5], nh = [], sN = function (x) { return NX1 - x; };
[[4.7, 5.7], [6.6, 7.6], [9.4, 10.4], [16.2, 17.2], [18.4, 19.4], [21, 22], [27.3, 28.3], [29.4, 30.4]].forEach(function (q) { [4.9, 8.1, 11.3].forEach(function (y) { nh.push([sN(NX0 + q[1]), sN(NX0 + q[0]), y, y + 1.8]); }); });
var ng = [[0.9, 1.7], [2.3, 3.1], [4.6, 5.6], [7.2, 8.6], [10.2, 11.2], [14.6, 15.8], [18, 19.4], [22, 23], [26, 27.4]].map(function (q, k) { return [sN(NX0 + q[1]), sN(NX0 + q[0]), k % 3 > 1 ? 0.1 : 0.95, 2.95]; });
K.wall(M, m.tan, NF, 0, NW, 0, NH, nh.concat(ng), { sub: 1.7 }); nh.forEach(function (h) { K.window(M, NF, h[0], h[1], h[2], h[3], { sill: m.lime, lintel: m.lime, p: 0.4 }); }); ng.forEach(function (h) { K.window(M, NF, h[0], h[1], h[2], h[3], { sill: h[2] > 0.5 ? m.lime : 0, frame: m.blk, p: 0.25, depth: 0.22 }); });
K.slab(M, m.lime, NF, -0.02, NW + 0.02, 3.5, 3.72, 0, 0.07); K.slab(M, m.lime, NF, -0.05, NW + 0.05, NH - 0.5, NH, -0.2, 0.4, { snow: true }); K.wall(M, m.tan, K.face(NX0, ZP, 0, 1, -1, 0), 0, 19, 0, NH, [], { sub: 1.7 }); K.wall(M, m.tan, K.face(NX1, ZP + 19, 0, -1, 1, 0), 0, 19, 0, NH, [], { sub: 3 }); OCC.push([NX0, NX1, 0, NH, ZP + 0.05, ZP + 19]);
bays.forEach(function (c) {
var X = NX0 + c, Z = ZP, bw = 1.35, fw2 = 0.72, D = 0.95, T = [[X + bw, Z], [X + fw2, Z - D], [X - fw2, Z - D], [X - bw, Z]], k;
for (k = 0; k < 3; k++) (function (a, b) {
var l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], FB = K.face(a[0], a[1], u[0], u[1], -u[1], u[0]), wh = [], ww = k % 2 ? 0.95 : 0.6; if (FB.n[2] > 0) FB.n = [u[1], 0, -u[0]];
[4.75, 7.95, 11.15].forEach(function (y) { wh.push([l / 2 - ww / 2, l / 2 + ww / 2, y, y + 1.9]); });
K.wall(M, m.tan, FB, 0, l, 4.1, NH - 0.2, wh, { sub: 1.2 }); wh.forEach(function (h) { K.window(M, FB, h[0], h[1], h[2], h[3], { sill: m.lime, p: 0.4 }); });
[[3.98, 4.16, 0.1], [7.3, 7.5, 0.05], [10.5, 10.7, 0.05], [NH - 0.4, NH + 0.1, 0.24]].forEach(function (q) { K.slab(M, m.lime, FB, -0.03, l + 0.03, q[0], q[1], 0, q[2], { snow: true }); });
var A0 = FB.at(0, 3.98, 0.05), B0 = FB.at(l, 3.98, 0.05), cz = Z - 0.02, qa = [X + (A0[0] - X) * 0.72, 3.3, cz + (A0[2] - cz) * 0.25], qb = [X + (B0[0] - X) * 0.72, 3.3, cz + (B0[2] - cz) * 0.25]; M.quad(m.blk, qa, qb, B0, A0, { n: [FB.n[0] * 0.8, -0.5, FB.n[2] * 0.8], sub: 0.8 });
})(T[k], T[k + 1]);
OCC.push([X - 1, X + 1, 3.6, NH, Z - D, Z]);
});
(function (X) { // the fire escape
[7.55, 10.75].forEach(function (y, k) { M.box(m.blk, X - 1.7, X + 1.7, y, y + 0.05, ZP - 1.0, ZP, {}); [0.5, 0.95].forEach(function (h) { M.box(m.blk, X - 1.7, X + 1.7, y + h, y + h + 0.03, ZP - 1.0, ZP - 0.97, {}); }); for (var x = X - 1.68; x < X + 1.7; x += 0.28) M.chain(m.blk, [[x, y, ZP - 0.98], [x, y + 0.96, ZP - 0.98]], [0.01, 0.01], 3, {}); [-0.6, -0.95].forEach(function (z) { M.chain(m.blk, [[X + 1.2, y - (k ? 3.15 : 2.6), ZP + z], [X - 1.0, y, ZP + z]], [0.025, 0.025], 4, {}); }); });
})(NX0 + 8);
var bk = [K.brick('#8a5a40', '#6d5444', 0.25), K.brick('#a58a68', '#8a765c', 0.16), K.brick('#5f3a34', '#4a302c', 0.28), K.brick('#93705a', '#75604f', 0.2)];
[[-62, 8.5, 7, 0], [-53.4, 7.2, 7, 3], [-44.4, 7.8, 7.1, 1], [-21.7, 7.4, 13.3, 2], [-14.2, 2.5, 6.2, 3], [-11.6, 13.7, 7.5, 1], [2.2, 9.4, 13.9, 2], [11.7, 8.4, 12.4, 0], [20.2, 9, 8.6, 3], [29.3, 8.6, 10.6, 1], [38, 9, 12.1, 2], [47.2, 10, 10.6, 0]].forEach(function (h, k) { if (h[1] < 3) { K.wall(M, bk[h[3]], K.face(h[0], 0, 1, 0, 0, 1), 0, h[1], 0, h[2], [], { sub: 2 }); return; } K.house(M, K.face(h[0], 0, 1, 0, 0, 1), h[1] - 0.05, h[2], { mat: bk[h[3]], trim: m.gst, n: h[1] > 12 ? 5 : 3, shop: k % 3 < 2 }); });
[[-24.2, 15.4, 10.3, 0, 5], [-39.7, 6.9, 13.6, 2, 3], [-46.7, 8, 7.2, 1, 3], [-54.8, 8, 8.6, 3, 3]].forEach(function (h, k) { K.house(M, K.face(h[0], ZP, -1, 0, 0, -1), h[1] - 0.05, h[2], { mat: bk[h[3]], trim: m.gst, n: h[4], shop: k % 2 }); }); K.house(M, K.face(62, ZP, -1, 0, 0, -1), 13, 9.4, { mat: bk[1], trim: m.gst, n: 4, shop: 1 });
K.wall(M, m.wood, K.face(-36.6, 0.4, 1, 0, 0, 1), 0, 14.9, 0, 1.8, [], { sub: 2 });
m.tow = { t: paint(64, 64, function (x, w, h) { R(x, '#e9e6de', 0, 0, w, h); R(x, '#c23a3c', 2, 2, w - 4, 38); x.fillStyle = '#f4f1ea'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 13px Arial'; x.fillText('15 MIN', w / 2, 12); x.font = 'bold 9px Arial'; x.fillText('STANDING', w / 2, 24, 52); x.fillText('ZONE', w / 2, 34); x.fillStyle = '#c23a3c'; x.font = 'bold 12px Arial'; x.fillText('TOW', w / 2, 47); x.fillText('ZONE', w / 2, 58); }) };
m.clean = { t: paint(64, 64, function (x) { var w = 64, h = 80; x.scale(1, 0.8); R(x, '#e9e6de', 0, 0, w, h); R(x, '#c23a3c', 2, 2, w - 4, 26); x.fillStyle = '#f4f1ea'; x.textAlign = 'center'; x.font = 'bold 12px Arial'; x.fillText('STREET', w / 2, 13); x.fillText('CLEANING', w / 2, 25, 56); for (var q = 0; q < 4; q++) R(x, '#8a5048', 12, 36 + q * 10, 40, 4); }) };
K.post(M, -6.9, 16.05, 2.75, m.tow, 0.42, 0.46, 1.5708); K.post(M, 6.2, 16.05, 2.75, m.tow, 0.42, 0.46, -1.5708);
function lamp(x, z, d) {
M.lathe(m.blk, x, z, [[0.19, 0], [0.19, 0.12], [0.13, 0.2], [0.1, 0.7], [0.075, 0.8], [0.06, 4.1], [0.07, 4.2]], 9); M.chain(m.blk, [[x, 3.55, z], [x, 3.75, z + d * 0.3], [x, 3.72, z + d * 0.62], [x, 3.62, z + d * 0.68]], [0.035, 0.035, 0.035, 0.05], 5, {}); M.chain(m.blk, [[x, 3.2, z], [x, 3.5, z + d * 0.34], [x, 3.7, z + d * 0.6]], [0.018, 0.018, 0.018], 4, {});
var gm = LIT ? { t: E.solid('#ffe6b4'), lit: true } : K.flat('#d9dadb', 12); M.lathe(m.blk, x, z + d * 0.68, [[0.06, 3.7], [0.15, 3.78], [0.17, 3.9]], 9); M.lathe(gm, x, z + d * 0.68, [[0.16, 3.9], [0.225, 4.05], [0.22, 4.25], [0.13, 4.38]], 10); M.lathe(m.blk, x, z + d * 0.68, [[0.14, 4.37], [0.1, 4.5], [0.03, 4.56], [0.0, 4.66]], 9);
if (LIT) { GLO.push([x, 4.12, z + d * 0.68, 1.2, [255, 214, 150], NT ? 0.5 : 0.3]); light([x, 4.1, z + d * 1.0], [1, 0.76, 0.48], NT ? 2.0 : 1.1, 12, {}); } K.shadow(M, x, z, 0.4, 0.4, 0.014);
}
lamp(-10.6, 16.15, 1); lamp(12.0, 16.15, 1); lamp(-24, 16.15, 1); lamp(24, 16.15, 1); lamp(-4.5, 2.85, -1); lamp(15, 2.85, -1);
[[1.0, '#d8d6cc', 0.34], [1.42, '#c9beb0', 0.2], [1.7, '#8fa9b4', 0.1], [1.86, '#d9d2c4', 0.16]].forEach(function (q) { M.chain(K.flat(q[1], 40), [[-10.6, q[0], 16.15], [-10.6, q[0] + q[2], 16.15]], [0.079, 0.077], 9, {}); });
K.post(M, -10.52, 16.05, 2.95, m.clean, 0.5, 0.62, 1.5708);
K.tree(M, 2.6, 16.5, 7.0, 21); K.tree(M, 14.6, 16.5, 7.4, 5); K.tree(M, 30, 16.5, 7.2, 9); K.tree(M, -16.6, 16.5, 7, 13); K.tree(M, -30, 16.5, 7.2, 31); K.tree(M, 3, 2.4, 7, 17); K.tree(M, 22, 2.4, 7.2, 41); K.tree(M, -13, 2.4, 6.8, 3); K.tree(M, -28, 2.4, 7.2, 8);
[[-13.6, 14.65, 1, '#b9b7ae'], [1.2, 14.6, 1, '#33363c'], [13.4, 14.65, 1, '#5e2a26'], [19, 14.62, 1, '#6e767c'], [-21, 14.65, 1, '#2f4a44'], [-20, 4.35, -1, '#2b2f36'], [-14.6, 4.35, -1, '#7a6c58'], [9.4, 4.35, -1, '#a7a9a8'], [16.4, 4.38, -1, '#30405a']].forEach(function (c) { K.park(M, OCC, c[0], c[1], c[2], c[3]); });
var AMB;
if (NT) AMB = { c: [0.2, 0.21, 0.3], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
else if (DK) { AMB = { c: [0.38, 0.35, 0.46], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] }; light([-4000, 900, 1800], [1, 0.62, 0.44], 0.42, 1e6, {}); }
else if (env.gray) { AMB = { c: [0.62, 0.65, 0.71], up: [-0.1, -0.1, -0.1], dn: [0.08, 0.08, 0.09] }; light([-1800, 2600, 3400], [1, 0.96, 0.9], 0.3, 1e6, {}); light([600, 1500, -3400], [0.9, 0.95, 1], 0.14, 1e6, { no: true }); }
else { AMB = { c: [0.55, 0.59, 0.67], up: [-0.06, -0.06, -0.06], dn: [0.04, 0.04, 0.04] }; light([-1700, 3900, 2900], [1, 0.93, 0.78], 0.72, 1e6, {}); light([900, 1400, -3400], [1, 0.95, 0.86], 0.2, 1e6, { no: true }); }   // the sunny side across the street throws a little light back
if (LIT) { var lk = NT ? 1 : 0.7; light([-sx - 0.9, 4.4, 17.3], [1, 0.86, 0.62], 1.25 * lk, 5.2, { no: true }); light([-sx + 0.9, 4.4, 17.3], [1, 0.86, 0.62], 1.25 * lk, 5.2, { no: true }); light([-3.4, 2.0, 16.9], [1, 0.76, 0.46], 0.5 * lk, 2.6, { no: true }); GLO.push([-sx, 4.65, ZP - 1.57, 2.6, [255, 232, 176], NT ? 0.22 : 0.12]); }
M.bake(LI, AMB, OCC); G.bake(LI, { c: [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
var N = A.people, WM = env.cold ? 'w' : 'c', UP = -1.5708, vx = 8.9, vz = 18.0;
N.push({ id: A.vend, x: vx, z: vz, y0: 0, name: A.vend, hh: 1.7, face: UP, body: { look: A.vend, pose: 'vend', s: 5, cart: env.cold ? 'cold' : 'warm' }, lamps: LIT ? [{ p: [vx + 0.5, 3.0, vz - 2.0], c: [2.2, 1.65, 1.15], r: 5.5 }] : null });
A.friend({ x: -7.1, z: 18.2, face: -2.3, y0: 0, view: [-9.3, 16.3, 1.5, -6.7, 18.2, 1.3, 205] });
if (!env.late) { if (LIT) A.civ([[-0.6, 17.3, 2.6, 13, 'chat'], [-1.35, 17.0, -0.3, 20, 'chat'], [11.9, 17.7, 3.0, 9, env.cold ? 'pockets' : 'phone']]); else A.civ([[-1.05, 17.7, 0.35, 13, 'chat'], [-0.2, 17.5, 2.9, 20, 'chat'], [11.9, 17.7, 3.0, 9, 'phone']]); }
var PS = K.passers(N, WM, env.late); PS.add({ ax: 'x', x: 30, z: 16.75, dir: -1, len: 54, at: -11, every: 83, look: 7 }); PS.add({ ax: 'x', x: -26, z: 16.6, dir: 1, len: 58, at: -56, every: 97, look: 3 }); PS.add({ ax: 'x', x: -30, z: 1.6, dir: 1, len: 60, at: -20, every: 90, look: 10 });
N.forEach(function (p) { if (p.y0 || p.thing || p.walks) return; K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var TR = K.traffic(LI, AMB);
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, roadY: K.ROAD, dz: 5.5, mover: TR.mover, clear: TR.clear, run: function (D, t, late) { PS.run(t, late); },
shots: [
{ n: 'don pedro', cam: [-12.0, 16.95, 1.62, -4.9, 17.6, 3.3, 236] },
{ n: L('desde la otra banqueta', 'from across 18th'), cam: [-7.4, 2.4, 1.7, -2.2, 19, 4.4, 262] },
{ n: L('la puerta azul', 'the blue door'), cam: [-2.0, 13.9, 1.6, -3.95, 19, 1.95, 236] },
{ n: A.vend, cam: [7.6, 14.9, 1.5, 9.35, 18.3, 1.15, 206], who: [A.vend] }
],
info: { spawn: [-6, 4, 0], x0: -62, x1: 62, spots: {}, looks: [] }
};
};
})();
(function () {
if (window.__vicCoyotes) return;
var ZP = 19, W = 29.4, H = 13.1, FY = 0.5;                       // the front's plane, the building's width and height, how far the floor inside is above the sidewalk
var XE = -1.6, XW = -20.9, ZI = 19.36, ZG = 23.75, ZK = 26.5, CH = 2.95;   // the room: east wall, west wall, inside of the front wall, the kitchen glass, the kitchen's back wall, the ceiling
var WIN = [[6.05, 8.42], [9.47, 11.88]], DOOR = [12.65, 13.75];   // along the front, meters from the building's east end
function has(a, b) { return String(a).indexOf(b) > -1; }
function room(X) {
var E = X.E, K = X.K, M = X.M, m = {}, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, r = K.rng(1451), light = X.light, GLO = X.glo, OUT = X.seen, NT = X.env.night, DK = X.env.dusk, i;
function txt(x, s, a, b, f, col, w) { x.font = f; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, a, b, w); }
m.floor = { fine: 2, t: paint(128, 128, function (x, w, h) { R(x, '#b3a78f', 0, 0, w, h); speck(x, w, h, '#b3a78f', 1500, r, 0.72, 1.2, 3); for (var q = 0; q < 260; q++) { x.globalAlpha = 0.5; R(x, q % 3 ? '#8b8069' : '#d6ccb6', r() * w, r() * h, 2, 1); } x.globalAlpha = 0.35; R(x, '#7f755f', 0, 0, w, 1); R(x, '#7f755f', 0, 64, w, 1); R(x, '#7f755f', 0, 0, 1, h); R(x, '#7f755f', 64, 0, 1, h); x.globalAlpha = 1; }) };
m.ceil = { fine: 2, t: paint(64, 64, function (x, w, h) { R(x, '#cfc9bb', 0, 0, w, h); speck(x, w, h, '#cfc9bb', 240, r, 0.86, 1.06, 2); R(x, '#3a3632', 0, 0, w, 3); R(x, '#3a3632', 0, 0, 3, h); }) };
m.tile = { fine: 2, t: paint(64, 64, function (x, w, h) { for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { R(x, sh('#dfe0d8', 0.95 + r() * 0.08), a * 32, b * 32, 32, 32); R(x, '#f1f2ec', a * 32 + 3, b * 32 + 3, 26, 2); } [0, 32].forEach(function (q) { R(x, '#77756e', q, 0, 1.3, h); R(x, '#77756e', 0, q, w, 1.3); }); }) };
m.halo = { mode: 2, a: 1, two: true, lit: true, t: paint(8, 32, function (x, w, h) { R(x, '#000000', 0, 0, w, h); for (var q = 0; q < h; q++) { var v = Math.pow(1 - Math.abs(q - 15.5) / 16, 2); R(x, 'rgb(' + [14 * v, 118 * v, 60 * v].map(Math.round).join(',') + ')', 0, q, w, 1); } }) };
m.shin = { fine: 2, t: paint(256, 64, function (x, w, h) { R(x, '#2c1712', 0, 0, w, h); for (var j = 0; j < 4; j++) for (var q = -1; q < 12; q++) { var a = q * 23 + (j % 2) * 11 + r() * 5, l = 13 + r() * 3; R(x, sh('#653026', 0.72 + r() * 0.5), a, j * 16, 21, l); x.globalAlpha = 0.4; R(x, '#2a130f', a + 4 + r() * 12, j * 16, 1, l); x.globalAlpha = 1; R(x, sh('#653026', 1.35), a, j * 16 + l - 2, 21, 1); } }) };
m.tuft = { fine: true, t: paint(128, 64, function (x, w, h) { for (var q = 0; q < w; q++) { var u = (q % 16) / 16, v = Math.sin(u * 3.14); R(x, 'rgb(' + [18 + v * 34, 18 + v * 35, 21 + v * 40].map(Math.round).join(',') + ')', q, 0, 1, h); } [20, 42].forEach(function (y) { for (q = 0; q < 9; q++) { x.fillStyle = '#060607'; x.beginPath(); x.ellipse(q * 16, y, 3, 4.6, 0, 0, 7); x.fill(); R(x, '#5a5b63', q * 16 - 1, y - 1, 2, 1); } }); x.globalAlpha = 0.24; for (q = 0; q < 8; q++) R(x, '#dfe8f4', q * 16 + 7, 5, 2, 11); for (q = 0; q < 8; q++) R(x, '#dfe8f4', q * 16 + 7, 26, 2, 11); x.globalAlpha = 1; }) };
m.vin = { t: paint(32, 32, function (x, w, h) { R(x, '#1f2024', 0, 0, w, h); speck(x, w, h, '#1f2024', 40, r, 0.7, 1.5, 6); x.globalAlpha = 0.3; R(x, '#8a919c', 4, 5, 22, 3); x.globalAlpha = 1; }) };
m.dark = { t: paint(32, 32, function (x, w, h) { R(x, '#241612', 0, 0, w, h); speck(x, w, h, '#241612', 70, r, 0.7, 1.4, 6); }) };
m.stud = { fine: true, t: paint(128, 16, function (x, w, h) { R(x, '#271814', 0, 0, w, h); for (var q = 0; q < 10; q++) { x.fillStyle = '#0c0808'; x.beginPath(); x.arc(q * 12.8 + 6.9, 8.6, 3.4, 0, 7); x.fill(); x.fillStyle = '#8d857e'; x.beginPath(); x.arc(q * 12.8 + 6.4, 7.8, 2.6, 0, 7); x.fill(); R(x, '#e0dad2', q * 12.8 + 5, 6, 2, 1); } }) };
m.red = { t: paint(128, 64, function (x, w, h) { R(x, '#4e1d19', 0, 0, w, h); for (var q = 0; q < 70; q++) { x.globalAlpha = 0.4; R(x, sh('#4e1d19', 0.6 + r() * 0.8), 0, r() * h, w, 1 + r() * 2); } x.globalAlpha = 1; }) };
m.trimw = K.flat('#6b2c1d', 80); m.org = K.flat('#b4502a', 90); m.brn = K.flat('#5a2c24', 90); m.turq = K.flat('#36b5ae', 60); m.cream = K.flat('#cfc7b2', 60); m.steel = { t: paint(64, 32, function (x, w, h) { R(x, '#8f9698', 0, 0, w, h); for (var q = 0; q < 30; q++) { x.globalAlpha = 0.35; R(x, sh('#8f9698', 0.75 + r() * 0.55), 0, r() * h, w, 1); } x.globalAlpha = 1; }) }; m.steelD = K.flat('#5f6568', 40); m.white = K.flat('#dcdcd6', 40); m.blk = K.flat('#151517', 40); m.alu = K.flat('#8b948f', 40);
m.mat = { t: paint(64, 64, function (x, w, h) { R(x, '#17171a', 0, 0, w, h); for (var q = 0; q < 64; q += 4) R(x, '#242429', 0, q, w, 1); R(x, '#0b0b0d', 0, 0, w, 4); R(x, '#0b0b0d', 0, h - 4, w, 4); R(x, '#0b0b0d', 0, 0, 4, h); R(x, '#0b0b0d', w - 4, 0, 4, h); }) };
function top(k) { return { fine: true, t: paint(64, 128, function (x, w, h) { // painted table tops: made-up beaches and fields, only color
var P = [['#3aa6c4', '#e9dcae', '#2f8a4e', '#d87a3a'], ['#2f8f52', '#7cc06a', '#e2b04a', '#3f9fd0'], ['#d9793a', '#efd08a', '#3a8f98', '#7a3a2a']][k]; R(x, P[0], 0, 0, w, h); for (var q = 0; q < 9; q++) { x.fillStyle = P[1 + q % 3]; x.beginPath(); x.moveTo(0, 18 + q * 13); for (var e = 0; e < 9; e++) x.lineTo(e * 8, 18 + q * 13 + Math.sin(e * 0.8 + q * 1.7) * 7); x.lineTo(w, 30 + q * 13); x.lineTo(0, 27 + q * 13); x.fill(); } x.globalAlpha = 0.5; R(x, '#ffffff', 8, 14, 20, 3); R(x, '#ffffff', 34, 22, 14, 2); x.globalAlpha = 1; R(x, '#7a4326', 0, 0, 3, h); R(x, '#7a4326', w - 3, 0, 3, h); R(x, '#7a4326', 0, h - 4, w, 4); }) }; }
m.tops = [top(0), top(1), top(2)];
function sign(a, b, bg, ink, rows, border) { return { fine: true, t: paint(a, b, function (x, w, h) { R(x, bg, 0, 0, w, h); if (border) { x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); } rows.forEach(function (q, k) { txt(x, q[0], w / 2, h * (k + 0.75) / (rows.length + 0.5), 'bold ' + q[1] + 'px Arial,Helvetica,sans-serif', ink, w - 18); }); }) }; }
m.pay = sign(64, 128, '#b9202c', '#f6efe6', [['PLEASE PAY', 11], ['AT THE', 15], ['REGISTER', 12]], true); m.nosep = sign(128, 64, '#dedbd0', '#1d1c1a', [['NO SEPARATE', 17], ['CHECKS', 20]], true);
m.led = { lit: true, mode: 0, t: paint(128, 8, function (x, w) { x.clearRect(0, 0, w, 8); R(x, '#0c5a34', 0, 3, w, 1); for (var q = 0; q < 16; q++) { R(x, '#29e58a', q * 8 + 2, 2, 4, 4); R(x, '#d8ffe9', q * 8 + 3, 3, 2, 2); } }), two: true, fine: true };
m.lamp = { lit: true, t: paint(64, 32, function (x, w, h) { R(x, '#e9eef0', 0, 0, w, h); R(x, '#c4cacb', 0, 0, w, 2); R(x, '#c4cacb', 0, h - 2, w, 2); R(x, '#fbffff', 3, 5, w - 6, 8); R(x, '#fbffff', 3, 19, w - 6, 8); for (var q = 0; q < 8; q++) R(x, '#cdd4d6', q * 8, 2, 1, h - 4); }) };
m.vent = { fine: true, t: paint(64, 64, function (x, w, h) { R(x, '#c8c3b6', 0, 0, w, h); [6, 14, 22].forEach(function (q) { x.strokeStyle = '#77736a'; x.lineWidth = 3; x.strokeRect(q, q, w - q * 2, h - q * 2); }); R(x, '#8b877c', 29, 29, 6, 6); }) };
var FS = K.face(0, ZG, -1, 0, 0, -1), S = FS.at;
M.quad(m.floor, [XW, 0, ZK], [XE, 0, ZK], [XE, 0, ZI], [XW, 0, ZI], { n: [0, 1, 0], uv: [XW * 105, 0, XE * 105, (ZK - ZI) * 105], sub: OUT ? 1.2 : 0.6 });
M.quad(m.ceil, [XW, CH, ZI], [XE, CH, ZI], [XE, CH, ZG], [XW, CH, ZG], { n: [0, -1, 0], uv: [XW * 105, 0, XE * 105, (ZG - ZI) * 105], sub: OUT ? 1.2 : 0.7 });
K.wall(M, m.org, K.face(XE, ZI, 0, 1, -1, 0), 0, ZG - ZI + 0.3, 0, CH, [], { sub: 0.7 });
K.wall(M, m.org, FS, 1.6, 4.45, 0, CH, [], { sub: 0.7 });       // by the restrooms, facing the street
if (!OUT) {   // the front wall from the inside: red frames, the street through the glass
var FN = K.face(XW, ZI, 1, 0, 0, 1), sx = function (s) { return -s - XW; }, holes = WIN.map(function (q) { return [sx(q[1]), sx(q[0]), 0.84, 1.98]; }).concat([[sx(DOOR[1]), sx(DOOR[0]), 0, 2.16]]);
K.wall(M, m.org, FN, 4.9, XE - XW, 0, CH, holes, { sub: 0.7 }); K.wall(M, m.turq, FN, 0, 4.9, 0, CH, [], { sub: 0.7 });
m.street = { fine: true, lit: true, t: paint(128, 64, function (x, w, h) { // across the street, out of focus: brick fronts, sky, a parked car
var g = x.createLinearGradient(0, 0, 0, h); if (NT) { g.addColorStop(0, '#0c1120'); g.addColorStop(1, '#151823'); } else if (DK) { g.addColorStop(0, '#5d5672'); g.addColorStop(1, '#6b5a5a'); } else { g.addColorStop(0, '#b9c8d2'); g.addColorStop(1, '#8f968f'); } x.fillStyle = g; x.fillRect(0, 0, w, h);
for (var q = 0; q < 6; q++) { var c = ['#8a5a40', '#a58a68', '#6f423a', '#93705a', '#a0826a', '#5f3a34'][q]; R(x, sh(c, NT ? 0.3 : (DK ? 0.62 : 0.95)), q * 22, 4 + (q * 7) % 9, 21, 46); for (var e = 0; e < 4; e++) R(x, NT ? (e % 3 ? '#1b2030' : '#c98f4c') : '#4d5863', q * 22 + 3 + (e % 2) * 9, 12 + Math.floor(e / 2) * 13, 5, 8); } R(x, NT ? '#1a1b20' : '#8d8a82', 0, 50, w, 14); R(x, NT ? '#23252b' : '#3f4a56', 30, 44, 34, 11); R(x, NT ? '#15161a' : '#26282c', 34, 53, 6, 4); R(x, NT ? '#15161a' : '#26282c', 54, 53, 6, 4); }) };
holes.forEach(function (h, k) {
M.quad(m.street, FN.at(h[0], h[2], -0.16), FN.at(h[1], h[2], -0.16), FN.at(h[1], h[3], -0.16), FN.at(h[0], h[3], -0.16), { n: FN.n, uv: k > 1 ? [30, 8, 74, 64] : [k ? 0 : 40, 0, k ? 88 : 128, 60] });
[[h[0], h[0] + 0.07, h[2], h[3]], [h[1] - 0.07, h[1], h[2], h[3]], [h[0], h[1], h[3] - 0.07, h[3]], [h[0], h[1], h[2], h[2] + 0.08]].concat(k > 1 ? [[h[0], h[1], 0, 0.22], [h[0] + 0.1, h[1] - 0.1, 1.0, 1.04]] : [[(h[0] + h[1]) / 2 - 0.05, (h[0] + h[1]) / 2 + 0.05, h[2], h[3]]]).forEach(function (b) { K.slab(M, k > 1 ? m.blk : m.trimw, FN, b[0], b[1], b[2], b[3], -0.12, 0.03); });
if (k < 2) { K.slab(M, m.trimw, FN, h[0] - 0.05, h[1] + 0.05, h[2] - 0.05, h[2], -0.1, 0.16); [[h[0] + 0.1, h[2] + 0.1, h[0] + 0.1, h[3] - 0.08], [h[0] + 0.1, h[3] - 0.1, h[1] - 0.1, h[3] - 0.1], [h[1] - 0.1, h[3] - 0.08, h[1] - 0.1, h[2] + 0.1]].forEach(function (l) { ledLine(FN.at(l[0], l[1], -0.06), FN.at(l[2], l[3], -0.06), [0, 0, 1]); }); }
});
M.quad(sign(64, 32, '#1b1712', '#e9e2d0', [['1451', 20]]), FN.at(sx(13.42), 1.86, -0.11), FN.at(sx(12.98), 1.86, -0.11), FN.at(sx(12.98), 2.06, -0.11), FN.at(sx(13.42), 2.06, -0.11), { n: FN.n });
light([-10.4, 1.7, ZI + 0.8], NT ? [0.5, 0.8, 0.6] : [0.86, 0.94, 1], NT ? 0.16 : 0.5, 3, { no: true }); light([-7.2, 1.7, ZI + 0.8], NT ? [0.5, 0.8, 0.6] : [0.86, 0.94, 1], NT ? 0.16 : 0.5, 3, { no: true });
}
function ledLine(a, b, n, w) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), e = w || 0.018, up = Math.abs(d[1]) / l > 0.5 ? [Math.abs(n[2]) > 0.5 ? e : 0, 0, Math.abs(n[2]) > 0.5 ? 0 : e] : [0, e, 0]; M.quad(m.led, [a[0] - up[0], a[1] - up[1], a[2] - up[2]], [b[0] - up[0], b[1] - up[1], b[2] - up[2]], [b[0] + up[0], b[1] + up[1], b[2] + up[2]], [a[0] + up[0], a[1] + up[1], a[2] + up[2]], { n: n, uv: [0, 0, l * 128, 8], sub: 9 }); }
var g0 = 4.45, g1 = 11.6, PN = [4.5, 5.9, 7.3, 8.75, 10.2, 11.55];
K.wall(M, m.tile, FS, g0, g1, 0, 0.95, [], { sub: 0.6, tpm: 168 }); K.slab(M, m.alu, FS, g0, g1, 0.94, 0.985, -0.3, 0.03);
PN.forEach(function (s) { K.slab(M, m.alu, FS, s - 0.025, s + 0.025, 0.98, 2.02, -0.04, 0.02); });
var t0 = 2.0, t1 = 16.15, TB = 2.04, TD = 0.52;
M.quad(m.shin, S(t0, TB, TD), S(t1, TB, TD), S(t1, CH, 0.02), S(t0, CH, 0.02), { n: [0, 0.35, -0.94], uv: [0, 0, (t1 - t0) * 110, 64], sub: 0.7 }); M.quad(m.dark, S(t0, TB, 0), S(t1, TB, 0), S(t1, TB, TD), S(t0, TB, TD), { n: [0, -1, 0], sub: 0.8 }); K.slab(M, m.trimw, FS, t0, t1, TB - 0.07, TB + 0.03, TD - 0.02, TD + 0.03);
M.tri(m.dark, S(t0, TB, 0), S(t0, TB, TD), S(t0, CH, 0.02), [1, 0, 0], [1, 0, 0], [1, 0, 0], [0, 0], [32, 0], [0, 32]);
ledLine(S(t0 + 0.05, TB + 0.01, TD + 0.05), S(t1 - 0.05, TB + 0.01, TD + 0.05), [0, 0, -1], 0.034); if (X.air) X.air.quad(m.halo, S(t0, TB - 0.1, TD + 0.07), S(t1, TB - 0.1, TD + 0.07), S(t1, TB + 0.12, TD + 0.07), S(t0, TB + 0.12, TD + 0.07), { n: FS.n, sub: 3 });
for (i = 0; i < 6; i++) { var bs = 4.9 + i * 1.5; M.chain(m.blk, [S(bs, TB - 0.06, TD), S(bs, TB - 0.17, TD)], [0.006, 0.006], 3, {}); M.lathe(m.bulb || (m.bulb = { t: E.solid('#ffd48c'), lit: true }), -bs, ZG - TD, [[0.004, TB - 0.29], [0.024, TB - 0.255], [0.02, TB - 0.2], [0.012, TB - 0.17]], 6); GLO.push([-bs, TB - 0.24, ZG - TD, 0.13, [255, 190, 110], 0.3]); }
if (!OUT) M.quad(m.pay, S(7.02, 1.6, TD + 0.06), S(7.3, 1.6, TD + 0.06), S(7.3, 2.1, TD + 0.06), S(7.02, 2.1, TD + 0.06), { n: FS.n, sub: 9 });
[['11', 6.65], ['12', 8.45], ['13', 10.25]].forEach(function (q) { M.quad(sign(32, 32, '#efefe8', '#1c1c1c', [[q[0], 20]]), S(q[1] - 0.07, 0.8, 0.012), S(q[1] + 0.07, 0.8, 0.012), S(q[1] + 0.07, 0.92, 0.012), S(q[1] - 0.07, 0.92, 0.012), { n: FS.n, sub: 9 }); });
var FK = K.face(0, ZK, -1, 0, 0, -1), kk = FK.at;
K.wall(M, m.tile, FK, 4.4, 13.1, 0, CH, [], { sub: 0.8, tpm: 130 }); K.wall(M, m.tile, K.face(-4.4, ZG, 0, 1, -1, 0), 0, ZK - ZG, 0, CH, [], { sub: 0.8, tpm: 130 }); M.quad(m.cream, [-13.1, 2.7, ZG], [-4.4, 2.7, ZG], [-4.4, 2.7, ZK], [-13.1, 2.7, ZK], { n: [0, -1, 0], sub: 0.9 });
K.slab(M, m.steel, FK, 5.2, 12.4, 0.82, 0.9, 0, 0.6); K.slab(M, m.steelD, FK, 5.25, 12.35, 0.05, 0.82, 0, 0.52);
[6.4, 9.9].forEach(function (s) { M.box({ t: E.solid('#f4fbff'), lit: true }, -s - 0.6, -s + 0.6, 2.6, 2.66, 25.1, 25.2, {}); light([-s, 2.45, 25.15], [0.86, 0.97, 1], 1.5, 4.2, { no: true }); GLO.push([-s, 2.6, 25.12, 0.5, [215, 240, 255], 0.16]); });
var gx0 = -9.05, gx1 = -6.75, gz0 = 23.98, gz1 = 24.72, GY = 0.9;
m.grill = { t: paint(128, 64, function (x, w, h) { R(x, '#2b2522', 0, 0, w, h); speck(x, w, h, '#2b2522', 300, r, 0.6, 1.5, 7); for (var q = 0; q < 14; q++) { x.globalAlpha = 0.18; R(x, q % 2 ? '#8d7458' : '#0a0808', r() * w, r() * h, 10 + r() * 26, 1 + r() * 3); } x.globalAlpha = 1; }) };
M.box(m.steel, gx0, gx1, 0.1, GY - 0.02, gz0, gz1, { sub: 0.8 }); M.quad(m.grill, [gx0, GY, gz1], [gx1, GY, gz1], [gx1, GY, gz0], [gx0, GY, gz0], { n: [0, 1, 0], sub: 0.5 }); [[gx0 - 0.02, gx0 + 0.01, gz0, gz1], [gx1 - 0.01, gx1 + 0.02, gz0, gz1], [gx0, gx1, gz0 - 0.02, gz0 + 0.01]].forEach(function (q) { M.box(m.steel, q[0], q[1], GY - 0.05, GY + 0.07, q[2], q[3], {}); });
m.tort = { t: paint(32, 32, function (x, w, h) { R(x, '#dcb878', 0, 0, w, h); for (var q = 0; q < 26; q++) { x.globalAlpha = 0.5; x.fillStyle = q % 3 ? '#a9743a' : '#edd29a'; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 2, 0, 7); x.fill(); } x.globalAlpha = 1; }) }; m.beef = K.flat('#5b3524', 160); m.past = K.flat('#b4582a', 160); m.pol = K.flat('#c08b48', 150); m.onion = K.flat('#dfe3c0', 40); m.grn = K.flat('#2f6b34', 40); m.redp = K.flat('#b6271f', 40);
function tortilla(x, z, y) { M.lathe(m.tort, x, z, [[0.078, y], [0.08, y + 0.006], [0.001, y + 0.009]], 12); }
function heap(mat, x, z, a, b, y, n, h) { for (var q = 0; q < n; q++) { var u = r() * 6.28, d = Math.sqrt(r()), px = x + Math.cos(u) * d * a, pz = z + Math.sin(u) * d * b, s = 0.012 + r() * 0.016; M.box(mat, px - s, px + s, y, y + h * (1.2 - d) + 0.006, pz - s * 0.8, pz + s * 0.8, { skip: 'y' }); } }
m.sear = { t: paint(64, 32, function (x, w, h) { R(x, '#6b4029', 0, 0, w, h); for (var q = 0; q < 90; q++) { x.globalAlpha = 0.55; R(x, ['#3a2015', '#8f5c3a', '#2a1710', '#a5744a'][q % 4], r() * w, r() * h, 2 + r() * 5, 1 + r() * 2); } x.globalAlpha = 1; }) };
m.chix = { t: paint(64, 32, function (x, w, h) { R(x, '#c68a48', 0, 0, w, h); for (var q = 0; q < 80; q++) { x.globalAlpha = 0.55; R(x, ['#8a4f22', '#e0b070', '#5e3318', '#d79b58'][q % 4], r() * w, r() * h, 2 + r() * 4, 1 + r() * 2); } x.globalAlpha = 1; }) };
function pile(x, z, y, n) { for (var k = 0; k < n; k++) { var a = k * 2.4, d = 0.012; M.lathe(m.tort, x + Math.cos(a) * d, z + Math.sin(a) * d, [[0.108 - k * 0.002, y + k * 0.011], [0.11 - k * 0.002, y + k * 0.011 + 0.007], [0.07, y + k * 0.013 + 0.02], [0.001, y + k * 0.013 + 0.026]], 11); } }
if (!OUT) pile(-7.12, 24.5, GY, 6);
[[-7.02, 24.2], [-7.22, 24.2], [-7.02, 24.33], [-7.36, 24.42]].forEach(function (q, k) { tortilla(q[0], q[1], GY + 0.002); if (k % 2) tortilla(q[0] + 0.02, q[1] + 0.01, GY + 0.012); });
if (!OUT) { M.chain(m.sear, [[-8.56, GY + 0.02, 24.2], [-8.42, GY + 0.026, 24.19], [-8.24, GY + 0.026, 24.21], [-8.06, GY + 0.018, 24.23]], [[0.05, 0.02], [0.1, 0.03], [0.092, 0.03], [0.045, 0.018]], 9, { axis: [0, 0, 1], cap: true, rep: 2 });
M.chain(m.sear, [[-8.6, GY + 0.018, 24.44], [-8.46, GY + 0.024, 24.45], [-8.32, GY + 0.016, 24.44]], [[0.04, 0.018], [0.075, 0.026], [0.035, 0.015]], 8, { axis: [0, 0, 1], cap: true });
M.chain(m.grn, [[-8.98, GY + 0.03, 24.16], [-8.9, GY + 0.042, 24.17], [-8.78, GY + 0.026, 24.2]], [[0.016, 0.02], [0.038, 0.042], [0.012, 0.016]], 7, { axis: [0, 0, 1], cap: true }); heap(m.past, -7.72, 24.18, 0.14, 0.08, GY, 40, 0.05); heap(m.beef, -8.12, 24.5, 0.1, 0.07, GY, 26, 0.045); heap(m.onion, -8.82, 24.3, 0.09, 0.1, GY, 22, 0.035); heap(m.grn, -8.82, 24.34, 0.09, 0.1, GY, 8, 0.02); heap(m.redp, -8.82, 24.28, 0.09, 0.1, GY, 6, 0.02); [[-7.52, 24.24], [-7.6, 24.42]].forEach(function (q) { M.chain(m.chix, [[q[0] - 0.085, GY + 0.02, q[1]], [q[0], GY + 0.03, q[1] + 0.01], [q[0] + 0.08, GY + 0.018, q[1]]], [[0.035, 0.018], [0.062, 0.028], [0.03, 0.015]], 8, { axis: [0, 0, 1], cap: true }); }); }
function squeeze(x, y, z, c) { M.lathe(K.flat(c, 8), x, z, [[0.032, y], [0.034, y + 0.13], [0.014, y + 0.155], [0.006, y + 0.2]], 8); }
squeeze(-6.55, 0.985, 23.93, '#e8e2cf'); squeeze(-6.44, 0.985, 23.93, '#b8342a'); squeeze(-9.2, 0.985, 23.93, '#3f8f46');
m.platew = K.flat('#e8e4d8', 20); m.plater = K.flat('#a8262a', 20); m.basket = K.flat('#b52a2e', 30);
[[-10.05, 14, m.platew, 0.1], [-10.32, 9, m.plater, 0.105], [-10.6, 17, m.platew, 0.075], [-10.84, 12, m.platew, 0.12], [-11.18, 10, m.plater, 0.12]].forEach(function (q) { for (var e = 0; e < q[1]; e++) M.lathe(q[2], q[0], 23.94, [[q[3] * 0.6, 0.986 + e * 0.017], [q[3], 0.998 + e * 0.017]], OUT ? 7 : 10); M.disc(q[2], q[0], 0.999 + (q[1] - 1) * 0.017, 23.94, q[3], 10); });
m.micro = { fine: true, t: paint(64, 32, function (x, w, h) { R(x, '#b9bfc0', 0, 0, w, h); R(x, '#30363a', 4, 5, 38, 22); R(x, '#48525a', 5, 6, 36, 8); R(x, '#262a2e', 48, 4, 12, 24); R(x, '#5fd0a8', 50, 6, 8, 3); for (var q = 0; q < 8; q++) R(x, '#8a9296', 50 + (q % 2) * 5, 12 + Math.floor(q / 2) * 4, 3, 2); R(x, '#dfe4e4', 44, 5, 2, 22); }) };
M.box(m.steel, -9.35, -8.78, 1.42, 1.74, 26.1, ZK, {}); M.quad(m.micro, kk(8.78, 1.42, 0.405), kk(9.35, 1.42, 0.405), kk(9.35, 1.74, 0.405), kk(8.78, 1.74, 0.405), { n: FK.n }); M.box(m.steelD, -9.32, -8.8, 1.38, 1.42, 26.14, ZK, {});
[[1.62, 5.4, 8.3], [2.02, 5.4, 8.5]].forEach(function (q, k) { M.box(m.white, -q[2], -q[1], q[0], q[0] + 0.018, 26.18, ZK, {}); if (OUT) return; for (var s = q[1] + 0.2; s < q[2] - 0.2; s += k ? 0.42 : 0.62) { M.box(m.white, -s - 0.13, -s + 0.13, q[0] + 0.02, q[0] + (k ? 0.24 : 0.1), 26.2, 26.44, {}); if (k) [0.06, 0.12, 0.18].forEach(function (e) { M.box(m.alu, -s - 0.132, -s + 0.132, q[0] + 0.02 + e, q[0] + 0.026 + e, 26.198, 26.2, {}); }); } });
for (i = 0; i < 6; i++) M.lathe(m.basket, -9.75, 26.2, [[0.1, 0.9 + i * 0.022], [0.14, 0.93 + i * 0.022]], 9); M.box({ t: E.solid('#c9cfd0') }, -8.3, -7.85, 0.9, 1.16, 26.05, 26.4, {}); M.box(K.flat('#2c62a0', 20), -8.32, -7.83, 1.16, 1.19, 26.03, 26.42, {}); squeeze(-7.6, 0.9, 26.2, '#e8e2cf'); squeeze(-7.48, 0.9, 26.22, '#d9a33a'); squeeze(-6.4, 0.9, 26.2, '#e8e2cf');
function booth(x, zA, zB, sides) {   // zA: the end on the aisle, zB: the end at the wall
var n = 8, k, z0 = Math.min(zA, zB), z1 = Math.max(zA, zB), hh = function (u) { return 1.06 + 0.13 * Math.pow(Math.max(0, Math.sin(u * 3.14159)), 0.7); }, T = 0.055, out = zA < zB ? -1 : 1;
for (k = 0; k < n; k++) { var u0 = k / n, u1 = (k + 1) / n, a = z0 + (z1 - z0) * u0, b = z0 + (z1 - z0) * u1, h0 = hh(u0), h1 = hh(u1), v0 = u0 * 128, v1 = u1 * 128;
[1, -1].forEach(function (s) { M.quad(m.dark, [x + s * T, 0.2, a], [x + s * T, 0.2, b], [x + s * T, h1, b], [x + s * T, h0, a], { n: [s, 0, 0], sub: 0.6 }); M.quad(m.stud, [x + s * (T + 0.004), h0 - 0.095, a], [x + s * (T + 0.004), h1 - 0.095, b], [x + s * (T + 0.004), h1 - 0.005, b], [x + s * (T + 0.004), h0 - 0.005, a], { n: [s, 0, 0], uv: [v0, 0, v1, 16], sub: 9 }); });
M.quad(m.dark, [x - T, h0, a], [x - T, h1, b], [x + T, h1, b], [x + T, h0, a], { n: [0, 1, 0], sub: 9 }); }
M.quad(m.stud, [x - T, 0.2, zA + out * 0.001], [x + T, 0.2, zA + out * 0.001], [x + T, 1.06, zA + out * 0.001], [x - T, 1.06, zA + out * 0.001], { n: [0, 0, out], uv: [0, 0, 12, 16], sub: 9 }); for (k = 0; k < 7; k++) M.lathe(m.alu, x, zA + out * 0.008, [[0.001, 0.3 + k * 0.115], [0.014, 0.314 + k * 0.115], [0.001, 0.328 + k * 0.115]], 5);
sides.forEach(function (s) {
for (k = 0; k < n; k++) { var c0 = k / n, c1 = (k + 1) / n, a = z0 + 0.06 + (z1 - z0 - 0.12) * c0, b = z0 + 0.06 + (z1 - z0 - 0.12) * c1; M.quad(m.tuft, [x + s * 0.15, 0.44, a], [x + s * 0.15, 0.44, b], [x + s * 0.112, hh(c1) - 0.11, b], [x + s * 0.112, hh(c0) - 0.11, a], { n: [s, 0.12, 0], uv: [c0 * 128, 0, c1 * 128, 64], sub: 9 }); M.quad(m.vin, [x + s * T, hh(c0) - 0.1, a], [x + s * T, hh(c1) - 0.1, b], [x + s * 0.112, hh(c1) - 0.11, b], [x + s * 0.112, hh(c0) - 0.11, a], { n: [0, 1, 0], sub: 9 }); }
var e0 = Math.min(x + s * 0.1, x + s * 0.56), e1 = Math.max(x + s * 0.1, x + s * 0.56); M.box(m.vin, e0, e1, 0.33, 0.46, z0 + 0.02, z1 - 0.02, { sub: 0.4 }); M.box(m.dark, e0, e1, 0.2, 0.33, z0, z1, { sub: 0.5 }); [z0 + 0.04, z1 - 0.04].forEach(function (z) { M.box(m.dark, x + s * 0.52 - 0.03, x + s * 0.52 + 0.03, 0, 0.2, z - 0.03, z + 0.03, {}); });
X.occ.push([e0, e1, 0.02, 0.45, z0, z1]);
});
X.occ.push([x - T, x + T, 0.2, 1.05, z0, z1]); K.shadow(M, x, (z0 + z1) / 2, sides.length > 1 ? 0.72 : 0.5, 0.75, 0.006);
}
function table(x, zA, zB, k) {
var z0 = Math.min(zA, zB), z1 = Math.max(zA, zB), wl = zB, d = zA < zB ? 1 : -1; M.box(m.trimw, x - 0.33, x + 0.33, 0.72, 0.758, z0, z1, { sub: 0.4 }); M.quad(m.tops[k % 3], [x - 0.325, 0.76, z1 - 0.005], [x + 0.325, 0.76, z1 - 0.005], [x + 0.325, 0.76, z0 + 0.005], [x - 0.325, 0.76, z0 + 0.005], { n: [0, 1, 0], sub: 0.4 });
[zA + d * 0.26, zB - d * 0.25].forEach(function (z) { M.box(m.blk, x - 0.028, x + 0.028, 0.03, 0.72, z - 0.028, z + 0.028, {}); M.box(m.blk, x - 0.28, x + 0.28, 0, 0.035, z - 0.035, z + 0.035, {}); }); X.occ.push([x - 0.33, x + 0.33, 0.72, 0.75, z0, z1]);
if (OUT) return; var pz = wl - d * 0.14; M.box(m.alu, x - 0.2, x - 0.08, 0.76, 0.88, pz - 0.05, pz + 0.05, {}); M.box(m.white, x - 0.185, x - 0.095, 0.862, 0.892, pz - 0.035, pz + 0.035, {}); M.lathe(m.white, x + 0.04, pz, [[0.026, 0.76], [0.028, 0.85], [0.02, 0.86]], 7); M.lathe(m.alu, x + 0.04, pz, [[0.024, 0.858], [0.02, 0.885], [0.001, 0.888]], 7); M.lathe(K.flat('#3a3532', 10), x + 0.12, pz + 0.02, [[0.022, 0.76], [0.023, 0.83], [0.016, 0.84]], 7); M.lathe(m.alu, x + 0.12, pz + 0.02, [[0.019, 0.838], [0.015, 0.86], [0.001, 0.862]], 7); squeeze(x + 0.22, 0.76, pz, k % 2 ? '#3f8f46' : '#b8342a');
}
var A0 = ZG - 1.26, A1 = ZG - 0.03; booth(-11.55, A0, A1, [1]); booth(-9.75, A0, A1, [1, -1]); booth(-7.95, A0, A1, [1, -1]); booth(-6.15, A0, A1, [1, -1]); booth(-4.6, A0, A1, [-1]); [-10.65, -8.85, -7.05, -5.38].forEach(function (x, k) { table(x, ZG - 1.2, ZG - 0.03, k); });
var B0 = ZI + 1.24, B1 = ZI + 0.03; booth(-11.75, B0, B1, [1]); booth(-9.95, B0, B1, [1, -1]); booth(-8.15, B0, B1, [1, -1]); booth(-6.35, B0, B1, [-1]); [-10.85, -9.05, -7.25].forEach(function (x, k) { table(x, ZI + 1.2, ZI + 0.03, k + 1); });
m.wdoor = { t: paint(64, 128, function (x, w, h) { R(x, '#8a5227', 0, 0, w, h); for (var q = 0; q < 50; q++) { x.globalAlpha = 0.35; R(x, sh('#8a5227', 0.7 + r() * 0.6), r() * w, 0, 1 + r() * 2, h); } x.globalAlpha = 1; x.strokeStyle = '#5a3216'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h); R(x, '#c9b98a', 54, 66, 5, 4); R(x, '#17150f', 25, 34, 14, 17); }) };
[[2.05, 2.85, 0], [3.2, 4.0, 1]].forEach(function (q) { M.quad(m.wdoor, S(q[0], 0.02, 0.02), S(q[1], 0.02, 0.02), S(q[1], 2.08, 0.02), S(q[0], 2.08, 0.02), { n: FS.n }); K.slab(M, m.dark, FS, q[0] - 0.07, q[1] + 0.07, 2.08, 2.16, 0, 0.05); [q[0] - 0.07, q[1]].forEach(function (s) { K.slab(M, m.dark, FS, s, s + 0.07, 0, 2.08, 0, 0.05); }); if (!OUT) M.quad({ fine: true, t: paint(32, 32, function (x) { R(x, '#17150f', 0, 0, 32, 32); x.fillStyle = '#efe9da'; x.beginPath(); x.arc(16, 7, 3.6, 0, 7); x.fill(); if (q[2]) R(x, '#efe9da', 12, 12, 8, 16); else { x.beginPath(); x.moveTo(16, 11); x.lineTo(24, 24); x.lineTo(8, 24); x.fill(); R(x, '#efe9da', 13, 24, 6, 5); } }) }, S(q[0] + 0.3, 1.42, 0.03), S(q[0] + 0.5, 1.42, 0.03), S(q[0] + 0.5, 1.66, 0.03), S(q[0] + 0.3, 1.66, 0.03), { n: FS.n, sub: 9 }); });
var FE = K.face(XE, ZI, 0, 1, -1, 0); m.louv = { fine: 2, t: paint(64, 64, function (x, w, h) { R(x, '#7d3a22', 0, 0, w, h); for (var q = 0; q < 16; q++) { R(x, '#4c2013', 6, q * 4, 52, 1); R(x, '#a4583a', 6, q * 4 + 1, 52, 1); } R(x, '#63301d', 0, 0, 5, h); R(x, '#63301d', 59, 0, 5, h); }) };
[[1.5, 2.1], [2.12, 2.72]].forEach(function (q) { M.quad(m.louv, FE.at(q[0], 0.03, 0.02), FE.at(q[1], 0.03, 0.02), FE.at(q[1], 2.06, 0.02), FE.at(q[0], 2.06, 0.02), { n: FE.n, uv: [0, 0, 64, 220] }); }); K.slab(M, m.trimw, FE, 1.42, 2.8, 2.06, 2.14, 0, 0.04);
m.pic = { fine: true, t: paint(64, 64, function (x) { R(x, '#1b1512', 0, 0, 64, 64); R(x, '#d9d2bf', 5, 5, 54, 54); x.strokeStyle = '#4a443c'; x.lineWidth = 2; for (var q = 0; q < 5; q++) { x.beginPath(); x.moveTo(8, 50 - q * 7); for (var e = 0; e < 7; e++) x.lineTo(8 + e * 8, 50 - q * 7 - Math.abs(Math.sin(e * 1.1 + q)) * 9); x.stroke(); } x.beginPath(); x.arc(44, 17, 5, 0, 7); x.stroke(); }) };
M.quad(m.pic, FE.at(3.3, 1.3, 0.03), FE.at(4.0, 1.3, 0.03), FE.at(4.0, 2.0, 0.03), FE.at(3.3, 2.0, 0.03), { n: FE.n, sub: 9 }); M.quad(m.pic, FE.at(0.45, 1.3, 0.03), FE.at(1.05, 1.3, 0.03), FE.at(1.05, 1.9, 0.03), FE.at(0.45, 1.9, 0.03), { n: FE.n, sub: 9 });
M.box(m.trimw, -3.7, -2.7, 0.72, 0.758, 20.3, 21.0, { sub: 0.5 }); M.quad(m.tops[2], [-3.69, 0.76, 20.99], [-2.71, 0.76, 20.99], [-2.71, 0.76, 20.31], [-3.69, 0.76, 20.31], { n: [0, 1, 0] }); M.box(m.blk, -3.24, -3.16, 0.03, 0.72, 20.6, 20.7, {}); M.box(m.blk, -3.5, -2.9, 0, 0.035, 20.6, 20.7, {});
[[-4.0, 1], [-2.4, -1]].forEach(function (q) { var x = q[0]; M.box(m.vin, x - 0.2, x + 0.2, 0.43, 0.47, 20.45, 20.85, {}); M.box(m.vin, x - q[1] * 0.2 - 0.02, x - q[1] * 0.2 + 0.02, 0.6, 0.9, 20.46, 20.84, {}); [[-0.18, 20.47], [0.18, 20.47], [-0.18, 20.83], [0.18, 20.83]].forEach(function (l) { var tall = l[0] * q[1] < 0; M.chain(m.blk, [[x + l[0], 0, l[1]], [x + l[0], tall ? 0.9 : 0.45, l[1]]], [0.012, 0.012], 4, {}); }); K.shadow(M, x, 20.65, 0.36, 0.36, 0.006); });
var b0 = 11.62, b1 = 12.92; K.slab(M, m.red, FS, b0, b1, 0, 0.98, -0.45, 0.06, { sub: 0.5 }); K.slab(M, m.white, FS, b0 + 0.16, b1 - 0.16, 0.16, 0.84, 0.06, 0.07); K.wall(M, m.steelD, K.face(0, ZG + 0.42, -1, 0, 0, -1), b0, b1, 0.98, 2.04, [], { sub: 0.6 }); [1.38, 1.72].forEach(function (y) { K.slab(M, m.steel, FS, b0, b1, y, y + 0.025, -0.42, 0.0); }); [b0, b1 - 0.04].forEach(function (s) { K.slab(M, m.alu, FS, s, s + 0.04, 0.98, 2.04, -0.42, 0.0); });
var SODA = ['#c8322a', '#e58a2a', '#4f9a3c', '#d9c23a', '#7a2f7a', '#2f6fb0'].map(function (c) { return { t: E.solid(c) }; }), capm = K.flat('#d9d4c8', 6);
for (i = 0; i < 13; i++) { var qx = -b0 - 0.08 - i * 0.094, sm = SODA[(i * 5 + (i >> 2)) % 6]; M.lathe(sm, qx, ZG + 0.1, [[0.027, 0.985], [0.028, 1.12], [0.012, 1.18], [0.011, 1.23]], 6); M.lathe(capm, qx, ZG + 0.1, [[0.013, 1.228], [0.013, 1.24], [0.001, 1.242]], 5); if (!OUT) M.lathe(SODA[(i * 3 + 1) % 6], qx - 0.03, ZG + 0.25, [[0.027, 0.985], [0.028, 1.12], [0.012, 1.18], [0.011, 1.23]], 5); }
for (i = 0; i < 4; i++) { for (var e = 0; e < 5; e++) M.lathe(m.basket, -b0 - 0.2 - i * 0.3, ZG + 0.2, [[0.085, 1.41 + e * 0.02], [0.12, 1.44 + e * 0.02]], 8); M.box(m.white, -b0 - 0.3 - i * 0.29, -b0 - 0.08 - i * 0.29, 1.745, 1.9, ZG + 0.08, ZG + 0.3, {}); }
M.quad(sign(64, 64, '#e8622a', '#fff6e8', [['PICK UP', 13], ['HERE', 17]]), S(12.1, 1.0, 0.075), S(12.34, 1.0, 0.075), S(12.34, 1.26, 0.075), S(12.1, 1.26, 0.075), { n: FS.n, sub: 9 });
var BZ = 24.75, FQ = K.face(0, BZ, -1, 0, 0, -1), q0 = FQ.at; K.wall(M, m.cream, FQ, 12.92, 17.9, 0, CH, [[14.62, 15.42, 0, 2.05]], { sub: 0.7 }); K.wall(M, m.turq, FQ, 17.9, -XW, 0, CH, [], { sub: 0.7 }); K.wall(M, m.cream, K.face(-12.92, ZG, 0, 1, -1, 0), 0, 1, 0, CH, [], { sub: 0.7 }); K.wall(M, m.tile, K.face(0, BZ + 1.4, -1, 0, 0, -1), 14, 16, 0, CH, [], { sub: 0.8, tpm: 130 }); M.quad(m.ceil, [XW, CH - 0.002, ZG], [-12.92, CH - 0.002, ZG], [-12.92, CH - 0.002, BZ], [XW, CH - 0.002, BZ], { n: [0, -1, 0], uv: [0, 0, 8 * 105, 105], sub: 0.8 });
[14.55, 15.42].forEach(function (s) { K.slab(M, m.alu, FQ, s, s + 0.07, 0, 2.1, 0, 0.04); });
function cooler(s0, s1, d, hh) { K.slab(M, m.white, FQ, s0, s1, 0, hh, 0, d, { sub: 0.8 }); var cm = { fine: true, lit: true, t: paint(64, 128, function (x, w, h) { R(x, '#cfe6ee', 0, 0, w, h); for (var j = 0; j < 5; j++) { R(x, '#7f959c', 0, j * 25 + 22, w, 2); for (var q = 0; q < 9; q++) { var c = ['#c8322a', '#2f6fb0', '#4f9a3c', '#e58a2a', '#e9e6da', '#d9c23a', '#1d1d20'][(q * 3 + j * 2) % 7]; R(x, c, 2 + q * 7, j * 25 + 6, 5, 16); R(x, sh(c, 1.35), 2 + q * 7, j * 25 + 6, 1, 16); } } R(x, '#30383c', 0, 0, 3, h); R(x, '#30383c', w - 3, 0, 3, h); R(x, '#eaf8ff', 4, 0, 2, h); }), c: [0.86, 0.9, 0.94] }; M.quad(cm, q0(s0 + 0.05, 0.38, d + 0.006), q0(s1 - 0.05, 0.38, d + 0.006), q0(s1 - 0.05, hh - 0.28, d + 0.006), q0(s0 + 0.05, hh - 0.28, d + 0.006), { n: FQ.n }); M.quad({ lit: true, t: E.solid('#6fc3d6') }, q0(s0 + 0.05, hh - 0.24, d + 0.006), q0(s1 - 0.05, hh - 0.24, d + 0.006), q0(s1 - 0.05, hh - 0.05, d + 0.006), q0(s0 + 0.05, hh - 0.05, d + 0.006), { n: FQ.n }); K.slab(M, m.steelD, FQ, s0 + 0.06, s1 - 0.06, 0.08, 0.32, d, d + 0.01); K.slab(M, m.steelD, FQ, s0 + 0.08, s0 + 0.11, 0.9, 1.4, d, d + 0.05); light([-(s0 + s1) / 2, 1.2, BZ - d - 0.5], [0.75, 0.93, 1], 0.4, 1.7, { no: true }); }
cooler(13.02, 13.75, 0.62, 2.0); cooler(18.2, 19.05, 0.62, 2.02);
K.slab(M, m.white, FQ, 17.2, 18.1, 0, 1.95, 0, 0.6, { sub: 0.8 }); K.slab(M, m.steelD, FQ, 17.64, 17.66, 0.05, 1.9, 0.6, 0.604);
K.slab(M, m.steel, FQ, 15.55, 17.05, 0.86, 0.9, 0.05, 0.62); K.slab(M, m.steel, FQ, 15.55, 17.05, 0.3, 0.33, 0.08, 0.6); [15.58, 17.0].forEach(function (s) { [0.1, 0.58].forEach(function (d) { M.chain(m.alu, [q0(s, 0, d), q0(s, 0.87, d)], [0.018, 0.018], 5, {}); }); });
if (!OUT) {
M.box(m.white, -16.98, -16.62, 0.9, 1.06, 24.25, 24.6, {}); M.box({ t: E.solid('#d9a03a') }, -16.96, -16.82, 1.06, 1.36, 24.28, 24.56, {}); M.box({ t: E.solid('#b8323c') }, -16.78, -16.64, 1.06, 1.36, 24.28, 24.56, {}); M.box(m.blk, -16.98, -16.62, 1.36, 1.42, 24.25, 24.6, {});
M.box(m.blk, -16.45, -16.2, 0.9, 1.32, 24.3, 24.6, {}); M.box(m.steel, -16.43, -16.22, 1.1, 1.2, 24.26, 24.3, {}); [[-16.02, 9], [-15.9, 12], [-15.78, 7]].forEach(function (q) { for (var e = 0; e < q[1]; e++) M.lathe(m.platew, q[0], 24.36, [[0.034, 0.9 + e * 0.024], [0.046, 0.935 + e * 0.024]], 7); });
M.box(K.flat('#d8a53a', 40), -16.75, -16.3, 0.33, 0.5, 24.2, 24.55, {}); M.box(m.basket, -16.15, -15.8, 0.33, 0.55, 24.2, 24.5, {});
M.lathe(m.blk, -16.4, 24.7, [[0.01, 1.6], [0.01, 1.6]], 4); M.chain(m.white, [q0(16.1, 1.72, 0.02), q0(16.1, 1.72, 0.05)], [0.15, 0.15], 14, { cap: true, axis: [0, 1, 0] }); M.chain(m.blk, [q0(16.1, 1.72, 0.055), q0(16.17, 1.79, 0.055)], [0.007, 0.004], 4, {}); M.chain(m.blk, [q0(16.1, 1.72, 0.055), q0(16.06, 1.62, 0.055)], [0.006, 0.004], 4, {});
}
var BX = -16.2, FB = K.face(BX, ZG - 0.02, 0, -1, 1, 0), fb = FB.at, bl = ZG - ZI - 0.02; K.wall(M, m.brn, FB, 0, bl, 2.06, CH, [], { sub: 0.6 }); K.wall(M, m.turq, K.face(BX - 0.14, ZI, 0, 1, -1, 0), 0, bl, 2.06, CH, [], { sub: 0.8 }); M.quad(m.dark, [BX - 0.14, 2.06, ZI], [BX, 2.06, ZI], [BX, 2.06, ZG], [BX - 0.14, 2.06, ZG], { n: [0, -1, 0], sub: 0.8 });
M.quad(m.nosep, fb(0.62, 2.2, 0.02), fb(1.12, 2.2, 0.02), fb(1.12, 2.46, 0.02), fb(0.62, 2.46, 0.02), { n: FB.n, sub: 9 }); M.box(m.blk, BX + 0.03, BX + 0.1, 2.2, 2.86, ZG - 2.72, ZG - 1.55, {});
(function () { var n = 9, a = 0.55, st = (bl - 0.75) / n; for (var k = 0; k < n; k++) ledLine(fb(a + k * st, k % 2 ? 2.17 : 2.06, 0.03), fb(a + (k + 1) * st, k % 2 ? 2.06 : 2.17, 0.03), [1, 0, 0], 0.014); })();
m.cone = { fine: true, t: paint(256, 128, function (x, w, h) { R(x, '#36b5ae', 0, 0, w, h); speck(x, w, h, '#36b5ae', 140, r, 0.95, 1.05, 9); for (var q = 0; q < 46; q++) { x.save(); x.translate(r() * w, r() * h); x.rotate(r() * 6); R(x, ['#f4d24a', '#e8567a', '#ffffff', '#7a4ab0', '#ef8a3a'][q % 5], 0, 0, 7, 2); x.restore(); } x.fillStyle = '#d99a4c'; x.beginPath(); x.moveTo(98, 62); x.lineTo(158, 62); x.lineTo(128, 126); x.fill(); x.strokeStyle = '#a86c2c'; x.lineWidth = 2; for (q = 0; q < 5; q++) { x.beginPath(); x.moveTo(100 + q * 13, 63); x.lineTo(120 + q * 7, 112); x.stroke(); x.beginPath(); x.moveTo(156 - q * 13, 63); x.lineTo(136 - q * 7, 112); x.stroke(); } x.fillStyle = '#f3e3bd'; x.beginPath(); x.arc(144, 48, 23, 0, 7); x.fill(); x.fillStyle = '#ee86a4'; x.beginPath(); x.arc(114, 46, 26, 0, 7); x.fill(); x.fillStyle = '#f7a9bf'; x.beginPath(); x.arc(106, 36, 9, 0, 7); x.fill(); x.fillStyle = '#5a2e20'; x.beginPath(); x.arc(130, 24, 20, 3.0, 6.5); x.fill(); x.fillStyle = '#c8202c'; x.beginPath(); x.arc(130, 6, 6, 0, 7); x.fill(); }) };
var FW = K.face(XW, BZ, 0, -1, 1, 0), fw = FW.at; K.wall(M, m.turq, FW, 0, BZ - ZI, 0, CH, [], { sub: 0.7 }); M.quad(m.cone, fw(1.55, 1.0, 0.012), fw(4.15, 1.0, 0.012), fw(4.15, 2.3, 0.012), fw(1.55, 2.3, 0.012), { n: FW.n, sub: 0.8 });
M.box(m.white, -20.0, -18.7, 0.08, 0.86, 21.55, 22.35, { sub: 0.6 }); M.box(m.alu, -20.02, -18.68, 0.86, 0.9, 21.53, 22.37, {}); [['#ee86a4', 0], ['#f3e3bd', 1], ['#5a2e20', 2], ['#8fd0a8', 3], ['#efc23a', 4]].forEach(function (q) { M.box(K.flat(q[0], 30), -19.94 + q[1] * 0.25, -19.72 + q[1] * 0.25, 0.9, 0.93, 21.62, 22.28, {}); }); [[-20.0, 21.55], [-18.7, 21.55], [-20.0, 22.35], [-18.7, 22.35]].forEach(function (q) { M.chain(m.alu, [[q[0], 0.88, q[1]], [q[0], 1.3, q[1]]], [0.014, 0.014], 4, {}); }); M.box(m.alu, -20.02, -18.68, 1.29, 1.31, 21.53, 22.37, {}); light([-19.4, 2.3, 21.6], [0.9, 1, 0.98], 0.9, 3.2, { no: true });
M.box(m.red, -15.75, -13.95, 0, 1.0, 21.85, 22.5, { sub: 0.4, tpm: 64 }); M.box(m.dark, -15.8, -13.9, 1.0, 1.045, 21.8, 22.55, { sub: 0.4 }); X.occ.push([-15.75, -13.95, 0, 1.0, 21.85, 22.5]);
M.quad(m.mat, [-15.7, 0.008, 21.6], [-14.0, 0.008, 21.6], [-14.0, 0.008, 20.65], [-15.7, 0.008, 20.65], { n: [0, 1, 0], sub: 0.6 }); K.shadow(M, -14.85, 22.1, 1.3, 0.75, 0.006);
if (!OUT) {
m.scr = { lit: true, fine: true, t: paint(64, 64, function (x) { R(x, '#1d3f66', 0, 0, 64, 64); R(x, '#eef3f8', 3, 3, 26, 58); for (var q = 0; q < 6; q++) R(x, '#9fb2c4', 6, 7 + q * 8, 18 - (q % 3) * 3, 3); for (q = 0; q < 9; q++) R(x, ['#e8a23c', '#4f9a6c', '#c8505a'][q % 3], 33 + (q % 3) * 10, 5 + Math.floor(q / 3) * 14, 8, 11); R(x, '#3aa06a', 33, 49, 28, 11); }) };
M.box(m.blk, -15.22, -14.98, 1.045, 1.075, 22.12, 22.34, {}); M.box(m.blk, -15.12, -15.08, 1.07, 1.24, 22.2, 22.23, {}); // the touch screen leans back toward her
M.quad(m.scr, [-14.93, 1.17, 22.27], [-15.27, 1.17, 22.27], [-15.27, 1.42, 22.18], [-14.93, 1.42, 22.18], { n: [0, 0.35, 0.94], sub: 9 }); M.quad(m.blk, [-15.28, 1.16, 22.255], [-14.92, 1.16, 22.255], [-14.92, 1.43, 22.165], [-15.28, 1.43, 22.165], { n: [0, 0, -1], sub: 9 });
M.box(m.blk, -15.62, -15.38, 1.045, 1.17, 21.98, 22.26, {}); M.box(m.white, -15.57, -15.43, 1.17, 1.185, 22.0, 22.08, {}); M.box(m.steelD, -14.76, -14.68, 1.045, 1.09, 21.92, 22.06, {}); M.lathe(m.alu, -14.05, 22.38, [[0.045, 1.045], [0.045, 1.15], [0.05, 1.16]], 8); [0, 1, 2].forEach(function (k) { M.chain(SODA[k * 2], [[-14.05 + k * 0.014, 1.06, 22.38], [-14.06 + k * 0.03, 1.24, 22.37]], [0.005, 0.005], 4, {}); });
}
[[-3.6, 21.4], [-6.9, 22.2], [-10.3, 21.0], [-13.6, 21.4], [-18.4, 21.4]].forEach(function (q, k) { M.quad(m.lamp, [q[0] - 0.6, CH - 0.01, q[1] - 0.3], [q[0] + 0.6, CH - 0.01, q[1] - 0.3], [q[0] + 0.6, CH - 0.01, q[1] + 0.3], [q[0] - 0.6, CH - 0.01, q[1] + 0.3], { n: [0, -1, 0], sub: 9 }); light([q[0], CH - 0.25, q[1]], [1, 0.97, 0.9], OUT ? 1.15 : 1.0, 4.6, { down: true }); light([q[0], 1.9, q[1]], [1, 0.95, 0.86], 0.42, 3.8, { no: true }); GLO.push([q[0], CH - 0.04, q[1], 0.7, [255, 250, 235], 0.1]); });
[[-5.4, 20.6], [-12.0, 22.2], [-8.6, 20.6]].forEach(function (q) { M.quad(m.vent, [q[0] - 0.29, CH - 0.008, q[1] - 0.29], [q[0] + 0.29, CH - 0.008, q[1] - 0.29], [q[0] + 0.29, CH - 0.008, q[1] + 0.29], [q[0] - 0.29, CH - 0.008, q[1] + 0.29], { n: [0, -1, 0], sub: 9 }); });
FANS.forEach(function (f) { M.lathe(m.blk, f[0], f[1], [[0.07, CH], [0.05, CH - 0.05], [0.015, CH - 0.06], [0.015, CH - 0.2], [0.09, CH - 0.21], [0.11, CH - 0.26], [0.09, CH - 0.32], [0.03, CH - 0.35], [0.001, CH - 0.36]], 9); });
[5, 8, 11, 14.4].forEach(function (s) { light([-s, 1.96, ZG - 0.75], [0.2, 1, 0.55], 0.26, 1.3, { no: true }); });
return m;
}
var FANS = [[-8.6, 21.35], [-12.3, 21.1], [-4.7, 21.6]];
function fans(D, blade, t, still) { FANS.forEach(function (f, n) { var a = still ? n * 0.5 : t * (0.9 + n * 0.13) + n, k; for (k = 0; k < 5; k++) { var u = a + k * 1.2566, c = Math.cos(u), s = Math.sin(u), w = 0.065, y = 2.68; D.quad(blade, [f[0] + c * 0.12 + s * w, y - 0.012, f[1] + s * 0.12 - c * w], [f[0] + c * 0.66 + s * w * 1.25, y - 0.012, f[1] + s * 0.66 - c * w * 1.25], [f[0] + c * 0.66 - s * w * 1.25, y + 0.012, f[1] + s * 0.66 + c * w * 1.25], [f[0] + c * 0.12 - s * w, y + 0.012, f[1] + s * 0.12 + c * w], { n: [0, -1, 0], sub: 9 }); } }); }
window.__vicCoyotesIn = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, { night: env.night, dusk: env.dusk }), L = A.L, M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], N = A.people, UP = -1.5708, i;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
var m = room({ E: E, K: K, M: M, light: light, glo: GLO, occ: OCC, env: env, air: G }), AMB = { c: [0.54, 0.52, 0.49], up: [0.1, 0.1, 0.095], dn: [0.03, 0.03, 0.03] };
var GP = { mode: 1, a: 1, t: K.paint(128, 64, function (x, w, h) { x.fillStyle = 'rgba(214,232,232,0.07)'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(240,250,250,0.10)'; x.beginPath(); x.moveTo(20, 0); x.lineTo(44, 0); x.lineTo(22, h); x.lineTo(0, h); x.fill(); x.beginPath(); x.moveTo(92, 0); x.lineTo(100, 0); x.lineTo(78, h); x.lineTo(70, h); x.fill(); }) };
G.quad(GP, [-4.45, 0.98, ZG - 0.005], [-11.6, 0.98, ZG - 0.005], [-11.6, 2.03, ZG - 0.005], [-4.45, 2.03, ZG - 0.005], { n: [0, 0, -1], uv: [0, 0, 640, 64], sub: 1.5 });
[[[-20, 21.55], [-18.7, 21.55], [0, 0, -1]], [[-18.7, 21.55], [-18.7, 22.35], [1, 0, 0]]].forEach(function (q) { G.quad(GP, [q[0][0], 0.9, q[0][1]], [q[1][0], 0.9, q[1][1]], [q[1][0], 1.29, q[1][1]], [q[0][0], 1.29, q[0][1]], { n: q[2], uv: [0, 0, 128, 64] }); });
function who(o) { o.y0 = 0; o.hh = o.hh || 1.7; N.push(o); return o; }
var CJ = who({ id: 'cajera', name: L('cajera', 'cashier'), x: -14.72, z: 22.8, face: UP, hh: 1.56, lamps: [{ p: [-14.6, 2.2, 21.7], c: [0.9, 0.84, 0.76], r: 2.6 }, { p: [-14.2, 1.5, 21.6], c: [0.62, 0.56, 0.5], r: 2.4 }], body: { look: 'cajera', pose: 'caja', s: 3, y: { top: 1.045 / (1.55 / 1.745), near: 0, busy: 1, give: 0 } } });
var TQ = who({ id: 'taquero', name: 'taquero', x: -7.9, z: 25.12, face: UP, hh: 1.74, lamps: [{ p: [-7.8, 2.3, 24.3], c: [0.95, 1.0, 1.0], r: 2.4 }], body: { look: 'taquero', pose: 'plancha', s: 5, y: { top: 0.9 / (1.72 / 1.745), r: 'grip' } } });
function guest(id, x, z, face, look, pose, y) { who({ id: id, name: '', x: x, z: z, face: face, body: { look: look, pose: pose, s: N.length * 1.9, y: y || {} } }); }
var BO = function (o) { var y = { seat: 0.46, table: 0.76 }; for (var k in o) y[k] = o[k]; return y; }, wm = env.cold ? 'w' : 'c';
guest('g1', -11.3, ZI + 0.72, 0.12, wm + '3', 'sittable', BO({ cup: 'none' })); guest('g2', -10.4, ZI + 0.62, 3.05, wm + '14', 'sittalk', BO({ cup: 'none' }));
guest('g3', -9.3, ZG - 0.62, 0.05, 'c8', 'sittable', BO({ cup: 'none' })); guest('g4', -8.4, ZG - 0.6, 3.1, 'c17', 'sittalk', BO({ cup: 'none' }));
guest('g5', -4.9, ZG - 0.66, 3.2, 'c21', 'sitback', BO({})); if (!env.late) guest('g6', -16.9, 20.4, 0.9, wm + '6', 'linger', { cold: false }); if (!env.late) guest('g7', -4.0, 20.65, 0.0, 'c11', 'sittable', BO({ cup: 'none' }));
who({ id: 'puerta', name: L('la puerta', 'the door'), thing: true, shrine: true, x: -13.2, z: ZI + 0.05, y0: 0, hh: 2.05, hw: 0.5, face: 1.5708, go: true });
function plate(D, x, y, z, rad) { D.lathe(m.platew, x, z, [[rad * 0.55, y], [rad * 0.8, y + 0.006], [rad, y + 0.016], [rad * 0.98, y + 0.018], [rad * 0.6, y + 0.01], [0.001, y + 0.01]], 16); }
var FD = { asada: ['#6a3c28', '#8a5436', '#4a281a'], pastor: ['#c05e2c', '#d98440', '#8f3f1c'] }, FM = {}; function fm(c) { return FM[c] || (FM[c] = K.flat(c, 40)); }
function taco(D, x, y, z, a, kind, sa, seed) {
var f = D.n, q = K.rng(seed), n = 7, k, c; for (k = 0; k < n; k++) { var u0 = -1 + 2 * k / n, u1 = -1 + 2 * (k + 1) / n, h0 = u0 * u0 * 0.03, h1 = u1 * u1 * 0.03, w0 = Math.sqrt(Math.max(0, 1 - u0 * u0)) * 0.062 + 0.004, w1 = Math.sqrt(Math.max(0, 1 - u1 * u1)) * 0.062 + 0.004; D.quad(TT, [u0 * 0.05, h0 + 0.004, w0], [u1 * 0.05, h1 + 0.004, w1], [u1 * 0.05, h1 + 0.004, -w1], [u0 * 0.05, h0 + 0.004, -w0], { n: [-(u0 + u1) * 0.35, 1, 0], uv: [16 + u0 * 15, 16 - w0 * 240, 16 + u1 * 15, 16 + w0 * 240], sub: 9 }); }
for (k = 0; k < 26; k++) { c = FD[kind][k % 3]; var px = (q() - 0.5) * 0.05, pz = (q() - 0.5) * 0.096, s = 0.005 + q() * 0.006; D.box(fm(c), px - s, px + s, 0.006, 0.02 + q() * 0.014 - Math.abs(pz) * 0.08, pz - s, pz + s, { skip: 'y' }); }
for (k = 0; k < 13; k++) { px = (q() - 0.5) * 0.044; pz = (q() - 0.5) * 0.084; D.box(fm(k % 2 ? '#eef0dc' : '#3f8a3a'), px - 0.004, px + 0.004, 0.026, 0.034 + q() * 0.006, pz - (k % 2 ? 0.003 : 0.005), pz + (k % 2 ? 0.003 : 0.005), { skip: 'y' }); }
if (sa) for (k = 0; k < 6; k++) { pz = -0.034 + k * 0.0135; D.box(fm(has(sa, 'verde') ? '#7ea63a' : '#b3261c'), -0.009 + Math.sin(k * 2) * 0.008, 0.009 + Math.sin(k * 2) * 0.008, 0.034, 0.0385, pz - 0.008, pz + 0.008, { skip: 'y' }); }
D.place(f, x, y, z, a, 1);
}
var TT = { two: true, t: m.tort.t };
function lime(D, x, y, z, a) { var f = D.n; D.chain(fm('#4f8f36'), [[-0.026, 0.01, 0], [0, 0.004, 0], [0.026, 0.01, 0]], [[0.002, 0.004], [0.014, 0.012], [0.002, 0.004]], 7, { axis: [0, 0, 1] }); D.quad(fm('#cfe08a'), [-0.024, 0.011, 0.008], [0.024, 0.011, 0.008], [0.02, 0.018, -0.008], [-0.02, 0.018, -0.008], { n: [0, 0.9, 0.4], sub: 9 }); D.place(f, x, y, z, a, 1); }
function order(D, x, y, z, a, o, left) {   // the plate as she hands it over: up to three tacos, onion and cilantro, two limes, a little cup of salsa
var f = D.n; if (o.bag) { D.box(fm('#b98f5c'), -0.09, 0.09, 0, 0.2, -0.055, 0.055, {}); D.box(fm('#a47c4c'), -0.09, 0.09, 0.2, 0.225, -0.05, -0.03, {}); D.place(f, x, y, z, a, 1); return; }
plate(D, 0, 0, 0, 0.145); [[-0.068, -0.014, 1.66], [0.004, -0.02, 1.57], [0.076, -0.014, 1.46]].forEach(function (q, k) { if (k < left) taco(D, q[0], 0.012, q[1], q[2], o.kind, o.salsa, 11 + k * 7); }); lime(D, -0.045, 0.016, 0.098, 0.4); lime(D, 0.012, 0.016, 0.106, -0.3); D.lathe(m.platew, 0.078, 0.092, [[0.018, 0.012], [0.024, 0.036]], 9); D.disc(fm(has(o.salsa, 'verde') ? '#7ea63a' : '#b3261c'), 0.078, 0.032, 0.092, 0.022, 9); D.place(f, x, y, z, a, 1);
}
[[-10.7, ZI + 0.62, 0], [-9.0, ZG - 0.62, 1], [-8.72, ZG - 0.7, 0], [-5.28, ZG - 0.66, 1]].forEach(function (q, k) { order(M, q[0] - 0.02, 0.762, q[1], k * 0.7 + 1.2, { kind: q[2] ? 'pastor' : 'asada', salsa: k % 2 ? 'roja' : 'verde' }, 2 + k % 2); });
[[-10.98, ZI + 0.86, '#d9793a'], [-8.98, ZG - 0.95, '#c8d8a0'], [-5.45, ZG - 0.9, '#b8323c']].forEach(function (q) { M.lathe(K.flat(q[2], 10), q[0], q[1], [[0.03, 0.762], [0.038, 0.87], [0.036, 0.872], [0.001, 0.866]], 8); M.chain(m.white, [[q[0], 0.85, q[1]], [q[0] + 0.03, 0.96, q[1]]], [0.005, 0.005], 4, {}); });
M.bake(LI, AMB, OCC); G.bake(LI, { c: [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
N.forEach(function (p) { if (p.thing) return; K.shadow(M, p.x, p.z, 0.36, 0.36, p.id.indexOf('g') > -1 ? 0.007 : 0.008); });
var OR = { st: 0, kind: 'asada', salsa: '', t: 0, left: 3, bag: false, times: 0, hold: 0 }, lastT = -1, blade = { two: true, t: K.flat('#2a1d17', 40).t }, wood = K.flat('#231a14', 10), CUR = 0;
function wrap(p, v) { var c = Math.cos(p.face), s = Math.sin(p.face); return [p.x + v[2] * c - v[0] * s, v[1], p.z + v[2] * s + v[0] * c]; }
var STILL = !!A.calm;
var PS = {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], mirror: null, fog: [16, 70],
run: function (D, t) {
var dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.1, t - lastT)), f = D.n; lastT = t;
fans(D, blade, t, STILL); D.shade(f, [-9, 2.4, 21.4], LI, AMB);
if (OR.st > 0) if (OR.st < 2) { OR.t -= dt; if (OR.t < 0) { OR.st = 2; OR.hold = 1; } } if (OR.hold > 0) OR.hold = Math.max(0, OR.hold - dt / 0.9);
var y = CJ.body.y; y.near = CUR > 1 ? (CUR < 3 ? 1 : 0) : 0; y.give = OR.hold; y.busy = OR.st > 1 ? 0 : 1; TQ.body.y.rush = OR.st > 0 ? (OR.st < 2 ? 1 : 0) : 0;
if (OR.st > 1) if (OR.st < 3) { f = D.n; var k = 1 - OR.hold, e = k * k * (3 - 2 * k); order(D, -14.42, 1.047 + (1 - e) * 0.16, 22.3 - e * 0.22, 0, OR, 3); D.shade(f, [-14.42, 1.2, 22.0], LI, AMB); }
if (OR.st > 2) { f = D.n; order(D, -7.17, 0.762, ZI + 0.72, 1.9, OR, OR.left); D.shade(f, [-7.17, 1.0, ZI + 0.72], LI, AMB); }
var h = TQ.body.y.at; if (h) { f = D.n; var p = wrap(TQ, h.map(function (v) { return v * 1.72 / 1.745; })), a = [p[0] + 0.01, 0.915, p[2] - 0.2]; D.chain(wood, [[p[0], p[1] + 0.03, p[2] + 0.05], [p[0], p[1] - 0.012, p[2] - 0.05]], [0.013, 0.011], 5, { cap: true }); D.chain(m.steel, [[p[0], p[1] - 0.012, p[2] - 0.05], [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2 - 0.02, (p[2] + a[2]) / 2 - 0.02], a], [0.006, 0.006, 0.007], 4, {}); D.quad({ t: m.steel.t, two: true }, [a[0] - 0.045, 0.918, a[2] + 0.01], [a[0] + 0.045, 0.918, a[2] + 0.01], [a[0] + 0.05, 0.904, a[2] - 0.1], [a[0] - 0.05, 0.904, a[2] - 0.1], { n: [0, 1, 0.1], sub: 9 }); D.shade(f, [a[0], 1.1, a[2]], LI, AMB); }
},
wash: function (t, glow) {
if (STILL) t = 3; for (var k = 0; k < 6; k++) { var u = (t * 0.22 + k / 6) % 1, x = -8.7 + k * 0.33 + Math.sin(t * 0.5 + k * 2) * 0.05; glow(x, 0.98 + u * 0.75, 24.4 + Math.sin(k * 3) * 0.12, 0.1 + u * 0.2, [225, 232, 236], 0.075 * Math.sin(u * 3.14)); }
},
extra: function (D, t) {   // the tv: slow bands of color, no picture of anything real
var a = STILL ? 0.4 : t * 0.12, z0 = ZG - 2.68, z1 = ZG - 1.59, x = BXT, n; for (n = 0; n < 6; n++) { var u = n / 6, v = (n + 1) / 6, c = TV[Math.floor((a + n * 0.6) % 6)], y0 = 2.235 + n * 0.0985; D.quad(c, [x, y0, z1], [x, y0, z0], [x, y0 + 0.0985, z0], [x, y0 + 0.0985, z1], { n: [1, 0, 0], sub: 9 }); }
D.quad(TVW, [x + 0.002, 2.3, z1 - 0.12], [x + 0.002, 2.3, z1 - 0.62], [x + 0.002, 2.34, z1 - 0.62], [x + 0.002, 2.34, z1 - 0.12], { n: [1, 0, 0], sub: 9 }); D.quad(TVW, [x + 0.002, 2.38, z1 - 0.12], [x + 0.002, 2.38, z1 - 0.42], [x + 0.002, 2.42, z1 - 0.42], [x + 0.002, 2.42, z1 - 0.12], { n: [1, 0, 0], sub: 9 });
},
view: function (i) { CUR = i; }, hides: function () { return false; }, touch: function () { return CUR < 4; },
arrive: function () { OR.st = 0; OR.t = 0; OR.left = 3; OR.hold = 0; OR.salsa = ''; OR.bag = false; lastT = -1; },
food: {
state: function () { return OR.st; }, times: function () { return OR.times; }, ask: function (k) { OR.kind = k; OR.salsa = ''; OR.st = 0; OR.bag = false; OR.left = 3; }, salsa: function (k) { OR.salsa = k; }, cook: function () { if (OR.st > 0) return; OR.st = 1; OR.t = 7; }, cancel: function () { if (OR.st < 3) OR.st = 0; },
take: function (sit) { if (OR.st < 2) return; OR.times++; OR.left = 3; OR.st = sit ? 3 : 0; }, eat: function () { OR.left = Math.max(0, OR.left - 1); return OR.left; }, left: function () { return OR.left; }, done: function () { OR.st = 0; }, now: function () { return OR; }
},
shots: [
{ n: L('la entrada', 'the way in'), cam: [-13.0, 20.75, 1.62, -6.4, 22.25, 1.15, 218], about: L('adentro de coyotes: gabinetes negros a los dos lados, el vidrio de la cocina a lo largo de la pared y luces verdes', 'inside coyotes: black booths on both sides, the long glass wall of the kitchen, and green lights') },
{ n: L('el comedor', 'the dining room'), cam: [-4.35, 20.95, 1.5, -13.6, 22.35, 1.16, 236], who: ['cajera', 'taquero'], about: L('el comedor de coyotes hacia la caja: gabinetes negros, mesas de colores, la cocina detrás del vidrio y al fondo la pared turquesa de los helados', 'the dining room at coyotes, toward the register: black booths, colorful tables, the kitchen behind glass, and the turquoise ice cream wall at the far end') },
{ n: L('la caja', 'the register'), cam: [-14.38, 20.95, 1.5, -14.84, 22.9, 1.22, 256], who: ['cajera'], about: L('la caja de coyotes: un mostrador de madera roja oscura y la cajera', 'the register at coyotes: a dark red wood counter and the cashier') },
{ n: L('la plancha', 'the grill'), cam: [-7.78, 23.2, 1.62, -7.9, 24.95, 1.13, 188], who: ['taquero'], about: L('la plancha de coyotes detrás del vidrio: tortillas, carne y cebolla, y el taquero trabajando', 'the grill at coyotes behind the glass: tortillas, meat and onions, and the taquero at work') },
{ n: L('hacia la calle', 'toward the street'), cam: [-9.35, 22.3, 1.55, -13.0, 19.5, 1.2, 214], who: ['puerta'], about: L('la puerta de coyotes desde adentro, con la calle 18 detrás del vidrio', 'the door of coyotes from inside, with 18th street through the glass') },
{ n: L('tus tacos', 'your tacos'), cam: [-6.94, ZI + 0.98, 1.235, -7.19, ZI + 0.7, 0.775, 262], room: 1, exit: 2, then: 'tacos', back: L('volver a la caja', 'back to the register'), about: L('tu plato en la mesa: tacos con cebolla, cilantro, limón y salsa', 'your plate on the table: tacos with onion, cilantro, lime and salsa') }
],
door: null, info: { spawn: [-13, 20, 0], x0: -40, x1: 10, spots: {}, looks: [], indoor: true, out: { id: 'coyotes', spot: 'puerta', label: L('salir a la 18', 'back out to 18th') } }
};
var BXT = -16.2 + 0.104, TV = ['#27506e', '#2f6f7a', '#3f8a72', '#7a7a4a', '#8a5a3f', '#5a3f63'].map(function (c) { return { t: E.solid(c), lit: true, c: [0.8, 0.8, 0.8] }; }), TVW = { t: E.solid('#cfdbe0'), lit: true };
return PS;
};
window.__vicCoyotes = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, r = K.rng(451), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, i;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
var ZC = 3.3, ZN = 15.7;
var IM = E.mesh(), IL = [], IG = [], IO = [];
room({ E: E, K: window.__vicKit(E, { night: NT, dusk: DK }), M: IM, seen: true, glo: IG, occ: IO, env: env, light: function (p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; q.no = true; IL.push(q); } });
fans(IM, { two: true, t: K.flat('#2a1d17', 40).t }, 1, true); var B = window.__vicBodies; [[-11.3, ZI + 0.72, 0.12, 3, 'sittable'], [-10.4, ZI + 0.62, 3.05, 14, 'sittalk'], [-7.7, ZI + 0.7, 3.0, 19, 'sitback']].forEach(function (q, k) { var f = IM.n; B.build(IM, (env.cold ? B.COATS : B.CROWD)[q[3]], q[4], 3 + k * 5, k * 4, { seat: 0.46, table: 0.76, cup: 'none', far: 1 }); IM.place(f, q[0], 0, q[1], q[2], 1); });
IM.bake(IL, { c: [0.4, 0.38, 0.36], up: [0.05, 0.05, 0.05], dn: [0.03, 0.03, 0.03] }, []); IM.lift(0, FY);
m.red = K.brick('#953532', '#7c2826', 0.15, 0.05); m.redP = K.flat('#98383a', 240); m.redD = K.flat('#6f2523', 90); m.up = K.brick('#a85038', '#84412f', 0.2, 0.06); m.bw = K.brick('#1b1b1e', '#121214', 0.22, 0.05); m.cap = K.stone('#cdc3a6', false); m.gst = K.stone('#a89c86', true); m.blk = K.flat('#17181a', 60); m.olive = K.flat('#7d7a4c', 50); m.frame = K.flat('#83302c', 50); m.step = K.flat('#8d3a35', 220); m.stepw = K.flat('#8e8a82', 200); m.side = K.brick('#8b6a50', '#6f5642', 0.24, 0.1);
m.chk = { fine: 2, t: paint(64, 64, function (x, w, h) { for (var a = 0; a < 8; a++) for (var b = 0; b < 8; b++) { R(x, (a + b) % 2 ? '#15151a' : sh('#ddd8c2', 0.93 + r() * 0.1), a * 8, b * 8, 8, 8); if (!((a + b) % 2)) R(x, '#f0ecda', a * 8 + 1, b * 8 + 1, 5, 1); } for (a = 0; a < 9; a++) { R(x, '#6d6a60', a * 8, 0, 0.6, h); R(x, '#6d6a60', 0, a * 8, w, 0.6); } }) };
m.shg = { fine: 2, t: paint(128, 64, function (x, w, h) { R(x, '#2b2a26', 0, 0, w, h); for (var j = 0; j < 5; j++) for (var q = -1; q < 11; q++) { var a = q * 13 + (j % 2) * 6; R(x, sh('#5b574b', 0.7 + r() * 0.6), a, j * 13, 12, 10 + r() * 2); } }) };
var AWN = '#1a1b1e'; m.awn = K.flat(AWN, 60);
function letters(w2, h2, rows) { return { fine: true, t: paint(512, 256, function (x) { x.scale(512 / w2, 256 / h2); R(x, AWN, 0, 0, w2, h2); speck(x, w2, h2, AWN, 160, r, 0.85, 1.25, 8); x.textAlign = 'center'; x.textBaseline = 'middle'; rows.forEach(function (q) { x.fillStyle = '#d9963f'; x.save(); x.translate(w2 / 2 + (q[4] || 0), q[1]); if (q[5]) x.transform(1, 0, -0.14, 1, 0, 0); x.scale(q[3], 1); x.font = 'bold ' + q[2] + 'px Georgia,"Times New Roman",serif'; x.fillText(q[0], 0, 0); x.restore(); }); }) }; }
var LW = -44.2, LE = -35.4;
K.road(M, -62, 62, ZC, ZN); [[-62, LW], [LE, 62]].forEach(function (q) { K.pave(M, q[0], q[1], 0, ZC, 2); K.curb(M, 'z+', q[0], q[1], ZC); K.curb(M, 'z-', q[0], q[1], ZN); }); K.pave(M, LE, 21, ZN, ZP); K.pave(M, 21, 62, ZN, ZP, 2); K.pave(M, -62, LW, ZN, ZP, 2); K.road(M, LW, LE, ZN, 46, 3); K.road(M, LW, LE, -30, ZC, 3); K.pave(M, LE, -W, ZP, 46, 3); K.pave(M, LW - 3.4, LW, ZP, 46, 3); K.curb(M, 'x-', ZP, 46, LE); K.curb(M, 'x+', ZP, 46, LW);
for (i = -34; i < 62; i += 5) K.flatQ(M, m.line, i, Math.min(62, i + 5), 9.38, 9.68, K.ROAD + 0.005, { sub: 2.5 }); K.cross(M, 'x', LW + 0.5, LE - 0.4, ZN + 0.3, ZN + 2.6); K.cross(M, 'z', ZC + 0.4, ZN - 0.4, LE + 0.5, LE + 2.7);
K.bank(M, -34, 30, ZN - 0.35, 'x', 21); K.bank(M, -30, 30, ZC + 0.32, 'x', 14); K.drift(M, -5.0, -0.2, 18.1, 18.9); K.drift(M, -19.5, -15.2, 18.0, 18.9); K.drift(M, 1, 8, 16.2, 17.4);
var F = K.face(0, ZP, -1, 0, 0, -1), P = F.at, SL = 1.36, WT = 2.5, dY = FY, GH = 4.75;
var hw = WIN.map(function (q) { return [q[0], q[1], SL, WT]; }), hd = [DOOR[0], DOOR[1], 0, 2.72], nd = [[1.85, 3.05], [3.86, 4.5]].map(function (q) { return [q[0], q[1], 0.42, 2.66]; });
K.wall(M, m.redP, F, 0, 14.45, 0, GH, hw.concat([hd], nd), { sub: 0.6 });
[[5.3, 9.2, 3.78, 4.3], [10.0, 14.1, 3.72, 4.68], [0.1, 4.6, 3.9, 4.6]].forEach(function (q) { M.quad(m.red, P(q[0], q[2], 0.004), P(q[1], q[2], 0.004), P(q[1], q[3], 0.004), P(q[0], q[3], 0.004), { n: F.n, uv: [q[0] * 40, -q[3] * 40, q[1] * 40, -q[2] * 40], sub: 0.6 }); });
K.slab(M, m.redP, F, 5.2, 11.94, 0, 0.47, 0, 0.11, { sub: 0.6 }); M.quad(m.chk, P(5.22, 0.47, 0.05), P(11.94, 0.47, 0.05), P(11.94, 1.29, 0.05), P(5.22, 1.29, 0.05), { n: F.n, uv: [0, 0, 6.72 / 0.82 * 64, 64], sub: 0.7 }); WIN.forEach(function (q) { K.slab(M, m.frame, F, q[0] - 0.12, q[1] + 0.1, 1.27, SL, -0.2, 0.13, { snow: true }); });
var MIDS = [];
WIN.forEach(function (q, k) {
var s0 = q[0], s1 = q[1], mid = k ? 10.72 : 7.32; MIDS.push(mid); [[s0, s0 + 0.075, SL, WT], [s1 - 0.075, s1, SL, WT], [mid - 0.06, mid + 0.06, SL, WT], [s0, s1, SL, SL + 0.08], [s0, s1, WT - 0.07, WT]].forEach(function (b) { K.slab(M, m.frame, F, b[0], b[1], b[2], b[3], -0.2, -0.05); });
M.quad(m.frame, P(s0, SL, 0), P(s0, SL, -0.36), P(s0, WT, -0.36), P(s0, WT, 0), { n: F.u }); M.quad(m.frame, P(s1, SL, -0.36), P(s1, SL, 0), P(s1, WT, 0), P(s1, WT, -0.36), { n: [1, 0, 0] }); M.quad(m.frame, P(s0, WT, -0.36), P(s1, WT, -0.36), P(s1, WT, 0), P(s0, WT, 0), { n: [0, -1, 0] }); M.quad(m.frame, P(s0, SL + 0.01, -0.05), P(s1, SL + 0.01, -0.05), P(s1, SL + 0.01, -0.5), P(s0, SL + 0.01, -0.5), { n: [0, 1, 0] });
[s0 + 0.4, mid + 0.45].forEach(function (s, e) { M.box(m.gst, -s - 0.13, -s + 0.13, SL + 0.01, SL + 0.12, ZP + 0.24, ZP + 0.38, {}); for (var n = 0; n < 7; n++) M.chain(K.flat(n % 3 ? '#3f7a3a' : (e ? '#c94a5a' : '#d9d2c0'), 6), [[-s - 0.1 + n * 0.033, SL + 0.11, ZP + 0.31], [-s - 0.11 + n * 0.037, SL + 0.2 + (n % 3) * 0.02, ZP + 0.3]], [0.008, 0.018], 4, { cap: true }); });
});
m.led = { lit: true, two: true, fine: true, t: paint(128, 8, function (x, w) { x.clearRect(0, 0, w, 8); R(x, LIT ? '#0f6a3c' : '#1c4a34', 0, 3, w, 1); for (var q = 0; q < 16; q++) { R(x, LIT ? '#22e07e' : '#3fa873', q * 8 + 2, 2, 4, 4); if (LIT) R(x, '#e2ffef', q * 8 + 3, 3, 2, 2); } }) };
function wire(s0, y0, s1, y1) { var a = P(s0, y0, -0.24), b = P(s1, y1, -0.24), l = Math.hypot(s1 - s0, y1 - y0), nx = -(y1 - y0) / l * 0.02, ny = (s1 - s0) / l * 0.02; M.quad(m.led, P(s0 - nx, y0 - ny, -0.24), P(s1 - nx, y1 - ny, -0.24), P(s1 + nx, y1 + ny, -0.24), P(s0 + nx, y0 + ny, -0.24), { n: F.n, uv: [0, 0, l * 118, 8], sub: 9 }); }
WIN.forEach(function (q, k) { var a = q[0] + 0.12, b = q[1] - 0.12, y0 = SL + 0.12, y1 = WT - 0.11, md = MIDS[k]; wire(a, y0, a, y1); wire(a, y1, b, y1); wire(b, y0, b, y1); wire(a + 0.34, y0, a + 0.34, y1); for (var n = 0; n < 5; n++) wire(n % 2 ? a : a + 0.34, y0 + (y1 - y0) * n / 5, n % 2 ? a + 0.34 : a, y0 + (y1 - y0) * (n + 1) / 5); wire(md - 0.1, y0, md - 0.1, y1); });
if (LIT) { m.gwash = { mode: 2, a: 1, two: true, lit: true, t: paint(64, 32, function (x, w, h) { R(x, '#000000', 0, 0, w, h); var k = NT ? 1 : 0.55; for (var q = 0; q < w; q++) { var v = Math.max(0.12, 1 - Math.abs(q - 9) / 17) * k; R(x, 'rgb(' + [6 * v, 122 * v, 66 * v].map(Math.round).join(',') + ')', q, 0, 1, h); } }) };
WIN.forEach(function (q) { G.quad(m.gwash, P(q[0] + 0.08, SL + 0.08, -0.2), P(q[1] - 0.08, SL + 0.08, -0.2), P(q[1] - 0.08, WT - 0.07, -0.2), P(q[0] + 0.08, WT - 0.07, -0.2), { n: F.n, sub: 1 }); }); }
m.open = { lit: true, two: false, fine: true, mode: 0, t: paint(128, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#17161c'; x.beginPath(); x.ellipse(64, 32, 62, 31, 0, 0, 7); x.fill(); for (var q = 0; q < 30; q++) { var a = q / 30 * 6.283; x.fillStyle = LIT ? '#5a6bff' : '#5560c8'; x.beginPath(); x.arc(64 + Math.cos(a) * 55, 32 + Math.sin(a) * 25, 3, 0, 7); x.fill(); } x.fillStyle = LIT ? '#ff2a22' : '#d8362e'; x.font = 'bold 31px Arial,Helvetica,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OPEN', 64, 34, 84); }) };
M.quad(m.open, P(10.98, 1.78, -0.22), P(11.7, 1.78, -0.22), P(11.7, 2.16, -0.22), P(10.98, 2.16, -0.22), { n: F.n, sub: 9 });
if (LIT) { GLO.push([-11.34, 1.97, ZP + 0.2, 0.5, [255, 70, 70], NT ? 0.3 : 0.18]); WIN.forEach(function (q) { GLO.push([-q[0] - 0.3, 1.95, ZP + 0.24, 0.55, [60, 235, 140], NT ? 0.2 : 0.12]); }); }
[[5.5, 8.6, letters(310, 118, [['COYOTES RESTAURANT', 42, 35, 0.68, 4, 1]]), 0], [9.18, 11.95, letters(277, 118, [['MEXICAN FOOD', 40, 38, 0.78, 4, 1], ['CATERING - DELIVERY & CARRY OUT', 100, 19, 0.7, 0, 0]]), 1]].forEach(function (q) {
var a = q[0], b = q[1], yt = 3.62, yv = 2.76, yb = 2.47, d = 0.92, uv = 256 * 84 / 118;
M.quad(q[2], P(a, yv, d), P(b, yv, d), P(b - 0.04, yt, 0.03), P(a + 0.04, yt, 0.03), { n: [0, 0.7, -0.71], uv: [0, 0, 512, uv], sub: 0.8 }); M.quad(q[2], P(a, yb, d), P(b, yb, d), P(b, yv, d), P(a, yv, d), { n: F.n, uv: [0, uv, 512, 256], sub: 0.8 });
[[a, a + 0.04, [1, 0, 0]], [b, b - 0.04, [-1, 0, 0]]].forEach(function (e) { M.tri(m.awn, P(e[0], yv, d), P(e[1], yt, 0.03), P(e[0], yv, 0.02), e[2], e[2], e[2], [0, 20], [32, 0], [32, 20]); M.quad(m.awn, P(e[0], yb, 0.02), P(e[0], yb, d), P(e[0], yv, d), P(e[0], yv, 0.02), { n: e[2] }); });
M.quad({ t: m.awn.t, two: true, c: [0.6, 0.6, 0.6] }, P(a, yb + 0.02, d - 0.01), P(b, yb + 0.02, d - 0.01), P(b, yt - 0.04, 0.02), P(a, yt - 0.04, 0.02), { n: [0, -0.7, 0.7], sub: 0.9 });
if (env.snow) M.quad(m.lump, P(a + 0.05, yv + 0.6, d - 0.6), P(b - 0.05, yv + 0.6, d - 0.6), P(b - 0.06, yt + 0.035, 0.02), P(a + 0.06, yt + 0.035, 0.02), { n: [0, 0.7, -0.71], sub: 0.8, uv: [0, 0, 32, 10] });
OCC.push([-b, -a, yb + 0.05, yt - 0.5, ZP - d + 0.1, ZP - 0.05]);
});
function pier(s0, s1, y1, d) { K.slab(M, m.red, F, s0, s1, 0, y1, 0, d, { sub: 0.6 }); K.slab(M, m.cap, F, s0 - 0.05, s1 + 0.05, y1, y1 + 0.09, 0, d + 0.06, { snow: true }); OCC.push([-s1, -s0, 0, y1, ZP - d, ZP]); }
pier(11.94, 12.65, 3.02, 0.36); pier(13.75, 14.45, 3.02, 0.36); [[1.12, 1.78], [3.12, 3.78], [4.56, 5.2]].forEach(function (q) { pier(q[0], q[1], 3.0, 0.32); });
M.quad(m.shg, P(12.55, 2.72, 0.46), P(13.85, 2.72, 0.46), P(13.85, 3.05, 0.02), P(12.55, 3.05, 0.02), { n: [0, 0.8, -0.6], uv: [0, 0, 128, 40] }); K.slab(M, m.blk, F, 12.58, 13.82, 2.64, 2.72, 0, 0.44); if (env.snow) M.quad(m.lump, P(12.6, 2.78, 0.42), P(13.8, 2.78, 0.42), P(13.8, 3.1, 0.02), P(12.6, 3.1, 0.02), { n: [0, 0.8, -0.6] });
K.slab(M, m.step, F, 11.7, 14.85, 0, 0.17, 0, 1.22, { snow: true, sub: 0.6 }); K.slab(M, m.step, F, 12.5, 14.0, 0.17, 0.34, 0, 0.78, { sub: 0.6 }); K.slab(M, m.gst, F, 12.65, 13.75, 0.34, dY, -0.42, 0.3); K.shadow(M, -13.3, ZP - 1.25, 1.8, 0.3, 0.012); OCC.push([-14.8, -11.75, 0, 0.16, ZP - 1.2, ZP]);
var DD = -0.36; m.bronze = K.flat('#3a322a', 40); [[12.65, -1], [13.75, 1]].forEach(function (q) { M.quad(m.redD, P(q[0], dY, q[1] < 0 ? 0 : DD), P(q[0], dY, q[1] < 0 ? DD : 0), P(q[0], 2.72, q[1] < 0 ? DD : 0), P(q[0], 2.72, q[1] < 0 ? 0 : DD), { n: q[1] < 0 ? F.u : [1, 0, 0] }); }); M.quad(m.redD, P(12.65, 2.66, DD), P(13.75, 2.66, DD), P(13.75, 2.66, 0), P(12.65, 2.66, 0), { n: [0, -1, 0] });
[[12.65, 12.76, dY, 2.66], [13.64, 13.75, dY, 2.66], [12.65, 13.75, 2.52, 2.66], [12.65, 13.75, dY, dY + 0.24]].forEach(function (b) { K.slab(M, m.bronze, F, b[0], b[1], b[2], b[3], DD - 0.05, DD + 0.05); }); K.slab(M, m.gst, F, 12.8, 13.6, 1.44, 1.48, DD + 0.06, DD + 0.1); K.slab(M, m.gst, F, 12.84, 12.87, 1.1, 1.8, DD + 0.06, DD + 0.12);
m.num = { fine: true, t: paint(64, 32, function (x) { R(x, '#e9e6dc', 0, 0, 64, 32); x.fillStyle = '#17171a'; x.font = 'bold 26px Arial,Helvetica,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1451', 32, 17, 58); }) }; M.quad(m.num, P(12.92, 2.12, DD + 0.075), P(13.36, 2.12, DD + 0.075), P(13.36, 2.34, DD + 0.075), P(12.92, 2.34, DD + 0.075), { n: F.n, sub: 9 });
function rail(pts, w) { M.chain(m.blk, pts, pts.map(function () { return w; }), 5, {}); }
rail([P(12.0, 1.36, 0.36), P(12.0, 1.36, 0.52), P(11.55, 1.16, 0.62), P(11.1, 1.0, 0.66)], 0.022);   // the short rail on the left
rail([P(14.25, 0.17, 1.12), P(14.25, 0.98, 1.12), P(14.25, 1.02, 0.36)], 0.03); rail([P(14.25, 0.92, 1.12), P(17.6, 0.88, 1.12)], 0.026); rail([P(14.25, 0.5, 1.12), P(17.6, 0.46, 1.12)], 0.02); rail([P(17.6, 0, 1.12), P(17.6, 0.9, 1.12)], 0.03); rail([P(17.6, 0.88, 1.12), P(17.6, 0.88, 0.03)], 0.024);
nd.forEach(function (q) { m.bar2 = m.bar2 || { fine: true, t: paint(64, 128, function (x, w, h) { R(x, '#1b1b1d', 0, 0, w, h); R(x, '#3b4046', 6, 6, w - 12, h - 34); for (var n = 0; n < 7; n++) R(x, '#0e0e10', 6 + n * 8.6, 6, 2, h - 34); R(x, '#0e0e10', 6, 44, w - 12, 3); R(x, '#8d8a80', 52, 66, 4, 6); }) }; M.quad(m.bar2, P(q[0], 0.42, -0.2), P(q[1], 0.42, -0.2), P(q[1], 2.66, -0.2), P(q[0], 2.66, -0.2), { n: F.n }); M.quad(m.redD, P(q[0], 0.42, 0), P(q[0], 0.42, -0.2), P(q[0], 2.66, -0.2), P(q[0], 2.66, 0), { n: F.u }); M.quad(m.redD, P(q[1], 0.42, -0.2), P(q[1], 0.42, 0), P(q[1], 2.66, 0), P(q[1], 2.66, -0.2), { n: [1, 0, 0] }); M.quad(m.redD, P(q[0], 2.66, -0.2), P(q[1], 2.66, -0.2), P(q[1], 2.66, 0), P(q[0], 2.66, 0), { n: [0, -1, 0] }); K.slab(M, m.stepw, F, q[0] - 0.12, q[1] + 0.12, 0, 0.21, 0, 0.95, { snow: true }); K.slab(M, m.stepw, F, q[0] - 0.06, q[1] + 0.06, 0.21, 0.42, -0.2, 0.52); }); K.slab(M, m.blk, F, 0.1, 5.1, 3.2, 3.32, 0, 0.08);
K.wall(M, m.bw, F, 14.45, 22.4, 0, 4.1, [], { sub: 0.8 }); K.wall(M, m.redP, F, 14.45, 22.4, 4.1, GH, [], { sub: 0.8 });
var we = [[23.4, 25.6, 0.7, 2.9], [27.0, 29.0, 0.7, 2.9], [25.95, 26.75, 0.12, 2.6]]; K.wall(M, m.up, F, 22.4, W, 0, GH, we, { sub: 1 }); we.forEach(function (h) { K.window(M, F, h[0], h[1], h[2], h[3], { frame: m.blk, p: 0.3, depth: 0.2 }); }); K.slab(M, m.blk, F, 22.6, W - 0.2, 3.05, 3.5, 0, 0.09);
var UW = []; [5.35, 8.35, 11.0].forEach(function (y, k) { for (var s = 0.9; s < W - 1; s += 2.02) UW.push([s, s + 0.98, y, y + (k > 1 ? 1.35 : 1.75)]); });
K.wall(M, m.up, F, 0, W, GH, H, UW, { sub: 1.4 }); UW.forEach(function (h) { K.window(M, F, h[0], h[1], h[2], h[3], { sill: m.gst, lintel: m.gst, p: 0.42 }); }); K.slab(M, m.gst, F, -0.04, W + 0.04, H - 0.5, H - 0.28, 0, 0.14); K.slab(M, m.gst, F, -0.08, W + 0.08, H - 0.28, H, -0.2, 0.36, { snow: true });
K.wall(M, m.side, K.face(0, ZP + 7.7, 0, -1, 1, 0), 0, 7.7, 0, H - 0.2, [], { sub: 1.4 }); K.wall(M, m.side, K.face(-W, ZP, 0, 1, -1, 0), 0, 7.7, 0, H - 0.2, [], { sub: 1.8 }); OCC.push([-W, 0, 4.0, H, ZP + 0.05, ZP + 7.7]); OCC.push([-W, 0, 0, H, ZP + 0.6, ZP + 7.7]);
rail([P(14.02, 3.12, 0.12), P(14.02, 8, 0.12), P(14.02, H - 0.6, 0.12)], 0.055); // the downspout by the door
[[4.42, 0.7, 13.5], [7.72, 1.6, 12.6], [10.42, 1.6, 12.6]].forEach(function (q, k) {
var y = q[0], a = q[1], b = q[2], d = 1.12; m.grate = m.grate || { two: true, t: paint(64, 32, function (x, w, h) { x.clearRect(0, 0, w, h); for (var n = 0; n < 8; n++) R(x, '#1c1d1f', 0, n * 4, w, 2); for (n = 0; n < 4; n++) R(x, '#121315', n * 16, 0, 2, h); }) };
M.quad(m.grate, P(a, y, 0.02), P(b, y, 0.02), P(b, y, d), P(a, y, d), { n: [0, -1, 0], uv: [0, 0, (b - a) * 40, 40], sub: 2 }); K.slab(M, m.blk, F, a, b, y - 0.09, y + 0.02, d - 0.05, d, { sub: 2 });
[0.5, 0.95].forEach(function (h) { rail([P(a, y + h, 0.05), P(a, y + h, d), P(b, y + h, d), P(b, y + h, 0.05)], 0.017); }); for (var s = a; s < b + 0.01; s += 0.38) M.chain(m.blk, [P(s, y, d), P(s, y + 0.95, d)], [0.009, 0.009], 3, {});
for (s = a + 0.3; s < b; s += 2.35) { M.chain(m.blk, [P(s, y - 0.05, d - 0.06), P(s, y - 0.72, 0.02)], [0.022, 0.022], 4, {}); M.chain(m.blk, [P(s, y - 0.05, 0.02), P(s, y - 0.05, d)], [0.022, 0.022], 4, {}); }
if (k < 2) { var s0 = k ? 5.2 : 9.4, s1 = k ? 8.6 : 5.6, y1 = k ? 10.42 : 7.72; [0.35, 0.95].forEach(function (z) { M.chain(m.blk, [P(s0, y, z), P(s1, y1, z)], [0.04, 0.04], 4, {}); M.chain(m.blk, [P(s0, y + 0.85, z), P(s1, y1 + 0.85, z)], [0.014, 0.014], 3, {}); }); for (var n = 1; n < 12; n++) { var u = n / 12; M.quad(m.blk, P(s0 + (s1 - s0) * u - 0.1, y + (y1 - y) * u, 0.35), P(s0 + (s1 - s0) * u + 0.1, y + (y1 - y) * u, 0.35), P(s0 + (s1 - s0) * u + 0.1, y + (y1 - y) * u, 0.95), P(s0 + (s1 - s0) * u - 0.1, y + (y1 - y) * u, 0.95), { n: [0, -1, 0] }); } }
});
M.chain(m.blk, [P(5.4, 4.12, 1.22), P(8.6, 4.24, 1.22), P(11.4, 4.34, 1.22)], [0.045, 0.06, 0.1], 6, { cap: true, axis: [0, 1, 0] });
[[8.95, 3.98, 1.18, 8.2, 2.9, 1.02], [9.02, 3.98, 0.6, 8.86, 2.55, 0.5]].forEach(function (q) { M.chain(m.olive, [P(q[0], q[1] + 0.3, q[2]), P(q[3], q[4], q[5])], [0.03, 0.03], 4, {}); });
[5.9, 10.75, 15.8].forEach(function (s) { M.chain(m.pole, [P(s + 0.24, 4.62, 0.02), P(s + 0.24, 4.7, 0.2), P(s + 0.05, 4.66, 0.3), P(s, 4.45, 0.3)], [0.016, 0.016, 0.016, 0.03], 5, {}); M.lathe(m.pole, -s, ZP - 0.3, [[0.13, 4.18], [0.14, 4.3], [0.08, 4.42], [0.03, 4.48]], 9); M.lathe(LIT ? { t: E.solid('#fff4d8'), lit: true } : m.white, -s, ZP - 0.3, [[0.001, 4.13], [0.08, 4.14], [0.12, 4.19]], 9); if (LIT) { light([-s, 4.05, ZP - 0.5], [1, 0.9, 0.74], NT ? 1.5 : 0.8, 4.4, { no: true }); GLO.push([-s, 4.15, ZP - 0.34, 0.8, [255, 238, 205], NT ? 0.5 : 0.28]); } });
m.clap = { fine: 2, t: paint(32, 64, function (x, w, h) { R(x, '#cdd0c8', 0, 0, w, h); for (var q = 0; q < 8; q++) { R(x, '#9ea299', 0, q * 8, w, 1); R(x, '#dde0d8', 0, q * 8 + 1, w, 1); } }) }; m.grnT = K.flat('#4f7f74', 40);
K.flatQ(M, K.flat('#6f6b62', 260), 0, 5.9, ZP, 40, 0, { sub: 2 }); K.wall(M, m.side, K.face(5.9, 38, -1, 0, 0, -1), 0, 5.9, 0, 3.2, [], { sub: 2 });
(function () { var FH = K.face(13.1, ZP + 0.1, -1, 0, 0, -1), a = FH.at, w = 7.2, wh = [[1.0, 1.9, 3.7, 5.2], [3.1, 4.0, 3.7, 5.2], [5.2, 6.1, 3.7, 5.2], [0.8, 4.4, 0.8, 2.6], [5.1, 6.1, 0.05, 2.5]]; K.wall(M, m.clap, FH, 0, w, 0, 5.9, wh, { sub: 1 }); wh.forEach(function (h) { K.window(M, FH, h[0], h[1], h[2], h[3], { frame: m.grnT, p: 0.4 }); }); M.tri(m.clap, a(0, 5.9, 0), a(w, 5.9, 0), a(w / 2, 8.4, 0), FH.n, FH.n, FH.n, [0, 100], [288, 100], [144, 0]); [[0, w / 2], [w, w / 2]].forEach(function (q) { M.quad(m.pole, a(q[0] + (q[0] ? 0.15 : -0.15), 5.8, 0.25), a(q[1], 8.5, 0.25), a(q[1], 8.5, -12), a(q[0] + (q[0] ? 0.15 : -0.15), 5.8, -12), { n: [q[0] ? -0.57 : 0.57, 0.82, 0], sub: 3 }); M.chain(m.grnT, [a(q[0] + (q[0] ? 0.15 : -0.15), 5.76, 0.2), a(q[1], 8.46, 0.2)], [0.08, 0.08], 4, {}); }); K.slab(M, K.flat('#d8b42e', 40), FH, 0.5, 6.4, 2.75, 3.1, 0, 0.7, { snow: true }); K.wall(M, m.clap, K.face(5.9, ZP, 0, 1, -1, 0), 0, 14, 0, 5.9, [], { sub: 1.6 }); OCC.push([5.9, 13.1, 0, 6, ZP + 0.2, ZP + 14]); })();
var bk = [K.brick('#8a5a40', '#6d5444', 0.25), K.brick('#a58a68', '#8a765c', 0.16), K.brick('#5f3a34', '#4a302c', 0.28), K.brick('#93705a', '#75604f', 0.2), K.brick('#d0c3ae', '#c4b8a4', 0.08)];
[[14.1, 6.3, 9.4, 0, 3], [20.8, 7.0, 6.2, 3, 3], [28.1, 6.9, 10.7, 1, 3], [35.4, 7.6, 9.0, 4, 3], [51, 11, 9.4, 2, 4]].forEach(function (h, k) { K.house(M, K.face(h[0] + h[1], ZP, -1, 0, 0, -1), h[1] - 0.05, h[2], { mat: bk[h[3]], trim: m.gst, n: h[4], shop: k % 2 < 1 }); }); K.house(M, K.face(-48.6, ZP, -1, 0, 0, -1), 13.4, 12.7, { mat: bk[1], trim: m.gst, n: 5, shop: 1 });
[[-60, 12.6, 11.4, 1, 4], [-31, 8.5, 13.2, 0, 3], [-22.4, 7.7, 13.6, 3, 3], [-14.6, 7.6, 12.6, 1, 3], [-6.6, 6.7, 11.3, 2, 3], [0.8, 6.1, 12.4, 0, 3], [8.5, 5.3, 4.6, 3, 2], [14.2, 6, 8.9, 1, 3], [22.9, 23.8, 11.4, 2, 8], [51, 11, 10.5, 0, 4]].forEach(function (h, k) { if (h[2] < 5) { K.wall(M, bk[h[3]], K.face(h[0], 0, 1, 0, 0, 1), 0, h[1], 0, h[2], [], { sub: 2 }); return; } K.house(M, K.face(h[0], 0, 1, 0, 0, 1), h[1] - 0.05, h[2], { mat: bk[h[3]], trim: m.gst, n: h[4], shop: k % 3 < 2 }); });
K.tree(M, -8.45, 16.55, 8.6, 6); K.tree(M, 2.6, 16.5, 7.0, 21); K.tree(M, -21.6, 16.5, 7.0, 13); K.tree(M, 14.6, 16.5, 7.2, 5); K.tree(M, 27, 16.5, 7.2, 9); K.tree(M, 3.4, 2.4, 7, 17); K.tree(M, -18, 2.4, 6.8, 3); K.tree(M, 18, 2.4, 7.2, 41); K.tree(M, -29, 2.4, 7, 33);
K.lamp(M, -25.0, 16.1, -1, GLO); K.lamp(M, 9.6, 16.1, -1, GLO); K.lamp(M, -2.4, 2.85, 1, GLO); K.lamp(M, 26, 2.85, 1, GLO); K.lamp(M, -33.6, 2.85, 1, GLO); if (LIT) [[-25.0, 14.2], [9.6, 14.2], [-2.4, 4.8], [26, 4.8], [-33.6, 4.8]].forEach(function (q) { light([q[0], 7.7, q[1]], [1, 0.84, 0.6], NT ? 1.7 : 0.8, 13, {}); });
[[-19.6, 14.6, 1, '#3a3f47'], [0.9, 14.65, 1, '#b9b7ae'], [6.6, 14.62, 1, '#5e2a26'], [-26.5, 14.65, 1, '#6e767c'], [20, 14.62, 1, '#2f4a44'], [-22.5, 4.35, -1, '#2b2f36'], [9.4, 4.35, -1, '#a7a9a8'], [15.4, 4.38, -1, '#30405a'], [-30.0, 4.36, -1, '#7a6c58']].forEach(function (c) { K.park(M, OCC, c[0], c[1], c[2], c[3]); });
var AMB;
if (NT) AMB = { c: [0.2, 0.21, 0.3], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
else if (DK) { AMB = { c: [0.38, 0.35, 0.46], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] }; light([-4000, 900, 1800], [1, 0.62, 0.44], 0.42, 1e6, {}); }
else if (env.gray) { AMB = { c: [0.62, 0.65, 0.71], up: [-0.1, -0.1, -0.1], dn: [0.08, 0.08, 0.09] }; light([-1800, 2600, 3400], [1, 0.96, 0.9], 0.3, 1e6, {}); light([600, 1500, -3400], [0.9, 0.95, 1], 0.16, 1e6, { no: true }); }
else { AMB = { c: [0.56, 0.6, 0.67], up: [-0.06, -0.06, -0.06], dn: [0.04, 0.04, 0.04] }; light([-1700, 3900, 2900], [1, 0.93, 0.78], 0.72, 1e6, {}); light([900, 1400, -3400], [1, 0.95, 0.86], 0.24, 1e6, { no: true }); }   // it faces north: the sunny side across the street throws a little light back
if (LIT) { var lk = NT ? 1 : 0.6; [-7.2, -10.7].forEach(function (x) { light([x, 1.75, ZP - 0.75], [0.9, 0.95, 0.72], 0.62 * lk, 2.8, { no: true }); light([x + 0.7, 1.7, ZP - 0.4], [0.25, 1, 0.55], 0.5 * lk, 1.5, { no: true }); }); light([-11.4, 1.95, ZP - 0.5], [1, 0.22, 0.2], 0.4 * lk, 1.2, { no: true }); light([-13.2, 2.4, ZP - 0.25], [1, 0.84, 0.6], 0.95 * lk, 2.2, { no: true }); GLO.push([-13.2, 2.62, ZP - 0.1, 0.3, [255, 225, 170], 0.35]); }
M.bake(LI, AMB, OCC); M.append(IM);
var day = LIT ? 0 : 1, GW = { mode: 1, a: 1, t: paint(64, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); if (day) { g.addColorStop(0, 'rgba(150,170,184,0.5)'); g.addColorStop(0.45, 'rgba(96,104,108,0.42)'); g.addColorStop(1, 'rgba(38,42,46,0.46)'); } else { g.addColorStop(0, 'rgba(120,150,170,0.08)'); g.addColorStop(1, 'rgba(30,34,40,0.1)'); } x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(232,240,244,' + (day ? 0.16 : 0.05) + ')'; x.beginPath(); x.moveTo(14, 0); x.lineTo(30, 0); x.lineTo(12, h); x.lineTo(0, h); x.lineTo(0, 40); x.fill(); }) };
WIN.forEach(function (q, k) { [[q[0], MIDS[k]], [MIDS[k], q[1]]].forEach(function (p) { G.quad(GW, P(p[0], SL, -0.1), P(p[1], SL, -0.1), P(p[1], WT, -0.1), P(p[0], WT, -0.1), { n: F.n }); }); }); G.quad({ mode: 1, a: 1, t: paint(32, 64, function (x, w, h) { x.fillStyle = 'rgba(14,16,20,' + (day ? 0.66 : 0.42) + ')'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(170,190,202,' + (day ? 0.26 : 0.08) + ')'; x.fillRect(0, 0, w, 20); x.fillRect(5, 20, 4, 40); }) }, P(12.74, dY + 0.2, DD), P(13.66, dY + 0.2, DD), P(13.66, 2.56, DD), P(12.74, 2.56, DD), { n: F.n });
G.bake(LI, { c: [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
var N = A.people, WM = env.cold ? 'w' : 'c';
N.push({ id: 'puerta', name: L('la entrada de coyotes', 'the door to coyotes'), thing: true, shrine: true, x: -13.2, z: ZP + 0.3, y0: dY, hh: 2.1, hw: 0.5, face: -1.5708, go: true });
A.friend({ x: -15.6, z: 18.0, face: -1.2, y0: 0, view: [-13.4, 15.9, 1.5, -15.7, 18.1, 1.25, 205] });
if (!env.late) A.civ([[-3.2, 17.4, 2.9, 5, 'chat'], [-4.0, 17.25, 0.1, 16, 'chat'], [-18.4, 18.1, 0.9, 12, env.cold ? 'pockets' : 'phone']]);
var PS = K.passers(N, WM, env.late); PS.add({ ax: 'x', x: 26, z: 17.35, dir: -1, len: 56, at: -14, every: 86, look: 4 }); PS.add({ ax: 'x', x: -32, z: 17.1, dir: 1, len: 60, at: -52, every: 101, look: 18 }); PS.add({ ax: 'x', x: -30, z: 1.6, dir: 1, len: 60, at: -20, every: 90, look: 9 });
N.forEach(function (p) { if (p.y0 || p.thing || p.walks) return; K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var TR = K.traffic(LI, AMB);
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, roadY: K.ROAD, dz: 5.5, mover: TR.mover, clear: TR.clear, run: function (D, t, late) { PS.run(t, late); }, hides: function () { return false; },
shots: [
{ n: L('de frente', 'the front'), cam: [-7.2, 2.4, 1.75, -9.9, 19, 2.95, 322], who: ['puerta'] },
{ n: L('la entrada', 'the entrance'), cam: [-15.0, 15.0, 1.62, -11.75, 19, 1.95, 214], who: ['puerta'], spot: 'puerta', enter: true },
{ n: L('los toldos', 'the awnings'), cam: [-13.6, 16.4, 1.62, -8.2, 19, 2.35, 196] },
{ n: L('por la 18', 'down 18th'), cam: [-19.6, 16.75, 1.7, -8.4, 18.2, 2.8, 226] }
],
info: { spawn: [-6, 4, 0], x0: -62, x1: 62, spots: {}, looks: [], into: { id: 'coyin', spot: '', label: L('entrar a coyotes', 'go into coyotes') } }
};
};
})();
(function () {
if (window.__vicAnti) return;
window.__vicAnti = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, pk = K.pk, r = K.rng(952), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, OPEN = !LIT, i;   // a daytime cafe: dark inside by dusk, the lanterns stay on
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
function inside(c, k) { return { t: c, lit: true, c: [k, k * 0.95, k * 0.88] }; }
var wk = OPEN ? 0.72 : (NT ? 0.26 : 0.34);   // how bright the room is
m.wb = { t: paint(256, 128, function (x, w, h) {   // painted brick: the joints barely show, the paint is worn a little here and there
R(x, '#d8d4c9', 0, 0, w, h); for (var j = 0; j < 32; j++) for (var q = -1; q < 28; q++) { var bx = q * 9.142 + (j % 2) * 4.5; R(x, sh('#e6e2d8', 0.975 + r() * 0.05), bx, j * 4, 8, 3); if (r() < 0.012) R(x, pk(r, ['#c9b8a2', '#cfcabd', '#c4beb0']), bx + r() * 4, j * 4, 2 + r() * 3, 2); }
for (q = 0; q < 26; q++) { x.globalAlpha = 0.05; R(x, '#4a4438', r() * w, r() * h, 1 + r() * 2, 10 + r() * 34); }
for (q = 0; q < 46; q++) { x.globalAlpha = 0.05 + r() * 0.06; R(x, pk(r, ['#8d8370', '#9b8f7c', '#7d786c']), Math.floor(r() * 28) * 9.142, Math.floor(r() * 32) * 4, 9 + (r() < 0.3 ? 9 : 0), 4); } x.globalAlpha = 1;
}) }; m.trim = K.stone('#e2ddd1', false);
m.blk = { t: paint(64, 64, function (x, w, h) { R(x, '#24262a', 0, 0, w, h); speck(x, w, h, '#24262a', 90, r, 0.8, 1.3, 5); for (var q = 0; q < 9; q++) { x.globalAlpha = 0.25; R(x, '#4a4d52', r() * w, r() * h, 1, 5 + r() * 16); } x.globalAlpha = 1; }) };
m.blkD = K.flat('#17181b', 50); m.navy = K.flat('#1f3a78', 50); m.navyD = K.flat('#182d5e', 50); m.rdoor = K.flat('#8a2f29', 90); m.gas = K.flat('#8e9396', 90); m.step = K.flat('#b9ae98', 140);
m.cedar = { t: paint(32, 32, function (x, w, h) { R(x, '#8a5434', 0, 0, w, h); for (var q = 0; q < 5; q++) { R(x, sh('#8a5434', 0.8 + r() * 0.4), q * 6.4, 0, 6, h); R(x, '#53301d', q * 6.4, 0, 1, h); } R(x, '#a06a44', 0, 0, w, 4); R(x, '#53301d', 0, 4, w, 1); }) };
m.warm = { t: E.solid('#ffdf9c'), lit: LIT }; if (!LIT) m.warm = K.flat('#cdbb8c', 10);
m.panel = { t: paint(64, 64, function (x, w, h) { R(x, '#24262a', 0, 0, w, h); speck(x, w, h, '#24262a', 70, r, 0.85, 1.25, 4); R(x, '#3b3e43', 6, 6, w - 12, 2); R(x, '#3b3e43', 6, 6, 2, h - 12); R(x, '#121316', 6, h - 8, w - 12, 2); R(x, '#121316', w - 8, 6, 2, h - 12); }) };
var BX0 = -12.3, BX1 = -3.3, ZC = 3.3, ZN = 15.7;
K.road(M, -46, 60, ZC, ZN); K.road(M, BX0, BX1, -48, ZC); K.road(M, BX0, BX1, ZN, 40, 3);
K.pave(M, 0, 60, 0, ZC); K.pave(M, BX1, 0, -48, ZC); K.pave(M, 0, 1.7, -1.7, 0); K.pave(M, -15.6, BX0, -48, ZC, 1.4); K.pave(M, -46, -15.6, 0, ZC, 2); K.pave(M, BX1, 60, ZN, 19, 1.8); K.pave(M, -46, BX0, ZN, 19, 2);
K.curb(M, 'z+', BX1, 60, ZC); K.curb(M, 'x-', -48, ZC, BX1); K.curb(M, 'x+', -48, ZC, BX0); K.curb(M, 'z+', -46, BX0, ZC); K.curb(M, 'z-', BX1, 60, ZN); K.curb(M, 'z-', -46, BX0, ZN);
[[-46, -15.5], [0.6, 60]].forEach(function (q) { for (var a = q[0]; a < q[1]; a += 5) K.flatQ(M, m.line, a, Math.min(q[1], a + 5), 9.38, 9.68, K.ROAD + 0.005, { sub: 2.5 }); });
K.cross(M, 'x', BX0 + 0.4, BX1, 0.4, 2.9); K.cross(M, 'z', ZC + 0.5, ZN - 0.3, -3.0, -0.6); K.cross(M, 'z', ZC + 0.5, ZN - 0.3, -15.0, -12.7);
m.ramp = K.flat('#8a4f45', 120); K.flatQ(M, m.ramp, -2.9, -1.0, 2.35, 3.1, 0.008, {}); K.flatQ(M, m.ramp, -3.1, -2.4, 0.6, 2.2, 0.008, {});   // the red pads at the corner
K.bank(M, 1.2, 27, ZC + 0.32, 'x', 11); K.bank(M, -28, -3.6, BX1 - 0.35, 'z', 14); K.bank(M, 1, 30, ZN - 0.35, 'x', 6);
K.drift(M, 4.2, 9.4, 2.2, 3.15); K.drift(M, 10, 21, 2.2, 3.15); K.drift(M, 7, 12.4, 0.05, 0.8); if (env.snow) M.quad(m.snow, [-2.3, 0.012, -2.4], [-2.3, 0.012, -17], [-3.15, 0.012, -17], [-3.15, 0.012, -2.4], { n: [0, 1, 0], sub: 0.9 });
var FR = K.face(0, 0, 1, 0, 0, 1), BS = K.face(0, 0, 0, -1, -1, 0), W = 6.5, D = 16, NO = 1.6, LEG = 0.85, GY = 3.05, TOP = 8.75;
var w1 = [1.98, 2.96, 0.98, 2.78], w2 = [3.36, 4.34, 0.98, 2.78], rd = [4.86, 5.78, 0.06, 2.78], uw = [4.75, 5.55, 4.85, 6.65];
K.wall(M, m.wb, FR, NO, W, 0, GY, [w1, w2, rd], { sub: 0.6 }); K.wall(M, m.wb, FR, 0, W, GY, TOP, [uw], { sub: 0.8 });
var sideH = [[2.35, 3.1, 4.75, 6.55], [4.0, 4.75, 4.75, 6.55], [11.0, 11.75, 4.75, 6.55], [13.6, 14.35, 4.75, 6.55], [7.6, 8.55, 0.95, 2.9]];
K.wall(M, m.wb, BS, NO, D, 0, GY, sideH, { sub: 0.7 }); K.wall(M, m.wb, BS, 0, D, GY, TOP, sideH, { sub: 0.8 });
OCC.push([0.05, W, GY, TOP, -D, -0.05], [NO + 0.05, W, 0, GY, -D, -5.3], [0.05, W, 0, GY, -D, -5.3], [0.05, 1.2, 0, GY, -5.3, -NO - 0.1]);
[uw].forEach(function (q) { K.window(M, FR, q[0], q[1], q[2], q[3], { frame: m.blk, sill: m.blk, p: 0.35 }); K.slab(M, m.blk, FR, q[0] - 0.07, q[0], q[2], q[3] + 0.09, 0, 0.05); K.slab(M, m.blk, FR, q[1], q[1] + 0.07, q[2], q[3] + 0.09, 0, 0.05); K.slab(M, m.blk, FR, q[0], q[1], q[3], q[3] + 0.09, 0, 0.05); });
sideH.forEach(function (q, k) { K.window(M, BS, q[0], q[1], q[2], q[3], { frame: m.blk, sill: m.blk, p: k - 1 ? (k > 3 ? 0 : 0.3) : 1 }); K.slab(M, m.blk, BS, q[0] - 0.07, q[0], q[2], q[3] + 0.09, 0, 0.05); K.slab(M, m.blk, BS, q[1], q[1] + 0.07, q[2], q[3] + 0.09, 0, 0.05); K.slab(M, m.blk, BS, q[0], q[1], q[3], q[3] + 0.09, 0, 0.05); });
[[FR, W], [BS, D]].forEach(function (q, k) {
function band(mt, y0, y1, d, o) { K.slab(M, mt, q[0], k ? 0 : -d, q[1], y0, y1, -0.02, d, o || {}); if (k) K.slab(M, mt, q[0], -d, 0, y0, y1, 0, d, o || {}); }
band(m.trim, 3.6, 3.82, 0.1, { snow: true }); band(m.blk, 7.06, 7.2, 0.07); band(m.blk, 7.62, 7.78, 0.08); band(m.blk, 7.78, 7.98, 0.17); band(m.blk, 7.98, 8.14, 0.32, { snow: true }); band(m.blk, TOP - 0.1, TOP + 0.05, 0.08, { snow: true });
});
m.foot = { mode: 1, a: 0.4, lit: true, t: paint(64, 32, function (x, w, h) { for (var q = 0; q < w; q++) { var a = 5 + r() * 15; x.globalAlpha = 0.6; R(x, '#6d675c', q, h - a, 1, a); } x.globalAlpha = 1; }) };
M.quad(m.foot, FR.at(NO, 0, 0.008), FR.at(W, 0, 0.008), FR.at(W, 0.42, 0.008), FR.at(NO, 0.42, 0.008), { n: FR.n, uv: [0, 0, 300, 32] }); M.quad(m.foot, BS.at(NO, 0, 0.008), BS.at(D, 0, 0.008), BS.at(D, 0.42, 0.008), BS.at(NO, 0.42, 0.008), { n: BS.n, uv: [0, 0, 800, 32] });
function fc(F, a, b) { var p = F.at(a[0], 0, a[1]), q = F.at(b[0], 0, b[1]), l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l, nx = -uz, nz = ux; if (nx * F.n[0] + nz * F.n[2] < 0) { nx = -nx; nz = -nz; } var f = K.face(p[0], p[2], ux, uz, nx, nz); f.len = l; return f; }
function bay(F, a, b, cut, dp, y0, y1, lit) {
var P = [[a, 0], [a + cut, dp], [b - cut, dp], [b, 0]], k;
for (k = 0; k < 3; k++) {
var f = fc(F, P[k], P[k + 1]), l = f.len, sy = y0 + 0.95, ty = Math.min(y1 - 0.5, 6.75), wh = k % 2 ? [[0.13, l / 2 - 0.05, sy, ty], [l / 2 + 0.05, l - 0.13, sy, ty]] : [[0.15, l - 0.15, sy, ty]];
K.wall(M, m.blk, f, 0, l, y0, y1, wh, { sub: 0.8 }); wh.forEach(function (q, n) { K.window(M, f, q[0], q[1], q[2], q[3], { frame: m.blkD, reveal: m.blk, p: k - 1 ? 0.1 : (n - lit ? 0 : 1), depth: 0.07 }); });
[[0.12, y0 + 0.16, y0 + 0.78]].concat(y1 > 8 ? [[0.12, 7.06, 7.6], [0.12, 8.2, y1 - 0.14]] : []).forEach(function (q) { var n = k % 2 ? 2 : 1, j; for (j = 0; j < n; j++) { var s0 = 0.1 + j * (l - 0.1) / n, s1 = (j + 1) * (l - 0.1) / n; M.quad(m.panel, f.at(s0, q[1], 0.012), f.at(s1, q[1], 0.012), f.at(s1, q[2], 0.012), f.at(s0, q[2], 0.012), { n: f.n, sub: 1 }); } });
K.slab(M, m.blk, f, -0.03, l + 0.03, y0, y0 + 0.11, 0, 0.06); K.slab(M, m.blk, f, -0.02, l + 0.02, sy - 0.1, sy, 0, 0.07, { snow: true }); K.slab(M, m.blk, f, -0.02, l + 0.02, ty + 0.05, ty + 0.13, 0, 0.05);
if (y1 > 8) { K.slab(M, m.blk, f, -0.03, l + 0.03, 7.66, 7.86, 0, 0.09); K.slab(M, m.blk, f, -0.06, l + 0.06, 7.86, 8.08, 0, 0.2, { snow: true }); for (var t = 0.08; t < l - 0.08; t += 0.17) K.slab(M, m.blkD, f, t, t + 0.08, 7.56, 7.67, 0, 0.07); }
K.slab(M, m.blk, f, -0.03, l + 0.03, y1 - 0.09, y1 + 0.06, -0.1, 0.09, { snow: true });
}
M.quad(m.blkD, F.at(P[0][0], y0, 0), F.at(P[3][0], y0, 0), F.at(P[2][0], y0, dp), F.at(P[1][0], y0, dp), { n: [0, -1, 0], sub: 0.8 }); M.quad(m.blkD, F.at(P[0][0], y1, 0), F.at(P[3][0], y1, 0), F.at(P[2][0], y1, dp), F.at(P[1][0], y1, dp), { n: [0, 1, 0], sub: 0.8 });
}
bay(FR, 0.62, 3.42, 0.55, 0.72, 3.92, 8.86, 1); bay(BS, 6.2, 8.9, 0.5, 0.7, 3.5, 7.06, 5);
OCC.push([1.1, 2.95, 3.92, 8.8, 0, 0.66], [-0.62, 0, 3.5, 7.0, -8.4, -6.7]);
var CL = K.face(0, -NO, 1, 0, 0, 1), CR = K.face(NO, 0, 0, -1, -1, 0), cw = NO - LEG, q7 = 0.70711, dF = K.face(cw, -NO, q7, q7, -q7, q7), dl = LEG / q7;
K.wall(M, m.wb, CL, 0, cw, 0, GY, [], { sub: 0.4 }); K.wall(M, m.wb, CR, 0, cw, 0, GY, [], { sub: 0.4 });
M.quad(m.blkD, [0, GY, -NO], [NO, GY, -NO], [NO, GY, 0], [0, GY, 0], { n: [0, -1, 0], sub: 0.4 });
M.tri(m.step, [0, 0.07, -NO], [NO, 0.07, 0], [cw, 0.07, -NO], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0], [30, 30], [30, 0]); M.tri(m.step, [NO, 0.07, 0], [cw, 0.07, -NO], [NO, 0.07, -cw], [0, 1, 0], [0, 1, 0], [0, 1, 0], [30, 30], [30, 0], [31, 8]); M.quad(m.step, [0, 0, -NO], [NO, 0, 0], [NO, 0.07, 0], [0, 0.07, -NO], { n: [-q7, 0, q7] });
K.slab(M, m.blk, dF, 0, 0.12, 0.07, GY, -0.12, 0.03); K.slab(M, m.blk, dF, dl - 0.12, dl, 0.07, GY, -0.12, 0.03); K.slab(M, m.blk, dF, 0, dl, 2.24, 2.36, -0.12, 0.03); K.slab(M, m.blk, dF, 0, dl, GY - 0.12, GY, -0.12, 0.03);
function room(w, h, f) { return paint(w, h, function (x) { R(x, '#6d4a2c', 0, 0, w, h); R(x, '#a9794a', 0, 0, w, h * 0.2); R(x, '#54371f', 0, h * 0.34, w, 2); R(x, '#54371f', 0, h * 0.48, w, 2); for (var q = 0; q < w / 5; q++) { R(x, pk(r, ['#e9dcc0', '#c4483a', '#d8a548', '#4f7a6a', '#2f241c']), q * 5 + 1, h * 0.34 - 5 - r() * 3, 3, 6); R(x, pk(r, ['#e9dcc0', '#8a4a2c', '#d8a548']), q * 5 + 1, h * 0.48 - 5, 3, 5); } R(x, '#3a2414', 0, h * 0.62, w, 3); for (q = 0; q < w; q += 5) { R(x, '#a87443', q, h * 0.64, 4, h * 0.24); R(x, '#5a3a20', q + 4, h * 0.64, 1, h * 0.24); } R(x, '#3d2a1c', 0, h * 0.88, w, h * 0.12); if (f) f(x, w, h); }); }
var gd = room(64, 128, function (x, w, h) {
if (OPEN) { x.globalAlpha = 0.42; R(x, '#8fa3b4', 0, 0, w, h); x.globalAlpha = 0.5; R(x, '#cfdce6', 0, 0, w, 30); x.globalAlpha = 1; }
x.strokeStyle = LIT ? '#c9a95e' : '#e2cf8e'; x.lineWidth = 1.5; x.beginPath(); [[[2, 4], [62, 34]], [[62, 4], [2, 34]], [[32, 0], [2, 20]], [[32, 0], [62, 20]], [[2, 34], [32, 60]], [[62, 34], [32, 60]], [[32, 48], [2, 78]], [[32, 48], [62, 78]], [[2, 58], [62, 100]], [[62, 58], [2, 100]], [[2, 96], [32, 124]], [[62, 96], [32, 124]], [[0, 118], [64, 118]], [[14, 0], [14, 24]], [[50, 0], [50, 24]]].forEach(function (q) { x.moveTo(q[0][0], q[0][1]); x.lineTo(q[1][0], q[1][1]); }); x.stroke();
R(x, '#c8372f', 15, 18, 34, 20); R(x, '#e9e4d8', 15, 18, 34, 5); x.fillStyle = '#2a211c'; x.beginPath(); x.arc(32, 18, 5, 0, 7); x.fill(); R(x, '#e9d8c8', 19, 28, 26, 2); R(x, '#e9d8c8', 22, 33, 20, 2);
});
var a0 = 0.12, a1 = dl - 0.12; K.slab(M, m.navy, dF, a0, a1, 0.09, 2.24, -0.13, -0.07, { sub: 0.4 }); function dq(mt, s0, s1, y0, y1, d) { M.quad(mt, dF.at(s0, y0, d), dF.at(s1, y0, d), dF.at(s1, y1, d), dF.at(s0, y1, d), { n: dF.n }); }
dq(m.navyD, a0 + 0.13, a1 - 0.13, 0.4, 2.1, -0.066); dq(inside(gd, OPEN ? 0.8 : wk + 0.2), a0 + 0.17, a1 - 0.17, 0.44, 2.06, -0.062); dq(inside(room(64, 32), OPEN ? 0.55 : wk + 0.1), a0, a1, 2.36, GY - 0.12, -0.08);
[1.02, 1.17].forEach(function (y) { var p = dF.at(a1 - 0.07, y, -0.06), q = dF.at(a1 - 0.07, y, -0.01); M.chain(m.gas, [p, q], [0.028, 0.034], 7, { cap: true }); });
function lantern(F, s, y) { [[s - 0.09, s - 0.068, y, y + 0.42], [s + 0.068, s + 0.09, y, y + 0.42], [s - 0.09, s + 0.09, y, y + 0.022], [s - 0.09, s + 0.09, y + 0.39, y + 0.42]].forEach(function (q) { K.slab(M, m.blkD, F, q[0], q[1], q[2], q[3], 0.02, 0.15); }); K.slab(M, m.blkD, F, s - 0.04, s + 0.04, y + 0.3, y + 0.46, 0, 0.09); K.slab(M, m.warm, F, s - 0.035, s + 0.035, y + 0.05, y + 0.31, 0.05, 0.11); if (LIT) { var p = F.at(s, y + 0.2, 0.14); GLO.push([p[0], p[1], p[2], 0.42, [255, 196, 112], 0.5]); } }
lantern(CL, cw * 0.5, 1.95); lantern(CR, cw * 0.5, 1.95);
var PF = { A: ['.1.', '1.1', '111', '1.1', '1.1'], N: ['1..1', '11.1', '1.11', '1..1', '1..1'], T: ['111', '.1.', '.1.', '.1.', '.1.'], I: ['1', '1', '1', '1', '1'], C: ['.11', '1..', '1..', '1..', '.11'], O: ['.11.', '1..1', '1..1', '1..1', '.11.'], Q: ['.11.', '1..1', '1..1', '1.1.', '.1.1'], U: ['1.1', '1.1', '1.1', '1.1', '111'], S: ['111', '1..', '111', '..1', '111'], F: ['111', '1..', '11.', '1..', '1..'], E: ['111', '1..', '11.', '1..', '111'], 9: ['111', '1.1', '111', '..1', '111'], 5: ['111', '1..', '111', '..1', '111'], 2: ['111', '..1', '111', '1..', '111'], ' ': ['..', '..', '..', '..', '..'] };
function wide(word) { var w = -1; word.split('').forEach(function (c) { w += PF[c][0].length + 1; }); return w; }
function pix(x, word, a, y, col, k) { word.split('').forEach(function (c) { PF[c].forEach(function (row, q) { for (var e = 0; e < row.length; e++) if (row.charAt(e).indexOf('1') > -1) R(x, col, a + e * k, y + q * k, k, k); }); a += (PF[c][0].length + 1) * k; }); }
m.num = { two: true, t: paint(32, 128, function (x) { ['9', '5', '2'].forEach(function (c, k) { pix(x, c, 7, 10 + k * 40, '#1b1c1f', 6); }); }) }; M.quad(m.num, CL.at(cw * 0.5 - 0.09, 1.08, 0.012), CL.at(cw * 0.5 + 0.09, 1.08, 0.012), CL.at(cw * 0.5 + 0.09, 1.82, 0.012), CL.at(cw * 0.5 - 0.09, 1.82, 0.012), { n: CL.n });
var NM = 'ANTICONQUISTA', INK = LIT ? '#a9a69e' : '#f2efe6';
m.name = { two: true, mode: 1, fine: true, bias: 0.002, t: paint(256, 512, function (x, w, h) {
x.clearRect(0, 0, w, h);
function word(t, cx, cy, turn, kx, ky) { x.save(); x.translate(cx, cy); x.rotate(turn); var a = -wide(t) * kx / 2; x.fillStyle = INK; t.split('').forEach(function (c) { PF[c].forEach(function (row, q) { for (var e = 0; e < row.length; e++) if (row.charAt(e).indexOf('1') > -1) x.fillRect(a + e * kx, (q - 2.5) * ky, kx + 0.3, ky + 0.3); }); a += (PF[c][0].length + 1) * kx; }); x.restore(); }
function star(cx, cy) { x.fillStyle = INK; x.beginPath(); for (var e = 0; e < 10; e++) { var rr = e % 2 ? 3 : 7.5, an = e * 0.6283 - 1.5708; x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.fill(); }
[17, h - 17].forEach(function (y) { word(NM, 109, y, 0, 3.24, 4.4); star(200, y); word('CAFE', 231, y, 0, 3.0, 4.4); x.fillStyle = '#c8372f'; x.fillRect(4, y - 12, 20, 24); });
word(NM, 14, h * 0.73, -1.5708, 4.0, 4.2); word('CAFE', 14, h * 0.27, -1.5708, 4.0, 4.2);
word(NM, w - 14, h * 0.28, 1.5708, 4.0, 4.2); word('CAFE', w - 14, h * 0.74, 1.5708, 4.0, 4.2);
}) };
var gl = paint(64, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#aebfce'); g.addColorStop(0.45, '#6f8295'); g.addColorStop(1, '#39434c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 0.5; x.fillStyle = '#dbe6ee'; x.beginPath(); x.moveTo(10, 0); x.lineTo(24, 0); x.lineTo(8, 64); x.lineTo(-6, 64); x.fill(); x.beginPath(); x.moveTo(40, 0); x.lineTo(45, 0); x.lineTo(29, 64); x.lineTo(24, 64); x.fill(); });
m.glass = { t: gl, mode: 1, a: LIT ? 0.1 : 0.2 };
[w1, w2].forEach(function (q, n) {
var a = q[0], b = q[1], c = q[2], d = q[3], my = (c + d) / 2; function P(s, y, z) { return FR.at(s, y, z); }
K.slab(M, m.blk, FR, a - 0.09, a + 0.05, c, d + 0.1, -0.16, 0.04); K.slab(M, m.blk, FR, b - 0.05, b + 0.09, c, d + 0.1, -0.16, 0.04); K.slab(M, m.blk, FR, a, b, d - 0.05, d + 0.1, -0.16, 0.04); K.slab(M, m.blk, FR, a, b, c, c + 0.07, -0.16, 0.0); K.slab(M, m.blk, FR, a, b, my - 0.035, my + 0.035, -0.1, -0.02); K.slab(M, m.blk, FR, a - 0.14, b + 0.14, c - 0.16, c, -0.05, 0.11, { snow: true });
G.quad(m.glass, P(a + 0.05, c + 0.07, -0.06), P(b - 0.05, c + 0.07, -0.06), P(b - 0.05, d - 0.05, -0.06), P(a + 0.05, d - 0.05, -0.06), { n: FR.n, sub: 1 });
M.quad(m.name, P(a + 0.06, c + 0.08, -0.014), P(b - 0.06, c + 0.08, -0.014), P(b - 0.06, d - 0.06, -0.014), P(a + 0.06, d - 0.06, -0.014), { n: FR.n, sub: 1 });
});
K.slab(M, m.rdoor, FR, rd[0], rd[1], 0.06, 2.14, -0.2, -0.12, { sub: 0.5 }); [[0.24, 1.0], [1.14, 1.96]].forEach(function (q) { K.slab(M, m.rdoor, FR, rd[0] + 0.13, rd[1] - 0.13, q[0], q[1], -0.12, -0.1); }); K.slab(M, m.blkD, FR, rd[0], rd[1], 2.14, rd[3], -0.2, -0.13); [[rd[0] - 0.08, rd[0]], [rd[1], rd[1] + 0.08]].forEach(function (q) { K.slab(M, m.blk, FR, q[0], q[1], 0, rd[3] + 0.08, -0.2, 0.03); }); K.slab(M, m.blk, FR, rd[0], rd[1], rd[3], rd[3] + 0.08, -0.2, 0.03); K.slab(M, m.step, FR, rd[0], rd[1], 0, 0.06, -0.2, 0.04); M.chain(m.gas, [FR.at(rd[1] - 0.1, 1.05, -0.12), FR.at(rd[1] - 0.1, 1.05, -0.06)], [0.03, 0.035], 7, { cap: true });
function tall(F, s, y) { K.slab(M, m.blkD, F, s - 0.055, s + 0.055, y, y + 0.36, 0, 0.1); K.slab(M, m.warm, F, s - 0.025, s + 0.025, y + 0.05, y + 0.31, 0.1, 0.106); if (LIT) { var p = F.at(s, y + 0.18, 0.16); GLO.push([p[0], p[1], p[2], 0.34, [255, 196, 112], 0.4]); } }
tall(FR, 3.16, 3.14); tall(FR, 4.6, 3.14); tall(BS, 5.2, 2.95); tall(BS, 9.3, 2.95); M.chain(m.blkD, [FR.at(1.5, 3.38, 0), FR.at(1.5, 3.36, 0.09), FR.at(1.5, 3.3, 0.19)], [0.05, 0.07, 0.075], 7, { cap: true, axis: [1, 0, 0] });
K.slab(M, m.blkD, BS, 2.15, 2.5, 0.12, 0.56, 0, 0.05); K.slab(M, m.blkD, BS, 3.35, 3.55, 7.28, 7.5, 0, 0.02);
M.chain(K.flat('#bdb8ac', 20), [BS.at(8.0, 3.62, 0.03), BS.at(3.0, 3.9, 0.03), BS.at(1.3, 4.05, 0.03), BS.at(0.75, 4.35, 0.03), BS.at(0.85, 4.75, 0.03), BS.at(0.72, 4.95, 0.03)], [0.011, 0.011, 0.011, 0.011, 0.011, 0.011], 4, {});
M.chain(m.gas, [[2.42, 0.05, 0.14], [2.42, 0.6, 0.14], [2.42, 0.64, 0.13], [4.1, 0.64, 0.13]], [0.032, 0.032, 0.032, 0.032], 6, {}); [3.12, 3.5, 3.88].forEach(function (s) { M.chain(m.gas, [[s, 0.64, 0.13], [s + 0.02, 0.76, 0.14], [s + 0.1, 0.79, 0.15], [s + 0.11, 0.55, 0.16]], [0.024, 0.024, 0.024, 0.024], 6, {}); M.box(m.gas, s + 0.0, s + 0.22, 0.32, 0.56, 0.06, 0.24, {}); M.chain(m.white, [[s + 0.11, 0.47, 0.235], [s + 0.11, 0.47, 0.25]], [0.05, 0.05], 8, { cap: true, axis: [1, 0, 0] }); });
var back = inside(room(256, 128), wk), wl = inside(K.flat('#8f6d47', 120).t, wk * 0.62), fl = inside(K.flat('#80583a', 160).t, wk * 0.6), wd = inside(K.flat('#8a5a34', 60).t, wk), dk = inside(K.flat('#2a1d16', 30).t, wk), cu = inside(K.flat('#efe8d8', 10).t, wk * 1.15);
M.quad(back, [NO + 0.1, 0.07, -5.0], [W - 0.1, 0.07, -5.0], [W - 0.1, 3.0, -5.0], [NO + 0.1, 3.0, -5.0], { n: [0, 0, 1], sub: 1 }); M.quad(wl, [NO + 0.1, 0.07, -0.16], [NO + 0.1, 0.07, -5], [NO + 0.1, 3.0, -5], [NO + 0.1, 3.0, -0.16], { n: [1, 0, 0], sub: 1 }); M.quad(wl, [W - 0.1, 0.07, -5], [W - 0.1, 0.07, -0.16], [W - 0.1, 3.0, -0.16], [W - 0.1, 3.0, -5], { n: [-1, 0, 0], sub: 1 });
M.quad(fl, [NO + 0.1, 0.07, -5], [W - 0.1, 0.07, -5], [W - 0.1, 0.07, -0.16], [NO + 0.1, 0.07, -0.16], { n: [0, 1, 0], sub: 1 }); M.quad(wl, [NO + 0.1, 3.0, -5], [W - 0.1, 3.0, -5], [W - 0.1, 3.0, -0.16], [NO + 0.1, 3.0, -0.16], { n: [0, -1, 0], sub: 1 });
M.box(inside(paint(64, 32, function (x, w, h) { R(x, '#5a3a20', 0, 0, w, h); for (var q = 0; q < 16; q++) R(x, sh('#a87443', 0.85 + r() * 0.3), q * 4, 0, 3, h); R(x, '#d9c8a4', 0, 0, w, 3); }), wk * 0.95), 2.4, 5.4, 0.07, 1.14, -3.7, -3.1, { sub: 1 }); M.box(dk, 3.0, 3.7, 1.14, 1.56, -3.6, -3.2, {}); M.lathe(cu, 4.3, -3.4, [[0.07, 1.14], [0.08, 1.4], [0.02, 1.46]], 8);
M.box(wd, 1.9, 4.5, 0.98, 1.03, -0.62, -0.24, { sub: 1 }); [2.25, 3.05, 3.85].forEach(function (x) { M.lathe(dk, x, -0.95, [[0.17, 0.69], [0.17, 0.74], [0.02, 0.745]], 9); M.chain(dk, [[x, 0.7, -0.95], [x, 0.07, -0.95]], [0.025, 0.025], 5, {}); }); if (OPEN) M.lathe(cu, 3.98, -0.4, [[0.032, 1.03], [0.045, 1.13]], 8);
[2.5, 3.9].forEach(function (x) { M.chain(dk, [[x, 3.0, -1.9], [x, 2.36, -1.9]], [0.008, 0.008], 4, {}); M.lathe(inside(K.flat('#ffdf9a', 2).t, OPEN ? 1 : 0.55), x, -1.9, [[0.13, 2.16], [0.09, 2.3], [0.03, 2.38]], 9); if (OPEN) GLO.push([x, 2.2, -1.9, 0.4, [255, 200, 120], 0.22]); });
var leaf = [K.flat('#4c7238', 60), K.flat('#6a8648', 60), K.flat('#8f8a5c', 60)], dry = K.flat('#8c7a58', 60);
function box(s, w, h, tall2, kind) {
var x = -0.42, z = -s, q = K.rng(Math.round(s * 31)), k, n = 15, mt = env.bare ? (kind ? leaf[2] : dry) : leaf[kind]; M.box(m.cedar, x - 0.24, x + 0.24, 0.02, h, z - w / 2, z + w / 2, {}); OCC.push([x - 0.24, x + 0.24, 0.02, h, z - w / 2, z + w / 2]); K.shadow(M, x, z, 0.42, w * 0.75, 0.014);
for (k = 0; k < n; k++) { var a = q() * 6.28, t = tall2 * (0.6 + q() * 0.5) * (env.bare ? (kind ? 0.75 : 0.55) : 1), o = 0.16 + q() * 0.24; M.chain(mt, [[x + Math.cos(a) * 0.06, h - 0.02, z + Math.sin(a) * 0.08], [x + Math.cos(a) * o * 0.5, h + t * 0.6, z + Math.sin(a) * o * 0.6], [x + Math.cos(a) * o * 1.15, h + t * (0.8 + q() * 0.25), z + Math.sin(a) * o * 1.3]], [[0.022, 0.01], [env.bare ? 0.016 : 0.042, 0.01], [0.004, 0.004]], 4, {}); }
if (env.snow) M.quad(m.lump, [x - 0.2, h + 0.01, z - w / 2 + 0.04], [x + 0.2, h + 0.01, z - w / 2 + 0.04], [x + 0.2, h + 0.02, z + w / 2 - 0.04], [x - 0.2, h + 0.02, z + w / 2 - 0.04], { n: [0, 1, 0] });
}
box(3.1, 0.52, 0.6, 0.75, 2); box(4.2, 0.78, 0.62, 0.85, 0); box(5.25, 0.56, 0.52, 0.7, 0); box(6.05, 0.5, 0.46, 0.5, 1);
if (!env.bare) { M.lathe(m.blkD, 0.42, -1.2, [[0.13, 0.07], [0.17, 0.3], [0.15, 0.3]], 9); var pot = [K.flat('#a8573a', 20), K.flat('#c07a48', 20)]; for (i = 0; i < 34; i++) { var ma = r() * 6.28, mr = Math.sqrt(r()) * 0.22; M.chain(pot[i % 2], [[0.42 + Math.cos(ma) * mr, 0.42 - mr * 0.5, -1.2 + Math.sin(ma) * mr], [0.42 + Math.cos(ma) * mr, 0.5 - mr * 0.55, -1.2 + Math.sin(ma) * mr]], [0.045, 0.03], 4, { cap: true }); } }
m.hyd = K.flat('#a5342b', 60); M.lathe(m.hyd, -2.72, -3.4, [[0.16, 0], [0.16, 0.05], [0.1, 0.08], [0.1, 0.5], [0.15, 0.52], [0.15, 0.57], [0.11, 0.6], [0.08, 0.7], [0.03, 0.74], [0.03, 0.79], [0.0, 0.8]], 10, {}); M.chain(m.hyd, [[-2.72, 0.42, -3.6], [-2.72, 0.42, -3.2]], [0.055, 0.055], 7, { cap: true }); M.chain(m.hyd, [[-2.72, 0.4, -3.4], [-2.9, 0.4, -3.4]], [0.07, 0.07], 8, { cap: true }); K.shadow(M, -2.72, -3.4, 0.35, 0.35, 0.014);
(function (x, z) {   // the bike, leaning under the first window
function ring(cx) { var P = [], q = []; for (var k = 0; k <= 14; k++) { var a = k / 14 * 6.2832; P.push([cx + Math.cos(a) * 0.33, 0.34 + Math.sin(a) * 0.33, z]); q.push(0.016); } M.chain(m.blkD, P, q, 4, { axis: [0, 0, 1] }); for (k = 0; k < 4; k++) { a = k * 0.785; M.chain(m.gas, [[cx + Math.cos(a) * 0.32, 0.34 + Math.sin(a) * 0.32, z], [cx - Math.cos(a) * 0.32, 0.34 - Math.sin(a) * 0.32, z]], [0.004, 0.004], 3, {}); } }
var h = [x + 1.02, 0.34], b = [x, 0.34], c = [x + 0.42, 0.3], s = [x + 0.28, 0.82], f = [x + 0.84, 0.86], t = z - 0.02; ring(b[0]); ring(h[0]);
[[b, c], [c, s], [c, f], [s, f], [b, s], [f, h]].forEach(function (q) { M.chain(m.iron, [[q[0][0], q[0][1], z], [q[1][0], q[1][1], t]], [0.017, 0.017], 5, {}); }); M.chain(m.iron, [[s[0], s[1], t], [s[0] - 0.03, 0.95, t]], [0.012, 0.012], 4, {}); M.box(m.blkD, s[0] - 0.17, s[0] + 0.1, 0.94, 0.985, t - 0.05, t + 0.05, {}); M.chain(m.iron, [[f[0], f[1], t], [f[0] - 0.03, 1.0, t], [f[0] + 0.06, 1.0, t - 0.2]], [0.013, 0.013, 0.013], 4, {}); M.chain(m.iron, [[f[0] - 0.03, 1.0, t], [f[0] + 0.06, 1.0, t + 0.22]], [0.013, 0.013], 4, {}); K.shadow(M, x + 0.5, z, 0.85, 0.2, 0.014);
})(1.85, 0.42);
var PX = 0.35, PZ = 2.78; M.chain(m.black, [[PX, 0, PZ], [PX, 0.4, PZ], [PX, 0.44, PZ], [PX, 6.4, PZ]], [0.13, 0.12, 0.088, 0.07], 9, {}); K.shadow(M, PX, PZ, 0.4, 0.4, 0.014);
[[1.28, '#d9d6cc', 0.2], [1.5, '#3d4a86', 0.16], [1.68, '#c8584a', 0.14], [1.84, '#cfcdc4', 0.13], [1.12, '#8fb0b4', 0.12]].forEach(function (q, k) { M.chain(K.flat(q[1], 40), [[PX, q[0], PZ], [PX, q[0] + q[2], PZ]], [0.091, 0.09], 9, {}); });
m.s18 = { t: paint(128, 32, function (x, w, h) { R(x, '#1b7a62', 0, 0, w, h); R(x, '#dfe6e0', 0, 0, w, 1); R(x, '#dfe6e0', 0, h - 1, w, 1); x.fillStyle = '#eef2ee'; x.font = 'bold 19px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('W 18TH ST', w / 2, h / 2 + 1, 108); }) };
m.sbr = { t: paint(128, 32, function (x, w, h) { R(x, '#7c3a2c', 0, 0, w, h); R(x, '#d8c8b8', 0, 0, w, 1); R(x, '#d8c8b8', 0, h - 1, w, 1); for (var q = 0; q < 11; q++) R(x, '#d8c8b8', 14 + q * 9 + (q > 3 ? 4 : 0), 10, 5, 12); }) }; m.scr = { t: paint(64, 32, function (x, w, h) { R(x, '#1b7a62', 0, 0, w, h); R(x, '#dfe6e0', 0, 0, w, 1); R(x, '#dfe6e0', 0, h - 1, w, 1); for (var q = 0; q < 7; q++) R(x, '#e4ebe4', 8 + q * 7, 11, 4, 11); }) };
[[m.s18, 3.36, 3.6], [m.sbr, 3.06, 3.28]].forEach(function (q) { [1, -1].forEach(function (d) { var F = K.face(d > 0 ? PX - 1.02 : PX - 0.06, PZ + 0.02 * d, d, 0, 0, d); M.quad(q[0], F.at(0, q[1], 0), F.at(0.96, q[1], 0), F.at(0.96, q[2], 0), F.at(0, q[2], 0), { n: F.n }); }); });
[1, -1].forEach(function (d) { var F = K.face(PX + 0.02 * d, d > 0 ? PZ - 0.06 : PZ - 0.9, 0, -d, d, 0); M.quad(m.scr, F.at(0, 3.64, 0), F.at(0.84, 3.64, 0), F.at(0.84, 3.87, 0), F.at(0, 3.87, 0), { n: F.n }); });
(function () { var c = [PX + 0.05, 2.62, PZ + 0.09], h = 0.42, n = [0, 0, 1], u = 0.9; [n, [0, 0, -1]].forEach(function (nn) { M.tri(m.gas, [c[0] - h * u, c[1], c[2]], [c[0], c[1] - h, c[2]], [c[0] + h * u, c[1], c[2]], nn, nn, nn, [0, 16], [16, 31], [31, 16]); M.tri(m.gas, [c[0] - h * u, c[1], c[2]], [c[0] + h * u, c[1], c[2]], [c[0], c[1] + h, c[2]], nn, nn, nn, [0, 16], [31, 16], [16, 0]); }); })();
K.tree(M, -2.35, -7.4, 6.8, 23); K.tree(M, 7.4, 2.45, 7.0, 21); K.tree(M, 17, 2.45, 7.4, 5); K.tree(M, 27, 2.4, 7, 9); K.tree(M, 8.5, 16.7, 7.4, 13); K.tree(M, 19.5, 16.7, 7.2, 31); K.tree(M, 30, 16.7, 7.6, 17); K.tree(M, -2.4, -17, 7, 41);
K.lamp(M, 12.6, 2.85, 1, GLO); K.lamp(M, 5.0, 16.15, -1, GLO); K.lamp(M, 26, 16.15, -1, GLO); K.lamp(M, -2.75, -21, -1, GLO);
var b1 = K.brick('#8a5a40', '#6d5444', 0.25), b2 = K.brick('#a58a68', '#8a765c', 0.16), b3 = K.brick('#5f3a34', '#4a302c', 0.28), b4 = K.brick('#93705a', '#75604f', 0.2), gs = K.stone('#a99b84', true);
[[W, 6.9, 7.7, b1, 3, 1], [W + 7, 7.2, 10.4, b2, 3, 0], [W + 14.3, 6.8, 8.6, b3, 3, 1], [W + 21.2, 7.4, 11.2, b4, 3, 0], [W + 28.7, 7.6, 8.8, b1, 3, 1], [W + 36.4, 8, 10.6, b2, 3, 0]].forEach(function (h) { K.house(M, K.face(h[0], 0, 1, 0, 0, 1), h[1], h[2], { mat: h[3], trim: gs, n: h[4], shop: h[5] }); OCC.push([h[0], h[0] + h[1], 0, h[2], -12, -0.1]); });
[[2, 7.4, 10.4, b3, 3, 1], [9.4, 7, 8.6, b4, 3, 0], [16.4, 7.6, 11.2, b2, 3, 1], [24, 6.8, 9.2, b1, 3, 0], [30.8, 7.4, 11.4, b3, 3, 1], [38.2, 8, 8.6, b2, 3, 0]].forEach(function (h) { K.house(M, K.face(h[0] + h[1], 19, -1, 0, 0, -1), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: h[4], shop: h[5] }); });
[[-15.6, 9, 9.4, b4, 3], [-15.6, 8, 8.2, b1, 3], [-15.6, 9, 10.6, b3, 3]].forEach(function (h, k) { K.house(M, K.face(h[0], -9 * k - 9.1 + (k > 1 ? 1 : 0), 0, 1, 1, 0), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: h[4] }); });
[[-16.2, 7, 7.4, b3], [-23.2, 7, 9.2, b2], [-30.2, 8, 8.2, b1]].forEach(function (h) { K.house(M, K.face(0, h[0], 0, -1, -1, 0), h[1] - 0.05, h[2], { mat: h[3], trim: gs, n: 3 }); });
K.wall(M, m.wb, K.face(W, 0, 0, -1, 1, 0), 0, D, 7.2, TOP, [], { sub: 2 });
[[9.6, 4.35, 1, '#6e767c'], [15.4, 4.38, 1, '#2b2f36'], [21.6, 4.32, 1, '#5e2a26'], [9.5, 14.65, -1, '#b9b7ae'], [15.6, 14.6, -1, '#2f4a44'], [26.5, 14.65, -1, '#33363c']].forEach(function (c) { K.park(M, OCC, c[0], c[1], c[2], c[3]); });
[[-13.6, '#a7a9a8'], [-20, '#30405a']].forEach(function (c) { var f = M.n; M.append(K.car(c[1], 'car')); M.place(f, -4.35, K.ROAD, c[0], -1.5708, 1); OCC.push([-5.3, -3.4, K.ROAD + 0.25, 1.0, c[0] - 2.3, c[0] + 2.3]); K.shadow(M, -4.35, c[0], 1.35, 2.9, K.ROAD + 0.01); });
var AMB, dr = [0.62, 2.1, -0.62];
if (NT) {
AMB = { c: [0.2, 0.21, 0.3], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
light([-6.5, 8.6, 8.5], [1, 0.76, 0.46], 1.9, 24, {}); light([12.6, 7.7, 4.9], [1, 0.78, 0.5], 1.9, 15, {}); light([5.0, 7.7, 14.1], [1, 0.78, 0.5], 1.5, 17, {}); light([26, 7.7, 14.1], [1, 0.78, 0.5], 1.7, 17, { no: true }); light([-2.9, 7.6, -22], [1, 0.8, 0.56], 1.8, 15, { no: true });
} else if (DK) {
AMB = { c: [0.36, 0.33, 0.44], up: [0.02, 0.01, 0.02], dn: [0.05, 0.05, 0.1] };
light([-4000, 900, 1800], [1, 0.62, 0.44], 0.42, 1e6, {}); light([-6.5, 9.2, 8.5], [1, 0.74, 0.42], 0.9, 22, {}); light([12.6, 7.7, 4.9], [1, 0.78, 0.5], 1.2, 14, {});
} else if (env.gray) { AMB = { c: [0.6, 0.63, 0.69], up: [-0.1, -0.1, -0.1], dn: [0.08, 0.08, 0.09] }; light([-1800, 2600, 3400], [1, 0.96, 0.9], 0.3, 1e6, {}); }
else { AMB = { c: [0.5, 0.55, 0.64], up: [-0.07, -0.07, -0.07], dn: [0.04, 0.04, 0.04] }; light([-1700, 3900, 2900], [1, 0.93, 0.78], 0.72, 1e6, {}); }
if (LIT) {
var lk = NT ? 1 : 0.7; light(dr, [1, 0.72, 0.4], 1.5 * lk, 2.9, { no: true }); light([-0.5, 2.0, 0.6], [1, 0.74, 0.44], 0.5 * lk, 4.2, { no: true });
[[3.16, 3.2, 0.34], [4.6, 3.2, 0.34], [-0.34, 3.0, -5.2], [-0.34, 3.0, -9.3]].forEach(function (p) { light(p, [1, 0.72, 0.4], 0.85 * lk, 1.9, { no: true }); });
}
var CO = window.__vicCorner({ E: E, K: K, env: env, L: L, people: A.people, M: M, PX: PX, PZ: PZ, light: light, lights: function () { return LI; }, amb: function () { return AMB; } });
M.bake(LI, AMB, OCC); G.bake(LI, { c: LIT ? [0.8, 0.8, 0.9] : [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
var N = A.people, UP = 1.5708, WM = env.cold ? 'w' : 'c', DL = { p: [0.2, 2.2, -0.2], c: [2.0, 1.4, 0.8], r: 3.6 }, inL = [{ p: [2.6, 2.3, -1.8], c: [1.5, 1.1, 0.7], r: 4 }, { p: [4.0, 2.3, -1.9], c: [1.5, 1.1, 0.7], r: 4 }];
A.friend({ x: -1.75, z: -0.9, face: 1.9, y0: 0, lamps: LIT ? [DL] : null, body: { look: WM + '4', pose: env.cold ? 'cold' : 'phone', s: 5 } });
A.friend({ x: 6.15, z: 0.75, face: 2.0, y0: 0, body: { look: WM + '9', pose: env.cold ? 'pockets' : 'stand', s: 12 } });
var PS = K.passers(N, WM, env.late); PS.add({ ax: 'x', x: 32, z: 2.3, dir: -1, len: 58, at: -13, every: 79, look: 7 }); PS.add({ ax: 'x', x: -26, z: 2.65, dir: 1, len: 64, at: -52, every: 101, look: 3 }); PS.add({ ax: 'z', x: -2.2, z: 1.6, dir: -1, len: 34, at: -9, every: 88, look: 10 });
if (!env.late) N.push({ id: 'g1', name: '', x: -0.32, z: -7.4, y0: 0, face: 3.0, hh: 1.7, body: { look: WM + 1, pose: 'wall', s: 6, y: { cold: env.cold, cup: 'none' } } });
function reg(id, x, z, face, look, pose, y) { N.push({ id: id, name: '', x: x, z: z, y0: 0.07, face: face, hh: 1.7, lamps: inL, only: true, body: { look: look, pose: pose, s: N.length * 3.7 + 1, y: y || {} } }); }
if (OPEN) { reg('in1', 3.85, -0.95, UP + 0.2, 'c7', 'sittable', { seat: 0.74, table: 0.98 }); reg('in2', 4.55, -2.5, -UP, 'c3', 'pockets'); reg('in3', 4.75, -4.2, UP, 'c10', 'stand'); }
N.forEach(function (p) { if (p.y0 || p.thing) return; K.shadow(M, p.x, p.z, 0.42, 0.42, 0.016); });
var TR = K.traffic(LI, AMB), SH;
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, roadY: K.ROAD, dz: 5.5, mover: TR.mover, clear: TR.clear, run: function (D, t, late, c) { PS.run(t, late); CO.run(D, t, late, c); }, corner: CO, hides: CO.hides, view: function (n) { CO.view(SH[n]); },
shots: SH = [
{ n: L('la esquina', 'the corner'), cam: [-12.9, 16.6, 1.65, 0.6, 0, 4.05, 372] },
{ n: L('la puerta', 'the door'), cam: [-3.3, 4.4, 1.55, 1.35, -0.6, 1.78, 262] },
{ n: L('las ventanas', 'the windows'), cam: [3.75, 3.9, 1.62, 3.12, 0, 1.72, 330] },
{ n: L('la banqueta', 'the sidewalk'), cam: [3.5, 5.6, 1.45, 0.55, 0.5, 0.98, 232], who: ['gato', 'cajita'] },
{ n: L('la cajita', 'the trinket box'), cam: CO.cam, who: ['cosa'], room: true, exit: 3, then: 'cajita', back: L('volver a la banqueta', 'back to the sidewalk'), about: L('una cajita de madera pintada en el poste, con techito y una puerta con una flor. el letrero dice: take one, leave one.', 'a small painted wood box on the pole, with a little roof and a flower on its door. the sign says: take one, leave one.') },
{ n: L('el gatito', 'the little cat'), cam: CO.cam, room: true, exit: 3, then: 'gato', back: L('volver a la banqueta', 'back to the sidewalk'), about: L('un gatito atigrado de patas blancas, en la banqueta', 'a little tabby cat with white paws, on the sidewalk') }
],
info: { spawn: [-6, 4, 0], x0: -46, x1: 60, spots: {}, looks: [] }
};
};
})();
(function () {
if (window.__vicPink) return;
window.__vicPink = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, pk = K.pk, r = K.rng(1710), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, i;
function light(p, c, k, rad, o) { var q = { p: p, c: [c[0] * k, c[1] * k, c[2] * k], r: rad }; if (o) for (var a in o) q[a] = o[a]; LI.push(q); return q; }
var ZC = 3.2, ZN = 15.8, HX = 7.3, TX = 1.92, PE = 3.5, PY = 6.9, TR = 5.86, UN = 4.45, CY = 10.0, P0 = -40, P1 = 18.4, S0 = -46, S1 = 104;
function worn(col, rust, n) { return { t: paint(128, 64, function (x, w, h) { R(x, col, 0, 0, w, h); speck(x, w, h, col, 340, r, 0.92, 1.06, 5); for (var q = 0; q < n; q++) { x.globalAlpha = 0.1 + r() * 0.12; R(x, rust, r() * w, 0, 1 + r() * 2, 8 + r() * 50); } x.globalAlpha = 1; }) }; }
m.conc = worn('#cbc5b4', '#6b5a42', 22); m.gird = worn('#8b775a', '#4a3520', 40); m.girdD = worn('#6e5d46', '#3c2c1c', 30); m.stl = worn('#dcdad0', '#8c8272', 9); m.blue = K.flat('#2f86ad', 60); m.tealB = K.flat('#41706e', 50); m.silver = K.flat('#b9bebf', 60); m.grayD = K.flat('#4b4d50', 50);
m.band = { t: paint(128, 32, function (x, w, h) { R(x, '#97c3d2', 0, 0, w, h); speck(x, w, h, '#97c3d2', 160, r, 0.93, 1.05, 6); R(x, '#7ba5b4', 0, h - 2, w, 2); R(x, '#e4e2d8', 0, 0, w, 3); for (var q = 0; q < 2; q++) R(x, '#dfe3df', q * 64, 0, 2, h); for (q = 0; q < 10; q++) { x.globalAlpha = 0.12; R(x, '#5d6f70', r() * w, 3, 1, 6 + r() * 22); } x.globalAlpha = 1; }) };
m.rib = { t: paint(64, 64, function (x, w, h) { for (var q = 0; q < 8; q++) { R(x, '#a39d8c', q * 8, 0, 3, h); R(x, '#8b8576', q * 8 + 3, 0, 2, h); R(x, '#5f5a4e', q * 8 + 5, 0, 2, h); R(x, '#7b7567', q * 8 + 7, 0, 1, h); } for (q = 0; q < 14; q++) { x.globalAlpha = 0.18; R(x, '#5a3f26', r() * w, r() * h, 2 + r() * 6, 3 + r() * 12); } x.globalAlpha = 1; }) };
m.roof = K.flat('#8d8f8c', 120); m.tar = K.flat('#55534f', 200);
m.plank = { mode: 1, fine: 2, t: paint(128, 512, function (x, w, h) { for (var q = 0; q < 32; q++) { var y = q * 16, k = 0.86 + r() * 0.2, c = pk(r, ['#aa9a82', '#b0a189', '#a4957f', '#a99884']); R(x, sh(c, k), 0, y, w, 16); for (var e = 0; e < 7; e++) R(x, sh(c, k * (0.93 + r() * 0.12)), r() < 0.5 ? 0 : r() * 50, y + 2 + r() * 12, 60 + r() * 68, 1); R(x, sh(c, k * 1.07), 0, y + 2, w, 1); R(x, '#5a4e3f', 0, y, w, 2); if (q % 5 < 1) { x.globalAlpha = 0.16; R(x, '#4c4234', r() * 80, y + 2, 26 + r() * 30, 13); x.globalAlpha = 1; } [5, 64, 122].forEach(function (a) { R(x, '#6d604e', a, y + 6, 1, 2); R(x, '#6d604e', a, y + 11, 1, 2); }); } }) };
m.edge = { t: paint(32, 32, function (x, w, h) { R(x, '#3b9fce', 0, 0, w, h); for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { R(x, '#66bfe4', a * 8 + 2, b * 8 + 2, 4, 4); R(x, '#2a7ba4', a * 8 + 2, b * 8 + 5, 4, 1); } }) };
m.ties = { t: paint(128, 64, function (x, w, h) { R(x, '#1d1a17', 0, 0, w, h); for (var q = 0; q < 4; q++) { R(x, sh('#57493a', 0.85 + r() * 0.3), 0, q * 16 + 2, w, 9); R(x, sh('#6b5b49', 0.9 + r() * 0.2), 0, q * 16 + 2, w, 2); } for (q = 0; q < 60; q++) { x.globalAlpha = 0.25; R(x, '#7a4526', r() * w, r() * h, 2 + r() * 4, 1 + r() * 2); } x.globalAlpha = 1; }) };
m.grate = { t: paint(32, 32, function (x, w, h) { R(x, '#9a9c98', 0, 0, w, h); for (var q = 0; q < 8; q++) { R(x, '#5d5f5d', 0, q * 4, w, 1); R(x, '#767875', q * 4, 0, 1, h); } }) };
m.railT = K.flat('#8a6a50', 80); m.rail3 = K.flat('#b4a48c', 60);
m.fence = { mode: 1, two: true, t: paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); R(x, '#2f86ad', 0, 0, w, 6); R(x, '#5aa9c9', 0, 0, w, 2); R(x, '#2a789c', 0, 54, w, 5); for (var q = 0; q < 8; q++) { R(x, '#2f86ad', q * 8 + 1, 0, 3, h); R(x, '#4f9fc0', q * 8 + 1, 6, 1, 48); } }) };
m.sky = { mode: 1, two: true, a: LIT ? 0.16 : 0.34, t: E.solid(LIT ? '#5c6a80' : '#e3eef2') };
m.glz = { mode: 1, a: LIT ? 0.12 : 0.3, t: paint(64, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fa2ae'); g.addColorStop(0.5, '#5b6b76'); g.addColorStop(1, '#2f383f'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 0.35; x.fillStyle = '#c3d2da'; x.beginPath(); x.moveTo(12, 0); x.lineTo(26, 0); x.lineTo(8, 64); x.lineTo(-6, 64); x.fill(); }) };
function sign(w, h, f, lit) { return { mode: 1, fine: true, two: true, lit: lit, bias: 0.001, t: paint(w, h, f) }; }
function put(x, s, a, b, px, col, al, wide) { x.fillStyle = col; x.font = 'bold ' + px + 'px Arial,Helvetica,sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; if (wide) x.fillText(s, a, b, wide); else x.fillText(s, a, b); }
m.name = sign(512, 128, function (x, w, h) {   // the pink and cream station sign: a small train mark, 18th, cta Pink Line
R(x, '#b9b3a2', 0, 0, w, h); R(x, '#d6607c', 6, 6, w - 12, 60); R(x, '#eee2b2', 6, 66, w - 12, h - 72); x.globalAlpha = 0.14; for (var q = 0; q < 26; q++) R(x, q % 2 ? '#ffffff' : '#7a3a48', r() * w, 6 + r() * 110, 10 + r() * 60, 3 + r() * 8); x.globalAlpha = 1;
x.strokeStyle = '#f3e6b4'; x.lineWidth = 4; x.strokeRect(20, 16, 40, 40); R(x, '#f3e6b4', 29, 23, 22, 22); R(x, '#d6607c', 32, 27, 7, 9); R(x, '#d6607c', 41, 27, 7, 9); R(x, '#f3e6b4', 28, 48, 24, 3); put(x, '18th', 76, 38, 52, '#f3e6b4'); put(x, 'cta Pink Line', w - 22, 95, 38, '#24211f', 'right');
}, LIT); m.name.c = LIT ? [0.98, 0.95, 0.92] : null;
m.blade = sign(512, 128, function (x, w, h) {   // on the platform: elevator in pink, 18th and its place on the grid in gray
R(x, '#4a4b4d', 0, 0, w, h); R(x, '#d0416f', 0, 0, 132, h); x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.beginPath(); x.arc(44, 46, 26, 0, 7); x.moveTo(58, 46); x.lineTo(32, 46); x.moveTo(44, 34); x.lineTo(32, 46); x.lineTo(44, 58); x.stroke(); R(x, '#ffffff', 92, 24, 9, 9); x.lineWidth = 6; x.beginPath(); x.moveTo(96, 34); x.lineTo(96, 52); x.lineTo(112, 52); x.lineTo(116, 66); x.stroke(); put(x, 'Elevator', 66, 104, 28, '#ffffff', 'center');
put(x, '18th', 236, 66, 72, '#ffffff', 'center'); put(x, '1800S', w - 18, 42, 40, '#ffffff', 'right'); put(x, '1700W', w - 18, 88, 40, '#ffffff', 'right');
}, LIT); m.blade.c = LIT ? [0.86, 0.86, 0.86] : null;
m.n18 = sign(64, 64, function (x, w, h) { R(x, '#55575a', 0, 0, w, 44); R(x, '#d6607c', 0, 44, w, 20); put(x, '18', w / 2, 23, 34, '#ffffff', 'center'); });
var X0 = -64, X1 = 46;
K.road(M, X0, -10, ZC, ZN, 2.4); K.road(M, -10, 10, ZC, ZN, 0.9); K.road(M, 10, X1, ZC, ZN, 1.6);
K.pave(M, X0, -9, 0, ZC, 1.6); K.pave(M, -9, 9, -0.7, ZC, 0.6); K.pave(M, 9, X1, 0, ZC, 0.9); K.pave(M, X0, X1, ZN, 19.6, 1.4); K.pave(M, -8.6, 8.6, 19.6, 60, 4); K.pave(M, -8.6, 8.6, -46, -0.7, 5);
K.curb(M, 'z+', X0, X1, ZC); K.curb(M, 'z-', X0, X1, ZN);
for (i = X0; i < X1; i += 3.4) K.flatQ(M, m.line, i, i + 1.5, 9.44, 9.62, K.ROAD + 0.005, { sub: 2, uv: [0, 0, 40, 7] });
m.wline = { bias: 0.004, t: paint(64, 16, function (x, w, h) { R(x, '#cfcec6', 0, 0, w, h); speck(x, w, h, '#cfcec6', 60, r, 0.8, 1.05, 4); for (var q = 0; q < 24; q++) x.clearRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); }) };
[5.55, 13.45].forEach(function (z) { K.flatQ(M, m.wline, X0, X1, z - 0.06, z + 0.06, K.ROAD + 0.005, { sub: 4, uv: [0, 0, (X1 - X0) * 20, 8] }); });
K.bank(M, 9, 40, ZC + 0.32, 'x', 11); K.bank(M, -40, -9, ZC + 0.32, 'x', 14); K.bank(M, 9, 40, ZN - 0.35, 'x', 6); K.bank(M, -40, -9, ZN - 0.35, 'x', 8); K.drift(M, 9.4, 15, 0.1, 1.0); K.drift(M, 16, 24, 2.2, 3.1); K.drift(M, 9, 19, 16, 16.9);
var FW = K.face(-HX, 0, 0, 1, -1, 0), FE = K.face(HX, 0, 0, 1, 1, 0);   // the two long sides. s is z
[2.25, 16.9].forEach(function (z) {
[-5.7, 5.7].forEach(function (x) { M.chain(m.conc, [[x, 0, z], [x, 3.0, z], [x, 3.55, z], [x, 3.95, z]], [[0.36, 0.36], [0.36, 0.36], [0.5, 0.42], [0.62, 0.46]], 8, { sq: 0.86, axis: [1, 0, 0] }); K.shadow(M, x, z, 0.9, 0.9, 0.012); OCC.push([x - 0.36, x + 0.36, 0, 3.9, z - 0.36, z + 0.36]); });
M.box(m.conc, -HX + 0.1, HX - 0.1, 3.9, UN, z - 0.48, z + 0.48, { tpm: 30, sub: 0.8 });
});
[-34, -22, -10, 30, 42, 56, 72, 90].forEach(function (z) { M.box(m.conc, -HX + 0.1, HX - 0.1, 3.7, UN, z - 0.45, z + 0.45, { tpm: 20, sub: 4 }); [-5.7, 5.7].forEach(function (x) { M.box(m.conc, x - 0.35, x + 0.35, 0, 3.7, z - 0.35, z + 0.35, { tpm: 20, sub: 4 }); }); });
[-6.55, -2.1, 2.1, 6.55].forEach(function (x) { M.box(m.gird, x - 0.03, x + 0.03, UN, 5.7, S0, S1, { tpm: 26, sub: 2.2 }); [UN, 5.62].forEach(function (y) { M.box(m.girdD, x - 0.2, x + 0.2, y, y + 0.08, S0, S1, { tpm: 26, sub: 2.2 }); }); });
for (i = 0; i < 12; i++) { var gz = 3.1 + i * 1.18; [-1, 1].forEach(function (s) { M.box(m.gird, s * 6.55 + s * 0.03 - 0.07, s * 6.55 + s * 0.03 + 0.07, UN + 0.08, 5.62, gz - 0.035, gz + 0.035, { tpm: 26 }); }); }
for (i = 0; i < 6; i++) { gz = 3.7 + i * 2.36; M.box(m.girdD, -6.5, 6.5, 4.75, 5.35, gz - 0.09, gz + 0.09, { tpm: 26, sub: 1.6 }); }
M.quad(m.girdD, [-HX, 5.7, S1], [HX, 5.7, S1], [HX, 5.7, S0], [-HX, 5.7, S0], { n: [0, -1, 0], uv: [0, 0, 380, 3600], sub: 2 });
[-1, 1].forEach(function (s) {
var F = s < 0 ? FW : FE, a = s < 0 ? -HX : PE, b = s < 0 ? -PE : HX;
K.slab(M, m.conc, F, P0, P1, 5.74, PY + 0.02, -0.3, 0, { sub: 1.0, tpm: 30 }); K.slab(M, m.conc, F, P0, P1, PY - 0.1, PY + 0.06, -0.3, 0.1, { sub: 1.0, tpm: 30, snow: true }); K.slab(M, m.conc, F, P0, P1, 5.62, 5.8, -0.4, 0.07, { sub: 1.0, tpm: 30 }); K.slab(M, m.conc, F, P1, S1, 5.62, 6.35, -0.3, 0.02, { sub: 4, tpm: 30 });
for (i = P0; i < P1; i += 4.87) K.slab(M, m.girdD, F, i, i + 0.05, 5.8, PY - 0.1, 0, 0.008, {});
M.quad(m.plank, [a, PY, P1], [b, PY, P1], [b, PY, P0], [a, PY, P0], { n: [0, 1, 0], uv: [0, 0, 128, (P1 - P0) * 88], sub: 0.95 });
var e0 = s < 0 ? -PE - 0.62 : PE, e1 = s < 0 ? -PE : PE + 0.62; m.edgeT = m.edgeT || { mode: 1, fine: 2, bias: 0.004, t: m.edge.t }; M.quad(m.edgeT, [e0, PY + 0.006, P1], [e1, PY + 0.006, P1], [e1, PY + 0.006, P0], [e0, PY + 0.006, P0], { n: [0, 1, 0], uv: [0, 0, 32, (P1 - P0) * 52], sub: 1 });
var FI = K.face(s * PE, 0, 0, 1, -s, 0); K.slab(M, m.stl, FI, P0, P1, 5.75, PY - 0.14, -0.3, -0.06, { sub: 1.6, tpm: 30 }); K.slab(M, m.edge, FI, P0, P1, PY - 0.14, PY, -0.2, 0.03, { sub: 1.6, tpm: 52 });
M.quad(m.conc, [a, 5.7, P1], [b, 5.7, P1], [b, PY, P1], [a, PY, P1], { n: [0, 0, 1] });
for (i = 0; i < 13; i++) { var z = P1 - 0.25 - i * 4.87; if (z < P0) break; M.box(m.stl, s * (HX - 0.24) - 0.1, s * (HX - 0.24) + 0.1, PY, CY + 0.1, z - 0.1, z + 0.1, { tpm: 40, sub: 1.2 }); }
G.quad(m.fence, F.at(P0, PY + 0.05, -0.12), F.at(P1, PY + 0.05, -0.12), F.at(P1, PY + 1.2, -0.12), F.at(P0, PY + 1.2, -0.12), { n: F.n, uv: [0, 0, (P1 - P0) * 52, 64], sub: 3 });
G.quad(m.fence, [a, PY + 0.05, P1 - 0.1], [b, PY + 0.05, P1 - 0.1], [b, PY + 1.2, P1 - 0.1], [a, PY + 1.2, P1 - 0.1], { n: [0, 0, 1], uv: [0, 0, 190, 64] });
M.box(m.band, s * HX - 0.06, s * HX + 0.06, CY - 0.08, CY + 0.82, P0, P1, { tpm: 34, sub: 1.4 }); M.box(m.stl, s * HX - 0.16, s * HX + 0.16, CY + 0.82, CY + 0.94, P0, P1, { tpm: 34, sub: 1.4 });
var c0 = s < 0 ? -HX : 2.5, c1 = s < 0 ? -2.5 : HX, y0 = CY + 0.36, y1 = CY + 0.08; M.quad(m.rib, [c0, s < 0 ? y1 : y0, P1], [c1, s < 0 ? y0 : y1, P1], [c1, s < 0 ? y0 : y1, P0], [c0, s < 0 ? y1 : y0, P0], { n: [0, -1, 0], uv: [0, 0, 250, (P1 - P0) * 40], sub: 1.2 });
M.quad(m.roof, [c0, CY + 0.9, P1], [c1, CY + 0.9, P1], [c1, CY + 0.9, P0], [c0, CY + 0.9, P0], { n: [0, 1, 0], uv: [0, 0, 160, 1200], sub: 3 });
M.box(m.stl, s * 2.5 - 0.07, s * 2.5 + 0.07, CY + 0.2, CY + 0.95, P0, P1, { tpm: 34, sub: 1.6 }); M.quad(m.stl, [c0, CY + 0.06, P1], [c1, CY + 0.06, P1], [c1, CY + 0.94, P1], [c0, CY + 0.94, P1], { n: [0, 0, 1], sub: 1 }); M.quad(m.stl, [c1, CY + 0.06, P0], [c0, CY + 0.06, P0], [c0, CY + 0.94, P0], [c1, CY + 0.94, P0], { n: [0, 0, -1], sub: 1 });
});
for (i = 0; i < 13; i++) {
z = P1 - 0.25 - i * 4.87; if (z < P0) break; M.box(m.stl, -HX + 0.1, HX - 0.1, CY - 0.12, CY + 0.2, z - 0.1, z + 0.1, { tpm: 34, sub: 0.9 });
[-1, 1].forEach(function (s) { M.chain(m.stl, [[s * (HX - 0.24), CY - 0.9, z], [s * (HX - 1.5), CY - 0.05, z]], [0.05, 0.05], 5, {}); });
}
for (i = 0; i < 27; i++) { z = P1 - 0.2 - i * 2.2; if (z < P0) break; var arc = [], aw = []; for (var k = 0; k < 11; k++) { var an = k / 10 * 3.14159; arc.push([-Math.cos(an) * 2.5, CY + 0.95 + Math.sin(an) * 1.25, z]); aw.push(0.035); } M.chain(m.stl, arc, aw, 4, {}); }
[0.18, 0.5, 0.82].forEach(function (q) { var an = q * 3.14159; M.box(m.stl, -Math.cos(an) * 2.5 - 0.03, -Math.cos(an) * 2.5 + 0.03, CY + 0.92 + Math.sin(an) * 1.25, CY + 0.98 + Math.sin(an) * 1.25, P0, P1, { sub: 6 }); });
for (k = 0; k < 8; k++) { var a0 = k / 8 * 3.14159, a1 = (k + 1) / 8 * 3.14159; G.quad(m.sky, [-Math.cos(a0) * 2.5, CY + 0.95 + Math.sin(a0) * 1.25, P0], [-Math.cos(a0) * 2.5, CY + 0.95 + Math.sin(a0) * 1.25, P1], [-Math.cos(a1) * 2.5, CY + 0.95 + Math.sin(a1) * 1.25, P1], [-Math.cos(a1) * 2.5, CY + 0.95 + Math.sin(a1) * 1.25, P0], { sub: 90 }); }
M.quad(m.ties, [-PE, TR - 0.16, S1], [PE, TR - 0.16, S1], [PE, TR - 0.16, S0], [-PE, TR - 0.16, S0], { n: [0, 1, 0], uv: [0, 0, 128, (S1 - S0) * 26], sub: 1.5 });
[-1, 1].forEach(function (s) { [-0.72, 0.72].forEach(function (g) { M.box(m.railT, s * TX + g - 0.035, s * TX + g + 0.035, TR - 0.14, TR, S0, S1, { sub: 5 }); }); M.box(m.rail3, s * TX + s * 1.18 - 0.05, s * TX + s * 1.18 + 0.05, TR - 0.06, TR + 0.1, S0, S1, { sub: 5 }); });
M.box(m.grate, -0.34, 0.34, TR - 0.1, TR - 0.04, S0, S1, { tpm: 34, sub: 2.4 }); [-1, 1].forEach(function (s) { M.box(m.grate, s * TX - 0.3, s * TX + 0.3, TR - 0.14, TR - 0.1, S0, S1, { tpm: 34, sub: 2.4 }); });
m.wood = K.flat('#a87a3f', 90); m.panel = K.flat('#2c3338', 60);
function bench(x, z, f) { [0, 0.16, 0.32].forEach(function (d) { M.box(m.wood, x + (d - 0.16) - 0.07, x + (d - 0.16) + 0.07, PY + 0.44, PY + 0.49, z - 1.1, z + 1.1, { sub: 1 }); }); [-0.95, 0, 0.95].forEach(function (d) { M.box(m.black, x - 0.05, x + 0.05, PY, PY + 0.44, z + d - 0.03, z + d + 0.03, {}); M.box(m.black, x - 0.2, x + 0.2, PY + 0.49, PY + 0.66, z + d - 0.02, z + d + 0.02, {}); }); K.shadow(M, x, z, 0.5, 1.4, PY + 0.012); }
bench(-6.72, 12.4); bench(6.7, 11.2); bench(6.7, 2.2);
[[-6.0, -1.2], [-15.7, -10.9]].forEach(function (q) { M.box(m.panel, HX - 0.34, HX - 0.28, PY + 0.12, CY - 0.1, q[0], q[1], { tpm: 20, sub: 1 }); M.box(m.blue, HX - 0.36, HX - 0.26, CY - 0.75, CY - 0.1, q[0], q[1], { sub: 1 }); for (var e = 0; e < 3; e++) M.box(m.stl, HX - 0.37, HX - 0.33, PY, CY, q[0] + e * (q[1] - q[0]) / 2 - 0.03, q[0] + e * (q[1] - q[0]) / 2 + 0.03, {}); });
(function () { var bx0 = -7.0, bx1 = -4.72, by = 8.98, bz = 7.6; M.quad(m.blade, [bx1, by, bz - 0.02], [bx0, by, bz - 0.02], [bx0, by + 0.57, bz - 0.02], [bx1, by + 0.57, bz - 0.02], { n: [0, 0, -1], sub: 0.6 }); M.box(m.grayD, bx0, bx1, by, by + 0.57, bz - 0.01, bz + 0.06, {}); [bx0 + 0.3, bx1 - 0.3].forEach(function (x) { M.box(m.stl, x - 0.02, x + 0.02, by + 0.57, CY + 0.2, bz, bz + 0.05, {}); }); })();
[[-HX + 0.24, 3.74], [HX - 0.24, 3.74], [HX - 0.24, 13.5]].forEach(function (q) { M.quad(m.n18, [q[0] + 0.2, PY + 1.5, q[1] - 0.13], [q[0] - 0.2, PY + 1.5, q[1] - 0.13], [q[0] - 0.2, PY + 1.95, q[1] - 0.13], [q[0] + 0.2, PY + 1.95, q[1] - 0.13], { n: [0, 0, -1] }); });
m.tube = { t: E.solid(LIT ? '#f4fbf2' : '#d9ded8'), lit: true }; for (i = 0; i < 9; i++) { z = P1 - 2.7 - i * 4.87; [-5.3, 5.3].forEach(function (x) { M.box(m.stl, x - 0.12, x + 0.12, CY - 0.02, CY + 0.12, z - 0.7, z + 0.7, {}); M.quad(m.tube, [x - 0.08, CY - 0.03, z - 0.62], [x + 0.08, CY - 0.03, z - 0.62], [x + 0.08, CY - 0.03, z + 0.62], [x - 0.08, CY - 0.03, z + 0.62], { n: [0, -1, 0] }); if (LIT) if (i < 5) GLO.push([x, CY - 0.1, z, 0.9, [225, 240, 222], 0.16]); }); }
[[FE, 6.9], [FW, 9.6]].forEach(function (q) { var F = q[0], a = q[1], e = F.n[0] > 0, y = 4.86; K.slab(M, m.silver, F, a - 0.05, a + 2.65, y - 0.05, y + 0.95, 0.1, 0.24, {}); M.quad(m.name, F.at(e ? a + 2.6 : a, y, 0.25), F.at(e ? a : a + 2.6, y, 0.25), F.at(e ? a : a + 2.6, y + 0.9, 0.25), F.at(e ? a + 2.6 : a, y + 0.9, 0.25), { n: F.n, sub: 0.7 }); [0.5, 2.1].forEach(function (d) { K.slab(M, m.girdD, F, a + d, a + d + 0.04, y + 0.9, PY - 0.05, 0.14, 0.18, {}); }); });
var SF = K.face(0, -0.7, 1, 0, 0, 1), bars = [-6.4, -5.2, -4.0, -2.85, -0.85, 0.3, 2.3, 3.5, 4.9, 6.4];
m.tile = { t: paint(64, 64, function (x, w, h) { R(x, '#8f938d', 0, 0, w, h); speck(x, w, h, '#8f938d', 120, r, 0.92, 1.06, 4); for (var q = 0; q < 4; q++) { R(x, '#777b76', 0, q * 16, w, 1); R(x, '#777b76', q * 16, 0, 1, h); } }) }; m.inW = K.flat('#a7aca6', 60); m.gray = K.flat('#7d8183', 60);
var ik = LIT ? 0.74 : 0.34; function dim(t) { return { t: t.t, lit: true, c: [ik * 0.95, ik, ik * 0.94] }; }
M.quad(dim(m.tile), [-6.4, 0.01, -0.7], [6.4, 0.01, -0.7], [6.4, 0.01, -7], [-6.4, 0.01, -7], { n: [0, 1, 0], uv: [0, 0, 640, 320], sub: 2 }); M.quad(dim(m.inW), [-6.4, 0, -7], [6.4, 0, -7], [6.4, 3.4, -7], [-6.4, 3.4, -7], { n: [0, 0, 1], sub: 3 }); M.quad(dim(m.gray), [-6.4, 3.4, -7], [6.4, 3.4, -7], [6.4, 3.4, -0.7], [-6.4, 3.4, -0.7], { n: [0, -1, 0], sub: 3 }); [-1, 1].forEach(function (s) { M.quad(dim(m.inW), [s * 6.35, 0, -7], [s * 6.35, 0, -0.75], [s * 6.35, 3.4, -0.75], [s * 6.35, 3.4, -7], { n: [-s, 0, 0], sub: 3 }); });
[-4.2, -1.4, 1.4, 4.2].forEach(function (x) { [-2.2, -4.8].forEach(function (z) { M.quad({ t: E.solid('#f6fbf0'), lit: true, two: true }, [x - 0.7, 3.38, z - 0.1], [x + 0.7, 3.38, z - 0.1], [x + 0.7, 3.38, z + 0.1], [x - 0.7, 3.38, z + 0.1], { n: [0, -1, 0] }); }); });
[-2.6, -1.7, -0.8, 0.1, 1.0].forEach(function (x) { M.box({ t: m.silver.t, lit: true, c: [ik + 0.16, ik + 0.17, ik + 0.17] }, x - 0.12, x + 0.12, 0, 0.98, -3.6, -2.5, {}); M.chain(m.silver, [[x + 0.12, 0.8, -3.0], [x + 0.5, 0.74, -3.0]], [0.025, 0.025], 5, {}); M.box(dim(m.grayD), x - 0.13, x + 0.13, 0.98, 1.04, -3.6, -2.5, {}); }); [[3.6, 0.8], [4.7, 0.8]].forEach(function (q) { M.box(dim(m.grayD), q[0], q[0] + q[1], 0, 1.9, -6.9, -6.3, {}); M.quad({ t: E.solid('#7fb6c9'), lit: true, c: [ik, ik, ik] }, [q[0] + 0.18, 1.15, -6.28], [q[0] + 0.62, 1.15, -6.28], [q[0] + 0.62, 1.5, -6.28], [q[0] + 0.18, 1.5, -6.28], { n: [0, 0, 1] }); }); M.box(dim(m.gray), -6.3, -4.4, 0, 2.6, -6.9, -5.2, {});
G.quad(m.glz, SF.at(-6.4, 0.1, -0.06), SF.at(6.4, 0.1, -0.06), SF.at(6.4, 3.6, -0.06), SF.at(-6.4, 3.6, -0.06), { n: SF.n, uv: [0, 0, 150, 64], sub: 3 });
bars.forEach(function (x) { K.slab(M, m.tealB, SF, x - 0.045, x + 0.045, 0, 3.66, -0.12, 0.03, { sub: 1.2 }); }); [0.08, 2.18, 2.84, 3.6].forEach(function (y) { K.slab(M, m.tealB, SF, -6.44, 6.44, y - 0.04, y + 0.04, -0.12, 0.02, { sub: 1 }); }); [1.42].forEach(function (y) { [[-6.4, -2.85], [-0.85, 0.3], [2.3, 6.4]].forEach(function (q) { K.slab(M, m.tealB, SF, q[0], q[1], y - 0.03, y + 0.03, -0.1, 0.01, { sub: 1 }); }); });
[[-2.8, -1.85], [-1.85, -0.9], [0.35, 1.3], [1.3, 2.25]].forEach(function (q, n) { var a = q[0], b = q[1], f = 0.1; K.slab(M, m.silver, SF, a + 0.01, a + f, 0.02, 2.14, -0.06, 0.05, {}); K.slab(M, m.silver, SF, b - f, b - 0.01, 0.02, 2.14, -0.06, 0.05, {}); K.slab(M, m.silver, SF, a, b, 2.02, 2.14, -0.06, 0.05, {}); K.slab(M, m.silver, SF, a, b, 0.02, 0.24, -0.06, 0.05, {}); K.slab(M, m.silver, SF, a, b, 0.78, 1.04, -0.05, 0.05, {}); var hx = n % 2 ? a + 0.13 : b - 0.13; M.chain(m.grayD, [SF.at(hx, 0.95, 0.1), SF.at(hx, 1.45, 0.1)], [0.015, 0.015], 4, {}); });
[-1, 1].forEach(function (s) { K.slab(M, m.conc, SF, s > 0 ? 6.4 : -7.2, s > 0 ? 7.2 : -6.4, 0, 3.9, -6, 0.06, { tpm: 30, sub: 0.9 }); });
m.info = { t: paint(128, 64, function (x, w, h) { R(x, '#a9aeae', 0, 0, w, h); R(x, '#2b2e30', 0, 0, w, 11); for (var q = 0; q < 12; q++) R(x, '#d9dcda', 24 + q * 7, 4, 5, 3); for (q = 0; q < 3; q++) { R(x, '#e9e8df', 5 + q * 41, 15, 36, 45); for (var e = 0; e < 9; e++) R(x, e % 4 ? '#8b9094' : '#4f5b66', 8 + q * 41, 19 + e * 4.3, 14 + r() * 16, 1.6); } }), lit: true, c: [ik + 0.22, ik + 0.22, ik + 0.2] };
m.guide = { t: paint(32, 64, function (x, w, h) { R(x, '#eceade', 0, 0, w, h); R(x, '#4b4f54', 3, 4, 22, 3); ['#c8372f', '#2f6fbd', '#6b4a34', '#2f8a4e', '#d9692a', '#6a4a93', '#d6607c', '#d9b93a'].forEach(function (c, q) { R(x, c, 3, 11 + q * 6, 26, 4); }); }) }; m.stick = K.flat('#e4e6e2', 10); m.stickP = K.flat('#7a4a86', 10);
M.quad(m.info, [2.5, 1.0, -1.5], [4.7, 1.0, -1.5], [4.7, 2.1, -1.5], [2.5, 2.1, -1.5], { n: [0, 0, 1] }); M.quad(m.info, [-6.1, 1.0, -1.5], [-4.2, 1.0, -1.5], [-4.2, 1.95, -1.5], [-6.1, 1.95, -1.5], { n: [0, 0, 1] });
M.quad(m.guide, SF.at(1.58, 1.18, 0.0), SF.at(1.92, 1.18, 0.0), SF.at(1.92, 1.8, 0.0), SF.at(1.58, 1.8, 0.0), { n: SF.n }); M.quad(m.stick, SF.at(-0.34, 1.62, 0.0), SF.at(-0.16, 1.62, 0.0), SF.at(-0.16, 1.8, 0.0), SF.at(-0.34, 1.8, 0.0), { n: SF.n }); M.quad(m.stickP, SF.at(-0.31, 1.65, 0.004), SF.at(-0.19, 1.65, 0.004), SF.at(-0.19, 1.77, 0.004), SF.at(-0.31, 1.77, 0.004), { n: SF.n }); M.quad(m.stick, SF.at(-1.42, 1.66, 0.0), SF.at(-1.26, 1.66, 0.0), SF.at(-1.26, 1.84, 0.0), SF.at(-1.42, 1.84, 0.0), { n: SF.n });
if (!LIT) { m.refl = { mode: 1, a: 0.5, t: paint(256, 64, function (x, w, h) { x.clearRect(0, 0, w, h); for (var q = 0; q < 5; q++) { var a = q * 52 + r() * 16, b = 24 + r() * 20; x.globalAlpha = 0.5; R(x, '#a9c2d4', a, 0, b, h); R(x, '#c9d9e2', a, 0, b, 20); x.globalAlpha = 0.85; x.strokeStyle = '#1f2a2c'; for (var e = 0; e < 6; e++) { x.lineWidth = e ? 1 : 2; x.beginPath(); x.moveTo(a + b * 0.5, h); x.lineTo(a + b * (0.3 + r() * 0.4), h * 0.5); x.lineTo(a + b * r(), r() * h * 0.4); x.stroke(); } } x.globalAlpha = 1; }) }; [[2.22, 2.8], [2.88, 3.56]].forEach(function (q) { G.quad(m.refl, SF.at(-6.3, q[0], -0.05), SF.at(6.3, q[0], -0.05), SF.at(6.3, q[1], -0.05), SF.at(-6.3, q[1], -0.05), { n: SF.n, sub: 4 }); }); G.quad(m.refl, SF.at(2.4, 0.12, -0.05), SF.at(6.3, 0.12, -0.05), SF.at(6.3, 2.14, -0.05), SF.at(2.4, 2.14, -0.05), { n: SF.n, uv: [0, 0, 100, 64], sub: 4 }); }
[[-5.1, 5.1, -0.66, 1.62, 1], [-5.1, 5.1, 17.55, 19.4, 0]].forEach(function (q) { M.box(m.conc, q[0], q[1], 3.56, 3.86, q[2], q[3], { tpm: 30, sub: 0.8, skip: 'y' }); M.quad(m.rib, [q[0], 3.56, q[2]], [q[1], 3.56, q[2]], [q[1], 3.56, q[3]], [q[0], 3.56, q[3]], { n: [0, -0.8, 0.6], uv: [0, 0, 520, 80], sub: 0.7 }); });
[-4.4, -1.6, 1.6, 4.4].forEach(function (x) { M.chain(K.flat('#8a4f2a', 60), [[x, 3.86, 1.3], [x, 4.6, 1.3]], [0.03, 0.03], 5, {}); });
M.quad(m.name, [-2.95, 2.62, 0.98], [0.75, 2.62, 0.98], [0.75, 3.55, 0.98], [-2.95, 3.55, 0.98], { n: [0, 0, 1], sub: 0.7 }); M.box(m.silver, -2.99, 0.79, 2.58, 3.56, 0.8, 0.97, {});
if (LIT) { [-2.6, 2.6].forEach(function (x) { M.quad(m.tube, [x - 0.4, 3.54, 18.3], [x + 0.4, 3.54, 18.3], [x + 0.4, 3.54, 18.42], [x - 0.4, 3.54, 18.42], { n: [0, -1, 0] }); }); [-3.4, 0, 3.4].forEach(function (x) { M.quad(m.tube, [x - 0.5, 3.54, 0.1], [x + 0.5, 3.54, 0.1], [x + 0.5, 3.54, 0.24], [x - 0.5, 3.54, 0.24], { n: [0, -1, 0] }); GLO.push([x, 3.45, 0.2, 0.8, [225, 240, 222], 0.2]); }); GLO.push([-1.1, 3.1, 1.1, 1.9, [255, 150, 170], 0.1]); }
(function (x, z) {
M.chain(m.black, [[x, 0, z], [x, 0.5, z], [x, 1.0, z], [x, 8.6, z]], [0.17, 0.15, 0.1, 0.075], 9, {}); M.chain(m.black, [[x, 8.5, z], [x, 9.0, z + 0.7], [x, 9.05, z + 1.9]], [0.045, 0.04, 0.035], 5, {}); M.chain(m.black, [[x, 4.3, z], [x, 4.5, z + 0.35], [x, 4.35, z + 0.7]], [0.03, 0.03, 0.03], 5, {});
var gl = { t: E.solid(LIT ? '#fff0cc' : '#eceae2'), lit: LIT }; M.lathe(m.black, x, z + 0.7, [[0.05, 4.3], [0.13, 4.38], [0.14, 4.44]], 9, {}); M.lathe(gl, x, z + 0.7, [[0.13, 4.44], [0.2, 4.62], [0.19, 4.78], [0.09, 4.95], [0.02, 5.02]], 10, {}); if (LIT) GLO.push([x, 4.7, z + 0.7, 1.3, [255, 222, 165], 0.42]); K.shadow(M, x, z, 0.5, 0.5, 0.014);
})(14.6, 2.72);
m.can = { t: paint(128, 64, function (x, w, h) { R(x, '#3a1d10', 0, 0, w, h); for (var q = 0; q < 32; q++) R(x, sh('#d4572a', 0.85 + (q % 2) * 0.2), q * 4, 0, 3, h); R(x, '#d4572a', 0, 0, w, 6); R(x, '#d4572a', 0, 56, w, 8); R(x, '#3a8f86', 0, 12, w, 14); x.translate(w, 0); x.scale(-1, 1); x.fillStyle = '#f0e2b8'; x.font = 'bold 12px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PILSEN', 32, 20, 44); x.fillText('PILSEN', 96, 20, 44); }) };
M.lathe(m.can, 13.2, 2.4, [[0.24, 0], [0.27, 0.45], [0.3, 0.86], [0.27, 0.9]], 14, { rep: 1 }); M.disc(m.black, 13.2, 0.84, 2.4, 0.26, 12); K.shadow(M, 13.2, 2.4, 0.5, 0.5, 0.014);
m.hyd = K.flat('#a5342b', 60); M.lathe(m.hyd, 11.6, 2.6, [[0.16, 0], [0.16, 0.05], [0.1, 0.08], [0.1, 0.5], [0.15, 0.52], [0.15, 0.57], [0.11, 0.6], [0.08, 0.7], [0.03, 0.74], [0.03, 0.79], [0.0, 0.8]], 10, {}); M.chain(m.hyd, [[11.4, 0.42, 2.6], [11.8, 0.42, 2.6]], [0.055, 0.055], 7, { cap: true }); K.shadow(M, 11.6, 2.6, 0.4, 0.4, 0.014);
K.tree(M, 26.5, 2.45, 7.2, 5); K.tree(M, 12.4, 16.7, 7.0, 13); K.tree(M, -13, 2.45, 7, 9); K.tree(M, -24, 16.7, 7.4, 21); K.tree(M, -27, 2.4, 7.2, 41); K.lamp(M, -17, 2.85, 1, GLO); K.lamp(M, -30, 16.15, -1, GLO); K.lamp(M, 23, 16.15, -1, GLO);
var yb = K.brick('#b3976a', '#96805c', 0.13), b1 = K.brick('#8a5a40', '#6d5444', 0.25), b2 = K.brick('#b09a78', '#8f7d60', 0.14), b3 = K.brick('#7c3a2e', '#5a302a', 0.24), b4 = K.brick('#93705a', '#75604f', 0.2), gs = K.stone('#a99b84', true), ys = K.stone('#bda678', false);
function bldg(x, z, dir, w, h, mat, n, shop, o) {
o = o || {}; K.house(M, K.face(dir > 0 ? x : x + w, z, dir, 0, 0, dir), w - 0.05, h, { mat: mat, trim: o.trim || gs, n: n, shop: shop, wood: o.wood }); var zb = z - dir * 14;
M.quad(m.tar, [x, h - 0.45, Math.max(z, zb)], [x + w, h - 0.45, Math.max(z, zb)], [x + w, h - 0.45, Math.min(z, zb)], [x, h - 0.45, Math.min(z, zb)], { n: [0, 1, 0], uv: [0, 0, w * 8, 110], sub: 3 }); var FB = K.face(dir > 0 ? x + w : x, zb, -dir, 0, 0, -dir); K.wall(M, mat, FB, 0, w, 0, h - 0.3, [], { sub: 3 }); M.box(m.black, x + w * 0.6, x + w * 0.6 + 0.9, h - 0.5, h + 0.7, (z + zb) / 2 - 0.4, (z + zb) / 2 + 0.4, {}); OCC.push([x, x + w, 0, h, Math.min(z, zb), Math.max(z, zb) - 0.05]);
}
bldg(8.6, 0, 1, 12.4, 11.0, yb, 4, 1, { trim: ys, wood: m.black });
[[-15.6, 7, 8.2, b3, 3, 1], [-22.8, 7.1, 10.8, b2, 3, 0], [-29.6, 6.7, 9.0, b1, 3, 1], [-37, 7.3, 11.4, b4, 3, 0], [-44.6, 7.5, 8.6, b3, 3, 1], [-52.4, 7.7, 10.2, b2, 3, 0], [-60, 7.5, 9.0, b1, 3, 1]].forEach(function (h) { bldg(h[0], 0, 1, h[1], h[2], h[3], h[4], h[5]); });
[[8.8, 7.2, 8.8, b1, 3, 1], [16, 7.4, 10.6, b4, 3, 0], [23.4, 7.4, 8.8, b3, 3, 1], [30.8, 7.6, 10.4, b2, 3, 0], [-16.4, 7.6, 9.6, b4, 3, 0], [-24, 7.4, 8.4, b3, 3, 1], [-31.4, 7.2, 10.9, b2, 3, 0], [-39, 7.4, 9.0, b1, 3, 1], [-47, 7.8, 10.4, b3, 3, 0], [-55, 7.8, 8.8, b2, 3, 1]].forEach(function (h) { bldg(h[0], 19.6, -1, h[1], h[2], h[3], h[4], h[5]); });
M.quad(m.tar, [-60, -0.02, 104], [60, -0.02, 104], [60, -0.02, 33], [-60, -0.02, 33], { n: [0, 1, 0], uv: [0, 0, 900, 500], sub: 12 });
[[-17, 44, 7, 7.6, b3], [-16.4, 58, 7.2, 8.8, b2], [-17.4, 73, 7, 7.4, b1], [10.4, 42, 7, 8.2, b4], [10.6, 56, 7.2, 7.4, b3], [10.2, 71, 7, 9.0, b1], [-28, 52, 8, 8.4, b4], [-29, 70, 8, 7.8, b3], [21, 50, 8, 7.8, b2], [22, 66, 8, 8.6, b4], [-17, 90, 7, 8.4, b2], [10.4, 88, 7, 7.8, b4]].forEach(function (h) { bldg(h[0], h[1], -1, h[2], h[3], h[4], 2, 0); });
[[-9.6, 37], [9.4, 36], [-10, 52], [9.8, 66], [-9.8, 67], [20, 40], [-21, 40]].forEach(function (q, n) { K.tree(M, q[0], q[1], 8.2 + (n % 3) * 0.7, 60 + n); });
[[11.4, 4.32, 1, '#6e767c'], [18.6, 4.36, 1, '#2b2f36'], [-13.4, 4.34, 1, '#5e2a26'], [-20.8, 4.36, 1, '#b9b7ae'], [-28.6, 4.36, 1, '#33363c'], [14.2, 14.66, -1, '#b9b7ae'], [-12.6, 14.62, -1, '#2f4a44'], [-20, 14.62, -1, '#7d8186'], [-29, 14.62, -1, '#33363c']].forEach(function (c) { K.park(M, OCC, c[0], c[1], c[2], c[3]); });
OCC.push([-HX, HX, 5.0, PY - 0.02, S0, P1], [-HX, -2.6, CY + 0.4, CY + 0.9, P0, P1], [2.6, HX, CY + 0.4, CY + 0.9, P0, P1], [-3.6, 3.6, 5.0, 5.66, P1, S1], [-5, 5, 3.6, 3.86, -0.6, 1.6]);
var AMB, W1 = [0.9, 1, 0.9], WM2 = [1, 0.76, 0.46];
if (NT) AMB = { c: [0.19, 0.2, 0.29], up: [0.03, 0.03, 0.05], dn: [0.02, 0.025, 0.05] };
else if (DK) { AMB = { c: [0.36, 0.33, 0.44], up: [0.0, 0.0, 0.0], dn: [0.05, 0.05, 0.1] }; light([-4000, 900, 1800], [1, 0.6, 0.42], 0.5, 1e6, {}); }
else if (env.gray) { AMB = { c: [0.6, 0.63, 0.69], up: [-0.16, -0.16, -0.16], dn: [0.08, 0.08, 0.09] }; light([2300, 2600, 3000], [1, 0.96, 0.9], 0.36, 1e6, {}); }
else { AMB = { c: [0.47, 0.52, 0.61], up: [-0.1, -0.1, -0.1], dn: [0.03, 0.03, 0.03] }; light([2300, 3000, 3000], [1, 0.93, 0.78], 0.8, 1e6, {}); }
if (LIT) {
var lk = NT ? 1 : 0.62;
[[14.6, 8.9, 4.6, 1.9, 15], [-17, 7.7, 4.9, 1.8, 15], [23, 7.7, 14.1, 1.8, 16], [-30, 7.7, 14.1, 1.6, 16]].forEach(function (q) { light([q[0], q[1], q[2]], WM2, q[3] * lk, q[4], {}); }); light([14.6, 4.6, 3.5], [1, 0.82, 0.55], 1.0 * lk, 6, { no: true });
light([-3, 2.9, 1.9], W1, 1.35 * lk, 7.5, { no: true }); light([2.6, 2.9, 1.9], W1, 1.35 * lk, 7.5, { no: true }); light([0, 1.8, 0.4], W1, 0.7 * lk, 7, { no: true });   // the station's own light, on the sidewalk
light([0, 4.25, 6.0], [1, 0.8, 0.52], 1.3 * lk, 9.5, { no: true }); light([0, 4.25, 13.0], [1, 0.8, 0.52], 1.3 * lk, 9.5, { no: true });   // under the el
[[-4.4, 3.4], [4.4, 3.4], [-4.4, 15.9], [4.4, 15.9]].forEach(function (q) { light([q[0], 1.9, q[1]], [1, 0.84, 0.6], 0.95 * lk, 4.6, { no: true }); }); light([0, 3.1, 18.0], W1, 1.5 * lk, 8, { no: true });   // a little on the concrete posts, and under the canopy across the street
for (i = 0; i < 5; i++) [-5.3, 5.3].forEach(function (x) { light([x, CY - 0.4, P1 - 2.7 - i * 4.87], [0.96, 1, 0.9], 1.8 * lk, 7.4, { no: true }); });
}
M.bake(LI, AMB, OCC); G.bake(LI, { c: LIT ? [0.5, 0.54, 0.62] : [1, 1, 1], up: [0, 0, 0], dn: [0, 0, 0] }, []);
var CL = 14.2, CP = 14.75, HW = 1.42;
var win = LIT ? '#f0ead0' : '#2b343c', win2 = LIT ? '#cfc6a4' : '#56646f';
m.side = { t: paint(512, 128, function (x, w, h) {   // 0.55 to 3.1 over the rails
var px = w / CL, py = h / 2.55, q; R(x, '#b3b7b8', 0, 0, w, h); for (q = 0; q < 60; q++) { x.globalAlpha = 0.18; R(x, q % 2 ? '#d5d9da' : '#8f9496', r() * w, r() * h * 0.55, 10 + r() * 50, 1); } x.globalAlpha = 1;
for (q = 68; q < 118; q += 4) { R(x, '#d0d4d5', 0, q, w, 1); R(x, '#8b9092', 0, q + 2, w, 1); } R(x, '#8f9496', 0, 62, w, 2); R(x, '#5a5e60', 0, h - 6, w, 6); R(x, '#cfd3d4', 0, 0, w, 4); R(x, '#8f9496', 0, 6, w, 1);
function pane(a, b, y0, y1) { R(x, '#6f7476', a * px - 2, y0 - 2, (b - a) * px + 4, y1 - y0 + 4); R(x, '#14181c', a * px, y0, (b - a) * px, y1 - y0); R(x, win, a * px + 1, y0 + 2, (b - a) * px - 2, y1 - y0 - 3); R(x, win2, a * px + 1, y0 + 2, (b - a) * px - 2, (y1 - y0) * 0.34); }
pane(0.35, 0.95, 16, 50); pane(1.7, 2.75, 16, 52); pane(4.95, 5.95, 16, 52); pane(6.2, 7.95, 16, 52); pane(8.2, 9.25, 16, 52); pane(11.4, 12.5, 16, 52); pane(13.2, 13.85, 16, 50); R(x, '#141416', 6.6 * px, 17, 0.9 * px, 9); R(x, '#ff5fb0', 6.7 * px, 19, 0.7 * px, 5);
}) };
function glowing(w2, h2, panes) {
return { lit: true, c: [0.98, 0.95, 0.82], t: paint(w2, h2, function (x, w, h) {
x.clearRect(0, 0, w, h);
panes.forEach(function (p) {
var a = p[0], b = p[1], y0 = p[2], y1 = p[3], q, H2 = y1 - y0; x.save(); x.beginPath(); x.rect(a, y0, b - a, H2); x.clip();
R(x, '#e4dfc8', a, y0, b - a, H2); R(x, '#f8f6e8', a, y0, b - a, 7); R(x, '#cfcab4', a, y0 + 7, b - a, 2);
for (q = Math.floor(a / 60) * 60; q < b; q += 60) { R(x, '#a9a797', q + 6, y0 + 15, 46, 30); R(x, '#262b38', q + 8, y0 + 17, 42, 26); R(x, '#3a4152', q + 8, y0 + 36, 42, 7); }
for (q = a - 6; q < b; q += 23) { R(x, '#3a5488', q, y1 - 17, 19, 20); R(x, '#5570a4', q, y1 - 17, 19, 2); }
R(x, '#c9a63e', (a + b) / 2 + 7, y0, 2, H2);
for (q = a + 2; q < b - 14; q += 23) if (r() < 0.4) {
var c = pk(r, ['#3a2f2c', '#2b3040', '#4a3a34', '#5a3030', '#3c4438']), sk = pk(r, ['#8b6148', '#a87a58', '#6b4a38']), cx = q + 7, top = y1 - 34 - r() * 5;
x.fillStyle = c; x.beginPath(); x.moveTo(cx - 10, y1); x.lineTo(cx - 9, top + 17); x.quadraticCurveTo(cx - 8, top + 13, cx - 3, top + 12); x.lineTo(cx + 3, top + 12); x.quadraticCurveTo(cx + 8, top + 13, cx + 9, top + 17); x.lineTo(cx + 10, y1); x.fill();
R(x, sh(sk, 0.8), cx - 2, top + 9, 4, 5); x.fillStyle = sk; x.beginPath(); x.ellipse(cx, top + 5, 4.4, 5.8, 0, 0, 7); x.fill(); x.fillStyle = pk(r, ['#1d1614', '#2a1e18', '#14110f']); x.beginPath(); x.ellipse(cx, top + 2, 5, 4.4, 0, 3.14, 6.3); x.fill(); R(x, x.fillStyle, cx - 5, top + 1, 2, 4 + r() * 6); R(x, x.fillStyle, cx + 3, top + 1, 2, 4 + r() * 6);
}
x.restore();
});
}) };
}
var PXM = 1024 / CL; m.sideL = glowing(1024, 256, [[0.35, 0.95], [1.7, 2.75], [4.95, 5.95], [6.2, 6.58], [7.52, 7.95], [8.2, 9.25], [11.4, 12.5], [13.2, 13.85]].map(function (q) { return [q[0] * PXM + 2, q[1] * PXM - 2, 36, 102]; }).concat([[6.58 * PXM, 7.52 * PXM, 56, 102]])); m.leafL = glowing(128, 256, [[16, 48, 32, 130], [80, 112, 32, 130]]);
m.leaf = { t: paint(64, 128, function (x, w, h) { R(x, '#a9adaf', 0, 0, w, h); R(x, '#c5c9ca', 0, 0, w, 3); [0, 32].forEach(function (a) { R(x, '#7f8486', a, 0, 1, h); R(x, '#14181c', a + 7, 14, 18, 52); R(x, win, a + 8, 16, 16, 49); R(x, win2, a + 8, 16, 16, 16); }); R(x, '#2a2d2f', 31, 0, 2, h); }) };
function front(tail, dest) {
return { t: paint(256, 256, function (x, w, h) {   // 0.6 to 3.42 over the rails, straight on
R(x, '#d3d6d6', 0, 0, w, h); R(x, '#bfc3c4', 0, 196, w, 60); R(x, '#9ea3a5', 0, 194, w, 2);
[[14, 74, 50, 150], [104, 152, 44, 196], [178, 244, 46, 152]].forEach(function (q, n) { R(x, '#6f7577', q[0] - 3, q[2] - 3, q[1] - q[0] + 6, q[3] - q[2] + 6); R(x, n - 1 ? '#0f1316' : '#aeb3b5', q[0], q[2], q[1] - q[0], q[3] - q[2]); }); R(x, '#0f1316', 112, 56, 32, 66); if (LIT) R(x, '#6d6a58', 114, 58, 28, 40); else { R(x, '#3d4a54', 18, 54, 52, 26); R(x, '#3d4a54', 182, 50, 58, 28); } R(x, '#83888a', 98, 40, 3, 160); R(x, '#83888a', 155, 40, 3, 160); R(x, '#6f7577', 144, 128, 4, 10);
R(x, '#ffb52e', 186, 52, 34, 0.1);
R(x, '#141416', 70, 10, 76, 28); R(x, '#d23f86', 72, 13, 72, 22);
[[26, '#d23b32'], [44, '#e8e6dc'], [160, '#2f6fbd'], [180, '#d9692a'], [200, '#e8e6dc'], [222, '#d23b32']].forEach(function (q) { x.fillStyle = '#3b3f42'; x.beginPath(); x.arc(q[0], 25, 8, 0, 7); x.fill(); x.fillStyle = q[1]; x.beginPath(); x.arc(q[0], 25, 6, 0, 7); x.fill(); });
[[30, 172], [54, 172], [200, 172], [226, 172]].forEach(function (q, n) { x.fillStyle = '#4a4e50'; x.beginPath(); x.arc(q[0], q[1], 11, 0, 7); x.fill(); x.fillStyle = tail ? '#ff3a28' : '#fff6da'; x.beginPath(); x.arc(q[0], q[1], 8, 0, 7); x.fill(); });
}) };
}
function destSign(s) { return { mode: 1, fine: true, lit: true, bias: 0.002, t: paint(256, 64, function (x, w, h) { R(x, '#b92a70', 0, 0, w, h); put(x, s, w / 2, h / 2 + 3, 58, '#ffffff', 'center', w - 12); }) }; }
var IN = LIT ? 1 : 0.66; function inside(t, k) { return { t: t.t || t, lit: true, two: true, c: [IN * k, IN * k * 0.99, IN * k * 0.94] }; }
m.iFar = inside(paint(256, 128, function (x, w, h) { R(x, '#d8d6ca', 0, 0, w, h); R(x, '#efeee4', 0, 0, w, 14); R(x, '#b9b8ae', 0, 14, w, 2); [[10, 74], [92, 164], [182, 246]].forEach(function (q) { R(x, '#8d9190', q[0] - 3, 27, q[1] - q[0] + 6, 46); R(x, LIT ? '#10131b' : '#c4d3dc', q[0], 30, q[1] - q[0], 40); R(x, LIT ? '#2b3040' : '#93a58f', q[0], 58, q[1] - q[0], 12); R(x, '#8d9190', q[0], 40, q[1] - q[0], 1); }); R(x, '#c5c3b6', 0, 78, w, 50); }), 0.92);
m.iFloor = inside(K.flat('#5f6163', 60), 0.8); m.iCeil = inside(paint(64, 32, function (x, w, h) { R(x, '#d9d8cd', 0, 0, w, h); R(x, '#ffffff', 0, 12, w, 8); }), 1.05); m.iSeat = inside(K.flat('#33508a', 40), 0.95); m.iSeatD = inside(K.flat('#263d6b', 40), 0.85); m.iEnd = inside(K.flat('#b4b3a8', 40), 0.7); m.iJamb = inside(K.flat('#777c7e', 40), 0.8); m.iDoor = inside(paint(32, 64, function (x, w, h) { R(x, '#8d9190', 0, 0, w, h); R(x, '#a5a9a8', 3, 3, w - 6, h - 3); R(x, LIT ? '#141821' : '#5d6a70', 8, 9, w - 16, 26); }), 0.8); m.iPole = inside(K.flat('#d5b23c', 20), 1);
function hollow(C, DR, n) {
var x0 = 0.07 - HW, x1 = HW - 0.02, z0 = -6.5, z1 = 6.5, y0 = 0.98, y1 = 2.98, q, c;
for (q = 0; q < 3; q++) { c = z0 + q * 13 / 3; C.quad(m.iFar, [x0, y0, c + 13 / 3], [x0, y0, c], [x0, y1, c], [x0, y1, c + 13 / 3], { n: [1, 0, 0], sub: 20 }); C.quad(m.iCeil, [x0, y1, c], [x1, y1, c], [x1, y1, c + 13 / 3], [x0, y1, c + 13 / 3], { n: [0, -1, 0], uv: [0, 0, 32, 64], sub: 20 }); }
C.quad(m.iFloor, [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], { n: [0, 1, 0], uv: [0, 0, 60, 260], sub: 20 });
[z0, z1].forEach(function (z) { C.quad(m.iEnd, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { n: [0, 0, z > 0 ? -1 : 1], sub: 20 }); C.quad(m.iDoor, [-0.36, y0, z * 0.998], [0.36, y0, z * 0.998], [0.36, y1 - 0.14, z * 0.998], [-0.36, y1 - 0.14, z * 0.998], { n: [0, 0, z > 0 ? -1 : 1], sub: 20 }); });
function seats(x, s, a, b) { for (var c = a + 0.32; c < b - 0.2; c += 0.62) { C.box(m.iSeat, s > 0 ? x : x - 0.46, s > 0 ? x + 0.46 : x, y0 + 0.36, y0 + 0.44, c - 0.28, c + 0.28, {}); C.box(m.iSeat, s > 0 ? x : x - 0.1, s > 0 ? x + 0.1 : x, y0 + 0.44, y0 + 0.92, c - 0.28, c + 0.28, {}); } C.box(m.iSeatD, s > 0 ? x : x - 0.36, s > 0 ? x + 0.36 : x, y0, y0 + 0.36, a, b, {}); }
[[z0, -3.7], [-2.0, 2.45], [4.15, z1]].forEach(function (g) { seats(x0, 1, g[0], g[1]); seats(x1, -1, g[0], g[1]); });
[-3.85, -1.85, 0.2, 2.3, 4.3].forEach(function (z, k) { var x = k % 2 ? -0.62 : 0.62; C.chain(m.iPole, [[x, y0, z], [x, y1, z]], [0.022, 0.022], 5, {}); }); [-0.55, 0.55].forEach(function (x) { C.chain(m.iPole, [[x, 2.72, z0], [x, 2.72, z1]], [0.016, 0.016], 4, { axis: [0, 1, 0] }); });
DR.forEach(function (d) { d.forEach(function (z) { C.box(m.iJamb, HW - 0.12, HW, y0, y1, z - 0.03, z + 0.03, {}); }); });
var B = window.__vicBodies, PP = env.cold ? B.COATS : B.CROWD;
[[-0.5, -1.35, 0.5, 'phone'], [x0 + 0.3, 0.95 + (n % 3) * 0.62, 0, 'sit'], [x0 + 0.3, 5.0, 0, 'sit'], [x1 - 0.3, -0.7, 3.14159, 'sit']].forEach(function (p, k) { if ((n + k) % 4 > 2) return; var e = C.n; B.build(C, PP[(n * 5 + k * 3) % 12], p[3], n * 2.3 + k, n * 3.1 + k, { seat: 0.42, far: true }); C.place(e, p[0], y0, p[1], p[2], 1); });
}
m.under = K.flat('#26241f', 60); m.trk = K.flat('#3b352c', 80); m.rf = K.flat('#a4a8a8', 90); m.rust = K.flat('#b4552a', 70); m.logo = { two: true, t: paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#f0f0ee'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); x.fillStyle = '#1d4f9c'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); put(x, 'cta', 32, 31, 26, '#ffffff', 'center'); }) };
function carBody(end, open, dest, num) {
var C = E.mesh(), h = CL / 2, y0 = 0.55, y1 = 3.1;
[1, -1].forEach(function (s) {
var DR = [[-3.55, -2.15], [2.6, 4.0]];
function skin(mt, x, a, b, c, d) { var W0 = mt.t.width, H0 = mt.t.height, u0 = (h - a) / CL * W0, u1 = (h - b) / CL * W0; if (s < 0) { u0 = W0 - u0; u1 = W0 - u1; var sw = u0; u0 = u1; u1 = sw; sw = a; a = b; b = sw; } C.quad(mt, [s * x, c, a], [s * x, c, b], [s * x, d, b], [s * x, d, a], { n: [s, 0, 0], uv: [u0, (y1 - d) / (y1 - y0) * H0, u1, (y1 - c) / (y1 - y0) * H0], sub: 20 }); }
[[m.side, HW, 1], [m.sideL, HW + 0.006, LIT]].forEach(function (q) { if (!q[2]) return; if (open * s > 0) { skin(q[0], q[1], h, 4.0, y0, y1); skin(q[0], q[1], 2.6, -2.15, y0, y1); skin(q[0], q[1], -3.55, -h, y0, y1); if (q[2] * 1 > 0) if (!(q[1] > HW)) DR.forEach(function (d) { skin(q[0], q[1], d[1], d[0], y0, 0.98); skin(q[0], q[1], d[1], d[0], 2.98, y1); }); } else skin(q[0], q[1], h, -h, y0, y1); });
if (open * s > 0) hollow(C, DR, num);
DR.forEach(function (d) {
var o = open * s > 0, a = d[0], b = d[1]; if (!o) C.quad(m.leaf, [s * (HW + 0.012), 0.98, s > 0 ? b : a], [s * (HW + 0.012), 0.98, s > 0 ? a : b], [s * (HW + 0.012), 2.98, s > 0 ? a : b], [s * (HW + 0.012), 2.98, s > 0 ? b : a], { n: [s, 0, 0], sub: 20 });
if (LIT) if (!o) C.quad(m.leafL, [s * (HW + 0.018), 0.98, s > 0 ? b : a], [s * (HW + 0.018), 0.98, s > 0 ? a : b], [s * (HW + 0.018), 2.98, s > 0 ? a : b], [s * (HW + 0.018), 2.98, s > 0 ? b : a], { n: [s, 0, 0], sub: 20 });
if (o) [[a - 0.62, a + 0.04, 0], [b - 0.04, b + 0.62, 32]].forEach(function (q) { C.quad(m.leaf, [s * (HW + 0.03), 0.98, s > 0 ? q[1] : q[0]], [s * (HW + 0.03), 0.98, s > 0 ? q[0] : q[1]], [s * (HW + 0.03), 2.98, s > 0 ? q[0] : q[1]], [s * (HW + 0.03), 2.98, s > 0 ? q[1] : q[0]], { n: [s, 0, 0], uv: [q[2], 0, q[2] + 32, 128], sub: 20 }); });
});
[[HW, 3.1, HW - 0.12, 3.3], [HW - 0.12, 3.3, HW - 0.5, 3.45], [HW - 0.5, 3.45, 0, 3.52]].forEach(function (q) { var dx = q[2] - q[0], dy = q[3] - q[1], l = Math.hypot(dx, dy); C.quad(m.rf, [s * q[0], q[1], s * h], [s * q[0], q[1], -s * h], [s * q[2], q[3], -s * h], [s * q[2], q[3], s * h], { n: [s * dy / l, -dx / l, 0], sub: 20 }); });
C.quad(m.under, [s * (HW - 0.12), 0.2, s * h * 0.96], [s * (HW - 0.12), 0.2, -s * h * 0.96], [s * (HW - 0.05), 0.56, -s * h * 0.96], [s * (HW - 0.05), 0.56, s * h * 0.96], { n: [s, 0, 0], sub: 20 });
[-4.6, 4.6].forEach(function (z) { C.box(m.trk, s * 0.8 - 0.1, s * 0.8 + 0.1, 0.22, 0.5, z - 1.1, z + 1.1, {}); [-0.85, 0.85].forEach(function (d) { C.chain(m.trk, [[s * 0.68, 0.36, z + d], [s * 0.8, 0.36, z + d]], [0.36, 0.36], 9, { axis: [0, 1, 0], cap: true }); }); });
if (end) C.quad(m.logo, [s * (HW + 0.014), 0.98, end * (h - 0.75) - s * 0.24], [s * (HW + 0.014), 0.98, end * (h - 0.75) + s * 0.24], [s * (HW + 0.014), 1.46, end * (h - 0.75) + s * 0.24], [s * (HW + 0.014), 1.46, end * (h - 0.75) - s * 0.24], { n: [s, 0, 0] });
});
C.box(m.gray, -0.9, 0.9, 3.45, 3.68, -2.6, 2.6, {}); C.quad(m.under, [-HW, 0.3, -h], [HW, 0.3, -h], [HW, 0.3, h], [-HW, 0.3, h], { n: [0, -1, 0], sub: 20 });
[1, -1].forEach(function (e) {
if (end * e > 0) {
var f = front(e < 0, dest), T = [[-HW, 0], [-0.62, 0.24], [0.62, 0.24], [HW, 0]], k; for (k = 0; k < 3; k++) { var p = T[k], q = T[k + 1], nn = [(p[1] - q[1]) * -1, 0, 1], u0 = (p[0] + HW) / (2 * HW) * 256, u1 = (q[0] + HW) / (2 * HW) * 256, l = Math.hypot(nn[0], 1); nn = [k > 1 ? 0.3 : (k ? 0 : -0.3), 0, 1]; C.quad(f, [e * p[0], 0.6, e * (h + p[1])], [e * q[0], 0.6, e * (h + q[1])], [e * q[0], 3.42, e * (h + q[1] - 0.06)], [e * p[0], 3.42, e * (h + p[1] - 0.06)], { n: [nn[0] * e, 0, e], uv: [256 - u0, 0, 256 - u1, 256], sub: 20 }); }
C.quad(m.rf, [-HW, 3.1, e * h], [HW, 3.1, e * h], [0.62, 3.5, e * (h - 0.05)], [-0.62, 3.5, e * (h - 0.05)], { n: [0, 0.6, e] }); C.quad(m.rf, [e * -HW, 3.42, e * (h - 0.06)], [e * HW, 3.42, e * (h - 0.06)], [e * 0.6, 3.52, e * (h - 0.5)], [e * -0.6, 3.52, e * (h - 0.5)], { n: [0, 1, 0.2 * e] });
C.box(m.under, -1.25, 1.25, 0.34, 0.62, e > 0 ? h - 0.1 : -h - 0.3, e > 0 ? h + 0.3 : -h + 0.1, {}); C.box(m.rust, -0.55, 0.55, 0.16, 0.4, e > 0 ? h + 0.2 : -h - 0.42, e > 0 ? h + 0.42 : -h - 0.2, {}); C.box(m.trk, -0.12, 0.12, 0.36, 0.52, e > 0 ? h + 0.3 : -h - 0.7, e > 0 ? h + 0.7 : -h - 0.3, {});
} else { C.quad(m.under, [e * -HW, 0.4, e * h], [e * HW, 0.4, e * h], [e * HW, 3.1, e * h], [e * -HW, 3.1, e * h], { n: [0, 0, e] }); C.quad(m.under, [e * -HW, 3.1, e * h], [e * HW, 3.1, e * h], [e * (HW - 0.5), 3.45, e * h], [e * (0.5 - HW), 3.45, e * h], { n: [0, 0, e] }); }
});
return C;
}
function signs(end, mt) {
var C = E.mesh(), h = CL / 2; [1, -1].forEach(function (s) { var x = s * (HW + 0.014), c = s * 0.05; C.quad(mt, [x, 2.52, c - s * 0.44], [x, 2.52, c + s * 0.44], [x, 2.76, c + s * 0.44], [x, 2.76, c - s * 0.44], { n: [s, 0, 0] }); });
if (end > 0) C.quad(mt, [0.61, 3.03, h + 0.26], [-0.17, 3.03, h + 0.26], [-0.17, 3.28, h + 0.255], [0.61, 3.28, h + 0.255], { n: [0, 0, 1] });
return C;
}
var RUN = [{ dir: -1, x: TX, dest: 'Loop', at: 3 }, { dir: 1, x: -TX, dest: '54/Cermak', at: 44 }], LOOP = 82, SK = LI.filter(function (q) { return q.r > 1e5; }).map(function (q) { return { p: q.p, c: [q.c[0] * 0.55, q.c[1] * 0.55, q.c[2] * 0.55], r: q.r }; });
if (LIT) SK = SK.concat([{ p: [0, 9, 0], c: [0.5, 0.52, 0.46], r: 60 }, { p: [-9, 8.6, 4], c: [0.5, 0.52, 0.46], r: 40 }, { p: [9, 8.6, 4], c: [0.5, 0.52, 0.46], r: 40 }]); else SK = SK.concat([{ p: [-6, 10, 40], c: [0.2, 0.2, 0.2], r: 200 }]);
var TA = { c: AMB.c.map(function (v) { var g = (AMB.c[0] + AMB.c[1] + AMB.c[2]) / 3; return (v + g * 2) / 3 * (LIT ? 1.15 : 1.22); }), up: [-0.05, -0.05, -0.05], dn: [0.06, 0.06, 0.06] };   // steel is grayer and brighter than the shade around it
RUN.forEach(function (t) {
t.sets = [0, 1].map(function (open) { return [0, 1, 2, 3].map(function (n) { var C = carBody(n ? (n > 2 ? -1 : 0) : 1, open ? 1 : 0, t.dest, n + (t.dir > 0 ? 0 : 5)), B = E.mesh(); B.append(C); B.place(0, t.x, TR, 0, t.dir > 0 ? 1.5708 : -1.5708, 1); B.bake(SK, TA, []); return B; }); });
var DS = destSign(t.dest); t.signs = [0, 1, 2, 3].map(function (n) { var C = signs(n ? 0 : 1, DS); C.place(0, t.x, TR, 0, t.dir > 0 ? 1.5708 : -1.5708, 1); return C; });
t.stop = t.dir > 0 ? P1 - 1.2 : P0 + 0.6;   // where the nose stops
});
function toGo(s) { var v = 13, a = 1.45, b = v / a, d = v * v / 2 / a; if (s < 0) return 1e3; if (s < 5) return d + (5 - s) * v; s -= 5; if (s < b) { s = b - s; return a * s * s / 2; } s -= b; if (s < 11) return 0; s -= 11; return -0.55 * s * s; }
function run(D, t, late) {
passers.forEach(function (w) { var d = ((t - w.at) % w.every + w.every) % w.every * 1.25, p = w.p; p.away = d > w.len; if (p.away) return; p.x = w.from + w.dir * d; K.shadow(late, p.x, p.z, 0.36, 0.36, 0.014); });
RUN.forEach(function (q) {
var s = (t - q.at) % LOOP; if (t < q.at) return; var g = toGo(s); q.on = false; if (g > 130 || g < -160) return; q.on = true;
var nose = q.stop - q.dir * g, open = Math.abs(g) < 0.001 ? (s > 5 + 13 / 1.45 + 1 ? s < 5 + 13 / 1.45 + 10 : false) : false, set = q.sets[open ? 1 : 0]; q.nose = nose; q.v = Math.abs(toGo(s + 0.1) - g) / 0.1;
for (var n = 0; n < 4; n++) { var c = nose - q.dir * (CL / 2 + n * CP); if (c > S1 + 4 || c < S0 - 8) continue; var f = D.n; D.append(set[n]); D.slide(f, c); f = late.n; late.append(q.signs[n]); late.slide(f, c); }
});
}
function loud(c) { var m = 0; RUN.forEach(function (q) { if (!q.on) return; var a = q.nose, b = q.nose - q.dir * CP * 4, lo = Math.min(a, b), hi = Math.max(a, b), dz = c.z < lo ? lo - c.z : (c.z > hi ? c.z - hi : 0), d = Math.hypot(c.x - q.x, c.y - TR, dz); m = Math.max(m, (0.16 + 0.84 * Math.min(1, q.v / 13)) / (1 + d * d / 260)); }); return m; }
function wash(t, glow) { if (!LIT) return; RUN.forEach(function (q) { if (!q.on) return; var e = q.nose + q.dir * 0.3, b = q.nose - q.dir * (CP * 4 - 0.2); [-0.9, 0.9].forEach(function (d) { if (e < S1) glow(q.x + d, TR + 1.5, e, 0.55, [255, 246, 215], 0.6); if (b < S1) glow(q.x + d, TR + 1.5, b, 0.35, [255, 60, 40], 0.5); }); if (e < S1) glow(q.x, TR + 3.2, e, 0.5, [255, 95, 176], 0.35); }); }
var passers = [], N = A.people, UP = 1.5708, W = env.cold ? 'w' : 'c', SL = LIT ? [{ p: [0, 2.9, 1.8], c: [1.2, 1.3, 1.15], r: 6 }] : null, PL = LIT ? [{ p: [-5.3, 9.6, 6], c: [1.2, 1.25, 1.1], r: 7 }, { p: [5.3, 9.6, 6], c: [1.2, 1.25, 1.1], r: 7 }] : null;
A.friend({ x: 3.1, z: 1.5, face: 1.35, y0: 0, lamps: SL, body: { look: W + '4', pose: env.cold ? 'cold' : 'phone', s: 5 } });
A.friend({ x: -5.7, z: 6.3, face: -1.1, y0: PY, view: [-6.62, 2.75, PY + 1.55, -4.55, 7.3, PY + 1.22, 250], lamps: PL, body: { look: W + '9', pose: env.cold ? 'hug' : 'pockets', s: 12 } });
function reg(x, z, y0, face, look, pose, y, lamps) { N.push({ id: 'rider' + N.length, name: '', x: x, z: z, y0: y0, face: face, hh: 1.7, lamps: lamps, body: { look: W + look, pose: pose, s: N.length * 3.7 + 1, y: y || {} } }); }
reg(-3.9, 1.4, 0, 0.2, 7, 'phone', {}, SL); reg(9.9, 1.3, 0, 2.0, 2, env.cold ? 'pockets' : 'talk'); reg(10.5, 1.75, 0, -2.2, 6, env.cold ? 'hug' : 'stand'); reg(-10.4, 17.3, 0, -1.2, 11, 'pockets');
reg(5.2, 9.1, PY, 3.0, 3, 'phone', {}, PL); reg(6.62, 11.6, PY, 3.14, 8, 'sit', { seat: 0.44 }, PL); reg(5.5, 14.6, PY, 2.7, 1, env.cold ? 'cold' : 'crossed', {}, PL); reg(-6.66, 12.0, PY, 0, 10, 'sit', { seat: 0.44 }, PL); reg(-5.2, 15.4, PY, 0.5, 0, 'pockets', {}, PL);
function passer(from, dir, len, z, look, at, every, lamps) { reg(from, z, 0, dir > 0 ? 0 : 3.14159, look, 'walk', {}, lamps); var p = N[N.length - 1]; p.walks = true; passers.push({ p: p, from: from, dir: dir, len: len, at: at, every: every }); }
N.forEach(function (p) { if (p.body.y) if (p.body.y.seat) return; K.shadow(M, p.x, p.z, 0.42, 0.42, (p.y0 || 0) + 0.014); });
passer(31, -1, 78, 0.62, 5, -13, 96, SL); passer(-46, 1, 80, 18.3, 8, -34, 118, LIT ? [{ p: [0, 2.9, 17.6], c: [1.2, 1.25, 1.1], r: 7 }] : null);
var TRF = K.traffic(LI, AMB);
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, dry: [[-HX, -2.5, CY + 0.6, P0, P1], [2.5, HX, CY + 0.6, P0, P1], [-HX, HX, 5.0, S0, S1], [-5, 5, 3.7, -0.6, 1.6]], roadY: K.ROAD, dz: 5.5, mover: TRF.mover, clear: TRF.clear, run: run, wash: wash, loud: loud,
shots: [
{ n: L('bajo el tren', 'under the el'), cam: [28.0, 9.6, 1.7, 0, 8.7, 5.0, 244] },
{ n: L('la entrada', 'the entrance'), cam: [4.9, 5.6, 1.6, -0.8, -0.7, 2.2, 250] },
{ n: L('el andén', 'the platform'), cam: [-4.7, 0.6, 8.5, -0.3, 20, 8.2, 262] }
],
info: { spawn: [-6, 4, 0], x0: X0 + 4, x1: X1, spots: {}, looks: [] }
};
};
})();
(function () {
if (window.__vicPark) return;
window.__vicPark = function (A) {
var E = A.E, env = A.env, K = window.__vicKit(E, env), B = window.__vicBodies, m = K.m, R = K.R, sh = K.sh, paint = K.paint, speck = K.speck, pk = K.pk, r = K.rng(1824), L = A.L;
var M = E.mesh(), G = E.mesh(), LI = [], OCC = [], GLO = [], NT = env.night, DK = env.dusk, LIT = NT ? true : DK, BARE = env.bare, SNOW = env.snow, i, k;
var FALL = env.mo > 9 ? env.mo < 11 : false, H = env.h, PLAY = H > 6 ? H < 22 : false, BAD = env.rain > 0 ? true : env.falls > 1, WARM = !env.cold, FLOOD = NT ? (H > 15 ? H < 23 : false) : DK;
function light(p, c, q, rad, o) { var l = { p: p, c: [c[0] * q, c[1] * q, c[2] * q], r: rad }; if (o) for (var a in o) l[a] = o[a]; LI.push(l); return l; }
var SHOTS = [
{ n: L('la entrada de la 18', 'the 18th st entrance'), cam: [-84.6, 9.6, 1.7, -78.5, 60, 3.3, 236] },
{ n: L('los caminos', 'the paths'), cam: [-63.5, 66.2, 1.65, -36, 73.5, 2.3, 226] },
{ n: L('la casa del parque', 'the fieldhouse'), cam: [-35.2, 99.6, 1.7, -46.4, 112.6, 3.5, 196] },
{ n: L('las canchas', 'the fields'), cam: [-184.5, 95.5, 2.7, -140, 72, 4.6, 214] },
{ n: L('el museo', 'the museum'), cam: [-165.6, 215.4, 1.65, -170.7, 203, 3.0, 212], who: ['visita'], spot: 'museum' },
{ n: L('los juegos', 'the playground'), cam: [-28.5, 197.6, 1.55, -45, 192.3, 1.9, 205] },
{ n: '18th & wood', cam: [1.2, 38, 1.75, -12.6, 3, 3.9, 236] },
{ n: L('la parada', 'the bus stop'), cam: [-17.0, 9.7, 1.6, -14.4, 20, 2.0, 212] },
{ n: L('las barras', 'the bars'), cam: [-16.1, 33.2, 1.5, -15.7, 19, 1.85, 236], who: ['barras'] },
{ n: L('la barra', 'the bar'), cam: [-17.8, 26.52, 1.62, -17.8, 20, 4.2, 172], room: true, exit: 8, then: 'barra', back: L('soltar la barra', 'let go of the bar'), about: L('las manos en la barra, los árboles y la 18 enfrente', 'hands on the bar, the trees and 18th street ahead') }
];
function near(x, z) { var d = 1e9; SHOTS.forEach(function (s) { d = Math.min(d, Math.hypot(s.cam[0] - x, s.cam[1] - z)); }); return d; }
function T(w, h, f, o) { var q = { t: paint(w, h, f) }; if (o) for (var a in o) q[a] = o[a]; return q; }
var GR = SNOW ? '#d9dee5' : (BARE ? (env.mo < 4 ? '#848052' : '#7f7f4c') : (FALL ? '#73803f' : '#5c7c3a'));
m.grass = T(128, 128, function (x, w, h) {
R(x, GR, 0, 0, w, h); for (var q = 0; q < 2600; q++) { x.globalAlpha = 0.55; R(x, sh(GR, 0.72 + r() * 0.5), r() * w, r() * h, 1, 1 + r() * 3); } x.globalAlpha = 1;
for (q = 0; q < 12; q++) { x.globalAlpha = 0.16; R(x, SNOW ? '#8f9076' : '#8a7a4c', r() * w, r() * h, 6 + r() * 22, 4 + r() * 12); } x.globalAlpha = 1;
if (SNOW) for (q = 0; q < 90; q++) R(x, '#a39f7c', r() * w, r() * h, 1, 2); if (FALL) for (q = 0; q < 170; q++) R(x, pk(r, ['#c08a34', '#a8632a', '#d0a544', '#8a5a2c']), r() * w, r() * h, 2, 1 + r() * 2);
});
function blob(col, n, dens) { return T(128, 128, function (x, w, h) { x.clearRect(0, 0, w, h); for (var q = 0; q < n; q++) { var a = r() * 6.28, d = Math.pow(r(), 0.7) * 58; x.globalAlpha = dens * (1.1 - d / 64); R(x, sh(col, 0.8 + r() * 0.4), 64 + Math.cos(a) * d - 4, 64 + Math.sin(a) * d - 4, 3 + r() * 9, 3 + r() * 7); } x.globalAlpha = 1; }, { mode: 1, bias: 0.003 }); }
m.bald = blob(SNOW ? '#b9b4a8' : '#6e5a44', 420, 0.62); m.tuft = blob(SNOW ? '#eef1f5' : '#648a3a', 160, 0.8);
m.dap = T(128, 128, function (x, w, h) {
x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(20,24,34,1)'; x.strokeStyle = 'rgba(20,24,34,1)'; var q, a, d;
if (BARE) { (function br(px2, py2, an, len, lv) { if (lv > 5) return; var ex = px2 + Math.cos(an) * len, ey = py2 + Math.sin(an) * len; x.globalAlpha = 0.75; x.lineWidth = Math.max(1, 5 - lv); x.beginPath(); x.moveTo(px2, py2); x.lineTo(ex, ey); x.stroke(); br(ex, ey, an + 0.3 + r() * 0.35, len * 0.74, lv + 1); br(ex, ey, an - 0.3 - r() * 0.35, len * 0.74, lv + 1); })(124, 124, 3.93, 38, 0); }
else for (q = 0; q < 330; q++) { a = r() * 6.28; d = Math.sqrt(r()) * 58; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2 + r() * 6, 2 + r() * 4, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
}, { mode: 1, a: LIT ? 0.16 : (env.gray ? 0.24 : (BARE ? 0.34 : 0.5)), lit: true, bias: 0.004 });
m.path = T(128, 128, function (x, w, h) { var c = SNOW ? '#b3b2ae' : '#b4aea0'; R(x, c, 0, 0, w, h); speck(x, w, h, c, 700, r, 0.88, 1.07, 3); R(x, sh(c, 0.76), 0, 0, w, 1); R(x, sh(c, 0.76), 0, 64, w, 1); R(x, sh(c, 0.76), 0, 0, 1, h); if (SNOW) for (var q = 0; q < 60; q++) R(x, '#dde1e6', r() * w, r() * h, 2 + r() * 12, 1 + r() * 4); }, { bias: 0.003 });
if (env.wet) (function () { var x = m.path.t.getContext('2d'); x.fillStyle = 'rgba(10,14,22,0.34)'; x.fillRect(0, 0, 128, 128); x = m.grass.t.getContext('2d'); x.fillStyle = 'rgba(8,16,18,0.2)'; x.fillRect(0, 0, 128, 128); })();
m.chips = T(128, 128, function (x, w, h) { var c = SNOW ? '#cfd2d4' : '#a58460'; R(x, c, 0, 0, w, h); for (var q = 0; q < 2400; q++) R(x, sh(c, 0.7 + r() * 0.55), r() * w, r() * h, 1 + r() * 3, 1 + r()); }, { bias: 0.003 });
m.turf = T(128, 128, function (x, w, h) { var c = SNOW ? '#d3d9de' : '#3f8347'; R(x, c, 0, 0, w, 64); R(x, sh(c, SNOW ? 1.02 : 1.1), 0, 64, w, 64); for (var q = 0; q < 1500; q++) { x.globalAlpha = 0.5; R(x, sh(c, 0.8 + r() * 0.4), r() * w, r() * h, 1, 2); } x.globalAlpha = 1; }, { bias: 0.003 });
function thin(c) { return SNOW ? T(32, 32, function (x, w, h) { x.clearRect(0, 0, w, h); for (var q = 0; q < 190; q++) R(x, c, r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); }, { bias: 0.006 }) : { t: K.flat(c, 50).t, bias: 0.006 }; }
m.wl = thin('#ecebe4'); m.wl.bias = 0.008; m.blueT = thin('#2a47a6'); m.redT = thin('#c9303a'); m.redT.bias = 0.0065; m.clay = thin('#a3422e'); m.clay.bias = 0.005;
m.court = T(64, 64, function (x, w, h) { var c = SNOW ? '#bfc2c4' : '#77787a'; R(x, c, 0, 0, w, h); speck(x, w, h, c, 260, r, 0.85, 1.12, 4); }, { bias: 0.004 }); m.tennis = T(64, 64, function (x, w, h) { var c = SNOW ? '#c4cac8' : '#4a7560'; R(x, c, 0, 0, w, h); speck(x, w, h, c, 260, r, 0.88, 1.1, 4); }, { bias: 0.004 });
var fT = paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); for (var q = 0; q < 8; q++) { R(x, '#17181b', q * 8 + 2, 2, 2, 62); R(x, '#34363b', q * 8 + 2, 2, 1, 50); } R(x, '#17181b', 0, 5, w, 3); R(x, '#3a3c42', 0, 5, w, 1); R(x, '#17181b', 0, 55, w, 3); });
m.fence = { t: fT, two: true }; m.fenceF = { t: fT, two: true, mode: 1, a: 0.85 };
var lT = paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(150,155,160,0.75)'; x.lineWidth = 1; for (var q = -8; q < 16; q++) { x.beginPath(); x.moveTo(q * 8, 0); x.lineTo(q * 8 + 64, 64); x.moveTo(q * 8 + 64, 0); x.lineTo(q * 8, 64); x.stroke(); } }); m.link = { t: lT, two: true, mode: 1, a: 0.7 };
m.bark2 = T(32, 64, function (x, w, h) { R(x, '#54483d', 0, 0, w, h); for (var q = 0; q < 120; q++) R(x, sh('#54483d', 0.6 + r() * 0.75), r() * w, r() * h, 1 + r() * 1.5, 5 + r() * 16); if (SNOW) for (q = 0; q < 16; q++) { x.globalAlpha = 0.4; R(x, '#dfe4ea', r() * 9, r() * h, 2, 6 + r() * 9); } x.globalAlpha = 1; });
m.dkgreen = K.flat('#20382f', 40); m.bluep = K.flat('#4b86ae', 50); m.bin = K.flat('#2350a8', 40); m.binL = K.flat('#1b3d82', 30); m.binG = K.flat('#28453a', 40); m.conc = K.flat('#b3ad9f', 120); m.gutter = K.flat('#c9cac4', 60); m.gray2 = K.flat('#8d9094', 50); m.slat = K.flat('#7a5c3c', 60); m.leafy = K.flat('#3d5e2f', 90);
function floor(mt, x0, x1, z0, z1, y, tpm, sb, holes) {
var X = [x0, x1], Z = [z0, z1], num = function (a, b) { return a - b; }; (holes || []).forEach(function (q) { X.push(Math.max(x0, Math.min(x1, q[0])), Math.max(x0, Math.min(x1, q[1]))); Z.push(Math.max(z0, Math.min(z1, q[2])), Math.max(z0, Math.min(z1, q[3]))); }); X.sort(num); Z.sort(num);
for (var a = 0; a < X.length - 1; a++) for (var b = 0; b < Z.length - 1; b++) {
if (X[a + 1] - X[a] < 0.01) continue; if (Z[b + 1] - Z[b] < 0.01) continue; var cx = (X[a] + X[a + 1]) / 2, cz = (Z[b] + Z[b + 1]) / 2; if ((holes || []).some(function (q) { return cx > q[0] ? (cx < q[1] ? (cz > q[2] ? cz < q[3] : false) : false) : false; })) continue;
M.quad(mt, [X[a], y, Z[b]], [X[a + 1], y, Z[b]], [X[a + 1], y, Z[b + 1]], [X[a], y, Z[b + 1]], { n: [0, 1, 0], uv: [X[a] * tpm, Z[b + 1] * tpm, X[a + 1] * tpm, Z[b] * tpm], sub: sb });
}
}
var WALKS = [];
function ribbon(mt, P, w, y, tpm, sb) {
for (var e = 0; e < P.length - 1; e++) WALKS.push([P[e][0], P[e][1], P[e + 1][0] - P[e][0], P[e + 1][1] - P[e][1], w / 2]);
var o = P.map(function (p, n) { var a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l * w / 2, dx / l * w / 2]; }), s = 0;
for (var n = 0; n < P.length - 1; n++) { var a = P[n], b = P[n + 1], u = o[n], v = o[n + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); M.quad(mt, [a[0] - u[0], y, a[1] - u[1]], [a[0] + u[0], y, a[1] + u[1]], [b[0] + v[0], y, b[1] + v[1]], [b[0] - v[0], y, b[1] - v[1]], { n: [0, 1, 0], uv: [0, (s + l) * tpm, w * tpm, s * tpm], sub: sb || 2 }); s += l; }
}
function patch(mt, x, z, a, b, y, an) { var c = Math.cos(an || 0), s = Math.sin(an || 0); function p(u, v) { return [x + u * a * c - v * b * s, y, z + u * a * s + v * b * c]; } M.quad(mt, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), { n: [0, 1, 0], sub: 40 }); }
var X0 = -250, X1 = 90;
K.road(M, X0, X1, 3.5, 15.5, 4); K.pave(M, X0, -4.6, 0, 3.5, 3); K.pave(M, 4.6, X1, 0, 3.5, 3); K.pave(M, X0, -4.6, 15.5, 19.2, 1.7); K.pave(M, 4.6, X1, 15.5, 19.2, 3); K.pave(M, -10.6, -4.6, -14, 0, 3);
K.curb(M, 'z+', X0, -4.6, 3.5); K.curb(M, 'z+', 4.6, X1, 3.5); K.curb(M, 'z-', X0, -4.6, 15.5); K.curb(M, 'z-', 4.6, X1, 15.5);
K.road(M, -4.6, 4.6, 15.5, 212, 3.4); K.road(M, -4.6, 4.6, -60, 3.5, 3); K.road(M, -4.6, 4.6, -200, -60, 9); K.pave(M, -10.6, -4.6, -200, -14, 8); K.pave(M, 4.6, 10, -200, 0, 6); K.pave(M, -7.4, -4.6, 19.2, 208, 2.4); K.pave(M, 4.6, 10.2, 19.2, 212, 4); K.curb(M, 'x-', -60, 3.5, 4.6); K.curb(M, 'x+', -60, 3.5, -4.6); K.curb(M, 'x-', 19, 212, 4.6); K.curb(M, 'x+', 19, 208, -4.6);
K.road(M, X0, X1, 212, 221, 4); K.pave(M, X0, -4.6, 205, 212, 2.2); K.pave(M, X0, X1, 221, 229, 4); K.curb(M, 'z-', X0, X1, 221); K.curb(M, 'z+', X0, -4.6, 212);
for (i = -120; i < 60; i += 3.4) if (Math.abs(i) > 7) K.flatQ(M, m.line, i, i + 1.5, 9.44, 9.62, K.ROAD + 0.005, { sub: 2, uv: [0, 0, 40, 7] });
K.cross(M, 'z', 4.2, 15, -7.2, -5.0); K.cross(M, 'x', -4.2, 4.4, 15.9, 18.4); K.cross(M, 'x', -4.2, 4.4, 0.8, 3.1);
var FIELD = [-182, -126, 32, 142], PG = [-76, -8.6, 161, 203.4], LOT = [-118, -82, 158, 204], TEN = [-117, -84.6, 22, 59], BAS = [-74, -33, 29, 52], MUS = [-193.4, -122, 160, 205];
floor(m.grass, -204, -7.4, 19.2, 205, 0, 15, 3.4, [FIELD, PG, LOT, TEN, BAS, MUS, [-76, -46, 78, 148]]); floor(m.grass, X0, -204, 19.2, 205, 0, 15, 12);
K.pave(M, -174.6, -166.2, 202.4, 205, 1.4);   // the floor of the museum's doorway
floor(m.court, LOT[0], LOT[1], LOT[2], LOT[3], 0.004, 14, 8); floor(m.court, BAS[0], BAS[1], BAS[2], BAS[3], 0.004, 14, 5); floor(m.tennis, TEN[0], TEN[1], TEN[2], TEN[3], 0.004, 14, 5);
var wlF = { t: m.wl.t, bias: 0.012, mode: 1, a: 0.34 };
function ln(x0, x1, z0, z1, y) {
var a = x1 - x0 > z1 - z0, l = a ? x1 - x0 : z1 - z0, n = Math.ceil(l / 9), j, d, u, v, q; if (n > 1) { for (j = 0; j < n; j++) { u = j / n * l; v = (j + 1) / n * l; if (a) ln(x0 + u, x0 + v, z0, z1, y); else ln(x0, x1, z0 + u, z0 + v, y); } return; }
d = near((x0 + x1) / 2, (z0 + z1) / 2); if (d > 90) return; if (d > 26) { q = 0.03 + (d - 26) * 0.007; if (a) { z0 -= q; z1 += q; } else { x0 -= q; x1 += q; } M.quad(wlF, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], { n: [0, 1, 0], sub: 12 }); return; }
M.quad(m.wl, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], { n: [0, 1, 0], uv: [0, 0, (x1 - x0) * 8, (z1 - z0) * 8], sub: 12 });
}
function rect(x0, x1, z0, z1, w, y) { ln(x0, x1, z0, z0 + w, y); ln(x0, x1, z1 - w, z1, y); ln(x0, x0 + w, z0, z1, y); ln(x1 - w, x1, z0, z1, y); }
[[-72, -55], [-52, -35]].forEach(function (q) { rect(q[0], q[1], 31, 50, 0.08, 0.012); ln(q[0], q[1], 40.4, 40.5, 0.012); });
[[-115, -102], [-99.5, -86.5]].forEach(function (q) { rect(q[0], q[1], 28.6, 52.4, 0.08, 0.012); ln(q[0], q[1], 34.1, 34.2, 0.012); ln(q[0], q[1], 46.8, 46.9, 0.012); ln((q[0] + q[1]) / 2 - 0.04, (q[0] + q[1]) / 2 + 0.04, 34.1, 46.9, 0.012); });
ribbon(m.path, [[-82.2, 19.2], [-82.2, 69]], 3.2, 0.014, 26, 2.2); ribbon(m.path, [[-119.8, 19.2], [-119.4, 153]], 3.2, 0.014, 26, 4); ribbon(m.path, [[-121, 69], [-82, 68.8], [-51.6, 68.6], [-39.5, 68.6]], 3.2, 0.016, 26, 2);
ribbon(m.path, [[-40.4, 67.4], [-36.9, 69], [-23.8, 81.5]], 3.0, 0.018, 26, 2); ribbon(m.path, [[-7.3, 77.1], [-11.3, 77.3], [-19.3, 79], [-23.8, 81.5], [-28.3, 84.2], [-33.2, 89.4], [-37.6, 97.2], [-39.4, 104.4], [-39.8, 111.4], [-38.6, 120.9], [-35.6, 128], [-31.6, 133.4], [-27.2, 138.8], [-18, 146], [-7.3, 150]], 3.8, 0.02, 26, 1.6);
ribbon(m.path, [[-51.7, 68.6], [-51.8, 53.6]], 2.4, 0.013, 26, 3); ribbon(m.path, [[-79.4, 127], [-79.3, 153], [-79.2, 205]], 3.0, 0.014, 26, 5); ribbon(m.path, [[-203, 154.6], [-119, 153.6], [-79.3, 152.8], [-48.4, 152.4], [-27.2, 138.8]], 3.4, 0.012, 26, 5); ribbon(m.path, [[-118.6, 153], [-118.6, 205]], 2.6, 0.013, 26, 6);
floor(m.turf, FIELD[0], FIELD[1], FIELD[2], FIELD[3], 0.01, 12.8, 4.4);
rect(-179.5, -128.5, 35, 139, 0.18, 0.024); ln(-179.5, -128.5, 86.9, 87.08, 0.024); [[35, 51.5], [122.5, 139]].forEach(function (q) { rect(-174, -134, q[0], q[1], 0.16, 0.024); });
function ring(mt, cx, cz, r0, r1, y, n, a0, a1) { for (var j = 0; j < n; j++) { var a = a0 + (a1 - a0) * j / n, b = a0 + (a1 - a0) * (j + 1) / n; M.quad(mt, [cx + Math.cos(a) * r1, y, cz + Math.sin(a) * r1], [cx + Math.cos(b) * r1, y, cz + Math.sin(b) * r1], [cx + Math.cos(b) * r0, y, cz + Math.sin(b) * r0], [cx + Math.cos(a) * r0, y, cz + Math.sin(a) * r0], { n: [0, 1, 0], uv: [0, 0, 20, 20], sub: 9 }); } }
[[m.wl, 0, 9.3], [m.blueT, 0, 9.05], [m.wl, 4.0, 7.1], [m.redT, 4.3, 6.8]].forEach(function (q, n) { ring({ t: q[0].t, bias: 0.009 + n * 0.0012 }, -154, 87, q[1], q[2], 0.026 + n * 0.003, 36, 0, 6.2832); });
ring(m.clay, -181.6, 32.4, 0, 21, 0.018, 9, 0, 1.5708); ring(m.clay, -126.4, 141.6, 0, 21, 0.018, 9, 3.1416, 4.7124); [[-160.6, 32.4, 1], [-147.4, 141.6, -1]].forEach(function (q) { ln(Math.min(q[0], q[0] - q[2] * 21), Math.max(q[0], q[0] - q[2] * 21), q[1], q[1] + 0.12, 0.03); });
function fence(x0, z0, x1, z1, hh, mt, cut) {
var l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 4.8)), y0 = 0.04; for (var j = 0; j < n; j++) {
var a = [x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n], b = [x0 + (x1 - x0) * (j + 1) / n, z0 + (z1 - z0) * (j + 1) / n], d = near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), u = Math.round(l / n / 1.2) * 64;
M.quad(cut ? (d < 13 ? m.fence : m.fenceF) : mt, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], hh, b[1]], [a[0], hh, a[1]], { uv: [0, 0, cut ? u : l / n * 40, cut ? 64 : hh * 40], sub: 2.6, n: [(z1 - z0) / l * 0.6, 0.5, (x1 - x0) / l * 0.6] });
if (cut) if (d < 45) M.box(m.black, a[0] - 0.03, a[0] + 0.03, 0, hh + 0.08, a[1] - 0.03, a[1] + 0.03, { sub: 2 }); if (!cut) M.chain(m.gray2, [[a[0], 0, a[1]], [a[0], hh, a[1]]], [0.03, 0.03], 4, {});
}
if (!cut) M.chain(m.gray2, [[x0, hh, z0], [x1, hh, z1]], [0.025, 0.025], 4, {});
}
[[-7.7, -10.2], [-19.4, -79.6], [-84.8, -117.4], [-122.2, -200], [-206, -246]].forEach(function (q) { fence(q[0], 19.25, q[1], 19.25, 1.25, 0, true); }); [[19.25, 74.8], [79.6, 147.4], [152, 204.6]].forEach(function (q) { fence(-7.5, q[0], -7.5, q[1], 1.25, 0, true); }); fence(-7.5, 204.8, -76, 204.8, 1.25, 0, true);
[[TEN, 3.4], [[-184, -124, 30, 144], 2.4]].forEach(function (q) { var a = q[0]; fence(a[0], a[2], a[1], a[2], q[1], m.link); fence(a[0], a[3], a[1], a[3], q[1], m.link); if (q[1] > 3) { fence(a[0], a[2], a[0], a[3], q[1], m.link); fence(a[1], a[2], a[1], a[3], q[1], m.link); } else { fence(a[1], a[2], a[1], a[3], 1.2, m.link); } });
[[-184, 38, -184, 30], [-184, 30, -176, 30]].forEach(function (q) { fence(q[0], q[1], q[2], q[3], 6, m.link); });
[[-63.5, 31, 1], [-63.5, 50, -1], [-43.5, 31, 1], [-43.5, 50, -1]].forEach(function (q) { M.chain(m.gray2, [[q[0], 0, q[1] - q[2] * 0.6], [q[0], 3.2, q[1] - q[2] * 0.6], [q[0], 3.5, q[1] + q[2] * 0.3]], [0.06, 0.06, 0.05], 5, {}); M.box(m.white, q[0] - 0.9, q[0] + 0.9, 2.95, 4.0, q[1] + q[2] * 0.4 - 0.03, q[1] + q[2] * 0.4 + 0.03, {}); M.box(K.flat('#c4471f', 10), q[0] - 0.24, q[0] + 0.24, 3.02, 3.06, Math.min(q[1] + q[2] * 0.42, q[1] + q[2] * 0.88), Math.max(q[1] + q[2] * 0.42, q[1] + q[2] * 0.88), {}); });
var LC = FALL ? [['#8a6a24', '#6e6a2a'], ['#b4822c', '#a08a34'], ['#d0a03a', '#c98f30']] : (env.mo < 6 ? [['#3f5c2a', '#476430'], ['#5d7f38', '#6a8c40'], ['#86a852', '#7c9e48']] : [['#2f4a24', '#35512a'], ['#456a30', '#4f7436'], ['#6b8f42', '#63873c']]);
var LF = LC.map(function (cs) { return cs.map(function (c) { return { two: true, t: paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); for (var q = 0; q < 210; q++) { var a = r() * 6.28, d = Math.pow(r(), 0.6) * 29; R(x, sh(c, 0.7 + r() * 0.62), 32 + Math.cos(a) * d - 2, 32 + Math.sin(a) * d - 1, 2 + r() * 4, 2 + r() * 2.5); } }) }; }); });
function twigs(w0, h0, lv0, len) { return paint(w0, h0, function (x, w, h) { x.clearRect(0, 0, w, h); (function br(a, b, an, l, lv) { if (lv > lv0) return; var ex = a + Math.cos(an) * l, ey = b + Math.sin(an) * l; x.strokeStyle = lv < 2 ? '#453d37' : '#564d47'; x.lineWidth = Math.max(1, (lv0 - lv) * 0.7); x.beginPath(); x.moveTo(a, b); x.lineTo(ex, ey); x.stroke(); var n = lv > 1 ? 2 : 3; for (var q = 0; q < n; q++) br(ex, ey, an + (q - (n - 1) / 2) * 0.62 + (r() - 0.5) * 0.4, l * (0.68 + r() * 0.16), lv + 1); })(w / 2, h, -1.5708, len, 0); }); }
var TW = [0, 1, 2].map(function () { return { two: true, t: twigs(64, 64, 3, 20) }; }), TB = [0, 1].map(function () { return { two: true, t: twigs(128, 128, 5, 37) }; });
function tree(x, z, h, seed, lod) {
var q = K.rng(seed), d = near(x, z), tips = [], lean = (q() - 0.5) * 0.5, rad = h * 0.024, st = h * 0.27, wide = h * 0.4; if (!(lod > -1)) lod = d < 24 ? 0 : (d < 55 ? 1 : 2);
if (!LIT) patch(m.dap, x - (BARE ? 5.4 : 4.6), z - (BARE ? 5.4 : 4.6), wide * (BARE ? 1.3 : 1.12), wide * (BARE ? 1.3 : 1.12), 0.036 + (seed % 7) * 0.0012, BARE ? 0 : q() * 3); else patch(m.dap, x, z, wide, wide, 0.036, 0);
patch(m.bald, x + q() - 0.5, z + q() - 0.5, 1.7 + q() * 1.3, 1.5 + q(), 0.03, q() * 3);
var top = [x + lean, st, z + lean * 0.6];
M.chain(m.bark2, [[x, -0.05, z], [x + lean * 0.1, 0.35, z], [x + lean * 0.5, st * 0.6, z + lean * 0.3], top], [rad * 1.7, rad * 1.12, rad * 0.95, rad * 0.92], lod ? 5 : 8, {});
if (lod < 2) { var nb = 4; for (var a = 0; a < nb; a++) { var an = a / nb * 6.28 + q() * 0.9, up = st + h * (0.28 + q() * 0.16), o = h * (0.16 + q() * 0.1), p2 = [top[0] + Math.cos(an) * o, up, top[2] + Math.sin(an) * o], p1 = [top[0] + Math.cos(an) * o * 0.42, st + (up - st) * 0.42, top[2] + Math.sin(an) * o * 0.42]; M.chain(m.bark2, [top, p1, p2], [rad * 0.62, rad * 0.44, rad * 0.24], lod ? 3 : 5, {}); if (!lod) [-0.7, 0.6].forEach(function (e) { var c = an + e, p3 = [p1[0] + Math.cos(c) * o * 0.8, p1[1] + h * 0.13, p1[2] + Math.sin(c) * o * 0.8]; M.chain(m.bark2, [p1, p3], [rad * 0.3, rad * 0.14], 3, {}); tips.push(p3); }); tips.push(p2); } }
var cx = top[0], cz = top[2], cy = h * 0.64, n, s, j;
if (BARE) {
if (lod > 1) { [0, 1].forEach(function (e) { var an2 = q() * 3 + e * 1.57, u = Math.cos(an2) * h * 0.42, v = Math.sin(an2) * h * 0.42; M.quad(TB[(seed + e) % 2], [cx - u, st * 0.7, cz - v], [cx + u, st * 0.7, cz + v], [cx + u, h * 0.98, cz + v], [cx - u, h * 0.98, cz - v], { n: [0.3, 0.8, 0.5], sub: 40 }); }); return; }
n = lod ? 18 : 40; for (j = 0; j < n; j++) { var tp = tips[j % tips.length], an3 = Math.atan2(tp[2] - cz, tp[0] - cx) + (q() - 0.5) * 1.8, el = 0.25 + q() * 1.1, ss = h * (0.13 + q() * 0.07), dir = [Math.cos(an3) * Math.cos(el), Math.sin(el), Math.sin(an3) * Math.cos(el)], sd = [-Math.sin(an3) * ss * 0.55, 0, Math.cos(an3) * ss * 0.55], b0 = [tp[0] + (q() - 0.5) * h * 0.05, tp[1] - h * 0.03, tp[2] + (q() - 0.5) * h * 0.05], b1 = [b0[0] + dir[0] * ss * 1.25, b0[1] + dir[1] * ss * 1.25, b0[2] + dir[2] * ss * 1.25]; M.quad(TW[j % 3], [b0[0] - sd[0], b0[1], b0[2] - sd[2]], [b0[0] + sd[0], b0[1], b0[2] + sd[2]], [b1[0] + sd[0], b1[1], b1[2] + sd[2]], [b1[0] - sd[0], b1[1], b1[2] - sd[2]], { n: [0.3, 0.8, 0.5], sub: 40 }); }
return;
}
n = lod ? (lod > 1 ? 20 : 48) : 112; s = h * (lod ? (lod > 1 ? 0.2 : 0.135) : 0.092);
for (j = 0; j < n; j++) {
var az = q() * 6.28, ph = Math.acos(1 - 1.72 * q()), rr = 0.62 + 0.38 * Math.sqrt(q()), lump = 1 + 0.16 * Math.sin(az * 3 + seed) + 0.1 * Math.sin(az * 5 + seed * 2), nx = Math.sin(ph) * Math.cos(az), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(az), px2 = cx + nx * wide * rr * lump, py2 = cy + ny * h * 0.33 * rr, pz2 = cz + nz * wide * rr * lump;
var ya = q() * 3.14, ti = (q() - 0.5) * 1.1, sz = s * (0.75 + q() * 0.6), ux = Math.cos(ya) * sz, uz = Math.sin(ya) * sz, vx = -Math.sin(ya) * ti * sz * 0.7, vz = Math.cos(ya) * ti * sz * 0.7, tone = ny * 0.7 + nx * 0.35 + nz * 0.35 + (q() - 0.5) * 0.5 > 0.42 ? 2 : (ny > -0.28 ? 1 : 0); if (rr < 0.74) tone = 0;
M.quad(LF[tone][j % 2], [px2 - ux - vx, py2 - sz * 0.8, pz2 - uz - vz], [px2 + ux - vx, py2 - sz * 0.8, pz2 + uz - vz], [px2 + ux + vx, py2 + sz * 0.8, pz2 + uz + vz], [px2 - ux + vx, py2 + sz * 0.8, pz2 - uz + vz], { n: [nx * 0.7 + 0.12, 0.75 + ny * 0.3, nz * 0.7 + 0.12], sub: 40 });
}
}
var TREES = [[-18.4, 20.6, 12.5], [-8.9, 21.4, 12], [-24.5, 30.5, 11], [-10.2, 33.5, 11.5], [-9.8, 45, 12], [-10.4, 56, 11], [-9.6, 66, 12.4], [-29, 22, 11.4], [-38, 21.6, 12.2], [-47.5, 22, 11], [-57, 21.6, 12.6], [-66.5, 22.2, 11.4], [-75.6, 22.6, 12.4], [-77.6, 34, 11.6], [-77.8, 47, 12.4], [-77.6, 59.5, 11.4], [-88.4, 63.6, 11.8], [-66, 62.2, 12.6], [-45.6, 62.4, 11.8], [-57.4, 73.4, 7], [-34, 62.5, 12.2], [-26.4, 71, 12.6], [-18, 71.6, 11.4], [-26.5, 42, 12], [-20, 52, 11.6], [-29, 54, 12.4], [-17, 62, 11],
[-22.4, 92.4, 11.6], [-24.6, 95.4, 12.6], [-15, 87, 11.4], [-13, 98, 12], [-20, 106.5, 11.2], [-28.4, 111.4, 12.4], [-12.4, 111, 11.6], [-24, 121, 11.8], [-12, 124, 12.2], [-14, 137, 11.4], [-30, 158, 12], [-44, 157.6, 11.4], [-58, 157.4, 12.4], [-71, 157, 11.8], [-86.5, 146, 12], [-98, 143, 11.4], [-110, 140, 12.4], [-79.4, 167, 11.2], [-79, 181, 12], [-11.4, 160, 12.2], [-10.6, 171.6, 11.6], [-10.2, 183, 12.4],
[-96, 20.6, 11.6], [-107, 20.8, 12.4], [-123.4, 24, 11.4], [-122.8, 41, 12.2], [-122.6, 56, 11.6], [-122.8, 74, 12.4], [-122.4, 90, 11.4], [-115.6, 88.6, 12.6], [-115, 104, 11.8], [-114.6, 121, 12.2], [-114.4, 138, 11.6], [-136, 25.4, 12], [-149, 25, 11.4], [-162, 25.6, 12.4], [-175, 25.2, 11.6], [-192, 26, 12.2], [-104, 78, 12], [-93, 80, 11.4], [-97, 69.8 + 6, 7.4], [-130, 149, 11.6], [-146, 150, 12.2], [-162, 149, 11.4], [-178, 150, 12],
[-116.6, 208.6, 8.4], [-134, 208.8, 9], [-147, 208.8, 8.6], [-181, 208.8, 9], [-196, 208, 8.6], [-60, 207.6, 9.4], [-40, 207.8, 9], [-24, 207.6, 9.6], [-100, 208.4, 9.2], [-214, 60, 12], [-216, 100, 12], [-214, 140, 12], [7.4, 48, 8], [7.2, 72, 9], [7.4, 96, 8.4], [7.2, 126, 9], [7.4, 160, 8.6], [7.3, 190, 9]];
TREES.forEach(function (q, n) { tree(q[0], q[1], q[2], 300 + n * 13); });
(function (x, z) { M.chain(m.bark2, [[x, 0, z], [x, 2, z]], [0.2, 0.16], 6, {}); var ev = { two: true, t: paint(64, 64, function (c, w, h) { c.clearRect(0, 0, w, h); for (var q = 0; q < 420; q++) { var v = r(), hw = 4 + v * 27; R(c, sh('#2a4431', 0.7 + r() * 0.6), 32 + (r() - 0.5) * 2 * hw, v * 62, 2 + r() * 4, 1 + r() * 2); } if (SNOW) for (q = 0; q < 60; q++) { v = r(); R(c, '#dfe5ea', 32 + (r() - 0.5) * 2 * (3 + v * 26), v * 62, 4, 1); } }) }; for (var j = 0; j < 5; j++) { var an = j * 0.628, u = Math.cos(an) * 3.1, v2 = Math.sin(an) * 3.1; M.quad(ev, [x - u, 0.7, z - v2], [x + u, 0.7, z + v2], [x + u, 11, z + v2], [x - u, 11, z - v2], { n: [0.3, 0.7, 0.5], sub: 40 }); } })(-70.4, 165.6);
function bush(x, z, a, h, seed, fl) { var q = K.rng(seed); for (var j = 0; j < 9; j++) { var an = q() * 6.28, ya = q() * 3.14, d = q() * a * 0.6, s = h * (0.5 + q() * 0.25), cx = x + Math.cos(an) * d, cz = z + Math.sin(an) * d, u = Math.cos(ya) * s, v = Math.sin(ya) * s, cy = h * (0.42 + q() * 0.2); M.quad(BARE ? TW[j % 3] : (fl ? fl : LF[1 + j % 2][j % 2]), [cx - u, cy - s * 0.8, cz - v], [cx + u, cy - s * 0.8, cz + v], [cx + u, cy + s * 0.8, cz + v], [cx - u, cy + s * 0.8, cz - v], { n: [0.2, 0.8, 0.4], sub: 40 }); } }
function side(a, b) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], F = K.face(a[0], a[1], u[0], u[1], -u[1], u[0]); F.l = l; return F; }
var FB = K.brick('#a34f38', '#b59a86', 0.12, 0.03), CR = K.stone('#d2c7a8', false), ST = K.stone('#c9c2b1', true); m.shin = T(64, 64, function (x, w, h) { var c = SNOW ? '#d5dae0' : '#77736d'; R(x, c, 0, 0, w, h); for (var q = 0; q < 8; q++) { R(x, sh(c, 0.78), 0, q * 8, w, 1); for (var e = 0; e < 10; e++) { x.globalAlpha = 0.5; R(x, sh(c, 0.82 + r() * 0.34), r() * w, q * 8 + 1, 4 + r() * 5, 7); } x.globalAlpha = 1; } });
function gridT(lit) { return paint(64, 96, function (x, w, h) { if (lit) { R(x, '#d9b06a', 0, 0, w, h); R(x, '#eccb8c', 0, 0, w, 34); R(x, '#8a6a40', 0, 66, w, 30); } else { R(x, '#1f2a2c', 0, 0, w, h); R(x, LIT ? '#26323a' : '#4c626a', 0, 0, w, 40); R(x, LIT ? '#1f2a32' : '#33454b', 0, 40, w, 24); } for (var q = 0; q < 6; q++) R(x, '#1c3a33', q * 12.2, 0, 3, h); for (q = 0; q < 9; q++) R(x, '#1c3a33', 0, q * 11.7, w, 3); R(x, '#2c5248', 0, 0, w, 1); }); }
var gA = { t: gridT(false) }, gB = { t: gridT(true), lit: true, c: [0.86, 0.82, 0.74] }, openLate = LIT ? H < 21 : false;
function tallWin(F, a, b, y0, y1, lit) { var f = 0.17, A2 = F.at; M.quad(lit ? gB : gA, A2(a, y0, -0.12), A2(b, y0, -0.12), A2(b, y1, -0.12), A2(a, y1, -0.12), { n: F.n }); M.quad(CR, A2(a, y0, 0), A2(a, y0, -0.12), A2(a, y1, -0.12), A2(a, y1, 0), { n: F.u }); M.quad(CR, A2(b, y0, -0.12), A2(b, y0, 0), A2(b, y1, 0), A2(b, y1, -0.12), { n: [-F.u[0], 0, -F.u[2]] }); [[a - f, a, y0 - f, y1 + f], [b, b + f, y0 - f, y1 + f], [a, b, y1, y1 + f], [a, b, y0 - f, y0]].forEach(function (q) { K.slab(M, CR, F, q[0], q[1], q[2], q[3], 0, 0.05, { sub: 3 }); }); }
function bay(a, b, h, win, lit) { var F = side(a, b), c = F.l / 2, w2 = 0.62; K.wall(M, FB, F, 0, F.l, 0, h, win ? [[c - w2, c + w2, 0.72, 2.95]] : [], { sub: 2.2 }); K.slab(M, CR, F, 0, F.l, 0.3, 0.42, 0, 0.03, { sub: 3 }); if (win) tallWin(F, c - w2, c + w2, 0.72, 2.95, lit); return F; }
var SW = [[-34, 138.8], [-36.1, 136.3], [-38, 133.7], [-39.8, 131], [-41.3, 128.1], [-42.7, 125], [-43.7, 122], [-44.6, 118.9], [-45.3, 115.6]], NW = [[-45.1, 108.8], [-44.8, 105.9], [-44.3, 102.9], [-43.5, 100], [-42.6, 97.1], [-41.4, 94.4], [-40.1, 91.6], [-38.6, 89.1], [-36.9, 86.6]], WH = 3.75;
[SW, NW].forEach(function (P, w) { for (var n = 0; n < P.length - 1; n++) bay(P[n], P[n + 1], WH, true, openLate ? (n + w) % 3 < 1 : false); });
(function () {
var F = side(SW[8], NW[0]), a = 3.0, b = 5.9, A2 = F.at; K.wall(M, FB, F, 0, F.l, 0, WH, [[a, b, 0, 2.62], [1.1, 1.75, 1.0, 2.5]], { sub: 1.6 }); K.window(M, F, 1.1, 1.75, 1.0, 2.5, { frame: m.dkgreen, p: openLate ? 1 : 0 }); K.slab(M, CR, F, 1.0, 1.85, 0.86, 1.0, 0, 0.05, {}); K.slab(M, CR, F, 1.0, 1.85, 2.5, 2.64, 0, 0.05, {});
M.quad(FB, A2(a, 0, 0), A2(a, 0, -1.7), A2(a, 2.62, -1.7), A2(a, 2.62, 0), { n: F.u }); M.quad(FB, A2(b, 0, -1.7), A2(b, 0, 0), A2(b, 2.62, 0), A2(b, 2.62, -1.7), { n: [-F.u[0], 0, -F.u[2]] }); M.quad(CR, A2(a, 2.62, -1.7), A2(b, 2.62, -1.7), A2(b, 2.62, 0), A2(a, 2.62, 0), { n: [0, -1, 0] }); M.quad(m.path, A2(a, 0.02, 0.3), A2(b, 0.02, 0.3), A2(b, 0.02, -1.7), A2(a, 0.02, -1.7), { n: [0, 1, 0] });
[[a, (a + b) / 2], [(a + b) / 2, b]].forEach(function (q) { M.quad(openLate ? gB : gA, A2(q[0], 0, -1.7), A2(q[1], 0, -1.7), A2(q[1], 2.62, -1.7), A2(q[0], 2.62, -1.7), { n: F.n }); K.slab(M, m.dkgreen, F, q[1] - 0.05, q[1] + 0.05, 0, 2.62, -1.7, -1.62, {}); }); K.slab(M, m.dkgreen, F, a, b, 2.05, 2.15, -1.7, -1.6, {}); [-0.14, 0.14].forEach(function (d) { M.chain(m.gutter, [A2((a + b) / 2 + d, 0.9, -1.58), A2((a + b) / 2 + d, 1.25, -1.58)], [0.018, 0.018], 4, {}); });
K.slab(M, CR, F, a - 0.75, b + 0.1, 2.62, 3.12, -0.1, 0.12, { sub: 1.4 });
m.hp = { mode: 1, fine: true, bias: 0.002, t: paint(512, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.font = 'bold 46px Georgia,"Times New Roman",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#efe6cd'; x.fillText('HARRISON PARK', w / 2 + 2, h / 2 + 4); x.fillStyle = '#6f6450'; x.fillText('HARRISON PARK', w / 2, h / 2 + 2); }) };
M.quad(m.hp, A2(a - 0.55, 2.68, 0.125), A2(b - 0.1, 2.68, 0.125), A2(b - 0.1, 3.07, 0.125), A2(a - 0.55, 3.07, 0.125), { n: F.n, sub: 1.2 }); if (LIT) { light(A2((a + b) / 2, 2.4, 0.5), [1, 0.82, 0.55], NT ? 1.5 : 0.9, 8, { no: true }); GLO.push([A2((a + b) / 2, 2.5, -0.5)[0], 2.45, A2((a + b) / 2, 2.5, -0.5)[2], 0.8, [255, 220, 160], 0.3]); }
})();
(function () {
var P = SW.concat(NW), O = P.map(function (p, n) { var a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
function at(n, d, y) { return [P[n][0] + O[n][0] * d, y, P[n][1] + O[n][1] * d]; }
for (var n = 0; n < P.length - 1; n++) {
var nn = [(O[n][0] + O[n + 1][0]) / 2, 0, (O[n][1] + O[n + 1][1]) / 2], v = n * 3.1 * 20;
M.quad(m.shin, at(n, 1.0, WH + 0.12), at(n + 1, 1.0, WH + 0.12), at(n + 1, -7.4, 6.9), at(n, -7.4, 6.9), { n: [nn[0] * 0.36, 0.93, nn[2] * 0.36], uv: [v, 0, v + 62, 176], sub: 2.4 }); M.quad(m.gutter, at(n, 1.02, WH - 0.12), at(n + 1, 1.02, WH - 0.12), at(n + 1, 1.02, WH + 0.13), at(n, 1.02, WH + 0.13), { n: nn, sub: 3 }); M.quad(m.gray2, at(n, 0, WH - 0.1), at(n + 1, 0, WH - 0.1), at(n + 1, 1.02, WH - 0.1), at(n, 1.02, WH - 0.1), { n: [0, -1, 0], sub: 3 });
}
var d0 = at(9, 0.12, 0); M.chain(m.gutter, [[d0[0], 0.1, d0[2]], [d0[0], 2.9, d0[2]], [at(9, 0.8, 0)[0], 3.6, at(9, 0.8, 0)[2]]], [0.055, 0.055, 0.055], 6, {});
})();
function gable(F, w, h0, h1, mt, dep) { K.wall(M, mt, F, 0, w, 0, h0, [], { sub: 3 }); var a = F.at(0, h0, 0), b = F.at(w, h0, 0), c = F.at(w / 2, h1, 0); M.tri(mt, a, b, c, F.n, F.n, F.n, [0, 0], [w * 40, 0], [w * 20, -(h1 - h0) * 40]); if (dep) [[0, 1], [w, -1]].forEach(function (q) { var p = F.at(q[0] - q[1] * 0.5, h0 - 0.3, 0.45), t = F.at(w / 2, h1 + 0.12, 0.45), t2 = F.at(w / 2, h1 + 0.12, -dep), p2 = F.at(q[0] - q[1] * 0.5, h0 - 0.3, -dep), sl = [-F.u[0] * q[1] * 0.45, 0.89, -F.u[2] * q[1] * 0.45]; M.quad(m.shin, p, t, t2, p2, { n: sl, uv: [0, 0, w * 11, dep * 20], sub: 4 }); var o = 0.22; M.quad(m.gutter, F.at(q[0] - q[1] * 0.5, h0 - 0.3 - o, 0.46), F.at(w / 2, h1 + 0.12 - o, 0.46), F.at(w / 2, h1 + 0.13, 0.46), p, { n: F.n, sub: 3 }); }); }
gable(K.face(-49.6, 121, 0, -1, 1, 0), 14, 5.4, 8.4, FB, 16);
(function (cx, cz, q) {
M.lathe(FB, cx, cz, [[q, 3.5], [q, 9.0]], 26, { rep: 9 }); M.lathe(CR, cx, cz, [[q + 0.07, 6.45], [q + 0.07, 6.75]], 26, { rep: 4 }); M.lathe(CR, cx, cz, [[q + 0.02, 8.9], [q + 0.42, 9.05], [q + 0.42, 9.3], [q + 0.2, 9.36]], 26, { rep: 4 }); M.lathe(m.shin, cx, cz, [[q + 0.3, 9.34], [1.0, 10.2]], 26, { rep: 6 }); M.lathe(m.gutter, cx, cz, [[1.0, 10.15], [1.0, 10.5], [0.05, 10.6]], 12, {});
for (var n = 0; n < 9; n++) { var an = n / 9 * 6.2832 + 0.2; [-0.16, 0.16].forEach(function (e) { var a = an + e, u = [-Math.sin(a), Math.cos(a)], F = K.face(cx + Math.cos(a) * (q + 0.03) + u[0] * -0.62, cz + Math.sin(a) * (q + 0.03) + u[1] * -0.62, u[0], u[1], Math.cos(a), Math.sin(a)); K.slab(M, CR, F, 0, 1.24, 6.75, 8.35, -0.1, 0.02, { sub: 3 }); K.slab(M, m.dkgreen, F, 0.1, 1.14, 6.95, 8.2, -0.1, 0.05, { sub: 3 }); M.quad(openLate ? { t: gB.t, lit: true, c: [0.8, 0.74, 0.62] } : { t: E.solid(LIT ? '#26303c' : '#6d8494') }, F.at(0.18, 7.03, 0.07), F.at(1.06, 7.03, 0.07), F.at(1.06, 8.12, 0.07), F.at(0.18, 8.12, 0.07), { n: F.n }); }); }
})(-54.6, 102.6, 5.5);
(function () {
var c = [-74, -49.7, 76.3, 148.4], h = 5.1; [[[c[1], c[2]], [c[0], c[2]]], [[c[0], c[2]], [c[0], c[3]]], [[c[0], c[3]], [c[1], c[3]]]].forEach(function (q, n) { var F = side(q[0], q[1]), H2 = []; for (var e = 0; e < Math.floor(F.l / 4.6); e++) H2.push([1.6 + e * 4.6, 2.9 + e * 4.6, 1.1, 2.9]); K.wall(M, FB, F, 0, F.l, 0, h, H2, { sub: 3.4 }); H2.forEach(function (w, e2) { tallWin(F, w[0], w[1], w[2], w[3], openLate ? e2 % 3 < 1 : false); }); K.slab(M, CR, F, 0, F.l, 0.3, 0.42, 0, 0.03, { sub: 6 }); K.slab(M, m.gutter, F, -0.8, F.l + 0.8, h - 0.1, h + 0.14, 0, 0.8, { sub: 5 }); });
var x0 = c[0] - 0.8, x1 = c[1] + 0.3, z0 = c[2] - 0.8, z1 = c[3] + 0.8, xm = (x0 + x1) / 2, y0 = h + 0.14, y1 = 8.3, e = 11; M.quad(m.shin, [x1, y0, z0], [x0, y0, z0], [xm, y1, z0 + e], [xm, y1, z0 + e], { n: [0, 0.94, -0.3], uv: [0, 0, 480, 200], sub: 4 }); M.quad(m.shin, [x0, y0, z1], [x1, y0, z1], [xm, y1, z1 - e], [xm, y1, z1 - e], { n: [0, 0.94, 0.3], uv: [0, 0, 480, 200], sub: 4 }); M.quad(m.shin, [x0, y0, z0], [x0, y0, z1], [xm, y1, z1 - e], [xm, y1, z0 + e], { n: [-0.3, 0.94, 0], uv: [0, 0, 1400, 240], sub: 5 }); M.quad(m.shin, [x1, y0, z1], [x1, y0, z0], [xm, y1, z0 + e], [xm, y1, z1 - e], { n: [0.3, 0.94, 0], uv: [0, 0, 1400, 240], sub: 5 });
M.lathe(FB, -37, 142.9, [[5.2, 0], [5.2, WH]], 22, { rep: 8 }); M.lathe(m.gutter, -37, 142.9, [[5.95, WH - 0.12], [6.0, WH + 0.12]], 22, {}); M.lathe(m.shin, -37, 142.9, [[6.0, WH + 0.12], [0.1, 6.6]], 22, { rep: 7 }); for (var n = 0; n < 7; n++) { var a = -1.35 + n * 0.45, u = [Math.sin(a), -Math.cos(a)], F = K.face(-37 + Math.cos(a) * 5.17 - u[0] * 0.62, 142.9 + Math.sin(a) * 5.17 - u[1] * 0.62, u[0], u[1], Math.cos(a), Math.sin(a)); K.slab(M, CR, F, -0.17, 1.41, 0.55, 3.12, -0.1, 0.04, { sub: 3 }); M.quad(openLate ? (n % 3 ? gA : gB) : gA, F.at(0, 0.72, 0.05), F.at(1.24, 0.72, 0.05), F.at(1.24, 2.95, 0.05), F.at(0, 2.95, 0.05), { n: F.n }); }
var Q4 = [[-38.4, 85.1], [-32.9, 79.5], [-39.7, 72.2], [-46.8, 77.4]], cc = [-39.6, 78.8]; for (n = 0; n < 3; n++) { var F2 = side(Q4[n], Q4[n + 1]); K.wall(M, FB, F2, 0, F2.l, 0, WH, [[1.6, 2.84, 0.72, 2.95], [F2.l - 2.84, F2.l - 1.6, 0.72, 2.95]], { sub: 2 }); tallWin(F2, 1.6, 2.84, 0.72, 2.95, openLate); tallWin(F2, F2.l - 2.84, F2.l - 1.6, 0.72, 2.95, false); K.slab(M, CR, F2, 0, F2.l, 0.3, 0.42, 0, 0.03, { sub: 3 }); K.slab(M, m.gutter, F2, -0.75, F2.l + 0.75, WH - 0.12, WH + 0.13, 0, 0.8, { sub: 3 }); var p = F2.at(-0.8, WH + 0.13, 0.8), p2 = F2.at(F2.l + 0.8, WH + 0.13, 0.8); M.tri(m.shin, p, p2, [cc[0], 7.2, cc[1]], [F2.n[0] * 0.4, 0.9, F2.n[2] * 0.4], [F2.n[0] * 0.4, 0.9, F2.n[2] * 0.4], [F2.n[0] * 0.4, 0.9, F2.n[2] * 0.4], [0, 0], [F2.l * 20, 0], [F2.l * 10, 130]); }
bay([-36.9, 86.6], [-38.4, 85.1], WH, false);
})();
(function () {
var x = -109.4, x1 = -82.7, za = 95, zb = 131.2, n = 22, P = []; function arch(z) { var u = (z - za) / (zb - za); return 3.3 + 5.6 * Math.pow(Math.sin(Math.min(1, u * 1.08) * 2.9), 0.8); }
m.pg = T(256, 64, function (c, w, h) { R(c, '#2a3238', 0, 0, w, h); for (var a = 0; a < 32; a++) for (var b = 0; b < 8; b++) { var q = r(); R(c, q < 0.12 ? '#2f7d8c' : (q < 0.2 ? '#b5683a' : (q < 0.27 ? '#345a9c' : (q < 0.33 ? '#c9a13e' : sh(LIT ? '#2c3742' : '#5d6e7a', 0.8 + r() * 0.45)))), a * 8 + 1, b * 8 + 1, 7, 7); } });
for (var j = 0; j < n; j++) { var z0 = za + (zb - za) * j / n, z1 = za + (zb - za) * (j + 1) / n, h0 = arch(z0), h1 = arch(z1), k0 = 256 * (1 - j / n), k1 = 256 * (1 - (j + 1) / n); M.tri(m.pg, [x, 1.2, z1], [x, 1.2, z0], [x, h0, z0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [256 - k1, 64], [256 - k0, 64], [256 - k0, 64 - (h0 - 1.2) * 8.3]); M.tri(m.pg, [x, 1.2, z1], [x, h0, z0], [x, h1, z1], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [256 - k1, 64], [256 - k0, 64 - (h0 - 1.2) * 8.3], [256 - k1, 64 - (h1 - 1.2) * 8.3]); var nz = -(h1 - h0) / (z1 - z0); M.quad(m.shin, [x - 1.4, h0 + 0.3, z0], [x - 1.4, h1 + 0.3, z1], [x1, h1 + 0.3, z1], [x1, h0 + 0.3, z0], { n: [0, 1, nz], uv: [0, 0, 36, 540], sub: 7 }); M.quad(m.gutter, [x - 1.42, h1 - 0.05, z1], [x - 1.42, h0 - 0.05, z0], [x - 1.42, h0 + 0.32, z0], [x - 1.42, h1 + 0.32, z1], { n: [-1, 0, 0], sub: 5 }); }
K.wall(M, FB, K.face(x - 0.05, za - 2.4, 0, 1, -1, 0), 0, zb - za + 4, 0, 1.3, [], { sub: 5 }); K.wall(M, FB, K.face(x1, za, -1, 0, 0, -1), 0, x1 - x, 0, 3.6, [], { sub: 5 }); K.wall(M, FB, K.face(x, zb, 1, 0, 0, 1), 0, x1 - x, 0, 3.6, [], { sub: 5 });
M.box(m.conc, -123.4, -123.1, 0, 0.9, 40, 134, { tpm: 20, sub: 6 });
})();
(function () {
function off(n, d) { var P = NW, a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [P[n][0] - (b[1] - a[1]) / l * d, P[n][1] + (b[0] - a[0]) / l * d]; }
for (var n = 1; n < 8; n++) { [[2.75, 0.16], [2.35, 0.32]].forEach(function (q) { var a = off(n, q[0]), b = off(n + 1, q[0]), c = off(n + 1, q[0] - 0.42), d = off(n, q[0] - 0.42), nn = [1, 0, 0]; M.quad(m.conc, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], q[1], b[1]], [a[0], q[1], a[1]], { n: nn, uv: [0, 0, 60, 6], sub: 1.6 }); M.quad(m.conc, [a[0], q[1], a[1]], [b[0], q[1], b[1]], [c[0], q[1], c[1]], [d[0], q[1], d[1]], { n: [0, 1, 0], uv: [0, 0, 60, 12], sub: 1.6 }); }); }
for (n = 0; n < 8; n++) for (var e = 0; e < 2; e++) { var a2 = off(n, 1.05), b2 = off(n + 1, 1.05), u = (e + 0.5) / 2; bush(a2[0] + (b2[0] - a2[0]) * u, a2[1] + (b2[1] - a2[1]) * u, 0.7, n > 4 ? 1.05 : 0.72, 900 + n * 7 + e); }
for (n = 0; n < 8; n++) bush(SW[n][0] + 1.3, SW[n][1] + 0.1, 0.8, 0.8, 960 + n); [[-33.6, 95.6], [-34.6, 98.2], [-35.4, 100.8]].forEach(function (q, j) { bush(q[0], q[1], 0.9, 0.62, 990 + j); });
patch(m.bald, -30.6, 97, 4.6, 5.4, 0.032, 0.4);
})();
OCC.push([-74, -46, 0, 5.2, 77, 148], [-59.5, -49.5, 0, 9, 98, 107.5], [-109, -83, 0, 6.5, 96, 130], [-193, -122, 0, 6, 161, 204]);
(function () {
var bk = K.brick('#9c5b3d', '#b8a88f', 0.42, 0.14), X = -191.3, Z = 205, F = K.face(X, Z, 1, 0, 0, 1), A2 = F.at, c = 20.85, W0 = 69.4, br = K.flat('#2b2523', 40);
var PAT = ['SSSSSSSSSSSSSSSS', 'RSSSSSSRRRRRRRRS', 'RSRRRRSSRRRRRRSS', 'RSRSSRRSSRRRRSSS', 'RSRRSRRRSSRRSSSR', 'RSSSSRRRRSSSSRRR', 'RRRRRRRRRRRRRRRR', 'SSSSSSSSSSSSSSSS'];
m.fret = T(128, 64, function (x, w, h) { PAT.forEach(function (row, j) { for (var q = 0; q < 16; q++) { var s = row.charAt(q).indexOf('S') > -1, cc = s ? '#cfc3aa' : '#9a4a33'; R(x, sh(cc, 0.95 + r() * 0.1), q * 8, j * 8, 8, 8); if (!s) for (var e = 0; e < 2; e++) R(x, '#7d3a28', q * 8, j * 8 + e * 4, 8, 1); } }); speck(x, w, h, '#cfc3aa', 90, r, 0.86, 1.05, 3); });
function wing(a, b) {
K.wall(M, bk, F, a, b, 0.42, 4.35, [], { sub: 2.4 }); K.slab(M, ST, F, a, b, 0, 0.42, -0.1, 0.07, { sub: 2.4 }); M.quad(m.fret, A2(a, 4.35, 0.02), A2(b, 4.35, 0.02), A2(b, 5.85, 0.02), A2(a, 5.85, 0.02), { n: F.n, uv: [a * 34, 0, b * 34, 64], sub: 2.4 });
M.quad(br, A2(a - 0.5, 5.85, 0), A2(b + 0.4, 5.85, 0), A2(b + 0.4, 5.85, 1.3), A2(a - 0.5, 5.85, 1.3), { n: [0, -1, 0], sub: 3 }); K.slab(M, br, F, a - 0.5, b + 0.4, 5.85, 6.12, 1.1, 1.3, { sub: 3 }); M.quad(m.shinD || (m.shinD = SNOW ? m.shin : K.flat('#4a4744', 90)), A2(a - 0.5, 6.12, 1.3), A2(b + 0.4, 6.12, 1.3), A2(b - 3, 8.4, -6), A2(a + 3, 8.4, -6), { n: [0, 0.95, 0.3], uv: [0, 0, 400, 60], sub: 4 });
[[a - 0.5, a + 3, -1], [b + 0.4, b - 3, 1]].forEach(function (q) { M.quad(m.shinD, A2(q[0], 6.12, 1.3), A2(q[0], 6.12, -20), A2(q[1], 8.4, -20), A2(q[1], 8.4, -6), { n: [q[2] * 0.4, 0.9, 0], sub: 6 }); M.quad(br, A2(q[0], 5.85, 1.3), A2(q[0], 5.85, -20), A2(q[0], 6.12, -20), A2(q[0], 6.12, 1.3), { n: [q[2], 0, 0], sub: 6 }); });
}
wing(0, c - 4.25); wing(c + 4.25, W0);
[-1, 1].forEach(function (s) {
var a = c + s * 4.25, b = c + s * 3.0, F2 = s < 0 ? side(A2(a, 0, 0.02).filter(function (v, n) { return n - 1; }), A2(b, 0, -2.4).filter(function (v, n) { return n - 1; })) : side(A2(b, 0, -2.4).filter(function (v, n) { return n - 1; }), A2(a, 0, 0.02).filter(function (v, n) { return n - 1; }));
K.wall(M, ST, F2, 0, F2.l, 0, 5.85, [], { sub: 1.1, tpm: 26 }); M.quad(ST, A2(s < 0 ? a - 0.55 : a - 0.02, 0, 0.09), A2(s < 0 ? a + 0.02 : a + 0.55, 0, 0.09), A2(s < 0 ? a + 0.02 : a + 0.28, 5.85, 0.09), A2(s < 0 ? a - 0.28 : a - 0.02, 5.85, 0.09), { n: F.n, uv: [0, 0, 16, 150], sub: 1.2 }); M.quad(ST, A2(a, 0, -20), A2(a, 0, 0.05), A2(a, 5.85, 0.05), A2(a, 5.85, -20), { n: [-s, 0, 0], sub: 8 });
var p = c + s * 1.43; K.slab(M, ST, F, p - 0.25, p + 0.25, 0, 6.05, -2.3, -1.35, { sub: 0.9, tpm: 26 }); M.chain(ST, [A2(p, 2.62, -1.4), A2(p, 2.72, -1.35), A2(p, 4.4, -1.35), A2(p, 6.2, -1.35)], [[0.25, 0.1], [0.27, 0.27], [0.27, 0.27], [0.27, 0.27]], 14, { cap: true, axis: [1, 0, 0] }); K.slab(M, m.conc, F, p - 0.2, p + 0.2, 0, 0.72, -1.3, -0.95, {});
});
K.wall(M, ST, F, c - 3.05, c + 3.05, 3.62, 4.85, [], { d: -2.4, sub: 1, tpm: 26 }); K.slab(M, ST, F, c - 3.05, c + 3.05, 4.85, 4.98, -2.5, -2.28, { sub: 2 });
K.slab(M, ST, F, c - 1.2, c + 1.2, 4.0, 5.95, -2.35, -1.45, { sub: 0.8, tpm: 22 });
m.nm = { mode: 1, fine: true, bias: 0.002, t: paint(512, 416, function (x, w, h) { x.clearRect(0, 0, w, h); var q, cx = w / 2, cy = h / 2; x.lineWidth = 13; x.strokeStyle = '#a8462d'; for (q = 0; q < 3; q++) { var d = 62 + q * 36, y = 40; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(cx - d, cy + s * y); x.lineTo(cx, cy + s * (y + d)); x.lineTo(cx + d, cy + s * y); x.stroke(); }); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 47px "Trebuchet MS",Verdana,Arial,sans-serif'; [['NATIONAL MUSEUM OF', cy - 25], ['MEXICAN ART', cy + 27]].forEach(function (t) { x.fillStyle = '#cfc8b8'; x.fillRect(0, t[1] - 27, w, 54); x.fillStyle = '#7d2614'; x.fillText(t[0], cx, t[1], w - 14); }); }) };
M.quad(m.nm, A2(c - 1.14, 4.04, -1.445), A2(c + 1.14, 4.04, -1.445), A2(c + 1.14, 5.92, -1.445), A2(c - 1.14, 5.92, -1.445), { n: F.n, sub: 0.8 });
var inn = { t: paint(32, 64, function (x, w, h) { R(x, LIT ? '#5a4630' : '#23282b', 0, 0, w, h); R(x, LIT ? '#7d6340' : '#3b474d', 0, 0, w, 20); x.globalAlpha = 0.3; x.fillStyle = '#c3d2da'; x.beginPath(); x.moveTo(8, 0); x.lineTo(17, 0); x.lineTo(5, 64); x.lineTo(-4, 64); x.fill(); x.globalAlpha = 1; R(x, LIT ? '#3a2d20' : '#181b1d', 0, 50, w, 14); }), lit: LIT, c: LIT ? [0.8, 0.8, 0.8] : null };
M.quad(inn, A2(c - 3, 0, -2.42), A2(c + 3, 0, -2.42), A2(c + 3, 3.62, -2.42), A2(c - 3, 3.62, -2.42), { n: F.n, uv: [0, 0, 160, 64], sub: 1.2 });
function fr(a, b, y0, y1) { K.slab(M, br, F, c + a, c + b, y0, y1, -2.42, -2.3, { sub: 2 }); }
[-3, -2.0, -1.72, -1.16, -0.03, 1.1, 1.66, 1.94, 2.94].forEach(function (a, n) { fr(a, a + 0.07, 0, n > 2 ? (n < 6 ? 3.62 : 3.62) : 3.62); }); [[0, 0.1], [2.22, 2.42], [3.52, 3.62]].forEach(function (q) { fr(-3, 3, q[0], q[1]); }); [[-1.1, 1.1], [-3, -1.9], [1.9, 3]].forEach(function (q) { fr(q[0], q[1], 0.98, 1.04); }); [-0.13, 0.13, -2.1, 2.1].forEach(function (a) { M.chain(m.gutter, [A2(c + a, 0.95, -2.24), A2(c + a, 1.3, -2.24)], [0.018, 0.018], 4, {}); });
m.n52 = { mode: 1, fine: true, bias: 0.002, t: paint(128, 32, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#d9d2c0'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1852', w / 2, h / 2 + 1); }) }; M.quad(m.n52, A2(c - 0.3, 2.62, -2.28), A2(c + 0.3, 2.62, -2.28), A2(c + 0.3, 2.8, -2.28), A2(c - 0.3, 2.8, -2.28), { n: F.n });
M.quad(ST, A2(c - 1.2, 4.0, -2.4), A2(c + 1.2, 4.0, -2.4), A2(c + 1.2, 4.0, -1.45), A2(c - 1.2, 4.0, -1.45), { n: [0, -1, 0] }); M.disc({ t: E.solid(LIT ? '#fff0cf' : '#e8e4d8'), lit: true, two: true }, A2(c, 0, 0)[0], 3.985, Z - 1.9, 0.14, 10, { down: true });
if (LIT) { light(A2(c, 3.8, -1.6), [1, 0.84, 0.58], NT ? 2.2 : 1.3, 9, { no: true }); light(A2(c, 3.4, 1.4), [1, 0.84, 0.58], NT ? 1.0 : 0.5, 8, { no: true }); GLO.push([A2(c, 0, 0)[0], 3.9, Z - 1.9, 0.9, [255, 226, 170], 0.35]); }
[[[-193.4, 160], [-193.4, 205]], [[-122, 205], [-122, 160]], [[-122, 160], [-193.4, 160]]].forEach(function (q) { var F3 = side(q[0], q[1]); K.wall(M, bk, F3, 0, F3.l, 0, 5.9, [], { sub: 6 }); K.slab(M, br, F3, 0, F3.l, 5.85, 6.12, 0, 1, { sub: 8 }); });
[[-186, 206], [-181, 206.1], [-160.4, 206.1], [-155, 206], [-149, 206.2], [-140, 206], [-132, 206.1]].forEach(function (q, n) { bush(q[0], q[1], 1.1, 0.75, 1200 + n); });
})();
var gp = K.flat('#1f5f4c', 40), bl = { t: K.flat('#2453b4', 40).t, two: true }, lime = { t: K.flat('#a3bb2c', 40).t, two: true }, deck = K.flat('#4a4d52', 60), pale = K.flat('#c9cbc6', 40), tim = K.flat(SNOW ? '#c7c8c6' : '#8b8171', 90);
var SWG = [], SWX = [-66, -59, -52, -45, -38, -31];
(function () {
floor(m.chips, PG[0], PG[1], PG[2], PG[3], 0.006, 22, 2.8, [[-37, -25, 161, 170]]); floor(m.grass, -37, -25, 161, 170, 0.05, 15, 4);
[[PG[0], PG[1], PG[2], PG[2] + 0.25], [PG[0], PG[1], PG[3] - 0.25, PG[3]], [PG[0], PG[0] + 0.25, PG[2], PG[3]], [PG[1] - 0.25, PG[1], PG[2], PG[3]], [-37.2, -24.8, 169.9, 170.2], [-37.2, -36.95, 161, 170], [-25.05, -24.8, 161, 170]].forEach(function (q) { M.box(tim, q[0], q[1], 0, 0.36, q[2], q[3], { tpm: 30, sub: 3 }); });
function post(x, z, h2, c) { M.chain(c || gp, [[x, 0, z], [x, h2, z]], [0.075, 0.075], 7, { cap: true }); }
function tower(x, z, w, dy, top, roof) { [[-w, -w], [w, -w], [w, w], [-w, w]].forEach(function (q) { post(x + q[0], z + q[1], roof ? top : top - 0.2); }); M.box(deck, x - w, x + w, dy - 0.1, dy, z - w, z + w, { sub: 2 }); if (roof) { var c = [x, top + 0.95, z], e = w + 0.32, P = [[-e, -e], [e, -e], [e, e], [-e, e]]; P.forEach(function (p, n) { var q = P[(n + 1) % 4], nn = [(p[0] + q[0]) * 0.35, 0.8, (p[1] + q[1]) * 0.35]; M.tri(bl, [x + p[0], top, z + p[1]], [x + q[0], top, z + q[1]], c, nn, nn, nn, [0, 0], [30, 0], [15, 30]); }); M.box(bl, x - e, x + e, top - 0.08, top + 0.02, z - e, z + e, {}); } }
function panel(x0, z0, x1, z1, y0, c) { var n = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? [0, 0.1, 1] : [1, 0.1, 0]; M.quad(c || lime, [x0, y0, z0], [x1, y0, z1], [x1, y0 + 0.95, z1], [x0, y0 + 0.95, z0], { n: n }); }
function slide(P, w) { var s = 0; M.chain(bl, P, P.map(function () { return [w, 0.05]; }), 6, { axes: P.map(function (p, n) { var a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [-(b[2] - a[2]) / l, 0, (b[0] - a[0]) / l]; }) }); [-1, 1].forEach(function (e) { M.chain(bl, P.map(function (p, n) { var a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [p[0] - (b[2] - a[2]) / l * w * e, p[1] + 0.12, p[2] + (b[0] - a[0]) / l * w * e]; }), P.map(function () { return [0.05, 0.13]; }), 5, { cap: true, axis: [0, 0, 1] }); }); return s; }
var x = -45, z = 178.5;
tower(x, z, 0.85, 1.5, 3.7, true); tower(x + 3.4, z + 0.8, 0.85, 1.9, 3.6, false); tower(x - 3.6, z - 0.6, 0.85, 1.2, 3.0, false); tower(x + 1.2, z - 3.6, 0.8, 1.5, 3.3, false);
[[x - 2.75, x - 0.85, z - 0.4], [x + 0.85, x + 2.55, z + 0.4]].forEach(function (q) { M.box(deck, q[0], q[1], 1.42, 1.5, q[2] - 0.55, q[2] + 0.55, {}); [-0.55, 0.55].forEach(function (e) { M.chain(bl, [[q[0], 2.3, q[2] + e], [(q[0] + q[1]) / 2, 2.5, q[2] + e], [q[1], 2.3, q[2] + e]], [0.03, 0.03, 0.03], 5, {}); for (var n = 0; n < 6; n++) { var u = q[0] + (q[1] - q[0]) * (n + 0.5) / 6; M.chain(bl, [[u, 1.5, q[2] + e], [u, 2.42, q[2] + e]], [0.016, 0.016], 3, {}); } }); });
M.box(deck, x + 0.4, x + 2.0, 1.42, 1.5, z - 2.9, z - 0.8, {});
panel(x - 0.85, z + 0.85, x + 0.85, z + 0.85, 1.55); panel(x + 2.55, z - 0.05, x + 4.2, z - 0.05, 1.95); panel(x - 4.45, z + 0.25, x - 4.45, z - 1.45, 1.25); panel(x + 0.4, z - 4.4, x + 2.0, z - 4.4, 1.55); panel(x + 4.25, z - 0.05, x + 4.25, z + 0.8, 1.95, bl);
slide([[x + 3.7, 1.95, z + 1.6], [x + 4.6, 1.85, z + 2.7], [x + 6.2, 1.1, z + 4.3], [x + 7.6, 0.5, z + 5.7], [x + 8.3, 0.36, z + 6.4]], 0.34); slide([[x - 3.6, 1.25, z + 0.25], [x - 3.5, 1.2, z + 1.2], [x - 2.7, 0.75, z + 2.6], [x - 1.7, 0.4, z + 3.7], [x - 1.2, 0.34, z + 4.2]], 0.32);
var sp = []; for (var n = 0; n < 11; n++) { var a = 2.6 - n * 0.42; sp.push([x + 2.6 + Math.cos(a) * 1.25 + 1.0, 1.55 - n * 0.118, z - 4.6 - Math.sin(a) * 1.25]); } slide(sp, 0.34);
[0, 0.32].forEach(function (e) { var P = []; for (var n2 = 0; n2 < 7; n2++) { var a2 = n2 / 6 * 1.75; P.push([x + 4.25 + Math.sin(a2) * 1.5, 0.02 + 0 + Math.cos(a2) * 1.9 * 1.3 + 0.4 * (1 - n2 / 6), z + 0.1 + e]); } M.chain(bl, P, P.map(function () { return 0.03; }), 5, {}); });
[[x - 9.2, z - 1.2], [x - 9.2, z], [x - 5.6, z - 1.2], [x - 5.6, z]].forEach(function (q) { post(q[0], q[1], 2.35); }); [-1.2, 0].forEach(function (e) { M.chain(bl, [[x - 9.2, 2.25, z + e], [x - 5.6, 2.25, z + e]], [0.035, 0.035], 5, {}); }); for (n = 0; n < 9; n++) M.chain(bl, [[x - 9 + n * 0.41, 2.25, z - 1.2], [x - 9 + n * 0.41, 2.25, z]], [0.02, 0.02], 4, {}); for (n = 0; n < 4; n++) { post(x + 3.2 + n * 0.85, z - 2.6 - (n % 2) * 0.3, 0.42 + n * 0.12, bl); M.disc(bl, x + 3.2 + n * 0.85, 0.45 + n * 0.12, z - 2.6 - (n % 2) * 0.3, 0.2, 9); }
tower(-64, 184, 0.7, 0.9, 2.7, true); tower(-61.6, 184, 0.7, 0.9, 2.2, false); M.box(deck, -63.3, -62.3, 0.82, 0.9, 183.5, 184.5, {}); panel(-64.7, 184.7, -63.3, 184.7, 0.95); slide([[-60.9, 0.95, 184], [-60.2, 0.9, 184.1], [-59.2, 0.5, 184.3], [-58.4, 0.3, 184.4]], 0.3);
post(-29.5, 176.6, 2.2, bl); M.lathe(lime, -29.5, 176.6, [[1.15, 2.05], [0.95, 2.28], [0.4, 2.4], [0.02, 2.42]], 12, {});
[-0.55, 0.55].forEach(function (e) { var P = []; for (var n3 = 0; n3 < 11; n3++) { var a3 = n3 / 10 * 3.1416; P.push([-24.6 - Math.cos(a3) * 1.9, Math.pow(Math.sin(a3), 0.75) * 2.7, 182.8 + e * (1.5 - Math.sin(a3))]); } M.chain(gp, P, P.map(function () { return 0.065; }), 6, {}); }); [-1.1, 1.1].forEach(function (e) { M.chain(m.black, [[-24.6 + e * 0.9, 2.5, 182.8], [-24.6 + e * 0.6, 0.6, 182.8]], [0.012, 0.012], 3, {}); }); M.lathe(bl, -24.6, 182.8, [[0.3, 0.46], [0.72, 0.52], [0.78, 0.64], [0.7, 0.62], [0.02, 0.56]], 12, {});
(function (bx, bz) { M.chain(bl, [[bx - 1.5, 0.72, bz], [bx - 0.9, 0.42, bz], [bx, 0.34, bz], [bx + 0.9, 0.42, bz], [bx + 1.5, 0.72, bz]], [[0.05, 0.1], [0.16, 0.2], [0.18, 0.26], [0.16, 0.2], [0.05, 0.1]], 7, { cap: true }); M.lathe(m.gray2, bx, bz, [[0.16, 0], [0.12, 0.05], [0.12, 0.3]], 8, {}); [-0.75, 0.75].forEach(function (e) { M.box(lime, bx + e - 0.16, bx + e + 0.16, 0.6, 0.64, bz - 0.22, bz + 0.22, {}); M.chain(gp, [[bx + e * 0.62, 0.6, bz - 0.18], [bx + e * 0.62, 0.95, bz - 0.18], [bx + e * 0.62, 0.95, bz + 0.18], [bx + e * 0.62, 0.6, bz + 0.18]], [0.02, 0.02, 0.02, 0.02], 4, { axes: [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]] }); }); K.shadow(M, bx, bz, 1.6, 0.5, 0.03); })(-42.4, 193.4);
[[-37.6, 194.6, '#c23b30', 0.5], [-46.6, 197.0, '#d9a42c', -0.7]].forEach(function (q) { var f = M.n, c = K.flat(q[2], 30), P = []; for (var n4 = 0; n4 < 15; n4++) P.push([Math.cos(n4 * 1.3) * 0.085, 0.03 + n4 * 0.024, Math.sin(n4 * 1.3) * 0.085]); M.chain(m.black, P, P.map(function () { return 0.016; }), 4, {}); M.chain(c, [[-0.36, 0.52, 0], [-0.2, 0.56, 0], [0.12, 0.54, 0], [0.3, 0.76, 0], [0.42, 0.86, 0], [0.56, 0.8, 0]], [[0.04, 0.05], [0.13, 0.14], [0.13, 0.15], [0.09, 0.09], [0.1, 0.09], [0.05, 0.05]], 8, { cap: true, axis: [0, 0, 1] }); M.chain(m.black, [[0.26, 0.82, -0.2], [0.26, 0.82, 0.2]], [0.02, 0.02], 4, {}); M.box(c, -0.03, 0.03, 0.3, 0.36, -0.24, 0.24, {}); M.place(f, q[0], 0, q[1], q[3], 1); K.shadow(M, q[0], q[1], 0.6, 0.4, 0.03); });
M.box(m.slat, -54.6, -51.4, 0.22, 0.32, 189.0, 189.16, {}); [-54.2, -51.8].forEach(function (x9) { M.box(gp, x9 - 0.05, x9 + 0.05, 0, 0.22, 189.0, 189.16, {}); });
SWX.forEach(function (sx) { post(sx, 201, 2.75); }); M.chain(pale, [[SWX[0], 2.62, 201], [SWX[5], 2.62, 201]], [0.05, 0.05], 6, { axis: [0, 1, 0] });
for (n = 0; n < 5; n++) [2.2, 4.8].forEach(function (d) { SWG.push({ x: SWX[n] + d, z: 201, ph: r() * 6, tub: n > 2 }); });
[[-12, 176, 3.1416], [-12, 190, 3.1416], [-31, 169.2, 1.5708]].forEach(function (q) { bench(q[0], q[1], q[2]); });
})();
function bench(x, z, ry) { var f = M.n; [0.0, 0.14, 0.28].forEach(function (d) { M.box(m.slat, -0.85, 0.85, 0.42, 0.46, d - 0.12, d, {}); }); [0.6, 0.76].forEach(function (y) { M.box(m.slat, -0.85, 0.85, y, y + 0.11, -0.21, -0.17, {}); }); [-0.7, 0.7].forEach(function (e) { M.box(m.black, e - 0.025, e + 0.025, 0, 0.42, -0.14, 0.26, {}); M.box(m.black, e - 0.025, e + 0.025, 0.42, 0.86, -0.25, -0.2, {}); }); if (SNOW) M.box(m.lump, -0.8, 0.8, 0.46, 0.52, -0.1, 0.26, {}); M.place(f, x, 0, z, ry, 1); K.shadow(M, x, z, 0.9, 0.5, 0.034); }
[[-55.2, 66.4, 1.5708], [-47.4, 71, -1.5708], [-31.4, 77.6, -0.76], [-79.9, 40.5, 3.1416], [-79.9, 55, 3.1416], [-34, 103.6, 3.0], [-30.5, 124.4, 2.7], [-17.4, 75.6, 1.75], [-122, 100, 0]].forEach(function (q) { bench(q[0], q[1], q[2]); });
var LMP = [[-84.5, 26], [-84.5, 45], [-84.5, 63.4], [-70, 71.2], [-57.6, 66.2], [-42.4, 66], [-29.4, 74.2], [-14.6, 80.4], [-35.4, 97.4], [-36.6, 116.6], [-29.2, 131.6], [-19, 142.4], [-77, 160], [-77, 184], [-121.6, 46], [-121.6, 84], [-121.6, 122], [-46, 154.6], [-23, 172.4], [-88, 153.6], [-33.4, 204], [-58.4, 204], [-22.7, 28.6], [-9.3, 27.8]];
LMP.forEach(function (q) { var x = q[0], z = q[1]; M.lathe(m.dkgreen, x, z, [[0.2, 0], [0.2, 0.12], [0.13, 0.2], [0.12, 0.6], [0.07, 0.75], [0.05, 3.35], [0.08, 3.42], [0.08, 3.5]], 8, {}); M.lathe({ t: E.solid(LIT ? '#fff0cc' : '#dfe0d6'), lit: LIT }, x, z, [[0.09, 3.46], [0.2, 3.62], [0.2, 3.7]], 9, {}); M.lathe(m.dkgreen, x, z, [[0.33, 3.66], [0.29, 3.82], [0.16, 4.0], [0.05, 4.06], [0.04, 4.2], [0, 4.25]], 10, {}); K.shadow(M, x, z, 0.4, 0.4, 0.035); if (LIT) { light([x, 3.5, z], [1, 0.8, 0.52], NT ? 2.1 : 1.1, 12, { no: true }); GLO.push([x, 3.6, z, 1.3, [255, 220, 160], NT ? 0.42 : 0.26]); } });
(function () {
var x0 = -15.3, x1 = -10.7, z0 = 17.35, z1 = 18.85, j, P; K.pave(M, -15.9, -10, 18.9, 19.7, 1); [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [-13.8, z1], [-12.2, z1]].forEach(function (q) { M.chain(m.black, [[q[0], 0, q[1]], [q[0], 2.36, q[1]]], [0.06, 0.06], 6, {}); M.lathe(m.gray2, q[0], q[1], [[0.09, 0], [0.09, 0.12], [0.06, 0.14]], 7, {}); });
M.box(m.black, x0 - 0.2, x1 + 0.2, 2.34, 2.5, z0 - 0.14, z0 - 0.06, {}); M.box(m.black, x0 - 0.2, x1 + 0.2, 2.34, 2.5, z1 + 0.06, z1 + 0.14, {});
for (j = 0; j < 6; j++) { var a = j / 6 * 3.1416, b = (j + 1) / 6 * 3.1416, zc = (z0 + z1) / 2, rz = 0.89, p = [zc - Math.cos(a) * rz, 2.5 + Math.sin(a) * 0.36], q = [zc - Math.cos(b) * rz, 2.5 + Math.sin(b) * 0.36], nn = [0, Math.sin((a + b) / 2), -Math.cos((a + b) / 2)]; M.quad({ t: K.flat('#1b1c20', 30).t, two: true }, [x0 - 0.2, p[1], p[0]], [x1 + 0.2, p[1], p[0]], [x1 + 0.2, q[1], q[0]], [x0 - 0.2, q[1], q[0]], { n: nn, sub: 1.5 }); } for (j = 0; j < 6; j++) { var rx = x0 - 0.2 + j * 1.0; P = []; for (k = 0; k < 7; k++) { a = k / 6 * 3.1416; P.push([rx, 2.51 + Math.sin(a) * 0.37, (z0 + z1) / 2 - Math.cos(a) * 0.9]); } M.chain(K.flat('#33353b', 20), P, P.map(function () { return 0.022; }), 4, {}); }
[x0 - 0.2, x1 + 0.2].forEach(function (x, e) { var c = [x, 2.5, (z0 + z1) / 2]; for (var j2 = 0; j2 < 6; j2++) { var a4 = j2 / 6 * 3.1416, b4 = (j2 + 1) / 6 * 3.1416; M.tri(m.black, c, [x, 2.5 + Math.sin(a4) * 0.36, c[2] - Math.cos(a4) * 0.89], [x, 2.5 + Math.sin(b4) * 0.36, c[2] - Math.cos(b4) * 0.89], [e ? 1 : -1, 0, 0], [e ? 1 : -1, 0, 0], [e ? 1 : -1, 0, 0], [0, 0], [1, 0], [1, 1]); } });
m.gls = { mode: 1, two: true, a: LIT ? 0.14 : 0.24, t: paint(64, 64, function (x, w, h) { R(x, '#b9cdd6', 0, 0, w, h); x.globalAlpha = 0.5; x.fillStyle = '#eef5f8'; x.beginPath(); x.moveTo(10, 0); x.lineTo(24, 0); x.lineTo(6, 64); x.lineTo(-8, 64); x.fill(); x.globalAlpha = 1; }) }; [[x0, -13.8], [-13.8, -12.2], [-12.2, x1]].forEach(function (q) { G.quad(m.gls, [q[0] + 0.05, 0.25, z1], [q[1] - 0.05, 0.25, z1], [q[1] - 0.05, 2.2, z1], [q[0] + 0.05, 2.2, z1], { n: [0, 0, 1], sub: 3 }); }); G.quad(m.gls, [x1, 0.25, z0 + 0.1], [x1, 0.25, z1 - 0.1], [x1, 2.2, z1 - 0.1], [x1, 2.2, z0 + 0.1], { n: [1, 0, 0], sub: 3 });
m.mapb = { two: true, t: paint(32, 64, function (x, w, h) { R(x, '#e4e2d6', 0, 0, w, h); R(x, '#2c5c9a', 0, 0, w, 8); for (var q = 0; q < 14; q++) { x.globalAlpha = 0.7; R(x, pk(r, ['#8aa06a', '#b0b4b8', '#c9a13e', '#9a9c9e']), 3 + r() * 20, 11 + r() * 44, 2 + r() * 12, 1 + r() * 5); } x.globalAlpha = 1; R(x, '#b5b3a8', 0, 12, 1, 52); }), lit: LIT, c: LIT ? [0.9, 0.9, 0.88] : null }; M.box(m.black, x0 - 0.05, x0 + 0.05, 0.62, 2.0, z0 + 0.12, z1 - 0.12, {}); M.quad(m.mapb, [x0 + 0.056, 0.72, z1 - 0.2], [x0 + 0.056, 0.72, z0 + 0.2], [x0 + 0.056, 1.9, z0 + 0.2], [x0 + 0.056, 1.9, z1 - 0.2], { n: [1, 0, 0] });
M.box(K.flat('#3a3c40', 30), -14.4, -11.7, 0.42, 0.48, z1 - 0.52, z1 - 0.12, {}); [-14.1, -13, -12].forEach(function (x) { M.box(m.black, x - 0.03, x + 0.03, 0, 0.42, z1 - 0.4, z1 - 0.2, {}); }); K.shadow(M, -13, 18.1, 2.8, 1.2, 0.012);
if (LIT) { M.quad({ t: E.solid('#f6f4e4'), lit: true }, [-14.4, 2.44, 18.0], [-11.6, 2.44, 18.0], [-11.6, 2.44, 18.14], [-14.4, 2.44, 18.14], { n: [0, -1, 0] }); light([-13, 2.3, 17.9], [0.95, 1, 0.92], NT ? 1.7 : 1.0, 7, { no: true }); GLO.push([-13, 2.4, 18.05, 1.4, [230, 240, 225], 0.22]); }
m.stop = { fine: true, mode: 1, two: true, t: paint(128, 192, function (x, w, h) { R(x, '#f2f2ee', 0, 0, w, h); R(x, '#1f5fae', 0, 0, w, 62); x.fillStyle = '#ffffff'; x.font = 'bold 30px Arial'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('cta', 10, 32); x.fillStyle = '#ffffff'; x.fillRect(74, 14, 40, 28); x.fillStyle = '#1f5fae'; x.fillRect(79, 19, 13, 11); x.fillRect(96, 19, 13, 11); x.fillStyle = '#ffffff'; x.fillRect(79, 42, 8, 6); x.fillRect(101, 42, 8, 6); x.fillStyle = '#23262a'; x.font = 'bold 62px Arial'; x.textAlign = 'center'; x.fillText('18', w / 2, 100); x.font = 'bold 21px Arial'; x.fillText('16th/18th', w / 2, 146); R(x, '#9aa0a4', 14, 166, 100, 4); R(x, '#9aa0a4', 14, 176, 70, 4); }) };
M.chain(m.black, [[-8.95, 0, 16.6], [-8.95, 3.0, 16.6]], [0.05, 0.045], 6, {}); M.lathe(m.black, -8.95, 16.6, [[0.2, 0], [0.2, 0.05], [0.06, 0.1]], 8, {}); M.quad(m.stop, [-9.25, 2.1, 16.55], [-8.65, 2.1, 16.55], [-8.65, 2.98, 16.55], [-9.25, 2.98, 16.55], { n: [0, 0, -1], uv: [128, 0, 0, 192] }); M.quad(m.stop, [-8.95, 2.1, 16.3], [-8.95, 2.1, 16.9], [-8.95, 2.98, 16.9], [-8.95, 2.98, 16.3], { n: [1, 0, 0], uv: [128, 0, 0, 192] });
function cart(x, z, c, cl, ry) { var f = M.n; M.box(c, -0.27, 0.27, 0.1, 0.98, -0.3, 0.3, { sub: 2 }); M.box(cl, -0.31, 0.31, 0.98, 1.06, -0.33, 0.36, { sub: 2 }); M.box(cl, -0.29, 0.29, 0.86, 0.98, 0.28, 0.34, {}); [-1, 1].forEach(function (s) { M.chain(m.black, [[s * 0.22, 0.12, -0.3], [s * 0.3, 0.12, -0.3]], [0.12, 0.12], 8, { axis: [0, 1, 0], cap: true }); }); M.place(f, x, 0, z, ry, 1); K.shadow(M, x, z, 0.5, 0.5, 0.034); }
cart(-22.4, 20.1, m.bin, m.binL, 1.6); cart(-21.3, 20.3, m.binG, m.binG, 1.5); cart(-20.4, 20.0, m.bin, m.binL, 1.7); cart(-19.75, 20.7, m.bin, m.binL, 1.45); cart(-25.2, 17.8, m.bin, m.binL, -1.5); cart(-86.2, 22.2, m.bin, m.binL, 0); cart(-60.4, 71.6, m.bin, m.binL, -1.5); cart(-42.6, 153.6, m.bin, m.binL, 1.5);
[[-9.9, 18.75, '#a32a22'], [-9.3, 18.75, '#c9c7bd']].forEach(function (q) { M.box(K.flat(q[2], 30), q[0] - 0.24, q[0] + 0.24, 0.25, 1.15, q[1] - 0.2, q[1] + 0.2, {}); M.box(m.black, q[0] - 0.18, q[0] + 0.18, 0.78, 1.06, q[1] - 0.215, q[1] - 0.2, {}); M.box(m.black, q[0] - 0.05, q[0] + 0.05, 0, 0.25, q[1] - 0.05, q[1] + 0.05, {}); });
})();
var BZ = 26, BP = [[-20.15, 2.44], [-18.4, 2.42], [-17.2, 2.48], [-15.35, 2.58], [-14.05, 2.62], [-12.05, 2.7]], BH = [2.3, 2.1, 1.94, 2.16, 2.36];
(function () {
BP.forEach(function (p) { M.chain(m.bluep, [[p[0], 0, BZ], [p[0], p[1], BZ]], [0.057, 0.057], 9, { cap: true }); M.lathe(m.conc, p[0], BZ, [[0.27, 0], [0.2, 0.06], [0.08, 0.14], [0.06, 0.15]], 9, {}); K.shadow(M, p[0], BZ, 0.45, 0.45, 0.036); }); BH.forEach(function (h, n) { M.chain(m.bluep, [[BP[n][0], h, BZ], [BP[n + 1][0], h, BZ]], [0.021, 0.021], 7, { axis: [0, 1, 0] }); });
patch(m.bald, -16, 26.3, 7.4, 3.6, 0.033, 0); patch(m.bald, -15, 24.4, 6.4, 2.6, 0.034, 0.1); patch(m.bald, -16, 29.4, 7, 3.4, 0.0335, 0.2); [[-18.6, 22.6, 2.4], [-11.4, 23, 2.6], [-21.6, 27.6, 1.8], [-12.6, 28.8, 1.5]].forEach(function (q, n) { patch(m.tuft, q[0], q[1], q[2], q[2] * 0.6, 0.037, n); });
[[-13.6, 38.2, 1.25, 2.6], [-13.6, 38.95, 1.25, 2.6], [-17.4, 40, 1.7, 1.6], [-19.8, 40, 1.3, 1.6]].forEach(function (q) { M.chain(m.bluep, [[q[0] - q[3] / 2, 0, q[1]], [q[0] - q[3] / 2, q[2], q[1]], [q[0] + q[3] / 2, q[2], q[1]], [q[0] + q[3] / 2, 0, q[1]]], [0.035, 0.035, 0.035, 0.035], 6, { axes: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]] }); }); patch(m.bald, -15.6, 39.4, 4.6, 2.2, 0.033, 0);
})();
var gb = K.brick('#8c8c8c', '#74726f', 0.14), tb = K.stone('#b89f7e', true), b1 = K.brick('#8a4a38', '#6d4a40', 0.2), b2 = K.brick('#a58a66', '#86714f', 0.16), b3 = K.brick('#743c30', '#5a322a', 0.22), b4 = K.brick('#93705a', '#75604f', 0.18), gs = K.stone('#a99b84', true); m.tar = K.flat('#55534f', 90);
function bldg(x0, x1, z, dir, h, mat, o) { var w = x1 - x0, dp = o.depth || 16, zb = z - dir * dp; K.house(M, K.face(dir > 0 ? x0 : x1, z, dir, 0, 0, dir), w - 0.05, h, { mat: mat, trim: o.trim || gs, n: o.n || 3, shop: o.shop, wood: o.wood, depth: dp }); M.quad(m.tar, [x0, h - 0.4, Math.max(z, zb)], [x1, h - 0.4, Math.max(z, zb)], [x1, h - 0.4, Math.min(z, zb)], [x0, h - 0.4, Math.min(z, zb)], { n: [0, 1, 0], sub: 8 }); }
var FR = {}; function front(col, fl, n, shop, v) { var key = [col, fl, n, shop, v].join(); if (!FR[key]) { var q = K.rng(key.length * 31 + v * 7 + fl), lit = []; FR[key] = [{ t: paint(n > 3 ? 128 : 64, 64, function (x, w, h) { R(x, col, 0, 0, w, h); speck(x, w, h, col, 200, q, 0.84, 1.1, 3); R(x, sh(col, 1.25), 0, 0, w, 3); R(x, sh(col, 0.6), 0, 3, w, 1); var fh = (h - 6) / fl; for (var a = 0; a < fl; a++) for (var b = 0; b < n; b++) { if (shop) if (a > fl - 2) break; var bx = Math.round((b + 0.5) * w / n - 4), by = 6 + a * fh + fh * 0.18; R(x, sh(col, 1.3), bx - 1, by - 1, 10, fh * 0.6 + 2); R(x, LIT ? '#1a2130' : '#3f4e5c', bx, by, 8, fh * 0.6); if (!LIT) R(x, '#7f93a4', bx, by, 8, fh * 0.2); if (q() < 0.4) lit.push([bx, by, 8, fh * 0.6]); } if (shop) { R(x, sh(col, 0.5), 0, h - fh, w, 2); R(x, '#2a3238', 4, h - fh * 0.78, w - 20, fh * 0.6); R(x, '#202428', w - 13, h - fh * 0.8, 9, fh * 0.8); lit.push([5, h - fh * 0.72, w - 22, fh * 0.5]); } }) }, { lit: true, mode: 1, bias: 0.02, c: [0.8, 0.72, 0.58], t: paint(n > 3 ? 128 : 64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); lit.forEach(function (l) { R(x, pk(q, ['#e2a558', '#e8bd7a', '#c98a52']), l[0], l[1], l[2], l[3]); }); }) }]; } return FR[key]; }
function card(a, b, h, col, fl, n, shop, v, dep) { var F = side(a, b), f = front(col, fl, n, shop, v), P = F.at; M.quad(f[0], P(0, 0, 0), P(F.l, 0, 0), P(F.l, h, 0), P(0, h, 0), { n: F.n, sub: 7 }); if (LIT) M.quad(f[1], P(0, 0, 0.03), P(F.l, 0, 0.03), P(F.l, h, 0.03), P(0, h, 0.03), { n: F.n, sub: 40 }); var wl = { t: K.flat(col, 30).t }; M.quad(wl, P(F.l, 0, 0), P(F.l, 0, -dep), P(F.l, h, -dep), P(F.l, h, 0), { n: F.u, sub: 10 }); M.quad(wl, P(0, 0, -dep), P(0, 0, 0), P(0, h, 0), P(0, h, -dep), { n: [-F.u[0], 0, -F.u[2]], sub: 10 }); M.quad(m.tar, P(0, h, 0), P(F.l, h, 0), P(F.l, h, -dep), P(0, h, -dep), { n: [0, 1, 0], sub: 20 }); }
var COL = ['#8a4a38', '#a58a66', '#743c30', '#93705a', '#7f7a72', '#9a5a44', '#b39a74'];
[[-172.3, -164.7, 11.1, 3], [-164.6, -157.7, 11.7, 3], [-157.4, -150.4, 11.6, 3], [-149.4, -143.2, 11.1, 3], [-135.2, -128.4, 7.8, 2], [-128.1, -121.3, 9.8, 3], [-121, -114.2, 7.9, 2], [-113.7, -106.5, 8.4, 2], [-106.4, -99.5, 7.5, 2], [-98.8, -91.9, 6.7, 2], [-91.5, -84.6, 7.8, 2], [-84.3, -77.2, 11.2, 3], [-76.6, -70, 12.6, 3], [-69.9, -62.9, 11.9, 3], [-54.9, -48.4, 3.8, 1]].forEach(function (q, n) { card([q[0], 0], [q[1], 0], q[2], COL[n % 7], q[3], 3, n % 3 ? 0 : 1, n, 16); });
[[-240, -232, 9], [-231, -224, 11], [-223, -215, 8], [-200, -193, 10], [-192.5, -185, 11.5], [-184.6, -177, 9.4]].forEach(function (q, n) { card([q[0], 0], [q[1], 0], q[2], COL[(n + 3) % 7], 3, 3, 0, n + 20, 14); });
bldg(-48.1, -41, 0, 1, 7.6, b1, { n: 3, shop: 1, depth: 20 }); bldg(-40.5, -34, 0, 1, 6.6, b4, { n: 2, shop: 1 });
(function () { var F = K.face(-33.7, 0, 1, 0, 0, 1), w = 7.7, h = 4.7, H2 = [[0.7, 4.4, 0.7, 2.6], [5.2, 6.2, 0.05, 2.6]]; K.wall(M, b2, F, 0, w, 0, h, H2, { sub: 2 }); H2.forEach(function (q) { K.window(M, F, q[0], q[1], q[2], q[3], { frame: m.iron, p: 0.9, depth: 0.2 }); }); K.slab(M, gs, F, 0, w, h - 0.3, h, 0, 0.2, { snow: true }); K.slab(M, K.flat('#2a5a9c', 40), F, 0.6, w - 0.8, 3.45, 4.2, 0, 0.12, {}); var aw = { two: true, t: paint(64, 16, function (x, wd, hh) { for (var q = 0; q < 8; q++) R(x, q % 2 ? '#e6dfd0' : '#b8402f', q * 8, 0, 8, hh); }) }; M.quad(aw, F.at(0.5, 2.5, 1.0), F.at(w - 0.9, 2.5, 1.0), F.at(w - 0.9, 3.35, 0.02), F.at(0.5, 3.35, 0.02), { n: [0, 0.7, 0.7], uv: [0, 0, 128, 14], sub: 2 }); M.quad(aw, F.at(0.5, 2.28, 1.0), F.at(w - 0.9, 2.28, 1.0), F.at(w - 0.9, 2.5, 1.0), F.at(0.5, 2.5, 1.0), { n: [0, 0, 1], uv: [0, 0, 128, 4], sub: 2 }); K.wall(M, b2, K.face(-26, 0, 0, -1, 1, 0), 0, 30, 0, h, [], { sub: 5 }); K.wall(M, b2, K.face(-33.7, -30, 0, 1, -1, 0), 0, 30, 0, h, [], { sub: 5 }); M.quad(m.tar, [-33.7, h - 0.3, 0], [-26, h - 0.3, 0], [-26, h - 0.3, -30], [-33.7, h - 0.3, -30], { n: [0, 1, 0], sub: 8 }); })();
bldg(-25.9, -19.3, 0, 1, 12.4, tb, { n: 3, shop: 0, depth: 20, trim: K.stone('#9a4b38', false) });
(function () { var F = K.face(-25.9, 0, 1, 0, 0, 1), rd = K.stone('#9a4b38', false); [1.1, 3.3, 5.5].forEach(function (c) { [6.5, 9.6].forEach(function (y) { var P = [], q; for (q = 0; q < 7; q++) { var a = q / 6 * 3.1416; P.push(F.at(c - Math.cos(a) * 0.62, y - 0.05 + Math.sin(a) * 0.5, 0.05)); } M.chain(rd, P, P.map(function () { return [0.09, 0.07]; }), 5, {}); }); }); var a = F.at(1.6, 12.4, 0.2), b = F.at(5.0, 12.4, 0.2), c2 = F.at(3.3, 13.9, 0.2); M.tri(rd, a, b, c2, F.n, F.n, F.n, [0, 0], [60, 0], [30, 40]); K.slab(M, rd, F, 0, 6.6, 3.2, 3.6, 0, 0.12, {}); })();
(function () {
var x0 = -19.1, x1 = -10.6, h = 7.0, F = K.face(x0, 0, 1, 0, 0, 1), FE = K.face(x1, 0, 0, -1, 1, 0), w = 8.5, wn = [[1.3, 2.25, 4.5, 6.3], [6.2, 7.15, 4.5, 6.3]], sh2 = [[0.6, 4.6, 0.6, 2.7], [5.4, 6.4, 0.05, 2.7]]; K.wall(M, gb, F, 0, w, 0, h, wn.concat(sh2), { sub: 1.8 }); var AP = F.at(w / 2, 9.9, 0); M.tri(gb, F.at(0, h, 0), F.at(w, h, 0), AP, F.n, F.n, F.n, [0, 0], [340, 0], [170, -116]);
wn.forEach(function (q) { K.window(M, F, q[0], q[1], q[2], q[3], { sill: gs, lintel: gs, p: 0.5 }); }); sh2.forEach(function (q) { K.window(M, F, q[0], q[1], q[2], q[3], { frame: m.iron, p: 0.7, depth: 0.2 }); }); K.slab(M, gs, F, 3.85, 4.65, 7.3, 8.6, 0, 0.05, {}); M.quad(K.pane(0.3), F.at(3.95, 7.4, 0.06), F.at(4.55, 7.4, 0.06), F.at(4.55, 8.5, 0.06), F.at(3.95, 8.5, 0.06), { n: F.n });
var EW = []; for (var q = 0; q < 5; q++) EW.push([1.6 + q * 3.6, 2.5 + q * 3.6, 4.5, 6.2]); EW.push([1.2, 4.6, 0.7, 2.7]); K.wall(M, gb, FE, 0, 20, 0, h, EW, { sub: 2.4 }); EW.forEach(function (e) { K.window(M, FE, e[0], e[1], e[2], e[3], { sill: gs, p: 0.4 }); }); [[0, 1], [w, -1]].forEach(function (s) { M.quad(m.shin, F.at(s[0] - s[1] * 0.3, h - 0.2, 0.3), AP.slice(0, 1).concat([10.0, 0.3]), AP.slice(0, 1).concat([10.0, -20]), F.at(s[0] - s[1] * 0.3, h - 0.2, -20), { n: [-s[1] * 0.56, 0.83, 0], uv: [0, 0, 100, 400], sub: 4 }); });
var red = { t: K.flat('#8f2a26', 40).t, two: true }; M.quad(red, F.at(0.2, 2.75, 1.1), F.at(w + 0.9, 2.75, 1.1), F.at(w, 3.75, 0.02), F.at(0.2, 3.75, 0.02), { n: [0, 0.7, 0.7], sub: 2 }); M.quad(red, F.at(0.2, 2.45, 1.1), F.at(w + 0.9, 2.45, 1.1), F.at(w + 0.9, 2.75, 1.1), F.at(0.2, 2.75, 1.1), { n: F.n, sub: 2 }); M.quad(red, FE.at(-1.1, 2.75, 0.9), FE.at(5, 2.75, 0.9), FE.at(5, 3.75, 0.02), FE.at(0, 3.75, 0.02), { n: [0.7, 0.7, 0], sub: 2 }); M.quad(red, FE.at(-1.1, 2.45, 0.9), FE.at(5, 2.45, 0.9), FE.at(5, 2.75, 0.9), FE.at(-1.1, 2.75, 0.9), { n: FE.n, sub: 2 });
})();
[[8.3, 16.2, 8.9, 2], [16.3, 24, 12.9, 3], [30.8, 38, 10.4, 3], [45.4, 52.6, 9.2, 2], [52.7, 60.6, 12.8, 3]].forEach(function (q, n) { card([q[0], 0], [q[1], 0], q[2], COL[(n + 1) % 7], q[3], 3, n % 2 ? 0 : 1, n + 40, 20); }); card([8.3, -30], [8.3, 0], 8.9, COL[1], 2, 5, 0, 61, 1); card([-10.6, -22], [-10.6, -60], 7.5, COL[3], 2, 6, 0, 62, 10); card([9, -60], [9, -34], 8.4, COL[0], 2, 4, 0, 63, 10);
[[-70, -100, 8], [-104, -140, 10], [-145, -190, 9]].forEach(function (q, n) { card([-10.6, q[0]], [-10.6, q[1]], q[2], COL[n + 1], 2, 6, 0, 130 + n, 10); card([9, q[1]], [9, q[0]], q[2] + 1, COL[n + 4], 3, 6, 0, 140 + n, 10); }); card([-9, -196], [8, -196], 9, '#7f7a72', 2, 5, 0, 150, 10);
(function () { var F = K.face(10.1, 57, 0, -1, 1, 0); F = side([10.1, 19.4], [10.1, 56.8]); K.wall(M, b2, F, 0, F.l, 0, 6.5, [], { sub: 4 }); K.slab(M, gs, F, 0, F.l, 6.2, 6.5, 0, 0.1, { sub: 6 }); card([25, 19.4], [10.1, 19.4], 6.5, '#9d8562', 1, 3, 1, 64, 30); })();
[[62.7, 100.6, 5.8, 2, 5], [120.1, 128.3, 7.4, 2, 2], [129.3, 135.8, 9, 2, 2], [136.4, 143.6, 6.8, 2, 2], [144.5, 151.1, 5.9, 2, 2], [151.4, 158.9, 6.5, 2, 2], [175.2, 202, 8.6, 3, 5]].forEach(function (q, n) { card([11.6, q[0]], [11.6, q[1]], q[2], COL[(n + 2) % 7], q[3], q[4], 0, n + 70, 16); });
[[-189.2, -183.3, 5.6, 1], [-182, -174.5, 7.1, 2], [-174.3, -167.9, 8.7, 2], [-167, -159.9, 7, 2], [-152.4, -145.1, 7.2, 2], [-144.2, -138, 6.8, 2], [-130.7, -123.7, 9.4, 3], [-123.5, -116.5, 6.5, 2], [-116.1, -109.5, 6.7, 2], [-108.3, -102.2, 6.3, 2], [-101.4, -94.6, 6.4, 2], [-94.1, -86.8, 6.9, 2], [-86.5, -80, 5.4, 1], [-58.2, -51.7, 8, 3], [-50.1, -43.4, 6.4, 2], [-35.6, -28.4, 6.3, 2], [21.4, 27.9, 7, 2], [28.4, 35.8, 7.7, 2]].forEach(function (q, n) { card([q[1], 229.6], [q[0], 229.6], q[2], COL[(n * 3 + 2) % 7], q[3], 3, 0, n + 90, 15); });
card([-60, 231], [-76, 231], 11, '#8f4a37', 3, 5, 0, 120, 14);
(function () { var c = { t: K.flat('#a5765a', 30).t }, d = { t: K.flat('#c3ab8b', 30).t }; [0, 17].forEach(function (o) { var x = 290 + o * 0.62, z = -245 + o * 0.78; M.box(c, x - 4, x + 4, 0, 34, z - 4, z + 4, { sub: 60 }); M.box(d, x - 4.4, x + 4.4, 34, 35.4, z - 4.4, z + 4.4, { sub: 60 }); M.box(c, x - 3.4, x + 3.4, 35.4, 46, z - 3.4, z + 3.4, { sub: 60 }); M.lathe(d, x, z, [[4, 46], [3.6, 48], [1.9, 50.6], [1.5, 53], [0.1, 56]], 8, {}); }); M.box(c, 292, 330, 0, 22, -238, -226, { sub: 60 }); })();
[[-22.4, 4.4, 1, '#8d7e66'], [-27.7, 4.36, 1, '#c9c9c4'], [-15.2, 4.4, 1, '#26282c'], [-33.4, 4.36, 1, '#4a5a68'], [-40, 4.4, 1, '#7d8186'], [11.5, 4.36, 1, '#c9c9c4'], [18, 4.4, 1, '#33363c'], [-46.5, 14.6, -1, '#5e2a26'], [-53, 14.62, -1, '#b9b7ae'], [-68, 14.6, -1, '#2f3f55'], [-96, 14.62, -1, '#7d8186'], [12, 14.6, -1, '#5b6d78'], [-187, 213, -1, '#33363c'], [-181, 213, -1, '#b9b7ae'], [-150, 213, -1, '#4d2320'], [-143, 213, -1, '#7d8186'], [-60, 213, -1, '#c9c9c4'], [-52, 213, -1, '#33363c'], [-44.5, 213, -1, '#58646c'], [-29, 213, -1, '#b9b7ae'], [-66.6, 220.1, 1, '#2f4a44'], [-40, 220.1, 1, '#5e2a26'], [-20, 220.1, 1, '#7d8186']].forEach(function (c) { K.park(M, [], c[0], c[1], c[2], c[3]); });
[[-3.6, 47, '#3d434b'], [-3.62, 40.2 - 14, '#e2e2de'], [-3.62, 20.6, '#24272c'], [-3.6, 58, '#7d8186'], [-3.6, 64, '#5e2a26'], [3.6, 52, '#b9b7ae'], [3.6, 60, '#33363c'], [3.6, 74, '#4a5a68']].forEach(function (c) { var f = M.n; M.append(K.car(c[2], 'car')); M.place(f, c[0], K.ROAD, c[1], 1.5708, 1); K.shadow(M, c[0], c[1], 1.35, 2.9, K.ROAD + 0.01); });
m.stp = { two: true, mode: 1, fine: true, t: paint(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); function oct(c, q) { x.fillStyle = c; x.beginPath(); for (var n = 0; n < 8; n++) { var a = 0.3927 + n * 0.7854; x.lineTo(32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } x.fill(); } oct('#f0eee6', 32); oct('#b01f24', 29); x.fillStyle = '#f0eee6'; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STOP', 32, 33); }) };
[[-5.4, 19.4, 1], [5.4, 0.6, -1]].forEach(function (q) { M.chain(m.pole, [[q[0], 0, q[1]], [q[0], 2.9, q[1]]], [0.03, 0.03], 5, {}); M.quad(m.stp, [q[0] - 0.36, 2.15, q[1] + q[2] * 0.04], [q[0] + 0.36, 2.15, q[1] + q[2] * 0.04], [q[0] + 0.36, 2.87, q[1] + q[2] * 0.04], [q[0] - 0.36, 2.87, q[1] + q[2] * 0.04], { n: [0, 0, q[2]], uv: q[2] > 0 ? 0 : [64, 0, 0, 64] }); });
[[-30, 15.95, -1], [-64, 15.95, -1], [-100, 15.95, -1], [-140, 15.95, -1], [-44, 3.05, 1], [14, 3.05, 1], [-152, 211.5, 1], [-186, 211.5, 1], [-52, 211.5, 1], [-12.4, 211.5, 1], [-7.0, 3.05, 1]].forEach(function (q) { K.lamp(M, q[0], q[1], q[2], GLO); if (LIT) light([q[0], 7.6, q[1] + q[2] * 2], [1, 0.76, 0.46], NT ? 1.7 : 0.9, 17, { no: true }); });
K.bank(M, -60, -26, 3.85, 'x', 5); K.bank(M, -60, -17, 15.15, 'x', 9); K.bank(M, -8, -4.9, 15.15, 'x', 3); K.bank(M, 24, 60, -4.3, 'z', 12); K.bank(M, -200, -174, 211.6, 'x', 21); K.bank(M, -165, -100, 211.6, 'x', 22);
[[-185, 44], [-185, 87], [-185, 130], [-123.4, 44], [-123.4, 87], [-123.4, 130]].forEach(function (q, n) { var s = q[0] < -150 ? 1 : -1; M.chain(m.gray2, [[q[0], 0, q[1]], [q[0], 10, q[1]], [q[0], 21, q[1]]], [0.24, 0.18, 0.12], 7, {}); M.box(m.gray2, q[0] - 0.08, q[0] + 0.08, 20.6, 20.8, q[1] - 1.7, q[1] + 1.7, {}); [-1.4, -0.7, 0, 0.7, 1.4].forEach(function (d) { M.box(m.black, q[0] - 0.2, q[0] + 0.2, 20.8, 21.4, q[1] + d - 0.25, q[1] + d + 0.25, {}); M.quad({ t: E.solid(FLOOD ? '#ffffff' : '#c9cdd0'), lit: FLOOD, two: true }, [q[0] + s * 0.21, 20.85, q[1] + d - 0.21], [q[0] + s * 0.21, 20.85, q[1] + d + 0.21], [q[0] + s * 0.21, 21.35, q[1] + d + 0.21], [q[0] + s * 0.21, 21.35, q[1] + d - 0.21], { n: [s, 0, 0] }); }); if (FLOOD) { light([q[0] + s * 2, 21, q[1]], [0.92, 1, 0.98], NT ? 2.3 : 0.7, 62, { no: true }); GLO.push([q[0] + s * 0.4, 21.1, q[1], 4.4, [225, 240, 245], 0.6]); } });
if (SNOW) (function (x, z) { M.lathe(m.lump, x, z, [[0.1, 0], [0.42, 0.2], [0.44, 0.42], [0.2, 0.74], [0.3, 0.9], [0.3, 1.1], [0.12, 1.28], [0.2, 1.4], [0.2, 1.52], [0.02, 1.68]], 10, {}); M.chain(K.flat('#c9642a', 10), [[x - 0.17, 1.46, z - 0.04], [x - 0.42, 1.44, z - 0.1]], [0.035, 0.004], 5, {}); [[-0.17, 1.55, 0.06], [-0.13, 1.55, -0.14]].forEach(function (e) { M.box(m.black, x + e[0] - 0.03, x + e[0] + 0.03, e[1], e[1] + 0.05, z + e[2] - 0.02, z + e[2] + 0.02, {}); }); [-1, 1].forEach(function (s) { M.chain(m.bark2, [[x, 1.02, z + s * 0.26], [x - 0.1, 1.25, z + s * 0.8]], [0.016, 0.01], 4, {}); }); M.lathe(K.flat('#7a2c2c', 20), x, z, [[0.21, 1.24], [0.23, 1.32], [0.18, 1.38]], 10, {}); })(-50.6, 65.2);
var N = A.people, W = env.cold ? 'w' : 'c', WK = [], QUIET = env.late, EVE = H > 15 ? H < 21 : false, BUSY = QUIET ? 0 : (BAD ? 1 : (env.cold ? 2 : (EVE ? 4 : (H > 9 ? (H < 22 ? 3 : 2) : 2)))), LB = B.LOOKS;
function sum(a) { return a.reduce(function (p, q) { return p + q; }, 0); }
function nearLamps(x, z) { if (!LIT) return null; var Q = LI.filter(function (l) { return l.r < 100 ? Math.hypot(l.p[0] - x, l.p[2] - z) < l.r : false; }).sort(function (a, b) { return Math.hypot(a.p[0] - x, a.p[2] - z) - Math.hypot(b.p[0] - x, b.p[2] - z); }).slice(0, 4); return Q.length ? Q : null; }
function reg(x, z, face, look, ps2, y, o) { var p = { id: 'park' + N.length, name: '', x: x, z: z, y0: 0, face: face, hh: 1.7, lamps: nearLamps(x, z), body: { look: String(look).length < 3 ? W + look : look, pose: ps2, s: N.length * 3.7 + 1, y: y || {} } }; if (o) for (var a in o) p[a] = o[a]; N.push(p); if (!(y ? y.seat : 0)) if (!p.walks) K.shadow(M, x, z, 0.42, 0.42, 0.04); return p; }
['c5', 'c12', 'c19', 'w3', 'w8', 'w5'].forEach(function (q, n) { var id = 'kid' + n; if (LB[id]) return; var src = n > 2 ? B.COATS[+q.slice(1)] : B.CROWD[+q.slice(1)], L2 = {}, a; for (a in src) L2[a] = src[a]; L2.height = [1.14, 1.26, 1.06][n % 3]; L2.headW = 1.24; L2.headL = 1.16; LB[id] = L2; });
function kid(n) { return 'kid' + (n % 3 + (env.cold ? 3 : 0)); }
function goer(P, v, look, ps2, at, every, o) {
var S2 = [], len = 0, n; for (n = 0; n < P.length - 1; n++) { var d = Math.hypot(P[n + 1][0] - P[n][0], P[n + 1][1] - P[n][1]); S2.push([len, d, P[n], P[n + 1], Math.atan2(P[n + 1][1] - P[n][1], P[n + 1][0] - P[n][0])]); len += d; }
var p = reg(P[0][0], P[0][1], 0, look, ps2, {}, { walks: true, away: true }); WK.push({ p: p, S: S2, len: len, v: v, at: at, every: Math.max(every, len / v + 6), o: o || {}, y0: o ? o.y0 || 0 : 0 }); return p;
}
function along(w, t) { var d = (((t - w.at) % w.every + w.every) % w.every) * w.v; if (d > w.len) return null; for (var n = 0; n < w.S.length; n++) { var s = w.S[n]; if (d < s[0] + s[1] + 0.001) { var u = (d - s[0]) / s[1]; return [s[2][0] + (s[3][0] - s[2][0]) * u, s[2][1] + (s[3][1] - s[2][1]) * u, s[4]]; } } return null; }
var PW = BAD ? 'walkrain' : 'walk', PATH = [[-7, 77.1], [-11.3, 77.3], [-19.3, 79], [-23.8, 81.5], [-28.3, 84.2], [-33.2, 89.4], [-37.6, 97.2], [-39.4, 104.4], [-39.8, 111.4], [-38.6, 120.9], [-35.6, 128], [-27.2, 138.8]], SHORT = [[-22, 80.6], [-36.9, 69], [-52, 68.8], [-82, 69], [-119, 69]];
function rev(P) { return P.slice().reverse(); }
if (BUSY) {
goer([[-82.6, 18], [-82.6, 69], [-110, 69]], 1.25, 4, PW, -18, 74); goer(rev(PATH), 1.25, 9, PW, -30, 92); goer(PATH.map(function (q) { return [q[0] + 0.9, q[1] + 0.6]; }), 1.25, 14, PW, -64, 118); goer(SHORT, 1.25, 2, PW, -20, 124);
goer([[-52, 17.3], [6, 17.3]], 1.25, 7, PW, -22, 81); goer([[3, 18.4], [-58, 18.4]], 1.25, 11, PW, -9, 97); goer([[-108, 17.4], [-62, 17.4]], 1.25, 6, PW, -12, 66); goer([[-140, 209.6], [-196, 209.6]], 1.25, 3, PW, -14, 104); goer([[-36, 1.7], [14, 1.7]], 1.25, 10, PW, -16, 88);
}
var DOG = null; if (BUSY > 1) DOG = goer(EVE ? rev(SHORT).map(function (q) { return [q[0], q[1] - 0.7]; }) : [[-81.6, 69], [-81.6, 18]], 1.25, 17, 'walk', -46, 116); if (BUSY > 1) DOG = [WK[WK.length - 1]].concat([goer(rev(PATH).map(function (q) { return [q[0] + 1.1, q[1] + 0.3]; }), 1.25, 21 % (env.cold ? 12 : 26), 'walk', -8, 138) ? WK[WK.length - 1] : null]);
if (BUSY > 1) { goer([[-120, 68.4], [-82, 68.2], [-37, 68.4], [-23.8, 80.7], [-7.6, 76.4]], 2.6, env.cold ? 1 : 16, 'run', -6, 96); goer(rev([[-81.3, 17.8], [-81.3, 68.2], [-40, 68.0]]), 2.6, env.cold ? 7 : 20, 'run', -29, 78); }
if (BUSY > 2) { goer(rev(PATH).concat([[-2, 77]]), 2.6, 24, 'run', -51, 130); }
var SE = { seat: 0.46 }; function sit(x, z, ry, look, ps2) { return reg(x + Math.cos(ry) * 0.06, z + Math.sin(ry) * 0.06, ry, look, ps2 || 'sit', { seat: 0.46, table: 0.7 }); }
if (BUSY > 1) { sit(-55.6, 66.4, 1.5708, 8); if (BUSY > 2) { sit(-79.9, 40.1, 3.1416, 13); sit(-79.9, 40.95, 3.1416, 18); sit(-31.7, 77.3, -0.76, 5); sit(-34.3, 103.6, 3.0, 22); } }
if (!QUIET) { reg(-13.4, 18.5, -1.5708, 3, 'sit', { seat: 0.48 }); reg(-9.9, 17.5, -0.9, 10, env.cold ? 'cold' : (BAD ? 'brolly' : 'phone')); if (BUSY > 1) reg(-12.6, 18.5, -1.45, 6, 'sit', { seat: 0.48 }); }
var GYM = null; if (BUSY > (env.cold ? 1 : 2)) if (PLAY) { GYM = reg(-13.05, BZ + 0.04, 1.5708, env.cold ? 6 : 12, 'pullup', {}, { walks: true }); reg(-11.2, 27.6, -2.4, 1, env.cold ? 'pockets' : 'crossed'); }
if (BUSY > 3) { reg(-21.4, 28.6, -0.5, 16, 'chat'); reg(-20.6, 28.1, 2.6, 23, 'chat'); }
var SOC = [], BALL = null; if (BUSY > 2) if (WARM) if (PLAY) for (i = 0; i < (EVE ? 9 : 6); i++) (function (n) { var cx = -163 + (n % 4) * 7.4 + (n % 2) * 2, cz = 73 + Math.floor(n / 4) * 11 + (n % 3) * 3.6, ra = 3.2 + (n % 3) * 1.3, p = reg(cx, cz, 0, [0, 12, 17, 3, 8, 15, 20, 10, 24][n], 'run', {}, { walks: true }); SOC.push({ p: p, cx: cx, cz: cz, r: ra, d: n % 2 ? 1 : -1, o: n * 1.7 }); })(i);
if (BUSY > 2) if (PLAY) { reg(-125.4, 88, 3.1, 4, 'crossed'); reg(-125.3, 89.4, -2.9, 9, 'talk'); }
var KIDS = BUSY > 1 ? (env.night ? H > 15 ? H < 21 : false : H > 7) : false, SWK = [];
if (KIDS) {
reg(-38.2, 185.6, -0.41, 2, env.cold ? 'cold' : 'crossed'); reg(-36.6, 184.9, 2.7, kid(0), 'stand', {}, { id: 'kidA' }); reg(-45.2, 178.7, 1.2, kid(1), 'stand', {}, { y0: 1.5, id: 'kidB' }); var k2 = reg(-49.8, 201, -1.5708, kid(2), 'sit', { seat: 0.46 }, { walks: true, id: 'kidC' }); SWK.push(k2); reg(-49.6, 203.0, -1.5708, 7, env.cold ? 'pockets' : 'stand');
if (BUSY > 2) { sit(-30.6, 169.2, 1.5708, 19); sit(-31.4, 169.2, 1.5708, 11); goer([[-40, 191], [-36, 189.4], [-36.6, 186.6], [-41, 185.6], [-47, 188.6], [-49, 193], [-45, 195.2], [-40, 191]], 2.0, kid(1), 'run', 0, 1).id = 'kidD'; reg(-57.4, 187.2, -0.6, 21, 'phone'); }
}
if (!QUIET) if (H > 8) if (H < 21) {
reg(-167.6, 209.0, 2.8, 5, env.cold ? 'hug' : (BAD ? 'brolly' : 'chat'), {}, { id: 'visita', name: L('visitante', 'museum visitor') }); reg(-168.6, 208.8, 0.35, 13 % (env.cold ? 12 : 26), env.cold ? 'pockets' : 'chat');
}
A.friend({ x: -15.8, z: 17.0, face: -2.08, y0: 0, view: [-17.2, 14.5, 1.5, -15.4, 17.6, 1.2, 250], lamps: nearLamps(-15.8, 17), body: { look: W + '4', pose: env.cold ? 'cold' : 'phone', s: 5 } });
A.friend({ x: -46.4, z: 66.6, face: 2.75, y0: 0, view: [-48.8, 67.6, 1.5, -45.8, 66.2, 1.2, 250], lamps: nearLamps(-46, 67), body: { look: W + '9', pose: env.cold ? 'hug' : 'pockets', s: 12 } });
A.friend({ x: -35.4, z: 107.4, face: 0.95, y0: 0, view: [-33.6, 109.9, 1.5, -36.0, 106.6, 1.25, 250], lamps: nearLamps(-35, 107), body: { look: W + '1', pose: env.cold ? 'pockets' : 'crossed', s: 21 } });
N.push({ id: 'barras', name: L('las barras', 'the pull-up bars'), thing: true, shrine: true, x: -17.8, z: BZ, y0: 0, hh: 2.3, hw: 2.6, face: 0 });
var ball = E.mesh(); ball.lathe({ t: paint(16, 16, function (x, w, h) { R(x, '#f2f2ee', 0, 0, w, h); R(x, '#1d1f22', 2, 5, 3, 4); R(x, '#1d1f22', 9, 2, 3, 3); R(x, '#1d1f22', 11, 10, 3, 4); }) }, 0, 0, [[0.01, 0], [0.07, 0.03], [0.11, 0.11], [0.07, 0.19], [0.01, 0.22]], 8, {});
var dogC = [K.flat('#6b4a30', 30), K.flat('#c9b79a', 30)];
function dog(D, x, z, an, t, mt) {
var f = D.n, g = t * 9.5, q; D.chain(mt, [[0, 0.33, -0.2], [0, 0.34, -0.08], [0, 0.35, 0.12], [0, 0.4, 0.2]], [[0.06, 0.07], [0.08, 0.085], [0.085, 0.1], [0.055, 0.065]], 7, { cap: true }); D.chain(mt, [[0, 0.38, 0.17], [0, 0.5, 0.26]], [0.055, 0.05], 6, {}); D.chain(mt, [[0, 0.5, 0.2], [0, 0.52, 0.28], [0, 0.49, 0.36], [0, 0.48, 0.41]], [[0.05, 0.05], [0.065, 0.06], [0.036, 0.034], [0.026, 0.022]], 7, { cap: true }); D.box(m.black, -0.013, 0.013, 0.48, 0.5, 0.41, 0.425, {});
[-1, 1].forEach(function (s) { D.chain(mt, [[s * 0.05, 0.56, 0.25], [s * 0.08, 0.53, 0.26], [s * 0.075, 0.46, 0.27]], [0.014, 0.026, 0.01], 4, {}); [[0.15, 0], [-0.17, 2.4]].forEach(function (l) { var a = Math.sin(g + l[1] + (s > 0 ? 3.14 : 0)); D.chain(mt, [[s * 0.05, 0.31, l[0]], [s * 0.05, 0.17, l[0] + a * 0.05], [s * 0.05, 0.015 + Math.max(0, Math.cos(g + l[1] + (s > 0 ? 3.14 : 0))) * 0.05, l[0] + a * 0.1]], [0.034, 0.022, 0.018], 5, { cap: true }); }); }); var wg = Math.sin(t * 13) * 0.07; D.chain(mt, [[0, 0.36, -0.2], [wg * 0.6, 0.46, -0.29], [wg, 0.56, -0.29]], [0.02, 0.015, 0.007], 4, {}); D.lathe(m.redc || (m.redc = K.flat('#b3352c', 10)), 0, 0.2, [[0.066, 0.4], [0.066, 0.43]], 8, {}); q = D.n; D.place(f, x, 0, z, an, 0.9); return q;
}
function swing(D, s, a) { var y = 2.6, l = 2.12, n = [-1, 1], c = Math.cos(a), sn = Math.sin(a), Y = y - l * c, Z = s.z + l * sn; n.forEach(function (e) { D.chain(m.black, [[s.x + e * 0.24, y, s.z], [s.x + e * 0.23, Y, Z]], [0.012, 0.012], 3, {}); }); D.box(s.tub ? bl : m.black, s.x - 0.24, s.x + 0.24, Y - 0.03, Y + (s.tub ? 0.22 : 0.02), Z - 0.11, Z + 0.11, {}); return [Y, Z]; }
SWG.forEach(function (s, n) { if (n > 1 ? n < 5 : false) return; swing(M, s, 0); });
var AMB = NT ? { c: [0.2, 0.21, 0.31], up: [0.03, 0.03, 0.05], dn: [-0.02, -0.02, -0.02] } : (DK ? { c: [0.38, 0.35, 0.46], up: [0.06, 0.05, 0.1], dn: [-0.02, -0.02, -0.02] } : (env.gray ? { c: [0.6, 0.63, 0.67], up: [0.12, 0.12, 0.13], dn: [-0.08, -0.08, -0.08] } : { c: [0.47, 0.52, 0.6], up: [0.1, 0.11, 0.13], dn: [-0.07, -0.06, -0.05] }));
if (!NT) if (DK) light([-4000, 900, 1800], [1, 0.62, 0.38], 0.5, 1e6, { no: true }); else if (!env.gray) light([2300, 3000, 3000], [1, 0.93, 0.78], 0.8, 1e6, { no: true });
N.forEach(function (p) { if (LIT) if (!p.thing) if (!p.lamps) p.lamps = nearLamps(p.x, p.z); });
M.bake(LI, AMB, OCC); G.bake(LI, AMB, []);
var TRF = K.traffic(LI, AMB), NOW = 0, GL = { k: 0 };
var CLK = 0; function loud(c) { if (c.x < -30 || c.z > 60) return 0; var k = (CLK + 110) % 140; return k < 28 ? 0.16 * Math.pow(Math.sin(k / 28 * Math.PI), 2) : 0; }
function soak(x, z, w) {
if (z < 19.2 || z > 205 || x > -7.4) return 1; if (SNOW) return 0.4;
if ([LOT, BAS, TEN].some(function (q) { return x > q[0] ? (x < q[1] ? (z > q[2] ? z < q[3] : false) : false) : false; })) return 1;
if (WALKS.some(function (q) { var l = q[2] * q[2] + q[3] * q[3], k = Math.max(0, Math.min(1, ((x - q[0]) * q[2] + (z - q[1]) * q[3]) / l)); return Math.hypot(x - q[0] - q[2] * k, z - q[1] - q[3] * k) < q[4]; })) return 1;
return w > 0.96 ? 0.55 : 0.14;
}
function run(D, t, late) { CLK = t;
if (PU.on) hands(D);
WK.forEach(function (w) { var q = along(w, t), p = w.p; p.away = !q; if (!q) return; p.x = q[0]; p.z = q[1]; p.face = q[2]; w.q = q; if (LIT) if (!(w.li > t)) { w.li = t + 0.6; p.lamps = nearLamps(p.x, p.z); } K.shadow(late, p.x, p.z, 0.36, 0.36, 0.04); });
if (DOG) DOG.forEach(function (w, n) { if (!w) return; if (w.p.away) return; if (!w.q) return; var a = w.q[2], x = w.q[0] + Math.cos(a) * 1.15 - Math.sin(a) * 0.45, z = w.q[1] + Math.sin(a) * 1.15 + Math.cos(a) * 0.45, f = D.n; if (Math.hypot(x - CAM.x, z - CAM.z) > 60) return; dog(D, x, z, a, t, dogC[n]); D.chain(m.black, [[x, 0.42, z], [(x + w.q[0]) / 2, 0.55, (z + w.q[1]) / 2], [w.q[0] - Math.sin(a) * 0.24, 0.88, w.q[1] + Math.cos(a) * 0.24]], [0.007, 0.007, 0.007], 3, {}); D.shade(f, [x, 0.4, z], LI, AMB); K.shadow(late, x, z, 0.3, 0.3, 0.042); });
if (GYM) { var c = t % 26, k = c < 14 ? Math.pow(Math.sin(c / 14 * 7 * 3.14159), 2) : 0, on = c < 14.4; GYM.body.pose = on ? 'pullup' : (env.cold ? 'pockets' : 'stand'); GYM.body.y.k = k; GYM.y0 = on ? BH[4] - 1.985 * ((env.cold ? B.COATS[6] : B.CROWD[12]).height || 1.745) / 1.745 : 0; GYM.z = on ? BZ + 0.02 : BZ + 0.45; K.shadow(late, GYM.x, GYM.z, 0.36, 0.36, 0.04); }
if (SOC.length) { SOC.forEach(function (s) { var a = s.o + s.d * t * 2.6 / s.r; s.p.x = s.cx + Math.cos(a) * s.r; s.p.z = s.cz + Math.sin(a) * s.r; s.p.face = a + s.d * 1.5708; K.shadow(late, s.p.x, s.p.z, 0.4, 0.4, 0.04); }); var u = t / 1.7, n0 = Math.floor(u), fr = u - n0, A0 = SOC[n0 * 5 % SOC.length], A1 = SOC[(n0 + 1) * 5 % SOC.length], e = Math.max(0, (fr - 0.35) / 0.65), x = A0.p.x + (A1.p.x - A0.p.x) * e, z = A0.p.z + (A1.p.z - A0.p.z) * e, f3 = D.n; D.append(ball); D.place(f3, x + 0.3, Math.sin(e * 3.1416) * 0.7 * (n0 % 3), z + 0.3, t * 5, 1.15); D.shade(f3, [x, 0.4, z], LI, AMB); }
if (Math.hypot(CAM.x + 45, CAM.z - 190) < 60) { var f4 = D.n; SWG.slice(2, 5).forEach(function (s, n) { var kd = SWK.length ? Math.abs(s.x + 49.8) < 0.1 : false, a = kd ? Math.sin(t * 2.1) * 0.5 : Math.sin(t * 2.1 + s.ph) * (KIDS ? 0.06 : 0.02), q = swing(D, s, a); if (kd) { var p = SWK[0]; p.x = s.x; p.y0 = q[0] - 0.46 * 0.66 - 0.0; p.z = q[1]; p.lean = a; } }); D.shade(f4, [-48, 1.5, 201], LI, AMB); }
}
var PU = { on: false, t: -1, k: 0, n: 0, cb: null }, HB = BH[1], glove = K.flat(env.cold ? '#6d7076' : '#2b2c30', 40), slv = K.flat('#26262b', 30), skin2 = K.flat('#a8744f', 30);
function rep(cb) { if (!PU.on) return false; if (PU.t > -1) return false; PU.t = 0; PU.cb = cb; return true; }
function eye(k, c) { var l = Math.round(k * 12) / 12; c.y = 1.62 + 0.66 * l; c.pitch = -0.36 + 0.42 * l; c.z = 26.52 - 0.05 * l; }
function step(dt, c) {
if (!PU.on) return; if (PU.t > -1) { var sl = 1 + Math.min(0.9, Math.max(0, PU.n - 5) * 0.09); PU.t += dt / sl; var u = PU.t; PU.k = u < 0.55 ? 0.5 - 0.5 * Math.cos(u / 0.55 * 3.14159) : (u < 0.68 ? 1 : Math.max(0, 0.5 + 0.5 * Math.cos((u - 0.68) / 0.5 * 3.14159))); if (u > 1.18) { PU.t = -1; PU.k = 0; PU.n++; if (PU.cb) PU.cb(PU.n); } } eye(PU.k, c);
}
function hands(D) {
var f = D.n, cy2 = 1.62 + 0.66 * PU.k; [-1, 1].forEach(function (s) { var x = -17.8 + s * 0.25, n, a, P; M2(D, glove, [[x - 0.045, HB + 0.012, BZ + 0.035], [x + 0.045, HB + 0.012, BZ + 0.035]], [0.042, 0.042]); for (n = 0; n < 4; n++) { P = []; for (a = 0; a < 5; a++) { var an = 0.3 + a * 0.72; P.push([x - 0.04 + n * 0.027, HB + Math.sin(an) * 0.036, BZ + Math.cos(an) * 0.036]); } D.chain(glove, P, [0.0135, 0.0135, 0.013, 0.0125, 0.011], 5, { cap: true, axis: [1, 0, 0] }); } var el = [x + s * (0.08 + 0.1 * PU.k), HB - 0.27 + 0.05 * PU.k, BZ + 0.1 + 0.16 * PU.k]; D.chain(glove, [[x, HB, BZ + 0.05], [x + s * 0.01, HB - 0.06, BZ + 0.055]], [0.04, 0.034], 8, {}); D.chain(env.cold ? slv : skin2, [[x + s * 0.008, HB - 0.05, BZ + 0.055], [x + s * 0.03, HB - 0.14, BZ + 0.07], el], [0.032, 0.043, 0.047], 8, {}); D.chain(env.cold ? slv : skin2, [[el[0], el[1] + 0.012, el[2] - 0.005], [el[0] - s * 0.02, el[1] - 0.05, el[2] + 0.06], [-17.8 + s * 0.24, cy2 - 0.2, 26.62]], [0.044, 0.052, 0.06], 8, {}); });
D.shade(f, [-17.8, HB, BZ + 0.3], LI, AMB);
}
function M2(D, mt, P, rr) { D.chain(mt, P, rr, 8, { cap: true, axis: [0, 1, 0] }); }
var CAM = { x: 0, z: 0 };
return {
mesh: M, glass: G, lights: LI, amb: AMB, glows: GLO, flicker: [], outdoor: true, dry: [[-15.5, -10.5, 2.5, 17.2, 19], [-176, -165, 5, 201, 204.4]], roadY: K.ROAD, dz: 5.5, mover: TRF.mover, clear: TRF.clear, run: run, loud: loud, soak: soak, far: 2.6,
view: function (n) { var s = SHOTS[n]; if (s) { CAM.x = s.cam[0]; CAM.z = s.cam[1]; PU.on = !!s.room; PU.t = -1; PU.k = 0; PU.n = 0; } }, hides: function () { return false; }, shots: SHOTS, step: step, rep: rep, idle: function () { return PU.on ? PU.t < 0 : false; }, eye: eye,
info: { spawn: [-6, 4, 0], x0: -130, x1: 60, spots: {}, looks: [] }
};
};
})();
window.__vicPortraits = { pal: { k: '#0d0b0e', K: '#1b191e', g: '#2c2a31', G: '#43414a', h: '#64626d', H: '#9a98a6', a: '#3a1c16', b: '#5e3022', c: '#844a31', d: '#aa6a47', e: '#cb8d63', f: '#e5b189', F: '#f6d3b0', l: '#8e4340', L: '#b9625a', w: '#ece4d6', W: '#b3ab9f', t: '#56716f', T: '#7d9f9a', u: '#a5c4bd', v: '#4f5580', V: '#7079a8', x: '#969ecb', p: '#38222e', P: '#452b38' }
, victor: [
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPppppppppppp',
'PPPPPPPPPPPPPPPPGGGGGGhGGGKPpppppppppppp',
'PPPPPPPPPPPPPPPGGhhhhhhhGGKGpppppppppppp',
'PPPPPPPPPPPPPKGGhhHHHHhhhhKGGppppppppppp',
'PPPPPPPPPPPPGKGhhHHHHHhhhhKGGGpppppppppp',
'PPPPPPPPPPPPGKhhHHHHHHHhhhKGGGpppppppppp',
'PPPPPPPPPPPGGKhhhhhHhhhhhhGKGGGppppppppp',
'PPPPPPPPPPPGKGhhhhhhhhhhhhGKGGGppppppppp',
'PPPPPPPPPPGGKhhhhhhhhhhhhhGKGGGGpppppppp',
'PPPPPPPPPPGGKhhhhhggggggGGGKGGGGpppppppp',
'PPPPPPPPPPGGKGGGGGGGGGGGGkkkkGGGpppppppp',
'PPPPPPPPPPGGKGkkkkGGGGGkkHHhhkkGpppppppp',
'PPPPPPPPPPGGkkHHhhkkHHkkHhgkkkkhHppppppp',
'PPPPPPPPPkHhkHhgkkkkkkkkhgkkkkkkkkkppppp',
'PPPPPPPPkkGkkhgkkkkkkGkkkkkkkkkkkbkkpppp',
'PPPPPPPkbkGkkkkkkkkkkGkkkkkgGkkkkkgkpppp',
'PPPPPPPkkgGkkkkkgGkkkGGkkkkkkkkGkkkkpppp',
'PPPPPPPkkkkGkkkkkkkkGGGGGkkkkGGpkkbkkppp',
'PPPPPPPPkbkkGGkkkkGGGGGGGGGGGGKkkkkgkppp',
'PPPPPPPPkkgKKGGGGGGGGGGGGGGGGGKkkkkkkppp',
'PPPPPPPPkkkKKGGGGGGGGGGGGGGGGGGKbkkkpppp',
'PPPPPPPPPkkKKGGhGhGhGhGhGhGhGGGKkgkppppp',
'PPPPPPPPPPkKKGGGKKKKKKKKKKKKKKKKKkpppppp',
'PPPPPPPPPPpKKGKKKKKKKKKKKKKKKKKKKppppppp',
'PPPPPPPPPgGGKKbbbbcccccccccbeKKKpppppppp',
'PPPPPgGGGGggKKbKdfffeFFeffedeggKggpppppp',
'PPPPgGGGGggggKdddfffdbdbdfedegggGGggpppp',
'PPPGGGGgggggggdddfaabdbaaafeegggGGGGgppp',
'PgGggggggggggggddaabfdddfbaaeggggGGGGgpp',
'gggggggKgggggggddbfflllllffbgggggggGGgpp',
'gggggKKKgggggggcdddLLLLLLLeeggggggKggGgp',
'gggKKKKKgggggggccddedLLLdeedggggggKKKggg',
'gggKKKKKKggggggcccddeddddeddggggggKKKKKg',
'ggKKKKKKKgggggggccdddeeeedddggggggKKKKKg',
'ggKKKKKKKgggggggcHwHhHddddddggggggKKKKKg',
'gKKKKKKKKgggggggccccddhHwHgggggggKKKKKKg',
'gKKKKKKKKKgghhgghghhhcchcchhhggggKKKKKKK',
'KKKKKKKKKKggggggggggggcggggggggggKKKKKKK']
, orlando: [
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPPPPPPkkkkkkkkkkkPPppppppppppp',
'PPPPPPPPPPPPPPPkkkkkkKkkkkkkpppppppppppp',
'PPPPPPPPPPPPPkkKgGGGgKKKKKkkkkpppppppppp',
'PPPPPPPPPPPPkkkKKKKKKKKkkkkkkkkppppppppp',
'PPPPPPPPPPPPkkggKKKKKkkkkkkkkkkppppppppp',
'PPPPPPPPPPPkkkKKKkkkkkkkkkkkkkkkpppppppp',
'PPPPPPPPPPPkkKkkkkkkkkkkkkkkkkkkpppppppp',
'PPPPPPPPPPkkkkkkkkkkkkkkkkkkkkkkkppppppp',
'PPPPPPPPPPkkkkkkkkkkkkkkkkkkkkkkkppppppp',
'PPPPPPPPPPkkkkkkkkkkkkkkkkkkkkkkkppppppp',
'PPPPPPPPPPkkkkdddddddddddkkkkkkkkppppppp',
'PPPPPPPPPPkkkeeeeeeeefeeeeeekkkkkppppppp',
'PPPPPPPPPbkeffffffffffeeeeeebakkkppppppp',
'PPPPPPPPPceefFFFFfffffeeeeeecbakkppppppp',
'PPPPPPPPPdeefffffffffffeeeeedcbkkppppppp',
'PPPPPPPPPdeeaaaffffffffeeeeeddckddpppppp',
'PPPPPPPPPdaaaaaafeeeaaaaaaeecckeedpppppp',
'PPPPPPPPPdbeeeeeeeaaaaaeeaaeccdcddpppppp',
'PPPPPPPPPdbakkkbfeeeeeeeeeeeccdbddpppppp',
'PPPPPPPPPddwkkwdfdbkkkkkbeecccdcddpppppp',
'PPPPPPPPPdedccdeFddwwkkwdeecccddedpppppp',
'PPPPPPPPPdefeeeeFdedcccdefecccddddpppppp',
'PPPPPPPPPddfFFffFedeffffffecccdddppppppp',
'PPPPPPPPPPdefffeFFedfFFffecccccdpppppppp',
'PPPPPPPPPPdefffdbedbdffffecaccpppppppppp',
'PPPPPPPPPppdeeaaaaaaaafffecacppppppppppp',
'PPPPPPPPpppdeaaeeddeeaaaecaccppppppppppp',
'PPPPPPPppppacbelllllllebcaacccKppppppppp',
'PPPPPPpppppadceLwwwwLLecdkkcccKKpdpppppp',
'PPPPPPpppppaadaLLLLLLaddkkkcccgKKdddpppp',
'PPPPPdppppppkdaaeLLLeaakkkkcccgggKddddpp',
'PPPdddddddppkkkakddkakkkkkccccgggKdhcddp',
'PPdddddddKKKkkkkkaakkkkkkccccggggKdchhdp',
'dhcdhddddKKKKKkkkkkkkkkkccccgggggKKdchhc',
'hcdhdchdKKKKKKKkkkkkkkcccccggggggKKdhcdh',
'cdhdchcdKKKKKKKcccckccccccggggggggKhhdch',
'hhdcddhKKKKKKKKKKKKKwHwwHwgwHwwgggKchhcd',
'dchhchdKKKKKKKKKKKKKKKKKKKKgggggggKhdchh']
, raylo: [
'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPPPTTTTTtTPPPPPPPPPPpppppppppp',
'PPPPPPPPPPPTTTuuuuutTTPPPPPPPppppppppppp',
'PPPPPPPPPPTTTuuuuuutuTTPPPPPpppppppppppp',
'PPPPPPPPTTTuuuuuuuuutuTTTPPppppppppppppp',
'PPPPPPPPTTuuuuuuuuuutuuTTTpppppppppppppp',
'PPPPPPPTTTTTTTTTTTTTtTTTTTpppppppppppppp',
'PPPPPPPTwkkkwTTTTTTTtTTTTTtppppppppppppp',
'PPPPPPTTwkHkwTTTTTTTTtTTTttTpppppppppppp',
'PPPPPPTTwkWkwTTTTTTTTtTTttttpppppppppppp',
'PPPPPPTTwkHkwTTTTTTTTtTtttttpppppppppppp',
'PPPPPPTTTwkwTTTTTTTTTTtttTtttppppppppppp',
'PPPPPPPTTTwTTTTTTTTTTTTTTTattdVVVVpppppp',
'PPPPPPPTTTTTTuuTTTTTTTTaaaabdddddVVppppp',
'PPPPPPPTTTTTuTTTTTTTaaaadeddddeddVVVpppp',
'PPPPPPPTTuuTTTTTaaaaaaaaaeddddbedxVVpppp',
'PPPPPPTuuuTTTaaaaabaaaeeaeedddbedxxVVppp',
'PPPPTTuuTTTTaaaabeebkkkkbeedddcedxxxVVpp',
'PPPTuuTTTTaaaabcdcecwkkwcffddddddxxxVVpp',
'PPPuTTTTTaaaakkkbecebbbbdffedddddxxxxVVp',
'PPTTTTTaaaaacwkkcfceeccdfffecdddxxxxxVVp',
'PTTTTTaaaaPPdbccbFeeeeeffffeccddxxxxxVVp',
'PPttaaaaaPPPdcccdFeeeeeffffeccdxxxxxxxVp',
'PPPPPPaPPPPPpcccfFFdeeefceecccVVxxxxxxVV',
'PPPPPPPPPPPppdccbcbdeeeeececccvVxxxxxxVV',
'PPPPPPPPPPppppccWWWWWWWeeeccccvVxxxxxVVV',
'PPPPPPPPPPpppVchWWwWWWWWheecccvvxxxxxVVp',
'PPPPPPPPPVVVVVpWhcllllleWWdcccvvVVxxVVVK',
'PPPPPPPPVVxxxxVWhcLLLLLdhWdcccVvvVVxVVVK',
'PPPPPPPpVVxxxxVpWcdWWdddWdccccVvvVVVVVKK',
'PPPPPPpVVxxxxvVVpWwwwwwwWdcccccvvVVVVVKK',
'PPPPPPpVVxxxxvvVppwwwwwwWdcccWcvvVVVVVKK',
'PPPPPpKVxxxxxvvvppWwwwwWddccWWcvvvVVVVKK',
'PPPPpKKVVxxxxxvvvkWcWwWcccWWWWcvvvVVVKKK',
'PPPpKKKVVxxxxVvvvHkWcccccWWWwkWvvvVVVKKK',
'PPpKKKKVVVxxVVvvvvkWWWcWWWwwwHWvvvVVVKKK',
'PPpKKKKVVVxVVVvvvvHkwWWWWwwwkWvvvVVVVKKK',
'PppKKKKVVVVVVVvvvvpkwwwwwwwwHWvvvVVVVKKK',
'ppKKKKKVVVVVVVVvvvpHkwwwwwwWkvvvvVVVKKKK',
'ppKKKKKVVVVVVVVvvvvWkwwvVvwWWvvvVVVVKKKK']
};
(function () {
if (window.__vicStreet1) return;
window.__vicStreet1 = true;
if (location.pathname.indexOf('/edit') > -1) return;
if (!window.__vicStreetSnd) window.__vicStreetSnd = 'https://cdn.jsdelivr.net/gh/victorsirvantes/pilsen.exe@main/sound/';
function UI() { return window.__vicUI; }
function isES() { var u = UI(); if (u) return !!u.ES; return String(window.__vicLang || '').indexOf('es') > -1; }
function L(es, en) { return isES() ? es : en; }
function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function cl(v) { return v < 0 ? 0 : (v > 255 ? 255 : Math.round(v)); }
function hx(c) { c = String(c); if (c.indexOf('rgb') > -1) { var m = c.replace(/[^0-9,.]/g, '').split(','); return [Number(m[0]) || 0, Number(m[1]) || 0, Number(m[2]) || 0]; } c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
function sh(c, f) { var a = hx(c); return 'rgb(' + cl(a[0] * f) + ',' + cl(a[1] * f) + ',' + cl(a[2] * f) + ')'; }
function rgbs(a) { return 'rgb(' + cl(a[0]) + ',' + cl(a[1]) + ',' + cl(a[2]) + ')'; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
var MPA = 0.5;
function wx(a) { return (a - 900) * MPA; }
var SF = -5.5, SC = -2.2, NC = 10.2, NF = 13.5, PZ = -3.6, NZ = -4.7, CURB = 0.15;
function chiNow() {
var o = {};
try {
new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false, weekday: 'short' }).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
} catch (e) { var d = new Date(); o = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes(), weekday: '' }; }
var t = { y: Number(o.year), mo: Number(o.month), d: Number(o.day), h: Number(o.hour) % 24, mi: Number(o.minute), wd: String(o.weekday || '') };
var f = window.__vicStreetTime;
if (f) { for (var k in f) t[k] = f[k]; }
return t;
}
function phaseOf(t) {
var doy = (t.mo - 1) * 30.44 + t.d, s = Math.sin(2 * Math.PI * (doy - 80) / 365);
var dst = t.mo > 3 ? (t.mo < 11 ? 1 : 0) : 0;
var half = 6.05 + 1.55 * s, mid = 11.85 + dst, x = t.h + t.mi / 60;
if (x < mid - half - 0.6) return 'night';
if (x < mid - half + 0.7) return 'dawn';
if (x < mid + half - 0.7) return 'day';
if (x < mid + half + 0.6) return 'dusk';
return 'night';
}
function beforeSet(t) { if (t.y < 2027) return true; if (t.y > 2027) return false; return t.mo > 1 ? false : t.d < 15; }
function pennyOpen(t) {
var wk = t.wd.indexOf('Sat') > -1 ? true : t.wd.indexOf('Sun') > -1;
if (t.h < 2) return true;
return !(t.h < (wk ? 15 : 17));
}
var PAL = {
day: { top: '#6d98c4', hor: '#d6e0ea', fog: [196, 207, 218], dark: 0, dt: '0,0,0', near: 38, far: 170 },
dawn: { top: '#4a5a8c', hor: '#f0b08c', fog: [190, 166, 166], dark: 0.2, dt: '60,40,70', near: 22, far: 120 },
dusk: { top: '#262a5a', hor: '#e8866a', fog: [122, 94, 114], dark: 0.4, dt: '34,20,54', near: 20, far: 115 },
night: { top: '#04060f', hor: '#232b44', fog: [28, 33, 52], dark: 0.58, dt: '6,8,22', near: 12, far: 92 }
};
var GREY = { top: '#8e9cab', hor: '#d4d9de', fog: [196, 202, 209], dark: 0.06, dt: '40,44,52', near: 34, far: 160 };
var TPM = 12;   // texels per meter: chunky
var DARK = 0, DT = '0,0,0', LIGHTS = false, SNOW = false, BARE = false, R = Math.random;
var WINR = rng(1849), SUNK = 0, SPLIT = false;
function tex(wm, hm, paint) {
var w = Math.max(4, Math.round(wm * TPM)), h = Math.max(4, Math.round(hm * TPM));
var c = mk(w, h), x = c.getContext('2d'), lights = [];
paint(x, w, h, lights);
if (SPLIT) { if (LIGHTS) if (lights.length) { var gc = mk(w, h), gx = gc.getContext('2d'); glowOn(gx, lights); c.glow = gc; } return c; }
if (DARK > 0) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(' + DT + ',' + DARK + ')'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
if (LIGHTS) glowOn(x, lights);
return c;
}
function glowOn(x, lights) {
for (var i = 0; i < lights.length; i++) {
var lf = lights[i];
if (lf.win) { var rv = WINR(); if (rv < 0.28) continue; x.globalAlpha = rv < 0.5 ? 0.45 : 1; }
lf(x); x.globalAlpha = 1;
}
}
function F(x, c, X, Y, W, H) { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), Math.round(W), Math.round(H)); }
function clipR(x, X, Y, W, H) { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); }
function txt(x, s, X, Y, col, size, maxW, bold) {
var fs = size;
x.textAlign = 'center'; x.textBaseline = 'middle';
x.font = (bold ? 'bold ' : '') + fs + 'px "Courier New",Courier,monospace';
for (; fs > 4; fs--) { x.font = (bold ? 'bold ' : '') + fs + 'px "Courier New",Courier,monospace'; if (!(x.measureText(s).width > maxW)) break; }
x.fillStyle = col; x.fillText(s, Math.round(X), Math.round(Y));
}
function brick(x, X, Y, W, H, base, k) {
k = k || 1;
clipR(x, X, Y, W, H);
var bw = R() < 0.3 ? 5 : (R() < 0.5 ? 6 : 7), rh = R() < 0.2 ? 4 : 3, mort = sh(base, 0.62 + R() * 0.14);
F(x, mort, X, Y, W, H);
for (var y = Y, row = 0; y < Y + H; y += rh, row++) {
var off = (row % 2 ? Math.floor(bw / 2) : 0) + (R() < 0.15 ? 1 : 0);
for (var bx = X - off; bx < X + W; bx += bw) { var t = 1 + (R() - 0.5) * 0.24 * k; if (R() < 0.04) t *= 0.8 + R() * 0.15; F(x, sh(base, t), bx, y, bw - 1 + (R() < 0.08 ? 1 : 0), rh - 1); }
}
weather(x, X, Y, W, H);
x.restore();
}
function weather(x, X, Y, W, H, amt) {
var a = amt || 1;
for (var b = 0; b < W * H / 1400 * a; b++) { var bxw = 8 + R() * 30, bh = 6 + R() * 24; x.fillStyle = R() < 0.7 ? 'rgba(30,22,14,' + (0.05 + R() * 0.08) + ')' : 'rgba(255,248,230,' + (0.04 + R() * 0.05) + ')'; x.fillRect(X + R() * W - bxw / 2, Y + R() * H - bh / 2, bxw, bh); }
for (var st = 0; st < W / 22 * a; st++) { var sx = X + R() * W, sy = Y + R() * H * 0.6, sl = 8 + R() * 30; x.fillStyle = 'rgba(25,20,16,' + (0.06 + R() * 0.08) + ')'; x.fillRect(sx, sy, 1 + (R() < 0.3 ? 1 : 0), sl); }
if (H > 24) { var g = x.createLinearGradient(0, Y + H - 14, 0, Y + H); g.addColorStop(0, 'rgba(30,24,18,0)'); g.addColorStop(1, 'rgba(30,24,18,' + (0.22 * a) + ')'); x.fillStyle = g; x.fillRect(X, Y + H - 14, W, 14); }
}
function stone(x, X, Y, W, H, base) {
clipR(x, X, Y, W, H);
F(x, sh(base, 0.78), X, Y, W, H);
for (var y = Y, row = 0; y < Y + H; y += 6, row++) {
var bx = X - (row % 2 ? 6 : 0);
while (bx < X + W) { var bw = 8 + Math.floor(R() * 7); F(x, sh(base, 0.92 + R() * 0.15), bx, y, bw - 1, 5); F(x, sh(base, 1.08), bx, y, bw - 1, 1); bx += bw; }
}
for (var s = 0; s < W * H / 40; s++) F(x, sh(base, 0.8 + R() * 0.3), X + R() * W, Y + R() * H, 1, 1);
weather(x, X, Y, W, H, 0.8);
x.restore();
}
function rough(x, X, Y, W, H, base) {
clipR(x, X, Y, W, H);
F(x, sh(base, 0.62), X, Y, W, H);
for (var y = Y, row = 0; y < Y + H; row++) {
var rh = 6 + Math.floor(R() * 3), bx = X - Math.floor(R() * 10);
while (bx < X + W) {
var bw = 10 + Math.floor(R() * 12), t = 0.86 + R() * 0.2;
F(x, sh(base, t), bx, y, bw - 1, rh - 1);
F(x, sh(base, t * 1.12), bx, y, bw - 1, 1); F(x, sh(base, t * 1.08), bx, y, 1, rh - 1);
F(x, sh(base, t * 0.78), bx, y + rh - 2, bw - 1, 1);
for (var k = 0; k < 3; k++) F(x, sh(base, t * (0.82 + R() * 0.3)), bx + 1 + R() * (bw - 3), y + 1 + R() * (rh - 3), 2, 1);
bx += bw;
}
y += rh;
}
weather(x, X, Y, W, H, 1.1);
x.restore();
}
function cornice(x, w, col, deep) {
var h = deep || 7;
F(x, sh(col, 0.78), 0, 0, w, h);
F(x, sh(col, 1.12), 0, 0, w, 2);
for (var i = 1; i < w; i += 3) F(x, sh(col, 0.52), i, h - 3, 1, 2);
F(x, 'rgba(0,0,0,0.35)', 0, h, w, 2);
if (SNOW) F(x, '#eef2f6', 0, 0, w, 2);
}
var WARM = ['#ffd27a', '#ffc061', '#ffe2a1', '#f5b25a', '#ffd9a0', '#a9c1ff'];
function archPath(x, X, Y, W, H) {
var r = W / 2;
x.beginPath(); x.moveTo(X, Y + H); x.lineTo(X, Y + r); x.arc(X + r, Y + r, r, Math.PI, 0); x.lineTo(X + W, Y + H); x.closePath();
}
function win(x, X, Y, W, H, o, lights) {
o = o || {};
var fr = o.fr || '#e6dece';
if (o.arch) {
x.fillStyle = fr; archPath(x, X - 1, Y - 1, W + 2, H + 2); x.fill();
x.fillStyle = '#46596b'; archPath(x, X, Y, W, H); x.fill();
F(x, '#6f869b', X + 1, Y + W / 2, 1, H - W / 2 - 1);
F(x, fr, X, Y + Math.round(H * 0.55), W, 1);
} else {
F(x, fr, X - 1, Y - 1, W + 2, H + 2);
F(x, '#46596b', X, Y, W, H);
F(x, '#6f869b', X, Y, W, Math.max(1, Math.round(H * 0.28)));
F(x, '#8fa6ba', X + 1, Y + 1, 1, Math.max(1, H - 3));
F(x, fr, X, Y + Math.floor(H * 0.48), W, 1);
}
if (o.lintel) F(x, o.lintel, X - 2, Y - 3, W + 4, 2);
F(x, o.sill || '#cfc6b2', X - 2, Y + H + 1, W + 4, 2);
if (SNOW) F(x, '#f2f5f8', X - 2, Y + H, W + 4, 1);
if (R() < (o.p || 0.5)) {
var c = R() < 0.1 ? '#9fb3d9' : pick(R, WARM), arch = o.arch, blind = R() < 0.35 ? Math.floor(H * (0.3 + R() * 0.4)) : 0;
var fancy = WINX, wseed = Math.floor(R() * 99999), wk = c.indexOf('#9f') > -1 ? 'blue' : 'warm';
var lf = function (x) {
if (fancy) { room(x, X, Y, W, H, wseed, wk, arch); F(x, 'rgba(40,28,18,0.55)', X, Y + Math.floor(H * 0.48), W, 1); return; }
x.fillStyle = c;
if (arch) { archPath(x, X, Y, W, H); x.fill(); } else x.fillRect(X, Y, W, H);
F(x, sh(c, 0.7), X, Y + (arch ? W / 2 : 0), 1, H - (arch ? W / 2 : 0));
F(x, sh(c, 0.7), X + W - 1, Y + (arch ? W / 2 : 0), 1, H - (arch ? W / 2 : 0));
F(x, 'rgba(40,28,18,0.55)', X, Y + Math.floor(H * 0.48), W, 1);
if (blind) { if (!arch) F(x, sh(c, 0.45), X, Y, W, blind); }
};
lf.win = 1;
lights.push(lf);
}
}
var WINX = false;
function room(x, X, Y, W, H, seed, kind, arch) {
var r = rng(seed), k = kind || 'warm';
var top = k.indexOf('cool') > -1 ? '#e6e2d6' : (k.indexOf('bar') > -1 ? '#a8583a' : (k.indexOf('blue') > -1 ? '#7f93c4' : pick(r, ['#e8b878', '#dca66a', '#f0c48a', '#d49a62'])));
x.save(); x.beginPath(); if (arch) archPath(x, X, Y, W, H); else x.rect(X, Y, W, H); x.clip();
var g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, sh(top, 0.85)); g.addColorStop(0.35, top); g.addColorStop(0.7, sh(top, 0.62)); g.addColorStop(1, sh(top, 0.32));
x.fillStyle = g; x.fillRect(X, Y, W, H);
if (r() < 0.6) F(x, sh(top, 0.66), X + W * (0.1 + r() * 0.3), Y + H * 0.22, W * (0.2 + r() * 0.3), Math.max(1, H * 0.12));
F(x, sh(top, 0.42), X, Y + H * 0.66, W, Math.max(1, H * 0.05));
var nl = W > 18 ? 2 : 1;
for (var l = 0; l < nl; l++) { var lx = X + W * ((l + 0.5) / nl) + (r() - 0.5) * 4; F(x, '#fff6dc', lx - 1, Y + 1, 2, 1); x.fillStyle = 'rgba(255,240,200,0.22)'; x.beginPath(); x.arc(lx, Y + 2, Math.min(W, H) * 0.35, 0, 7); x.fill(); }
var np = Math.floor(r() * (W / 12 + 1));
for (var p = 0; p < np; p++) { var px = X + 3 + r() * (W - 6), py = Y + H * (0.42 + r() * 0.12), hr = Math.max(1.5, H * 0.07); x.fillStyle = 'rgba(28,16,10,0.72)'; x.beginPath(); x.arc(px, py, hr, 0, 7); x.fill(); F(x, 'rgba(28,16,10,0.72)', px - hr * 1.6, py + hr * 0.8, hr * 3.2, H * 0.3); }
if (r() < 0.5) for (var c = 0; c < 3; c++) F(x, 'rgba(30,18,10,0.5)', X + r() * W, Y + H * 0.6, 2, H * 0.22);
if (k.indexOf('noblind') < 0) { if (r() < 0.3) { var bh = H * (0.2 + r() * 0.35); F(x, sh(top, 0.5), X, Y, W, bh); for (var b = Y + 1; b < Y + bh; b += 2) F(x, sh(top, 0.36), X, b, W, 1); } }
x.restore();
}
function storefront(x, w, h, o, lights) {
var trim = o.trim || '#2b2b2b';
var sy = h - Math.round(3.9 * TPM), sH = Math.round(0.85 * TPM);
var gy = sy + sH + 2, bulk = Math.round(0.55 * TPM);
F(x, trim, 0, sy - 2, w, h - sy + 2);
F(x, o.signBg || sh(trim, 0.8), 2, sy, w - 4, sH);
var door = Math.round(1.0 * TPM), dx = o.doorLeft ? 4 : w - door - 4;
var segs = [], a = 3, b = w - 3;
if (o.doorLeft) a = dx + door + 2; else b = dx - 2;
var n = Math.max(1, Math.round((b - a) / (1.7 * TPM)));
for (var i = 0; i < n; i++) segs.push([a + Math.round(i * (b - a) / n), Math.round((b - a) / n) - 2]);
segs.forEach(function (s) { F(x, '#3e5163', s[0], gy, s[1], h - gy - bulk); F(x, '#5f778c', s[0], gy, s[1], 4); F(x, '#7d95aa', s[0] + 2, gy + 5, 1, h - gy - bulk - 8); });
F(x, sh(trim, 0.7), 0, h - bulk, w, bulk);
F(x, sh(trim, 0.55), dx, gy, door, h - gy);
F(x, '#3e5163', dx + 2, gy + 2, door - 4, Math.round((h - gy) * 0.55));
F(x, '#c9b37a', dx + door - 4, gy + Math.round((h - gy) * 0.6), 2, 2);
if (o.awning) {
var ay = gy - 1, ah = Math.round(0.75 * TPM);
for (var st = 0; st < w; st += 6) F(x, (st / 6) % 2 ? o.awning : (o.awning2 || '#f2efe6'), st, ay, 6, ah);
for (var sc = 0; sc < w; sc += 6) F(x, (sc / 6) % 2 ? sh(o.awning, 0.7) : '#cfcac0', sc, ay + ah, 6, 2);
F(x, 'rgba(0,0,0,0.3)', 0, ay + ah + 2, w, 3);
if (SNOW) F(x, '#eef2f6', 0, ay, w, 1);
}
if (o.sign) txt(x, o.sign, w / 2, sy + sH / 2 + 1, o.signCol || '#fff', 9, w - 8, true);
if (o.open) {
lights.push(function (x) {
segs.forEach(function (s) {
F(x, '#f4c977', s[0], gy, s[1], h - gy - bulk);
F(x, 'rgba(120,70,30,0.5)', s[0], gy + Math.round((h - gy - bulk) * 0.62), s[1], 2);
for (var q = 2; q < s[1] - 3; q += 7) F(x, 'rgba(90,50,20,0.55)', s[0] + q, gy + Math.round((h - gy - bulk) * 0.45), 4, Math.round((h - gy - bulk) * 0.17));
});
F(x, '#f4c977', dx + 2, gy + 2, door - 4, Math.round((h - gy) * 0.55));
});
}
if (o.sign) {
if (o.neon) lights.push(function (x) { F(x, o.signBg || sh(trim, 0.8), 2, sy, w - 4, sH); txt(x, o.sign, w / 2, sy + sH / 2 + 1, o.neon, 9, w - 8, true); });
else if (o.open) lights.push(function (x) { txt(x, o.sign, w / 2, sy + sH / 2 + 1, o.signCol || '#fff', 9, w - 8, true); });
}
}
var MC = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#264653', '#ff4f9a', '#3a86ff', '#8338ec', '#06d6a0', '#ffbe0b'];
function mural(x, X, Y, W, H, kind, r) {
clipR(x, X, Y, W, H);
var k = kind % 5;
if (k < 1) {
var bands = ['#2b2d6e', '#6a3d9a', '#c2417a', '#f07b3f', '#ffc65c'];
for (var i = 0; i < 5; i++) F(x, bands[i], X, Y + i * H * 0.13, W, H * 0.14);
x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(X + W * 0.62, Y + H * 0.58, Math.min(W, H) * 0.2, 0, Math.PI * 2); x.fill();
for (var ry = 0; ry < 12; ry++) { var a = ry / 12 * Math.PI * 2; F(x, '#ffd166', X + W * 0.62 + Math.cos(a) * Math.min(W, H) * 0.28, Y + H * 0.58 + Math.sin(a) * Math.min(W, H) * 0.28, 2, 2); }
x.fillStyle = '#3d2c5e'; x.beginPath(); x.moveTo(X, Y + H * 0.85); x.lineTo(X + W * 0.25, Y + H * 0.48); x.lineTo(X + W * 0.42, Y + H * 0.8); x.lineTo(X + W * 0.7, Y + H * 0.55); x.lineTo(X + W, Y + H * 0.82); x.lineTo(X + W, Y + H); x.lineTo(X, Y + H); x.fill();
F(x, '#f4f1ea', X + W * 0.22, Y + H * 0.5, W * 0.06, 2);
F(x, '#1f6f50', X, Y + H * 0.86, W, H * 0.14);
for (var m = 0; m < W / 5; m++) { x.fillStyle = r() < 0.5 ? '#ff8c1a' : '#ffb000'; x.beginPath(); x.arc(X + m * 5 + 2, Y + H * 0.9 + r() * H * 0.06, 2.4, 0, 7); x.fill(); }
for (var b = 0; b < 7; b++) { var bx = X + r() * W, by = Y + r() * H * 0.45; F(x, '#ff7b00', bx, by, 3, 2); F(x, '#ff7b00', bx + 4, by, 3, 2); F(x, '#111', bx + 3, by, 1, 3); }
} else if (k < 2) {
F(x, '#f2ece0', X, Y, W, H);
for (var s = 0; s < 14; s++) {
x.fillStyle = pick(r, MC);
if (r() < 0.5) { x.beginPath(); x.arc(X + r() * W, Y + r() * H, 4 + r() * W * 0.22, 0, 7); x.fill(); }
else { x.save(); x.translate(X + r() * W, Y + r() * H); x.rotate(r() * 3); x.fillRect(-W * 0.2, -4, W * 0.4 + r() * 20, 6 + r() * 12); x.restore(); }
}
for (var l = 0; l < 5; l++) { x.strokeStyle = '#111'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + r() * W, Y); x.lineTo(X + r() * W, Y + H); x.stroke(); }
} else if (k < 3) {
F(x, '#16205a', X, Y, W, H);
for (var p = 0; p < W; p += 8) { F(x, MC[(p / 8) % MC.length], X + p, Y + 3, 7, 8); F(x, '#16205a', X + p + 2, Y + 6, 3, 2); }
var n = Math.max(2, Math.floor(W / 26));
for (var q = 0; q < n; q++) {
var cx = X + (q + 0.5) * W / n, base = Y + H - 4, tall = H * 0.55;
x.fillStyle = '#0b0b0b';
x.beginPath(); x.ellipse(cx, base - tall - 2, 9, 3, 0, 0, 7); x.fill();
F(x, '#0b0b0b', cx - 3, base - tall - 7, 6, 5);
F(x, '#0b0b0b', cx - 5, base - tall, 10, tall * 0.55);
F(x, '#0b0b0b', cx - 4, base - tall * 0.45, 3, tall * 0.45); F(x, '#0b0b0b', cx + 1, base - tall * 0.45, 3, tall * 0.45);
for (var bt = 0; bt < 4; bt++) F(x, '#e9c46a', cx - 4, base - tall + 3 + bt * 4, 1, 1);
if (q % 2) { F(x, '#e9c46a', cx + 4, base - tall + 5, 10, 2); F(x, '#e9c46a', cx + 13, base - tall + 3, 2, 6); }
else { x.fillStyle = '#c98b3a'; x.beginPath(); x.ellipse(cx + 6, base - tall * 0.55, 5, 7, 0.5, 0, 7); x.fill(); F(x, '#c98b3a', cx + 8, base - tall - 2, 2, 10); }
}
} else if (k < 4) {
F(x, '#e9c46a', X, Y, W, H);
for (var g = 0; g < W; g += 8) { F(x, '#7a2e1f', X + g, Y, 6, 2); F(x, '#7a2e1f', X + g + 4, Y + 2, 2, 4); F(x, '#7a2e1f', X + g, Y + H - 2, 6, 2); F(x, '#7a2e1f', X + g, Y + H - 6, 2, 4); }
x.fillStyle = '#e76f51'; x.beginPath(); x.arc(X + W / 2, Y + H * 0.35, Math.min(W, H) * 0.16, 0, 7); x.fill();
for (var cn = 0; cn < W / 10; cn++) {
var cx2 = X + 5 + cn * 10, top = Y + H * (0.45 + r() * 0.1);
F(x, '#2a7d4f', cx2, top, 2, Y + H - 8 - top);
F(x, '#f6d55c', cx2 + 2, top + 4, 4, 10); F(x, '#d9a21b', cx2 + 3, top + 5, 1, 8);
F(x, '#3f9a5f', cx2 - 4, top + 8, 4, 2);
}
} else {
F(x, '#1d7874', X, Y, W, H);
for (var fl = 0; fl < W * H / 120; fl++) { x.fillStyle = pick(r, ['#ff4f9a', '#ffbe0b', '#fb5607', '#f1faee']); x.beginPath(); x.arc(X + r() * W, Y + H * 0.4 + r() * H * 0.6, 2 + r() * 3, 0, 7); x.fill(); }
var hx2 = X + W * 0.45, hy = Y + H * 0.3;
x.fillStyle = '#06d6a0'; x.beginPath(); x.ellipse(hx2, hy, W * 0.12, H * 0.05, -0.3, 0, 7); x.fill();
x.fillStyle = '#3a86ff'; x.beginPath(); x.ellipse(hx2 - 2, hy - H * 0.06, W * 0.08, H * 0.09, -1.1, 0, 7); x.fill();
F(x, '#111', hx2 + W * 0.12, hy - 1, W * 0.1, 1);
F(x, '#ff006e', hx2 + 3, hy + 1, 3, 2);
}
x.restore();
}
var BRICKS = ['#8e3b2a', '#a44a34', '#7a3326', '#b0583e', '#94503a', '#6e2f25', '#b98a63', '#a26a48', '#9c6b4e'];
var PAINTS = ['#2f6fb0', '#e2b33c', '#c8432f', '#2a9d8f', '#e0598b', '#6a4c93', '#f08a24', '#3c8d4f', '#f2e3c6'];
var SHOPS = ['panadería', 'carnicería', 'taquería', 'lavandería', 'joyería', 'botánica', 'barbería', 'zapatería', 'tienda', 'frutería', 'dulcería', 'mariscos', 'paletería', 'novedades', 'estética', 'tortillería', 'discos', 'vintage'];
var AWN = ['#c0392b', '#1f7a4d', '#2c5aa0', '#e2b33c', '#7d3c98', '#d35400'];
function wallFill(x, w, h, o) {
if (o.kind.indexOf('stone') > -1) stone(x, 0, 0, w, h, o.base);
else brick(x, 0, 0, w, h, o.base, o.kind.indexOf('paint') > -1 ? 0.3 : 1);
}
function facadeTex(o) {
return tex(o.w, o.h, function (x, w, h, lights) {
wallFill(x, w, h, o);
cornice(x, w, o.trim, o.kind.indexOf('stone') > -1 ? 9 : 7);
var ground = o.shop ? 4.1 : 1.3, fh = 3.05;
var floors = Math.max(1, Math.floor((o.h - ground - 0.8) / fh));
var nw = Math.max(2, Math.round(o.w / 2.3));
var stoneish = o.kind.indexOf('stone') > -1;
for (var f = 0; f < floors; f++) {
var y = h - Math.round((ground + 0.55 + f * fh + 1.85) * TPM), wh = Math.round(1.85 * TPM);
if (o.bay) {
var bw = Math.min(w - 10, Math.round(4.2 * TPM)), bx = Math.round((w - bw) / 2);
F(x, 'rgba(0,0,0,0.16)', bx - 3, y - 5, bw + 6, wh + 10);
F(x, 'rgba(255,255,255,0.08)', bx - 3, y - 5, bw + 6, 2);
for (var b = 0; b < 3; b++) win(x, bx + b * Math.round(bw / 3) + 2, y, Math.round(bw / 3) - 4, wh, { fr: o.frame, lintel: stoneish ? '#d8d0bc' : sh(o.base, 0.6), p: 0.55 }, lights);
} else {
for (var i = 0; i < nw; i++) {
var ww = Math.round(0.95 * TPM), xx = Math.round((i + 0.5) * w / nw - ww / 2);
win(x, xx, y, ww, wh, { arch: o.arch, fr: o.frame, lintel: stoneish ? '#d8d0bc' : sh(o.base, 0.6), p: 0.5 }, lights);
}
}
}
if (o.shop) storefront(x, w, h, { trim: o.storeTrim, signBg: o.signBg, sign: o.shop, signCol: o.signCol, awning: o.awning, open: o.open, neon: o.neon, doorLeft: o.doorLeft }, lights);
else {
var dw = Math.round(1.1 * TPM), dx = o.doorLeft ? 5 : w - dw - 5, dy = h - Math.round(3.4 * TPM);
F(x, sh(o.trim, 0.8), dx - 2, dy - 3, dw + 4, 3);
F(x, '#3a2a22', dx, dy, dw, Math.round(2.2 * TPM));
F(x, '#6f869b', dx + 3, dy + 3, dw - 6, 6);
for (var s = 0; s < 4; s++) F(x, s % 2 ? '#9a958c' : '#b2ada3', dx - 2 - s, dy + Math.round(2.2 * TPM) + s * 3, dw + 4 + s * 2, 3);
if (SNOW) F(x, '#eef2f6', dx - 4, h - 5, dw + 8, 2);
var gw = Math.round(0.9 * TPM);
for (var gi = 0; gi < 2; gi++) { var gx = o.doorLeft ? w - 8 - (gi + 1) * (gw + 5) : 8 + gi * (gw + 5); F(x, '#2a3440', gx, h - Math.round(0.9 * TPM), gw, Math.round(0.55 * TPM)); F(x, '#555', gx, h - Math.round(0.9 * TPM), gw, 1); }
if (o.flag) { var fx = Math.round(w * 0.3), fy = h - Math.round(6.4 * TPM); F(x, '#fff', fx, fy, 12, 8); F(x, '#8ecbf0', fx, fy + 2, 12, 1); F(x, '#8ecbf0', fx, fy + 5, 12, 1); for (var st = 0; st < 4; st++) F(x, '#e4002b', fx + 2 + st * 2.5, fy + 3.5, 1, 1); }
}
if (o.wallMural) mural(x, 3, 8, w - 6, Math.round(h * 0.42), o.wallMural, R);
});
}
function sideTex(wm, hm, base, muralKind) {
return tex(wm, hm, function (x, w, h) {
brick(x, 0, 0, w, h, base, 1);
F(x, sh(base, 0.7), 0, 0, w, 3);
if (SNOW) F(x, '#eef2f6', 0, 0, w, 1);
if (muralKind) mural(x, 4, 8, w - 8, h - 14, muralKind - 1, R);
else { for (var i = 0; i < Math.floor(w / 40); i++) { F(x, '#2a3440', 12 + i * 40, h * 0.35, 8, 14); F(x, sh(base, 0.6), 11 + i * 40, h * 0.35 - 2, 10, 2); } }
F(x, 'rgba(0,0,0,0.28)', 0, 0, w, h);   // side walls sit in shade
});
}
function talkTrees(name, t, Q) {
var you = name || L('tú', 'you');
var F2 = Q.food, V = Q.vend, EVE = t.h > 17 ? true : t.h < 5, SOON = beforeSet(t);
var WHEN = SOON ? L('¿cuándo toca victor?', "when's victor spinning?") : L('¿qué suena allá abajo?', "what's playing down there?");
function yaya() { return 'raylo_yaya_' + (1 + Math.floor(Math.random() * 6)); }
function more() {
var o = [[L('otra pregunta', 'another question'), 'ask'], [L('leer la entrevista', 'read the interview'), 'act:blog'], [L('cuídate, ray-lo', 'be safe, ray-lo'), 'bye']];
if (Q.flag('askedlight')) { if (!Q.has('matches')) { if (!Q.flag('lent')) o.unshift([L('¿traes cerillos?', 'you got a light?'), 'light']); } }
return o;
}
function openShelf() { Q.door(1); return { who: '', say: L('(el librero entero se abre. hay un cuarto atrás.)', '(the whole bookshelf swings open. there\'s a room back there.)'), opts: [[L('entrar al cuarto de atrás', 'enter the back room'), 'act:behind'], [L('cerrarlo', 'close it'), 'shut']] }; }
return {
jose: {
start: function () {
if (Q.flag('done')) return { who: 'security', say: L('ya estás. pásale para abajo.', "you're good. go on down."), opts: [[L('bajar', 'go downstairs'), 'act:enter'], [L('ahorita', 'in a minute'), null]] };
if (Q.has('band')) return { who: 'security', say: L('ya tienes tu pulsera. pásale, que ya empezó.', "you got your wristband. go on down, it already started."), opts: [[L('bajar al set', 'go down to the set'), 'act:enter'], [L('ahorita', 'in a minute'), null]] };
if (Q.has('food')) return { who: 'security', say: L(Q.cold ? '¿eso que huelo son ' + F2 + '?' : 'espérate. ¿esas son ' + F2 + '?', 'wait. are those ' + F2 + '?'), opts: [[L((Q.cold ? 'darle los ' : 'darle las ') + F2 + ' al de seguridad', 'give security the ' + F2), 'feed']] };
if (Q.flag('q1')) return { who: 'security', say: L('sigo muriéndome de hambre. el ' + V + ' anda afuera de don pedro.', "still starving over here. the " + V + "'s outside don pedro."), opts: [[WHEN, 'set'], [L('¿qué hay enfrente?', "what's across the street?"), 'across'], [L('ya voy', 'on it'), null]] };
return { who: 'security', say: L('todo lo de tus bolsillos afuera. te voy a pasar el detector rápido.', "everything out of your pockets. i'm gonna wand you real quick."),
opts: [[L('vaciar los bolsillos', 'empty your pockets'), 'id'], [L('¿qué hay enfrente?', "what's across the street?"), 'across'], [L('nomás voy pasando', 'just walking by'), 'hi']] };
},
id: { who: 'security', say: L('¿me enseñas una identificación?', 'can i see an ID?'), opts: [[L('aquí está', 'here you go'), 'list']] },
list: { who: 'security', say: L('va. ¿y estás en la lista? …no, no estás. mira, llevo aquí ' + (EVE ? 'desde las cuatro' : 'todo el día') + ' y no he comido. tráeme ' + F2 + ' del ' + V + ' de don pedro y te consigo una pulsera.', "ok. and you on the list? …nah, you're not. look, i've been here " + (EVE ? 'since four' : 'all day') + " and haven't eaten. bring me " + F2 + ' from the ' + V + ' outside don pedro and i\'ll find you a wristband.'),
fx: function () { Q.set('q1'); }, opts: [[L('trato hecho', 'deal'), null]] },
feed: { who: 'security', say: L((Q.cold ? 'ay, todavía calientitos.' : 'ay, todavía bien frías.') + ' eres a toda madre. aquí está tu pulsera.', "ay, you're a real one. here's your wristband."),
fx: function () { Q.take('food'); Q.give('band'); }, opts: [[L('bajar al set', 'go down to the set'), 'act:enter'], [L('ahorita', 'in a minute'), null]] },
menu: { who: 'security', say: L('el punch, obvio. está en el nombre.', "the punch. obviously. it's in the name."), opts: [[L('jaja ok', 'lol ok'), null]] },
set: { who: 'security', say: (SOON ? L('jueves 14 de enero. ', 'thursday, jan 14. ') : '') + L('victor internet + one, aquí abajo. ¿quieres oír algo de él?', 'victor internet + one, right downstairs. wanna hear something of his?'), opts: [[L('▶ escuchar', '▶ listen'), 'act:song'], [L('ahí estaré', "i'll be there"), null]] },
across: { who: 'security', say: L('el green room y 606 records, justo enfrente.', 'the green room and 606 records, right across allport.'), opts: [[L('va', 'bet'), null]] },
hi: { who: 'security', say: L('ray-lo anda en la esquina, enfrente de takumi. salúdalo.', "ray-lo's on the corner in front of takumi. go say what's up."), opts: [[L('va', 'bet'), null]] }
},
andrea: {
start: function () {
if (Q.flag('lent')) return { who: 'andrea', say: L('ve a comer algo. te veo abajo.', 'go eat something. see you downstairs.'), opts: [[L('👋', '👋'), null]] };
var o = [];
if (Q.has('matches')) o.push([L('darle los cerillos a andrea', 'give andrea the matches'), 'light']);
else o.push([L('no traigo, perdón', 'no, sorry'), 'no']);
o.push([L('¿vas al set de victor?', "you going to victor's set?"), 'set']);
return { who: 'andrea', say: L('salí a fumar uno y se me murió el encendedor. ¿traes fuego?', "stepped out for one and my lighter just died. you got a light?"), opts: o };
},
no: { who: 'andrea', say: L('ugh. ray-lo a lo mejor trae cerillos. anda en la esquina, por takumi.', "ugh. ray-lo might have matches. he's on the corner by takumi."), fx: function () { Q.set('askedlight'); }, opts: [[L('voy', "i'll ask him"), null]] },
set: { who: 'andrea', say: L('obvio. pero el de seguridad anda bien estricto con la lista.', "obviously. security's being strict with the list though."), opts: [[L('ok', 'ok'), null]] },
light: { who: 'andrea', say: L('gracias. toma cinco por los cerillos.', 'thanks. here, five for the matches.'),
fx: function () { Q.take('matches'); Q.give('cash'); Q.set('lent'); }, opts: [[L('gracias, andrea', 'thanks, andrea'), null]] }
},
gato: (function () {
var K2 = Q.tk, seen = 0;
function o2() { return [[L('acariciarlo', 'pet the cat'), 'pet'], [L('saludarlo', 'say hi'), 'hi'], [L('dejarlo en paz', 'leave it alone'), 'act:back']]; }
return {
start: function () { seen = K2.met(); return { who: '', say: K2.wary(seen) ? (seen ? L('otra vez el gatito. sigue agachado, pero ya no se te va.', "the little cat again. it's staying low, but it doesn't run from you.") : L('hay un gatito pasando el rato, agachadito. no te quita los ojos de encima.', "there's a little cat hanging out, staying low. it's keeping an eye on you.")) : (seen ? L('otra vez el gatito. parece que le da gusto verte.', 'the little cat again. it seems happy to see you.') : L('hay un gatito pasando el rato.', "there's a little cat hanging out.")), opts: o2() }; },
pet: function () { K2.pet(); var n = Math.floor(Math.random() * 3); return { who: '', say: seen ? [L('el gatito ronronea.', 'the cat purrs.'), L('te empuja la mano con la cabeza.', 'it pushes its head into your hand.'), L('parece que le da gusto verte.', 'it seems happy to see you.')][n] : L('el gatito ronronea. ya tienes un nuevo amigo.', 'the cat purrs. you made a new friend.'), opts: o2() }; },
hi: function () { K2.hey(); return { who: '', say: [L('miau.', 'meow.'), L('te mira y cierra los ojos despacito.', 'it looks at you and blinks, slowly.'), L('miau. mueve una oreja.', 'meow. one ear turns your way.')][Math.floor(Math.random() * 3)], opts: o2() }; }
};
})(),
cajita: (function () {
var K2 = Q.tk, SHUT = [L('cerrarla', 'close it'), 'shut'], BACK = [L('mejor no', 'never mind'), 'look'];
function row(a) { return a.map(function (k) { return [k, K2.name(k) + (K2.count(k) > 1 ? ' ×' + K2.count(k) : '')]; }); }
function menu() { var o = [], b = K2.box(); if (b.some(function (k) { return !!k; })) o.push([L('tomar un tesorito', 'take a trinket'), 'pick']); if (K2.kept().length) o.push([L('dejar algo', 'leave something'), 'give']); o.push(SHUT); return o; }
function look() { K2.door(1); var b = K2.box().filter(function (k) { return !!k; }); return { who: '', say: b.length ? L('adentro: ', 'inside: ') + b.map(function (k) { return K2.name(k); }).join(', ') + '.' + (b.every(K2.mine) ? '' : L(' a lo mejor alguien te lo dejó a ti.', " someone might've left this for you.")) : L('ya no queda nada. mañana puede haber otras cosas, o puedes dejar algo tú.', "it's empty right now. there might be other things tomorrow, or you could leave something."), opts: menu() }; }
function took(i) { var k = K2.take(i); if (!k) return look(); return { who: '', say: L('te llevaste ', 'you took ') + K2.name(k) + L('. un recuerdito de la calle 18.', '. a little something from 18th street.'), icons: [[k, K2.name(k)]], opts: menu() }; }
function left(n) { var k = K2.kept()[n]; if (!k) return look(); if (K2.box().indexOf(null) < 0) return full(); K2.leave(k); return { who: '', say: L('dejaste ', 'you left ') + K2.name(k) + L('. a alguien le va a gustar.', ". somebody's going to like that."), icons: [[k, K2.name(k)]], opts: menu() }; }
function full() { return { who: '', say: L('la cajita está llena. no pasa nada, puedes volver otro día.', "the box is full. that's ok, you can come back another day."), opts: menu() }; }
var page = 0, t = {
start: { who: '', say: L('una cajita de tesoritos del barrio. "take one, leave one."', 'a little neighborhood trinket box. "take one, leave one."'), opts: [[L('abrirla', 'open it'), 'look'], [L('al rato', 'maybe later'), 'act:back']] },
look: look,
pick: function () { K2.door(1); var o = []; K2.box().forEach(function (k, i) { if (k) o.push([K2.name(k), 'take' + i]); }); if (!o.length) return look(); o.push(BACK); return { who: '', say: L('toma uno. no tienes que dejar nada antes.', "take one. you don't have to leave anything first."), opts: o }; },
give: function () { page = 0; return t.more(); },
more: function () { K2.door(1); if (K2.box().indexOf(null) < 0) return full(); var a = K2.kept(), o; if (!a.length) return look(); if (!(page * 3 < a.length)) page = 0; o = a.slice(page * 3, page * 3 + 3).map(function (k, i) { return [K2.name(k), 'left' + (page * 3 + i)]; }); if (a.length > 3) { page++; o.push([L('más…', 'more…'), 'more']); } o.push(BACK); return { who: '', say: L('¿qué quieres dejar?', 'what do you want to leave?'), opts: o }; },
shut: function () { K2.door(0); return { who: '', say: '"take one, leave one."', opts: [[L('abrirla', 'open it'), 'look'], [L('volver a la banqueta', 'back to the sidewalk'), 'act:back']] }; },
mine: function () { return { who: '', say: L('tus tesoritos de la calle 18:', 'your trinkets from 18th street:'), icons: row(K2.kept()), opts: [['ok', 'look']] }; },
pocket: function () { return { who: '', say: L('tus tesoritos de la calle 18:', 'your trinkets from 18th street:'), icons: row(K2.kept()), opts: [['ok', null]] }; }
}, i;
for (i = 0; i < 10; i++) (function (n) { t['take' + n] = function () { return took(n); }; t['left' + n] = function () { return left(n); }; t['see' + n] = function () { var k = K2.box()[n]; if (!k) return look(); return { who: '', say: K2.name(k) + '. ' + (K2.mine(k) ? L('lo dejaste tú.', 'you left this one.') : L('a lo mejor alguien te lo dejó a ti.', "someone might've left this for you.")), icons: [[k, K2.name(k)]], opts: [[L('tomarlo', 'take it'), 'take' + n], [L('dejarlo ahí', 'leave it there'), 'look']] }; }; })(i);
return t;
})(),
barras: { start: { who: '', say: L('¿unas dominadas?', 'do a few pull-ups?'), opts: [[L('va', "let's do it"), 'act:behind'], [L('al rato', 'maybe later'), null]] } },
barra: {
start: { who: '', say: L('manos en la barra. un clic, un toque o la barra espaciadora: una dominada.', 'hands on the bar. one click, tap or press of the space bar is one pull-up.'), opts: [[L('arriba', 'pull up'), 'act:rep'], [L('ya estuvo', "that's enough"), 'stop']] },
stop: { who: '', say: L('ya me siento más fuerte.', 'feeling stronger already.'), opts: [[L('soltar la barra', 'let go'), 'act:back']] }
},
visita: {
start: { who: L('visitante', 'museum visitor'), say: L('la entrada es gratis. siempre ha sido gratis.', "it's free to get in. it's always been free."), opts: [[L('¿a qué hora abren?', 'when are they open?'), 'hours'], [L('gracias', 'thanks'), null]] },
hours: { who: L('visitante', 'museum visitor'), say: L('de día, de martes a domingo. los lunes cierran.', 'daytime, tuesday to sunday. closed mondays.'), opts: [[L('gracias', 'thanks'), null]] }
},
puerta: { start: function () {
if (Q.inside()) return { who: '', say: L('la 18 está del otro lado de la puerta.', '18th street is on the other side of the door.'), opts: [[L('salir a la calle', 'back outside'), 'act:place'], [L('quedarse', 'stay'), null]] };
return { who: '', say: L('coyotes, 1451 w 18th. huele a tortilla caliente hasta la banqueta.', 'coyotes, 1451 w 18th. you can smell warm tortillas from the sidewalk.'), opts: [[L('entrar', 'go in'), 'act:place'], [L('al rato', 'maybe later'), null]] };
} },
cajera: (function () {
var C = L('cajera', 'cashier'), none = { state: function () { return 0; }, times: function () { return 0; }, ask: function () {}, salsa: function () {}, cook: function () {}, cancel: function () {}, take: function () {}, now: function () { return {}; } };
function P() { return Q.plate() || none; }
function menu() { return [[L('tres tacos de asada, por favor', 'three asada tacos, please'), 'asada'], [L('tres tacos al pastor, por favor', 'three al pastor tacos, please'), 'pastor'], [L('nomás estoy viendo', 'just looking'), 'look']]; }
function more() { return { who: C, say: L('es todo, baby?', 'is that everything, baby?'), opts: [[L('sí, es todo', "yeah, that's it"), 'sale'], [L('con salsa, por favor', 'with salsa, please'), 'salsa'], [L('mejor no, gracias', 'actually, never mind'), 'cancel']] }; }
function wait() { return { who: C, say: L('ahorita salen, baby.', "they're coming right up, baby."), opts: [[L('¿ya mero?', 'almost ready?'), 'check'], [L('va, aquí espero', "ok, i'll wait here"), null], [L('mejor cancélelos', 'cancel them, please'), 'cancel']] }; }
var t = {
start: function () {
var s = P().state(); if (s > 2) return { who: C, say: L('¿todo bien con tus tacos, baby?', 'everything ok with your tacos, baby?'), opts: [[L('buenísimos', 'so good'), 'glad'], [L('otros tres, por favor', 'three more, please'), 'again']] };
if (s > 1) return t.ready(); if (s > 0) return wait();
return { who: C, say: P().times() ? L('¿qué te damos ahora, baby?', 'what can i get you now, baby?') : L('hola, baby. ¿qué te damos, baby?', 'hi, baby. what can i get you, baby?'), opts: menu() };
},
again: function () { P().ask('asada'); return { who: C, say: L('¿qué te damos ahora, baby?', 'what can i get you now, baby?'), opts: menu() }; },
asada: function () { if (P().state()) return t.start(); P().ask('asada'); return more(); },
pastor: function () { if (P().state()) return t.start(); P().ask('pastor'); return more(); },
look: { who: C, say: L('está bien, baby.', "that's ok, baby."), opts: [[L('gracias', 'thanks'), null]] },
salsa: { who: C, say: L('¿verde o roja, baby?', 'green or red, baby?'), opts: [[L('verde', 'green'), 'verde'], [L('roja', 'red'), 'roja']] },
verde: function () { P().salsa('verde'); return t.sale(); },
roja: function () { P().salsa('roja'); return t.sale(); },
sale: function () { P().cook(); return { who: C, say: L('sale, baby. ahorita salen, baby.', 'you got it, baby. coming right up, baby.'), opts: [[L('¿ya mero?', 'almost ready?'), 'check'], [L('va, aquí espero', "ok, i'll wait here"), null]] }; },
check: function () { var s = P().state(); return s > 1 ? t.ready() : (s > 0 ? wait() : t.start()); },
ready: function () { if (P().state() < 2) return t.start(); return { who: C, say: L('ok baby, aqui estan tus tacos', 'here are your tacos, baby.'), opts: [[L('gracias. comer aquí', 'thanks. for here'), 'here'], [L('gracias. para llevar', 'thanks. to go'), 'togo']] }; },
here: function () { if (P().state() < 2) return t.start(); P().take(true); return { who: C, say: L('provecho, baby.', 'enjoy, baby.'), opts: [[L('sentarse a comer', 'sit down and eat'), 'act:behind'], [L('gracias', 'thanks'), null]] }; },
togo: function () { if (P().state() < 2) return t.start(); P().take(false); return { who: C, say: L('cuídate, baby.', 'take care, baby.'), opts: [[L('salir a la calle', 'back outside'), 'act:place'], [L('quedarse un rato', 'stay a while'), null]] }; },
glad: { who: C, say: L('qué bueno, baby.', "that's good, baby."), opts: [[L('gracias', 'thanks'), null]] },
cancel: function () { P().cancel(); return { who: C, say: L('está bien, baby.', "that's ok, baby."), opts: [[L('gracias', 'thanks'), null]] }; }
};
return t;
})(),
taquero: { start: function () { var p = Q.plate(), s = p ? p.state() : 0; return s > 0 ? (s < 2 ? { who: 'taquero', say: L('ahorita salen.', 'coming right up.'), opts: [[L('gracias', 'thanks'), null]] } : { who: 'taquero', say: L('(te saluda con la espátula.)', '(he lifts the spatula to say hi.)'), opts: [['👋', null]] }) : { who: 'taquero', say: L('(voltea unas tortillas y te saluda con la cabeza.)', '(he flips a few tortillas and gives you a nod.)'), opts: [['👋', null]] }; } },
tacos: (function () {
function st() { var p = Q.plate(); return p ? (p.state() > 2 ? p : null) : null; }
function opt(n) { return n ? [[L('comerse uno', 'eat one'), 'eat'], [L('levantarse', 'get up'), 'act:back']] : [[L('levantarse', 'get up'), 'done']]; }
return {
start: function () { var p = st(); if (!p) return { who: '', say: L('una mesa libre.', 'an open table.'), opts: [[L('levantarse', 'get up'), 'act:back']] }; var o = p.now(), n = p.left(); return { who: '', say: n ? L((['', 'un taco', 'dos tacos', 'tres tacos'][n]) + (o.kind.indexOf('asada') > -1 ? ' de asada' : ' al pastor') + ' con cebolla, cilantro y limón' + (o.salsa ? ', y salsa ' + o.salsa : '') + '.', ['', 'one taco', 'two tacos', 'three tacos'][n] + (o.kind.indexOf('asada') > -1 ? ' with asada' : ' al pastor') + ', onion, cilantro and lime' + (o.salsa ? ', plus ' + (o.salsa.indexOf('verde') > -1 ? 'green' : 'red') + ' salsa' : '') + '.') : L('ya nomás queda el limón.', 'only the lime is left.'), opts: opt(n) }; },
eat: function () { var p = st(); if (!p) return null; var n = p.eat(); return { who: '', say: [L('se acabaron. qué rico.', 'all gone. so good.'), L('queda uno.', 'one left.'), L('mmm. quedan dos.', 'mmm. two left.')][n] || '', opts: opt(n) }; },
done: function () { var p = st(); if (p) p.done(); return { who: '', say: L('barriga llena, corazón contento.', 'full belly, happy heart.'), opts: [[L('volver a la caja', 'back to the register'), 'act:back']] }; }
};
})(),
shelf: {
start: function () { if (Q.door() > 0.4) return openShelf(); return { who: '', say: L('(un librero lleno de cosas. globos terráqueos, velas, botellas viejas. entra aire por abajo.)', '(a bookshelf full of stuff. globes, candles, old bottles. there\'s a draft coming from under it.)'), opts: [[L('abrir el librero', 'open the bookshelf'), 'open'], [L('dejarlo así', 'leave it'), null]] }; },
open: openShelf,
shut: function () { Q.door(0); return null; }
},
karrey: {
start: { who: L('el de los pantalones', 'big pants'), say: L('¿qué onda?', "what's good."), opts: [[L('wey, qué chidos pantalones.', 'yo, those pants are sick.'), 'thanks'], [L('nada, aquí nomás', 'nothing, just hanging'), null]] },
thanks: { who: L('el de los pantalones', 'big pants'), say: L('¡gracias!', 'appreciate it!'), opts: [[L('¿dónde los conseguiste?', "where'd you get them?"), 'where'], [L('¿cuántas bolsas traen?', 'how many pockets do those have?'), 'count'], [L('va, cuídate', 'alright, later'), null]] },
where: { who: L('el de los pantalones', 'big pants'), say: L('gracias wey. son de karrey road.', 'yo thanks. i got em from karrey road.'), opts: [[L('¿cuántas bolsas traen?', 'how many pockets do those have?'), 'count'], [L('qué chido', "that's hard"), null]] },
count: { who: L('el de los pantalones', 'big pants'), say: L('32. y ni así encuentro mis llaves.', '32. i still be losing my keys though.'), opts: [[L('¿dónde los conseguiste?', "where'd you get them?"), 'where'], [L('jaja, suerte', 'lol good luck'), null]] }
},
ivan: { start: { who: 'ivan', say: L("what's up?", "what's up?"), opts: [[L('¿qué onda?', "what's up"), null]] } },
angel: { start: { who: 'angel', say: L('we lit', 'we lit'), opts: [[L('va', 'bet'), null]] } },
mani: {
start: { who: 'mani', say: L('this pisco punch fire', 'this pisco punch fire'), opts: [[L('¿sí?', 'yeah?'), 'want']] },
want: { who: 'mani', say: L('you want some punch?', 'you want some punch?'), opts: [[L('sí, gracias', 'yeah, thanks'), 'cup'], [L('ahorita no', "i'm good"), null]] },
cup: { who: '', say: L('(agarras una tacita de punch.)', '(you take a little cup of punch.)'), opts: [[L('salud', 'cheers'), null]] }
},
orlando: {
start: function () {
if (!pennyOpen(t)) return { who: 'orlando', say: L('todavía no abrimos. regresa más tarde.', "doors aren't open yet. come back later."), opts: [[L('va', 'ok'), null]] };
return { who: 'orlando', say: L('identificación.', 'ID.'), opts: [[L('aquí está', 'here you go'), 'ok'], [L('¿cómo está adentro?', "how's it looking in there?"), 'in'], [L('nomás voy pasando', 'just walking by'), 'by']] };
},
ok: { who: 'orlando', say: L('estás bien. que te diviertas.', "you're good. enjoy your night."), opts: [[L('gracias, orlando', 'thanks orlando'), null]] },
in: { who: 'orlando', say: L('está lleno. con identificación entras, sin ella no. la fila empieza allá atrás.', "it's packed. got ID, you're in. no ID, no entry. line starts back there."), opts: [[L('aquí está', 'here you go'), 'ok'], [L('va', 'ok'), null]] },
by: { who: 'orlando', say: L('entonces sigue caminando, jefe.', 'keep it moving then, boss.'), opts: [[L('...', '...'), null]] }
},
chandler: { start: { who: 'chandler', say: 'baka baka baka baka baka', opts: [[L('jajaja', 'hahaha'), null]] } },
paletero: vendor('paletero', L('🔔 ¡paletas, paletas! ¿de qué sabor?', '🔔 paletas, paletas! what flavor?')),
tamalero: vendor('tamalero', L('¡tamales! rojos, verdes, de rajas… y champurrado calientito.', 'tamales! rojos, verdes, rajas… and hot champurrado.')),
virgen: {
start: { who: '', say: L('un memorial a la virgen de guadalupe, junto a st. procopius.', 'a memorial to la virgen de guadalupe, beside st. procopius.'),
opts: [[L('persignarse', 'cross yourself (persignarse)'), 'act:cross'], [L('seguir', 'move on'), null]] }
},
raylo: {
start: function () { return { who: 'ray-lo', say: 'ya-ya.', vo: [yaya()], opts: (more()[0][1].indexOf('light') > -1 ? [more()[0]] : []).concat([[L('¿cómo te llamas?', "what's your name?"), 'name'], [L('¿tu lugar favorito en el mundo?', 'favorite place on earth?'), 'place'], [L('¿los mejores tacos de pilsen?', 'best tacos in pilsen?'), 'tacos']]).slice(0, 4) }; },
light: { who: 'ray-lo', say: 'ya-ya.', vo: [yaya()], fx: function () { Q.give('matches'); }, opts: [[L('(te da unos cerillos) gracias, ray-lo', '(he hands you matches) thanks, ray-lo'), 'bye']] },
ask: function () { return { who: 'ray-lo', say: 'ya-ya.', vo: [yaya()], opts: [[L('¿qué quieres que la gente sepa de ti?', 'what do you wish people knew about you?'), 'peace'], [L('¿tu cerveza favorita?', 'favorite beer of all time?'), 'beer'], [L('¿cubs o white sox?', 'cubs or white sox?'), 'sox'], [L('más preguntas', 'more questions'), 'ask2']] }; },
ask2: function () { return { who: 'ray-lo', say: 'ya-ya.', vo: [yaya()], opts: [[L('¿cuántos años tienes?', 'how old are you?'), 'age'], [L('¿cuándo es tu cumpleaños?', "when's your birthday?"), 'bday'], [L('¿el mejor bar de la ciudad?', 'best bar in the city?'), 'bar'], [L('la gente habla de ti en internet', 'people talk about you online'), 'online']] }; },
name: { who: 'ray-lo', say: L('¿mi nombre real o mi nombre de hoodlum?', 'my real name or hoodlum name?'), vo: ['raylo_name_hood'], opts: [[L('el real', 'real name'), 'real'], [L('el de hoodlum', 'hoodlum name'), 'hood']] },
real: function () { return { who: 'ray-lo', say: L('mi nombre real es ramon lopez, luna lopez.', 'my real name is ramon lopez, luna lopez.'), vo: ['raylo_name_real'], opts: [[L('¿y quién te puso ray-lo?', 'who started calling you ray-lo?'), 'who']].concat(more()) }; },
hood: { who: 'ray-lo', say: L('y me dicen el boogeyman.', 'and they call me the boogeyman.'), vo: ['raylo_boogeyman'], opts: [[L('¿quién te puso ray-lo?', 'who started calling you ray-lo?'), 'who'], [L('otra pregunta', 'another question'), 'ask']] },
who: function () { return { who: 'ray-lo', say: L('nah, yo mismo me puse ray-lo.', 'nah, i call myself ray-lo.'), vo: ['raylo_extra_1'], opts: more() }; },
place: function () { return { who: 'ray-lo', say: L('aquí mismo. la calle 18.', 'right here. 18th street.'), vo: ['raylo_extra_8', 'raylo_place'], opts: more() }; },
tacos: function () { return { who: 'ray-lo', say: L('como sea, está reñido, fam.', "anyways, it's a toss-up, fam."), vo: ['raylo_tacos'], opts: more() }; },
sox: function () { return { who: 'ray-lo', say: L('los dos.', 'both.'), vo: ['raylo_sox'], opts: more() }; },
beer: function () { return { who: 'ray-lo', say: L('oh, la champaña, miller high life.', 'oh, champagne, miller high life.'), vo: ['raylo_beer'], opts: more() }; },
age: function () { return { who: 'ray-lo', say: L('tengo 61. pero no me creen que tengo 61.', "man, i am 61. they don't believe i'm 61 though."), vo: ['raylo_age'], opts: more() }; },
bday: function () { return { who: 'ray-lo', say: L('sí, el primero de mayo. tauro.', 'yeah, may 1st. taurus.'), vo: ['raylo_extra_9', 'raylo_extra_10'], opts: more() }; },
bar: function () { return { who: 'ray-lo', say: L('oh, el pinche green room.', 'oh, fucking green room.'), vo: ['raylo_extra_11'], opts: more() }; },
online: function () { return { who: 'ray-lo', say: L('nah, estoy bien, man. le tengo amor a todos. amo a jesús.', "nah, i'm good though, man. i got love for everybody. i love jesus."), vo: ['raylo_extra_4', 'raylo_extra_5', 'raylo_extra_6'], opts: more() }; },
peace: function () { return { who: 'ray-lo', say: L('nah, quiero que todos estén en paz con todos. eso es lo mío.', "nah, i want everybody to be peace with everybody. that's my thing."), vo: ['raylo_peace'], opts: more() }; },
bye: { who: 'ray-lo', say: L('sabes que te quiero.', 'you know i love you.'), vo: ['raylo_bye'], opts: [[L('👋', '👋'), null]] }
}
};
function vendor(who, hello) {
return {
start: function () {
if (Q.has('food')) return { who: who, say: L('¡buen provecho! salúdame al de la puerta.', 'buen provecho! tell the door guy i said hi.'), opts: [[L('👋', '👋'), null]] };
if (Q.flag('q1')) {
if (Q.has('cash')) return { who: who, say: hello, opts: [[Q.cold ? L('unos tamales para el de la puerta (pagar $5)', 'a few tamales for the door guy (pay $5)') : L('unas paletas para el de la puerta (pagar $5)', 'a few paletas for the door guy (pay $5)'), 'buy'], [L('ahorita no', 'not right now'), 'no']] };
return { who: who, say: hello, opts: [[Q.cold ? L('unos tamales para el de la puerta', 'a few tamales for the door guy') : L('unas paletas para el de la puerta', 'a few paletas for the door guy'), 'nocash'], [L('ahorita no', 'not right now'), 'no']] };
}
return { who: who, say: hello, opts: [[L('nomás viendo', 'just looking'), 'no']] };
},
nocash: { who: who, say: L('son cinco, joven. sin lana no hay.', "that's five bucks, joven. no cash, no deal."), fx: function () { Q.set('needcash'); }, opts: [[L('ahorita regreso', "i'll be back"), null]] },
buy: { who: who, say: L(Q.cold ? 'aquí tienes, todavía calientitos. ¡buen provecho!' : 'aquí tienes, bien frías. ¡buen provecho!', Q.cold ? 'here you go, still hot. buen provecho!' : 'here you go, nice and cold. buen provecho!'), fx: function () { Q.take('cash'); Q.give('food'); }, opts: [[L('gracias', 'gracias'), null]] },
no: { who: who, say: L('ándale pues. aquí ando.', "ándale. i'll be around."), opts: [[L('👋', '👋'), null]] }
};
}
}
function guestFriends() {
var out = [];
try { if (window.__vicGuestRecent) out = window.__vicGuestRecent(6) || []; } catch (e) {}
return out;
}
var open = null;
window.__vicStreet = function (re) {
re = re || {};
if (!re.dlg) { if (open) { if (open.el.isConnected) return; } }
var U = UI(), narrow = window.innerWidth < 640;
var dlg = re.dlg ? re.dlg : (U ? U.dialog('pilsen.exe', '', narrow ? 0 : 620) : standalone());
open = dlg;
var b = dlg.body;
b.innerHTML = '';
b.style.padding = '3px';
var bar = document.createElement('div');
bar.style.cssText = 'display:flex;align-items:center;gap:6px;padding:2px 2px 5px;font-size:11px;';
function barBtn(t) {
var x = document.createElement('div');
x.textContent = t;
x.style.cssText = 'flex:none;padding:2px 9px;background:#c0c0c0;color:#000;cursor:pointer;user-select:none;' + (U ? U.BEVEL : 'border:1px solid #808080;');
return x;
}
function pxIcon(kind) {
var c = mk(12, 12), x = c.getContext('2d');
if (kind.indexOf('map') > -1) { F(x, '#000', 1, 2, 10, 8); F(x, '#fff', 2, 3, 8, 6); F(x, '#000', 4, 3, 1, 6); F(x, '#000', 7, 3, 1, 6); F(x, '#008000', 5, 5, 2, 2); }
if (kind.indexOf('sun') > -1) { F(x, '#000', 3, 3, 6, 6); F(x, '#ffd800', 4, 4, 4, 4); F(x, '#000', 5, 0, 2, 2); F(x, '#000', 5, 10, 2, 2); F(x, '#000', 0, 5, 2, 2); F(x, '#000', 10, 5, 2, 2); }
if (kind.indexOf('moon') > -1) { F(x, '#000', 3, 1, 6, 10); F(x, '#000', 2, 3, 1, 6); F(x, '#ffd800', 3, 2, 4, 8); F(x, '#c0c0c0', 5, 2, 3, 8); }
if (kind.indexOf('clock') > -1) { F(x, '#000', 2, 1, 8, 10); F(x, '#000', 1, 2, 10, 8); F(x, '#fff', 2, 2, 8, 8); F(x, '#000', 5, 3, 1, 3); F(x, '#000', 5, 6, 3, 1); }
if (kind.indexOf('spk') > -1) { F(x, '#000', 1, 4, 3, 4); F(x, '#000', 4, 2, 1, 8); F(x, '#000', 5, 1, 1, 10); if (kind.indexOf('off') > -1) { for (var i = 0; i < 4; i++) { F(x, '#c00000', 7 + i, 4 + i, 1, 1); F(x, '#c00000', 10 - i, 4 + i, 1, 1); } } else { F(x, '#000', 7, 4, 1, 4); F(x, '#000', 9, 2, 1, 8); } }
c.style.cssText = 'width:12px;height:12px;image-rendering:pixelated;vertical-align:-2px;margin-right:4px;';
return c;
}
function setBtn(el, kind, label) { el.innerHTML = ''; el.appendChild(pxIcon(kind)); if (label) el.appendChild(document.createTextNode(label)); else { el.lastChild.style.marginRight = '0'; } }
function asBtn(el, label) { el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); if (label) el.setAttribute('aria-label', label); }
var mapBtn = barBtn('');
asBtn(mapBtn, L('volver al mapa', 'back to the map'));
setBtn(mapBtn, 'map', L('mapa', 'map'));
var LM = re.light || '';
if (!LM) { try { LM = localStorage.getItem('vicStreetLight') || ''; } catch (e) {} }
if (!LM) LM = 'live';
var lightBtn = barBtn('');
if (LM.indexOf('day') > -1) setBtn(lightBtn, 'sun', L('día', 'day')); else if (LM.indexOf('night') > -1) setBtn(lightBtn, 'moon', L('noche', 'night')); else setBtn(lightBtn, 'clock', L('en vivo', 'live'));
lightBtn.title = L('cambiar la luz', 'switch the light');
asBtn(lightBtn, L('luz: ', 'light: ') + (LM.indexOf('day') > -1 ? L('día', 'day') : (LM.indexOf('night') > -1 ? L('noche', 'night') : L('en vivo', 'live'))) + L('. cambiar', '. switch'));
var where = document.createElement('div');
where.style.cssText = 'flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#000;';
var slots = document.createElement('div');
slots.style.cssText = 'flex:none;display:flex;gap:3px;';
var SLOT = [];
for (var si0 = 0; si0 < 5; si0++) {
var sl = document.createElement('div');
sl.style.cssText = 'width:24px;height:24px;background:#fff;display:flex;align-items:center;justify-content:center;' + (U ? U.INSET : 'border:1px solid #808080;');
slots.appendChild(sl); SLOT.push(sl);
}
var SOUND = true;
try { SOUND = (localStorage.getItem('vicStreetSound') || '1').indexOf('0') < 0; } catch (e) {}
var soundBtn = barBtn('');
setBtn(soundBtn, SOUND ? 'spk' : 'spk off', '');
soundBtn.title = L('sonido', 'sound'); asBtn(soundBtn, L('sonido', 'sound')); soundBtn.setAttribute('aria-pressed', SOUND ? 'true' : 'false');
bar.appendChild(mapBtn); bar.appendChild(lightBtn); bar.appendChild(soundBtn); bar.appendChild(where); bar.appendChild(slots);
function barFit() {
var w = bar.clientWidth || 0, sm = w ? w < 480 : window.innerWidth < 520;
bar.style.flexWrap = sm ? 'wrap' : 'nowrap'; slots.style.marginLeft = sm ? 'auto' : ''; where.style.flex = sm ? '1 1 100%' : '1'; where.style.order = sm ? '1' : ''; where.style.whiteSpace = sm ? 'normal' : 'nowrap'; where.style.fontWeight = sm ? 'bold' : '';
}
barFit(); window.addEventListener('resize', barFit); setTimeout(barFit, 0);
b.appendChild(bar);
var DW = 640, DH = 360, W = 320, H = 180, HW = W / 2, HH = H / 2;
var stage = document.createElement('div');
stage.style.cssText = 'position:relative;';
var cv = mk(DW, DH);
cv.style.cssText = 'display:block;width:100%;height:auto;image-rendering:pixelated;image-rendering:crisp-edges;background:#000;cursor:default;touch-action:manipulation;' + (U ? U.INSET : '');
cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', L('calle 18: elige un lugar en el mapa', '18th street: pick a spot on the map'));   // kept true to the picture by describe()
stage.appendChild(cv);
b.appendChild(stage);
var dg = cv.getContext('2d');
var buf = mk(W, H), g = buf.getContext('2d');
g.imageSmoothingEnabled = false;
var goalEl = document.createElement('div');
goalEl.style.cssText = 'display:flex;align-items:center;height:20px;box-sizing:border-box;margin-top:4px;padding:0 8px;background:#000;color:#ffd34d;font-family:"Courier New",Courier,monospace;font-size:12px;white-space:nowrap;';
b.appendChild(goalEl);
var goalT = document.createElement('span'), clue = document.createElement('span'); goalT.style.cssText = 'flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;'; goalEl.appendChild(goalT); goalEl.appendChild(clue);
clue.textContent = L('¿una pista?', 'a hint?'); clue.style.cssText = 'display:none;position:relative;flex:none;margin:-10px 0 -10px 8px;padding:10px 6px;color:#c9c2ae;text-decoration:underline;cursor:pointer;user-select:none;-webkit-user-select:none;'; asBtn(clue, '');
var kept = document.createElement('span'); kept.textContent = L('mis tesoritos', 'my trinkets'); kept.style.cssText = clue.style.cssText; asBtn(kept, ''); goalEl.appendChild(kept);
var box = document.createElement('div');
box.style.cssText = 'margin-top:4px;box-sizing:border-box;overflow-y:auto;background:#fff;color:#000;font-family:"Courier New",Courier,monospace;font-size:13px;line-height:1.45;padding:6px 8px;' + (U ? U.INSET : 'border:1px solid #808080;');
box.setAttribute('role', 'log'); box.setAttribute('aria-live', 'polite');
b.appendChild(box);
var opts = document.createElement('div');
opts.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;align-content:flex-start;overflow-y:auto;';
b.appendChild(opts);
var SIDE = null;
function sideFit() {
var on = window.innerHeight < 480 ? (b.clientWidth || 0) > 540 : false; if (Object.is(on, SIDE)) return; SIDE = on;
b.style.display = on ? 'grid' : ''; b.style.gridTemplateColumns = on ? 'minmax(0,1.15fr) minmax(0,1fr)' : ''; b.style.columnGap = on ? '8px' : ''; b.style.alignContent = on ? 'start' : '';
bar.style.gridColumn = on ? '1 / -1' : ''; stage.style.gridColumn = on ? '1' : ''; stage.style.gridRow = on ? '2 / span 4' : ''; [goalEl, box, opts, nav].forEach(function (e, i) { e.style.gridColumn = on ? '2' : ''; e.style.gridRow = on ? String(i + 2) : ''; });
goalEl.style.marginTop = on ? '0' : '4px';
}
function reserve() { var w = b.clientWidth || 600, k = w < 340 ? (window.innerHeight < 620 ? [104, 122] : [128, 164]) : (w < 412 ? [110, 164] : (w < 500 ? [96, 122] : [96, 50])), a = 0; if (SIDE) { a = Math.max(150, Math.min(290, window.innerHeight - 174)); k = [Math.round(a * 0.45), Math.round(a * 0.55)]; if (opts.firstChild) if (opts.firstChild.__pin) k = [40, a]; } else if (opts.firstChild) if (opts.firstChild.__pin) { a = w < 500 ? 46 : 34; k = [k[0] - a, k[1] + a]; }   // on the map the names need the room, not the words
box.style.height = k[0] + 'px'; opts.style.height = k[1] + 'px'; }
var nav = document.createElement('div');
nav.style.cssText = 'display:flex;gap:6px;margin-top:4px;';
function navBtn() {
var x = document.createElement('div');
x.style.cssText = 'flex:1;text-align:center;padding:7px 4px;font-size:12px;background:#c0c0c0;color:#000;user-select:none;-webkit-user-select:none;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (U ? U.BEVEL : 'border:1px solid #808080;');
nav.appendChild(x);
return x;
}
var exL = navBtn(), exR = navBtn(); asBtn(exL, ''); asBtn(exR, '');
function narrowUI() { return (b.clientWidth || 600) < 470; }
if (dlg.el) dlg.el.__noGrow = true;
function fitCanvas() {
sideFit(); reserve();
if (!dlg.el) return;
if (SIDE) { cv.style.maxWidth = Math.round(Math.max(240, (window.innerHeight - 110) * 16 / 9)) + 'px'; cv.style.marginLeft = 'auto'; cv.style.marginRight = 'auto'; return; }
var rest = dlg.el.getBoundingClientRect().height - cv.getBoundingClientRect().height;
var room = window.innerHeight - rest - 16, mw = Math.max(300, room * 16 / 9);
cv.style.maxWidth = Math.round(mw) + 'px'; cv.style.marginLeft = 'auto'; cv.style.marginRight = 'auto';
}
var fitNext = 0;
window.addEventListener('resize', fitCanvas);
b.appendChild(nav);
reserve();
var T = chiNow(), PH = phaseOf(T);
if (LM.indexOf('day') > -1) { T.h = 13; PH = 'day'; }
if (LM.indexOf('night') > -1) { T.h = 21; PH = 'night'; }
var WINTER = T.mo > 11 ? true : T.mo < 3, COLD = WINTER ? true : (T.mo > 10 ? true : T.mo < 4);
var NIGHT = PH.indexOf('night') > -1, DUSK = PH.indexOf('dusk') > -1;
var pal, FOG, FOGS, FN, FFAR, AIRK, FALLS, RAIN, WET, GRAY, FOGGY, SKYK = '', WXN = null;
function lookUp() { return (window.__vicWeather ? window.__vicWeather.now() : null) || (WINTER ? { sky: 'overcast', fall: 'snow', amt: 1, cover: true, est: true } : { sky: 'clear', est: true }); }
function setSky(w) {
var k = String(w.sky), fall = String(w.fall || ''), amt = w.amt || 1, day = PH.indexOf('day') > -1, p = {}, src = PAL[PH];
SNOW = !!w.cover; BARE = COLD; FALLS = fall.indexOf('snow') > -1 ? amt : 0; RAIN = fall.indexOf('rain') > -1 ? amt : 0; WET = w.wet ? true : RAIN > 0; FOGGY = !!w.fog; GRAY = k.indexOf('over') > -1;
SKYK = GRAY ? 'over' : (k.indexOf('part') > -1 ? 'part' : 'clear');
if (day) if (GRAY) src = GREY; for (var q in src) p[q] = src[q];
function to(a, b, t) { return rgbs(mix(hx(a), hx(b), t)); }
if (GRAY) if (!day) { p.top = to(p.top, NIGHT ? '#1d1c24' : '#44485a', 0.7); p.hor = to(p.hor, NIGHT ? '#413a3c' : '#8d8490', 0.6); if (NIGHT) { p.fog = [38, 38, 48]; } else p.fog = [118, 112, 124]; }
if (RAIN) { p.far = p.far * (0.95 - RAIN * 0.13); if (!NIGHT) { p.top = to(p.top, '#5d6672', 0.35); p.hor = to(p.hor, '#9aa3ab', 0.4); p.fog = mix(p.fog, [142, 151, 160], 0.5); p.dark = p.dark + 0.05; } }
if (FALLS > 1) p.far = p.far * 0.7;
AIRK = 0.62;
if (FOGGY) { p.near = 5; p.far = 62; AIRK = 0.93; p.fog = NIGHT ? [62, 60, 66] : (DUSK ? [138, 130, 138] : (day ? [190, 194, 197] : [160, 152, 156])); p.top = p.hor = rgbs(p.fog); }
pal = p; DARK = p.dark; DT = p.dt; SUNK = NIGHT ? 0 : (GRAY ? 0.2 : (DUSK ? 0.4 : (WINTER ? 0.75 : 1))); if (w.est) if (day) if (WINTER) SUNK = 0.75; LIGHTS = NIGHT ? true : (DUSK ? true : false);
FOG = p.fog; FOGS = rgbs(FOG); FN = p.near * 0.8; FFAR = p.far * 0.75;
}
setSky(WXN = lookUp());
var me = '', OUT = null;
try { me = (localStorage.getItem('vicName') || '').slice(0, 14); } catch (e) {}
var OPEN = pennyOpen(T);
var BEFORE = beforeSet(T);
var QUADS = [], FLATS = [], SPR = [], GLOW = [], GROUND = [], PARKED = [], PP = [], SMOKE = [], people = [], PATH = null, SCN = null;
function Q(img, p0, p1, p2, p3, o) {
o = o || {};
var c = [(p0[0] + p1[0] + p2[0] + p3[0]) / 4, (p0[1] + p1[1] + p2[1] + p3[1]) / 4, (p0[2] + p1[2] + p2[2] + p3[2]) / 4];
var r = 0;
[p0, p1, p2, p3].forEach(function (p) { var d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (d > r) r = d; });
var u0 = o.u0 || 0, v0 = o.v0 || 0, u1 = o.u1 ? o.u1 : img.width, v1 = o.v1 ? o.v1 : img.height;
var q = { img: img, p: [p0, p1, p2, p3], uv: [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], c: c, r: r, cull: !o.both, w: Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), h: Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]), bias: o.bias || 0 };
if (!o.ground) { var ax2 = p1[0] - p0[0], ay2 = p1[1] - p0[1], az2 = p1[2] - p0[2], bx2 = p3[0] - p0[0], by2 = p3[1] - p0[1], bz2 = p3[2] - p0[2]; var nx2 = ay2 * bz2 - az2 * by2, ny2 = az2 * bx2 - ax2 * bz2, nz2 = ax2 * by2 - ay2 * bx2, nl2 = Math.hypot(nx2, ny2, nz2) || 1; var lit2 = (nx2 * 0.55 + ny2 * 0.45 - nz2 * 0.7) / nl2; q.shade = clamp(0.3 - lit2 * 0.3, 0, 0.42) * SUNK; }
(o.ground ? GROUND : QUADS).push(q);
return q;
}
function flat(col, pts, o) {
o = o || {};
var c = [0, 0, 0];
pts.forEach(function (p) { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; });
var r = 0;
pts.forEach(function (p) { var d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (d > r) r = d; });
var f = { col: hx(col), p: pts, c: c, r: r, cull: !o.both, lit: o.lit };
if (o.list) o.list.push(f); else FLATS.push(f);
return f;
}
function boxF(x0, x1, y0, y1, z0, z1, col, list, shadeEnds) {
var top = sh(col, 1.1), side = col, end = sh(col, shadeEnds || 0.78);
flat(top, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], { list: list });
flat(side, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], { list: list });
flat(side, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], { list: list });
flat(end, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], { list: list });
flat(end, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], { list: list });
}
function sprite(img, x, y, z, w, h, o) { var s = { img: img, x: x, y: y, z: z, w: w, h: h, id: o ? o.id : '' }; SPR.push(s); return s; }
function glow(x, y, z, r, col, a) { GLOW.push({ x: x, y: y, z: z, r: r, col: col, a: a }); }
function wall(img, ax, az, bx, bz, y0, y1, o) { return Q(img, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], o); }
function bld(ax, az, bx, bz, h, front, o) {
o = o || {};
var len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, d = o.depth || 12;
wall(front, ax, az, bx, bz, 0, h);
FOOT.push({ ax: ax, az: az, ux: (bx - ax) / len, uz: (bz - az) / len, len: len, nx: nx, nz: nz, d: d });
var r = { noLeft: o.noLeft, ax: ax, az: az, bx: bx, bz: bz, h: h, d: d, nx: nx, nz: nz, base: o.base || '#8e3b2a', mural: o.mural || 0, leftTex: o.leftTex, rightTex: o.rightTex };
return r;
}
function finishRow(list) {
for (var i = 0; i < list.length; i++) {
var bd = list[i], prev = list[i - 1], next = list[i + 1];
var hL = prev ? (Math.hypot(prev.bx - bd.ax, prev.bz - bd.az) < 0.6 ? prev.h : 0) : 0;
var hR = next ? (Math.hypot(next.ax - bd.bx, next.az - bd.bz) < 0.6 ? next.h : 0) : 0;
var abx = bd.ax - bd.nx * bd.d, abz = bd.az - bd.nz * bd.d, bbx = bd.bx - bd.nx * bd.d, bbz = bd.bz - bd.nz * bd.d;
if (bd.noLeft) { }
else if (bd.leftTex) wall(bd.leftTex, abx, abz, bd.ax, bd.az, 0, bd.h);
else if (bd.h - hL > 0.5) wall(sideTex(bd.d, bd.h - hL, bd.base, hL < 0.1 ? bd.mural : 0), abx, abz, bd.ax, bd.az, hL, bd.h);
if (bd.rightTex) wall(bd.rightTex, bd.bx, bd.bz, bbx, bbz, 0, bd.h);
else if (bd.h - hR > 0.5) wall(sideTex(bd.d, bd.h - hR, bd.base, hR < 0.1 ? (bd.muralR || 0) : 0), bd.bx, bd.bz, bbx, bbz, hR, bd.h);
}
}
function fillerOpts(seed, w) {
R = rng(seed * 7919 + 13);
var roll = R();
var o = { w: w, base: pick(R, BRICKS), trim: pick(R, ['#5a4a3f', '#3e3a36', '#7b6a55', '#c9bfa8', '#4a3b30']), kind: 'brick', frame: pick(R, ['#e6dece', '#f2efe8', '#2b2b2b', '#5a6b5a']) };
if (roll < 0.3) { o.h = 7.6 + R() * 1.2; o.bay = R() < 0.7; o.doorLeft = R() < 0.5; o.flag = R() < 0.12; }
else if (roll < 0.44) { o.kind = 'stone'; o.base = pick(R, ['#bdb6a6', '#c8c1b0', '#aaa391']); o.trim = '#9e9787'; o.h = 8 + R() * 1.4; o.bay = R() < 0.5; o.arch = !o.bay; o.doorLeft = R() < 0.5; }
else {
o.h = R() < 0.55 ? 8.6 + R() * 0.8 : 10.6 + R() * 1.2;
if (R() < 0.3) { o.kind = 'paint'; o.base = pick(R, PAINTS); }
o.shop = R() < 0.82 ? pick(R, SHOPS) : '';
o.storeTrim = pick(R, ['#2b2b2b', '#1f3b2c', '#3b2416', '#20304a', '#6b1d1d']);
o.signBg = pick(R, ['#f2efe6', '#c0392b', '#1f7a4d', '#e2b33c', '#20304a', '#111']);
o.signCol = o.signBg.indexOf('#f2') > -1 ? '#c0392b' : (o.signBg.indexOf('#e2') > -1 ? '#2b2b2b' : '#fff');
o.awning = R() < 0.55 ? pick(R, AWN) : '';
o.open = R() < 0.5; o.bay = R() < 0.35; o.doorLeft = R() < 0.5;
if (o.kind.indexOf('paint') > -1) { if (R() < 0.3) o.wallMural = 1 + Math.floor(R() * 4); }
}
return o;
}
function fillRow(ax, az, bx, bz, seed, list) {
var len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, p = 0;
list = list || [];
while (len - p > 0.3) {
var w = 6.4 + ((seed * 37) % 41) / 10;
if (len - p - w < 5.5) w = len - p;
if (w > 13) w = (len - p) / 2;
var o = fillerOpts(seed++, w);
list.push(bld(ax + ux * p, az + uz * p, ax + ux * (p + w), az + uz * (p + w), o.h, facadeTex(o), { base: o.kind.indexOf('stone') > -1 ? '#b9b2a2' : o.base, mural: R() < 0.7 ? 1 + Math.floor(R() * 5) : 0 }));
p += w;
}
return list;
}
function shopFront(o) {
return facadeTex({ w: o.w, h: o.h, base: o.base, kind: o.kind || 'paint', trim: o.trim || '#3e3a36', frame: o.frame || '#f2efe8', shop: o.sign, signBg: o.signBg, signCol: o.signCol, storeTrim: o.storeTrim || o.trim, awning: o.awning, awning2: o.awning2, open: o.open, neon: o.neon, bay: o.bay, doorLeft: o.doorLeft, wallMural: o.wallMural, arch: o.arch });
}
var tSideBase, tSide, tRoadBase, tRoad, tXroad, tXwalk, tXwalk2, tCurb, tLawn, tPath, TREES;
function paintGround() {
R = rng(42);
function grimeGround(x, w, h, dark) {
for (var o2 = 0; o2 < 3; o2++) { var ow = 6 + R() * 18, oh = 3 + R() * 8; x.fillStyle = 'rgba(20,18,16,' + (0.08 + R() * 0.12) + ')'; x.beginPath(); x.ellipse(R() * w, R() * h, ow / 2, oh / 2, R() * 3, 0, 7); x.fill(); }
for (var c2 = 0; c2 < 2; c2++) { var cx = R() * w, cy = R() * h; x.strokeStyle = 'rgba(20,18,16,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy); for (var cs = 0; cs < 5; cs++) { cx += (R() - 0.3) * 8; cy += (R() - 0.5) * 6; x.lineTo(cx, cy); } x.stroke(); }
for (var gm = 0; gm < 10; gm++) F(x, dark ? '#2a2b2e' : '#6e6b65', R() * w, R() * h, 1, 1);
}
tSideBase = function () { return tex(6, 3.3, function (x, w, h) {
F(x, SNOW ? '#d9dde2' : '#a9a69e', 0, 0, w, h);
for (var s = 0; s < w * h / 6; s++) F(x, SNOW ? (R() < 0.5 ? '#eef1f4' : '#c6ccd3') : (R() < 0.5 ? '#b8b5ad' : '#9a978f'), R() * w, R() * h, 1, 1);
for (var gx = 0; gx < w; gx += 18) F(x, SNOW ? '#c3c9d0' : '#86837c', gx, 0, 1, h);
F(x, SNOW ? '#c3c9d0' : '#86837c', 0, Math.round(h / 2), w, 1);
if (SNOW) {
F(x, '#8f8c85', 0, Math.round(h * 0.3), w, Math.round(h * 0.4));
for (var p = 0; p < w; p += 2) { var e1 = Math.round(h * (0.26 + R() * 0.08)), e2 = Math.round(h * (0.68 + R() * 0.08)); F(x, '#e3e6ea', p, 0, 2, e1); F(x, '#dfe2e6', p, e2, 2, h - e2); }
for (var s2 = 0; s2 < w; s2++) F(x, R() < 0.5 ? '#9e9b94' : '#7f7c76', R() * w, h * 0.3 + R() * h * 0.4, 1, 1);
for (var s3 = 0; s3 < 14; s3++) F(x, '#f4f2ec', R() * w, h * 0.32 + R() * h * 0.36, 1, 1);
for (var s4 = 0; s4 < 6; s4++) F(x, '#c4c8cc', R() * w, R() * h, 3 + R() * 4, 2);
}
if (R() < 0.5) { var ps = Math.floor(R() * 4) * 18; F(x, 'rgba(235,232,222,0.12)', ps + 1, 0, 17, Math.round(h / 2)); }
grimeGround(x, w, h, false);
}); };
tSide = tSideBase(); tSide.vars = [tSide, tSideBase(), tSideBase()];
tRoadBase = function () { return tex(6, NC - SC, function (x, w, h) {
F(x, '#3b3d41', 0, 0, w, h);
for (var s = 0; s < w * h / 5; s++) F(x, R() < 0.5 ? '#45474c' : '#323438', R() * w, R() * h, 1, 1);
var cz = Math.round((NC - 4.0) * TPM);
F(x, '#d9b93a', 0, h - cz - 2, w, 1); F(x, '#d9b93a', 0, h - cz + 1, w, 1);
F(x, '#2c2e31', 0, h - 3, w, 3); F(x, '#2c2e31', 0, 0, w, 3);
for (var k = 0; k < 6; k++) F(x, '#2e3034', R() * w, R() * h, 8 + R() * 10, 1);
if (SNOW) {
for (var t = 0; t < w; t += 2) {
var g1 = Math.round((0.7 + R() * 0.9) * TPM), g2 = Math.round((0.6 + R() * 1.0) * TPM);
F(x, '#7d7a74', t, h - g1, 2, g1); F(x, '#7a7670', t, 0, 2, g2);
if (R() < 0.35) F(x, '#a7a8a6', t, h - g1 + 2, 2, 2);
if (R() < 0.35) F(x, '#a4a5a3', t, g2 - 4, 2, 2);
}
[0.33, 0.45, 0.6, 0.72].forEach(function (k) { F(x, '#2a2c2f', 0, Math.round(h * k), w, 3); });
for (var t2 = 0; t2 < 40; t2++) F(x, '#5f5d59', R() * w, R() * h, 2 + R() * 3, 1);
}
grimeGround(x, w, h, true);
}); };
tRoad = tRoadBase(); tRoad.vars = [tRoad, tRoadBase(), tRoadBase()];
tXroad = tex(9, 8, function (x, w, h) {
F(x, '#36383c', 0, 0, w, h);
for (var s = 0; s < w * h / 5; s++) F(x, R() < 0.5 ? '#414348' : '#2f3134', R() * w, R() * h, 1, 1);
for (var y = 0; y < h; y += 14) F(x, '#c9ab36', Math.round(w / 2), y, 1, 7);
if (SNOW) { for (var t = 0; t < h; t += 2) { var a1 = 6 + R() * 10, a2 = 6 + R() * 10; F(x, '#7d7a74', 0, t, a1, 2); F(x, '#7d7a74', w - a2, t, a2, 2); } }
});
tXwalk = tex(9, 3.3, function (x, w, h) {
F(x, '#393b3f', 0, 0, w, h);
for (var xx = 3; xx < w - 3; xx += 9) F(x, '#e8e8e2', xx, 2, 5, h - 4);
if (SNOW) for (var t = 0; t < 30; t++) F(x, '#c9ced4', R() * w, R() * h, 4, 2);
});
tXwalk2 = tex(3.3, 12.4, function (x, w, h) {
F(x, 'rgba(0,0,0,0)', 0, 0, w, h);
for (var yy = 3; yy < h - 3; yy += 9) F(x, '#e2e2dc', 2, yy, w - 4, 5);
});
tCurb = tex(6, 0.3, function (x, w, h) { F(x, '#8d8a83', 0, 0, w, h); F(x, '#b3b0a8', 0, 0, w, 1); if (SNOW) F(x, '#f0f3f6', 0, 0, w, 1); });
tLawn = tex(8, 8, function (x, w, h) {
F(x, SNOW ? '#e4e8ec' : (BARE ? '#8a8a5e' : '#4f8a3c'), 0, 0, w, h);
for (var s = 0; s < w * h / 3; s++) F(x, SNOW ? (R() < 0.5 ? '#f4f6f8' : '#cfd5dc') : (BARE ? (R() < 0.5 ? '#9a9768' : '#77764e') : (R() < 0.5 ? '#5d9a46' : '#447a33')), R() * w, R() * h, 1, 1);
});
tPath = tex(3, 6, function (x, w, h) { F(x, SNOW ? '#c9ced3' : '#a8a397', 0, 0, w, h); for (var s = 0; s < w * h / 5; s++) F(x, SNOW ? '#dfe3e7' : '#b8b3a7', R() * w, R() * h, 1, 1); });
function treeTex(seed) {
var r = rng(seed), c = mk(64, 96), x = c.getContext('2d');
function branch(x0, y0, a, len, w, d) {
if (d > 5) return;
var x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
x.strokeStyle = BARE ? '#2e2620' : '#4a3a2c'; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
if (SNOW) { if (d > 2) F(x, '#e9eef3', x1 - 1, y1 - 1, 2, 1); }
if (!BARE) { if (d > 2) { x.fillStyle = r() < 0.5 ? '#3f7a32' : '#2f6a2a'; x.beginPath(); x.arc(x1, y1, 5 + r() * 4, 0, 7); x.fill(); } }
branch(x1, y1, a - 0.35 - r() * 0.3, len * 0.72, Math.max(1, w * 0.68), d + 1);
branch(x1, y1, a + 0.35 + r() * 0.3, len * 0.72, Math.max(1, w * 0.68), d + 1);
}
branch(32, 96, -Math.PI / 2, 30, 4, 0);
return c;
}
TREES = [treeTex(1), treeTex(2), treeTex(3)];
if (WET) [[tSide.vars, 0.34], [tRoad.vars, 0.46], [[tXroad, tXwalk, tPath], 0.36], [[tCurb], 0.3], [SNOW ? [] : [tLawn], 0.22]].forEach(function (q) { q[0].forEach(function (c) {
var x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; F(x, 'rgba(12,16,24,' + q[1] + ')', 0, 0, c.width, c.height);
if (c.height > 5) for (var n = 0; n < c.width * c.height / 420; n++) { x.fillStyle = NIGHT ? 'rgba(96,112,150,0.13)' : 'rgba(176,190,206,0.17)'; x.beginPath(); x.ellipse(R() * c.width, R() * c.height, 3 + R() * 9, 1 + R() * 2.5, 0, 0, 7); x.fill(); }
x.globalCompositeOperation = 'source-over';
}); });
}
paintGround();
var lampT = mk(40, 140), lx = lampT.getContext('2d');
F(lx, '#5f6369', 18, 10, 3, 130); F(lx, '#5f6369', 4, 8, 16, 3); F(lx, '#6f747a', 0, 6, 10, 5); F(lx, NIGHT ? '#fff2c4' : '#c9cdd1', 1, 10, 8, 2);
function signTex(name, addr, ns) {
var c = mk(48, 120), x = c.getContext('2d');
F(x, '#5f6369', 22, 10, 3, 110);
F(x, '#1e7a44', 0, 6, 48, 13); F(x, '#fff', 1, 7, 46, 1); F(x, '#fff', 1, 17, 46, 1);
x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
var nm = name.toUpperCase();
for (var fs = 8; fs > 4; fs--) { x.font = 'bold ' + fs + 'px Arial,Helvetica,sans-serif'; if (!(x.measureText(nm).width > 42)) break; }
x.fillText(nm, 24, 12.5);
if (addr) { F(x, '#1e7a44', 12, 20, 24, 7); x.fillStyle = '#fff'; x.font = 'bold 5px Arial,Helvetica,sans-serif'; x.fillText(addr, 24, 23.5); }
return c;
}
var puffT = mk(8, 8), pf = puffT.getContext('2d'); pf.fillStyle = 'rgba(220,224,230,0.55)'; pf.beginPath(); pf.arc(4, 4, 3.5, 0, 7); pf.fill();
var CALM = window.matchMedia ? !!window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
var SKINS = ['#e0ac69', '#c68b59', '#8d5524', '#f1c27d', '#a86b3c', '#d9a37a'];
function randomLook(seed) {
var r = rng(seed);
return { skin: pick(r, SKINS), hair: pick(r, ['#2b1d14', '#111', '#4a3020', '#1a1a1a']), long: r() < 0.4, top: pick(r, ['#c0392b', '#16a085', '#8e44ad', '#2980b9', '#d35400', '#e84393', '#2c3e50', '#7f8c8d', '#111']), puffer: COLD, tee: !COLD, bottom: pick(r, ['#34495e', '#1c2a50', '#2b2b2b', '#5d4a3a']), hat: COLD ? (r() < 0.6 ? pick(r, ['#e2b33c', '#1f7a4d', '#c0392b', '#222', '#6b6b6b']) : '') : '', beanie: COLD };
}
var friends = guestFriends(), friendI = 0;
function addFriend(x, z, o) {
if (!(friendI < friends.length)) return;
var f = friends[friendI], i = friendI++;
people.push({ id: 'friend', x: x, z: z, name: String(f.who || '').slice(0, 16), line: String(f.text || ''), hh: 1.7, face: 1.57 + (i % 3 - 1) * 0.5, body: { look: (COLD ? 'w' : 'c') + (i * 5 + 3) % 12, pose: (COLD ? ['cold', 'phone', 'talk', 'hug', 'pockets'] : ['phone', 'talk', 'pockets', 'stand', 'crossed'])[i % 5], s: i * 7 + 3 } });
if (o) for (var k in o) people[people.length - 1][k] = o[k];   // a scene can seat them itself
}
function civ(list, y0, grp) { if (T.h > 1) if (T.h < 6) return; list.forEach(function (q, k) { people.push({ id: 'civ', grp: grp, name: '', x: q[0], z: q[1], y0: y0 || 0, face: q[2], hh: 1.7, body: { look: (COLD ? 'w' : 'c') + q[3], pose: q[4], s: q[3] * 3 + k, y: { cold: COLD, cup: q[5] || 'none' } } }); }); }
var BL = 7.8;   // a cross street's building line (its curbs sit at ±4.5)
function gtile(img, x0, z0, x1, z1, y, alongZ) {
if (alongZ) Q(img, [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0], { ground: true, both: true, u1: Math.min(img.width, Math.abs(z1 - z0) * TPM) });
else Q(img, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { ground: true, both: true, u1: Math.min(img.width, Math.abs(x1 - x0) * TPM) });
}
function tv(img, a, b) { return img.vars ? img.vars[Math.abs(Math.round(a * 7 + b * 13)) % img.vars.length] : img; }
function stripX(img, x0, x1, z0, z1, y) { for (var a = x0; a < x1 - 0.01; a += 6) gtile(tv(img, a, z0), a, z0, Math.min(x1, a + 6), z1, y, false); }
function stripZ(img, x0, x1, z0, z1, y) { for (var a = z0; a < z1 - 0.01; a += 6) gtile(tv(img, x0, a), x0, a, x1, Math.min(z1, a + 6), y, true); }
function curbX(x0, x1, z, faceN) {
for (var a = x0; a < x1 - 0.01; a += 6) {
var b2 = Math.min(x1, a + 6), uw = (b2 - a) / 6 * tCurb.width;
if (faceN) Q(tCurb, [a, 0, z], [b2, 0, z], [b2, CURB, z], [a, CURB, z], { u1: uw }); else Q(tCurb, [b2, 0, z], [a, 0, z], [a, CURB, z], [b2, CURB, z], { u1: uw });
}
}
function curbZ(z0, z1, x, faceE) {
for (var a = z0; a < z1 - 0.01; a += 6) {
var b2 = Math.min(z1, a + 6), uw = (b2 - a) / 6 * tCurb.width;
if (faceE) Q(tCurb, [x, 0, b2], [x, 0, a], [x, CURB, a], [x, CURB, b2], { u1: uw }); else Q(tCurb, [x, 0, a], [x, 0, b2], [x, CURB, b2], [x, CURB, a], { u1: uw });
}
}
function zebra(xa, xb, za, zb, alongZ, seed) {
var r = rng(Math.abs(Math.round(seed * 97)) + 5), PAINTS = SNOW ? ['#b8b7b0', '#c4c3bc', '#aeada6'] : ['#d8d7cf', '#cfcec6', '#e0dfd8', '#c6c5bd'];
if (alongZ) { for (var z = za; z < zb - 0.4; z += 0.9) { if (r() < (SNOW ? 0.3 : 0.08)) continue; var j = (r() - 0.5) * 0.12; flat(pick(r, PAINTS), [[xa + j, 0.025, z + 0.45], [xb + j, 0.025, z + 0.45], [xb + j, 0.025, z], [xa + j, 0.025, z]], { both: true }); } }
else { for (var x = xa; x < xb - 0.4; x += 0.9) { if (r() < (SNOW ? 0.3 : 0.08)) continue; var j2 = (r() - 0.5) * 0.12; flat(pick(r, PAINTS), [[x, 0.025, zb + j2], [x + 0.45, 0.025, zb + j2], [x + 0.45, 0.025, za + j2], [x, 0.025, za + j2]], { both: true }); } }
}
function mainStreet(x0, x1, xs, names, o) {
o = o || {}; function open3(x) { return o.bare ? (x > o.bare[0] ? x < o.bare[1] : false) : false; }
stripX(tRoad, x0, x1, SC, NC, 0);
var cur = x0;
xs.concat([{ x: x1 + 4.5 + 1e-3, last: true }]).forEach(function (c) {
var a = c.last ? x1 : c.x - 4.5;
stripX(tSide, cur, a, SF, SC, CURB); stripX(tSide, cur, a, NC, NF, CURB);
curbX(cur, a, SC, true); curbX(cur, a, NC, false);
if (!c.last) {
gtile(tXroad, c.x - 4.5, SF, c.x + 4.5, SC, 0.01, false); gtile(tXroad, c.x - 4.5, NC, c.x + 4.5, NF, 0.01, false);
zebra(c.x - 7.2, c.x - 4.3, SC + 0.2, NC - 0.2, true, c.x * 3 + 1); zebra(c.x + 4.3, c.x + 7.2, SC + 0.2, NC - 0.2, true, c.x * 3 + 2);
zebra(c.x - 4.3, c.x + 4.3, SF + 0.3, SC - 0.3, false, c.x * 3 + 3); zebra(c.x - 4.3, c.x + 4.3, NC + 0.3, NF - 0.3, false, c.x * 3 + 4);
for (var z = SF; z > -70; z -= 8) gtile(tXroad, c.x - 4.5, z - 8, c.x + 4.5, z, 0, false);
for (var z2 = NF; z2 < 78; z2 += 8) gtile(tXroad, c.x - 4.5, z2, c.x + 4.5, z2 + 8, 0, false);
stripZ(tSide, c.x - BL, c.x - 4.5, -70, SF, CURB); stripZ(tSide, c.x + 4.5, c.x + BL, -70, SF, CURB);
stripZ(tSide, c.x - BL, c.x - 4.5, NF, 78, CURB); stripZ(tSide, c.x + 4.5, c.x + BL, NF, 78, CURB);
stripX(tSide, c.x - BL, c.x - 4.5, SF, SC, CURB); stripX(tSide, c.x + 4.5, c.x + BL, SF, SC, CURB);
stripX(tSide, c.x - BL, c.x - 4.5, NC, NF, CURB); stripX(tSide, c.x + 4.5, c.x + BL, NC, NF, CURB);
curbZ(-70, SF, c.x - 4.5, true); curbZ(-70, SF, c.x + 4.5, false); curbZ(NF, 78, c.x - 4.5, true); curbZ(NF, 78, c.x + 4.5, false);
if (c.n) {
sprite(signTex(c.n, c.addr), c.x - 5.0, CURB, SC - 0.5, 1.2, 3.0, {});
sprite(signTex(names || '18th st', ''), c.x + 5.0, CURB, NC + 0.5, 1.2, 3.0, {});
}
cur = c.x + 4.5;
}
});
for (var lx2 = x0 + 6; lx2 < x1; lx2 += 26) {
if (!nearCross(lx2, xs)) { sprite(lampT, lx2, CURB, SC - 0.4, 2.2, 7.6, {}); if (LIGHTS) glow(lx2 - 0.9, 7.4, SC + 0.4, NIGHT ? 3.2 : 2.4, '255,236,190', NIGHT ? 0.5 : 0.35); }
if (!nearCross(lx2 + 13, xs)) { sprite(lampT, lx2 + 13, CURB, NC + 0.4, 2.2, 7.6, {}); if (LIGHTS) glow(lx2 + 12.1, 7.4, NC - 0.4, NIGHT ? 3.2 : 2.4, '255,236,190', NIGHT ? 0.5 : 0.35); }
}
for (var tx = x0 + 3; tx < x1; tx += 11 + (Math.abs(tx) * 7) % 5) {
if (nearCross(tx, xs)) continue;
if (SC0 > -1) { if (tx > SC0) continue; }
if (!open3(tx)) sprite(TREES[Math.floor(Math.abs(tx)) % 3], tx, CURB, SC - 0.9, 5, 7.5, {});
if (!nearCross(tx + 5, xs)) sprite(TREES[Math.floor(Math.abs(tx) + 1) % 3], tx + 5, CURB, NC + 0.9, 5, 7.5, {});
}
if (SNOW) {
R = rng(5);
for (var sx = x0; sx < x1; sx += 4.5 + R() * 4) {
if (nearCross(sx, xs)) continue;
var sw = 1.0 + R() * 2.4;
for (var lu = 0; lu < 3; lu++) { var lx3 = sx + lu * sw / 3, lh = 0.1 + R() * 0.38, lw = sw / 3 + 0.2; boxF(lx3, lx3 + lw, 0, lh, SC + 0.02 + R() * 0.1, SC + 0.35 + R() * 0.35, pick(R, ['#b9b6ae', '#c8c9c6', '#a9a59c', '#d4d6d6']), null, 0.84); }
if (R() < 0.6) { for (var lu2 = 0; lu2 < 2; lu2++) { var lx4 = sx + 1 + lu2 * sw / 2, lh2 = 0.08 + R() * 0.3; boxF(lx4, lx4 + sw / 2 + 0.2, 0, lh2, NC - 0.6 + R() * 0.15, NC - 0.04, pick(R, ['#bcb9b2', '#cfd1d0', '#aca89f']), null, 0.84); } }
}
}
R = rng(31);
for (var cxp = x0; cxp < x1; cxp += 5.6 + R() * 4) {
if (nearCross(cxp - 3, xs)) continue; if (nearCross(cxp + 3, xs)) continue;
if (R() < 0.25) continue;
var car = []; carBoxes(cxp, NC - 1.05, pick(R, CARC), car, 4.2 + R() * 0.5, -1, 0);
PARKED.push({ x: cxp, faces: car });
}
}
var SC0 = -1;
function nearCross(x, xs) { for (var i = 0; i < xs.length; i++) { if (Math.abs(x - xs[i].x) < BL + 0.5) return true; } return false; }
function papel(x, z0, z1, y, k) {
var cols = ['#e84393', '#f1c40f', '#27ae60', '#3498db', '#e67e22', '#9b59b6'];
for (var i = 0; i < 18; i++) { var z = z0 + i * (z1 - z0) / 17, sag = Math.sin(i / 17 * Math.PI) * 0.9; PP.push({ x: x, y: y - sag, z: z, col: hx(cols[(i + k) % cols.length]), ph: i * 0.7 + k }); }
}
var CARC = ['#9aa3ab', '#2b2f36', '#7a1f24', '#e9e9e4', '#3b5998', '#5a5f3a', '#b8b8b0', '#1d3c5a', '#6b6f75'];
var CANDY = ['#b0122b', '#5b1a8f', '#0f7a78', '#c7951c', '#1e3fae', '#d63f8c', '#2a8a3a'];
function carBoxes(x, z, col, list, len, dirX, kind) {
var l = len || 4.4, w2 = 0.9, cb = dirX > 0 ? -0.2 : 0.2;
boxF(x - l / 2 + 0.2, x + l / 2 - 0.2, 0.08, 0.35, z - w2 + 0.1, z + w2 - 0.1, '#151515', list);
boxF(x - l / 2, x + l / 2, 0.35, 0.95, z - w2, z + w2, col, list);
boxF(x - l * 0.27 + cb, x + l * 0.22 + cb, 0.95, 1.45, z - w2 + 0.12, z + w2 - 0.12, '#2a3340', list, 0.6);
flat(sh(col, 1.05), [[x - l * 0.27 + cb, 1.46, z + w2 - 0.12], [x + l * 0.22 + cb, 1.46, z + w2 - 0.12], [x + l * 0.22 + cb, 1.46, z - w2 + 0.12], [x - l * 0.27 + cb, 1.46, z - w2 + 0.12]], { list: list });
}
function lowrider(m, list) {
var l = 5.6, w2 = 0.95, x = m.x, z = m.z, col = m.col;
var body = [];
boxF(x - l / 2, x + l / 2, 0.3, 0.82, z - w2, z + w2, col, body);
boxF(x - l / 2 + 0.05, x + l / 2 - 0.05, 0.82, 0.86, z - w2 + 0.05, z + w2 - 0.05, sh(col, 1.25), body);
flat('#3a2a22', [[x - 1.6, 0.87, z + w2 - 0.12], [x + 0.9, 0.87, z + w2 - 0.12], [x + 0.9, 0.87, z - w2 + 0.12], [x - 1.6, 0.87, z - w2 + 0.12]], { list: body });
boxF(x + 0.75 * m.dir, x + 0.8 * m.dir + 0.06, 0.86, 1.22, z - w2 + 0.15, z + w2 - 0.15, '#9fb4c4', body, 1);
for (var p = 0; p < m.riders.length; p++) {
var rd = m.riders[p], rx = x + rd[0] * m.dir, rz = z + rd[1];
boxF(rx - 0.22, rx + 0.22, 0.86, 1.3, rz - 0.22, rz + 0.22, rd[2], body, 0.9);
boxF(rx - 0.13, rx + 0.13, 1.3, 1.58, rz - 0.13, rz + 0.13, rd[3], body, 0.9);
boxF(rx - 0.14, rx + 0.14, 1.52, 1.62, rz - 0.14, rz + 0.14, rd[4], body, 0.9);
}
var t = clock * 6 + m.ph, hop = m.hop ? Math.max(0, Math.sin(t)) : 0;
var front = hop * 0.55, rear = m.hop ? Math.max(0, Math.sin(t + 1.9)) * 0.3 : 0;
body.forEach(function (f) { f.p = f.p.map(function (v) { var k = (v[0] - x) / l * m.dir + 0.5; return [v[0], v[1] + rear + (front - rear) * k, v[2]]; }); f.c = [f.c[0], f.c[1] + (front + rear) / 2, f.c[2]]; list.push(f); });
[-1, 1].forEach(function (s) { [-1, 1].forEach(function (e) {
var wx2 = x + e * (l / 2 - 0.9), wz = z + s * (w2 - 0.02);
boxF(wx2 - 0.32, wx2 + 0.32, 0, 0.5, wz - 0.12, wz + 0.12, '#101010', list);
boxF(wx2 - 0.18, wx2 + 0.18, 0.08, 0.42, wz - 0.13 + s * 0.01, wz + 0.13 + s * 0.01, '#d9d4c3', list, 1);
}); });
}
var MOV = [], nextCar = 1, nextBus = 30;
var busSide = tex(12, 3.2, function (x, w, h, lights) {
F(x, '#eef0f2', 0, 0, w, h); F(x, '#1b2a3a', 4, 6, w - 8, 14); for (var p = 4; p < w - 8; p += 16) F(x, '#c9ced4', p, 6, 1, 14);
F(x, '#c8102e', 0, h - 12, w, 3); F(x, '#0c4fa3', 0, h - 9, w, 3); F(x, '#222', 14, h - 6, 14, 6); F(x, '#222', w - 28, h - 6, 14, 6);
lights.push(function (x) { F(x, '#f6e9b8', 4, 6, w - 8, 14); for (var p = 4; p < w - 8; p += 16) F(x, '#c9ced4', p, 6, 1, 14); });
});
function spawn(kind, dir) {
var lane = dir > 0 ? 6.4 : 1.8, r = Math.random;
var m = { kind: kind, dir: dir, x: dir > 0 ? SCN.x0 - 10 : SCN.x1 + 10, z: lane, v: kind.indexOf('bus') > -1 ? 7 : (kind.indexOf('low') > -1 ? 4.2 : 9 + r() * 4), col: pick(r, kind.indexOf('low') > -1 ? CANDY : CARC), len: kind.indexOf('bus') > -1 ? 12 : 4.3, ph: r() * 6, hop: r() < 0.75 };
if (kind.indexOf('low') > -1) {
m.riders = [];
var n = 1 + Math.floor(r() * 3), seats = [[0.2, 0.45], [0.2, -0.45], [-1.1, 0.4]];
for (var i = 0; i < n; i++) { var lk = randomLook(Math.floor(r() * 999)); m.riders.push([seats[i][0], seats[i][1] * (dir > 0 ? 1 : -1), lk.top, lk.skin, r() < 0.5 ? lk.hair : '#151515']); }
}
MOV.push(m);
}
var PSX = null;
function PSE() { if (!PSX) PSX = window.__vicPS1.make(W, H); return PSX; }
function lookOf(b2) { var B2 = window.__vicBodies; var n = String(b2.look); return B2.LOOKS[n] || (n.charAt(0).indexOf('w') < 0 ? B2.CROWD[n.replace('c', '')] : B2.COATS[n.slice(1)]); }
function pose(pp, lights, amb, y0, far) {
var b2 = pp.body, lk = lookOf(b2);
if (!pp.mesh) pp.mesh = PSE().mesh();
pp.mesh.clear(); b2.y = b2.y || {}; b2.y.far = far; if (pp.id.indexOf('andrea') > -1) b2.y.lit = !!BAG.flags.lent;
window.__vicBodies.build(pp.mesh, lk, b2.pose, clock, b2.s || 0, b2.y);
if (b2.cart) window.__vicBodies.cart(pp.mesh, b2.cart.indexOf('cold') > -1);
pp.mesh.place(0, pp.x, y0, pp.z, pp.face, 1);
pp.ember = pp.mesh.tip > -1 ? pp.mesh.at(pp.mesh.tip) : null;
pp.mesh.shade(0, [pp.x, y0 + (b2.y.seat ? b2.y.seat + 0.55 : 1.3), pp.z], lights, amb);
pp.at = clock; pp.mesh.clear1 = pp.mesh.m.some(function (mt) { return mt.mode > 0; });
}
function seen(E, tp, bt, d) {
var n = 0, k, i, x, y; for (k = 0; k < 5; k++) for (i = -1; i < 2; i++) { x = tp[0] + i * 0.07 / d * FOC; y = tp[1] + (bt[1] - tp[1]) * (0.1 + k * 0.2); if (x < 0 || y < 0 || x > W - 1 || y > H - 1) continue; if (Math.abs(E.depth(x, y) - d) < 0.55) n++; }
return n > 3;
}
function busyWith(id) { if (talking) return talking.id.indexOf(id) > -1; if (pending) if (pending.then) return pending.then.id.indexOf(id) > -1; return false; }
function closeUp() {
var s = shots[shotI], c = s.cam; if (talking) { var tp = people.filter(function (p) { return p.body ? (p.name ? Object.is(p.id, talking.id) : false) : false; })[0]; if (tp) return Math.hypot(tp.x - c.x, tp.z - c.z); }
return s.then ? 1.2 : 0;
}
function inFront(pp, a, off, near, c, key) {
if (near ? (!pp.walks || pp.id.indexOf('chandler') > -1) : true) { pp.pass = null; return false; }
var jump = pp.pass ? Math.hypot(pp.x - pp.pass.x, pp.z - pp.pass.z) > 2 : false;   // back at the start of their walk: ask again
if (pp.pass) { pp.pass.x = pp.x; pp.pass.z = pp.z; if (Object.is(pp.pass.k, key)) if (!off) if (!jump) return pp.pass.no; }
var n = 0, x = pp.x, z = pp.z, no = false, vx = Math.cos(pp.face || 0) * 0.5, vz = Math.sin(pp.face || 0) * 0.5, ux = Math.cos(c.yaw), uz = Math.sin(c.yaw), lim = near + 2.6;
for (n = -1; n < 130; n++) { var dx = x + vx * n - c.x, dz = z + vz * n - c.z, d = dx * ux + dz * uz, w = Math.abs(dz * ux - dx * uz); if (d > -0.3) if (d < lim) if (w < 0.7 + Math.max(0, d) * HW / c.foc) { no = true; break; } }
pp.pass = { k: key, no: no, x: pp.x, z: pp.z }; return no;
}
function framePS() {
var ps = SCN.built.info.ps, E = PSE(), c = { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, foc: shots[shotI].cam.foc || FOC };
var key = [c.x, c.y, c.z, c.yaw, c.pitch, c.foc].join();
if (!ps.dyn) ps.dyn = E.mesh();
var OUTD = !!ps.outdoor, foc0 = FOC, under = null; if (OUTD) E.fog(1e6, 1e7); else if (ps.fog) E.fog(ps.fog[0], ps.fog[1]); else E.fog(7, 26);
FOC = c.foc;
function still() { E.background(ps.mesh, c, OUTD ? skyPixels() : null); if (OUTD) { if (WET) E.wet([ps.roadY, 0], RAIN ? 1 : 0.8, ps.soak); E.air(FOG, FN * 0.8 * (ps.far || 1), FFAR * (ps.far || 1), AIRK, true); } }
if (!(ps.key ? !(ps.key.indexOf(key) < 0) : false)) {
if (ps.idle ? shots[shotI].room : false) { if (!ps.mem) ps.mem = {}; if (ps.mem[key]) E.use(ps.mem[key]); else { still(); ps.mem[key] = E.keep(); } } else { ps.mem = null; still(); }
ps.key = key;
} else if (ps.mem) if (ps.idle()) if (!(ps.warm > 11)) { ps.warm = (ps.warm || 0) + 1; var c1 = cam.y, c2 = cam.pitch, c3 = cam.z, kk; ps.eye(ps.warm / 12, cam); c = { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, foc: c.foc }; kk = [c.x, c.y, c.z, c.yaw, c.pitch, c.foc].join(); if (!ps.mem[kk]) { still(); ps.mem[kk] = E.keep(); } cam.y = c1; cam.pitch = c2; cam.z = c3; c = { x: cam.x, y: c1, z: c3, yaw: cam.yaw, pitch: c2, foc: c.foc }; E.use(ps.mem[key]); }   // the next heights, one a frame, while nobody is pulling
if (!ps.mem) ps.warm = 0;
E.look(c); E.begin();
ps.dyn.clear();
if (ps.extra) { ps.extra(ps.dyn, clock); ps.dyn.shade(0, [c.x, c.y, c.z], [], ps.amb); }
if (ps.mover) { under = ps.clear(); MOV.forEach(function (m) { ps.mover(ps.dyn, m, m.x, m.z + ps.dz, clock); }); }
if (ps.run) { if (!(ps.t0 > -1)) ps.t0 = clock; ps.run(ps.dyn, clock - ps.t0, under, c); }   // the train, people passing by, the cat
E.draw(ps.dyn); if (under) E.drawClear(under);
var CU = closeUp(), CK = key + (talking ? talking.id : ''), due = [], drawn = [], SEE = ps.mirror ? (ps.mirror.plan ? (ps.mirror.key.indexOf(key) < 0 ? false : ps.mirror.plan.q.length > 900) : false) : false;   // people behind the camera still move if a mirror shows them
people.forEach(function (pp, i) {
if (pp.thing) { thingHit(ps, E, pp, i, c); return; }
if (!pp.body) return;
if (pp.away) return;   // a passerby who has gone by
if (ps.hides) if (ps.hides(pp)) return;   // in another room
var a = E.project([pp.x, (pp.y0 || 0) + 1.1, pp.z]), off = a[2] < -0.4; if (a[2] > 0.8) if (Math.abs(a[0] - HW) > HW + 0.8 / a[2] * c.foc) off = true;
if (inFront(pp, a, off, CU, c, CK)) return;
if (off) if (!SEE) return;
var far = a[2] > 9 ? 2 : (a[2] > (HEAVY ? 3 : 5.5) ? 1 : (off ? 1 : 0)); if (pp.mesh ? clock < pp.at : true) pose(pp, lampsOf(ps, pp), ps.amb, pp.y0 || 0, far); else if (clock - pp.at > (far ? (pp.walks ? 0.066 : (far > 1 ? 0.22 : 0.15)) : 0.066)) due.push([clock - pp.at - (far ? 0.12 : 0), pp, far]);
if (off) return;
E.draw(pp.mesh); if (pp.mesh.clear1) drawn.push(pp);
if (!pp.name) { if (a[2] < 30) if (canTalk(pp)) { var tq = E.project([pp.x, (pp.y0 || 0) + (pp.body.y.seat ? pp.body.y.seat + 0.92 : 1.76), pp.z]); if (seen(E, tq, a, a[2])) VIS.push([pp, tq[0], tq[1], a[2]]); } return; }
if (ps.touch) if (!ps.touch(pp)) return;
var b0 = pp.y0 || 0;
var lk = lookOf(pp.body), st = pp.body.y.seat, tp = E.project([pp.x, b0 + (st ? st + 0.92 : lk.height * (pp.dj ? 0.93 : 1) + 0.04), pp.z]), bt = E.project([pp.x, b0 + (st ? st * 0.7 : 0.02), pp.z]);
if (tp[2] < NEAR) return;
if (!seen(E, tp, bt, a[2])) return;   // behind a post or a wall: no marker over nobody
var hw = Math.max(TOUCH ? 12 : 8, 0.3 / tp[2] * c.foc);
HITS.push({ id: pp.id + '#' + i, x0: tp[0] - hw, x1: tp[0] + hw, y0: tp[1], y1: Math.min(H, bt[1]), px: tp[0], py: tp[1], d: tp[2] });
});
drawn.forEach(function (pp) { E.drawClear(pp.mesh); });   // glass in people's hands, after everyone is there
HITS.sort(function (a, b2) { return b2.d - a.d; });
due.sort(function (a, b2) { return b2[0] - a[0]; }); due.slice(0, due.length > 12 ? (slow < 14 ? 6 : 4) : 3).forEach(function (q) { pose(q[1], lampsOf(ps, q[1]), ps.amb, q[1].y0 || 0, q[2]); });   // ready for the next frame
if (OUTD) E.air(FOG, FN * 0.8 * (ps.far || 1), FFAR * (ps.far || 1), AIRK);
if (ps.mirror) mirrorPass(ps, E, c, key);
if (ps.glass) E.drawClear(ps.glass); if (ps.over) E.drawClear(ps.over);
if (ps.mover) if (LIGHTS) MOV.forEach(function (m) { var hx = m.x + m.dir * m.len / 2, hz = m.z + ps.dz, bus = m.kind.indexOf('bus') > -1 ? 0.95 : 0.62; [bus, -bus].forEach(function (o) { E.glow(hx + m.dir * 0.12, ps.roadY + 0.7, hz + o, 0.75, [255, 240, 205], 0.75); E.glow(m.x - m.dir * m.len / 2, ps.roadY + 0.75, hz + o, 0.4, [255, 50, 34], 0.5); }); });
if (ps.wash) ps.wash(clock, E.glow);
ps.glows.forEach(function (q) { E.glow(q[0], q[1], q[2], q[3], q[4], q[5]); });
var kindle = clock - crossT < 8 ? 1 - (clock - crossT) / 8 : 0;   // the shrine's candles rise for a moment after you cross yourself
ps.flicker.forEach(function (f) { E.glow(f.p[0], f.p[1], f.p[2], f.r + (f.vela ? kindle * 0.4 : 0), f.c, (f.a + (f.vela ? kindle * 0.4 : 0)) * (0.8 + 0.2 * Math.sin(clock * f.v + f.s) * Math.sin(clock * f.v * 0.37 + f.s * 2))); });
if (OUTD) if (WET) {
var lay = function (x, y, z, r, col, a, gy) { var h = y - gy; if (h < 0.2 || h > 9) return; var k = h / (h + c.y - gy), px3 = x + (c.x - x) * k, pz3 = z + (c.z - z) * k, dx3 = (c.x - x) * 0.07, dz3 = (c.z - z) * 0.07; [-1, 0, 1].forEach(function (n) { E.glow(px3 + dx3 * n, gy + 0.05, pz3 + dz3 * n, r * (n ? 0.55 : 0.75), col, a * (n ? 0.32 : 0.45)); }); };
ps.glows.forEach(function (q) { if (q[3] > 0.25) lay(q[0], q[1], q[2], Math.min(1, q[3]), q[4], q[5], q[2] > 3 ? ps.roadY : 0); });
if (ps.mover) if (LIGHTS) MOV.forEach(function (m) { [0.6, -0.6].forEach(function (o) { lay(m.x + m.dir * m.len / 2, ps.roadY + 0.7, m.z + ps.dz + o, 0.7, [255, 240, 205], 0.7, ps.roadY); lay(m.x - m.dir * m.len / 2, ps.roadY + 0.75, m.z + ps.dz + o, 0.45, [255, 50, 34], 0.6, ps.roadY); }); });
}
E.end(g);
if (OUTD) { if (FALLS) snowfall(E, ps.dry); if (RAIN) rainfall(E, ps.dry, ps.roadY); }
FOC = foc0;
}
function thingHit(ps, E, pp, i, c) {
if (ps.hides(pp)) return; if (shots[shotI].who ? !shots[shotI].who.some(function (q) { return !pp.id.indexOf(q); }) : true) return; if (!pp.name) return;
var a = E.project([pp.x, (pp.y0 || 0) + pp.hh, pp.z]), b = E.project([pp.x, pp.y0 || 0, pp.z]); if (a[2] < 0.5) return;
var hw = pp.hw / a[2] * c.foc; HITS.push({ id: pp.id + '#' + i, x0: a[0] - hw, x1: a[0] + hw, y0: a[1], y1: Math.min(H, b[1]), px: a[0], py: a[1], d: a[2] });
}
var PSM = null;
function mirrorPass(ps, E, c, key) {
var o = ps.mirror; if (!(o.ax ? c.z < o.z : c.x < o.x)) return;
if (!PSM) PSM = window.__vicPS1.make(W, H);
if (!(o.key ? !(o.key.indexOf(key) < 0) : false)) { o.plan = E.plan(o, c); o.key = key; o.fresh = true; }
var pl = o.plan; if (pl.q.length < 12) return;
PSM.fog(7, 26); PSM.only(pl.box, (o.ax ? o.z : o.x) - 0.02, o.ax);
if (o.fresh) { PSM.background(ps.mesh, pl.cam); o.fresh = false; }
PSM.look(pl.cam); PSM.begin();
if ((o.ax ? o.z - c.z : o.x - c.x) < 8) people.forEach(function (pp) {
if (!pp.mesh) return; if (ps.hides) if (ps.hides(pp)) return; var a = PSM.project([pp.x, 1.1, pp.z]); if (a[2] < 0.3) return;
var r = 0.9 / a[2] * c.foc; if (a[0] + r < pl.box[0] || a[0] - r > pl.box[2]) return; PSM.draw(pp.mesh);
});
if (ps.glass) PSM.drawClear(ps.glass);
ps.glows.forEach(function (q) { if (o.ax ? q[2] < o.z : q[0] < o.x) PSM.glow(q[0], q[1], q[2], q[3], q[4], q[5]); });
E.paste(pl, PSM.pix); E.look(c);
}
function lampsOf(ps, pp) { return pp.lamps ? (pp.only ? pp.lamps : ps.lights.concat(pp.lamps)) : ps.lights; }
function skyPixels() { sky(); return new Uint32Array(g.getImageData(0, 0, W, H).data.buffer); }
var SCENES = {}, FOOT = [];
function scene(id, title, build) { SCENES[id] = { id: id, title: title, build: build }; }
function footBox(x0, x1, z0, z1) { FOOT.push({ ax: x0, az: z0, ux: 1, uz: 0, len: x1 - x0, nx: 0, nz: -1, d: z1 - z0 }); }
function seg(ax, az, bx, bz) { var len = Math.hypot(bx - ax, bz - az); return { ax: ax, az: az, ux: (bx - ax) / len, uz: (bz - az) / len, nx: -(bz - az) / len, nz: (bx - ax) / len, len: len }; }
function P(s, u, o) { return [s.ax + s.ux * u + s.nx * o, s.az + s.uz * u + s.nz * o]; }
function slab(s, u0, u1, o0, o1, y0, y1, col, o) {
o = o || {};
var A0 = P(s, u0, o0), B0 = P(s, u1, o0), A1 = P(s, u0, o1), B1 = P(s, u1, o1);
var top = SNOW ? (o.noSnow ? sh(col, 1.12) : '#e6eaee') : sh(col, 1.12);
flat(col, [[A1[0], y0, A1[1]], [B1[0], y0, B1[1]], [B1[0], y1, B1[1]], [A1[0], y1, A1[1]]], { lit: o.lit });
if (!o.noTop) flat(top, [[A1[0], y1, A1[1]], [B1[0], y1, B1[1]], [B0[0], y1, B0[1]], [A0[0], y1, A0[1]]]);
if (y0 > 0.3) flat(sh(col, 0.6), [[A0[0], y0, A0[1]], [B0[0], y0, B0[1]], [B1[0], y0, B1[1]], [A1[0], y0, A1[1]]]);
flat(sh(col, 0.8), [[A0[0], y0, A0[1]], [A1[0], y0, A1[1]], [A1[0], y1, A1[1]], [A0[0], y1, A0[1]]]);
flat(sh(col, 0.8), [[B1[0], y0, B1[1]], [B0[0], y0, B0[1]], [B0[0], y1, B0[1]], [B1[0], y1, B1[1]]]);
}
function pane(s, u0, u1, o, y0, y1, col, lit) {
var A = P(s, u0, o), B = P(s, u1, o);
return flat(col, [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], { lit: lit });
}
function texPane(img, s, u0, u1, o, y0, y1, both) {
var A = P(s, u0, o), B = P(s, u1, o);
return Q(img, [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], { both: both });
}
var AWNT = {};
function awnTex(c1, c2) {
var k = c1 + c2;
if (!AWNT[k]) AWNT[k] = tex(4, 1.2, function (x, w, h) { for (var st = 0; st < w; st += 6) F(x, (st / 6) % 2 ? c1 : c2, st, 0, 6, h); F(x, 'rgba(0,0,0,0.18)', 0, h - 3, w, 3); if (SNOW) F(x, '#eef2f6', 0, 0, w, 2); });
return AWNT[k];
}
function awning(s, u0, u1, yTop, out, drop, c1, c2) {
var img = awnTex(c1, c2 || '#f2efe6');
var A0 = P(s, u0, 0.02), B0 = P(s, u1, 0.02), A1 = P(s, u0, out), B1 = P(s, u1, out), y1 = yTop - drop;
Q(img, [A1[0], y1, A1[1]], [B1[0], y1, B1[1]], [B0[0], yTop, B0[1]], [A0[0], yTop, A0[1]], { both: true });
Q(img, [A1[0], y1 - 0.28, A1[1]], [B1[0], y1 - 0.28, B1[1]], [B1[0], y1, B1[1]], [A1[0], y1, A1[1]], { both: true });
flat(sh(c1, 0.75), [[A0[0], yTop, A0[1]], [A1[0], y1, A1[1]], [A1[0], y1 - 0.28, A1[1]], [A0[0], y1 - 0.28, A0[1]]], { both: true });
flat(sh(c1, 0.75), [[B0[0], yTop, B0[1]], [B1[0], y1, B1[1]], [B1[0], y1 - 0.28, B1[1]], [B0[0], y1 - 0.28, B0[1]]], { both: true });
}
function bay3(s, uc, w, y0, y1, out, col, frame) {
var u0 = uc - w / 2, u1 = uc + w / 2;
slab(s, u0, u1, 0, out, y0, y1, col);
for (var i = 0; i < 3; i++) {
var a = u0 + 0.25 + i * (w - 0.5) / 3, b2 = a + (w - 0.5) / 3 - 0.25;
pane(s, a - 0.06, b2 + 0.06, out + 0.01, y0 + 0.32, y1 - 0.28, frame || '#e6dece');
pane(s, a, b2, out + 0.02, y0 + 0.4, y1 - 0.36, R() < (NIGHT ? 0.55 : 0) ? pick(R, WARM) : '#46596b', R() < (NIGHT ? 0.55 : 0));
}
}
var RAIL = mk(36, 12), rl = RAIL.getContext('2d');
F(rl, '#121212', 0, 0, 36, 1); F(rl, '#121212', 0, 11, 36, 1); for (var rb = 0; rb < 36; rb += 3) F(rl, '#121212', rb, 0, 1, 12);
var STAIR = mk(40, 40), sr = STAIR.getContext('2d');
sr.strokeStyle = '#121212'; sr.lineWidth = 2; sr.beginPath(); sr.moveTo(0, 40); sr.lineTo(40, 0); sr.moveTo(4, 40); sr.lineTo(40, 4); sr.stroke();
for (var tr = 0; tr < 10; tr++) F(sr, '#121212', tr * 4, 36 - tr * 4, 5, 1);
function fireEscape(s, uc, levels) {
for (var i = 0; i < levels.length; i++) {
var y = levels[i];
slab(s, uc - 1.7, uc + 1.7, 0, 1.0, y, y + 0.07, '#151515', { noSnow: false });
texPane(RAIL, s, uc - 1.7, uc + 1.7, 1.0, y + 0.07, y + 1.0, true);
var a0 = P(s, uc - 1.7, 0.1), a1 = P(s, uc - 1.7, 1.0);
Q(RAIL, [a0[0], y + 0.07, a0[1]], [a1[0], y + 0.07, a1[1]], [a1[0], y + 1.0, a1[1]], [a0[0], y + 1.0, a0[1]], { both: true, u1: 12 });
if (i > 0) {
var yl = levels[i - 1], s0 = P(s, uc - 1.2, 0.55), s1 = P(s, uc + 1.4, 0.55);
Q(STAIR, [s0[0], yl + 0.07, s0[1]], [s1[0], yl + 0.07, s1[1]], [s1[0], y + 0.07, s1[1]], [s0[0], y + 0.07, s0[1]], { both: true });
}
}
var l0 = P(s, uc + 1.2, 0.85);
Q(STAIR, [l0[0], levels[0] - 2.4, l0[1]], [l0[0] + 0.01, levels[0] - 2.4, l0[1] + 0.01], [l0[0] + 0.01, levels[0], l0[1] + 0.01], [l0[0], levels[0], l0[1]], { both: true });
}
function cornice3(s, h, col, out, tall) { slab(s, -0.12, s.len + 0.12, 0, out || 0.4, h - (tall || 0.55), h, col); }
function fillerDepth(s, o) {
cornice3(s, o.h, o.kind.indexOf('stone') > -1 ? '#9e9787' : o.trim, 0.38, 0.5);
var ground = o.shop ? 4.1 : 1.3, fh = 3.05, floors = Math.max(1, Math.floor((o.h - ground - 0.8) / fh));
if (o.bay) { for (var f = 0; f < floors; f++) { var y0 = ground + 0.55 + f * fh - 0.25; bay3(s, s.len / 2, Math.min(s.len - 0.8, 4.7), y0, y0 + 2.4, 0.65, o.kind.indexOf('stone') > -1 ? '#b7b0a0' : sh(o.base, 0.9), o.frame); } }
if (o.awning) awning(s, 0.25, s.len - 0.25, 3.35, 1.1, 0.5, o.awning, o.awning2);
if (!o.shop) { var du = o.doorLeft ? 0.5 : s.len - 1.6; slab(s, du - 0.3, du + 1.4, 0, 1.3, CURB, CURB + 0.4, '#9a958c'); slab(s, du - 0.2, du + 1.3, 0, 0.9, CURB + 0.4, CURB + 0.8, '#a9a49a'); slab(s, du - 0.1, du + 1.2, 0, 0.5, CURB + 0.8, CURB + 1.2, '#b2ada3'); }
}
fillRow = function (ax, az, bx, bz, seed, list) {
var len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, p = 0;
list = list || [];
while (len - p > 0.3) {
var w = 6.4 + ((seed * 37) % 41) / 10;
if (len - p - w < 5.5) w = len - p;
if (w > 13) w = (len - p) / 2;
var o = fillerOpts(seed++, w);
var x0 = ax + ux * p, z0 = az + uz * p, x1 = ax + ux * (p + w), z1 = az + uz * (p + w);
list.push(bld(x0, z0, x1, z1, o.h, facadeTex(o), { base: o.kind.indexOf('stone') > -1 ? '#b9b2a2' : o.base, mural: R() < 0.7 ? 1 + Math.floor(R() * 5) : 0 }));
R = rng(seed * 101 + 7);
fillerDepth(seg(x0, z0, x1, z1), o);
p += w;
}
return list;
};
scene('anti', 'anticonquista café · 952 w 18th st', function () {
civ([[8.5, 1.15, 0.2, 15, 'chat', 'paper'], [9.2, 1.4, 3.4, 23, 'linger']], 0, 'a');
var ps = window.__vicAnti({ E: PSE(), L: L, people: people, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('donpedro', 'carnitas don pedro · 1113 w 18th st', function () {
var ps = window.__vicPedro({ E: PSE(), L: L, people: people, vend: COLD ? 'tamalero' : 'paletero', civ: function (list) { civ(list, 0, 'a'); }, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('coyotes', 'coyotes · 1451 w 18th st', function () {
var ps = window.__vicCoyotes({ E: PSE(), L: L, people: people, civ: function (list) { civ(list, 0, 'a'); }, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('coyin', L('coyotes, adentro · 1451 w 18th st', 'inside coyotes · 1451 w 18th st'), function () {
var ps = window.__vicCoyotesIn({ E: PSE(), L: L, people: people, calm: CALM, env: { night: NIGHT, dusk: DUSK, gray: GRAY, late: T.h > 1 ? T.h < 6 : false, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('allport', '18th & allport · thalia hall, punch house, takumi, st. procopius', function () {
WINX = true; SPLIT = true; AWNT = {};
var TAN = '#c49a4c';
function whitewash(x, X, Y, W, H, seed) {
var r = rng(seed);
brick(x, X, Y, W, H, '#e9e7e1', 0.25);
for (var wp = 0; wp < W * H / 70; wp++) { var px = X + r() * W, py = Y + r() * H, pw = 2 + r() * 7, ph = 1 + r() * 3; F(x, pick(r, ['#b7aea2', '#a8988a', '#c9c3ba', '#9b8a7a', '#d6d2ca']), px, py, pw, ph); }
F(x, 'rgba(120,110,100,0.25)', X, Y + H - 4, W, 4);
}
function steel(x, X, Y, W, H, cols, rows, seed, kind) {
F(x, '#141515', X, Y, W, H);
var g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#5d6a74'); g.addColorStop(0.45, '#2c353d'); g.addColorStop(1, '#1b2127'); x.fillStyle = g; x.fillRect(X + 2, Y + 2, W - 4, H - 4);
var r2 = rng(seed); for (var rf = 0; rf < 3; rf++) F(x, 'rgba(160,175,185,0.18)', X + 3 + r2() * (W - 8), Y + 3, 2, H - 6);
var mull = function (x) { for (var c = 1; c < cols; c++) F(x, '#141515', X + Math.round(c * W / cols), Y, 1, H); for (var rr = 1; rr < rows; rr++) F(x, '#141515', X, Y + Math.round(rr * H / rows), W, 1); F(x, '#141515', X, Y + Math.round(H * 0.22), W, 2); };
mull(x);
if (kind) lights.push(function (x) { room(x, X + 2, Y + 2, W - 4, H - 4, seed, kind); mull(x); });
}
var lights = null;
var takAl = tex(10, 8.6, function (x, w, h, L) {
lights = L;
brick(x, 0, 0, w, h, TAN, 1.1);
F(x, sh(TAN, 0.85), 0, 0, w, 4); F(x, sh(TAN, 1.12), 0, 4, w, 1);
var gy = h - Math.round(4.3 * TPM);
for (var i = 0; i < 3; i++) steel(x, 8 + i * 36, 14, 26, Math.round(2.1 * TPM), 3, 3, 900 + i, i % 2 ? 'warm' : '');
F(x, sh(TAN, 0.8), 0, gy - 3, w, 3);
whitewash(x, 0, gy, w, h - gy, 910);
for (var bb = 0; bb < 3; bb++) steel(x, 6 + bb * 28, gy + 14, 26, h - gy - 16, 3, 4, 920 + bb, 'warm noblind');
F(x, '#141515', 92, gy + 14, 16, h - gy - 14); F(x, '#5a3a26', 94, gy + 16, 12, h - gy - 16); for (var dg = 96; dg < 106; dg += 2) F(x, '#4a2e1e', dg, gy + 17, 1, h - gy - 18); F(x, '#c9c3b0', 103, gy + 30, 1, 10);
for (var gl = 0; gl < 3; gl++) { var gx = 18 + gl * 28; F(x, '#1a1a1a', gx - 2, gy + 6, 5, 2); F(x, '#1a1a1a', gx, gy + 3, 1, 4); (function (gx) { L.push(function (x) { var gg = x.createRadialGradient(gx, gy + 9, 1, gx, gy + 9, 14); gg.addColorStop(0, 'rgba(255,232,190,0.85)'); gg.addColorStop(1, 'rgba(255,232,190,0)'); x.fillStyle = gg; x.fillRect(gx - 14, gy + 6, 28, 16); }); })(gx); }
txt(x, 'TAKUMI RAMEN', 50, gy + 9, '#1e1e1e', 5, 40, true);
lights.push(function (x) { txt(x, 'TAKUMI RAMEN', 50, gy + 9, '#111', 5, 40, true); });
});
var tak18 = tex(24, 8.6, function (x, w, h, L) {
lights = L;
brick(x, 0, 0, w, h, TAN, 1.1);
F(x, sh(TAN, 0.85), 0, 0, w, 4); F(x, sh(TAN, 1.12), 0, 4, w, 1);
var gy = h - Math.round(4.3 * TPM);
for (var i = 0; i < 8; i++) { var wx = 12 + i * 34 + (i > 3 ? 6 : 0); steel(x, wx, 16, 16, Math.round(1.9 * TPM), 2, 2, 940 + i, (i * 7) % 3 ? '' : 'warm'); F(x, sh(TAN, 0.72), wx - 2, 14, 20, 2); F(x, '#cfc6b2', wx - 2, 16 + Math.round(1.9 * TPM), 20, 2); }
F(x, sh(TAN, 0.8), 0, gy - 3, w, 3);
whitewash(x, 0, gy, w, h - gy, 950);
steel(x, w - 64, gy + 16, 26, 22, 3, 3, 960, 'cool noblind'); steel(x, w - 34, gy + 16, 26, 22, 3, 3, 961, 'cool noblind');
F(x, '#4a4f52', 70, gy + 22, 13, h - gy - 22); F(x, '#3a3f42', 72, gy + 24, 9, h - gy - 24);
steel(x, 26, gy + 18, 14, 16, 2, 2, 962, '');
L.push(function (x) { var sx = w - Math.round(1.6 * TPM), gg = x.createRadialGradient(sx, h - 26, 3, sx, h - 26, 40); gg.addColorStop(0, 'rgba(255,226,170,0.5)'); gg.addColorStop(1, 'rgba(255,226,170,0)'); x.fillStyle = gg; x.fillRect(sx - 40, h - 66, 80, 66); });
});
var rowSW = [bld(BL, SF, BL + 24, SF, 8.6, tak18, { base: TAN, leftTex: takAl, depth: 10 })];
var blackT = shopFront({ w: 7, h: 9, base: '#1e1e20', kind: 'paint', trim: '#111', sign: '', open: true, storeTrim: '#111' });
rowSW.push(bld(BL + 24, SF, BL + 31, SF, 9, blackT, { base: '#1e1e20' }));
finishRow(rowSW);
var tF = seg(BL, SF, BL + 24, SF), tS = seg(BL, SF - 10, BL, SF);
cornice3(tF, 8.6, sh(TAN, 0.8), 0.18, 0.35); cornice3(tS, 8.6, sh(TAN, 0.8), 0.18, 0.35);
boxF(BL - 0.05, BL + 2.6, 8.6, 9.3, SF - 2.6, SF + 0.05, sh(TAN, 0.92));
boxF(BL + 5.2, BL + 6.0, 8.6, 10.6, SF - 3.2, SF - 2.4, sh(TAN, 0.88));
cornice3(seg(BL + 24, SF, BL + 31, SF), 9, '#111', 0.3);
boxF(5.0, 5.3, CURB, CURB + 0.62, -6.75, -6.45, '#b3261e'); boxF(4.95, 5.35, CURB + 0.5, CURB + 0.58, -6.8, -6.4, '#9a1f18'); boxF(5.08, 5.22, CURB + 0.62, CURB + 0.72, -6.67, -6.53, '#b3261e');
boxF(4.47, 4.53, 0, CURB + 0.01, -10.5, -5.6, '#cdb03a'); boxF(4.47, 4.7, CURB, CURB + 0.012, -10.5, -5.6, '#d8bb45');
function xingSign(px, pz, face) {
boxF(px - 0.06, px + 0.06, CURB, 4.6, pz - 0.06, pz + 0.06, '#151515');
var c = Math.cos(face), sn = Math.sin(face), d = 0.08, pt = function (u, v) { return [px + c * u + sn * d, v, pz - sn * u + c * d]; };
flat('#c8d630', [pt(0, 3.75), pt(0.42, 3.33), pt(0, 2.91), pt(-0.42, 3.33)], { both: true });
flat('#101010', [pt(-0.05, 3.5), pt(0.05, 3.5), pt(0.07, 3.1), pt(-0.07, 3.1)], { both: true });
flat('#c8d630', [pt(-0.26, 2.82), pt(0.26, 2.82), pt(0.26, 2.5), pt(-0.26, 2.5)], { both: true });
flat('#101010', [pt(-0.12, 2.74), pt(0.14, 2.56), pt(0.1, 2.54), pt(-0.15, 2.7)], { both: true });
flat('#e8e2d0', [pt(-0.14, 4.85), pt(0.14, 4.85), pt(0.12, 4.55), pt(-0.12, 4.55)], { both: true, lit: true });
if (LIGHTS) glow(px, 4.72, pz, 1.6, '255,236,190', 0.4);
}
xingSign(12.0, -2.65, 0); xingSign(-5.1, 10.75, Math.PI / 2);
var green = tex(7, 5.8, function (x, w, h, lights) {
brick(x, 0, 0, w, h, '#1c1c1e', 0.35);
F(x, '#141416', 0, 0, w, 4);
[[6, 26], [w - 32, 26]].forEach(function (gb) { var gx = gb[0], gwd = gb[1], gy0 = h - Math.round(3.9 * TPM); F(x, '#9aa6ab', gx, gy0, gwd, Math.round(3.0 * TPM)); for (var by = gy0; by < gy0 + Math.round(3.0 * TPM); by += 3) F(x, '#c9d2d6', gx, by, gwd, 1); for (var bx = gx; bx < gx + gwd; bx += 3) F(x, '#7d898e', bx, gy0, 1, Math.round(3.0 * TPM)); F(x, '#121212', gx + 6, gy0 + 9, gwd - 12, 12); });
txt(x, 'Beer', 19, h - Math.round(3.9 * TPM) + 15, '#d9d9d9', 6, 12, false); txt(x, 'Cocktails', w - 19, h - Math.round(3.9 * TPM) + 15, '#d9d9d9', 5, 12, false);
F(x, '#0c0c0c', w / 2 - 8, h - Math.round(2.5 * TPM), 16, Math.round(2.5 * TPM));
txt(x, '1802', w / 2, h - Math.round(2.7 * TPM), '#d9d9d9', 4, 14, false);
F(x, '#0d0d0d', w / 2 - 18, 6, 36, 12);
x.save(); x.font = 'italic bold 8px Georgia,serif'; x.fillStyle = '#2fb36a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('The Green Room', w / 2, 12); x.restore();
lights.push(function (x) {
x.save(); x.font = 'italic bold 8px Georgia,serif'; x.fillStyle = '#7dffb0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('The Green Room', w / 2, 12); x.restore();
[[6, 26], [w - 32, 26]].forEach(function (gb) { var gy0 = h - Math.round(3.9 * TPM); F(x, 'rgba(255,200,120,0.45)', gb[0], gy0, gb[1], Math.round(3.0 * TPM)); F(x, '#141414', gb[0] + 6, gy0 + 9, gb[1] - 12, 12); });
txt(x, 'Beer', 19, h - Math.round(3.9 * TPM) + 15, '#7dffb0', 6, 12, false); txt(x, 'Cocktails', w - 19, h - Math.round(3.9 * TPM) + 15, '#7dffb0', 5, 12, false);
});
});
var rec = tex(7.5, 9.2, function (x, w, h, lights) {
brick(x, 0, 0, w, h, '#7b3b2a', 1);
for (var i = 0; i < 2; i++) win(x, 12 + i * 44, 12, 22, 26, { fr: '#141414', p: 0.5 }, lights);
var gy = h - Math.round(4.6 * TPM);
var ax = 44, aw = Math.round(3.6 * TPM), ah = Math.round(3.9 * TPM);
x.fillStyle = '#141414'; archPath(x, ax - 2, h - ah - 2, aw + 4, ah + 2); x.fill();
x.fillStyle = '#2e3a44'; archPath(x, ax, h - ah, aw, ah); x.fill();
txt(x, '606', ax + aw / 2, h - ah + 22, '#f4f4f4', 13, aw - 6, true); txt(x, 'RECORDS', ax + aw / 2, h - ah + 32, '#f4f4f4', 6, aw - 6, true);
F(x, '#141414', 8, gy + 8, 22, h - gy - 8); F(x, '#2e3a44', 11, gy + 14, 16, Math.round((h - gy) * 0.5));
F(x, '#0d0d0d', 6, gy, 26, 8); txt(x, '606 RECORDS', 19, gy + 4, '#f4f4f4', 4, 24, true);
lights.push(function (x) { room(x, ax, h - ah, aw, ah, 990, 'cool noblind', true); for (var rb = 0; rb < 3; rb++) F(x, '#2a2420', ax + 4 + rb * (aw - 8) / 3, h - 10, (aw - 8) / 3 - 2, 8); txt(x, '606', ax + aw / 2, h - ah + 22, '#ffffff', 13, aw - 6, true); txt(x, 'RECORDS', ax + aw / 2, h - ah + 32, '#ffffff', 6, aw - 6, true); txt(x, 'OPEN', ax + aw / 2, h - ah + 10, '#9fc8ff', 5, 20, true); });
});
var rowAW = [];
rowAW.push(bld(BL, SF - 24.5, BL, SF - 17, 9.2, rec, { base: '#7b3b2a' }));
rowAW.push(bld(BL, SF - 17, BL, SF - 10, 5.8, green, { base: '#1c1c1e' }));
finishRow(rowAW);
var sG = seg(BL, SF - 17, BL, SF - 10), sR = seg(BL, SF - 24.5, BL, SF - 17);
cornice3(sG, 5.8, '#121214', 0.25, 0.35);
awning(sG, 2.7, 4.3, 3.2, 0.8, 0.45, '#0d0d0d', '#151515');
slab(sG, 2.6, 4.4, 0, 0.9, CURB, CURB + 0.2, '#7d7a72'); slab(sG, 2.7, 4.3, 0, 0.5, CURB + 0.2, CURB + 0.4, '#8a877f');
if (LIGHTS) { var gp = P(sG, 3.5, 0.6); glow(gp[0], 5.0, gp[1], 2.0, '90,255,160', 0.35); }
cornice3(sR, 9.2, '#5e2c20', 0.35, 0.45);
slab(sR, 0.3, 2.7, 0, 0.15, 4.6, 5.2, '#0d0d0d');
var lp2 = P(sR, 4.9, 0.6); boxF(lp2[0] - 0.02, BL, 5.3, 5.45, lp2[1] - 0.05, lp2[1] + 0.05, '#141414');
if (LIGHTS) glow(lp2[0], 5.1, lp2[1], 1.4, '255,220,160', 0.4);
var BR = '#7a3a28', cx0 = -27, cx1 = -12.6;
var cfront = tex(cx1 - cx0, 21, function (x, w, h, lights) {
var g0 = Math.round(6.5 * TPM);
x.save(); x.beginPath(); x.moveTo(0, h); x.lineTo(0, g0); x.lineTo(w / 2, 0); x.lineTo(w, g0); x.lineTo(w, h); x.closePath(); x.clip();
brick(x, 0, 0, w, h, BR, 1); x.restore();
x.strokeStyle = '#d8cdb8'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, g0); x.lineTo(w / 2, 1); x.lineTo(w, g0); x.stroke();
if (SNOW) { x.strokeStyle = '#eef2f6'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, g0 - 2); x.lineTo(w / 2, -1); x.lineTo(w, g0 - 2); x.stroke(); }
for (var bd = 0; bd < 3; bd++) F(x, '#d2c6ae', 0, Math.round((8 + bd * 4.2) * TPM), w, 2);
var rx = w / 2, ry = Math.round(8.2 * TPM);
x.fillStyle = '#d8cdb8'; x.beginPath(); x.arc(rx, ry, 17, 0, 7); x.fill();
x.fillStyle = '#34406e'; x.beginPath(); x.arc(rx, ry, 15, 0, 7); x.fill();
for (var p = 0; p < 12; p++) { var a = p / 12 * Math.PI * 2; F(x, ['#c0392b', '#f1c40f', '#2e86c1', '#27ae60'][p % 4], rx + Math.cos(a) * 9 - 2, ry + Math.sin(a) * 9 - 2, 4, 4); }
F(x, '#d8cdb8', rx - 1, ry - 15, 2, 30); F(x, '#d8cdb8', rx - 15, ry - 1, 30, 2);
lights.push(function (x) { x.fillStyle = 'rgba(255,200,120,0.55)'; x.beginPath(); x.arc(rx, ry, 15, 0, 7); x.fill(); });
for (var d = 0; d < 3; d++) {
var dw = d % 2 ? 26 : 18, dh = d % 2 ? 44 : 32, dx = Math.round(w * (0.18 + d * 0.32) - dw / 2), dy = h - dh;
x.fillStyle = '#d8cdb8'; archPath(x, dx - 4, dy - 4, dw + 8, dh + 4); x.fill();
x.fillStyle = '#5a3420'; archPath(x, dx, dy, dw, dh); x.fill();
F(x, '#3a2016', dx + dw / 2, dy + dw / 2, 1, dh - dw / 2);
F(x, '#2a1a12', dx, dy + dw / 2, dw, 2);
}
for (var wn = 0; wn < 2; wn++) win(x, Math.round(w * (0.18 + wn * 0.64)) - 7, Math.round(11.5 * TPM) - 46, 14, 44, { arch: true, fr: '#d8cdb8', p: 0.8 }, lights);
});
wall(cfront, cx1, NF, cx0, NF, 0, 21);
var sCh = seg(cx1, NF, cx0, NF);
[0.3, 4.8, 9.6, 14.1].forEach(function (u) { slab(sCh, u - 0.25, u + 0.25, 0, 0.6, 0, 9.6, sh(BR, 0.92)); slab(sCh, u - 0.25, u + 0.25, 0, 0.35, 9.6, 11.2, sh(BR, 0.92)); });
slab(sCh, 1.2, 13.2, 0, 1.0, CURB, CURB + 0.18, '#b2ada3'); slab(sCh, 1.5, 12.9, 0, 0.55, CURB + 0.18, CURB + 0.36, '#bdb8ae');
var rowNE = [];
var church = { ax: cx1, az: NF, bx: cx0, bz: NF, h: 13, d: 30, nx: 0, nz: -1, base: BR, noLeft: true };
var nave = tex(30, 13, function (x, w, h, lights) {
brick(x, 0, 0, w, h, BR, 1);
F(x, '#d2c6ae', 0, 4, w, 2);
for (var i = 0; i < 6; i++) {
var cx = Math.round((i + 0.5) * w / 6);
x.fillStyle = '#d8cdb8'; archPath(x, cx - 9, 22, 18, 74); x.fill();
x.fillStyle = '#2c3550'; archPath(x, cx - 7, 24, 14, 70); x.fill();
(function (cx, i) { lights.push(function (x) { var cs = ['#c0392b', '#f1c40f', '#2e86c1', '#27ae60', '#8e44ad']; for (var gy = 0; gy < 9; gy++) { F(x, cs[(gy + i) % 5], cx - 7, 32 + gy * 7, 7, 7); F(x, cs[(gy + i + 2) % 5], cx, 32 + gy * 7, 7, 7); } }); })(cx, i);
}
F(x, 'rgba(0,0,0,0.15)', 0, 0, w, h);
});
wall(nave, -BL, NF + 34.7, -BL, NF + 4.7, 0, 13);
var sNave = seg(-BL, NF + 34.7, -BL, NF + 4.7);
for (var bt = 0; bt < 7; bt++) slab(sNave, bt * 5, bt * 5 + 0.5, 0, 0.5, 0, 10.5, sh(BR, 0.9));
cornice3(sNave, 13, '#6b3324', 0.3, 0.4);
flat('#3f3a3a', [[-BL, 13, NF + 4.7], [-BL, 13, NF + 34.7], [-17.4, 20, NF + 34.7], [-17.4, 20, NF + 4.7]], { both: true });
flat('#353030', [[-27, 13, NF + 34.7], [-27, 13, NF + 4.7], [-17.4, 20, NF + 4.7], [-17.4, 20, NF + 34.7]], { both: true });
rowNE.unshift(church); finishRow(rowNE);
footBox(-27, -BL, NF, NF + 34.7);
var tw0 = cx1, tw1 = -BL, tz0 = NF, tz1 = NF + 4.7, th = 25;
var towerT = tex(4.8, th, function (x, w, h, lights) {
brick(x, 0, 0, w, h, '#743626', 1);
for (var bnd = 0; bnd < 5; bnd++) F(x, '#d2c6ae', 0, Math.round((3 + bnd * 4.6) * TPM), w, 2);
x.fillStyle = '#1c1816'; archPath(x, w / 2 - 12, Math.round(3.6 * TPM), 10, 36); x.fill(); archPath(x, w / 2 + 2, Math.round(3.6 * TPM), 10, 36); x.fill();
x.fillStyle = '#e9e2cf'; x.beginPath(); x.arc(w / 2, Math.round(8.6 * TPM), 9, 0, 7); x.fill();
F(x, '#222', w / 2, Math.round(8.6 * TPM) - 7, 1, 7); F(x, '#222', w / 2, Math.round(8.6 * TPM), 5, 1);
lights.push(function (x) { x.fillStyle = '#fff4cf'; x.beginPath(); x.arc(w / 2, Math.round(8.6 * TPM), 9, 0, 7); x.fill(); F(x, '#222', w / 2, Math.round(8.6 * TPM) - 7, 1, 7); F(x, '#222', w / 2, Math.round(8.6 * TPM), 5, 1); });
win(x, w / 2 - 6, Math.round(14 * TPM), 12, 34, { arch: true, fr: '#d8cdb8', p: 0.4 }, lights);
x.fillStyle = '#d8cdb8'; archPath(x, w / 2 - 12, h - 44, 24, 44); x.fill(); x.fillStyle = '#5a3420'; archPath(x, w / 2 - 9, h - 41, 18, 41); x.fill();
});
var towerS = tex(4.7, th, function (x, w, h) { brick(x, 0, 0, w, h, '#743626', 1); for (var bnd = 0; bnd < 5; bnd++) F(x, '#d2c6ae', 0, Math.round((3 + bnd * 4.6) * TPM), w, 2); x.fillStyle = '#1c1816'; archPath(x, w / 2 - 12, Math.round(3.6 * TPM), 10, 36); x.fill(); archPath(x, w / 2 + 2, Math.round(3.6 * TPM), 10, 36); x.fill(); F(x, 'rgba(0,0,0,0.2)', 0, 0, w, h); });
wall(towerT, tw1, tz0, tw0, tz0, 0, th);
wall(towerS, tw1, tz1, tw1, tz0, 0, th);
wall(towerS, tw0, tz0, tw0, tz1, 0, th);
var sT = seg(tw1, tz0, tw0, tz0), sTs = seg(tw1, tz1, tw1, tz0);
[0, 4.8].forEach(function (u) { slab(sT, u - 0.3, u + 0.3, 0, 0.5, 0, 22, '#6e3223'); });
cornice3(sT, th, '#d2c6ae', 0.35, 0.45); cornice3(sTs, th, '#d2c6ae', 0.35, 0.45);
var mx = (tw0 + tw1) / 2, mz = (tz0 + tz1) / 2, spire = 15, cop = '#5f9e8b';
var sr = 2.05, oct = [];
for (var oc = 0; oc < 8; oc++) { var oa = (oc + 0.5) / 8 * Math.PI * 2; oct.push([mx + Math.cos(oa) * sr, mz + Math.sin(oa) * sr]); }
for (var oc2 = 0; oc2 < 8; oc2++) { var o1 = oct[oc2], o2 = oct[(oc2 + 1) % 8]; flat(oc2 % 2 ? sh(cop, 0.8) : (oc2 % 4 ? sh(cop, 0.92) : cop), [[o1[0], th + 0.6, o1[1]], [o2[0], th + 0.6, o2[1]], [mx, th + spire, mz]], { both: true }); flat(sh(cop, 0.7), [[o1[0], th, o1[1]], [o2[0], th, o2[1]], [o2[0], th + 0.6, o2[1]], [o1[0], th + 0.6, o1[1]]], { both: true }); }
[[mx, tz0, 0], [tw1, mz, 1], [mx, tz1, 0], [tw0, mz, 1]].forEach(function (gp) { var hw = 0.9; if (gp[2]) { flat('#743626', [[gp[0], th, gp[1] - hw], [gp[0], th, gp[1] + hw], [gp[0], th + 2.1, gp[1]]], { both: true }); flat(cop, [[gp[0], th + 2.1, gp[1]], [gp[0], th + 0.9, gp[1] - hw - 0.1], [mx, th + 1.6, gp[1] - hw - 0.1], [mx, th + 2.6, gp[1]]], { both: true }); } else { flat('#743626', [[gp[0] - hw, th, gp[1]], [gp[0] + hw, th, gp[1]], [gp[0], th + 2.1, gp[1]]], { both: true }); flat(cop, [[gp[0], th + 2.1, gp[1]], [gp[0] - hw - 0.1, th + 0.9, gp[1]], [gp[0] - hw - 0.1, th + 1.6, mz], [gp[0], th + 2.6, mz]], { both: true }); } });
[[tw0, tz0], [tw1, tz0], [tw1, tz1], [tw0, tz1]].forEach(function (cp) { boxF(cp[0] - 0.3, cp[0] + 0.3, th, th + 1.4, cp[1] - 0.3, cp[1] + 0.3, '#6e3223'); [[0.3, 0.3], [-0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]].forEach(function (q2, qi) { var q3 = [[0.3, 0.3], [-0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]][(qi + 1) % 4]; flat(qi % 2 ? '#d2c6ae' : '#bfb39a', [[cp[0] + q2[0], th + 1.4, cp[1] + q2[1]], [cp[0] + q3[0], th + 1.4, cp[1] + q3[1]], [cp[0], th + 3.4, cp[1]]], { both: true }); }); });
flat('#c9a227', [[mx - 0.08, th + spire, mz], [mx + 0.08, th + spire, mz], [mx + 0.08, th + spire + 2.2, mz], [mx - 0.08, th + spire + 2.2, mz]], { both: true });
flat('#c9a227', [[mx - 0.6, th + spire + 1.4, mz], [mx + 0.6, th + spire + 1.4, mz], [mx + 0.6, th + spire + 1.6, mz], [mx - 0.6, th + spire + 1.6, mz]], { both: true });
var vx = -15.2, vz = NF - 0.15;
var shrine = tex(2.2, 2.8, function (x, w, h, lights) {
stone(x, 0, 0, w, h, '#b8ae9a');
x.fillStyle = '#2d3b4a'; archPath(x, 4, 4, w - 8, h - 10); x.fill();
var cx = w / 2;
for (var ry = 0; ry < 14; ry++) { var a = Math.PI + ry / 13 * Math.PI; F(x, '#e8b43c', cx + Math.cos(a) * 8, 16 + Math.sin(a) * 8 + ry * 0.9, 1, 2); F(x, '#e8b43c', cx - Math.cos(a) * 8, 16 + Math.sin(a) * 8 + ry * 0.9, 1, 2); }
F(x, '#e7a0a8', cx - 3, 10, 6, 15);
F(x, '#2f7d78', cx - 4, 8, 8, 2); F(x, '#2f7d78', cx - 5, 9, 2, 15); F(x, '#2f7d78', cx + 3, 9, 2, 15);
F(x, '#f5e6a8', cx - 4, 11, 1, 1); F(x, '#f5e6a8', cx + 4, 15, 1, 1); F(x, '#f5e6a8', cx - 4, 19, 1, 1);
F(x, '#c68b59', cx - 1, 7, 3, 3); F(x, '#3b6e3b', cx - 3, 25, 6, 2);
for (var rs = 0; rs < 6; rs++) { F(x, rs % 2 ? '#c0392b' : '#e74c3c', 3 + rs * 4, h - 5, 3, 3); F(x, '#2e7d32', 4 + rs * 4, h - 2, 1, 2); }
lights.push(function (x) { F(x, 'rgba(255,200,110,0.35)', 4, 4, w - 8, h - 10); });
});
var sSh = seg(vx + 1.2, vz, vx - 1.2, vz);
slab(sSh, -0.1, 2.5, -0.1, 0.35, CURB, CURB + 0.35, '#a99f8c');
slab(sSh, 0, 2.4, 0, 0.3, CURB + 3.0, CURB + 3.25, '#a99f8c');
Q(shrine, [vx + 1.1, CURB + 0.35, vz], [vx - 1.1, CURB + 0.35, vz], [vx - 1.1, CURB + 3.0, vz], [vx + 1.1, CURB + 3.0, vz]);
people.push({ id: 'virgen', x: vx, z: vz - 0.4, name: L('la virgen', 'the virgen memorial'), shrine: true, thing: true, hw: 1.2, y0: 0, hh: 2.85 });
people.push({ id: 'raylo', x: BL + 1.6, z: -4.2, y0: 0, name: 'ray-lo', hh: 1.66, face: 1.75, body: { look: 'raylo', pose: 'cane', s: 9 }, lamps: [{ p: [BL + 0.5, 3.3, -1.7], c: [3.3, 2.65, 1.95], r: 6 }, { p: [BL + 3.2, 1.7, -4.9], c: [1.5, 1.05, 0.6], r: 3 }, { p: [BL - 1.2, 3.2, -5.6], c: [0.45, 0.6, 1.1], r: 5 }] });
var old = { quads: QUADS.splice(0), flats: FLATS.splice(0), glows: GLOW.splice(0) }; SPR.length = 0; GROUND.length = 0;
WINX = false; SPLIT = false; AWNT = {};
addFriend(BL + 3.9, NZ + 0.3, { y0: 0 });   // down the wall from ray-lo, in the takumi view
var ps = window.__vicThalia({ E: PSE(), L: L, people: people, civ: civ, old: old, crowd: true, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('bean', 'cafe jumping bean · 1439 w 18th st', function () {
civ([[9.3, 1.0, 0.35, 21, 'chat', 'paper'], [10.0, 1.35, 3.5, 12, 'chat', 'paper']], 0, 'a');
var ps = window.__vicBean({ E: PSE(), L: L, people: people, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps;
return ps.info;
});
scene('whistle', 'the giant penny whistle · 1854 s blue island ave', function () {
var ps = window.__vicWhistle({ E: PSE(), L: L, people: people, open: OPEN, busy: busyWith, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD, bus: '60', before: BEFORE } });
ps.info.ps = ps;
return ps.info;
});
scene('pink', 'pink line · 18th st station', function () {
var ps = window.__vicPink({ E: PSE(), L: L, people: people, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD } });
ps.info.ps = ps; ps.t0 = -1;
return ps.info;
});
scene('punch', 'punch house · downstairs', function () {
var ps = window.__vicPunch({ E: PSE(), L: L, people: people });
ps.info.ps = ps;
return ps.info;
});
scene('park', 'harrison park · national museum of mexican art', function () {
var ps = window.__vicPark({ E: PSE(), L: L, people: people, friend: function (o) { addFriend(o.x, o.z, o); }, env: { night: NIGHT, dusk: DUSK, snow: SNOW, gray: GRAY, wet: WET, rain: RAIN, falls: FALLS, late: T.h > 1 ? T.h < 6 : false, bare: BARE, cold: COLD, h: T.h, mo: T.mo } });
ps.info.ps = ps; ps.t0 = -1;
return ps.info;
});
var PINS = [
{ id: 'anti', n: 'anticonquista', x: 611, y: 166, la: 'right', lx: 628, ly: 122, t: [630, 116] },
{ id: 'donpedro', n: 'don pedro', x: 540, y: 173, la: 'center', lx: 545, ly: 214, t: [556, 218] },
{ id: 'allport', n: 'punch house', x: 457, y: 182, la: 'center', lx: 462, ly: 244, spot: 'victor', t: [470, 254] },
{ id: 'allport', n: 'st. procopius', x: 457, y: 160, la: 'center', lx: 452, ly: 122, t: [455, 145], spot: 'church' },
{ id: 'bean', n: 'jumping bean', x: 326, y: 178, la: 'center', lx: 322, ly: 142, t: [334, 116] },
{ id: 'coyotes', n: 'coyotes', x: 312, y: 178, la: 'center', lx: 288, ly: 218, t: [268, 220] },
{ id: 'whistle', n: 'penny whistle', x: 335, y: 217, la: 'left', lx: 356, ly: 262, t: [346, 292] },
{ id: 'pink', n: 'pink line', x: 176, y: 172, la: 'center', lx: 190, ly: 142, t: [222, 145] },
{ id: 'park', n: 'harrison park', x: 72, y: 192, la: 'center', lx: 76, ly: 142, t: [82, 145] },
{ id: 'park', n: L('museo', 'museum'), x: 87, y: 228, la: 'center', lx: 84, ly: 268, t: [84, 280], spot: 'museum' }
];
var ROADS = [[4,[72,121.7,638,110.6]],[3,[-4,152.6,18,151.5,362.7,144.8],[550.4,141.1,478.3,142.7]],[3,[16.2,209.7,-4,209.9],[305.9,203.9,135.4,207.4],[421.8,201.2,363.9,202.4],[638,188.4,633,189.9,517,191.9]],[4,[480.3,229,254.3,233.7,245.5,234.6,-4,239],[638,211.5,480,214.6]],[4,[423.1,258.8,253.6,262.4,247.1,263.5,-4,267.8],[638,255.5,481,258.6]],[4,[481.7,286.8,136.2,294.6,-4,296.8],[519.3,302.5,482,303.2],[638,299.4,539.8,301.8]],[4,[594.2,169,598,341.9],[609,111.1,610.4,168.6],[611.1,85.3,610.1,86.8,610.7,108.4,611.8,111.1,612.7,107.9,612.1,86.8,611.1,85.3]],[3,[549.7,112.3,551.1,169.8],[555.3,169.8,558.7,342.9]],[3,[575.5,212.7,576.4,256.7],[578,111.7,579.4,169.3]],[3,[516.5,170.5,519.9,343.8]],[5,[477.6,113.7,483,344.6],[477.6,113.7,478.5,111.1,478.1,87.7,477.8,70.9,476.7,68.1,475.7,71,475.9,81,476.5,111.1,477.6,113.7]],[4,[448.8,114.3,453.7,345.1]],[3,[419.9,114.9,425,345.6]],[3,[406.8,172.8,406,139.1,406.6,136.4,415.5,122.3,420,121.6]],[5,[362,116,367,346.8],[362,116,362.8,113.8,362.4,83.4,361,66.7,360.1,71.1,360.4,93.3,361,113.8,362,116]],[3,[319.3,232.3,318.8,222.9,331.4,203.7,330.7,174.4]],[3,[303.8,273.4,307.2,275.9,308,303],[303.8,117.1,306.8,261.3],[303.8,117.1,304.9,114.5,304.4,84.6,304.2,74.1,303,71.2,302.2,74.1,302.2,84.7,302.8,114.5,303.8,117.1]],[6,[244.8,59.7,246.5,114.2,246.8,167.8,250,321.3],[253,321.2,247.8,59.6]],[3,[231.3,118.6,233.9,234.6]],[3,[189.7,192,188,119.4],[188,119.4,189.1,117,188.6,86.9,188.4,74.4,187.1,72.8,186.2,74.5,186.4,87,187,117,188,119.4],[192.4,322.4,190,206.6]],[4,[129.1,57.8,128.2,61,128.8,100.2,129.2,118,130.5,120.6],[130.5,120.6,131.6,118,130,61.6],[130.5,120.6,134.5,323.5]],[3,[72,121.7,73.4,179.4],[74.8,237.5,76.5,324.6]],[4,[14.3,141.3,18.5,325.7],[14.3,141.3,15.1,136.2,12.7,10.6,11.9,6.9,11.1,10.4,13.6,136.2,14.3,141.3]],[6,[404.2,115.2,327.7,234.4,296.5,284.8,296.4,290.7],[420.5,87.1,404.7,112.3,404.2,115.2],[404.2,115.2,407.3,112.2,422.2,88.3]],[3,[638,320.6,602.9,341.8]],[3,[632.6,168.2,634.3,255.6]]];
var R18 = [638,168.1,-4,180.8], PINK = [[172.4,-4,177.8,251.9,177.3,259.5,174.6,266.3,168.7,272.8,162.9,275.8,158,276.8,-4,279.7],[-4,282.1,44.9,280,158.3,278,167.5,275,173.1,270.3,175.9,266.5,177.9,261.7,178.9,254.8,173.4,-4]], BNSF = [[-4,120.5,47.3,111.3,84.4,108.2,449.2,100.8,574.9,93.5,638,95.5],[-4,123.1,49,113.6,87.4,110.5,449.4,103.2,575,95.9,638,98.3]];
var PARK = [18.9,183.1,19.9,235.7,130,233.8,129,181.1], MARKS = [[316.3,177.7,316.3,180,307.9,180.2,307.9,177.9],[452.8,168.8,458.4,168.8,458.1,156.8,454.1,156.8,454.2,157.9,453.1,157.9],[453.1,174.8,453.5,183.4,463.8,183.1,463.9,174.5],[615,165.8,614.8,156.5,613,156.5,613,165.9],[540.2,172.9,540.3,179.9,537.1,180,537.1,181.4,540.3,181.3,540.3,183,542.7,183,542.4,172.8],[326.9,183.5,328.7,183.1,328.6,177.3,328,177.8,326.9,177.6],[96.7,221.2,76.4,221.5,77,234.5,81.8,234.4,81.8,233.5,84.2,233.5,84.2,234.4,88.9,234.3,88.9,233.9,96.9,234.2],[334.9,218.2,336,216.4,328.8,211.9,327.9,213.7],[100.4,196.4,122.6,196.4,122.6,218.2,100.4,218.2]];
var mapHover = -1, mapSel = 0, MT = 92, MB = 312;   // the map itself lies between these two rows; names go in the margins
function pinXY(p) { return [p.x, p.y]; }
var mapImg = null, LBL = null;
function buildMap() {
var c = mk(DW, DH), x = c.getContext('2d'), r = rng(18), big = TOUCH;
function path(l) { x.beginPath(); for (var i = 0; i < l.length; i += 2) { if (i) x.lineTo(l[i], l[i + 1]); else x.moveTo(l[i], l[i + 1]); } }
F(x, '#ebe5d4', 0, 0, DW, DH);
for (var s = 0; s < 2600; s++) F(x, r() < 0.5 ? '#e3dcc9' : '#f1ecdd', r() * DW, r() * DH, 2, 2);
x.save(); x.beginPath(); x.rect(0, MT, DW, MB - MT); x.clip();
F(x, '#d9d1bc', 0, MT, DW, MB - MT); for (s = 0; s < 700; s++) F(x, r() < 0.5 ? '#d3cab4' : '#dfd8c5', r() * DW, MT + r() * (MB - MT), 3, 2);
x.lineJoin = 'round'; x.lineCap = 'round';
[['#b9b09a', 2], ['#faf7ef', 0]].forEach(function (q) { x.strokeStyle = q[0]; ROADS.forEach(function (o) { x.lineWidth = o[0] + q[1]; o.slice(1).forEach(function (l) { path(l); x.stroke(); }); }); });
x.fillStyle = '#a9c18f'; path(PARK); x.closePath(); x.fill(); x.save(); x.clip(); for (s = 0; s < 60; s++) F(x, '#8fae75', 19 + r() * 110, 182 + r() * 54, 3, 3); F(x, '#7fa86a', 24, 196, 42, 34); x.strokeStyle = '#d6e4c8'; x.lineWidth = 1; x.strokeRect(24.5, 196.5, 42, 34); x.beginPath(); x.moveTo(45.5, 196); x.lineTo(45.5, 230); x.stroke(); x.restore();
x.strokeStyle = '#a79f8b'; x.lineWidth = 3; BNSF.forEach(function (l) { path(l); x.stroke(); }); x.strokeStyle = '#d9d1bc'; x.lineWidth = 1; x.setLineDash([3, 3]); BNSF.forEach(function (l) { path(l); x.stroke(); }); x.setLineDash([]);
x.strokeStyle = '#b9b09a'; x.lineWidth = 11; path(R18); x.stroke(); x.strokeStyle = '#fffdf6'; x.lineWidth = 9; path(R18); x.stroke();
x.fillStyle = '#9c7a5c'; MARKS.forEach(function (l) { path(l); x.closePath(); x.fill(); });
x.strokeStyle = '#d6409a'; x.lineWidth = 4; x.setLineDash([10, 5]); path(PINK[0]); x.stroke(); x.setLineDash([]);
x.fillStyle = '#d6409a'; x.fillRect(171, 158, 9, 24); x.fillStyle = '#fff'; x.fillRect(173, 160, 5, 20);
x.restore(); x.strokeStyle = '#b9b09a'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, MT - 0.5); x.lineTo(DW, MT - 0.5); x.moveTo(0, MB + 0.5); x.lineTo(DW, MB + 0.5); x.stroke();
x.fillStyle = '#6b6252'; x.textAlign = 'left'; x.font = 'bold ' + (big ? 15 : 10) + 'px "Courier New",monospace';
[['wood', 130, 1], ['paulina', 189, 0], ['ashland', 248, 1], ['laflin', 305, 0], ['loomis', 363, 1], ['throop', 421, 0], ['allport', 450, 1], ['racine', 478, 1], ['may', 517, 0], ['morgan', 610, 1]].forEach(function (q) { if (big) if (!q[2]) return; x.save(); x.translate(q[1] + (big ? 5 : 3), MT - 5); x.rotate(-Math.PI / 2); x.fillText(q[0].toUpperCase(), 0, 0); x.restore(); });
function name(t, tx, ty, a) { x.save(); x.translate(tx, ty); x.rotate(a); x.strokeStyle = 'rgba(217,209,188,0.9)'; x.lineWidth = 3; x.strokeText(t, 0, 0); x.fillText(t, 0, 0); x.restore(); }
name('18TH ST', big ? 378 : 232, big ? 193 : 191, -0.02); if (!big) { name('16TH ST', 250, 131, -0.01); name('19TH ST', 220, 231, -0.01); name('21ST ST', 214, 309, -0.01); } name(big ? 'BLUE ISLAND' : 'BLUE ISLAND AVE', big ? 300 : 306, big ? 298 : 288, -1.01);
x.fillStyle = '#b0347e'; if (!big) name('PINK LINE', 186, 262, -1.55);
F(x, '#2b2b2b', 8, 10, big ? 112 : 108, 44); F(x, '#ebe5d4', 10, 12, big ? 108 : 104, 40);
x.fillStyle = '#2b2b2b'; x.font = 'bold 15px "Courier New",monospace'; x.fillText('PILSEN', 18, 29); x.fillText('18TH ST', 18, 45);
x.font = 'bold 11px "Courier New",monospace'; x.textAlign = 'center'; x.fillText('N', DW - 14, 22); x.beginPath(); x.moveTo(DW - 14, 26); x.lineTo(DW - 19, 40); x.lineTo(DW - 9, 40); x.closePath(); x.fill();
x.textAlign = 'left'; x.font = (big ? 17 : 10) + 'px "Courier New",monospace'; x.fillStyle = big ? '#6b6252' : '#857b68'; x.fillText('map data © openstreetmap contributors', 10, DH - 14);
mapImg = c;
}
function drawMap() {
if (!mapImg) buildMap();
dg.drawImage(mapImg, 0, 0); LBL = [];
var fs = TOUCH ? 19 : 12, sel = mapHover > -1 ? mapHover : mapSel;
PINS.forEach(function (p, i) {
var hov = !(sel - i); dg.font = (hov ? 'bold ' : '') + fs + 'px "Courier New",Courier,monospace'; dg.textAlign = 'left';
var q = TOUCH ? (p.t || [p.lx, p.ly]) : [p.lx, p.ly], tw = dg.measureText(p.n).width, x0 = (p.la.indexOf('left') > -1 ? q[0] : (p.la.indexOf('right') > -1 ? q[0] - tw : q[0] - tw / 2)) - 4, bh = fs + 5, y0 = q[1] - bh + 4; x0 = clamp(x0, 2, DW - tw - 10);
LBL.push([x0, y0, x0 + tw + 8, y0 + bh]);
dg.strokeStyle = 'rgba(43,43,43,0.6)'; dg.lineWidth = 1.5; dg.beginPath(); dg.moveTo(p.x, p.y); dg.lineTo(clamp(p.x, x0 + 4, x0 + tw + 4), q[1] < p.y ? y0 + bh : y0); dg.stroke();
dg.fillStyle = hov ? '#2b2b2b' : 'rgba(43,43,43,0.55)'; dg.fillRect(x0 - 1, y0 - 1, tw + 10, bh + 2); dg.fillStyle = hov ? '#2b2b2b' : '#f4efe2'; dg.fillRect(x0, y0, tw + 8, bh);
dg.fillStyle = hov ? '#fff' : '#2b2b2b'; dg.fillText(p.n, x0 + 4, y0 + fs);
});
PINS.forEach(function (p, i) {
var hov = !(sel - i), r = hov ? 8 : 6;
dg.fillStyle = 'rgba(0,0,0,0.25)'; dg.beginPath(); dg.arc(p.x + 1, p.y + 2, r, 0, 7); dg.fill();
dg.fillStyle = hov ? '#e0245e' : '#c0392b'; dg.beginPath(); dg.arc(p.x, p.y, r, 0, 7); dg.fill();
dg.fillStyle = '#fff'; dg.beginPath(); dg.arc(p.x, p.y, r * 0.4, 0, 7); dg.fill();
});
dg.font = '11px "Courier New",Courier,monospace'; dg.textAlign = 'right'; dg.fillStyle = '#6b6252';
if (!TOUCH) dg.fillText(L('toca un pin o un nombre', 'tap a pin or a name'), DW - 10, DH - 14);
}
function pinAt(x, y) {
var best = -1, bd = TOUCH ? 30 : 20, pad = TOUCH ? 7 : 3;
if (LBL) LBL.forEach(function (b, i) { if (x > b[0] - pad) if (x < b[2] + pad) if (y > b[1] - pad) if (y < b[3] + pad) best = i; });
if (best > -1) return best;
PINS.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
return best;
}
var SKYAT = { anti: [1640, -2660], donpedro: [1890, -2660], allport: [2190, -2660], bean: [2640, -2680], coyotes: [2690, -2680], whistle: [2600, -2830], pink: [3160, -2680], park: [3500, -2700] };
var skyT = mk(240, 70), sk = skyT.getContext('2d');
(function () {
var r = rng(3), col = NIGHT ? '#0c1222' : (DUSK ? '#3b3557' : '#8a96a6');
var bl = [[10, 30, 22], [26, 18, 34], [40, 22, 28], [56, 16, 44], [70, 20, 38], [86, 14, 30], [96, 18, 52], [110, 12, 40], [118, 22, 36], [136, 16, 46], [150, 20, 28], [166, 18, 40], [180, 24, 30], [198, 16, 26], [212, 22, 20]];
bl.forEach(function (bq) { F(sk, col, bq[0], 70 - bq[2], bq[1], bq[2]); if (NIGHT) for (var w = 0; w < bq[1] * bq[2] / 30; w++) F(sk, r() < 0.5 ? '#ffe2a1' : '#c9d6ff', bq[0] + r() * bq[1], 70 - r() * bq[2], 1, 1); });
F(sk, NIGHT ? '#05080f' : sh(col.length > 4 ? col : '#8a96a6', 0.75), 120, 6, 12, 64); F(sk, NIGHT ? '#05080f' : sh('#8a96a6', 0.75), 122, 0, 1, 8); F(sk, NIGHT ? '#05080f' : sh('#8a96a6', 0.75), 129, 0, 1, 8);
if (NIGHT) { F(sk, '#ff3b3b', 122, 0, 1, 1); F(sk, '#ff3b3b', 129, 0, 1, 1); }
F(sk, col, 60, 6, 9, 64); F(sk, col, 64, 0, 1, 6);
})();
var cam = { x: wx(930), y: 2, z: 0, yaw: 0, pitch: 0.07 }, FOV = 64 * Math.PI / 180, FOC = HW / Math.tan(FOV / 2), NEAR = 0.2;
var cyaw, syaw, cp, sp;
function setCam() { cyaw = Math.cos(cam.yaw); syaw = Math.sin(cam.yaw); cp = Math.cos(cam.pitch); sp = Math.sin(cam.pitch); }
function toCam(p) {
var dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z;
var X = -dx * syaw + dz * cyaw, Zf = dx * cyaw + dz * syaw;
return [X, dy * cp + Zf * sp, Zf * cp - dy * sp];
}
function scr(c) { return [Math.round(HW + c[0] / c[2] * FOC), Math.round(HH - c[1] / c[2] * FOC)]; }
function fogAt(d) { return clamp((d - FN) / (FFAR - FN), 0, 1); }
var TANH = Math.tan(FOV / 2) * 1.12;
function visible(o) {
var dx = o.c[0] - cam.x, dz = o.c[2] - cam.z;
var fwd = dx * cyaw + dz * syaw;
if (fwd < -o.r) return false;
var d = Math.sqrt(dx * dx + dz * dz);
if (d - o.r > FFAR) return false;
var side = -dx * syaw + dz * cyaw;
if (Math.abs(side) - o.r * 1.1 > fwd * TANH + 1) return false;
return true;
}
function facing(p) {
var e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1], p[p.length - 1][2] - p[0][2]];
var n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
return n[0] * (cam.x - p[0][0]) + n[1] * (cam.y - p[0][1]) + n[2] * (cam.z - p[0][2]) > 0;
}
function clipNear(vs) {
var out = [];
for (var i = 0; i < vs.length; i++) {
var a = vs[i], b = vs[(i + 1) % vs.length], ia = a.c[2] > NEAR, ib = b.c[2] > NEAR;
if (ia) out.push(a);
if (ia ? !ib : ib) {
var t = (NEAR - a.c[2]) / (b.c[2] - a.c[2]);
out.push({ c: [a.c[0] + (b.c[0] - a.c[0]) * t, a.c[1] + (b.c[1] - a.c[1]) * t, NEAR], u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t });
}
}
return out;
}
function texTri(img, s0, s1, s2, u0, v0, u1, v1, u2, v2) {
var x0 = s0[0], y0 = s0[1], x1 = s1[0], y1 = s1[1], x2 = s2[0], y2 = s2[1];
var mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3, e = 0.7;
function ex(x, y) { var dx = x - mx, dy = y - my, l = Math.sqrt(dx * dx + dy * dy) || 1; return [x + dx / l * e, y + dy / l * e]; }
var a0 = ex(x0, y0), a1 = ex(x1, y1), a2 = ex(x2, y2);
var d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
if (!d) return;
g.save();
g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.closePath(); g.clip();
var A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / d;
var B = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / d;
var C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / d;
var D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / d;
g.setTransform(A, B, C, D, x0 - A * u0 - C * v0, y0 - B * u0 - D * v0);
var umin = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 1), vmin = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 1);
var umax = Math.min(img.width, Math.ceil(Math.max(u0, u1, u2)) + 1), vmax = Math.min(img.height, Math.ceil(Math.max(v0, v1, v2)) + 1);
if (umax - umin > 0) { if (vmax - vmin > 0) g.drawImage(img, umin, vmin, umax - umin, vmax - vmin, umin, vmin, umax - umin, vmax - vmin); }
g.restore();
}
function polyPath(ss) { g.beginPath(); g.moveTo(ss[0][0], ss[0][1]); for (var i = 1; i < ss.length; i++) g.lineTo(ss[i][0], ss[i][1]); g.closePath(); }
function onScreen(ss) {
var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
for (var i = 0; i < ss.length; i++) { if (ss[i][0] < x0) x0 = ss[i][0]; if (ss[i][0] > x1) x1 = ss[i][0]; if (ss[i][1] < y0) y0 = ss[i][1]; if (ss[i][1] > y1) y1 = ss[i][1]; }
if (x1 < 0) return false; if (x0 > W) return false; if (y1 < 0) return false; if (y0 > H) return false;
return true;
}
function drawSub(img, P, UV, fogF, shadeA) {
var vs = [];
for (var i = 0; i < 4; i++) vs.push({ c: toCam(P[i]), u: UV[i][0], v: UV[i][1] });
var cl2 = clipNear(vs);
if (cl2.length < 3) return;
var ss = cl2.map(function (v) { return scr(v.c); });
if (!onScreen(ss)) return;
for (var t = 1; t < ss.length - 1; t++) texTri(img, ss[0], ss[t], ss[t + 1], cl2[0].u, cl2[0].v, cl2[t].u, cl2[t].v, cl2[t + 1].u, cl2[t + 1].v);
if (shadeA > 0.02) { g.fillStyle = 'rgba(38,46,66,' + shadeA.toFixed(3) + ')'; polyPath(ss); g.fill(); }
if (fogF > 0.02) { g.fillStyle = 'rgba(' + FOG[0] + ',' + FOG[1] + ',' + FOG[2] + ',' + fogF.toFixed(3) + ')'; polyPath(ss); g.fill(); }
}
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function drawQuad(q, d) {
if (q.cull) { if (!facing(q.p)) return; }
var cell = (d < 10 ? 3.5 : (d < 26 ? 7 : (d < 55 ? 14 : 60))) * (LOWQ ? 1.6 : 1);
var nx = Math.max(1, Math.min(8, Math.ceil(q.w / cell))), ny = Math.max(1, Math.min(8, Math.ceil(q.h / cell)));
var P = q.p, UV = q.uv;
for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
var s0 = i / nx, s1 = (i + 1) / nx, t0 = j / ny, t1 = (j + 1) / ny;
function at(s, t) { return lerp3(lerp3(P[0], P[1], s), lerp3(P[3], P[2], s), t); }
function uv(s, t) { var a = [UV[0][0] + (UV[1][0] - UV[0][0]) * s, UV[0][1] + (UV[1][1] - UV[0][1]) * s], b2 = [UV[3][0] + (UV[2][0] - UV[3][0]) * s, UV[3][1] + (UV[2][1] - UV[3][1]) * s]; return [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t]; }
var mid = at((s0 + s1) / 2, (t0 + t1) / 2), dd = Math.hypot(mid[0] - cam.x, mid[2] - cam.z);
drawSub(q.img, [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], [uv(s0, t0), uv(s1, t0), uv(s1, t1), uv(s0, t1)], fogAt(dd), q.shade || 0);
}
}
function drawFlat(f, d) {
if (f.cull) { if (!facing(f.p)) return; }
var vs = f.p.map(function (p) { return { c: toCam(p), u: 0, v: 0 }; });
var cl2 = clipNear(vs);
if (cl2.length < 3) return;
var ss = cl2.map(function (v) { return scr(v.c); });
if (!onScreen(ss)) return;
var col = f.lit ? f.col : [f.col[0] * (1 - DARK * 0.9), f.col[1] * (1 - DARK * 0.9), f.col[2] * (1 - DARK * 0.85)];
g.fillStyle = rgbs(mix(col, FOG, fogAt(d)));
polyPath(ss); g.fill();
}
var tmp = mk(64, 160), tg = tmp.getContext('2d');
var HITS = [], VIS = [];
function drawSprite(s, d) {
var c = toCam([s.x, s.y, s.z]);
if (c[2] < (s.id ? NEAR : 2.8)) return;
var hgt = s.h / c[2] * FOC, wid = s.w / c[2] * FOC;
var p = scr(c), x0 = Math.round(p[0] - wid / 2), y0 = Math.round(p[1] - hgt);
if (x0 > W) return; if (x0 + wid < 0) return;
var f = fogAt(d), img = s.img;
if (!s.id) { if (d < youBox[4]) { if (x0 < youBox[2]) { if (x0 + wid > youBox[0]) { if (y0 < youBox[3]) g.globalAlpha = 0.35; } } } }
if (DARK > 0.05 ? true : f > 0.03) {
if (tmp.width < img.width) tmp.width = img.width;
if (tmp.height < img.height) tmp.height = img.height;
tg.globalCompositeOperation = 'copy'; tg.drawImage(img, 0, 0);
tg.globalCompositeOperation = 'source-atop';
if (DARK > 0.05) { if (!s.lit) { tg.fillStyle = 'rgba(' + DT + ',' + (DARK * 0.85).toFixed(3) + ')'; tg.fillRect(0, 0, img.width, img.height); } }
if (f > 0.03) { tg.fillStyle = 'rgba(' + FOG[0] + ',' + FOG[1] + ',' + FOG[2] + ',' + f.toFixed(3) + ')'; tg.fillRect(0, 0, img.width, img.height); }
tg.globalCompositeOperation = 'source-over';
g.drawImage(tmp, 0, 0, img.width, img.height, x0, y0, Math.round(wid), Math.round(hgt));
} else g.drawImage(img, x0, y0, Math.round(wid), Math.round(hgt));
g.globalAlpha = 1;
if (s.id) HITS.push({ id: s.id, x0: x0, y0: y0, x1: x0 + wid, y1: y0 + hgt, px: p[0], py: y0, d: c[2] });
}
function drawShadow(o) {
var c = toCam([o.x, CURB + 0.01, o.z]);
if (c[2] < NEAR) return;
var p = scr(c), rx2 = o.r / c[2] * FOC, ry2 = Math.max(1, rx2 * clamp(0.18 + cam.y / c[2] * 0.5, 0.15, 0.7));
if (rx2 < 1) return;
g.fillStyle = 'rgba(8,8,12,' + (NIGHT ? 0.5 : 0.38) + ')';
g.beginPath(); g.ellipse(p[0], p[1], rx2, ry2, 0, 0, 7); g.fill();
}
function drawGlow(o) {
var c = toCam([o.x, o.y, o.z]);
if (c[2] < NEAR) return;
var p = scr(c), r = Math.min(o.r / c[2] * FOC, 16);
if (!(r > 1)) return;
var a = o.a * (1 - fogAt(c[2]) * 0.6);
var gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
gr.addColorStop(0, 'rgba(' + o.col + ',' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + o.col + ',0)');
g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
}
function backdrop(img, wx2, wz, wm, hm, fogMul) {
var dx = wx2 - cam.x, dz = wz - cam.z, ang = Math.atan2(dz, dx) - cam.yaw;
while (ang > Math.PI) ang -= Math.PI * 2; while (ang < -Math.PI) ang += Math.PI * 2;
if (Math.abs(ang) > 1.2) return;
var dist = Math.sqrt(dx * dx + dz * dz), sx = HW + Math.tan(ang) * FOC, hor = HH - Math.tan(cam.pitch) * FOC;
var hh = hm / dist * FOC, ww = wm / dist * FOC;
g.globalAlpha = clamp(1 - fogMul, 0.08, 1);
g.drawImage(img, Math.round(sx - ww / 2), Math.round(hor - hh + 2), Math.round(ww), Math.round(hh));
g.globalAlpha = 1;
}
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
var QT = []; for (var qi = 0; qi < 256; qi++) QT.push(qi & 0xF8);
function cl3(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }
var SNOWP = [];
for (var sn = 0; sn < 300; sn++) SNOWP.push([Math.random() * 40 - 8, Math.random() * 12, Math.random() * 30 - 15, Math.random()]);
var RAINP = []; for (sn = 0; sn < 220; sn++) { var rf = 1.5 + Math.random() * Math.random() * 26; RAINP.push([rf, Math.random() * 11, (Math.random() - 0.5) * rf * 1.6, Math.random()]); }
var scan = mk(DW, DH), scx = scan.getContext('2d');
for (var sy2 = 0; sy2 < DH; sy2 += 2) F(scx, 'rgba(0,0,0,0.035)', 0, sy2, DW, 1);
var vg = scx.createRadialGradient(DW / 2, DH / 2, DH * 0.35, DW / 2, DH / 2, DW * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); scx.fillStyle = vg; scx.fillRect(0, 0, DW, DH);
var mode = 'map', fade = 1, fadeTo = 0, pending = null, fadeIn = 0.6;
var talking = null, crossT = -1e9, shots = [], shotI = 0, hover = -1;
var lastT = 0, acc = 0, raf = 0, alive = true, clock = 0;
var youBox = [0, 0, 0, 0, 0], slow = 0, LOWQ = false, HEAVY = false, px = 0, pz = 0;
var TOUCH = false;
try { TOUCH = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
function blocked(x, z, m) {
if (x < SCN.x0 + 4) return true; if (x > SCN.x1 - 4) return true;
if (z < -48) return true; if (z > 60) return true;
for (var i = 0; i < FOOT.length; i++) {
var f = FOOT[i], dx = x - f.ax, dz = z - f.az;
var u = dx * f.ux + dz * f.uz, v = -(dx * f.nx + dz * f.nz);
if (u > -m) { if (u < f.len + m) { if (v > -m) { if (v < f.d) return true; } } }
}
return false;
}
var VEND = COLD ? 'tamalero' : 'paletero';
var SHOTS = {
};
function byId(id) { for (var i = 0; i < people.length; i++) { if (!(people[i].id.indexOf(id) < 0)) { if (!(people[i].id.length - id.length)) return people[i]; } } return null; }
function nearestFoot(x, z) {
var best = null, bd = 1e9;
FOOT.forEach(function (f) { var u = clamp((x - f.ax) * f.ux + (z - f.az) * f.uz, 0, f.len), d = Math.hypot(x - f.ax - f.ux * u, z - f.az - f.uz * u); if (d < bd) { bd = d; best = f; } });
return best;
}
function frameOn(list, o) {
o = o || {};
var cx = 0, cz = 0, hh = 0, spread = 0;
list.forEach(function (p) { cx += p.x / list.length; cz += p.z / list.length; hh = Math.max(hh, p.hh || 1.7); });
list.forEach(function (p) { spread = Math.max(spread, Math.hypot(p.x - cx, p.z - cz) * 2); });
var f = nearestFoot(cx, cz), ox = f ? f.nx : 0, oz = f ? f.nz : 1;
var dist = (o.dist || 3.9) + spread * 0.75, pick2 = null;
[0.38, -0.38, 0.7, -0.7, 0, 1.1, -1.1].forEach(function (a) {
if (pick2) return;
var dx = ox * Math.cos(a) - oz * Math.sin(a), dz = ox * Math.sin(a) + oz * Math.cos(a);
for (var t = 0.8; t < dist + 0.3; t += 0.4) { if (blocked(cx + dx * t, cz + dz * t, 0.15)) return; }
pick2 = [cx + dx * dist, cz + dz * dist];
});
if (!pick2) pick2 = [cx + ox * dist, cz + oz * dist];
var up = 0; list.forEach(function (p) { up += (p.y0 || 0) / list.length; });   // people on a platform are framed up there, not from the street
var y = up + (o.y || 1.45), ty = up + (o.ty || hh * 0.6);
return { x: pick2[0], y: y, z: pick2[1], yaw: Math.atan2(cz - pick2[1], cx - pick2[0]), pitch: Math.atan2(y - ty, dist) };
}
function wideCam(w) { var d = Math.hypot(w[3] - w[0], w[4] - w[1]); return { x: w[0], z: w[1], y: w[2], yaw: Math.atan2(w[4] - w[1], w[3] - w[0]), pitch: Math.atan2(w[2] - w[5], d) }; }
function makeShots(id) {
var out = [];
if (SCN.built.info.ps) return SCN.built.info.ps.shots.map(function (s) { var c = wideCam([s.cam[0], s.cam[1], s.cam[2], s.cam[3], s.cam[4], s.cam[5]]); c.foc = s.cam[6]; return { n: s.n, cam: c, who: s.who, spot: s.spot, room: s.room, exit: s.exit, then: s.then, back: s.back, about: s.about }; });
(SHOTS[id] || []).forEach(function (s) {
if (s.from) {
var sp = SCN.built.info.spawn, up = 0;
(SCN.built.info.looks || []).forEach(function (l) { var d = Math.hypot(sp[0] - l[0], sp[1] - l[1]); if (d < l[2]) up = Math.max(up, (1 - d / l[2]) * l[3]); });
var ch = Math.cos(sp[2]), shh = Math.sin(sp[2]);
out.push({ n: s.n, cam: { x: sp[0] - ch * 3.2 - shh * 0.5, z: sp[1] - shh * 3.2 + ch * 0.5, y: 1.9, yaw: sp[2], pitch: 0.06 - up } });
return;
}
if (s.wide) { out.push({ n: s.n, cam: wideCam(s.wide), spot: s.spot, who: s.who }); return; }
var list = s.who.map(byId).filter(function (p) { return !!p; });
if (!list.length) return;
out.push({ n: s.n, cam: frameOn(list, s), who: s.who, spot: s.spot });
});
if (!out.length) out.push({ n: SCN.title, cam: wideCam([0, 3, 1.6, -10, -6, 4]) });
return out;
}
function freshSky() {
if (window.__vicWeather) window.__vicWeather.refresh();
var w = lookUp(), k = function (o) { return [!!o.est, o.sky, o.fall, o.amt, !!o.fog, !!o.wet, !!o.cover].join(); }; if (!(k(w).indexOf(k(WXN)) < 0)) return;
WXN = w; setSky(w); paintGround(); OUT = null;
Object.keys(SCENES).forEach(function (id) { var c = SCENES[id]; if (c.built) if (!c.built.info.indoor) { c.built = null; c.shots = null; } });
}
function load(id, spot) {
freshSky();
SCN = SCENES[id];
if (!SCN.built) {
var fr = friendI; if (SCN.fr > -1) friendI = SCN.fr; else SCN.fr = friendI;   // built again after new weather: the same friends stand here
QUADS = []; FLATS = []; SPR = []; GLOW = []; GROUND = []; PARKED = []; PP = []; people = []; FOOT = [];
var info = SCN.build();
friendI = Math.max(friendI, fr); if (RAIN) if (!info.indoor) people.forEach(umbrella);
SCN.built = { QUADS: QUADS, FLATS: FLATS, SPR: SPR, GLOW: GLOW, GROUND: GROUND, PARKED: PARKED, PP: PP, people: people, FOOT: FOOT, info: info };
}
var B = SCN.built;
QUADS = B.QUADS; FLATS = B.FLATS; SPR = B.SPR; GLOW = B.GLOW; GROUND = B.GROUND; PARKED = B.PARKED; PP = B.PP; people = B.people; FOOT = B.FOOT;
SCN.x0 = B.info.x0; SCN.x1 = B.info.x1; SCN.train = B.info.train; SCN.fish = B.info.fish; SCN.flick = B.info.flick;
if (!OUT) OUT = { FOG: FOG, FOGS: FOGS, FN: FN, FFAR: FFAR, DARK: DARK, SUNK: SUNK };
if (B.info.indoor) { FOG = [24, 15, 9]; FOGS = rgbs(FOG); FN = 7; FFAR = 42; DARK = 0.22; SUNK = 0; }
else { FOG = OUT.FOG; FOGS = OUT.FOGS; FN = OUT.FN; FFAR = OUT.FFAR; DARK = OUT.DARK; SUNK = OUT.SUNK; }
if (!SCN.shots) SCN.shots = makeShots(id);
shots = SCN.shots.slice(); shotI = 0;
if (spot) shots.forEach(function (s, i) { if (s.spot) { if (!(s.spot.indexOf(spot) < 0)) shotI = i; } });
AMBL.cur = null; AMBL.q = null; AMBL.next = clock + 6 + Math.random() * 4; talking = null; SMOKE = []; MOV = []; nextCar = clock + 0.5;
if (!B.info.indoor) for (var k = 0; k < 3; k++) { spawn(Math.random() < 0.35 ? 'low' : 'car', k % 2 ? 1 : -1); MOV[MOV.length - 1].x = SCN.x0 + 20 + Math.random() * (SCN.x1 - SCN.x0 - 40); }
if (B.info.ps) { B.info.ps.key = ''; B.info.ps.mem = null; if (B.info.ps.arrive) B.info.ps.arrive(); if (B.info.ps.corner) { tkDay(); tkShow(); } }
setShot(shotI);
}
function setShot(i) {
if (!shots[i]) i = 0;   // never point the camera at a view this scene doesn't have
shotI = i;
var c = shots[i].cam;
cam.x = c.x; cam.y = c.y; cam.z = c.z; cam.yaw = c.yaw; cam.pitch = c.pitch;
px = c.x; pz = c.z;
if (SCN.built.info.ps) if (SCN.built.info.ps.view) SCN.built.info.ps.view(i);
where.textContent = SCN.title.split(' · ')[0] + (shots.length > 1 ? ' — ' + shots[i].n : '');
navUpdate();
if (!talking) hint();
}
function navUpdate() {
var many = mode.indexOf('map') < 0 ? shots.length > 1 : false;
nav.style.display = many ? 'flex' : 'none';
if (!many) return;
if (shots[shotI].room) { exL.style.display = 'none'; exR.textContent = '◀ ' + (shots[shotI].back || L('volver al salón', 'back to the main room')); return; }
var two = !(shots.length - 2);
exL.style.display = two ? 'none' : 'block';
exL.textContent = '◀ ' + shots[turnTo(-1)].n;
exR.textContent = two ? L('ver: ', 'look at: ') + shots[turnTo(1)].n + ' ↔' : shots[turnTo(1)].n + ' ▶';
}
function turnTo(d) { if (shots[shotI].room) return shots[shotI].exit; var i = shotI; do { i = (i + d + shots.length) % shots.length; } while (shots[i].room); return i; }
function turnView(d) { var i = turnTo(d); if (shots[shotI].room) if (!pending) SCN.built.info.ps.back = true; cut(i); }
function cut(i, then) { if (pending) return; pending = { shot: i, then: then }; fadeTo = 1; steps(); }
function go(pin) { if (pending) return; pending = pin; fadeTo = 1; box.innerHTML = ''; var gt = document.createElement('span'); gt.style.color = '#606060'; gt.textContent = '→ ' + (pin.n || '') + '…'; box.appendChild(gt); opts.innerHTML = ''; }
function toMap() { if (pending) return; pending = { map: true }; fadeTo = 1; }
var BAG = { items: [], flags: {} };
try { var bs = JSON.parse(localStorage.getItem('vicStreetBag') || 'null'); if (bs) { if (Array.isArray(bs.items)) BAG = bs; } } catch (e) {}
if (!plain(BAG.flags)) BAG.flags = {};
function plain(o) { return o ? ((typeof o).indexOf('object') > -1 ? !Array.isArray(o) : false) : false; }
var FOOD = COLD ? L('tamales', 'tamales') : L('paletas', 'paletas');
var ITEMS = {
matches: { n: L('cerillos de ray-lo', "ray-lo's matches") },
cash: { n: L('cinco dólares de andrea', 'five bucks from andrea') },
food: { n: COLD ? L('unos tamales', 'a few tamales') : L('una bolsa de paletas', 'a bag of paletas') },
band: { n: L('pulsera de punch house', 'punch house wristband') }
};
BAG.items = BAG.items.filter(function (k) { return (typeof k).indexOf('string') > -1 ? Object.prototype.hasOwnProperty.call(ITEMS, k) : false; });
function icon(k) {
var c = mk(20, 20), x = c.getContext('2d');
if (k.indexOf('matches') > -1) { F(x, '#b3242c', 4, 5, 12, 11); F(x, '#f1e7cf', 4, 9, 12, 3); F(x, '#5a3a20', 6, 2, 1, 7); F(x, '#5a3a20', 9, 2, 1, 7); F(x, '#5a3a20', 12, 2, 1, 7); F(x, '#d13b2a', 6, 1, 1, 2); F(x, '#d13b2a', 9, 1, 1, 2); F(x, '#d13b2a', 12, 1, 1, 2); }
if (k.indexOf('cash') > -1) { F(x, '#4f7a3e', 1, 5, 18, 10); F(x, '#86ad6f', 2, 6, 16, 8); F(x, '#4f7a3e', 8, 7, 4, 6); F(x, '#2c4a22', 3, 7, 2, 2); F(x, '#2c4a22', 15, 11, 2, 2); }
if (k.indexOf('food') > -1) { if (COLD) { F(x, '#d9c27a', 3, 6, 14, 10); F(x, '#b89a52', 3, 8, 14, 1); F(x, '#b89a52', 3, 12, 14, 1); F(x, '#efe2b0', 1, 5, 4, 12); F(x, '#efe2b0', 15, 5, 4, 12); } else { F(x, '#e85d75', 4, 3, 5, 10); F(x, '#f2c14e', 11, 3, 5, 10); F(x, '#c9a277', 6, 13, 1, 5); F(x, '#c9a277', 13, 13, 1, 5); } }
if (k.indexOf('band') > -1) { x.strokeStyle = '#ff6a1a'; x.lineWidth = 3; x.beginPath(); x.ellipse(10, 10, 7, 5, 0, 0, 7); x.stroke(); F(x, '#111', 8, 13, 4, 3); }
c.style.cssText = 'width:20px;height:20px;image-rendering:pixelated;';
return c;
}
function has(k) { return BAG.items.indexOf(k) > -1; }
function flag(k) { return !!BAG.flags[k]; }
function saveBag() { try { localStorage.setItem('vicStreetBag', JSON.stringify(BAG)); } catch (e) {} drawBag(); }
function give(k) { if (!has(k)) BAG.items.push(k); saveBag(); }
function take(k) { BAG.items = BAG.items.filter(function (i) { return i.indexOf(k) < 0; }); saveBag(); }
function setFlag(k) { BAG.flags[k] = 1; saveBag(); }
function goalText() {
if (flag('done')) return L('lo lograste. nos vemos abajo.', 'you made it. see you downstairs.');
if (has('band')) return L('baja al set en punch house', 'head down to the set at punch house');
if (has('food')) return L('llévale los ', 'bring the ') + FOOD + L(' al de seguridad', ' to security at punch house');
if (has('cash')) return L('compra ', 'buy ') + FOOD + L(' con el ', ' from the ') + VEND + L(' en don pedro', ' at don pedro');
if (has('matches')) return L('dale fuego a andrea', 'give andrea a light');
if (flag('askedlight')) return L('consigue fuego para andrea', 'find andrea a light');
if (flag('needcash')) return L('consigue cinco dólares para los ', 'find five bucks for the ') + FOOD;
if (flag('q1')) return L('consíguele ', 'get security some ') + FOOD + L(' al de seguridad (don pedro)', ' (don pedro)');
return L('entra al set de victor en punch house', "get into victor's set at punch house");
}
function drawBag() {
SLOT.forEach(function (s, i) {
s.innerHTML = ''; s.title = '';
var k = BAG.items[i]; if (flag('done')) if (!i) k = k || 'band';   // once you are in, the wristband stays on: empty pockets next to "you made it" looked like a mistake
if (k) { s.appendChild(icon(k)); s.title = ITEMS[k] ? ITEMS[k].n : k; }
});
goalT.textContent = '★ ' + goalText();
}
var TK = { day: '', box: [], kept: {}, mine: [], cat: 0 }, TL = window.__vicTrinkets ? window.__vicTrinkets.list : [];
try { var ts = JSON.parse(localStorage.getItem('vicTrinkets') || 'null'); if (ts) if (plain(ts.kept)) if (Array.isArray(ts.box)) TK = { day: String(ts.day || ''), box: ts.box, kept: ts.kept, mine: Array.isArray(ts.mine) ? ts.mine : [], cat: Number(ts.cat) || 0 }; } catch (e) {}
function tkName(k) { var q = TL.filter(function (t) { return Object.is(t[0], k); })[0]; return q ? L(q[1], q[2]) : ''; }
function tkSave() { try { localStorage.setItem('vicTrinkets', JSON.stringify(TK)); } catch (e) {} tkShow(); }
function tkKept() { return TL.map(function (t) { return t[0]; }).filter(function (k) { return TK.kept[k] > 0; }); }
function tkDay() {
var d = [T.y, T.mo, T.d].join('-'), bad = !(TK.box.length > 3); TK.box = TK.box.map(function (k) { return tkName(k) ? k : null; }); if (!bad) if (Object.is(TK.day, d)) return;
var r = rng(T.y * 372 + T.mo * 31 + T.d + 5), all = TL.map(function (t) { return [t[0], r() + (TK.kept[t[0]] > 0 ? 1 : 0)]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 3).map(function (q) { return q[0]; }); all.splice(Math.floor(r() * 4), 0, null); TK.box = all; TK.mine = []; TK.day = d; tkSave();
}
function tkCo() { return SCN ? (SCN.built ? SCN.built.info.ps ? SCN.built.info.ps.corner : null : null) : null; }
function tkShow() { var co = tkCo(); if (co) co.fill(TK.box, tkName); var own = tkKept(); kept.style.display = own.length ? 'inline-block' : 'none'; if (!own.length) return; kept.innerHTML = ''; kept.setAttribute('aria-label', L('mis tesoritos', 'my trinkets')); kept.title = L('mis tesoritos', 'my trinkets'); if (narrowUI()) { var ic = window.__vicTrinkets.icon(own[own.length - 1]); ic.style.display = 'block'; kept.appendChild(ic); } else kept.textContent = L('mis tesoritos', 'my trinkets'); }
var TB = {
name: tkName, kept: tkKept, box: function () { tkDay(); return TK.box; }, count: function (k) { return TK.kept[k] || 0; }, mine: function (k) { return TK.mine.indexOf(k) > -1; },
take: function (i) { var k = TK.box[i]; if (!k) return ''; TK.box[i] = null; TK.kept[k] = (TK.kept[k] || 0) + 1; TK.mine = TK.mine.filter(function (q) { return !Object.is(q, k); }); tkSave(); return k; },
leave: function (k) { var i = TK.box.indexOf(null); if (i < 0) return ''; if (!(TK.kept[k] > 0)) return ''; TK.kept[k]--; TK.box[i] = k; TK.mine.push(k); tkSave(); return k; },
door: function (v) { var co = tkCo(); return co ? co.door(v) : 0; }, met: function () { var n = TK.cat; TK.cat = Math.min(99, n + 1); tkSave(); return n; }, cat: function () { return TK.cat; }, pet: function () { var co = tkCo(); if (co) co.pet(); }, hey: function () { var co = tkCo(); if (co) co.hey(); }, wary: function (n) { var co = tkCo(); return co ? co.meet(n) : false; }
};
var Qs = { tk: TB, inside: function () { return SCN ? !!SCN.built.info.out : false; }, plate: function () { var ps = SCN ? (SCN.built ? SCN.built.info.ps : null) : null; return ps ? ps.food || null : null; }, cold: COLD, has: has, flag: flag, give: give, take: take, set: setFlag, food: FOOD, vend: VEND, door: function (o) { var ps = SCN ? (SCN.built ? SCN.built.info.ps : null) : null; if (!ps) return 0; if (!ps.door) return 0; if (o > -1) ps.door(o > 0); return ps.doorAt(); }, reset: function () { BAG = { items: [], flags: {} }; saveBag(); } };
var trees = talkTrees(me, T, Qs);
drawBag();
var FACES = {};
function portrait(key) {
var P = window.__vicPortraits; if (!P) return null; if (!P[key]) return null;
if (!FACES[key]) {
var rows = P[key], n = rows.length, c = mk(n, n), x = c.getContext('2d');
rows.forEach(function (row, j) { for (var i = 0; i < n; i++) { x.fillStyle = P.pal[row.charAt(i)]; x.fillRect(i, j, 1, 1); } });
c.style.cssText = 'float:left;width:80px;height:80px;margin:-2px 10px 0 -4px;image-rendering:pixelated;' + (U ? U.INSET : 'border:1px solid #808080;');
c.setAttribute('role', 'img'); c.setAttribute('aria-label', key.replace('raylo', 'ray-lo')); FACES[key] = c;
}
return FACES[key];
}
function say(who, text, list, face, icons) {
box.innerHTML = '';
var pf = portrait(face || String(who || '').replace('-', ''));
if (pf) box.appendChild(pf);
if (who) { var wn = document.createElement('b'); wn.textContent = who + ': '; box.appendChild(wn); }
box.appendChild(document.createTextNode(text));
if (icons) { var row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:3px 12px;margin-top:5px;'; icons.forEach(function (q) { var it = document.createElement('span'); it.style.cssText = 'display:inline-flex;align-items:center;gap:5px;white-space:nowrap;'; it.appendChild(window.__vicTrinkets.icon(q[0])); it.appendChild(document.createTextNode(q[1])); row.appendChild(it); }); box.appendChild(row); }
opts.innerHTML = '';
(list || []).forEach(function (o) {
var bt = U ? U.pushBtn(o[0]) : document.createElement('button');
if (TOUCH ? true : narrowUI()) fingers(bt, '6px 12px');
if (!U) bt.textContent = o[0];
bt.addEventListener('click', function (ev) { ev.stopPropagation(); choose(o[1]); });
opts.appendChild(bt);
});
}
function hint() {
talking = null;
var t = document.createElement('span');
t.style.color = '#606060';
if (mode.indexOf('map') > -1) t.textContent = TOUCH ? L('toca un lugar para ir.', 'tap a place to go there.') : L('elige un lugar en el mapa. (← → y enter también funcionan.)', 'pick a spot on the map. (← → and enter work too.)');
else {
var names = [];
var looks = [];
HITS.forEach(function (h) { if (h.x1 < 0) return; if (h.x0 > W) return; var pp = people[Number(h.id.split('#')[1])]; if (pp) { if (pp.name) { var ls = pp.shrine ? looks : names; if (ls.indexOf(pp.name) < 0) ls.push(pp.name); } } });
var lk2 = looks.length ? L('mira: ', 'look: ') + looks.join(', ') + '.' : '';
t.textContent = names.length ? L('toca a alguien para hablar: ', 'tap someone to talk: ') + names.join(', ') + '.' + (lk2 ? ' ' + lk2 : '') : lk2 ? lk2 : (shots.length > 1 ? L('usa ◀ ▶ para ver más de este lugar.', 'use ◀ ▶ to see more of this place.') : L('nadie con quien hablar en esta vista. el mapa te lleva a otro lado.', 'no one to talk to in this view. the map takes you somewhere else.'));
}
describe();
if (opts.firstChild ? (opts.firstChild.__pin ? mode.indexOf('map') > -1 : false) : false) if (Object.is(box.textContent, t.textContent)) return;
if (!opts.children.length) if (box.children.length) if (!(box.children.length - 1)) if (Object.is(box.textContent, t.textContent)) return;
opts.innerHTML = ''; box.innerHTML = '';
box.appendChild(t); if (TOUCH) if (mode.indexOf('map') > -1) pinButtons();
}
function fingers(bt, pad) { var s = bt.style; s.boxSizing = 'border-box'; s.minHeight = '38px'; s.padding = pad; s.fontSize = '13px'; s.margin = '0'; s.display = 'inline-flex'; s.alignItems = 'center'; s.justifyContent = 'center'; }
function pinButtons() {
PINS.slice().sort(function (p, q) { return p.x - q.x; }).forEach(function (p) {
var bt = U ? U.pushBtn(p.n) : document.createElement('button'); if (!U) bt.textContent = p.n; bt.__pin = true;
fingers(bt, '6px 9px'); bt.addEventListener('click', function (ev) { ev.stopPropagation(); go(p); }); opts.appendChild(bt);
});
reserve(); opts.scrollTop = 0;
}
var ABOUT = {
anti: L('el café anticonquista en su esquina de la 18, un edificio de ladrillo con la puerta en el chaflán', 'the anticonquista café on its corner of 18th, a brick building with the door cut across the corner'),
donpedro: L('carnitas don pedro: fachada de ladrillo rojo, la entrada azul que dice desde 1981 y el letrero de focos sobre la banqueta de la 18', 'carnitas don pedro: a red brick front, the blue doorway that says desde 1981, and the sign with its bulbs over the sidewalk on 18th'),
allport: L('la 18 y allport: el thalia hall de piedra clara con su torre, la entrada a punch house bajo el arco, takumi y la iglesia st. procopius', '18th and allport: thalia hall in pale stone with its corner tower, the way into punch house under the great arch, takumi and st. procopius church'),
bean: L('el café jumping bean con su toldo, en la esquina de la 18', 'cafe jumping bean on its corner of 18th'),
coyotes: L('el restaurante coyotes en la 18, ladrillo pintado de rojo, dos toldos negros con letras doradas, azulejo de cuadritos y luces verdes en las ventanas', 'coyotes restaurant on 18th: red painted brick, two black awnings with gold letters, a checkerboard tile band and green lights in the windows'),
whistle: L('the giant penny whistle en blue island, con gente formada en la banqueta', 'the giant penny whistle on blue island, people lined up along the sidewalk'),
pink: L('la estación 18th de la línea rosa, con las vías en alto', 'the 18th street pink line station, tracks up on their steel'),
punch: L('punch house, abajo: barra larga, bancos anaranjados, mesas en gajos contra la madera, una pecera azul encendida', 'punch house, downstairs: a long bar, orange stools, booths along the wood wall, a glowing blue fish tank'),
park: L('harrison park, entre wood y damen: senderos, canchas, juegos, la casa del parque y las barras; al sur, el museo nacional de arte mexicano', 'harrison park, between wood and damen: paths, ball fields, a playground, the fieldhouse and the pull-up bars, with the national museum of mexican art on the south side')
};
function describe() {
var s; if (mode.indexOf('end') > -1) s = 'victor internet + one, punch house';
else if (mode.indexOf('map') > -1) { var pn = PINS[mapHover > -1 ? mapHover : mapSel]; s = L('mapa de la calle 18. elegido: ', 'map of 18th street. selected: ') + (pn ? pn.n : '') + L('. flechas para cambiar, enter para ir.', '. arrows to change, enter to go.'); }
else if (!SCN) return;
else {
var sky = FALLS > 0 ? L('nevando', 'snowing') : (RAIN > 0 ? L('lloviendo', 'raining') : (FOGGY ? L('con neblina', 'foggy') : (WET ? L('calle mojada', 'wet streets') : (SKYK.indexOf('clear') > -1 ? L('despejado', 'clear') : L('nublado', 'cloudy'))))), who = [];
if (SNOW) if (!(FALLS > 0)) sky += L(', nieve en el suelo', ', snow on the ground');
HITS.forEach(function (h) { var pp = people[Number(h.id.split('#')[1])]; if (pp) if (pp.name) if (who.indexOf(pp.name) < 0) who.push(pp.name); });
if (shots[shotI]) if (shots[shotI].about) s = shots[shotI].about; else if (shots[shotI].room) { s = L('el cuarto de atrás de punch house: una mesa larga con ponches', 'the back room at punch house: one long table with bowls of punch'); }
if (!s) s = (ABOUT[SCN.id] || SCN.title) + '. ' + L('vista: ', 'view: ') + (shots[shotI] ? shots[shotI].n : '');
s += '. ' + (SCN.built.info.indoor ? '' : (NIGHT ? L('de noche', 'night') : (DUSK ? L('atardecer', 'dusk') : (PH.indexOf('day') > -1 ? L('de día', 'daytime') : L('amaneciendo', 'early light')))) + ', ' + sky + '. ') + (who.length ? L('aquí: ', 'here: ') + who.join(', ') + '.' : '');
}
if (!Object.is(cv.getAttribute('aria-label'), s)) cv.setAttribute('aria-label', s);
}
kept.addEventListener('click', function (ev) { ev.stopPropagation(); if (pending) return; if (mode.indexOf('end') > -1) return; if (SCN) if (shots[shotI]) if (shots[shotI].then) { if (Object.is(shots[shotI].then, 'cajita')) { talking = { id: 'cajita', name: ' ' }; node('cajita', 'mine'); return; } } talking = { id: 'clue', name: '' }; node('cajita', 'pocket'); });
var STUCK = 0;
function clueOn(dt) {
var on = flag('needcash') ? !(flag('done') || flag('askedlight') || flag('lent') || has('cash') || has('food') || has('band') || has('matches')) : false;
if (!on) { STUCK = 0; if (clue.style.display.indexOf('none') < 0) clue.style.display = 'none'; return; }
STUCK += dt; if (STUCK > 50) if (clue.style.display.indexOf('none') > -1) clue.style.display = 'inline-block';
}
clue.addEventListener('click', function (ev) { ev.stopPropagation(); if (pending) return; if (mode.indexOf('end') > -1) return; say('', L('(siempre hay gente afuera de punch house. a lo mejor alguien necesita un favor.)', '(there are always people outside punch house. maybe somebody needs a favor.)'), [['ok', null]]); talking = { id: 'clue', name: '' }; });
function talk(n) {
if (!n) return;
if (n.dj) { var nt = VEN.punch.cur; say(L('suena', 'now playing'), (nt ? nt.t : '…') + ' — victor internet', [[L('▶ escuchar en el sitio', '▶ listen on the site'), 'x|act:song'], [L('volver a la calle', 'back up to the street'), 'x|act:street'], [L('empezar de nuevo', 'start over'), 'x|act:reset']], 'victor'); talking = n; return; }
if (!n.name) return;
talking = n;
if (n.id.indexOf('friend') > -1) {
say('', L('(' + n.name + ' te saluda.)', '(' + n.name + ' waves.)'), (n.line ? [[L('leer su mensaje en el guestbook', 'read their guestbook note'), 'x|act:note']] : []).concat([['👋', null]]));
return;
}
if (!n.id.indexOf('cosa')) { talking = { id: 'cajita', name: n.name }; node('cajita', 'see' + n.slot); return; }   // one of the things in the trinket box
node(n.id, 'start');
}
function guestShot(pp) { var gc = frameOn([pp]); if (pp.view) { gc = wideCam(pp.view); gc.foc = pp.view[6]; } shots.push({ n: pp.name, cam: gc, who: [pp.id], tmp: people.indexOf(pp) + 1 }); return shots.length - 1; }
function closer(i) { var co = SCN.built.info.ps.corner; if (co) if (Object.is(shots[i].then, 'gato')) { var w = co.nearCat(); shots[i].cam = wideCam(w); shots[i].cam.foc = w[6]; } }
function approach(pp) {
if (pp.close) { var ci = -1; shots.forEach(function (s, i) { if (s.then) if (Object.is(s.then, pp.close)) ci = i; }); if (ci > -1) { closer(ci); cut(ci, { id: pp.close, name: shots[ci].n }); return; } }
var si = -1, fr = pp.id.indexOf('friend') > -1;
shots.forEach(function (s, i) { if (fr) { if (s.tmp) if (people[s.tmp - 1] ? !(people.indexOf(pp) - s.tmp + 1) : false) si = i; } else if (s.who) { if (s.who.indexOf(pp.id) > -1) si = i; } });
if (si > -1) { if (si - shotI) { cut(si, pp); return; } talk(pp); return; }
if (fr) { cut(guestShot(pp), pp); return; }
talk(pp);
}
function node(tree, key) {
var nd = trees[tree][key];
if (nd.call) nd = nd();
if (!nd) { hint(); return; }
if (nd.fx) nd.fx();
voice(nd.vo);
say(nd.who, nd.say, nd.opts.map(function (o) { return [o[0], o[1] ? tree + '|' + o[1] : null]; }), null, nd.icons);
}
function oneRep() {
var ps = SCN ? SCN.built.info.ps : null; if (!ps) return; if (!ps.rep) return; if (pending) return;
ps.rep(function (n) { if (!talking) return; if (talking.id.indexOf('barra') < 0) return; box.innerHTML = ''; box.appendChild(document.createTextNode(n < 2 ? '1 rep.' : n + ' reps.' + (n > 2 ? (n < 4 ? L(' nada mal.', ' not bad.') : (n > 9 ? (n < 11 ? L(' mírate nomás.', ' look at you.') : '') : '')) : ''))); });
}
function onBar() { return talking ? Object.is(talking.id, 'barra') : false; }
var pressT = 0;
function choose(next) {
if (!next) { if (performance.now() - swapT < 450) return; hint(); return; }
var parts = next.split('|'), tree = parts[0], key = parts[1]; if (performance.now() - swapT < 450) return;
var nowT = performance.now(), fast = nowT - pressT < 300; pressT = nowT; if (fast) if (!key.indexOf('take')) return;   // the second half of a double click never takes something you didn't mean to
if (key.indexOf('act:') > -1) {
var a = key.split(':')[1];
if (a.indexOf('cross') > -1) {
var vg2 = talking;
crossT = clock; box.innerHTML = ''; opts.innerHTML = '';
setTimeout(function () { if (!alive) return; say(L('tú', 'you'), 'en el nombre del padre, del hijo y del espíritu santo. amén.', [[L('ok', 'ok'), null]]); talking = vg2; }, 1800);
return;
}
if (a.indexOf('note') > -1) { var gn = talking; if (!gn) { hint(); return; } say('', L('en el guestbook de victor, ' + gn.name + ' escribió: ', 'in victor\'s guestbook, ' + gn.name + ' wrote: ') + '“' + gn.line.slice(0, 320) + (gn.line.length > 320 ? '…' : '') + '”', [['👋', null]]); talking = gn; return; }
if (a.indexOf('behind') > -1) { shots.forEach(function (s, i) { if (s.room) { talking = null; box.innerHTML = ''; opts.innerHTML = ''; cut(i, s.then ? { id: s.then, name: s.n } : null); } }); return; }
if (a.indexOf('back') > -1) { talking = null; box.innerHTML = ''; opts.innerHTML = ''; if (shots[shotI].room) turnView(1); return; }
if (a.indexOf('place') > -1) { if (pending) return; var wy = SCN.built.info.into || SCN.built.info.out; if (!wy) { hint(); return; } pending = { id: wy.id, spot: wy.spot }; fadeTo = 1; box.innerHTML = ''; opts.innerHTML = ''; return; }   // through a door, into another place
if (a.indexOf('rep') > -1) { oneRep(); return; }
if (a.indexOf('enter') > -1) { setFlag('done'); take('band'); steps(); pending = { id: 'punch', spot: '', inside: true }; fadeTo = 1; box.innerHTML = ''; opts.innerHTML = ''; return; }
if (a.indexOf('street') > -1) { pending = { id: 'allport', spot: 'victor' }; fadeTo = 1; return; }
if (a.indexOf('reset') > -1) { Qs.reset(); toMap(); return; }
if (a.indexOf('map') > -1) { toMap(); return; }
hint();
if (a.indexOf('song') > -1) { if (window.__vicOpenNext) window.__vicOpenNext(); }
if (a.indexOf('blog') > -1) { var okp = window.__vicOpenPost ? window.__vicOpenPost('vic-raylo') : false; if (!okp) { if (window.__vicOpenIndex) window.__vicOpenIndex(); } }
return;
}
node(tree, key);
}
function insideHello() {
var nt = VEN.punch.cur;
talking = { id: 'hello', name: 'punch house' };
say('punch house', L('abajo. victor internet + one. ', 'downstairs. victor internet + one. ') + (nt ? L('suena: ', 'playing: ') + nt.t + '.' : ''), [[L('quedarse', 'stay a while'), null], [L('volver a la calle', 'back up to the street'), 'x|act:street'], [L('empezar de nuevo', 'start over'), 'x|act:reset']]);
}
function endCard() {
mode = 'end';
where.textContent = 'punch house';
nav.style.display = 'none';
say('security', L('abajo suena victor internet + one. ahí nos vemos.', "victor internet + one, downstairs. see you in there."), [[L('▶ escuchar a victor', '▶ listen to victor'), 'x|act:song'], [L('volver a la calle', 'back to the street'), 'x|act:map'], [L('empezar de nuevo', 'start over'), 'x|act:reset']]);
}
var CLT = null, CLK = '';
function clouds(hor) {
if (WXN.est) return;   // the plain season sky, as it always was
var key = SKYK + PH + RAIN, over = SKYK.indexOf('over') > -1;
if (!CLT || CLK.indexOf(key) < 0) {
CLK = key; CLT = mk(512, 96); var x = CLT.getContext('2d'), r = rng(over ? 8 : 5), n, k, lit = hx(pal.hor), dk = hx(pal.top);
for (n = 0; n < (over ? 26 : 9); n++) { var cx2 = r() * 512, cy2 = over ? r() * 84 : 14 + r() * 56, sz = over ? 26 + r() * 40 : 12 + r() * 22; for (k = 0; k < 12; k++) { var u = (r() - 0.5) * 2, col = over ? mix(dk, r() < 0.5 ? [255, 255, 255] : [0, 0, 0], 0.13) : mix(lit, NIGHT ? dk : [255, 255, 255], 0.55 - (k % 3) * 0.2); x.globalAlpha = over ? 0.055 : (NIGHT ? 0.1 : 0.2); x.fillStyle = rgbs(col); [-512, 0, 512].forEach(function (o) { x.beginPath(); x.ellipse(cx2 + u * sz + o, cy2 + (r() - 0.5) * sz * 0.2 - (1 - u * u) * sz * 0.13, sz * (0.3 + 0.35 * (1 - u * u)), sz * (over ? 0.12 : 0.17), 0, 0, 7); x.fill(); }); } }
}
var ppr = 512 / 3.2, off = (((cam.yaw * ppr) % 512) + 512) % 512, sw = 2 * Math.atan(HW / FOC) * ppr, ht = 96 * W / sw * 0.8, top = hor - ht; g.globalAlpha = 1;
g.drawImage(CLT, off, 0, Math.min(sw, 512 - off), 96, 0, top, Math.min(sw, 512 - off) / sw * W, ht); if (off + sw > 512) g.drawImage(CLT, 0, 0, off + sw - 512, 96, (512 - off) / sw * W, top, (off + sw - 512) / sw * W, ht);
}
function sky() {
var hor = HH - Math.tan(cam.pitch) * FOC;
var sg = g.createLinearGradient(0, 0, 0, Math.max(1, hor + 4));
sg.addColorStop(0, pal.top); sg.addColorStop(1, pal.hor);
g.fillStyle = sg; g.fillRect(0, 0, W, Math.ceil(hor) + 4);
g.fillStyle = FOGS; g.fillRect(0, Math.floor(hor), W, H - Math.floor(hor));
if (SKYK.indexOf('clear') < 0) if (!FOGGY) clouds(hor);
if (NIGHT) if (SKYK.indexOf('over') < 0) if (!FOGGY) { var mdx = Math.cos(-0.9 - cam.yaw); if (mdx > 0.4) { var mxp = HW + Math.tan(Math.atan2(Math.sin(-0.9 - cam.yaw), mdx)) * FOC; g.fillStyle = '#e9e6cf'; g.beginPath(); g.arc(mxp, 22, 5, 0, 7); g.fill(); } }
var sk0 = SKYAT[SCN.id]; if (!FOGGY) backdrop(skyT, cam.x + (sk0 ? sk0[0] : -2400), sk0 ? cam.z + sk0[1] : 650, 900, 330, RAIN ? 0.5 + RAIN * 0.14 : (FALLS > 1 ? 0.8 : 0.5));
}
function gleam(x, y, z, r, col, a) {
var c = toCam([x, -y, z]); if (c[2] < 1.5) return; if (c[2] > 60) return; var p = scr(c), w = Math.max(1.5, Math.min(9, r * 0.4 / c[2] * FOC)), h = w * 4 + 6, k = a * 0.5 * (1 - fogAt(c[2]) * 0.6); if (p[0] < -w || p[0] > W + w) return;
var gr = g.createLinearGradient(0, p[1] - h, 0, p[1] + h); gr.addColorStop(0, 'rgba(' + col + ',0)'); gr.addColorStop(0.45, 'rgba(' + col + ',' + k.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(p[0] - w / 2, p[1] - h, w, h * 2); g.globalAlpha = 0.5; g.fillRect(p[0] - w, p[1] - h * 0.7, w * 2, h * 1.4); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function under(dry, x, y, z) { return dry ? dry.some(function (b) { return x > b[0] ? (x < b[1] ? (y < b[2] ? (z > b[3] ? z < b[4] : false) : false) : false) : false; }) : false; }
function rainfall(E, dry, road) {
var n = Math.floor((RAIN > 2 ? 220 : (RAIN > 1 ? 160 : 80)) * (LOWQ ? 0.5 : (HEAVY ? 0.5 : 1))), len = RAIN > 1 ? 0.42 : 0.28, i, q, y, x, z, c, p, c2, p2; g.fillStyle = NIGHT ? 'rgba(168,184,212,0.30)' : (DUSK ? 'rgba(196,196,214,0.32)' : 'rgba(226,234,242,0.42)');
for (i = 0; i < n; i++) {
q = RAINP[i]; y = (q[1] - clock * (9 + q[3] * 2)) % 11; if (y < 0) y += 11; x = cam.x + cyaw * q[0] - syaw * q[2]; z = cam.z + syaw * q[0] + cyaw * q[2]; if (dry) if (under(dry, x, y, z)) continue;
c = toCam([x, y, z]); if (c[2] < 0.8) continue; p = scr(c); c2 = toCam([x + 0.03, y + len, z]); p2 = scr(c2); if (p[0] < 0 || p[0] > W - 1 || p[1] < 0 || p2[1] > H - 1) continue;
if (E) if (E.depth(p[0], Math.min(H - 1, p[1])) < c[2]) continue;
var h = Math.max(2, p[1] - p2[1]), hf = h / 2; g.fillRect(p[0] | 0, (p2[1] + hf) | 0, 1, hf + 1); g.fillRect(p2[0] | 0, p2[1] | 0, 1, hf);
}
g.fillStyle = NIGHT ? 'rgba(170,188,220,0.34)' : 'rgba(236,242,248,0.5)';
for (i = 0; i < n / 3; i++) {
q = RAINP[i]; var b = clock * 3.2 + q[3] * 9, sd = Math.floor(b), fr = b - sd, u = Math.sin(sd * 12.9 + i * 78.2) * 43758.5, v = Math.sin(sd * 39.3 + i * 11.1) * 24634.6; u -= Math.floor(u); v -= Math.floor(v); var f = 1.6 + u * u * 16, sd2 = (v - 0.5) * f * 1.3; x = cam.x + cyaw * f - syaw * sd2; z = cam.z + syaw * f + cyaw * sd2;
[road < 0 ? 0 : CURB, road < 0 ? road : 0].forEach(function (gy) { if (dry) if (under(dry, x, gy + 0.1, z)) return; c = toCam([x, gy + 0.02, z]); if (c[2] < 1) return; p = scr(c); if (p[0] < 1 || p[0] > W - 3 || p[1] < 0 || p[1] > H - 1) return; if (E) { if (Math.abs(E.depth(p[0], p[1]) - c[2]) > c[2] * 0.03) return; } else if (gy > 0) return; var w = 1 + Math.floor(fr * 3 * (c[2] < 5 ? 1 : 0.5)); g.globalAlpha = 1 - fr; g.fillRect(p[0] - w, p[1] | 0, 1, 1); g.fillRect(p[0] + w, p[1] | 0, 1, 1); if (fr < 0.35) g.fillRect(p[0] | 0, (p[1] | 0) - 1, 1, 1); g.globalAlpha = 1; });
}
}
function umbrella(pp, i) { if (!pp.body) return; if (!(['civ', 'line', 'g'].filter(function (k) { return !pp.id.indexOf(k); }).length > 0)) return; if (i % 5 > 2) return; if (!(['stand', 'pockets', 'cold', 'talk', 'hug', 'crossed', 'phone', 'chat', 'wait'].indexOf(pp.body.pose) > -1)) return; if (pp.roof) return; pp.body.pose = 'brolly'; pp.mesh = null; }
function snowfall(E, dry) {
g.fillStyle = 'rgba(245,248,252,0.9)';
for (var q2 = 0, qn = SNOWP.length * (FALLS > 2 ? 1 : (FALLS > 1 ? 0.8 : 0.5)); q2 < qn; q2++) {
var sp3 = SNOWP[q2];
var yy = (sp3[1] - clock * (0.7 + sp3[3] * 0.5)) % 12; if (yy < 0) yy += 12;
var wxp = cam.x + cyaw * (sp3[0] + 4) - syaw * sp3[2], wzp = cam.z + syaw * (sp3[0] + 4) + cyaw * sp3[2] + Math.sin(clock + sp3[3] * 6) * 0.3;
if (dry) if (under(dry, wxp, yy, wzp)) continue;
var c3 = toCam([wxp, yy, wzp]);
if (c3[2] < NEAR) continue;
var p3 = scr(c3); var sz = c3[2] < 6 ? 2 : 1;
if (E) { if (p3[0] < 0 || p3[0] > W - 1 || p3[1] < 0 || p3[1] > H - 1) continue; if (E.depth(p3[0], p3[1]) < c3[2]) continue; }
g.fillRect(p3[0], p3[1], sz, sz);
}
}
function frame() {
var t0 = performance.now();
HITS = []; VIS = [];
setCam();
if (SCN.built.info.ps) { framePS(); post(0.09); var ms0 = performance.now() - t0; slow = slow * 0.95 + ms0 * 0.05; if (slow > 27) HEAVY = true; return; }
var INDOOR = SCN ? !!SCN.built.info.indoor : false;
if (INDOOR) { g.fillStyle = FOGS; g.fillRect(0, 0, W, H); }
else sky();
var gl = [];
for (var i = 0; i < GROUND.length; i++) { var q = GROUND[i]; if (!visible(q)) continue; gl.push([Math.hypot(q.c[0] - cam.x, q.c[2] - cam.z) + q.bias, q]); }
gl.sort(function (a, b2) { return b2[0] - a[0]; });
for (var j = 0; j < gl.length; j++) drawQuad(gl[j][1], gl[j][0]);
if (WET) if (!INDOOR) if (LIGHTS) { GLOW.forEach(function (q) { gleam(q.x, q.y, q.z, q.r, q.col, q.a); }); MOV.forEach(function (m) { gleam(m.x + m.dir * m.len / 2, 0.7, m.z, 0.9, '255,244,214', 0.8); gleam(m.x - m.dir * m.len / 2, 0.7, m.z, 0.6, '255,40,40', 0.6); }); }
var L2 = [];
for (var k = 0; k < QUADS.length; k++) { var o = QUADS[k]; if (!visible(o)) continue; L2.push([farDepth(o.p) - 0.05, 0, o]); }
for (var f2 = 0; f2 < FLATS.length; f2++) { var fo = FLATS[f2]; if (!visible(fo)) continue; var dfo = depthOf(fo.c); if (fo.r < dfo * 0.006) continue; L2.push([dfo, 1, fo]); }
PARKED.forEach(function (pc) { if (Math.abs(pc.x - cam.x) > FFAR) return; pc.faces.forEach(function (fc) { if (visible(fc)) L2.push([depthOf(fc.c), 1, fc]); }); });
for (var s2 = 0; s2 < SPR.length; s2++) { var sp2 = SPR[s2]; var dxs = sp2.x - cam.x, fw2 = dxs * cyaw + (sp2.z - cam.z) * syaw; if (fw2 < 0) continue; if (Math.abs(-dxs * syaw + (sp2.z - cam.z) * cyaw) - sp2.w > fw2 * TANH + 1) continue; if (Math.hypot(dxs, sp2.z - cam.z) > FFAR) continue; L2.push([depthOf([sp2.x, sp2.y, sp2.z]), 2, sp2]); }
for (var gi = 0; gi < GLOW.length; gi++) { var go2 = GLOW[gi]; L2.push([depthOf([go2.x, go2.y, go2.z]) - 0.5, 3, go2]); }
var posed = 0, LAMPLIT = NIGHT ? true : DUSK, dl = 1 - DARK, camP = { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, foc: FOC };
PSE().fog(40, 300);
people.forEach(function (pp) {
L2.push([depthOf([pp.x, 0, pp.z]) + 0.4, 4, { x: pp.x, z: pp.z, r: 0.42 }]);
var pq = toCam([pp.x, 1, pp.z]); if (pq[2] < 0.5) return; if (pq[2] > 70) return; if (Math.abs(pq[0]) > pq[2] * 0.7 + 1.8) return;
var far = pq[2] > 9, age = clock - pp.at, fresh = pp.mesh ? age < 0 : true;
if (fresh ? true : age > (far ? 0.14 : 0.066)) { if (fresh ? true : posed < 3) { posed++; pose(pp, LAMPLIT ? (pp.lamps || [{ p: [pp.x + 0.7, 3.1, pp.z + 1.7], c: [2.3, 1.6, 0.95], r: 5 }]) : [{ p: [pp.x - 40, 60, pp.z + 60], c: [0.75, 0.72, 0.66], r: 900 }], LAMPLIT ? { c: [0.26, 0.25, 0.32], up: [0, 0, 0], dn: [0.05, 0.05, 0.07] } : { c: [0.55 * dl, 0.57 * dl, 0.62 * dl], up: [0, 0, 0], dn: [0.12, 0.12, 0.13] }, CURB, far); } }
var ha = scr(toCam([pp.x, CURB + pp.hh + 0.05, pp.z])), hb = scr(toCam([pp.x, CURB, pp.z])), sc4 = FOC / pq[2], wd = (pp.body.cart ? 2.1 : 0.85) * sc4;
var rx0 = Math.max(0, Math.floor(hb[0] - wd)), rx1 = Math.min(W, Math.ceil(hb[0] + wd)), ry0 = Math.max(0, Math.floor(ha[1] - (pp.body.cart ? 0.8 : 0.45) * sc4)), ry1 = Math.min(H, Math.ceil(hb[1] + 0.4 * sc4) + 2);
if (rx1 - rx0 < 1 || ry1 - ry0 < 1) return;
if (!pp.lay) pp.lay = mk(W, H);
var lx = pp.lay.getContext('2d'); lx.clearRect(rx0, ry0, rx1 - rx0, ry1 - ry0); lx.drawImage(PSE().layer(pp.mesh, camP, [rx0, ry0, rx1, ry1]), rx0, ry0, rx1 - rx0, ry1 - ry0, rx0, ry0, rx1 - rx0, ry1 - ry0);
L2.push([depthOf([pp.x, 0, pp.z]), 5, [pp.lay, rx0, ry0, rx1 - rx0, ry1 - ry0]]);
if (pp.ember) { L2.push([depthOf(pp.ember) - 0.05, 3, { x: pp.ember[0], y: pp.ember[1], z: pp.ember[2], r: 0.06, col: '255,110,40', a: 0.6 + Math.sin(clock * 3) * 0.3 }]); if (Math.random() < 0.05) SMOKE.push({ x: pp.ember[0], y: pp.ember[1] + 0.03, z: pp.ember[2], t: 0 }); }
if (!pp.name) { VIS.push([pp, hb[0], ha[1], pq[2]]); return; }
var hw4 = Math.max(TOUCH ? 12 : 8, 0.42 * sc4); HITS.push({ id: pp.id + '#' + people.indexOf(pp), x0: hb[0] - hw4, y0: ha[1] - 4, x1: hb[0] + hw4, y1: hb[1] + 4, px: hb[0], py: ha[1], d: pq[2] });
});
SMOKE.forEach(function (sm) { L2.push([depthOf([sm.x, sm.y, sm.z]), 2, { img: puffT, x: sm.x + Math.sin(sm.t * 2) * 0.1, y: sm.y + sm.t * 0.35, z: sm.z, w: 0.12 + sm.t * 0.12, h: 0.12 + sm.t * 0.12 }]); });
MOV.forEach(function (m) {
L2.push([depthOf([m.x, 0, m.z]) + 1.5, 4, { x: m.x, z: m.z, r: m.len * 0.55 }]);
if (m.kind.indexOf('bus') > -1) {
var x0 = m.x - m.len / 2, x1 = m.x + m.len / 2, z0 = m.z - 1.3, z1 = m.z + 1.3;
var qa = { img: busSide, p: [[x0, 0.3, z1], [x1, 0.3, z1], [x1, 3.4, z1], [x0, 3.4, z1]], uv: [[0, busSide.height], [busSide.width, busSide.height], [busSide.width, 0], [0, 0]], c: [m.x, 1.8, z1], r: 6.5, cull: true, w: m.len, h: 3.1 };
var qb = { img: busSide, p: [[x1, 0.3, z0], [x0, 0.3, z0], [x0, 3.4, z0], [x1, 3.4, z0]], uv: [[0, busSide.height], [busSide.width, busSide.height], [busSide.width, 0], [0, 0]], c: [m.x, 1.8, z0], r: 6.5, cull: true, w: m.len, h: 3.1 };
L2.push([depthOf(qa.c), 0, qa]); L2.push([depthOf(qb.c), 0, qb]);
var fl3 = []; boxF(x0, x1, 3.4, 3.5, z0, z1, '#dfe3e6', fl3);
flat('#2a3646', [[x1, 0.3, z1], [x1, 0.3, z0], [x1, 3.4, z0], [x1, 3.4, z1]], { list: fl3 }); flat('#2a3646', [[x0, 0.3, z0], [x0, 0.3, z1], [x0, 3.4, z1], [x0, 3.4, z0]], { list: fl3 });
fl3.forEach(function (fc) { L2.push([depthOf(fc.c), 1, fc]); });
} else if (m.kind.indexOf('low') > -1) {
var fl5 = []; lowrider(m, fl5); fl5.forEach(function (fc) { L2.push([depthOf(fc.c), 1, fc]); });
} else {
var fl4 = []; carBoxes(m.x, m.z, m.col, fl4, m.len, m.dir, 0);
fl4.forEach(function (fc) { L2.push([depthOf(fc.c), 1, fc]); });
}
if (LIGHTS) { var hx3 = m.x + m.dir * m.len / 2; L2.push([depthOf([hx3, 0.7, m.z]) - 0.3, 3, { x: hx3, y: 0.7, z: m.z - 0.6, r: 1.1, col: '255,244,214', a: 0.7 }]); L2.push([depthOf([hx3, 0.7, m.z]) - 0.3, 3, { x: hx3, y: 0.7, z: m.z + 0.6, r: 1.1, col: '255,244,214', a: 0.7 }]); var tx3 = m.x - m.dir * m.len / 2; L2.push([depthOf([tx3, 0.7, m.z]) - 0.3, 3, { x: tx3, y: 0.7, z: m.z, r: 0.8, col: '255,40,40', a: 0.5 }]); }
});
if (SCN.train) {
var tt = clock % 45;
if (tt < 9) { var trk = [], tz = -80 + tt * 18; for (var car = 0; car < 4; car++) { var z0c = tz + car * 15; boxF(-1.5, 1.5, 8.4, 11.4, z0c, z0c + 14, '#c9ced3', trk, 0.85); boxF(-1.52, 1.52, 9.8, 10.1, z0c, z0c + 14, '#e84393', trk, 0.85); } trk.forEach(function (fc) { if (visible(fc)) L2.push([depthOf(fc.c), 1, fc]); }); }
}
if (SCN.fish) SCN.fish.forEach(function (fh) {
var u = (Math.sin(clock * fh.v + fh.ph) + 1) / 2, dir = Math.cos(clock * fh.v + fh.ph) > 0 ? 1 : -1;
var fx3 = fh.x0 + u * (fh.x1 - fh.x0), fy3 = fh.y + Math.sin(clock * 1.3 + fh.ph * 2) * 0.04, fz3 = fh.z, ln = fh.s;
var body = { col: fh.col, p: [[fx3 - ln * dir, fy3, fz3], [fx3, fy3 + ln * 0.45, fz3], [fx3 + ln * dir, fy3, fz3], [fx3, fy3 - ln * 0.45, fz3]], c: [fx3, fy3, fz3], r: 0.2, cull: false, lit: true };
var tail = { col: fh.col2, p: [[fx3 - ln * dir, fy3, fz3], [fx3 - ln * 1.6 * dir, fy3 + ln * 0.4, fz3], [fx3 - ln * 1.6 * dir, fy3 - ln * 0.4, fz3], [fx3 - ln * dir, fy3, fz3]], c: [fx3, fy3, fz3], r: 0.2, cull: false, lit: true };
L2.push([depthOf(body.c) - 0.4, 1, body]); L2.push([depthOf(tail.c) - 0.4, 1, tail]);
});
if (SCN.flick) SCN.flick.forEach(function (fl) { L2.push([depthOf([fl.x, fl.y, fl.z]) - 0.5, 3, { x: fl.x + Math.sin(clock * fl.v + fl.ph) * fl.dx, y: fl.y, z: fl.z, r: fl.r, col: fl.col, a: fl.a * (0.7 + 0.3 * Math.sin(clock * fl.v * 1.7 + fl.ph)) + (fl.beat ? Math.max(0, Math.sin(clock * 3.9 * 2 + fl.ph)) * fl.beat : 0) }]); });
PP.forEach(function (p) {
var sway = Math.sin(clock * 2 + p.ph) * 0.12;
var f5 = { col: p.col, p: [[p.x - 0.01, p.y, p.z - 0.3], [p.x - 0.01 + sway, p.y - 0.42, p.z - 0.3], [p.x - 0.01 + sway, p.y - 0.42, p.z + 0.3], [p.x - 0.01, p.y, p.z + 0.3]], c: [p.x, p.y, p.z], r: 0.5, cull: false };
L2.push([depthOf(f5.c), 1, f5]);
});
L2.sort(function (a, b2) { return b2[0] - a[0]; });
for (var n = 0; n < L2.length; n++) {
var it = L2[n], ty = it[1];
if (ty < 1) drawQuad(it[2], it[0]); else if (ty < 2) drawFlat(it[2], it[0]); else if (ty < 3) drawSprite(it[2], it[0]); else if (ty < 4) drawGlow(it[2]); else if (ty < 5) drawShadow(it[2]); else { var ly = it[2]; g.drawImage(ly[0], ly[1], ly[2], ly[3], ly[4], ly[1], ly[2], ly[3], ly[4]); }
}
if (!INDOOR) { if (FALLS) snowfall(); if (RAIN) rainfall(); }
post();
var ms = performance.now() - t0;
slow = slow * 0.95 + ms * 0.05;
if (slow > 30) LOWQ = true;
}
function depthOf(c) { var c2 = toCam(c); return c2[2]; }
function farDepth(ps) { var m = -1e9; for (var i = 0; i < ps.length; i++) { var d = toCam(ps[i])[2]; if (d > m) m = d; } return m; }
var NZF = [], nzi = 0;
for (var nf = 0; nf < 4; nf++) {
var nc = mk(W, H), nx2 = nc.getContext('2d'), im = nx2.createImageData(W, H), dd2 = im.data;
for (var py = 0; py < H; py++) for (var pxx = 0; pxx < W; pxx++) {
var v = 128 + (BAYER[(pxx & 3) + ((py & 3) << 2)] - 7.5) * 4.2 + (Math.random() - 0.5) * 22, k3 = (py * W + pxx) * 4;
dd2[k3] = dd2[k3 + 1] = dd2[k3 + 2] = cl3(v); dd2[k3 + 3] = 255;
}
nx2.putImageData(im, 0, 0); NZF.push(nc);
}
function post(grain) {
g.globalCompositeOperation = 'overlay'; g.globalAlpha = grain || 0.2;
g.drawImage(NZF[(nzi++ >> 1) & 3], 0, 0);
g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
dg.imageSmoothingEnabled = false;
dg.drawImage(buf, 0, 0, DW, DH);
dg.drawImage(scan, 0, 0);
hud();
}
var AMBL = { cur: null, next: 7, was: [], q: null };
function canTalk(pp) { if (pp.name) return false; return !(['civ', 'line', 'rider', 'park', 'g', 'f'].filter(function (k) { return !pp.id.indexOf(k); }).length < 1); }
function lineOk(w) {
var hot = T.mo > 5 ? T.mo < 9 : false, wk = T.wd.indexOf('Fri') > -1 ? true : (T.wd.indexOf('Sat') > -1 ? true : T.wd.indexOf('Sun') > -1), F3 = { day: !NIGHT, night: NIGHT, late: T.h > 22 ? true : T.h < 4, early: T.h > 4 ? T.h < 11 : false, cold: COLD, hot: hot, snow: SNOW, snowing: FALLS > 0, rain: RAIN > 0, wet: WET, fog: FOGGY, clear: SKYK.indexOf('clear') > -1, gray: GRAY, wknd: wk, penny: pennyOpen(T) };
return !w || w.split(' ').every(function (k) { return k.charAt(0).indexOf('!') < 0 ? F3[k] : !F3[k.slice(1)]; });
}
function overhear() {
var B = window.__vicLines, id = SCN ? SCN.id : ''; if (!B) return;
var ok = VIS.filter(function (v) { return v[1] > W * 0.12 ? (v[1] < W * 0.88 ? (v[2] > 14 ? v[2] < H * 0.88 : false) : false) : false; }).filter(function (v) { return canTalk(v[0]); }); if (!ok.length) return;
var v = ok[Math.floor(Math.random() * ok.length)], mate = null, best = 1.5;
ok.forEach(function (o) { var d = Math.hypot(o[0].x - v[0].x, o[0].z - v[0].z); if (d > 0.05) if (d < best) { best = d; mate = o[0]; } });
var own = (B[id] || []).filter(function (l) { return lineOk(l[0]); }), any = SCN.built.info.indoor ? [] : B.street.filter(function (l) { return lineOk(l[0]); }), pool = own.length ? (Math.random() < 0.6 ? own : any) : any; if (!pool.length) pool = own.length ? own : any;
pool = pool.filter(function (l) { if (AMBL.was.indexOf(l[1]) > -1) return false; return l[3] ? !!mate : true; }); if (!pool.length) { AMBL.was = AMBL.was.slice(-3); return; }
var ln = pool[Math.floor(Math.random() * pool.length)]; AMBL.was.push(ln[1]); if (AMBL.was.length > 26) AMBL.was.shift();
caption(v[0], L(ln[1], ln[2] || ln[1])); AMBL.q = ln[3] ? [mate, L(ln[3], ln[4] || ln[3])] : null;
}
function caption(pp, s, wait) { var t0 = clock + (wait || 0); AMBL.cur = { pp: pp, s: s, t0: t0, t1: t0 + 2.4 + s.length * 0.055, rows: null }; }
function ambient() {
var a = AMBL.cur, off = talking ? true : (pending ? true : fade > 0.2); if (mode.indexOf('scene') < 0) off = true;
if (off) { AMBL.cur = null; AMBL.q = null; AMBL.next = Math.max(AMBL.next, clock + 5); return; }
if (!a) { if (clock > AMBL.next) { AMBL.next = clock + 1.5; overhear(); if (AMBL.cur) AMBL.next = AMBL.cur.t1 + 11 + Math.random() * 14; } return; }
if (clock > a.t1) { AMBL.cur = null; if (AMBL.q) { var q = AMBL.q; AMBL.q = null; caption(q[0], q[1], 0.5 + Math.random() * 0.6); AMBL.next = AMBL.cur.t1 + 12 + Math.random() * 14; } return; }
var v = VIS.filter(function (o) { return !(people.indexOf(o[0]) - people.indexOf(a.pp)); })[0]; if (!v) { if (clock - a.t0 > 0.4) { AMBL.cur = null; AMBL.q = null; } return; }
var sx = DW / W, css = cv.clientWidth || DW, fs = Math.round(Math.max(12, Math.min(23, 12.5 * DW / css))), x = v[1] * sx, y = v[2] * sx - 9;
dg.font = 'bold ' + fs + 'px "Courier New",Courier,monospace'; dg.textAlign = 'center'; dg.textBaseline = 'alphabetic';
if (!a.rows) { a.rows = ['']; a.s.split(' ').forEach(function (w) { var n = a.rows.length - 1, j = a.rows[n] ? a.rows[n] + ' ' + w : w; if (dg.measureText(j).width > Math.min(DW * 0.42, fs * 15)) if (a.rows[n]) { a.rows.push(w); return; } a.rows[n] = j; }); a.w = Math.max.apply(null, a.rows.map(function (r) { return dg.measureText(r).width; })); }
var k = Math.min(1, (clock - a.t0) / 0.25, (a.t1 - clock) / 0.35), lh = fs + 2, hh = a.rows.length * lh + 5; x = Math.max(a.w / 2 + 10, Math.min(DW - a.w / 2 - 10, x)); y = Math.max(hh + 6, y);
var keep = HITS.filter(function (h) { var pp = people[Number(h.id.split('#')[1])]; return pp ? (pp.name ? h.d < 19 : false) : false; }).map(function (h) { var mx = (h.x0 + h.x1) / 2 * sx, my = h.y0 * sx; return [mx - 13, my - 22, mx + 13, my + Math.min(40, (h.y1 - h.y0) * sx * 0.22)]; });
function clash(q) { var X0 = x + q[0] - a.w / 2 - 6, X1 = X0 + a.w + 12, Y1 = y + q[1], Y0 = Y1 - hh; if (X0 < 3 || X1 > DW - 3 || Y0 < 3 || Y1 > DH - 3) return true; return keep.some(function (r) { return X0 < r[2] ? (X1 > r[0] ? (Y0 < r[3] ? Y1 > r[1] : false) : false) : false; }); }
if (a.off ? clash(a.off) : true) { var sd = a.w / 2 + 24, OF = [[0, 0], [0, -20], [0, -40], [sd * 0.5, 0], [-sd * 0.5, 0], [sd, 0], [-sd, 0], [sd, -30], [-sd, -30], [0, -70], [sd * 1.5, -10], [-sd * 1.5, -10]].filter(function (q) { return !clash(q); }); if (!OF.length) { AMBL.cur = null; AMBL.q = null; return; } a.off = OF[0]; }   // no room anywhere: better unsaid
x += a.off[0]; y += a.off[1]; a.at = [x - a.w / 2 - 6, y - hh, x + a.w / 2 + 6, y]; a.keep = keep;
dg.globalAlpha = Math.max(0, k) * 0.62; dg.fillStyle = '#0b0a0d'; dg.fillRect(Math.round(x - a.w / 2 - 6), Math.round(y - hh), Math.round(a.w + 12), hh); dg.globalAlpha = Math.max(0, k); dg.fillStyle = '#f3efe4';
a.rows.forEach(function (r, i) { dg.fillText(r, Math.round(x), Math.round(y - hh + (i + 1) * lh - 2)); }); dg.globalAlpha = 1;
}
function hud() {
ambient();
var sx = DW / W;
HITS.forEach(function (h) {
var pp = people[Number(h.id.split('#')[1])];
if (!pp) return; if (!pp.name) return;
if (h.d > 18) return;
var hv = !(hover - Number(h.id.split('#')[1]));
var tx2 = (h.x0 + h.x1) / 2 * sx, ty2 = h.y0 * sx - 6;
dg.textAlign = 'center';
if (hv) {
dg.font = 'bold 12px "Courier New",Courier,monospace';
dg.fillStyle = 'rgba(0,0,0,0.7)'; dg.fillText(pp.name, tx2 + 1, ty2 + 1);
dg.fillStyle = '#fff'; dg.fillText(pp.name, tx2, ty2);
} else if (!talking) {
dg.font = 'bold 12px "Courier New",monospace';
dg.fillStyle = '#ffd34d'; dg.fillText('▼', tx2, ty2 + Math.sin(clock * 4 + h.x0) * 2);
}
});
}
var endImg = null;
function drawEnd() {
if (!endImg) {
endImg = mk(DW, DH); var x = endImg.getContext('2d');
F(x, '#050505', 0, 0, DW, DH);
x.textAlign = 'center'; x.fillStyle = '#f2f2f2';
x.font = 'bold 26px "Courier New",Courier,monospace'; x.fillText('VICTOR INTERNET + ONE', DW / 2, DH / 2 - 14);
x.font = '15px "Courier New",Courier,monospace'; x.fillStyle = '#b8b8b8'; x.fillText(L('punch house · abajo de thalia hall', 'punch house · under thalia hall'), DW / 2, DH / 2 + 16);
x.fillStyle = '#ff6a1a'; if (beforeSet(T)) x.fillText(L('jueves 14 de enero', 'thursday, jan 14'), DW / 2, DH / 2 + 40);
}
dg.drawImage(endImg, 0, 0);
dg.drawImage(scan, 0, 0);
}
var SNDB = window.__vicStreetSnd || (document.querySelector('script[src*="street.js"]') ? 'sound/' : '');
var VOX = window.__vicStreetVoice || (SNDB ? (window.__vicStreetSnd ? SNDB.replace(/sound\/?$/, '') + 'voice/' : 'voice/') : '');
var AMB = SNDB, ambs = {}, ambStarted = false, sfxOn = 0, AC = null, BUF = {}, WAIT = {}, ambF = null;
var BUSY = { allport: 1, whistle: 1, pink: 1 };
function acUnlock() {
try {
if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); }
if (AC.state.indexOf('running') < 0) { if (AC.resume) AC.resume(); }
var sb = AC.createBuffer(1, 1, 22050), ss = AC.createBufferSource(); ss.buffer = sb; ss.connect(AC.destination); ss.start(0);
} catch (e) {}
}
function getBuf(url, cb) {
if (!AC) return;
if (BUF[url]) { cb(BUF[url]); return; }
if (WAIT[url]) { WAIT[url].push(cb); return; }
WAIT[url] = [cb];
try {
fetch(url).then(function (r) { if (!r.ok) throw new Error('x'); return r.arrayBuffer(); }).then(function (ab) {
AC.decodeAudioData(ab, function (bf) { BUF[url] = bf; var l = WAIT[url]; WAIT[url] = null; l.forEach(function (f) { f(bf); }); }, function () { WAIT[url] = null; });
}).catch(function () { WAIT[url] = null; });
} catch (e) { WAIT[url] = null; }
}
function play(bf, vol, off, dur) {
var src = AC.createBufferSource(), gn = AC.createGain();
src.buffer = bf; gn.gain.value = vol; src.connect(gn); gn.connect(AC.destination);
if (dur) { var now = AC.currentTime; gn.gain.setValueAtTime(vol, now + dur - 0.25); gn.gain.linearRampToValueAtTime(0, now + dur); src.start(0, off || 0, dur); }
else src.start(0, off || 0);
return src;
}
function ambStart() {
acUnlock();
if (!AC) return;
venStart();
if (!SNDB) return; if (ambStarted) return; ambStarted = true;
ambF = AC.createBiquadFilter(); ambF.type = 'lowpass'; ambF.frequency.value = 20000; ambF.connect(AC.destination);
['amb_street_loop', 'amb_busy_loop'].forEach(function (k) {
var gn = AC.createGain(); gn.gain.value = 0; gn.connect(ambF);
ambs[k] = { g: gn, v: 0 };
getBuf(SNDB + k + '.mp3', function (bf) { if (!alive) return; var src = AC.createBufferSource(); src.buffer = bf; src.loop = true; src.connect(gn); src.start(0, Math.random() * bf.duration); ambs[k].src = src; });
});
if (VOX) ['raylo_yaya_1', 'raylo_yaya_2', 'raylo_yaya_3', 'raylo_yaya_4', 'raylo_yaya_5', 'raylo_yaya_6'].forEach(function (id) { getBuf(VOX + id + '.mp3', function () {}); });
}
function steps() {
if (!SNDB) return; if (!SOUND) return; if (!ambStarted) return;
getBuf(SNDB + 'sfx_steps.mp3', function (bf) { if (!SOUND) return; play(bf, NIGHT ? 0.45 : 0.7, Math.random() * Math.max(0, bf.duration - 2), 1.6); });
}
function sfx(name, vol) {
if (!SNDB) return; if (!SOUND) return; if (!ambStarted) return; if (sfxOn > 2) return;
sfxOn++;
getBuf(SNDB + name + '.mp3', function (bf) { var src = play(bf, clamp(vol, 0, 1)); src.onended = function () { sfxOn--; }; });
setTimeout(function () { sfxOn = Math.max(0, sfxOn - 1); }, 9000);
}
var vq = [], vSrc = null, vGen = 0, talkingNow = false;
function voice(list) {
vGen++;
if (vSrc) { try { vSrc.onended = null; vSrc.stop(); } catch (e) {} vSrc = null; }
vq = []; talkingNow = false;
if (!VOX) return; if (!SOUND) return; if (!list) return; if (!AC) return;
vq = list.slice(); nextVoice(vGen);
}
function nextVoice(gen) {
if (gen - vGen) return;
if (!vq.length) { talkingNow = false; vSrc = null; return; }
var id = vq.shift();
talkingNow = true;
getBuf(VOX + id + '.mp3', function (bf) { if (gen - vGen) return; vSrc = play(bf, 1); vSrc.onended = function () { nextVoice(gen); }; });
}
if (!AMB) { if (!VOX) soundBtn.style.display = 'none'; }
var TRACKS = window.__vicStreetTracks || [
{ t: 'inocente', u: 'https://freight.cargo.site/m/D3277620335378481949257412402074/inocente.mp3' },
{ t: 'rest of your life', u: 'https://freight.cargo.site/m/V3277620335396928693331121953690/rest-of-your-life_Master_11Mil.mp3' },
{ t: 'sin ti', u: 'https://freight.cargo.site/m/U3277620335415375437404831505306/sin-ti.mp3' }
];
var VEN = { punch: { last: -1, vol: 0, cut: 400 }, whistle: { last: -1, vol: 0, cut: 400 } };
function venPick(v) {
var i = 0, n = 0;
do { i = Math.floor(Math.random() * TRACKS.length); n++; } while (TRACKS.length > 1 ? (!(i - v.last) ? n < 30 : false) : false);
v.last = i; return TRACKS[i];
}
function venMake(v) {
var el = new Audio(); el.preload = 'auto';
if (!v.noCors) el.crossOrigin = 'anonymous';
v.el = el; v.wa = false;
if (!v.noCors) { if (AC) { try { if (!v.f) { v.f = AC.createBiquadFilter(); v.f.type = 'lowpass'; v.f.frequency.value = 400; v.f.Q.value = 0.6; v.g = AC.createGain(); v.g.gain.value = 0; v.f.connect(v.g); v.g.connect(AC.destination); } AC.createMediaElementSource(el).connect(v.f); v.wa = true; } catch (e) { v.wa = false; } } }
el.addEventListener('loadedmetadata', function () { if (v.mid) { v.mid = false; try { el.currentTime = el.duration * (0.3 + Math.random() * 0.3); } catch (e) {} } });
el.addEventListener('ended', function () { venLoad(v, false); });
el.addEventListener('error', function () { if (!alive) return; if (v.noCors) return; v.noCors = true; v.el = null; venMake(v); venLoad(v, true); });
el.volume = v.wa ? 1 : 0;
}
function venLoad(v, mid) {
if (!v.el) return;
v.cur = venPick(v); v.mid = mid;
v.el.src = v.cur.u;
var pr = v.el.play(); if (pr) { if (pr.catch) pr.catch(function () {}); }
}
function venStart() {
if (!TRACKS.length) return;
Object.keys(VEN).forEach(function (k) { var v = VEN[k]; if (v.el) return; venMake(v); venLoad(v, true); });
}
var beoPrev = -1;
function beoFade(down) {
try {
if (!window.__vicGetVol) return;
if (down) { if (beoPrev < 0) beoPrev = window.__vicGetVol(); }
var from = window.__vicGetVol(), to = down ? 0 : (beoPrev < 0 ? from : beoPrev), k = 0;
var iv = setInterval(function () { k++; window.__vicSetVol(from + (to - from) * k / 12); if (k > 11) clearInterval(iv); }, 70);
if (!down) beoPrev = -1;
} catch (e) {}
}
beoFade(true);
function venStep(dt) {
var sn = SCN ? SCN.id : '', shn = shots.length ? String(shots[shotI].n) : '';
var ph2 = !(T.h < 17) ? true : T.h < 2;
Object.keys(VEN).forEach(function (k) {
var v = VEN[k], want = 0, cut = 420;
if (mode.indexOf('scene') > -1) {
if (k.indexOf('punch') > -1) {
if (sn.indexOf('punch') > -1) { want = 0.9; cut = 18000; }
else if (sn.indexOf('allport') > -1) { if (ph2) { want = shn.indexOf('punch') > -1 ? 0.34 : (shotI - 5 ? 0 : 1) ? 0.26 : (shn.indexOf('thalia') > -1 ? 0.18 : (shn.indexOf('takumi') > -1 ? 0.14 : 0.06)); cut = shn.indexOf('punch') > -1 ? 520 : 380; } }
} else if (sn.indexOf('whistle') > -1) { if (OPEN) { want = shn.indexOf('door') > -1 ? 0.32 : 0.2; cut = 480; } }
}
if (!SOUND) want = 0;
if (document.hidden) want = 0;
v.vol = clamp(v.vol + clamp(want - v.vol, -dt * 0.5, dt * 0.5), 0, 1);
v.cut = v.cut + (cut - v.cut) * Math.min(1, dt * 2.5);
if (!v.el) return;
if (v.wa) { v.g.gain.value = v.vol; v.f.frequency.value = v.cut; }
else v.el.volume = clamp(v.vol * (v.cut < 2000 ? 0.4 : 1), 0, 1);
});
}
var TRN = null;
function trainStep(dt) {
var u = SNDB ? SNDB + 'amb_train' + '.mp3' : '', ps = SCN ? (SCN.built ? SCN.built.info.ps : null) : null, want = 0, up = cam.y > 5; if (!u) return; if (!ambStarted) return;
if (ps) if (ps.loud) if (mode.indexOf('scene') > -1) want = ps.loud(cam);
if (!TRN) { if (!ps) return; if (!ps.loud) return; TRN = { v: 0, g: AC.createGain(), f: AC.createBiquadFilter() }; TRN.g.gain.value = 0; TRN.f.type = 'lowpass'; TRN.g.connect(TRN.f); TRN.f.connect(AC.destination); getBuf(u, function (bf) { if (!alive) return; var s = AC.createBufferSource(); s.buffer = bf; s.loop = true; s.loopStart = 0.2; s.loopEnd = bf.duration - 0.2; s.connect(TRN.g); s.start(0, 10); TRN.src = s; }); }
if (!SOUND) want = 0; if (document.hidden) want = 0; if (talkingNow) want *= 0.4;
want *= NIGHT ? 0.14 : 0.2; TRN.v = clamp(TRN.v + clamp(want - TRN.v, -dt * 0.06, dt * 0.06), 0, 1); TRN.g.gain.value = TRN.v; TRN.f.frequency.value = up ? 20000 : 4200;
}
function ambStep(dt) {
trainStep(dt);
var base = SOUND ? (mode.indexOf('scene') > -1 ? (talkingNow ? 0.2 : 0.5) : (mode.indexOf('map') > -1 ? 0.18 : 0.06)) : 0;
if (document.hidden) base = 0;
if (NIGHT) base *= 0.6;
venStep(dt);
var inside = SCN ? !!SCN.built.info.indoor : false;
if (inside) base = SOUND ? 0.12 : 0;
if (ambF) ambF.frequency.value += ((inside ? 380 : 20000) - ambF.frequency.value) * Math.min(1, dt * 3);
var busy = SCN ? !!BUSY[SCN.id] : false;
Object.keys(ambs).forEach(function (k) {
var a = ambs[k], want = base * (k.indexOf('busy') > -1 ? (busy ? 1 : 0) : (busy ? 0 : 1));
if (mode.indexOf('scene') < 0) want = k.indexOf('busy') > -1 ? 0 : base;
a.v = clamp(a.v + clamp(want - a.v, -dt * 0.6, dt * 0.6), 0, 1);
a.g.gain.value = a.v;
});
if (mode.indexOf('scene') > -1) MOV.forEach(function (m) {
if (m.heard) return;
var d = Math.hypot(m.x - cam.x, m.z + (SCN.built.info.ps ? SCN.built.info.ps.dz || 0 : 0) - cam.z);
if (d < 22) { m.heard = true; sfx(m.kind.indexOf('bus') > -1 ? 'sfx_other_1' : 'sfx_car_pass_' + (1 + Math.floor(Math.random() * 4)), (1 - d / 26) * (NIGHT ? 0.5 : 0.8)); }
});
}
var swapT = -1e9, wasUp = 0;
function plateUp() {
var ps = SCN ? (SCN.built ? SCN.built.info.ps : null) : null, s = ps ? (ps.food ? ps.food.state() : 0) : 0; if (s > 1) if (wasUp < 2) if (wasUp > 0) if (talking) if (!pending) if (Object.is(talking.id, 'cajera')) { swapT = performance.now(); node('cajera', 'ready'); }
wasUp = s;
}
function step(dt) {
plateUp();
clueOn(dt);
clock += dt;
ambStep(dt);
if (fadeTo > fade) {
fade = Math.min(1, fade + dt / (pending ? (pending.shot > -1 ? 0.16 : 0.28) : 0.28));
if (!(fade < 1)) {
var pd = pending; pending = null; fadeTo = 0;
if (pd) {
if (pd.map) { mode = 'map'; SCN = null; talking = null; navUpdate(); where.textContent = L('elige a dónde ir', 'pick where to go'); hint(); }
else if (pd.end) endCard();
else if (pd.shot > -1) { talking = null; setShot(pd.shot); if (pd.then) talk(pd.then); }
else { mode = 'scene'; load(pd.id, pd.spot); if (pd.inside) insideHello(); }
}
}
} else if (fade > fadeTo) fade = Math.max(0, fade - dt / 0.35);
if (mode.indexOf('scene') < 0) return;
var c = shots[shotI].cam;
if (SCN.built.info.ps) { cam.x = c.x; cam.y = c.y; cam.z = c.z; cam.yaw = c.yaw; cam.pitch = c.pitch; if (SCN.built.info.ps.step) SCN.built.info.ps.step(dt, cam); if (SCN.built.info.indoor) return; }   // a locked camera, so the still scenery only has to be drawn once
else {
cam.x = c.x; var bz = CALM ? 0 : 1; cam.y = c.y + Math.sin(clock * 0.9) * 0.012 * bz; cam.z = c.z;
cam.yaw = c.yaw + Math.sin(clock * 0.45) * 0.006 * bz; cam.pitch = c.pitch + Math.sin(clock * 0.6) * 0.003 * bz;
}
if (SCN.built.info.indoor) { nextCar = clock + 5; nextBus = clock + 30; }
if (clock > nextCar) { spawn(Math.random() < 0.35 ? 'low' : 'car', Math.random() < 0.5 ? 1 : -1); nextCar = clock + 4 + Math.random() * 8; }
if (clock > nextBus) { spawn('bus', -1); nextBus = clock + 55 + Math.random() * 30; }
MOV = MOV.filter(function (m) { m.x += m.dir * m.v * dt; return m.x > SCN.x0 - 20 ? m.x < SCN.x1 + 20 : false; });
SMOKE = SMOKE.filter(function (sm) { sm.t += dt; return sm.t < 2.2; });
}
var hintT = 0;
function tick(t) {
if (!alive) return;
if (!dlg.el.isConnected) { cleanup(); return; }
var dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0.016; lastT = t;
acc += dt;
if (acc > 1 / 31) {
var stepDt = Math.min(acc, 0.1); acc = 0;
try { paintFrame(stepDt); badF = 0; } catch (e) {   // one bad frame must not stop the picture and the buttons for good
if (!badF) if (window.console) console.error('pilsen.exe', e);
if (++badF > 20) { badF = 0; if (SCN) { pending = null; mode = 'map'; SCN = null; talking = null; fade = 0; fadeTo = 0; try { navUpdate(); hint(); } catch (e2) {} } }
}
}
if (!document.hidden) raf = requestAnimationFrame(tick); else setTimeout(function () { raf = requestAnimationFrame(tick); }, 400);
}
var badF = 0;
function paintFrame(stepDt) {
step(stepDt);
if (clock > fitNext) { fitNext = clock + 0.5; fitCanvas(); }
if (mode.indexOf('map') > -1) drawMap(); else if (mode.indexOf('end') > -1) drawEnd(); else frame();
if (fade > 0.001) { dg.fillStyle = 'rgba(0,0,0,' + fade.toFixed(3) + ')'; dg.fillRect(0, 0, DW, DH); }
if (mode.indexOf('scene') > -1) { if (!talking) { if (clock - hintT > 0.5) { hintT = clock; hint(); } } }
}
var keyOn = true;
function down(ev) {
if (!dlg.el.isConnected) return;
if (!keyOn) return;
var tg2 = ev.target ? String(ev.target.nodeName || '') : '';
if (tg2.indexOf('INPUT') > -1) return;
if (tg2.indexOf('TEXTAREA') > -1) return;
var k = String(ev.key || ''), ent = k.indexOf('Enter') > -1 ? true : (k.length - 1 ? false : k.indexOf(' ') > -1);
if (ent) if (ev.target) if (ev.target.getAttribute) if (dlg.el.contains(ev.target)) { if (tg2.indexOf('BUTTON') > -1) return; if (Object.is(ev.target.getAttribute('role'), 'button')) { ev.preventDefault(); ev.stopPropagation(); ev.target.click(); return; } }
if (mode.indexOf('map') > -1) {
if (k.indexOf('ArrowLeft') > -1) { mapSel = (mapSel + 1) % PINS.length; mapHover = -1; describe(); ev.preventDefault(); ev.stopPropagation(); return; }
if (k.indexOf('ArrowRight') > -1) { mapSel = (mapSel + PINS.length - 1) % PINS.length; mapHover = -1; describe(); ev.preventDefault(); ev.stopPropagation(); return; }
if (k.indexOf('Enter') > -1 ? true : k.indexOf(' ') > -1) { ev.preventDefault(); go(PINS[mapSel]); return; }
return;
}
var n = '1234'.indexOf(k);
if (k.length - 1) n = -1;
if (n > -1) { var bt = opts.children[n]; if (bt) { ev.preventDefault(); bt.click(); } return; }
if (mode.indexOf('scene') < 0) return;
if (k.indexOf('ArrowLeft') > -1) { ev.preventDefault(); ev.stopPropagation(); if (shots.length > 1) turnView(-1); return; }
if (k.indexOf('ArrowRight') > -1) { ev.preventDefault(); ev.stopPropagation(); if (shots.length > 1) turnView(1); return; }
if (k.indexOf('ArrowUp') > -1 ? true : k.indexOf('ArrowDown') > -1) {
if (talking) return; var on = HITS.filter(function (h) { var pp = people[Number(h.id.split('#')[1])]; if (!pp) return false; if (!pp.name) return false; return h.d > 18 ? false : (h.x1 > 0 ? h.x0 < W : false); }).sort(function (a, c) { return a.x0 - c.x0; }).map(function (h) { return Number(h.id.split('#')[1]); });
ev.preventDefault(); ev.stopPropagation(); if (!on.length) return; var at = on.indexOf(hover), d2 = k.indexOf('Down') > -1 ? 1 : -1; hover = at < 0 ? on[d2 > 0 ? 0 : on.length - 1] : on[(at + d2 + on.length) % on.length]; return;
}
if (ent) if (onBar()) { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) oneRep(); return; }
if (ent) { if (!talking) if (hover > -1) if (people[hover]) if (people[hover].name) { ev.preventDefault(); approach(people[hover]); } return; }
if (k.indexOf('m') > -1) { if (!(k.length - 1)) toMap(); }
}
function pdown(ev) { if (!dlg.el.isConnected) return; keyOn = dlg.el.contains(ev.target); if (keyOn) ambStart(); }
function tend(ev) { if (dlg.el.isConnected) { if (dlg.el.contains(ev.target)) acUnlock(); } }
document.addEventListener('touchend', tend, true);
soundBtn.addEventListener('click', function (ev) { ev.stopPropagation(); SOUND = !SOUND; setBtn(soundBtn, SOUND ? 'spk' : 'spk off', ''); soundBtn.setAttribute('aria-pressed', SOUND ? 'true' : 'false'); if (!SOUND) voice(null); try { localStorage.setItem('vicStreetSound', SOUND ? '1' : '0'); } catch (e) {} ambStart(); });
document.addEventListener('keydown', down, true);
document.addEventListener('pointerdown', pdown, true);
exL.addEventListener('click', function (ev) { ev.stopPropagation(); turnView(-1); });
exR.addEventListener('click', function (ev) { ev.stopPropagation(); turnView(1); });
mapBtn.addEventListener('click', function (ev) { ev.stopPropagation(); if (mode.indexOf('map') > -1) return; toMap(); });
function canvasXY(ev) { var r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; }
function personAt(x, y) {
var spare = -1;   // a stranger strolling past in front never takes the tap from somebody you can talk to
for (var j = HITS.length - 1; j > -1; j--) {
var h = HITS[j], pad2 = TOUCH ? 9 : 3, mw = TOUCH ? 10 : 5, cxh = (h.x0 + h.x1) / 2;
h = { x0: Math.min(h.x0, cxh - mw), x1: Math.max(h.x1, cxh + mw), y0: h.y0, y1: h.y1, id: h.id };
if (x > h.x0 - pad2) { if (x < h.x1 + pad2) { if (y > h.y0 - pad2 - 4) { if (y < h.y1 + pad2) { var i = Number(h.id.split('#')[1]); if (people[i]) { if (people[i].name) return i; if (spare < 0) spare = i; } } } } }
}
return spare;
}
cv.addEventListener('pointermove', function (ev) {
var p = canvasXY(ev);
if (mode.indexOf('map') > -1) { mapHover = pinAt(p[0] * DW, p[1] * DH); cv.style.cursor = mapHover > -1 ? 'pointer' : 'default'; return; }
if (mode.indexOf('scene') < 0) return;
hover = personAt(p[0] * W, p[1] * H);
cv.style.cursor = hover > -1 ? 'pointer' : 'default';
});
cv.addEventListener('pointerleave', function () { hover = -1; mapHover = -1; });
cv.addEventListener('click', function (ev) {
ev.stopPropagation();
var p = canvasXY(ev);
if (mode.indexOf('map') > -1) { var i = pinAt(p[0] * DW, p[1] * DH); if (i > -1) { mapSel = i; go(PINS[i]); } return; }
if (mode.indexOf('scene') < 0) return;
if (onBar()) { oneRep(); return; }
if (shots[shotI].then) if (!talking) if (!pending) if (personAt(p[0] * W, p[1] * H) < 0) { talk({ id: shots[shotI].then, name: shots[shotI].n }); return; }
var j = personAt(p[0] * W, p[1] * H);
if (j > -1) approach(people[j]);
});
function cleanup() {
alive = false;
Object.keys(ambs).forEach(function (k) { try { if (ambs[k].src) ambs[k].src.stop(); } catch (e) {} }); ambs = {}; if (TRN) { try { if (TRN.src) TRN.src.stop(); } catch (e) {} TRN = null; }
Object.keys(VEN).forEach(function (k) { if (VEN[k].el) { try { VEN[k].el.pause(); VEN[k].el.src = ''; } catch (e) {} } });
beoFade(false);
if (AC) { try { AC.close(); } catch (e) {} AC = null; }
voice(null);
try { cancelAnimationFrame(raf); } catch (e) {}
document.removeEventListener('keydown', down, true);
document.removeEventListener('pointerdown', pdown, true); document.removeEventListener('touchend', tend, true);
window.removeEventListener('resize', fitCanvas); window.removeEventListener('resize', barFit);
open = null;
}
var oldClose = dlg.__baseClose || dlg.close;
dlg.__baseClose = oldClose;
dlg.close = function () { cleanup(); oldClose(); };
lightBtn.addEventListener('click', function (ev) {
ev.stopPropagation();
var next = LM.indexOf('live') > -1 ? 'day' : (LM.indexOf('day') > -1 ? 'night' : 'live');
try { localStorage.setItem('vicStreetLight', next); } catch (e) {}
var resume = SCN ? { id: SCN.id, shot: shotI } : null, on = SCN ? (shots[shotI] ? shots[shotI].tmp : 0) : 0;
if (on) if (people[on - 1]) { resume.shot = 0; resume.guest = people[on - 1].name; }
if (pending) { if (pending.map) resume = null; else if (pending.id) resume = { id: pending.id, spot: pending.spot, shot: -1, inside: pending.inside }; }
cleanup();
window.__vicStreet({ dlg: dlg, light: next, resume: resume });
});
if (dlg.el) dlg.el.__esc = function () { if (mode.indexOf('map') > -1) dlg.close(); else toMap(); };
if (window.__vicDebug) window.__vicStreetDbg = { measure: function () {
var keep = JSON.stringify(BAG), best = [0, 0, '', ''], fl = [[], ['q1'], ['q1', 'needcash'], ['q1', 'askedlight'], ['q1', 'lent'], ['done']], it = [[], ['cash'], ['food'], ['matches'], ['band']], h0 = [box.style.height, opts.style.height];
box.style.height = 'auto'; opts.style.height = 'auto';
fl.forEach(function (f) { it.forEach(function (i2) {
BAG = { items: i2.slice(), flags: {} }; f.forEach(function (k) { BAG.flags[k] = 1; });
for (var tr in trees) for (var k in trees[tr]) { var nd = trees[tr][k]; if (nd.call) { try { nd = nd(); } catch (e) { nd = null; } } if (!nd) continue; if (!nd.say) continue; say(nd.who, nd.say, nd.opts); if (box.offsetHeight > best[0]) { best[0] = box.offsetHeight; best[2] = tr + '.' + k; } if (opts.offsetHeight > best[1]) { best[1] = opts.offsetHeight; best[3] = tr + '.' + k; } }
}); });
best.push(parseInt(h0[0], 10), parseInt(h0[1], 10));
BAG = JSON.parse(keep); saveBag(); drawBag(); box.style.height = h0[0]; opts.style.height = h0[1]; hint(); return best;
}, train: function () { return TRN ? [TRN.v, TRN.src ? 1 : 0] : null; }, hits: function () { return HITS.map(function (h) { return [h.id, (h.x0 + h.x1) / 2 / W, (h.y0 + h.y1) / 2 / H]; }); }, capAt: function () { return AMBL.cur ? (AMBL.cur.at ? [AMBL.cur.at, AMBL.cur.keep, DW, DH] : null) : null; }, heard: function (now) { if (now) { AMBL.cur = null; AMBL.next = clock; } return AMBL.cur ? AMBL.cur.s : ''; }, cam: cam, go: function (id, spot) { mode = 'scene'; load(id, spot); fade = 0; fadeTo = 0; }, shot: function (i) { setShot(i); }, pin: function (id) { go({ id: id, n: id }); }, overhead: function (x, z, y) { var c = shots[shotI].cam, ps = SCN.built.info.ps; c.x = x; c.z = z; c.y = y; c.yaw = 0; c.pitch = 1.5707; c.foc = W * (y - 0.2) / 13.6; setShot(shotI); ps.hides = function () { return false; }; HITS.length = 0; }, here: function () { return SCN ? SCN.id : ''; }, wx: function () { return { sky: SKYK, falls: FALLS, rain: RAIN, wet: WET, snow: SNOW, fog: FOGGY, est: !!WXN.est, bare: BARE }; }, lines: function (w) { return lineOk(w); }, walking: function () { return people.filter(function (p) { return (p.id || '').indexOf('pas') > -1 ? !p.away : (p.walks ? !p.away : false); }).length; }, mov: function () { return MOV.map(function (m) { return [m.kind, m.x, m.z]; }); }, camOf: function () { var c = shots[shotI].cam, o = {}; for (var k in c) o[k] = c[k]; return o; }, setcam: function (o) { var c = shots[shotI].cam; for (var k in o) c[k] = o[k]; }, shots: function () { return shots.map(function (s) { return s.n; }); }, map: function () { mode = 'map'; SCN = null; talking = null; navUpdate(); where.textContent = L('elige a dónde ir', 'pick where to go'); hint(); fade = 0; }, frame: function () { step(0.001); if (mode.indexOf('map') > -1) drawMap(); else if (mode.indexOf('end') > -1) drawEnd(); else frame(); }, tick: function (dt) { step(dt); frame(); }, settle: function () { for (var i = 0; i < 30; i++) step(0.033); fade = 0; fadeTo = 0; }, stop: function () { alive = false; }, talk: function (id) { talk(byId(id)); }, pick: function (n) { var bt = opts.children[n]; if (bt) bt.click(); }, box: function () { return box.textContent + ' || ' + Array.prototype.map.call(opts.children, function (c) { return c.textContent; }).join(' / '); }, bag: function () { return JSON.stringify(BAG) + ' ' + goalEl.textContent; }, reset: function () { Qs.reset(); }, ven: function () { return Object.keys(VEN).map(function (k) { var v = VEN[k]; return [k, v.cur ? v.cur.t : '', v.vol.toFixed(2), Math.round(v.cut), !!v.wa, v.el ? (v.el.paused ? 'paused' : 'playing') : 'none', v.el ? v.el.currentTime.toFixed(1) : 0]; }); }, quads: function () { return QUADS.length + GROUND.length + FLATS.length; }, amb: function () { return [AC ? AC.state : 'none', Object.keys(BUF).length].concat(Object.keys(ambs).map(function (k) { return [k, ambs[k].v.toFixed(2), !!ambs[k].src]; })); } };
if (window.__vicWeather) window.__vicWeather.refresh();
where.textContent = L('elige a dónde ir', 'pick where to go');
navUpdate();
if (re.resume) { mode = 'scene'; load(re.resume.id, re.resume.spot); if (re.resume.shot > -1) setShot(re.resume.shot);
if (re.resume.guest) people.some(function (pp) { if (pp.id.indexOf('friend') < 0) return false; if (pp.name.indexOf(re.resume.guest) < 0) return false; setShot(guestShot(pp)); return true; });
fade = 1; fadeTo = 0; }
if (re.resume ? re.resume.inside : false) insideHello(); else hint();
raf = requestAnimationFrame(tick);
};
function standalone() {
var d = document.createElement('div');
d.style.cssText = 'max-width:640px;margin:20px auto;background:#c0c0c0;padding:3px;font-family:Tahoma,Verdana,sans-serif;font-size:11px;border:2px outset #fff;';
d.innerHTML = '<div style="background:linear-gradient(90deg,#000080,#1084d0);color:#fff;font-weight:700;padding:3px 5px;">pilsen.exe</div><div></div>';
document.body.appendChild(d);
return { el: d, body: d.lastChild, close: function () { d.remove(); } };
}
})();
