/* 动态规划进阶演示：区间 DP（石子合并）/ 树形 DP（最大独立集）/ 状压 DP（TSP）
 * 依赖 window.ALGO_VIZ 的 register / view / kit，纯数据 + 视图调用，不直接碰 canvas。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* ================= 4.6 区间 DP：石子合并 ================= */
  V.register({
    id: 'interval',
    no: '4.6',
    ch: '第 4 章 · 动态规划',
    title: '区间 DP',
    item: 'a4-6',
    desc: 'dp[l][r] 表示把 a[l..r] 合并成一堆的最小代价：按区间长度从小到大枚举，再枚举最后一次合并的分割点 k，取 dp[l][k] + dp[k+1][r] + 区间总和的较小者。',
    legend: [
      { c: '--accent', t: '正在计算的区间 dp[l][r]' },
      { c: '--ok', t: '转移来源的两个子区间' },
      { c: '--muted', t: '尚未算出 / 下三角无意义' }
    ],
    build: function () {
      var a = [3, 4, 6, 10];
      var n = a.length;
      var dp = [];
      var pre = [0];
      var list = [];
      var r, c, cut;

      for (r = 0; r < n; r++) {
        dp.push([]);
        pre.push(pre[r] + a[r]);
        for (c = 0; c < n; c++) dp[r][c] = undefined;
      }

      function sum(l, rr) {
        return pre[rr + 1] - pre[l];
      }

      function state(marks, note) {
        var m = [];
        for (var i = 0; i < n; i++) {
          var row = [];
          for (var j = 0; j < n; j++) {
            if (j < i) row.push('');
            else row.push(dp[i][j] === undefined ? '·' : String(dp[i][j]));
          }
          m.push(row);
        }
        return {
          m: m,
          rowH: ['l=0', 'l=1', 'l=2', 'l=3'],
          colH: ['r=0', 'r=1', 'r=2', 'r=3'],
          marks: marks || {},
          note: note
        };
      }

      /* 第 1 步：对角线 */
      var mk = {};
      for (r = 0; r < n; r++) {
        dp[r][r] = 0;
        mk[r + ',' + r] = 'found';
      }
      push(list, '石子排成一行 a = [3, 4, 6, 10]，前缀和 [0, 3, 7, 13, 23]。长度为 1 的区间只有一堆石子，合并代价 dp[i][i] = 0。',
        state(mk, '先填对角线：dp[i][i] = 0'));

      /* 长度 2 */
      for (r = 0; r + 1 < n; r++) {
        var c1 = r + 1;
        dp[r][c1] = 0 + 0 + sum(r, c1);
        var mk2 = {};
        mk2[r + ',' + c1] = 'cur';
        mk2[r + ',' + r] = 'found';
        mk2[c1 + ',' + c1] = 'found';
        push(list, '长度 2 的区间 [' + r + ',' + c1 + ']：总和 ' + a[r] + '+' + a[c1] + '=' + sum(r, c1) +
          '，只有 k=' + r + ' 一种分法，dp[' + r + '][' + c1 + '] = 0+0+' + sum(r, c1) + ' = ' + dp[r][c1] + '。',
          state(mk2, '长度 2：dp[' + r + '][' + c1 + '] = ' + dp[r][c1]));
      }

      push(list, '长度 2 的区间全部填完：dp[0][1] = 7、dp[1][2] = 10、dp[2][3] = 16。下面开始长度 3 的区间。',
        state({ '0,1': 'found', '1,2': 'found', '2,3': 'found' }, '长度 2 完成：7 / 10 / 16'));

      /* 长度 3 的区间 [0,2] */
      var mk3 = { '0,2': 'cur', '0,1': 'found', '1,2': 'found' };
      push(list, '区间 [0,2]：总和 3+4+6 = 13，最后一次合并的分割点 k 可以取 0 或 1，两种都试一遍。',
        state(mk3, '试 k=0 / k=1'));

      var v0 = dp[0][0] + dp[1][2];
      push(list, '[0,2] 试 k=0：左半 dp[0][0] = 0、右半 dp[1][2] = ' + dp[1][2] + '，代价 0+' + dp[1][2] + '+' + sum(0, 2) + ' = ' + (v0 + sum(0, 2)) + '。',
        state({ '0,2': 'cur', '0,0': 'found', '1,2': 'found' }, 'k=0 → ' + (v0 + sum(0, 2))));

      var v1 = dp[0][1] + dp[2][2];
      dp[0][2] = v1 + sum(0, 2);
      push(list, '[0,2] 试 k=1：左半 dp[0][1] = ' + dp[0][1] + '、右半 dp[2][2] = 0，代价 ' + dp[0][1] + '+0+' + sum(0, 2) +
        ' = ' + dp[0][2] + '，比 k=0 的 ' + (v0 + sum(0, 2)) + ' 更小，更新。',
        state({ '0,2': 'cur', '0,1': 'found', '2,2': 'found' }, 'k=1 → ' + dp[0][2] + ' 最优'));

      push(list, '区间 [0,2] 定值：dp[0][2] = ' + dp[0][2] + '（k=1）。也就是先把 3 和 4 合并成 ' + (a[0] + a[1]) +
        '（花 ' + dp[0][1] + '），再把 ' + (a[0] + a[1]) + ' 和 6 合并成 ' + sum(0, 2) + '（花 ' + sum(0, 2) + '），总代价 ' + dp[0][1] + '+' + sum(0, 2) + ' = ' + dp[0][2] + '。',
        state({ '0,2': 'found', '0,1': 'found', '1,2': 'found' }, 'dp[0][2] = ' + dp[0][2]));

      /* 长度 3 的区间 [1,3] */
      push(list, '区间 [1,3]：总和 4+6+10 = 20，分割点 k 可取 1 或 2。',
        state({ '1,3': 'cur', '1,2': 'found', '2,3': 'found' }, '试 k=1 / k=2'));

      var w0 = dp[1][1] + dp[2][3];
      push(list, '[1,3] 试 k=1：dp[1][1] + dp[2][3] = 0+' + dp[2][3] + ' = ' + w0 + '，总代价 ' + w0 + '+' + sum(1, 3) + ' = ' + (w0 + sum(1, 3)) + '。',
        state({ '1,3': 'cur', '2,3': 'found' }, 'k=1 → ' + (w0 + sum(1, 3))));

      var w1 = dp[1][2] + dp[3][3];
      dp[1][3] = w1 + sum(1, 3);
      push(list, '[1,3] 试 k=2：dp[1][2] + dp[3][3] = ' + dp[1][2] + '+0 = ' + w1 + '，总代价 ' + w1 + '+' + sum(1, 3) +
        ' = ' + dp[1][3] + '，比 k=1 的 ' + (w0 + sum(1, 3)) + ' 更小，更新。',
        state({ '1,3': 'cur', '1,2': 'found' }, 'k=2 → ' + dp[1][3] + ' 最优'));

      push(list, '区间 [1,3] 定值：dp[1][3] = ' + dp[1][3] + '（k=2）。长度 3 的两个区间都算完了，最后只剩整段 [0,3]。',
        state({ '0,2': 'found', '1,3': 'found' }, 'dp[1][3] = ' + dp[1][3]));

      /* 长度 4 的区间 [0,3] */
      push(list, '区间 [0,3]：总和 3+4+6+10 = ' + sum(0, 3) + '，分割点 k 可取 0、1、2，三个都算一遍挑最小。',
        state({ '0,3': 'cur' }, '试 k=0 / 1 / 2'));

      var bestV = Infinity;
      var cut = -1;

      var cands = [
        { k: 0, val: dp[0][0] + dp[1][3] },
        { k: 1, val: dp[0][1] + dp[2][3] },
        { k: 2, val: dp[0][2] + dp[3][3] }
      ];
      cands.forEach(function (cd) {
        var total = cd.val + sum(0, 3);
        var mm = { '0,3': 'cur' };
        mm[0 + ',' + cd.k] = 'found';
        mm[(cd.k + 1) + ',3'] = 'found';
        if (total <= bestV) {
          bestV = total;
          cut = cd.k;
          dp[0][3] = bestV;
          push(list, '[0,3] 试 k=' + cd.k + '：左侧 dp[0][' + cd.k + '] = ' + dp[0][cd.k] + '、右侧 dp[' + (cd.k + 1) + '][3] = ' + dp[cd.k + 1][3] +
            '，总代价 ' + cd.val + '+' + sum(0, 3) + ' = ' + total +
            (cut === cd.k && total < Infinity ? (cd.k === 0 ? '，暂时最优。' : '，比前面更小，更新最优。') : '。'),
            state(mm, 'k=' + cd.k + ' → ' + total + '，当前最优 k=' + cut));
        } else {
          push(list, '[0,3] 试 k=' + cd.k + '：左侧 dp[0][' + cd.k + '] = ' + dp[0][cd.k] + '、右侧 dp[' + (cd.k + 1) + '][3] = ' + dp[cd.k + 1][3] +
            '，总代价 ' + cd.val + '+' + sum(0, 3) + ' = ' + total + '，不如当前最优的 ' + bestV + '，舍弃。',
            state(mm, 'k=' + cd.k + ' → ' + total + '，偏大'));
        }
      });

      dp[0][3] = bestV;
      push(list, '整段填完：dp[0][3] = ' + dp[0][3] + '，最优分割点 k=' + cut + '。把 [3,4,6,10] 合并成一堆的最小总代价就是 ' + dp[0][3] + '。',
        state({ '0,3': 'found' }, '答案 dp[0][3] = ' + dp[0][3]));

      return list;
    },
    draw: function (cur) {
      V.view.matrix(cur);
    }
  });

  /* ================= 4.7 树形 DP：没有上司的舞会（最大独立集） ================= */
  V.register({
    id: 'treedp',
    no: '4.7',
    ch: '第 4 章 · 动态规划',
    title: '树形 DP',
    item: 'a4-7',
    desc: '每个节点只记两个状态：f[u][0] 表示不选 u 时的最优值、f[u][1] 表示选 u 时的最优值，按后序遍历从叶子往根推，父子状态互相排斥。',
    legend: [
      { c: '--accent', t: '正在计算的节点' },
      { c: '--ok', t: '已完成 / 最终入选' },
      { c: '--muted', t: '尚未算出 dp 值' }
    ],
    build: function () {
      var val = [4, 7, 2, 1, 5, 1, 3];
      var name = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      var kids = [[1, 2], [3, 4], [5, 6], [-1, -1], [-1, -1], [-1, -1], [-1, -1]];
      var pos = [[0.5, 0.03], [0.26, 0.39], [0.74, 0.39], [0.12, 0.77], [0.38, 0.77], [0.62, 0.77], [0.88, 0.77]];
      var f0 = [-1, -1, -1, -1, -1, -1, -1];
      var f1 = [-1, -1, -1, -1, -1, -1, -1];
      var done = [];
      var list = [];

      function state(mark, note) {
        var nodes = [];
        for (var q = 0; q < val.length; q++) {
          nodes.push({
            v: val[q],
            left: kids[q][0] < 0 ? null : kids[q][0],
            right: kids[q][1] < 0 ? null : kids[q][1],
            sub: f0[q] < 0 ? name[q] + ' 待算' : name[q] + ' [' + f0[q] + ',' + f1[q] + ']'
          });
        }
        return { nodes: nodes, pos: pos, mark: mark || {}, done: done.slice(), note: note };
      }

      function finish(idx) {
        done.push(idx);
      }

      push(list, '每个节点只记两个值：f[u][0] = 不选 u 时的最优值，f[u][1] = 选 u 时的最优值。整棵树按后序从叶子一层层往根算。',
        state({}, '后序：D(1) → E(5) → B(7) → F(1) → G(3) → C(2) → A(4)'));

      /* 叶子 D */
      f0[3] = 0;
      f1[3] = val[3];
      push(list, '叶子 D（值 1）：不选它得 0，选它得 1，所以 dp_D = [0, ' + f1[3] + ']。叶子没有儿子，两个状态就这么直接定下来。',
        state({ 3: 'cur' }, 'dp_D = [0, 1]'));
      finish(3);

      /* 叶子 E */
      f0[4] = 0;
      f1[4] = val[4];
      push(list, '叶子 E（值 5）：同理 dp_E = [0, ' + f1[4] + ']，选 E 就能拿到 5。',
        state({ 4: 'cur' }, 'dp_E = [0, 5]'));
      finish(4);

      /* 节点 B */
      var b0 = Math.max(f0[3], f1[3]) + Math.max(f0[4], f1[4]);
      var b1 = val[1] + f0[3] + f0[4];
      push(list, '节点 B（值 7）：选自己就要儿子都不选，f[B][1] = 7 + dp_D[0] + dp_E[0] = 7+0+0 = ' + b1 +
        '；不选自己则两个儿子各取最优，f[B][0] = max(0,1) + max(0,5) = 1+5 = ' + b0 + '。',
        state({ 1: 'cur' }, 'f[B][1] = 7，f[B][0] = 6'));
      f0[1] = b0;
      f1[1] = b1;
      push(list, 'B 选自己得 ' + b1 + '，比不选的 ' + b0 + ' 更大，取 ' + b1 + '，于是 dp_B = [' + f0[1] + ', ' + f1[1] + ']。',
        state({ 1: 'cur' }, 'dp_B = [6, 7]'));
      finish(1);

      /* 叶子 F、G */
      f0[5] = 0;
      f1[5] = val[5];
      push(list, '叶子 F（值 1）：dp_F = [0, ' + f1[5] + ']。',
        state({ 5: 'cur' }, 'dp_F = [0, 1]'));
      finish(5);

      f0[6] = 0;
      f1[6] = val[6];
      push(list, '叶子 G（值 3）：dp_G = [0, ' + f1[6] + ']。到此右子树的两个叶子也备齐了。',
        state({ 6: 'cur' }, 'dp_G = [0, 3]'));
      finish(6);

      /* 节点 C */
      var c0 = Math.max(f0[5], f1[5]) + Math.max(f0[6], f1[6]);
      var c1 = val[2] + f0[5] + f0[6];
      push(list, '节点 C（值 2）：选自己 f[C][1] = 2 + dp_F[0] + dp_G[0] = 2+0+0 = ' + c1 +
        '；不选自己 f[C][0] = max(0,1) + max(0,3) = 1+3 = ' + c0 + '。',
        state({ 2: 'cur' }, 'f[C][1] = 2，f[C][0] = 4'));
      f0[2] = c0;
      f1[2] = c1;
      push(list, 'C 这次反过来：不选它反而更大（选 C 会把两个儿子都锁死），取 ' + c0 + '，dp_C = [' + f0[2] + ', ' + f1[2] + ']。',
        state({ 2: 'cur' }, 'dp_C = [4, 2]'));
      finish(2);

      /* 根 A */
      var a0 = Math.max(f0[1], f1[1]) + Math.max(f0[2], f1[2]);
      var a1 = val[0] + f0[1] + f0[2];
      push(list, '根 A（值 4）：不选自己 f[A][0] = max(6,7) + max(4,2) = 7+4 = ' + a0 +
        '；选自己 f[A][1] = 4 + dp_B[0] + dp_C[0] = 4+6+4 = ' + a1 + '。',
        state({ 0: 'cur' }, 'f[A][0] = 11，f[A][1] = 14'));
      f0[0] = a0;
      f1[0] = a1;
      push(list, '两端取大：dp_A = [' + f0[0] + ', ' + f1[0] + ']，选 A 值 ' + a1 + '，不选 A 值 ' + a0 + '，因此答案是 ' + Math.max(a0, a1) + '。',
        state({ 0: 'cur' }, 'dp_A = [11, 14]'));
      finish(0);

      var best = Math.max(f0[0], f1[0]);
      push(list, '全树答案 = max(dp_A) = ' + best + '，对应方案 {A, D, E, F, G}，权重 4+1+5+1+3 = ' + best + '。',
        state({ 0: 'found', 3: 'found', 4: 'found', 5: 'found', 6: 'found' }, '答案 = 14（选 A、D、E、F、G）'));

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* ================= 4.8 状压 DP：TSP ================= */
  V.register({
    id: 'bitdp',
    no: '4.8',
    ch: '第 4 章 · 动态规划',
    title: '状压 DP',
    item: 'a4-8',
    desc: '用二进制 mask 表示「已访问城市集合」，dp[mask][j] 表示走完 mask 且最后停在城市 j 的最小花费；按集合大小从小到大转移，最后补一条回到起点的边。',
    legend: [
      { c: '--accent', t: '刚刚算出的状态行' },
      { c: '--ok', t: '最终答案' },
      { c: '--muted', t: '已算出的状态' }
    ],
    build: function () {
      var n = 4;
      var cost = [[0, 4, 7, 5], [4, 0, 3, 8], [7, 3, 0, 6], [5, 8, 6, 0]];
      var dp = {};
      var from = {};
      var order = [];
      var list = [];

      function key(m, j) { return m * n + j; }

      function bits(m) {
        var s = '';
        for (var b = n - 1; b >= 0; b--) s += String((m >> b) & 1);
        return s;
      }

      function cities(m) {
        var out = [];
        for (var b = 0; b < n; b++) {
          if (m & (1 << b)) out.push(b);
        }
        return out;
      }

      function rows() {
        var out = [];
        for (var q = 0; q < order.length; q++) {
          var kk = order[q];
          var m = Math.floor(kk / n);
          var j = kk % n;
          var pm = m ^ (1 << j);
          out.push([
            'mask=' + bits(m),
            'j=' + j,
            'dp=' + dp[kk],
            from[kk] === undefined ? '起点' : '← mask=' + bits(pm) + ' j=' + from[kk]
          ]);
        }
        return out;
      }

      function snap(cap, note, suffix, hot) {
        push(list, cap, {
          head: ['状态', '末城', '花费', '来源'],
          rows: rows(),
          hot: hot === undefined ? order.length - 1 : hot,
          title: 'TSP 状压 DP：dp[集合][末城] 的最小花费',
          note: note,
          suffix: suffix
        });
      }

      dp[key(1, 0)] = 0;
      order.push(key(1, 0));
      snap('4 个城市，mask 的 4 位从左到右依次是城市 3、2、1、0。起点固定为城市 0：mask=0001、末城 0，dp = 0，其余状态先记作无穷大。',
        '二进制 0001 = 只访问过城市 0', '已算出 1 个状态');

      var mask, j, s, pm, cs, i, kk, bestV, bestI, cands, cd, txt, candTxt;

      for (s = 2; s <= n; s++) {
        for (mask = 1; mask < (1 << n); mask++) {
          if (!(mask & 1)) continue;
          if (cities(mask).length !== s) continue;
          for (j = 1; j < n; j++) {
            if (!(mask & (1 << j))) continue;
            pm = mask ^ (1 << j);
            cs = cities(pm);
            cands = [];
            for (i = 0; i < cs.length; i++) {
              kk = key(pm, cs[i]);
              if (dp[kk] === undefined) continue;
              cands.push({ i: cs[i], base: dp[kk], add: cost[cs[i]][j], total: dp[kk] + cost[cs[i]][j] });
            }
            bestV = Infinity;
            bestI = -1;
            for (i = 0; i < cands.length; i++) {
              if (cands[i].total < bestV) {
                bestV = cands[i].total;
                bestI = cands[i].i;
              }
            }
            dp[key(mask, j)] = bestV;
            from[key(mask, j)] = bestI;
            order.push(key(mask, j));

            candTxt = [];
            for (i = 0; i < cands.length; i++) {
              cd = cands[i];
              candTxt.push('由末城 ' + cd.i + ' 来 ' + cd.base + '+cost[' + cd.i + '][' + j + ']=' + cd.add + ' → ' + cd.total);
            }
            if (cands.length === 1) {
              txt = '当前集合 {' + cs.join(',') + '}（mask=' + bits(pm) + '）末城 ' + bestI + '，尝试加入城市 ' + j + '：' +
                candTxt[0] + '，得到 mask=' + bits(mask) + ' 末城 ' + j + ' 的 dp = ' + bestV + '。';
            } else {
              txt = '当前集合 {' + cs.join(',') + '}，尝试在末尾加入城市 ' + j + '：' + candTxt.join('；') +
                '。取更小的 ' + bestV + '（从城市 ' + bestI + ' 过来），比另一种方案更优，更新。';
            }
            snap(txt, 'mask=' + bits(mask) + ' 表示集合 {' + cities(mask).join(',') + '}，末城 ' + j,
              '已算出 ' + order.length + ' 个状态');
          }
        }
      }

      var full = (1 << n) - 1;
      var endJ = -1;
      var total = Infinity;
      var retTxt = [];
      var retVal = [];
      var t;
      for (j = 1; j < n; j++) {
        t = dp[key(full, j)] + cost[j][0];
        retTxt.push('末城 ' + j + '：' + dp[key(full, j)] + '+cost[' + j + '][0]=' + cost[j][0] + ' → ' + t);
        retVal.push(t);
        if (t < total) {
          total = t;
          endJ = j;
        }
      }
      snap('所有集合都转移完了，最后补上回到起点 0 的边：' + retTxt.join('；') + '。最小的总代价是 ' + total + '。',
        '回到起点的三条闭环：' + retVal.join(' / '), '当前最小总代价 = ' + total, -1);

      var path = [endJ];
      var mm = full;
      var jj = endJ;
      while (from[key(mm, jj)] !== undefined) {
        var pv = from[key(mm, jj)];
        mm = mm ^ (1 << jj);
        jj = pv;
        path.push(jj);
      }
      path.reverse();
      path.push(0);

      var sumTxt = [];
      var sumTotal = 0;
      for (i = 1; i < path.length; i++) {
        sumTotal += cost[path[i - 1]][path[i]];
        sumTxt.push(cost[path[i - 1]][path[i]]);
      }
      snap('沿来源指针回溯：最优路径是 ' + path.join(' → ') + '，边权依次 ' + sumTxt.join('+') + ' = ' + sumTotal +
        '，这就是 4 个城市的最短巡回。',
        '16 个集合 × 4 个末城，共 64 个状态，O(2^n · n^2)',
        '答案：' + path.join('→') + '，总代价 ' + sumTotal, -1);

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });
})();
