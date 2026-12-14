/* 第 6 章 · 计算几何：凸包 Andrew / 扫描线求矩形面积并 / 最近点对
 * 每一步都带中文讲解，视图全部走 ALGO_VIZ.view / kit。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  function fmt(v) {
    return String(Math.round(v * 1000) / 1000);
  }

  function stackStr(st) {
    var out = [];
    for (var i = 0; i < st.length; i++) out.push('P' + st[i]);
    return out.join(' → ');
  }

  /* ==================== 6.1 凸包 Andrew ==================== */
  V.register({
    id: 'hull',
    no: '6.1',
    ch: '第 6 章 · 计算几何',
    title: '凸包 Andrew',
    item: 'a6-1',
    desc: '先按 x 排序，再用单调栈求凸壳：cross > 0 是左转就保留，cross ≤ 0 是右转就把栈顶弹掉；从左扫出下凸壳、从右扫出上凸壳，拼起来就是凸包。',
    legend: [
      { c: '--warn', t: '正在考察的点 / 栈顶' },
      { c: '--accent', t: '栈内连线' },
      { c: '--ok', t: '最终凸包' }
    ],
    build: function () {
      var pts = [
        [0.10, 0.26], [0.20, 0.60], [0.30, 0.14], [0.36, 0.36], [0.44, 0.20],
        [0.52, 0.50], [0.60, 0.22], [0.72, 0.42], [0.88, 0.66]
      ];
      var n = pts.length;
      var list = [];
      var lower = [];
      var upper = [];
      var i;

      function cross(o, a, b) {
        return (pts[a][0] - pts[o][0]) * (pts[b][1] - pts[o][1]) -
               (pts[a][1] - pts[o][1]) * (pts[b][0] - pts[o][0]);
      }

      function linksOf(st, curIdx) {
        var ls = [];
        var t;
        for (t = 0; t + 1 < st.length; t++) ls.push([st[t], st[t + 1]]);
        if (st.length && curIdx !== undefined && curIdx !== st[st.length - 1]) {
          ls.push([st[st.length - 1], curIdx]);
        }
        return ls;
      }

      function hotOf(st, curIdx) {
        var h = [];
        if (curIdx !== undefined) h.push(curIdx);
        if (st.length) h.push(st[st.length - 1]);
        return h;
      }

      push(list, '先按 x 坐标把 9 个点从小到大排序，编号 P0 ~ P8（下标就是排序后的次序）。Andrew 算法分两趟：左→右扫出下凸壳，右→左扫出上凸壳。', {
        pts: pts,
        hot: [],
        links: [],
        hull: [],
        note: '9 个点，坐标为 0~1 归一化'
      });

      for (i = 0; i < n; i++) {
        var pops = [];
        while (lower.length >= 2) {
          var c0 = cross(lower[lower.length - 2], lower[lower.length - 1], i);
          if (c0 > 0) break;
          pops.push('cross(P' + lower[lower.length - 2] + ', P' + lower[lower.length - 1] + ', P' + i + ') = ' +
            fmt(c0) + ' ≤ 0，说明在 P' + lower[lower.length - 1] + ' 处右转，弹出栈顶 P' + lower[lower.length - 1]);
          lower.pop();
        }

        var cap;
        if (i === 0) {
          lower.push(0);
          cap = 'P0 是排序后的第一个点（x 最小），直接入栈，下凸壳栈 = ' + stackStr(lower) + '。';
          push(list, cap, {
            pts: pts, hot: [0], links: [], hull: [], note: '下凸壳：' + stackStr(lower)
          });
          continue;
        }
        if (i === 1) {
          lower.push(1);
          cap = 'P1 入栈；栈里还不足 3 个点，先不算叉积，下凸壳栈 = ' + stackStr(lower) + '。';
          push(list, cap, {
            pts: pts, hot: [1, 0], links: [[0, 1]], hull: [], note: '下凸壳：' + stackStr(lower)
          });
          continue;
        }
        if (pops.length) {
          cap = '考察点 P' + i + '（' + fmt(pts[i][0]) + ', ' + fmt(pts[i][1]) + '）：' + pops.join('；') + '。';
        } else {
          cap = '考察点 P' + i + '（' + fmt(pts[i][0]) + ', ' + fmt(pts[i][1]) + '）：cross(P' +
            lower[lower.length - 2] + ', P' + lower[lower.length - 1] + ', P' + i + ') = ' +
            fmt(cross(lower[lower.length - 2], lower[lower.length - 1], i)) + ' > 0，左转，保留栈顶。';
        }
        lower.push(i);
        cap += '压入 P' + i + '，下凸壳栈 = ' + stackStr(lower) + '。';

        push(list, cap, {
          pts: pts,
          hot: hotOf(lower, i),
          links: linksOf(lower),
          hull: [],
          note: '下凸壳：' + stackStr(lower)
        });
      }

      push(list, '下凸壳完成，栈里是 ' + stackStr(lower) + '，这些点是凸包的下边界。下面开始上凸壳：从 P' + (n - 1) + ' 往左倒序扫描，叉积规则不变。', {
        pts: pts,
        hot: [],
        links: linksOf(lower),
        hull: [],
        note: '下凸壳 ' + stackStr(lower) + '，开始上凸壳'
      });

      for (i = n - 1; i >= 0; i--) {
        var pops2 = [];
        while (upper.length >= 2) {
          var c1 = cross(upper[upper.length - 2], upper[upper.length - 1], i);
          if (c1 > 0) break;
          pops2.push('cross(P' + upper[upper.length - 2] + ', P' + upper[upper.length - 1] + ', P' + i + ') = ' +
            fmt(c1) + ' ≤ 0，右转，弹出栈顶 P' + upper[upper.length - 1]);
          upper.pop();
        }

        var cap2;
        if (i === n - 1) {
          upper.push(i);
          push(list, 'P' + i + ' 是上凸壳的起点，直接入栈，上凸壳栈 = ' + stackStr(upper) + '。', {
            pts: pts, hot: [i], links: [], hull: [], note: '上凸壳：' + stackStr(upper)
          });
          continue;
        }
        if (i === n - 2) {
          upper.push(i);
          push(list, 'P' + i + ' 入栈；上凸壳栈还不满 3 个点，下凸壳的结果先留着。', {
            pts: pts, hot: [i, n - 1], links: [[n - 1, i]], hull: [], note: '上凸壳：' + stackStr(upper)
          });
          continue;
        }
        if (pops2.length) {
          cap2 = '倒序考察点 P' + i + '（' + fmt(pts[i][0]) + ', ' + fmt(pts[i][1]) + '）：' + pops2.join('；') + '。';
        } else {
          cap2 = '倒序考察点 P' + i + '（' + fmt(pts[i][0]) + ', ' + fmt(pts[i][1]) + '）：cross(P' +
            upper[upper.length - 2] + ', P' + upper[upper.length - 1] + ', P' + i + ') = ' +
            fmt(cross(upper[upper.length - 2], upper[upper.length - 1], i)) + ' > 0，左转，保留栈顶。';
        }
        upper.push(i);
        cap2 += '压入 P' + i + '，上凸壳栈 = ' + stackStr(upper) + '。';

        push(list, cap2, {
          pts: pts,
          hot: hotOf(upper, i),
          links: linksOf(upper),
          hull: [],
          note: '上凸壳：' + stackStr(upper)
        });
      }

      var hullIdx = lower.slice(0, lower.length - 1).concat(upper.slice(0, upper.length - 1));

      push(list, '把下凸壳与上凸壳拼起来、去掉重复的首尾点，得到完整凸包：' + stackStr(hullIdx) +
        '，共 ' + hullIdx.length + ' 个顶点；P3、P4、P5、P7 都被包在内部。排序 O(n log n) 是全部开销，两趟扫描是线性的。', {
        pts: pts,
        hot: [],
        links: [],
        hull: hullIdx,
        note: '凸包顶点数 ' + hullIdx.length + '，时间复杂度 O(n log n)'
      });

      return list;
    },
    draw: function (cur) {
      V.view.points(cur);
    }
  });

  /* ==================== 6.2 扫描线求矩形面积并 ==================== */
  V.register({
    id: 'sweep',
    no: '6.2',
    ch: '第 6 章 · 计算几何',
    title: '扫描线求矩形面积并',
    item: 'a6-2',
    desc: '把每个矩形拆成左右两条竖直边（进 / 出事件），扫描线从左往右扫：两条事件之间的覆盖高度不变，面积 = 高度 × 宽度，累加即可，重叠部分只算一次。',
    legend: [
      { c: '--accent', t: '矩形边界 / 当前扫描位置' },
      { c: '--warn', t: '扫描线' },
      { c: '--ok', t: '累计面积' }
    ],
    build: function () {
      var rects = [
        [0.20, 0.20, 0.50, 0.60],
        [0.40, 0.35, 0.80, 0.75],
        [0.60, 0.10, 0.90, 0.55]
      ];
      var name = ['A', 'B', 'C'];
      var list = [];
      var events = [];
      var i;

      for (i = 0; i < rects.length; i++) {
        events.push({ x: rects[i][0], on: true, id: i });
        events.push({ x: rects[i][2], on: false, id: i });
      }
      events.sort(function (p, q) { return p.x - q.x; });

      var active = [false, false, false];
      var acc = 0;

      function marked(hotId, kind) {
        var rs = [];
        for (var t = 0; t < rects.length; t++) {
          var r = rects[t].slice();
          if (t === hotId) r.push(kind || 'cur');
          rs.push(r);
        }
        return rs;
      }

      function activeNames() {
        var out = [];
        for (var t = 0; t < active.length; t++) if (active[t]) out.push(name[t]);
        return out.length ? '{' + out.join(', ') + '}' : '∅';
      }

      function countActive() {
        var c = 0;
        for (var t = 0; t < active.length; t++) if (active[t]) c++;
        return c;
      }

      // 把活动矩形覆盖的 y 区间合并，返回总高度（被覆盖的长度）
      function coveredH() {
        var iv = [];
        var t;
        for (t = 0; t < active.length; t++) {
          if (active[t]) iv.push([rects[t][1], rects[t][3]]);
        }
        iv.sort(function (p, q) { return p[0] - q[0]; });
        var h = 0;
        var s0 = null;
        var e0 = null;
        for (t = 0; t < iv.length; t++) {
          if (s0 === null) {
            s0 = iv[t][0];
            e0 = iv[t][1];
          } else if (iv[t][0] <= e0) {
            if (iv[t][1] > e0) e0 = iv[t][1];
          } else {
            h += e0 - s0;
            s0 = iv[t][0];
            e0 = iv[t][1];
          }
        }
        if (s0 !== null) h += e0 - s0;
        return h;
      }

      push(list, '三个矩形 A、B、C 互相重叠，直接相加会把重叠部分算两遍。做法：拆出 6 条竖直边（左边界是进事件，右边界是出事件），扫描线从左往右扫，只在事件处停下。', {
        pts: [],
        rects: marked(-1),
        vline: undefined,
        note: '活动矩形 ∅，累计面积 0'
      });

      for (i = 0; i < events.length; i++) {
        var ev = events[i];

        if (i > 0) {
          var x0 = events[i - 1].x;
          var x1 = ev.x;
          var hh = coveredH();
          var cnt = countActive();
          var area = hh * (x1 - x0);
          acc += area;
          push(list, '该段 [' + fmt(x0) + ', ' + fmt(x1) + ') 被 ' + cnt + ' 个矩形覆盖，高度 ' + fmt(hh) +
            '，面积贡献 ' + fmt(hh) + ' × (' + fmt(x1) + ' - ' + fmt(x0) + ') = ' + fmt(area) +
            '，累计面积 ' + fmt(acc) + '。', {
            pts: [],
            rects: marked(-1),
            vline: x1,
            note: '累计面积 ' + fmt(acc)
          });
        }

        active[ev.id] = ev.on;

        push(list, '扫到 x = ' + fmt(ev.x) + ' 处遇到矩形 ' + name[ev.id] + ' 的' + (ev.on ? '左' : '右') +
          '边界，' + (ev.on ? '加入' : '移除') + '事件；此时活动矩形 ' + activeNames() +
          '，合并后的覆盖高度 ' + fmt(coveredH()) + '。', {
          pts: [],
          rects: marked(ev.id, ev.on ? 'cur' : 'swap'),
          vline: ev.x,
          note: '活动矩形 ' + activeNames() + '，高度 ' + fmt(coveredH())
        });
      }

      push(list, '扫描结束，三个矩形的面积并 = ' + fmt(acc) + '；如果把三块直接相加是 0.12 + 0.16 + 0.135 = 0.415，重叠部分被重复算了，扫描线按区间累加则只算一次。', {
        pts: [],
        rects: marked(-1),
        vline: 0.9,
        note: '面积并 = ' + fmt(acc) + '（直接相加会得到 0.415）'
      });

      return list;
    },
    draw: function (cur) {
      V.view.points(cur);
    }
  });

  /* ==================== 6.3 最近点对 ==================== */
  V.register({
    id: 'closest',
    no: '6.3',
    ch: '第 6 章 · 计算几何',
    title: '最近点对',
    item: 'a6-3',
    desc: '按 x 排序后从中间劈开，递归求左右两半的最近距离 d，再只检查跨分界带内 |x-mid| < d 的点；带内按 y 排序后每个点最多只需跟后面 7 个点比较，整体 O(n log n)。',
    legend: [
      { c: '--ok', t: '当前最优的点对' },
      { c: '--warn', t: '分界线 / 跨带参考' },
      { c: '--accent', t: '普通点' }
    ],
    build: function () {
      var pts = [
        [0.08, 0.30], [0.16, 0.68], [0.26, 0.18], [0.34, 0.55], [0.42, 0.26],
        [0.52, 0.31], [0.60, 0.62], [0.70, 0.20], [0.82, 0.36], [0.92, 0.72]
      ];
      var list = [];

      function dist(a, b) {
        var dx = pts[a][0] - pts[b][0];
        var dy = pts[a][1] - pts[b][1];
        return Math.sqrt(dx * dx + dy * dy);
      }

      function brute(l, r) {
        var best = { i: null, j: null, d: Infinity };
        for (var a = l; a <= r; a++) {
          for (var b = a + 1; b <= r; b++) {
            var dd = dist(a, b);
            if (dd < best.d) {
              best.i = a;
              best.j = b;
              best.d = dd;
            }
          }
        }
        return best;
      }

      var mid = (pts[4][0] + pts[5][0]) / 2;
      var L = brute(0, 4);
      var R = brute(5, 9);
      var dmin = Math.min(L.d, R.d);

      push(list, '10 个点已按 x 从小到大排好（P0 最左、P9 最右）。分治目标：求出距离最近的一对点，并算出这个距离。', {
        pts: pts,
        hot: [],
        links: [],
        vline: undefined,
        note: '初始 d = +∞'
      });

      push(list, '从中间切开：mid = (x4 + x5) / 2 = ' + fmt(mid) + '，左半是 P0~P4，右半是 P5~P9，两半各 5 个点。', {
        pts: pts,
        hot: [],
        links: [],
        vline: mid,
        note: '分界 x = ' + fmt(mid)
      });

      push(list, '递归处理左半 solve(0, 4)：还会再切成 (0, 2) 与 (3, 4)，规模 ≤ 3 时直接双重循环暴力比较，不必继续分。', {
        pts: pts,
        hot: [],
        links: [],
        vline: mid,
        note: '左半 [0, 4] 递归到底'
      });

      push(list, '左半最近的一对是 P' + L.i + ' 与 P' + L.j + '，距离 ' + fmt(L.d) + '（dx = 0.16，dy = 0.08）。', {
        pts: pts,
        hot: [L.i, L.j],
        links: [[L.i, L.j, 'ok']],
        vline: mid,
        note: '左半 d = ' + fmt(L.d)
      });

      push(list, '右半最近的一对是 P' + R.i + ' 与 P' + R.j + '，距离 ' + fmt(R.d) + '；于是 d = min(' +
        fmt(L.d) + ', ' + fmt(R.d) + ') = ' + fmt(dmin) + '。', {
        pts: pts,
        hot: [R.i, R.j],
        links: [[R.i, R.j, 'ok'], [L.i, L.j, 'ok']],
        vline: mid,
        note: 'd = ' + fmt(dmin)
      });

      push(list, '跨带检查：只有 |x - mid| < d 的点有机会打破 d，即 x 落在 (' + fmt(mid - dmin) + ', ' +
        fmt(mid + dmin) + ') 的 P3、P4、P5、P6；把它们按 y 排序得 P4(0.26)、P5(0.31)、P3(0.55)、P6(0.62)。', {
        pts: pts,
        hot: [3, 4, 5, 6],
        links: [[L.i, L.j, 'ok'], [R.i, R.j, 'ok']],
        vline: mid,
        note: '带内 4 个点，按 y 升序检查'
      });

      push(list, '按 y 顺序检查：P4 与 P5 的 y 差 0.05 < d，算距离 sqrt(0.10² + 0.05²) = ' + fmt(dist(4, 5)) +
        ' < ' + fmt(dmin) + '，更新最优 d = ' + fmt(dist(4, 5)) + '，最优对变成 (P4, P5)。', {
        pts: pts,
        hot: [4, 5],
        links: [[4, 5, 'ok']],
        vline: mid,
        note: 'd 更新为 ' + fmt(dist(4, 5))
      });

      push(list, '继续：P5 与 P3 的 y 差 0.24 已经 ≥ d，连距离都不用算就可以跳出内层循环 —— 带内按 y 排序后，每个点只需往后看 7 个点。', {
        pts: pts,
        hot: [5, 3],
        links: [[4, 5, 'ok']],
        vline: mid,
        note: 'y 差 ≥ d 直接剪枝'
      });

      push(list, '结论：P4、P3、P6 与其它带内点的距离都在 0.26 以上，无法更优；最近点对是 P4(' + fmt(pts[4][0]) + ', ' +
        fmt(pts[4][1]) + ') 与 P5(' + fmt(pts[5][0]) + ', ' + fmt(pts[5][1]) + ')，距离 ' + fmt(dist(4, 5)) +
        '，整个分治仍是 O(n log n)。', {
        pts: pts,
        hot: [4, 5],
        links: [[4, 5, 'ok']],
        vline: mid,
        note: '最近点对 (P4, P5)，d = ' + fmt(dist(4, 5))
      });

      return list;
    },
    draw: function (cur) {
      V.view.points(cur);
    }
  });
})();
