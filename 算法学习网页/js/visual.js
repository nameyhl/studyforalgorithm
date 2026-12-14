/* 算法动画演示（Canvas 2D）
 * 6 个代表作：快速排序 / 二分查找 / BFS / Dijkstra / 0-1 背包 / 并查集
 * 每一步都带中文字幕，可播放、暂停、单步、拖动进度。
 */
(function () {
  'use strict';

  // 画布在「动画页」是静态节点，在「学习页」由 mount() 动态创建，故初始为空
  var canvas = null;
  var ctx = null;
  var W = 800;
  var H = 380;

  var demos = [];
  var demo = null;
  var steps = [];
  var idx = 0;
  var prevIdx = 0;
  var tAnim = 1;
  var tStart = 0;
  var playing = false;
  var timer = null;
  var speed = 1;
  var DUR = 240;

  var P = null;

  /* ===== 主题与基础工具 ===== */
  function cssv(k) {
    return getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  }

  function readPalette() {
    P = {
      bg: cssv('--panel'),
      bg2: cssv('--panel-2'),
      border: cssv('--border'),
      text: cssv('--text'),
      muted: cssv('--muted'),
      faint: cssv('--faint'),
      accent: cssv('--accent'),
      ok: cssv('--ok'),
      warn: cssv('--warn')
    };
  }

  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function text(s, x, y, color, size, align, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || 400) + ' ' + (size || 12) + 'px ui-sans-serif, system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function mono(s, x, y, color, size, align) {
    ctx.fillStyle = color;
    ctx.font = (size || 12) + 'px ui-monospace, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  // 统一的“元素配色”
  function kindColor(kind) {
    if (kind === 'pivot' || kind === 'queued' || kind === 'take') return P.warn;
    if (kind === 'swap' || kind === 'cur' || kind === 'mid') return P.accent;
    if (kind === 'done' || kind === 'visited' || kind === 'found') return P.ok;
    return P.muted;
  }

  /* ===== 排序柱状图（含数值插值过渡）===== */
  function drawBars(cur, prev, e) {
    var arr = cur.arr;
    var marks = cur.marks || {};
    var prevArr = (prev && prev.arr && prev.arr.length === arr.length) ? prev.arr : arr;

    var padX = 26;
    var padTop = 40;
    var padBot = 44;
    var innerW = W - padX * 2;
    var innerH = H - padTop - padBot;
    var max = Math.max.apply(null, arr.concat(prevArr));
    var slot = innerW / arr.length;

    for (var i = 0; i < arr.length; i++) {
      var v = prevArr[i] + (arr[i] - prevArr[i]) * e;
      var bh = innerH * v / max;
      var bw = Math.min(slot * 0.66, 64);
      var x = padX + i * slot + (slot - bw) / 2;
      var y = padTop + innerH - bh;

      var kind = marks[i] || '';
      var col = kind ? kindColor(kind) : P.border;

      ctx.globalAlpha = kind ? 0.95 : 0.55;
      ctx.fillStyle = col;
      roundRect(x, y, bw, bh, 6);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (kind) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        roundRect(x, y, bw, bh, 6);
        ctx.stroke();
      }

      mono(String(arr[i]), x + bw / 2, y - 12, kind ? P.text : P.muted, 12);
      mono(String(i), x + bw / 2, padTop + innerH + 18, P.faint, 11);
    }
  }

  /* ===== 数组格子（二分查找）===== */
  function drawCells(cur) {
    var arr = cur.arr;
    var lo = cur.lo;
    var hi = cur.hi;
    var mid = cur.mid;
    var found = cur.found;

    var padX = 30;
    var cellW = Math.min((W - padX * 2) / arr.length, 74);
    var cellH = 52;
    var totalW = cellW * arr.length;
    var startX = (W - totalW) / 2;
    var y = H * 0.42;

    for (var i = 0; i < arr.length; i++) {
      var x = startX + i * cellW;
      var inRange = lo !== undefined && i >= lo && i <= hi;
      var isMid = i === mid;
      var isEdge = i === lo || i === hi;

      ctx.globalAlpha = inRange ? 1 : 0.32;
      ctx.fillStyle = isMid ? P.accent : P.bg2;
      roundRect(x + 4, y, cellW - 8, cellH, 8);
      ctx.fill();

      ctx.strokeStyle = isMid ? P.accent : (isEdge && inRange ? P.accent : P.border);
      ctx.lineWidth = isMid || isEdge ? 2 : 1;
      ctx.globalAlpha = inRange ? 1 : 0.32;
      roundRect(x + 4, y, cellW - 8, cellH, 8);
      ctx.stroke();
      ctx.globalAlpha = 1;

      mono(String(arr[i]), x + cellW / 2, y + cellH / 2, isMid ? P.bg : (inRange ? P.text : P.faint), 16);
      mono(String(i), x + cellW / 2, y + cellH + 18, inRange ? P.faint : P.faint, 11);

      if (isEdge && inRange) {
        text(i === lo ? 'lo' : 'hi', x + cellW / 2, y - 16, P.accent, 12, 'center', 600);
      }
    }

    if (found !== undefined) {
      var fx = startX + found * cellW + cellW / 2;
      text('命中 a[' + found + '] = ' + arr[found], fx, y + cellH + 48, P.ok, 14, 'center', 600);
    } else {
      text('target = ' + cur.target, W / 2, H - 34, P.warn, 15, 'center', 600);
    }
  }

  /* ===== 图（BFS / Dijkstra）===== */
  function nodePos(def, id, w, h, padTop) {
    var n = def.nodes[id];
    return {
      x: 40 + n[0] * (w - 80),
      y: padTop + n[1] * (h - padTop - 70)
    };
  }

  function drawGraphEdges(def, opts) {
    var pos = {};
    var ids = Object.keys(def.nodes);
    var i;
    for (i = 0; i < ids.length; i++) {
      pos[ids[i]] = nodePos(def, ids[i], W, H, opts.padTop);
    }

    def.edges.forEach(function (e) {
      var a = pos[e[0]];
      var b = pos[e[1]];
      var hot = opts.edgeHot && opts.edgeHot.indexOf(e[0] + e[1]) >= 0;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = hot ? P.accent : P.border;
      ctx.lineWidth = hot ? 3 : 1.6;
      ctx.stroke();

      if (e[2] !== undefined) {
        var mx = (a.x + b.x) / 2;
        var my = (a.y + b.y) / 2;
        ctx.fillStyle = P.bg;
        ctx.beginPath();
        ctx.arc(mx, my, 13, 0, Math.PI * 2);
        ctx.fill();
        mono(String(e[2]), mx, my, hot ? P.accent : P.muted, 12);
      }
    });

    return pos;
  }

  function drawNode(x, y, label, fillKind, sub) {
    var col = fillKind ? kindColor(fillKind) : P.bg2;

    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.globalAlpha = fillKind ? 0.9 : 1;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = fillKind ? col : P.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    mono(label, x, y, fillKind && fillKind !== 'queued' && fillKind !== 'take' ? P.bg : P.text, 14);

    if (sub) mono(sub, x, y + 38, P.muted, 11);
  }

  /* ===== 对外暴露的绘图工具（供 js/viz-*.js 扩展演示使用）===== */
  var kit = {
    ctx: function () { return ctx; },
    palette: function () { return P; },
    size: function () { return { w: W, h: H }; },
    text: text,
    mono: mono,
    roundRect: roundRect,
    kindColor: kindColor,
    bars: drawBars,
    cells: drawCells,
    graphEdges: drawGraphEdges,
    node: drawNode
  };

  window.ALGO_VIZ = {
    demos: demos,
    kit: kit,
    register: function (d) { demos.push(d); },
    boot: null,
    redraw: function () { draw(); },
    // 把播放器挂到任意容器（学习页的「动画」卡片），返回是否成功
    mount: mount,
    unmount: unmount,
    // 容器由隐藏变为可见后重新测量画布尺寸
    resize: fit,
    // 切回代码面板时暂停播放，避免后台空转
    pause: pause,
    // 主题切换后重新读取配色并重绘
    refresh: function () { readPalette(); draw(); }
  };

  /* ===== 演示定义 ===== */
  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* --- 1.1 快速排序 --- */
  demos.push({
    id: 'qs',
    no: '1.1',
    ch: '第 1 章 · 排序与查找',
    title: '快速排序',
    item: 'a1-1',
    desc: '取中间下标的值作基准，双指针向中间夹逼，把区间划分成「小于等于基准」与「大于等于基准」两段，再递归处理。',
    legend: [
      { c: '--warn', t: '基准 pivot' },
      { c: '--accent', t: '正在比较 / 交换' },
      { c: '--ok', t: '已有序' }
    ],
    build: function () {
      var a = [42, 17, 68, 23, 55, 8, 91];
      var list = [];
      var snap = function (cap, marks) {
        push(list, cap, { arr: a.slice(), marks: Object.assign({}, marks) });
      };

      snap('初始数组，准备调用 quickSort(a, 0, 6)。', {});

      (function qs(l, r) {
        if (l >= r) {
          if (l === r) {
            var mLone = {};
            mLone[l] = 'done';
            snap('区间 [' + l + ', ' + r + '] 只剩一个元素，天然有序，直接返回。', mLone);
          }
          return;
        }

        var p = l + Math.floor((r - l) / 2);
        var pivot = a[p];
        var pivotIdx = p;                 // 基准值当前所在下标（交换时会跟着移动）
        var marks0 = {};
        marks0[pivotIdx] = 'pivot';
        snap('处理区间 [' + l + ', ' + r + ']：取中点 a[' + p + '] = ' + pivot + ' 作为基准。', marks0);

        var i = l;
        var j = r;
        while (i <= j) {
          while (a[i] < pivot) i++;
          while (a[j] > pivot) j--;

          if (i <= j) {
            var marks = {};
            marks[i] = 'swap';
            marks[j] = 'swap';
            marks[pivotIdx] = 'pivot';

            if (i !== j) {
              var oldI = a[i];
              var oldJ = a[j];
              a[i] = oldJ;
              a[j] = oldI;
              if (pivotIdx === i) pivotIdx = j;
              else if (pivotIdx === j) pivotIdx = i;
              snap('a[' + i + '] 与 a[' + j + '] 处于基准的相反侧，交换：' + oldI + ' ↔ ' + oldJ + '。', marks);
            } else {
              snap('i = j = ' + i + '，区间收缩，不需要交换。', marks);
            }
            i++;
            j--;
          }
        }

        snap('划分结束：[' + l + ', ' + j + '] 全部 ≤ ' + pivot + '，[' + i + ', ' + r + '] 全部 ≥ ' + pivot + '。', {});
        qs(l, j);
        qs(i, r);
      })(0, a.length - 1);

      var allDone = {};
      for (var k = 0; k < a.length; k++) allDone[k] = 'done';
      snap('所有子区间处理完毕，数组有序：' + a.join(', ') + '。', allDone);

      return list;
    },
    draw: function (cur, prev, e) {
      drawBars(cur, prev, e);
    }
  });

  /* --- 1.4 二分查找 --- */
  demos.push({
    id: 'bs',
    no: '1.4',
    ch: '第 1 章 · 排序与查找',
    title: '二分查找',
    item: 'a1-4',
    desc: '在有序数组中维护「答案一定在 [lo, hi] 内」的不变式，每次比较中点后丢弃一半区间，O(log n)。',
    legend: [
      { c: '--accent', t: '当前中点 / 区间边界' },
      { c: '--ok', t: '命中' },
      { c: '--faint', t: '已排除' }
    ],
    build: function () {
      var a = [3, 8, 12, 19, 27, 34, 41, 56, 63, 78];
      var target = 34;
      var list = [];
      var lo = 0;
      var hi = a.length - 1;

      list.push({
        cap: '在有序数组中查找 target = ' + target + '，初始区间 [0, 9]。',
        state: { arr: a, target: target, lo: 0, hi: 9 }
      });

      while (lo <= hi) {
        var mid = lo + Math.floor((hi - lo) / 2);
        list.push({
          cap: '取中点 mid = ' + mid + '，a[' + mid + '] = ' + a[mid] + '，与 ' + target + ' 比较。',
          state: { arr: a, target: target, lo: lo, hi: hi, mid: mid }
        });

        if (a[mid] === target) {
          list.push({
            cap: 'a[' + mid + '] = ' + target + '，命中！返回下标 ' + mid + '（只用了 3 次比较）。',
            state: { arr: a, target: target, lo: lo, hi: hi, mid: mid, found: mid }
          });
          return list;
        }

        if (a[mid] < target) {
          list.push({
            cap: 'a[' + mid + '] = ' + a[mid] + ' < ' + target + '，答案在右半段，lo = mid + 1 = ' + (mid + 1) + '。',
            state: { arr: a, target: target, lo: mid + 1, hi: hi }
          });
          lo = mid + 1;
        } else {
          list.push({
            cap: 'a[' + mid + '] = ' + a[mid] + ' > ' + target + '，答案在左半段，hi = mid - 1 = ' + (mid - 1) + '。',
            state: { arr: a, target: target, lo: lo, hi: mid - 1 }
          });
          hi = mid - 1;
        }
      }

      return list;
    },
    draw: function (cur) {
      drawCells(cur);
    }
  });

  /* --- 2.1 BFS --- */
  demos.push({
    id: 'bfs',
    no: '2.1',
    ch: '第 2 章 · 图论',
    title: '广度优先搜索 BFS',
    item: 'a2-1',
    desc: '以队列为容器，按「层」向外扩散：先访问起点，再依次访问它的所有邻居，天然求出无权图的最短步数。',
    legend: [
      { c: '--accent', t: '正在出队访问' },
      { c: '--warn', t: '已入队待访问' },
      { c: '--ok', t: '已访问完成' }
    ],
    build: function () {
      var def = {
        nodes: {
          A: [0.08, 0.28], B: [0.34, 0.14], C: [0.32, 0.66],
          D: [0.58, 0.10], E: [0.60, 0.40], F: [0.54, 0.80],
          G: [0.84, 0.24], H: [0.86, 0.58]
        },
        edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['D', 'G'], ['E', 'G'], ['E', 'H'], ['F', 'H']]
      };
      var adj = {
        A: ['B', 'C'], B: ['A', 'D', 'E'], C: ['A', 'F'], D: ['B', 'G'],
        E: ['B', 'G', 'H'], F: ['C', 'H'], G: ['D', 'E'], H: ['E', 'F']
      };
      var list = [];
      var visited = {};
      var order = [];
      var queue = [];

      var st = function (extra) {
        return Object.assign({ def: def, visited: Object.assign({}, visited), order: order.slice(), queue: queue.slice() }, extra);
      };

      visited.A = 1;
      queue.push('A');
      list.push({ cap: '从 A 出发：把 A 标记为已访问并入队，队列 = [A]。', state: st({ cur: 'A', edgeHot: [] }) });

      while (queue.length) {
        var u = queue.shift();
        order.push(u);

        var fresh = adj[u].filter(function (v) { return !visited[v]; });
        var hot = fresh.map(function (v) { return u + v; });

        if (fresh.length) {
          list.push({
            cap: '出队 ' + u + '（第 ' + order.length + ' 个访问），发现未访问的邻居 ' + fresh.join('、') + '，全部入队。',
            state: st({ cur: u, edgeHot: hot, fresh: fresh })
          });
        } else {
          list.push({
            cap: '出队 ' + u + '：它的邻居都已访问过，本轮没有新节点入队。',
            state: st({ cur: u, edgeHot: [] })
          });
        }

        fresh.forEach(function (v) {
          visited[v] = 1;
          queue.push(v);
        });

        list.push({
          cap: '队列更新为 [' + (queue.join(', ') || '空') + ']，继续取队首。',
          state: st({ cur: u, edgeHot: hot })
        });
      }

      list.push({ cap: '队列为空，BFS 结束。访问顺序：' + order.join(' → ') + '，恰好是按层展开的顺序。', state: st({ cur: '' }) });
      return list;
    },
    draw: function (cur) {
      var pos = drawGraphEdges(cur.def, { padTop: 46, edgeHot: cur.edgeHot });
      var statusOf = function (v) {
        if (cur.cur === v) return 'cur';
        if (cur.queue.indexOf(v) >= 0) return 'queued';
        if (cur.visited[v]) return 'visited';
        return '';
      };

      Object.keys(cur.def.nodes).forEach(function (v) {
        drawNode(pos[v].x, pos[v].y, v, statusOf(v));
      });

      var startY = H - 34;
      text('队列：', 26, startY, P.muted, 12, 'left');
      var x = 66;
      if (!cur.queue.length) mono('（空）', x, startY, P.faint, 12, 'left');
      cur.queue.forEach(function (v, i) {
        ctx.globalAlpha = i === 0 ? 1 : 0.7;
        ctx.fillStyle = i === 0 ? P.accent : P.bg2;
        roundRect(x, startY - 12, 26, 24, 6);
        ctx.fill();
        ctx.globalAlpha = 1;
        mono(v, x + 13, startY, i === 0 ? P.bg : P.text, 12);
        x += 32;
      });

      text('访问顺序：' + (cur.order.join(' → ') || '—'), W - 24, startY, P.faint, 12, 'right');
    }
  });

  /* --- 2.3 Dijkstra --- */
  demos.push({
    id: 'dij',
    no: '2.3',
    ch: '第 2 章 · 图论',
    title: 'Dijkstra 最短路',
    item: 'a2-3',
    desc: '每次从未确定的点里取出 dist 最小的点并「定稿」，再用它松弛出边；权重非负时贪心成立。',
    legend: [
      { c: '--accent', t: '当前取出 / 松弛的边' },
      { c: '--ok', t: 'dist 已确定' },
      { c: '--muted', t: '仍在候选集' }
    ],
    build: function () {
      var def = {
        nodes: {
          S: [0.06, 0.50], A: [0.32, 0.18], B: [0.32, 0.80],
          C: [0.60, 0.28], D: [0.62, 0.74], T: [0.90, 0.50]
        },
        edges: [
          ['S', 'A', 4], ['S', 'B', 2], ['B', 'A', 1], ['A', 'C', 5],
          ['B', 'C', 8], ['B', 'D', 7], ['C', 'D', 3], ['C', 'T', 6], ['D', 'T', 1]
        ]
      };
      var adj = {};
      def.edges.forEach(function (e) {
        (adj[e[0]] = adj[e[0]] || []).push([e[1], e[2]]);
        (adj[e[1]] = adj[e[1]] || []).push([e[0], e[2]]);
      });

      var dist = { S: 0 };
      var done = {};
      var list = [];

      var st = function (extra) {
        return Object.assign({ def: def, dist: Object.assign({}, dist), done: Object.assign({}, done) }, extra);
      };

      list.push({
        cap: '初始化：dist[S] = 0，其余全部为 ∞。候选集 {S, A, B, C, D, T}。',
        state: st({ cur: 'S', edgeHot: [] })
      });

      for (var round = 0; round < 6; round++) {
        var best = null;
        Object.keys(def.nodes).forEach(function (v) {
          if (done[v]) return;
          if (dist[v] === undefined) return;
          if (best === null || dist[v] < dist[best]) best = v;
        });

        if (!best) break;

        list.push({
          cap: '在候选点中取 dist 最小的 ' + best + '（dist = ' + dist[best] + '），它的最短路就此确定。',
          state: st({ cur: best, edgeHot: [] })
        });

        done[best] = 1;

        var hot = [];
        var happen = [];
        (adj[best] || []).forEach(function (e) {
          var v = e[0];
          var w = e[1];
          if (done[v]) return;
          var nd = dist[best] + w;
          if (dist[v] === undefined || nd < dist[v]) {
            dist[v] = nd;
            hot.push(best + v);
            happen.push(v + '=' + nd);
          }
        });

        list.push({
          cap: happen.length
            ? '松弛 ' + best + ' 的出边：得到 ' + happen.join('，') + '，更新 dist。'
            : best + ' 的邻居都已有更短的路径，本次没有更新。',
          state: st({ cur: best, edgeHot: hot })
        });
      }

      list.push({
        cap: '全部点定稿：dist = { S:0, B:2, A:3, C:8, D:9, T:10 }，最短路径 S → B → D → T，总长 10。',
        state: st({ cur: '', edgeHot: [] })
      });

      return list;
    },
    draw: function (cur) {
      var pos = drawGraphEdges(cur.def, { padTop: 46, edgeHot: cur.edgeHot });

      Object.keys(cur.def.nodes).forEach(function (v) {
        var kind = cur.done[v] ? 'visited' : (cur.cur === v ? 'cur' : '');
        var d = cur.dist[v] === undefined ? '∞' : String(cur.dist[v]);
        drawNode(pos[v].x, pos[v].y, v, kind, d);
      });

      text('节点下方数字为当前 dist 值，∞ 表示尚未可达', W - 24, H - 22, P.faint, 11, 'right');
    }
  });

  /* --- 4.1 0-1 背包 --- */
  demos.push({
    id: 'knap',
    no: '4.1',
    ch: '第 4 章 · 动态规划',
    title: '0-1 背包',
    item: 'a4-1',
    desc: 'dp[i][j] = 前 i 件物品、容量 j 时的最大价值；每件物品只有「不选 / 选」两种转移，取较大者。',
    legend: [
      { c: '--accent', t: '正在填写的格子' },
      { c: '--ok', t: '转移来源 / 最终答案' },
      { c: '--warn', t: '选择当前物品' }
    ],
    build: function () {
      var items = [[2, 3], [3, 4], [4, 5]];
      var cap = 6;
      var n = items.length;
      var dp = [];
      var list = [];

      var snap = function (cap0, extra) {
        var copy = dp.map(function (row) { return row.slice(); });
        while (copy.length <= n) copy.push(new Array(cap + 1).fill(0));
        push(list, cap0, Object.assign({ items: items, cap: cap, dp: copy }, extra || {}));
      };

      dp.push(new Array(cap + 1).fill(0));
      snap('初始化：容量为 0 时价值恒为 0，dp[0][j] = 0。', {});

      for (var i = 1; i <= n; i++) {
        var wi = items[i - 1][0];
        var vi = items[i - 1][1];
        dp.push(new Array(cap + 1).fill(0));

        for (var j = 0; j <= cap; j++) {
          dp[i][j] = dp[i - 1][j];
          if (j >= wi && dp[i - 1][j - wi] + vi > dp[i][j]) {
            dp[i][j] = dp[i - 1][j - wi] + vi;
            snap('物品 ' + i + '（w=' + wi + ', v=' + vi + '），容量 ' + j + '：选它更优，dp[' + i + '][' + j + '] = dp[' + (i - 1) + '][' + (j - wi) + '] + ' + vi + ' = ' + dp[i][j] + '。',
              { cur: [i, j], src: [[i - 1, j - wi]], take: true });
          } else {
            snap('物品 ' + i + '（w=' + wi + ', v=' + vi + '），容量 ' + j + '：装不下或装了不划算，继承 dp[' + (i - 1) + '][' + j + '] = ' + dp[i][j] + '。',
              { cur: [i, j], src: [[i - 1, j]], take: false });
          }
        }
      }

      snap('所有格子填完，答案 dp[' + n + '][' + cap + '] = ' + dp[n][cap] + '：在容量 ' + cap + ' 内最多装 ' + dp[n][cap] + ' 的价值。',
        { cur: [n, cap], src: [], take: true, final: true });

      return list;
    },
    draw: function (cur) {
      var dp = cur.dp;
      var rows = dp.length;
      var cols = dp[0].length;

      var left = 92;
      var top = 62;
      var cw = Math.min((W - left - 30) / cols, 66);
      var ch = Math.min((H - top - 52) / rows, 40);

      text('dp[i][j]', left - 14, top - 22, P.faint, 11, 'right');

      for (var j = 0; j < cols; j++) {
        text('j=' + j, left + j * cw + cw / 2, top - 22, P.muted, 11);
      }

      for (var i = 0; i < rows; i++) {
        var label = i === 0 ? '空' : 'i=' + i;
        text(label, left - 14, top + i * ch + ch / 2, P.muted, 11, 'right');
        if (i > 0) {
          text('w=' + cur.items[i - 1][0] + ' v=' + cur.items[i - 1][1], left - 14, top + i * ch + ch / 2 + 15, P.faint, 10, 'right');
        }

        for (var j2 = 0; j2 < cols; j2++) {
          var x = left + j2 * cw;
          var y = top + i * ch;
          var isCur = cur.cur && cur.cur[0] === i && cur.cur[1] === j2;
          var isSrc = (cur.src || []).some(function (s) { return s[0] === i && s[1] === j2; });

          ctx.fillStyle = isCur ? (cur.take ? P.warn : P.accent) : P.bg2;
          roundRect(x + 2, y + 2, cw - 4, ch - 4, 5);
          ctx.fill();

          ctx.strokeStyle = isSrc ? P.ok : (isCur ? ctx.fillStyle : P.border);
          ctx.lineWidth = isSrc || isCur ? 2 : 1;
          roundRect(x + 2, y + 2, cw - 4, ch - 4, 5);
          ctx.stroke();

          mono(String(dp[i][j2]), x + cw / 2, y + ch / 2, isCur ? P.bg : P.text, 12);
        }
      }

      if (cur.final) {
        var fx = left + (cols - 1) * cw + cw / 2;
        var fy = top + (rows - 1) * ch + ch + 20;
        text('答案 = ' + dp[rows - 1][cols - 1], fx, fy, P.ok, 14, 'center', 600);
      }
    }
  });

  /* --- 2.5 并查集 --- */
  demos.push({
    id: 'uf',
    no: '2.5',
    ch: '第 2 章 · 图论',
    title: '并查集 Union-Find',
    item: 'a2-5',
    desc: '每个集合用一棵树表示，find 一路向上找根，union 把一棵树的根挂到另一棵上；配合路径压缩近乎 O(1)。',
    legend: [
      { c: '--ok', t: '树根（集合代表）' },
      { c: '--accent', t: '刚发生的合并' },
      { c: '--muted', t: '普通节点' }
    ],
    build: function () {
      var n = 8;
      var parent = [];
      for (var i = 0; i < n; i++) parent.push(i);

      var list = [];
      var hi = [];

      var snap = function (cap, extra) {
        push(list, cap, Object.assign({ parent: parent.slice(), n: n, hi: hi.slice() }, extra || {}));
      };

      var find = function (x) {
        while (parent[x] !== x) x = parent[x];
        return x;
      };

      var union = function (a, b) {
        var ra = find(a);
        var rb = find(b);
        if (ra === rb) {
          hi = [ra, rb];
          snap('合并 ' + (a + 1) + '、' + (b + 1) + '：它们已经在同一棵树里（根都是 ' + (ra + 1) + '），无需合并。', { roots: [ra] });
          return;
        }
        parent[rb] = ra;
        hi = [ra, rb];
        snap('合并 ' + (a + 1) + '、' + (b + 1) + '：根 ' + (rb + 1) + ' 挂到根 ' + (ra + 1) + ' 下面，两个集合合为一个。', { roots: [ra] });
      };

      snap('初始：8 个元素各自独立成树，parent[i] = i（每个点都是自己的根）。', { roots: parent.slice() });

      [[0, 1], [2, 3], [1, 3], [4, 5], [6, 7], [5, 7], [3, 7]].forEach(function (p) {
        union(p[0], p[1]);
      });

      snap('全部合并完成，所有元素都指向根 1 —— 只剩下一个集合，可以直接用 find 判断连通性。', { roots: [find(0)] });

      return list;
    },
    draw: function (cur) {
      var n = cur.n;
      var padX = 44;
      var slot = (W - padX * 2) / n;
      var baseY = H * 0.66;
      var xs = [];

      for (var i = 0; i < n; i++) xs.push(padX + slot * i + slot / 2);

      // 先画父子连线（折线上行）
      for (var v = 0; v < n; v++) {
        var p = cur.parent[v];
        if (p === v) continue;
        var depth = 0;
        var t = v;
        while (cur.parent[t] !== t && depth < 6) { t = cur.parent[t]; depth++; }

        var x1 = xs[v];
        var x2 = xs[p];
        var yTop = baseY - 34 - depth * 26;

        ctx.beginPath();
        ctx.moveTo(x1, baseY - 24);
        ctx.lineTo(x1, yTop);
        ctx.lineTo(x2, yTop);
        ctx.lineTo(x2, baseY - 24);
        ctx.strokeStyle = (cur.hi.indexOf(v) >= 0 || cur.hi.indexOf(p) >= 0) ? P.accent : P.border;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      for (var k = 0; k < n; k++) {
        var isRoot = cur.parent[k] === k;
        var isNew = cur.hi.indexOf(k) >= 0;
        drawNode(xs[k], baseY, String(k + 1), isRoot ? 'visited' : (isNew ? 'cur' : ''));
        mono('p=' + (cur.parent[k] + 1), xs[k], baseY + 40, P.faint, 11);
      }

      text('圆内为元素编号，下方 p=? 表示它指向的父节点', W - 22, H - 22, P.faint, 11, 'right');
    }
  });

  /* ===== 画布渲染 ===== */
  function draw() {
    if (!canvas || !ctx || !demo || !steps.length) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    var cur = steps[idx].state;
    var prev = steps[prevIdx] ? steps[prevIdx].state : cur;
    var e = ease(tAnim);

    demo.draw(cur, prev, e);
  }

  function loop(ts) {
    if (tAnim < 1) {
      tAnim = Math.min(1, (ts - tStart) / DUR);
      draw();
    }
    requestAnimationFrame(loop);
  }

  /* ===== 交互 ===== */
  function setText(id, v) {
    var n = document.getElementById(id);
    if (n) n.textContent = v;
  }

  function syncUI() {
    setText('caption', steps[idx].cap);
    setText('step-badge', (idx + 1) + ' / ' + steps.length);

    var seek = document.getElementById('seek');
    if (seek) {
      seek.max = String(steps.length - 1);
      seek.value = String(idx);
    }
    var prev = document.getElementById('btn-prev');
    var next = document.getElementById('btn-next');
    if (prev) prev.disabled = idx === 0;
    if (next) next.disabled = idx === steps.length - 1;
  }

  function goto(i, animate) {
    i = Math.max(0, Math.min(i, steps.length - 1));
    if (i === idx && animate) return;
    prevIdx = idx;
    idx = i;
    if (animate) {
      tStart = performance.now();
      tAnim = 0;
    } else {
      tAnim = 1;
    }
    syncUI();
    draw();
  }

  function tick() {
    if (!playing) return;
    if (idx >= steps.length - 1) {
      pause();
      return;
    }
    goto(idx + 1, true);
    timer = setTimeout(tick, Math.max(110, 860 / speed));
  }

  function play() {
    if (playing) return;
    if (idx >= steps.length - 1) goto(0, false);
    playing = true;
    updatePlayBtn();
    timer = setTimeout(tick, 420 / speed);
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    updatePlayBtn();
  }

  function updatePlayBtn() {
    var b = document.getElementById('btn-play');
    if (!b) return;
    b.textContent = playing ? '❚❚ 暂停' : (idx >= steps.length - 1 && steps.length ? '▶ 重播' : '▶ 播放');
  }

  function step(d) {
    pause();
    goto(idx + d, false);
  }

  /* ===== 演示切换 ===== */
  function buildTabs() {
    // 按条目编号排序，让扩展进来的演示与原有顺序一致
    demos.sort(function (a, b) { return parseFloat(a.no) - parseFloat(b.no); });

    // 章节快捷筛选：36 个标签平铺太长，先按章筛
    var groupWrap = document.getElementById('groups');
    var chs = [];
    demos.forEach(function (d) {
      var k = d.ch;
      if (chs.indexOf(k) < 0) chs.push(k);
    });

    groupWrap.innerHTML = ['全部'].concat(chs).map(function (name, i) {
      return '<button class="viz-tab g" data-ch="' + (i === 0 ? '' : name) + '">' +
        (i === 0 ? '全部' : name.replace('第 ', '').replace(' · ', ' ')) + '</button>';
    }).join('');

    groupWrap.querySelectorAll('.viz-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        var ch = b.getAttribute('data-ch');
        groupWrap.querySelectorAll('.viz-tab').forEach(function (x) {
          if (x === b) x.classList.add('active');
          else x.classList.remove('active');
        });
        filterTabs(ch);
      });
    });
    groupWrap.firstChild.classList.add('active');

    var wrap = document.getElementById('tabs');
    wrap.innerHTML = demos.map(function (d) {
      return '<button class="viz-tab" data-id="' + d.id + '" data-ch="' + d.ch + '">' +
        d.no + ' ' + d.title + '</button>';
    }).join('');

    wrap.querySelectorAll('.viz-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        selectDemo(b.getAttribute('data-id'));
      });
    });
  }

  function filterTabs(ch) {
    var wrap = document.getElementById('tabs');
    var cur = demo ? demo.id : null;
    var visible = 0;
    wrap.querySelectorAll('.viz-tab').forEach(function (b) {
      var show = !ch || b.getAttribute('data-ch') === ch;
      b.style.display = show ? '' : 'none';
      if (show) visible++;
      if (show && b.getAttribute('data-id') === cur) b.classList.add('active');
      else b.classList.remove('active');
    });
    if (!visible) return;
    // 当前选中项被筛掉时，自动跳到该分类第一个
    var curEl = wrap.querySelector('.viz-tab.active');
    if (!curEl) {
      var first = Array.prototype.filter.call(wrap.querySelectorAll('.viz-tab'), function (b) {
        return b.style.display !== 'none';
      })[0];
      if (first) selectDemo(first.getAttribute('data-id'));
    }
  }

  function selectDemo(id) {
    var d = demos.filter(function (x) { return x.id === id; })[0];
    if (!d) d = demos[0];
    demo = d;

    pause();
    steps = d.build();
    idx = 0;
    prevIdx = 0;
    tAnim = 1;

    setText('v-no', d.no);
    setText('v-ch', d.ch);
    setText('v-title', d.title);
    setText('v-desc', d.desc);

    var link = document.getElementById('v-link');
    if (link) link.href = 'index.html#/' + d.item;

    var legend = document.getElementById('legend');
    if (legend) {
      legend.innerHTML = d.legend.map(function (l) {
        return '<span><i style="background:var(' + l.c + ')"></i>' + l.t + '</span>';
      }).join('');
    }

    var tabs = document.getElementById('tabs');
    if (tabs) {
      tabs.querySelectorAll('.viz-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-id') === d.id);
      });
    }

    // 只在动画页维护地址栏 hash，学习页的 hash 由 app.js 负责
    if (tabs && location.hash.slice(1) !== d.id) {
      try { history.replaceState(null, '', '#' + d.id); } catch (e) { /* 忽略 */ }
    }

    syncUI();
    updatePlayBtn();
    draw();
  }

  /* ===== 尺寸与主题 ===== */
  function fit() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, rect.width);
    H = Math.max(240, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function initTheme() {
    var t = 'dark';
    try { t = localStorage.getItem('algo-manual-theme') || document.documentElement.getAttribute('data-theme') || 'dark'; } catch (e) { /* 忽略 */ }
    document.documentElement.setAttribute('data-theme', t);

    document.getElementById('theme-btn').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('algo-manual-theme', next); } catch (e) { /* 忽略 */ }
      readPalette();
      draw();
    });
  }

  /* ===== 控制条事件（动画页与学习页共用） ===== */
  function bindControls() {
    var btnPlay = document.getElementById('btn-play');
    var btnNext = document.getElementById('btn-next');
    var btnPrev = document.getElementById('btn-prev');
    var btnReset = document.getElementById('btn-reset');
    var spd = document.getElementById('speed');
    var seek = document.getElementById('seek');

    if (btnPlay) btnPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
    if (btnNext) btnNext.addEventListener('click', function () { step(1); });
    if (btnPrev) btnPrev.addEventListener('click', function () { step(-1); });
    if (btnReset) btnReset.addEventListener('click', function () { pause(); goto(0, false); });
    if (spd) spd.addEventListener('change', function (e) { speed = parseFloat(e.target.value) || 1; });
    if (seek) {
      seek.addEventListener('input', function () {
        pause();
        goto(parseInt(seek.value, 10) || 0, false);
      });
    }
  }

  /* ===== 学习页嵌入：把播放器挂到「动画」卡片里 ===== */
  function mount(root, demoId) {
    if (!root) return false;
    var d = demos.filter(function (x) { return x.id === demoId; })[0];
    if (!d) return false;

    root.innerHTML =
      '<div class="stage-box">' +
      '<canvas id="stage"></canvas>' +
      '<div class="subtitle"><span class="step-badge" id="step-badge">1 / 1</span><span id="caption"></span></div>' +
      '</div>' +
      '<div class="controls">' +
      '<button id="btn-reset" class="ctl" title="回到第一步">↺</button>' +
      '<button id="btn-prev" class="ctl" title="上一步">‹</button>' +
      '<button id="btn-play" class="ctl play">▶ 播放</button>' +
      '<button id="btn-next" class="ctl" title="下一步">›</button>' +
      '<select id="speed" class="ctl" title="播放速度">' +
      '<option value="0.5">0.5×</option>' +
      '<option value="1" selected>1×</option>' +
      '<option value="1.5">1.5×</option>' +
      '<option value="2">2×</option>' +
      '<option value="4">4×</option>' +
      '</select>' +
      '<input id="seek" class="seek" type="range" min="0" max="1" value="0" step="1" aria-label="进度">' +
      '</div>' +
      '<div class="legend" id="legend"></div>';

    canvas = document.getElementById('stage');
    ctx = canvas.getContext('2d');
    speed = 1;

    readPalette();
    fit();
    bindControls();
    selectDemo(d.id);
    window.addEventListener('resize', fit);
    return true;
  }

  function unmount() {
    pause();
    window.removeEventListener('resize', fit);
    demo = null;
    steps = [];
    idx = 0;
    prevIdx = 0;
    canvas = null;
    ctx = null;
  }

  function init() {
    // 动画页才有这套静态结构；学习页由 app.js 调用 mount()
    if (!document.getElementById('tabs') || !document.getElementById('stage')) return;

    initTheme();
    readPalette();
    canvas = document.getElementById('stage');
    ctx = canvas.getContext('2d');
    buildTabs();

    var start = location.hash.slice(1);
    selectDemo(start || 'qs');

    fit();
    window.addEventListener('resize', fit);
    bindControls();

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (e.key === ' ' && tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'BUTTON') {
        e.preventDefault();
        if (playing) pause(); else play();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      }
    });

    window.addEventListener('hashchange', function () {
      var id = location.hash.slice(1);
      if (id && (!demo || id !== demo.id)) selectDemo(id);
    });
  }

  // 过渡动画循环：仅在有画布且正在插值时重绘，两种页面共用
  requestAnimationFrame(loop);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
