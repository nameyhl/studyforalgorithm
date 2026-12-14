/* 第 4 章动态规划扩展演示：完全背包 / LIS / LCS / 编辑距离
 * 全部基于 window.ALGO_VIZ 提供的视图组件绘制。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  /* --- 4.2 完全背包 --- */
  V.register({
    id: 'knap2',
    no: '4.2',
    ch: '第 4 章 · 动态规划',
    title: '完全背包',
    item: 'a4-2',
    desc: '一维 dp[j] 表示容量 j 的最大价值；容量从小到大正序遍历，dp[j-w] 就是本轮刚更新过的值，于是同一件物品可以被重复选中。',
    legend: [
      { c: '--accent', t: '正在更新的 dp[j]' },
      { c: '--ok', t: '转移来源 dp[j-w]' },
      { c: '--muted', t: '当前物品装不下' }
    ],
    build: function () {
      var W = 7;
      var items = [[2, 3], [3, 4], [4, 5]];
      var dp = [0, 0, 0, 0, 0, 0, 0, 0];
      var list = [];

      function snap(capText, extra) {
        extra = extra || {};
        var st = {
          arr: dp.slice(),
          marks: extra.marks || {},
          ptr: extra.ptr || {},
          note: extra.note === undefined ? 'dp[j] = max(dp[j], dp[j-w] + v)，j 正序' : extra.note
        };
        if (extra.ranges) st.ranges = extra.ranges;
        list.push({ cap: capText, state: st });
      }

      snap('完全背包允许每件物品选任意多次。dp[j] 表示容量为 j 时的最大价值，初始 dp[0..7] 全为 0；下面按容量 j 从小到大正序推进。',
        { ptr: { j: 0 } });

      var t;
      for (t = 0; t < items.length; t++) {
        var w = items[t][0];
        var v = items[t][1];
        var fresh = {};

        snap('处理物品 ' + (t + 1) + '（w=' + w + ', v=' + v + '）：容量 j=0..' + (w - 1) + ' 连一件都装不下，dp 保持原值；从 j=' + w + ' 开始正序尝试装入。',
          {
            ranges: { 'j<w': { l: 0, r: w - 1, kind: 'muted' } },
            ptr: { j: w },
            note: '物品 ' + (t + 1) + '：w=' + w + ', v=' + v
          });

        for (var j = w; j <= W; j++) {
          var old = dp[j];
          var cand = dp[j - w] + v;
          var fromFresh = fresh[j - w] === true;
          var marks = {};
          marks[j] = 'cur';
          marks[j - w] = 'ok';

          if (cand > old) {
            dp[j] = cand;
            fresh[j] = true;
            snap(
              '物品 ' + (t + 1) + '（w=' + w + ', v=' + v + '），容量 j=' + j + '：' +
              (fromFresh ? 'dp[' + (j - w) + '] 本轮已被更新为 ' + dp[j - w] + '，说明这件物品可以再选一次；' : 'dp[' + (j - w) + '] = ' + dp[j - w] + '，选它得 ' + cand + '；') +
              cand + ' > 原 dp[' + j + '] = ' + old + '，更新为 ' + cand + '。',
              { marks: marks, ptr: { j: j }, note: 'dp[' + j + '] = max(' + old + ', ' + dp[j - w] + '+' + v + ') = ' + cand }
            );
          } else {
            snap(
              '物品 ' + (t + 1) + '（w=' + w + ', v=' + v + '），容量 j=' + j + '：' +
              '从 dp[' + (j - w) + '] = ' + dp[j - w] + ' 再装一件只能得 ' + cand + '，不超过原 dp[' + j + '] = ' + old + '，保持不变。',
              { marks: marks, ptr: { j: j }, note: 'dp[' + j + '] = max(' + old + ', ' + cand + ') = ' + dp[j] }
            );
          }
        }
      }

      var allDone = {};
      for (var k = 0; k <= W; k++) allDone[k] = 'done';
      snap('三件物品全部处理完：dp = [' + dp.join(', ') + ']。容量 7 的最优方案是物品 1 选两次 + 物品 2 选一次（重量 2+2+3=7，价值 3+3+4=10）。对比 0-1 背包：若这里改成倒序，dp[2] 不会在本轮被更新，就退化成每件物品至多选一次。',
        { marks: allDone, ptr: {}, note: '答案 dp[7] = ' + dp[W] });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* --- 4.3 最长上升子序列 LIS --- */
  V.register({
    id: 'lis',
    no: '4.3',
    ch: '第 4 章 · 动态规划',
    title: '最长上升子序列 LIS',
    item: 'a4-3',
    desc: 'dp[i] 表示以 a[i] 结尾的最长上升子序列长度；枚举所有 j < i 且 a[j] < a[i]，取 dp[j] 的最大值再加 1。',
    legend: [
      { c: '--accent', t: '当前 i（正在求 dp[i]）' },
      { c: '--ok', t: '正在比较的 j / 最终答案' },
      { c: '--muted', t: 'dp 辅助数组' }
    ],
    build: function () {
      var a = [10, 9, 2, 5, 3, 7, 101, 18];
      var dp = [1, 1, 1, 1, 1, 1, 1, 1];
      var list = [];

      function snap(capText, i, j, dpMarks, arrMarks) {
        list.push({
          cap: capText,
          state: {
            arr: a.slice(),
            marks: arrMarks || {},
            ptr: { i: i, j: j === undefined ? null : j },
            tmp: { name: 'dp', arr: dp.slice(), marks: dpMarks || {} },
            note: 'dp[i] = max(dp[j]) + 1，要求 j < i 且 a[j] < a[i]'
          }
        });
      }

      snap('原数组 a = [10, 9, 2, 5, 3, 7, 101, 18]。dp[i] 表示「以 a[i] 结尾」的最长上升子序列长度，每个元素至少能单独成串，先全部置 1。',
        0, null, {});

      snap('i=0，a[0]=10：左边没有元素可以接在它前面，dp[0]=1。',
        0, null, { 0: 'cur' }, { 0: 'cur' });

      snap('i=1，a[1]=9：与 a[0]=10 比较，10 ≥ 9，不满足 a[j] < a[i]，接不上，dp[1]=1。',
        1, 0, { 1: 'cur' }, { 1: 'cur', 0: 'ok' });

      snap('i=2，a[2]=2：a[0]=10、a[1]=9 都大于 2，逐个比较全部失败，dp[2]=1。',
        2, 1, { 2: 'cur' }, { 2: 'cur', 1: 'ok' });

      snap('i=3，a[3]=5：a[0]=10、a[1]=9 太大跳过；a[2]=2 < 5，候选 dp[2]+1 = 2，没有更优的 j，dp[3]=2。',
        3, 2, { 3: 'cur' }, { 3: 'cur', 2: 'ok' });

      snap('i=4，a[4]=3：a[0]=10、a[1]=9 跳过；a[2]=2 < 3 给出候选 dp[2]+1=2；a[3]=5 ≥ 3 也跳过，dp[4]=2。',
        4, 3, { 4: 'cur' }, { 4: 'cur', 2: 'ok' });

      snap('i=5，a[5]=7：a[2]=2 < 7，候选 dp[2]+1 = 2；再看 a[3]=5 < 7，候选 dp[3]+1 = 3，更优，当前最优记为 3。',
        5, 3, {}, { 5: 'cur', 3: 'ok' });

      snap('a[4]=3 < 7 也能接，候选 dp[4]+1 = 3，与当前最优 3 持平不更新；dp[5]=3，对应子序列 2 → 5 → 7。',
        5, 4, { 5: 'cur' }, { 5: 'cur', 4: 'ok' });

      snap('i=6，a[6]=101 比前面所有元素都大：取 max(dp[0..5]) = dp[5] = 3，于是 dp[6] = 3 + 1 = 4。',
        6, 5, { 6: 'cur' }, { 6: 'cur', 5: 'ok' });

      snap('i=7，a[7]=18：a[0]=10、a[1]=9、a[2]=2 都小于 18，候选 dp[j]+1 都是 2；a[3]=5、a[4]=3 的候选是 3。',
        7, 4, {}, { 7: 'cur', 4: 'ok' });

      snap('a[5]=7 < 18，候选 dp[5]+1 = 4，超过前面的 3；a[6]=101 ≥ 18 跳过，dp[7]=4，对应 2 → 3 → 7 → 18。',
        7, 5, { 7: 'cur' }, { 7: 'cur', 5: 'ok' });

      var done = {};
      for (var k = 0; k < dp.length; k++) done[k] = 'done';
      snap('扫描完成：dp = [1, 1, 1, 2, 2, 3, 4, 4]。答案是 dp 的最大值 4，最长上升子序列长度为 4，例如 2 → 3 → 7 → 18。',
        null, null, done, { 2: 'found', 4: 'found', 5: 'found', 7: 'found' });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* --- 4.4 最长公共子序列 LCS --- */
  V.register({
    id: 'lcs',
    no: '4.4',
    ch: '第 4 章 · 动态规划',
    title: '最长公共子序列 LCS',
    item: 'a4-4',
    desc: 'dp[i][j] 表示 A 的前 i+1 个字符与 B 的前 j+1 个字符的 LCS 长度；字符相等走对角线加 1，否则取上方与左方的较大值。',
    legend: [
      { c: '--accent', t: '本步正在填写的格子' },
      { c: '--ok', t: '对角线来源 / 回溯路径 / 答案' },
      { c: '--muted', t: '行列字符标签' }
    ],
    build: function () {
      var A = 'ABCBDAB';
      var B = 'BDCAB';
      var n = A.length;
      var mm = B.length;
      var full = [];
      var i;
      var j;

      for (i = 0; i < n; i++) {
        full.push([]);
        for (j = 0; j < mm; j++) {
          if (A.charAt(i) === B.charAt(j)) {
            full[i][j] = (i > 0 && j > 0 ? full[i - 1][j - 1] : 0) + 1;
          } else {
            var up = i > 0 ? full[i - 1][j] : 0;
            var left = j > 0 ? full[i][j - 1] : 0;
            full[i][j] = up > left ? up : left;
          }
        }
      }

      var m = [];
      for (i = 0; i < n; i++) {
        m.push([]);
        for (j = 0; j < mm; j++) m[i].push(0);
      }

      var rowH = A.split('');
      var colH = B.split('');
      var list = [];

      function copyM() {
        var out = [];
        for (var r = 0; r < m.length; r++) out.push(m[r].slice());
        return out;
      }

      function put(cells) {
        for (var k = 0; k < cells.length; k++) m[cells[k][0]][cells[k][1]] = full[cells[k][0]][cells[k][1]];
      }

      function snap(capText, cells, srcs) {
        var marks = {};
        var k;
        for (k = 0; k < cells.length; k++) marks[cells[k][0] + ',' + cells[k][1]] = 'cur';
        for (k = 0; k < srcs.length; k++) {
          var key = srcs[k][0] + ',' + srcs[k][1];
          if (!marks[key]) marks[key] = 'ok';
        }
        list.push({
          cap: capText,
          state: {
            m: copyM(),
            rowH: rowH,
            colH: colH,
            marks: marks,
            note: 'A = ABCBDAB（行）     B = BDCAB（列）'
          }
        });
      }

      snap('最长公共子序列：行是 A = ABCBDAB，列是 B = BDCAB。dp[i][j] 表示 A 前 i+1 个字符与 B 前 j+1 个字符的 LCS 长度：字符相等走对角线 +1，否则取上方与左方的较大值。',
        [], []);

      put([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]);
      snap("i=0，A[0]='A'：B[0..2] 是 B / D / C，都不等，dp[0][0]=dp[0][1]=dp[0][2]=0；B[3]='A' 相等，dp[0][3]=0+1=1；B[4]='B' 不等，继承左侧 dp[0][3]=1。",
        [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 3]]);

      put([[1, 0]]);
      snap("i=1，A[1]='B' 与 B[0]='B' 相等：dp[1][0] = dp[0][-1] + 1 = 1（左侧越界按空串 0 计算）。",
        [[1, 0]], []);

      put([[1, 1], [1, 2], [1, 3]]);
      snap("i=1，A[1]='B'：j=1 的 'D'、j=2 的 'C'、j=3 的 'A' 都不等，分别取 max(上, 左)：dp[1][1]=max(0, 1)=1，dp[1][2]=max(0, 1)=1，dp[1][3]=max(1, 1)=1。",
        [[1, 1], [1, 2], [1, 3]], [[0, 1], [1, 0]]);

      put([[1, 4]]);
      snap("i=1，A[1]='B' 与 B[4]='B' 相等，走对角线：dp[1][4] = dp[0][3] + 1 = 1 + 1 = 2。",
        [[1, 4]], [[0, 3]]);

      put([[2, 0], [2, 1]]);
      snap("i=2，A[2]='C'：与 B[0]='B'、B[1]='D' 都不等，dp[2][0]=max(上 dp[1][0]=1, 左 0)=1，dp[2][1]=max(上 1, 左 1)=1。",
        [[2, 0], [2, 1]], [[1, 0], [1, 1]]);

      put([[2, 2]]);
      snap("i=2，A[2]='C' 与 B[2]='C' 相等，走对角线：dp[2][2] = dp[1][1] + 1 = 1 + 1 = 2。",
        [[2, 2]], [[1, 1]]);

      put([[2, 3], [2, 4]]);
      snap("i=2，A[2]='C'：j=3 的 'A'、j=4 的 'B' 都不等，dp[2][3]=max(上 dp[1][3]=1, 左 2)=2，dp[2][4]=max(上 2, 左 2)=2。",
        [[2, 3], [2, 4]], [[1, 2], [2, 2]]);

      put([[3, 0]]);
      snap("i=3，A[3]='B' 与 B[0]='B' 相等：dp[3][0] = dp[2][-1] + 1 = 1。",
        [[3, 0]], []);

      put([[3, 1], [3, 2], [3, 3]]);
      snap("i=3，A[3]='B'：j=1 'D'、j=2 'C'、j=3 'A' 都不等，dp[3][1]=max(上 1, 左 1)=1，dp[3][2]=max(上 dp[2][2]=2, 左 1)=2，dp[3][3]=max(上 2, 左 2)=2。",
        [[3, 1], [3, 2], [3, 3]], [[2, 2], [2, 3]]);

      put([[3, 4]]);
      snap("i=3，A[3]='B' 与 B[4]='B' 相等：dp[3][4] = dp[2][3] + 1 = 2 + 1 = 3。",
        [[3, 4]], [[2, 3]]);

      put([[4, 0], [4, 1]]);
      snap("i=4，A[4]='D'：j=0 的 'B' 不等，dp[4][0]=max(上 dp[3][0]=1, 左 0)=1；j=1 的 'D' 相等，dp[4][1] = dp[3][0] + 1 = 2。",
        [[4, 0], [4, 1]], [[3, 0]]);

      put([[4, 2], [4, 3], [4, 4]]);
      snap("i=4，A[4]='D'：j=2 'C'、j=3 'A'、j=4 'B' 都不等，dp[4][2]=max(上 2, 左 2)=2，dp[4][3]=max(上 2, 左 2)=2，dp[4][4]=max(上 dp[3][4]=3, 左 2)=3。",
        [[4, 2], [4, 3], [4, 4]], [[3, 4]]);

      put([[5, 0], [5, 1]]);
      snap("i=5，A[5]='A'：j=0 'B' 不等，dp[5][0]=max(上 1, 左 0)=1；j=1 'D' 不等，dp[5][1]=max(上 dp[4][1]=2, 左 1)=2。",
        [[5, 0], [5, 1]], [[4, 0], [4, 1]]);

      put([[5, 2]]);
      snap("j=2 的 'C' 与 A[5]='A' 不等：dp[5][2]=max(上 dp[4][2]=2, 左 dp[5][1]=2)=2。",
        [[5, 2]], [[4, 2], [5, 1]]);

      put([[5, 3]]);
      snap("i=5，A[5]='A' 与 B[3]='A' 相等，走对角线：dp[5][3] = dp[4][2] + 1 = 2 + 1 = 3。",
        [[5, 3]], [[4, 2]]);

      put([[5, 4]]);
      snap("j=4 的 'B' 与 A[5]='A' 不等：dp[5][4]=max(上 dp[4][4]=3, 左 dp[5][3]=3)=3。",
        [[5, 4]], [[4, 4], [5, 3]]);

      put([[6, 0]]);
      snap("i=6，A[6]='B' 与 B[0]='B' 相等：dp[6][0] = dp[5][-1] + 1 = 1。",
        [[6, 0]], []);

      put([[6, 1], [6, 2], [6, 3]]);
      snap("i=6，A[6]='B'：j=1 'D'、j=2 'C'、j=3 'A' 都不等，dp[6][1]=max(上 2, 左 1)=2，dp[6][2]=max(上 2, 左 2)=2，dp[6][3]=max(上 3, 左 2)=3。",
        [[6, 1], [6, 2], [6, 3]], [[5, 3], [6, 2]]);

      put([[6, 4]]);
      snap("i=6，A[6]='B' 与 B[4]='B' 相等：dp[6][4] = dp[5][3] + 1 = 3 + 1 = 4，整张表的最大值就是 4。",
        [[6, 4]], [[5, 3]]);

      var path = [[1, 0], [1, 1], [2, 2], [3, 2], [4, 2], [5, 3], [6, 4]];
      var pathMarks = {};
      for (var q = 0; q < path.length; q++) pathMarks[path[q][0] + ',' + path[q][1]] = 'ok';
      pathMarks['6,4'] = 'found';
      list.push({
        cap: "回溯：从 dp[6][4]=4 出发。A[6]='B' 与 B[4]='B' 相等，收下 'B' 走到 (5,3)；A[5]='A' 与 B[3]='A' 相等，收下 'A' 走到 (4,2)；A[4]='D' 与 B[2]='C' 不等且 dp[3][2]=dp[4][1]=2，向上一格到 (3,2)；A[3]='B' 与 'C' 不等且 dp[2][2]=2 > dp[3][1]=1，再向上到 (2,2)；A[2]='C' 与 B[2]='C' 相等，收下 'C' 走到 (1,1)；dp[0][1]=0 < dp[1][0]=1 向左到 (1,0)，A[1]='B' 与 B[0]='B' 相等，收下 'B'。",
        state: {
          m: copyM(),
          rowH: rowH,
          colH: colH,
          marks: pathMarks,
          path: path,
          note: '绿色折线就是回溯得到的 LCS 构造路径'
        }
      });

      list.push({
        cap: "答案：dp[6][4] = 4，A 与 B 的最长公共子序列长度为 4，回溯得到的其中一条是 \"BCAB\"（对应 A 的下标 1、2、5、6，B 的下标 0、2、3、4）。",
        state: {
          m: copyM(),
          rowH: rowH,
          colH: colH,
          marks: pathMarks,
          path: path,
          note: 'LCS 长度 = 4，一条解为 BCAB'
        }
      });

      return list;
    },
    draw: function (cur) {
      V.view.matrix(cur);
    }
  });

  /* --- 4.5 编辑距离 --- */
  V.register({
    id: 'edit',
    no: '4.5',
    ch: '第 4 章 · 动态规划',
    title: '编辑距离',
    item: 'a4-5',
    desc: '把 horse 改成 ros，每次可替换、删除或插入一个字符，代价均为 1；dp[i][j] 取三种操作中的最小值。',
    legend: [
      { c: '--accent', t: '本步正在填写的格子' },
      { c: '--ok', t: '最优转移来源 / 答案' },
      { c: '--muted', t: '行列字符标签' }
    ],
    build: function () {
      var S = 'horse';
      var T = 'ros';
      var n = S.length;
      var mm = T.length;
      var dp = [];
      var i;
      var j;

      function at(x, y) {
        if (x < 0 && y < 0) return 0;
        if (x < 0) return y + 1;
        if (y < 0) return x + 1;
        return dp[x][y];
      }

      for (i = 0; i < n; i++) {
        dp.push([]);
        for (j = 0; j < mm; j++) {
          if (S.charAt(i) === T.charAt(j)) {
            dp[i][j] = at(i - 1, j - 1);
          } else {
            var sub = at(i - 1, j - 1) + 1;
            var del = at(i - 1, j) + 1;
            var ins = at(i, j - 1) + 1;
            dp[i][j] = Math.min(sub, del, ins);
          }
        }
      }

      var m = [];
      for (i = 0; i < n; i++) {
        m.push([]);
        for (j = 0; j < mm; j++) m[i].push('');
      }

      var rowH = S.split('');
      var colH = T.split('');
      var list = [];
      var NOTE = 'horse → ros，替换 / 删除 / 插入 各计 1 步';

      function copyM() {
        var out = [];
        for (var r = 0; r < m.length; r++) out.push(m[r].slice());
        return out;
      }

      function srcFor(x, y) {
        var a = S.charAt(x);
        var b = T.charAt(y);
        if (a === b) {
          return (x > 0 && y > 0) ? [[x - 1, y - 1]] : [];
        }
        if (x === 0 && y === 0) return [];
        if (x === 0) return [[x, y - 1]];
        if (y === 0) return [[x - 1, y]];
        var best = dp[x][y];
        var out = [];
        if (at(x - 1, y - 1) + 1 === best) out.push([x - 1, y - 1]);
        if (at(x - 1, y) + 1 === best) out.push([x - 1, y]);
        if (at(x, y - 1) + 1 === best) out.push([x, y - 1]);
        return out;
      }

      function capFor(x, y) {
        var a = S.charAt(x);
        var b = T.charAt(y);
        if (a === b) {
          if (y === 0) {
            return "'" + a + "' 与 '" + b + "' 相等：第一列没有左邻可转移，只能沿对角线沿用 dp[" + (x - 1) + "][-1] = " + at(x - 1, -1) +
              "（先把前面的字符删光），dp[" + x + "][0] = " + dp[x][0] + "。";
          }
          return "'" + a + "' 与 '" + b + "' 相等：直接沿用对角线 dp[" + (x - 1) + "][" + (y - 1) + "] = " + at(x - 1, y - 1) +
            "，不再付出替换代价，dp[" + x + "][" + y + "] = " + dp[x][y] + "。";
        }
        if (x === 0 && y === 0) {
          return "'h' 与 'r' 不等，取三种操作的最小值：替换 dp[-1][-1]+1 = 1，删除和插入都要多走一步，所以 dp[0][0] = " + dp[0][0] + "。";
        }
        if (x === 0) {
          return "'" + a + "' 与 '" + b + "' 不等：horse 目前只有 1 个字符，只能靠插入补齐，dp[0][" + y + "] = dp[0][" + (y - 1) + "] + 1 = " + dp[x][y] + "。";
        }
        if (y === 0) {
          return "'" + a + "' 与 '" + b + "' 不等：ros 目前只有 1 个字符，只能靠删除，dp[" + x + "][0] = dp[" + (x - 1) + "][0] + 1 = " + dp[x][y] + "。";
        }
        return "'" + a + "' 与 '" + b + "' 不等：替换 dp[" + (x - 1) + "][" + (y - 1) + "]+1 = " + (at(x - 1, y - 1) + 1) +
          "，删除 dp[" + (x - 1) + "][" + y + "]+1 = " + (at(x - 1, y) + 1) +
          "，插入 dp[" + x + "][" + (y - 1) + "]+1 = " + (at(x, y - 1) + 1) +
          "，取三种操作最小值 " + dp[x][y] + "，dp[" + x + "][" + y + "] = " + dp[x][y] + "。";
      }

      function snap(capText, cells, srcs) {
        var marks = {};
        var k;
        for (k = 0; k < cells.length; k++) marks[cells[k][0] + ',' + cells[k][1]] = 'cur';
        for (k = 0; k < srcs.length; k++) {
          var key = srcs[k][0] + ',' + srcs[k][1];
          if (!marks[key]) marks[key] = 'ok';
        }
        list.push({
          cap: capText,
          state: { m: copyM(), rowH: rowH, colH: colH, marks: marks, note: NOTE }
        });
      }

      snap("编辑距离：把 horse 改成 ros，允许替换 / 删除 / 插入，每次代价都是 1。dp[i][j] 表示 horse 前 i+1 个字符变成 ros 前 j+1 个字符的最小代价，逐格填写。",
        [], []);

      for (i = 0; i < n; i++) {
        for (j = 0; j < mm; j++) {
          m[i][j] = dp[i][j];
          snap(capFor(i, j), [[i, j]], srcFor(i, j));
        }
      }

      var doneMarks = {};
      for (i = 0; i < n; i++) {
        for (j = 0; j < mm; j++) doneMarks[i + ',' + j] = 'done';
      }
      doneMarks[(n - 1) + ',' + (mm - 1)] = 'found';
      list.push({
        cap: '答案 dp[4][2] = 3：horse 变成 ros 最少需要 3 步，例如把 h 替换成 r、删掉 r、再删掉 e（horse → rorse → rose → ros）。',
        state: {
          m: copyM(),
          rowH: rowH,
          colH: colH,
          marks: doneMarks,
          note: '最小编辑距离 = dp[4][2] = 3'
        }
      });

      return list;
    },
    draw: function (cur) {
      V.view.matrix(cur);
    }
  });

})();
