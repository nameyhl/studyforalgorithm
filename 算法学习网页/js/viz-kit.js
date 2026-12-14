/* 通用可视化组件：数组 / DP 矩阵 / 图 / 字符串 / 轨迹表 / 散点 / 堆
 * 供 js/viz-*.js 中的各算法演示复用，统一由视觉页的 kit 绘制。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;
  var K = V.kit;

  function c() { return K.ctx(); }
  function P() { return K.palette(); }
  function sz() { return K.size(); }

  function col(kind) { return K.kindColor(kind); }

  /* ===== 数组格子 =====
   * state: { arr, marks:{i:'kind'}, ptr:{'i':idx, 'j':idx}, ranges:{name:{l,r,kind}},
   *          tmp:{name, arr, marks}, note }
   */
  function arrayView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var arr = cur.arr || [];
    var n = arr.length;
    var marks = cur.marks || {};
    var ptrs = cur.ptr || {};
    var ranges = cur.ranges || {};

    var cw = Math.min((s.w - 60) / Math.max(n, 1), 64);
    var chh = 42;
    var total = cw * n;
    var x0 = (s.w - total) / 2;
    var y0 = s.h * (cur.tmp ? 0.36 : 0.44);
    var i;

    // 区间底色
    Object.keys(ranges).forEach(function (name) {
      var r = ranges[name];
      var colr = col(r.kind || 'cur');
      g.fillStyle = colr;
      g.globalAlpha = 0.12;
      K.roundRect(x0 + r.l * cw, y0 - 8, (r.r - r.l + 1) * cw, chh + 16, 8);
      g.fill();
      g.globalAlpha = 1;
      K.mono(name, x0 + (r.l + r.r + 1) * cw / 2, y0 + chh + 26, colr, 11);
    });

    for (i = 0; i < n; i++) {
      var x = x0 + i * cw;
      var kind = marks[i];
      var cc = kind ? col(kind) : p.border;

      g.fillStyle = kind ? cc : p.bg2;
      g.globalAlpha = kind ? 0.85 : 1;
      K.roundRect(x + 3, y0, cw - 6, chh, 7);
      g.fill();
      g.globalAlpha = 1;

      g.strokeStyle = kind ? cc : p.border;
      g.lineWidth = kind ? 2 : 1;
      K.roundRect(x + 3, y0, cw - 6, chh, 7);
      g.stroke();

      K.mono(String(arr[i]), x + cw / 2, y0 + chh / 2, kind ? p.bg : p.text, 14);
      K.mono(String(i), x + cw / 2, y0 + chh + 16, p.faint, 10);
    }

    // 指针（同一位置多个指针向上堆叠）
    var byIdx = {};
    Object.keys(ptrs).forEach(function (name) {
      var idx = ptrs[name];
      if (idx === undefined || idx === null) return;
      (byIdx[idx] = byIdx[idx] || []).push(name);
    });
    Object.keys(byIdx).forEach(function (k) {
      var idx = +k;
      var x = x0 + idx * cw + cw / 2;
      byIdx[k].forEach(function (name, lvl) {
        var y = y0 - 20 - lvl * 17;
        K.text(name, x, y, p.accent, 11, 'center', 600);
        g.beginPath();
        g.moveTo(x, y + 7);
        g.lineTo(x, y0 - 3);
        g.strokeStyle = p.accent;
        g.lineWidth = 1;
        g.stroke();
      });
    });

    // 辅助数组（归并的 tmp、并查集的 parent 等）
    if (cur.tmp) {
      var t2 = cur.tmp;
      var tArr = t2.arr || [];
      var tw = Math.min(cw, (s.w - 60) / Math.max(tArr.length, 1));
      var tx0 = (s.w - tw * tArr.length) / 2;
      var ty = y0 + chh + 66;
      K.text(t2.name || 'tmp', tx0 - 14, ty + 16, p.muted, 11, 'right');
      for (i = 0; i < tArr.length; i++) {
        var kk = (t2.marks || {})[i];
        g.fillStyle = kk ? col(kk) : p.bg2;
        K.roundRect(tx0 + i * tw + 2, ty, tw - 4, 32, 6);
        g.fill();
        g.strokeStyle = p.border;
        g.lineWidth = 1;
        g.stroke();
        K.mono(String(tArr[i]), tx0 + i * tw + tw / 2, ty + 16, kk ? p.bg : p.text, 12);
      }
    }

    if (cur.note) {
      K.text(cur.note, s.w / 2, s.h - 24, p.ok, 13, 'center', 600);
    }
  }

  /* ===== DP 矩阵 =====
   * state: { m, rowH:[], colH:[], marks:{'i,j':'kind'}, path:[[i,j]], note, title }
   */
  function matrixView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var m = cur.m || [[0]];
    var rows = m.length;
    var cols = m[0].length;
    var marks = cur.marks || {};
    var path = cur.path || [];

    var left = Math.max(52, Math.min(96, s.w * 0.14));
    var top = 58;
    var cw = Math.min((s.w - left - 28) / cols, 62);
    var chh = Math.min((s.h - top - 52) / rows, 38);
    var x0 = left;
    var y0 = top;

    var colH = cur.colH || [];
    for (var j = 0; j < cols; j++) {
      K.mono(colH[j] !== undefined ? colH[j] : String(j), x0 + j * cw + cw / 2, y0 - 20, p.muted, 11);
    }

    var rowH = cur.rowH || [];
    for (var i = 0; i < rows; i++) {
      K.mono(rowH[i] !== undefined ? rowH[i] : String(i), x0 - 12, y0 + i * chh + chh / 2, p.muted, 11, 'right');
    }

    for (i = 0; i < rows; i++) {
      for (var j2 = 0; j2 < cols; j2++) {
        var key = i + ',' + j2;
        var kind = marks[key];
        var cc = kind ? col(kind) : p.border;

        g.fillStyle = kind ? cc : p.bg2;
        K.roundRect(x0 + j2 * cw + 2, y0 + i * chh + 2, cw - 4, chh - 4, 5);
        g.fill();

        g.strokeStyle = kind ? cc : p.border;
        g.lineWidth = kind ? 2 : 1;
        K.roundRect(x0 + j2 * cw + 2, y0 + i * chh + 2, cw - 4, chh - 4, 5);
        g.stroke();

        var val = m[i][j2];
        K.mono(val === undefined ? '' : String(val), x0 + j2 * cw + cw / 2, y0 + i * chh + chh / 2,
          kind ? p.bg : p.text, 12);
      }
    }

    // 回溯路径
    if (path.length) {
      g.beginPath();
      path.forEach(function (pt, n) {
        var x = x0 + pt[1] * cw + cw / 2;
        var y = y0 + pt[0] * chh + chh / 2;
        if (n === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.strokeStyle = p.ok;
      g.lineWidth = 2.5;
      g.stroke();
    }

    if (cur.note) K.text(cur.note, s.w / 2, s.h - 22, p.ok, 13, 'center', 600);
  }

  /* ===== 图 =====
   * state: { def:{nodes:{id:[x,y]}, edges:[[a,b,w]]}, nodeKind:{}, nodeLabel:{},
   *          edgeHot:['AB'], path:['A','B'], directed, note }
   */
  function graphView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var def = cur.def;
    var padTop = cur.padTop || 52;
    var padX = 54;

    var pos = {};
    Object.keys(def.nodes).forEach(function (id) {
      var nd = def.nodes[id];
      pos[id] = { x: padX + nd[0] * (s.w - padX * 2), y: padTop + nd[1] * (s.h - padTop - 86) };
    });

    var hot = cur.edgeHot || [];
    var pathSet = {};

    (def.edges || []).forEach(function (e) {
      var a = pos[e[0]];
      var b = pos[e[1]];
      if (!a || !b) return;
      var isHot = hot.indexOf(e[0] + e[1]) >= 0 || hot.indexOf(e[1] + e[0]) >= 0;

      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokeStyle = isHot ? p.accent : p.border;
      g.lineWidth = isHot ? 3 : 1.6;
      g.stroke();

      if (cur.directed) {
        var ang = Math.atan2(b.y - a.y, b.x - a.x);
        var ex = b.x - 22 * Math.cos(ang);
        var ey = b.y - 22 * Math.sin(ang);
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(ex - 9 * Math.cos(ang - 0.4), ey - 9 * Math.sin(ang - 0.4));
        g.lineTo(ex - 9 * Math.cos(ang + 0.4), ey - 9 * Math.sin(ang + 0.4));
        g.closePath();
        g.fillStyle = isHot ? p.accent : p.border;
        g.fill();
      }

      if (e[2] !== undefined) {
        var mx = (a.x + b.x) / 2;
        var my = (a.y + b.y) / 2;
        g.fillStyle = p.bg;
        g.beginPath();
        g.arc(mx, my, 12, 0, Math.PI * 2);
        g.fill();
        K.mono(String(e[2]), mx, my, isHot ? p.accent : p.muted, 11);
      }
    });

    // 高亮路径
    if (cur.path && cur.path.length > 1) {
      g.beginPath();
      cur.path.forEach(function (id, n) {
        var q = pos[id];
        if (!q) return;
        if (n === 0) g.moveTo(q.x, q.y);
        else g.lineTo(q.x, q.y);
      });
      g.strokeStyle = p.ok;
      g.lineWidth = 3;
      g.globalAlpha = 0.9;
      g.stroke();
      g.globalAlpha = 1;
    }

    Object.keys(def.nodes).forEach(function (id) {
      var q = pos[id];
      var kind = (cur.nodeKind || {})[id] || '';
      K.node(q.x, q.y, id, kind, (cur.nodeLabel || {})[id]);
    });

    if (cur.note) K.text(cur.note, s.w / 2, s.h - 20, p.muted, 12, 'center');
    return pos;
  }

  /* ===== 字符串 =====
   * state: { rows:[{label, s, offset, marks:{i:'kind'}}], note }
   */
  function stringView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var rows = cur.rows || [];

    var maxLen = 1;
    rows.forEach(function (r) { maxLen = Math.max(maxLen, r.s.length + (r.offset || 0)); });

    var cw = Math.min((s.w - 80) / maxLen, 40);
    var chh = Math.min(cw * 0.95, 38);
    var gap = chh + 46;
    var startY = s.h / 2 - (rows.length * gap) / 2 + 10;

    rows.forEach(function (r, ri) {
      var itemW = cw * r.s.length;
      var off = (r.offset || 0) * cw;
      var x0 = (s.w - cw * maxLen) / 2 + (r.alignRight ? (cw * maxLen - itemW - off) : off);
      var y = startY + ri * gap;

      if (r.label) K.text(r.label, x0 - 14, y + chh / 2, p.muted, 11, 'right');

      for (var i = 0; i < r.s.length; i++) {
        var kind = (r.marks || {})[i];
        var cc = kind ? col(kind) : p.border;
        g.fillStyle = kind ? cc : p.bg2;
        K.roundRect(x0 + i * cw + 2, y, cw - 4, chh, 5);
        g.fill();
        g.strokeStyle = cc;
        g.lineWidth = kind ? 2 : 1;
        K.roundRect(x0 + i * cw + 2, y, cw - 4, chh, 5);
        g.stroke();
        K.mono(r.s[i] === ' ' ? '␣' : r.s[i], x0 + i * cw + cw / 2, y + chh / 2, kind ? p.bg : p.text, 13);
        K.mono(String(i), x0 + i * cw + cw / 2, y + chh + 12, p.faint, 9);
      }
    });

    if (cur.note) K.text(cur.note, s.w / 2, s.h - 26, p.ok, 13, 'center', 600);
  }

  /* ===== 轨迹表（数学类算法）=====
   * state: { head:['变量','值'], rows:[[a,b]], hot:idx, title, note, suffix }
   */
  function listView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var rows = cur.rows || [];
    var head = cur.head || null;
    var hot = cur.hot;

    var rowH = Math.min(30, (s.h - 96) / Math.max(rows.length + (head ? 1 : 0), 1));
    var startY = 56 + Math.max(0, (s.h - 96 - rowH * (rows.length + (head ? 1 : 0))) / 2);
    var wBox = Math.min(s.w - 100, 520);
    var x0 = (s.w - wBox) / 2;

    if (cur.title) K.text(cur.title, s.w / 2, 37, p.muted, 12, 'center');

    if (head) {
      K.mono(head.join('      '), x0 + 8, startY - 14, p.faint, 11, 'left');
    }

    rows.forEach(function (r, i) {
      var y = startY + i * rowH;
      var on = i === hot;
      g.fillStyle = on ? p.accent : p.bg2;
      g.globalAlpha = on ? 1 : 0.55;
      K.roundRect(x0, y, wBox, rowH - 5, 5);
      g.fill();
      g.globalAlpha = 1;
      K.mono(r.join('      '), x0 + 10, y + (rowH - 5) / 2, on ? p.bg : p.text, 11.5, 'left');
    });

    if (cur.suffix) K.text(cur.suffix, s.w / 2, s.h - 34, p.accent, 13, 'center', 600);
    if (cur.note) K.text(cur.note, s.w / 2, s.h - 16, p.ok, 12, 'center');
  }

  /* ===== 散点（几何类）=====
   * state: { pts:[[x,y]], labels, hot:[i], links:[[i,j]], hull:[i], vline:x, circle:{cx,cy,r}, note }
   */
  function pointsView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var pts = cur.pts || [];
    var padT = 46;
    var padB = 44;
    var padX = 60;

    function px(x) { return padX + x * (s.w - padX * 2); }
    function py(y) { return padT + (1 - y) * (s.h - padT - padB); }

    // 坐标框
    g.strokeStyle = p.border;
    g.lineWidth = 1;
    g.strokeRect(padX, padT, s.w - padX * 2, s.h - padT - padB);

    if (cur.hull && cur.hull.length > 1) {
      g.beginPath();
      cur.hull.forEach(function (i, n) {
        if (n === 0) g.moveTo(px(pts[i][0]), py(pts[i][1]));
        else g.lineTo(px(pts[i][0]), py(pts[i][1]));
      });
      g.closePath();
      g.fillStyle = p.ok;
      g.globalAlpha = 0.14;
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = p.ok;
      g.lineWidth = 2;
      g.stroke();
    }

    // 矩形（扫描线 / 面积并）
    (cur.rects || []).forEach(function (r) {
      var x1 = px(Math.min(r[0], r[2]));
      var x2 = px(Math.max(r[0], r[2]));
      var y1 = py(Math.max(r[1], r[3]));
      var y2 = py(Math.min(r[1], r[3]));
      var cc = r[4] ? col(r[4]) : p.accent;
      g.fillStyle = cc;
      g.globalAlpha = r[4] ? 0.22 : 0.1;
      g.fillRect(x1, y1, x2 - x1, y2 - y1);
      g.globalAlpha = 1;
      g.strokeStyle = cc;
      g.lineWidth = r[4] ? 2 : 1.2;
      g.strokeRect(x1, y1, x2 - x1, y2 - y1);
    });

    if (cur.vline !== undefined) {
      g.beginPath();
      g.moveTo(px(cur.vline), padT);
      g.lineTo(px(cur.vline), s.h - padB);
      g.strokeStyle = p.warn;
      g.lineWidth = 1.5;
      g.setLineDash([5, 5]);
      g.stroke();
      g.setLineDash([]);
    }

    (cur.links || []).forEach(function (l) {
      g.beginPath();
      g.moveTo(px(pts[l[0]][0]), py(pts[l[0]][1]));
      g.lineTo(px(pts[l[1]][0]), py(pts[l[1]][1]));
      g.strokeStyle = l[2] === 'ok' ? p.ok : p.accent;
      g.lineWidth = 2;
      g.stroke();
    });

    if (cur.circle) {
      // 用归一化半径画椭圆，避免透视变形
      g.beginPath();
      g.ellipse(
        px(cur.circle.cx), py(cur.circle.cy),
        cur.circle.rx * (s.w - padX * 2), cur.circle.ry * (s.h - padT - padB),
        0, 0, Math.PI * 2
      );
      g.strokeStyle = p.warn;
      g.lineWidth = 1.5;
      g.setLineDash([4, 4]);
      g.stroke();
      g.setLineDash([]);
    }

    pts.forEach(function (pt, i) {
      var hot = (cur.hot || []).indexOf(i) >= 0;
      g.beginPath();
      g.arc(px(pt[0]), py(pt[1]), hot ? 7 : 5, 0, Math.PI * 2);
      g.fillStyle = hot ? p.warn : p.accent;
      g.fill();
      K.mono(String(i), px(pt[0]), py(pt[1]) - 12, p.faint, 9);
    });

    if (cur.note) K.text(cur.note, s.w / 2, s.h - 18, p.muted, 12, 'center');
  }

  /* ===== 二叉树 / 堆 =====
   * state: { nodes:[{v,left,right,sub}], pos:[[x,y]] 归一化坐标（可选）, hot:[i], done:[i], mark:{} }
   * 不传 pos 时按完全二叉树（堆）的层次自动布局。
   */
  function treeView(cur) {
    var g = c();
    var p = P();
    var s = sz();
    var nodes = cur.nodes || [];
    var pos = {};

    var n = nodes.length;
    var levels = Math.ceil(Math.log2(n + 1));

    nodes.forEach(function (nd, i) {
      if (cur.pos && cur.pos[i]) {
        // 自定义归一化坐标（Trie、区间 DP、树形 DP 等使用）
        pos[i] = { x: 40 + cur.pos[i][0] * (s.w - 80), y: 52 + cur.pos[i][1] * (s.h - 104) };
        return;
      }
      var depth = Math.floor(Math.log2(i + 1));
      var slot = Math.pow(2, depth);
      var posInLevel = i - (slot - 1);
      pos[i] = {
        x: s.w * (posInLevel + 0.5) / slot,
        y: 60 + depth * ((s.h - 120) / Math.max(levels, 1))
      };
    });

    nodes.forEach(function (nd, i) {
      [nd.left, nd.right].forEach(function (child) {
        if (child === null || child === undefined) return;
        var a = pos[i];
        var b = pos[child];
        if (!a || !b) return;
        g.beginPath();
        g.moveTo(a.x, a.y + 20);
        g.lineTo(b.x, b.y - 20);
        g.strokeStyle = p.border;
        g.lineWidth = 1.6;
        g.stroke();
      });
    });

    if (cur.fail && cur.fail.length) {
      cur.fail.forEach(function (f) {
        if (!f || !pos[f[0]] || !pos[f[1]]) return;
        var a = pos[f[0]];
        var b = pos[f[1]];
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokeStyle = p.warn;
        g.lineWidth = 1.2;
        g.setLineDash([4, 3]);
        g.stroke();
        g.setLineDash([]);
      });
    }

    nodes.forEach(function (nd, i) {
      var kind = (cur.mark || {})[i] || (cur.hot && cur.hot.indexOf(i) >= 0 ? 'cur' : '');
      if (cur.done && cur.done.indexOf(i) >= 0) kind = 'done';
      K.node(pos[i].x, pos[i].y, String(nd.v), kind, nd.sub);
    });

    if (cur.note) K.text(cur.note, s.w / 2, s.h - 20, p.muted, 12, 'center');
    return pos;
  }

  V.view = {
    array: arrayView,
    bars: K.bars,
    cells: K.cells,
    matrix: matrixView,
    graph: graphView,
    string: stringView,
    list: listView,
    points: pointsView,
    tree: treeView
  };
})();
