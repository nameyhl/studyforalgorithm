/* 数学专题演示：快速幂 / GCD 与扩展 GCD / 素数筛 / 组合数 / 矩阵快速幂
 * 依赖 window.ALGO_VIZ 的 register / view / kit，纯数据 + 视图调用，不直接碰 canvas。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* ================= 5.1 快速幂 ================= */
  V.register({
    id: 'pow',
    no: '5.1',
    ch: '第 5 章 · 数学',
    title: '快速幂',
    item: 'a5-1',
    desc: '把指数拆成二进制：最低位为 1 时把当前底数乘进答案，每轮底数自乘、指数右移，求 a^e mod m 只需 O(log e) 次乘法。',
    legend: [
      { c: '--accent', t: '当前轮的状态行' },
      { c: '--ok', t: '最终的指数 0 与答案' }
    ],
    build: function () {
      var rows = [];
      var list = [];

      function snap(cap, note, suffix) {
        push(list, cap, {
          head: ['轮次', '底数 b', '指数 e', '结果 ans'],
          rows: rows.slice(),
          hot: rows.length - 1,
          title: '快速幂轨迹：3^13 mod 1000',
          note: note,
          suffix: suffix
        });
      }

      function addRow(round, b, e, ans) {
        rows.push([String(round), String(b), String(e), String(ans)]);
      }

      addRow(0, 3, 13, 1);
      snap('要求 3^13 mod 1000。朴素做法是连乘 12 次再取模；快速幂把指数拆成二进制 13 = 1101₂ = 8 + 4 + 1，只要几轮平方就能凑齐。初始底数 b = 3、指数 e = 13、答案 ans = 1。',
        'ans 从 1 开始累积，b 是当前底数，e 是还没用完的指数', '初始：b = 3，e = 13，ans = 1');

      snap('13 的二进制 1101 从低到高有三个 1，分别对应要乘进答案的 3^1、3^4、3^8。b 每轮平方一次会依次变成 3^1、3^2、3^4、3^8，指定位为 1 时就把这一份乘进 ans。',
        'e 每轮右移一位，b 同步平方一次', '3^13 = 3^8 × 3^4 × 3^1');

      addRow(1, 9, 6, 3);
      snap('第 1 轮：e = 13 为奇数，最低位是 1，执行 ans = ans × b = 1 × 3 = 3，e 减 1 变成 12；e 变偶数后 b = b × b = 3 × 3 = 9，e 除以 2 变成 6。',
        'ans = 3，b = 9，e = 6', '第 1 轮：ans 乘 3，b 平方');

      addRow(2, 81, 3, 3);
      snap('第 2 轮：e = 6 为偶数，最低位是 0，ans 不乘 b，仍是 3；b = b × b = 9 × 9 = 81，e 除以 2 变成 3。',
        'ans 没动，b 从 9 变成 81，e = 3', '第 2 轮：只平方，不乘 ans');

      addRow(3, 561, 1, 243);
      snap('第 3 轮：e = 3 为奇数，ans = ans × b = 3 × 81 = 243，e 减 1 变成 2；b = 81 × 81 = 6561，对 1000 取模得 561，e 除以 2 变成 1。',
        'ans = 243，b = 561（6561 mod 1000），e = 1', '第 3 轮：ans 乘 81，b 平方取模');

      addRow(4, 561, 0, 323);
      snap('第 4 轮：e = 1 为奇数，ans = ans × b = 243 × 561 = 136323，取模 1000 得 323，e 减 1 变成 0；此时 e = 0，底数 b 不用再平方。',
        'ans = 323，e 归零', '第 4 轮：ans 乘 561 取模');

      snap('循环条件 e > 0 不再成立，退出循环。此时 ans = 323，就是 3^13 mod 1000 的最终结果。',
        'e = 0，跳出循环', '3^13 mod 1000 = 323');

      snap('验算：3^13 = 1594323，末三位正是 323，与快速幂的结果一致。全程只用了 4 轮、3 次平方和 3 次 ans 乘法，而朴素连乘要 12 次乘法，指数越大差距越明显。',
        '朴素 O(e) → 快速幂 O(log e)', '答案：323');

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });

  /* ================= 5.2 GCD 与扩展 GCD ================= */
  V.register({
    id: 'gcd',
    no: '5.2',
    ch: '第 5 章 · 数学',
    title: 'GCD 与扩展 GCD',
    item: 'a5-2',
    desc: '欧几里得算法用 gcd(a,b) = gcd(b, a mod b) 把两个数一路缩小到 b = 0；扩展 GCD 在递归回溯时求出整数 x、y 使 a·x + b·y = gcd(a,b)。',
    legend: [
      { c: '--accent', t: '当前这一层的除法' },
      { c: '--ok', t: '回溯得到的 x、y 与最终 gcd' }
    ],
    build: function () {
      var list = [];
      var divRows = [];
      var backRows = [];

      function snapDiv(cap, note, suffix) {
        push(list, cap, {
          head: ['a', 'b', 'a mod b', '下一层'],
          rows: divRows.slice(),
          hot: divRows.length - 1,
          title: '欧几里得：gcd(1071, 462) 的余数表',
          note: note,
          suffix: suffix
        });
      }

      function snapBack(cap, note, suffix) {
        push(list, cap, {
          head: ['层', 'a', 'b', 'a/b', 'x', 'y'],
          rows: backRows.slice(),
          hot: backRows.length - 1,
          title: '扩展 GCD：回溯求 a·x + b·y = gcd',
          note: note,
          suffix: suffix
        });
      }

      snapDiv('欧几里得算法的依据是 gcd(a,b) = gcd(b, a mod b)：反复用余数替换较大的数，直到 b = 0 时 gcd 就是剩下的 a。现在求 gcd(1071, 462)。',
        '两个数 1071 与 462', 'gcd(1071, 462) = ?');

      divRows.push(['1071', '462', '147', 'gcd(462,147)']);
      snapDiv('第 1 次：1071 ÷ 462 = 2 余 147（1071 = 2×462 + 147），于是 gcd(1071,462) = gcd(462,147)，两个数一下子就小了一半。',
        '1071 = 2×462 + 147', '下一层 gcd(462, 147)');

      divRows.push(['462', '147', '21', 'gcd(147,21)']);
      snapDiv('第 2 次：462 ÷ 147 = 3 余 21（462 = 3×147 + 21），于是 gcd(462,147) = gcd(147,21)。',
        '462 = 3×147 + 21', '下一层 gcd(147, 21)');

      divRows.push(['147', '21', '0', 'gcd(21,0)']);
      snapDiv('第 3 次：147 ÷ 21 = 7 余 0（147 = 7×21 + 0）。余数变成 0，说明 21 整除 147，递归到底了。',
        '147 = 7×21 + 0', '下一层 gcd(21, 0)');

      divRows.push(['21', '0', '—', '返回 21']);
      snapDiv('b = 0 时直接返回 a = 21，所以 gcd(1071, 462) = 21。验证：1071 = 21×51、462 = 21×22，而 gcd(51,22) = 1，说明 21 确实是最大公约数。',
        'b = 0 → 返回 a = 21', 'gcd(1071, 462) = 21');

      backRows.push(['底层', '21', '0', '—', '1', '0']);
      snapBack('接下来求整数 x、y 使 1071·x + 462·y = 21。递归到底层 b = 0 时，a·1 + 0·0 = a，所以直接返回 x = 1、y = 0。',
        '底层：21×1 + 0×0 = 21', '底层 (x, y) = (1, 0)');

      backRows.push(['1', '147', '21', '7', '0', '1']);
      snapBack('回溯一层：a = 147、b = 21，商 q = 7。由下一层 x0 = 1、y0 = 0 得到 x = y0 = 0，y = x0 - q×y0 = 1 - 7×0 = 1。验证 147×0 + 21×1 = 21。',
        '147×0 + 21×1 = 21', '(x, y) = (0, 1)');

      backRows.push(['2', '462', '147', '3', '1', '-3']);
      snapBack('再回溯：a = 462、b = 147，q = 3，下一层 x0 = 0、y0 = 1。x = y0 = 1，y = x0 - 3×y0 = 0 - 3 = -3。验证 462×1 + 147×(-3) = 462 - 441 = 21。',
        '462×1 + 147×(-3) = 21', '(x, y) = (1, -3)');

      backRows.push(['3', '1071', '462', '2', '-3', '7']);
      snapBack('最后一次回溯：a = 1071、b = 462，q = 2，下一层 x0 = 1、y0 = -3。x = y0 = -3，y = x0 - 2×y0 = 1 - 2×(-3) = 7。',
        'x = -3，y = 1 + 6 = 7', '(x, y) = (-3, 7)');

      snapBack('结果 x = -3、y = 7：1071×(-3) + 462×7 = -3213 + 3234 = 21 = gcd(1071,462)，等式成立，扩展 GCD 完成。',
        '核心公式：x = y0，y = x0 - (a/b)×y0', '-3213 + 3234 = 21');

      snapBack('扩展 GCD 的用途：gcd(a,m) = 1 时 x 就是 a 在模 m 下的逆元；还能解 a·x + b·y = c 这类不定方程。递归深度与普通欧几里得相同，只有 O(log min(a,b)) 层。',
        '每层只做一次除法和两次减法', '复杂度 O(log min(a, b))');

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });

  /* ================= 5.3 素数筛 ================= */
  V.register({
    id: 'prime',
    no: '5.3',
    ch: '第 5 章 · 数学',
    title: '素数筛',
    item: 'a5-3',
    desc: '埃拉托斯特尼筛：从 2 开始，遇到没被划掉的数就认定它是素数，并划掉它的所有倍数；筛到 √n 即可，剩下的全是素数。',
    legend: [
      { c: '--warn', t: '当前正在处理的素数 i' },
      { c: '--accent', t: '被划掉的合数' },
      { c: '--ok', t: '确认的素数' }
    ],
    build: function () {
      var arr = [];
      var st = [];
      var list = [];
      var i;

      for (i = 0; i < 29; i++) {
        arr.push(i + 2);
        st.push('');
      }

      function marks(pivotIdx) {
        var m = {};
        for (var k = 0; k < st.length; k++) {
          if (st[k]) m[k] = st[k];
        }
        if (pivotIdx !== null && pivotIdx !== undefined) m[pivotIdx] = 'pivot';
        return m;
      }

      function snap(cap, note, ptrIdx, pivotIdx) {
        var ptr = {};
        if (ptrIdx !== null && ptrIdx !== undefined) ptr.i = ptrIdx;
        push(list, cap, {
          arr: arr.slice(),
          marks: marks(pivotIdx),
          ptr: ptr,
          note: note
        });
      }

      function cross(vals) {
        for (var q = 0; q < vals.length; q++) st[vals[q] - 2] = 'swap';
      }

      snap('把 2 到 30 一共 29 个整数排成一行，先一个标记都不打，默认它们都有可能是素数。之后从最小的 2 开始，用每个素数去划掉自己的倍数。',
        '待定：29 个数全部可能是素数');

      snap('i = 2：下标 0 上的 2 还没有被任何人划掉，所以 2 是素数，先标成「当前素数」。接着把 2 的所有倍数标为合数。',
        'i=2 是最小的素数', 0, 0);

      cross([4, 6, 8, 10]);
      snap('划掉 4、6、8、10：它们都能被 2 整除，不可能是素数。筛法的核心就是「用素数去筛掉合数」。',
        '已划掉 4、6、8、10', 0, 0);

      cross([12, 14, 16, 18, 20]);
      snap('继续划掉 12、14、16、18、20。它们是 2 的倍数，和被划掉的 4、6 一样都是合数。',
        '12 到 20 的偶数全部划掉', 0, 0);

      cross([22, 24, 26, 28, 30]);
      snap('最后划掉 22、24、26、28、30。到这里 2 的倍数一共 14 个全被标记为合数。',
        '2 的倍数共 14 个', 0, 0);

      st[0] = 'done';
      cross([9, 15, 21, 27]);
      snap('i = 3：下标 1 上的 3 也没被划掉，3 是素数。划掉 3 的倍数：9、15、21、27 是新的，而 6、12、18、24、30 早在第 1 轮就被 2 划掉了。',
        'i=3 是素数，新划掉 9、15、21、27', 1, 1);

      st[1] = 'done';
      snap('i = 4：下标 2 上的 4 已经被 2 划掉了，它是合数，直接跳过。筛法只拿素数去筛，遇到合数不做任何事。',
        'i=4 已被标记，跳过', 2, null);

      cross([25]);
      snap('i = 5：5 没被划掉，是素数。它的倍数里 10、15、20、30 早已被划掉，只剩 25 是新的，把 25 划掉。',
        'i=5 是素数，只剩 25 要划', 3, 3);

      st[3] = 'done';
      snap('为什么筛到 5 就可以停？任何合数 n 都有一个不超过 √n 的质因数，√30 ≈ 5.5，所以所有 ≤ 30 的合数前面都被划过了，而 7、11、13、17、19、23、29 没被任何数划掉，只能是素数。',
        '√30 ≈ 5.5，筛到 i=5 足够', 3, null);

      st[5] = 'done';
      st[9] = 'done';
      st[11] = 'done';
      st[15] = 'done';
      st[17] = 'done';
      st[21] = 'done';
      st[27] = 'done';
      snap('i = 6 已被划掉，且 6 已经超过 √30 ≈ 5.5，整个筛法结束。剩下没被划掉的 10 个都是素数：2、3、5、7、11、13、17、19、23、29。',
        '剩余 10 个素数：2 3 5 7 11 13 17 19 23 29', 4, null);

      snap('复杂度 O(n log log n)：每个素数 p 要划 n/p 个数，总共约 n × (1/2 + 1/3 + 1/5 + …) ≈ n·ln ln n。29 个数只用了 3 轮真正的筛（i = 2、3、5），代价很小。',
        '2~30 内共有 10 个素数', null, null);

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ================= 5.4 组合数 ================= */
  V.register({
    id: 'comb',
    no: '5.4',
    ch: '第 5 章 · 数学',
    title: '组合数',
    item: 'a5-4',
    desc: '按 C(n,m) = C(n-1,m-1) + C(n-1,m) 逐行填表就是杨辉三角；也可以用 n!/(m!(n-m)!) 配阶乘逆元在模意义下 O(1) 求单个组合数。',
    legend: [
      { c: '--warn', t: '相加的两个来源（左上、正上）' },
      { c: '--accent', t: '当前正在填的格子' },
      { c: '--ok', t: '已经算出的值' }
    ],
    build: function () {
      var N = 6;
      var C = [];
      var base = {};
      var list = [];
      var n, m;

      for (n = 0; n < N; n++) {
        C.push([]);
        for (m = 0; m < N; m++) C[n][m] = null;
      }

      function state(marks, note) {
        var mm = [];
        var i, j, row;
        for (i = 0; i < N; i++) {
          row = [];
          for (j = 0; j < N; j++) {
            if (j > i) row.push('');
            else row.push(C[i][j] === null ? '·' : String(C[i][j]));
          }
          mm.push(row);
        }
        return {
          m: mm,
          rowH: ['n=0', 'n=1', 'n=2', 'n=3', 'n=4', 'n=5'],
          colH: ['m=0', 'm=1', 'm=2', 'm=3', 'm=4', 'm=5'],
          marks: marks || {},
          note: note
        };
      }

      function merged(extra) {
        var out = {};
        var k;
        for (k in base) {
          if (base.hasOwnProperty(k)) out[k] = base[k];
        }
        for (k in extra) {
          if (extra.hasOwnProperty(k)) out[k] = extra[k];
        }
        return out;
      }

      function fill(nn, mm, val) {
        C[nn][mm] = val;
        base[nn + ',' + mm] = 'done';
      }

      for (n = 0; n < N; n++) {
        fill(n, 0, 1);
        fill(n, n, 1);
      }
      base['0,0'] = 'done';

      push(list, '组合数递推 C(n,m) = C(n-1,m-1) + C(n-1,m)，展开就是杨辉三角：每个数等于左上角与正上方两个数之和。先把两条边界 C(n,0) = C(n,n) = 1 填好，作为递推的起点。', state(merged({}), '边界全部填 1'));

      for (n = 2; n < N; n++) {
        for (m = 1; m < n; m++) {
          C[n][m] = C[n - 1][m - 1] + C[n - 1][m];
          base[n + ',' + m] = 'done';
          var mk = {};
          mk[(n - 1) + ',' + (m - 1)] = 'pivot';
          mk[(n - 1) + ',' + m] = 'pivot';
          mk[n + ',' + m] = 'cur';
          var tail = '';
          if (m === n - 1) tail = ' 第 ' + n + ' 行到这里就填完了。';
          push(list, 'C(' + n + ',' + m + ') = C(' + (n - 1) + ',' + (m - 1) + ') + C(' + (n - 1) + ',' + m + ') = ' +
            C[n - 1][m - 1] + ' + ' + C[n - 1][m] + ' = ' + C[n][m] + '。' +
            '取左上角的 ' + C[n - 1][m - 1] + ' 与正上方的 ' + C[n - 1][m] + ' 相加，写进第 ' + n + ' 行第 ' + m + ' 列。' + tail,
            state(mk, 'C(' + n + ',' + m + ') = ' + C[n][m]));
        }
      }

      var mkAns = {};
      mkAns['5,2'] = 'found';
      mkAns['4,1'] = 'pivot';
      mkAns['4,2'] = 'pivot';
      push(list, '整张表填完，右下角这一行是 1、5、10、10、5、1。题目要的 C(5,2) = 10：从 5 个不同的东西里选 2 个，共有 10 种选法，正好等于 C(4,1) + C(4,2) = 4 + 6。',
        state(mkAns, '答案 C(5,2) = 10'));

      push(list, '注意左右对称：C(5,2) = C(5,3) = 10，因为 C(n,m) = C(n,n-m)（选 2 个留下等价于选 3 个丢掉）。递推填表的时间复杂度 O(n²)，适合 n 较小又要反复查询所有组合数的场景。',
        state(merged({ '5,2': 'found' }), 'C(5,2) = C(5,3) = 10'));

      push(list, '如果 n 很大而只求单个组合数，就换成阶乘公式：C(n,m) = n! / (m!·(n-m)!)，代入得 5!/(2!·3!) = 120/(2×6) = 10。模素数 p 时除法要用逆元：inv(x) = x^(p-2) mod p，预处理阶乘 O(n)、单次查询 O(1)。',
        state(merged({ '5,2': 'found' }), '5!/(2!·3!) = 120/12 = 10'));

      return list;
    },
    draw: function (cur) {
      V.view.matrix(cur);
    }
  });

  /* ================= 5.5 矩阵快速幂 ================= */
  V.register({
    id: 'matpow',
    no: '5.5',
    ch: '第 5 章 · 数学',
    title: '矩阵快速幂',
    item: 'a5-5',
    desc: '把斐波那契递推写成 [[1,1],[1,0]] 的幂，再用二进制快速幂：n 的最低位为 1 就把 A 乘进 R，每轮 A 自乘、n 右移，O(log n) 求出 F(n)。',
    legend: [
      { c: '--accent', t: '当前轮的状态行' },
      { c: '--ok', t: '最终结果矩阵 R' }
    ],
    build: function () {
      var rows = [];
      var list = [];

      function matStr(x) {
        return '[[' + x[0][0] + ',' + x[0][1] + '],[' + x[1][0] + ',' + x[1][1] + ']]';
      }

      function addRow(round, n, A, R) {
        rows.push([String(round), String(n), matStr(A), matStr(R)]);
      }

      function snap(cap, note, suffix) {
        push(list, cap, {
          head: ['轮次', 'n', 'A 底数矩阵', 'R 结果矩阵'],
          rows: rows.slice(),
          hot: rows.length - 1,
          title: '矩阵快速幂：A^10 求 F(10)，A = [[1,1],[1,0]]',
          note: note,
          suffix: suffix
        });
      }

      addRow(0, 10, [[1, 1], [1, 0]], [[1, 0], [0, 1]]);
      snap('斐波那契递推 F(n) = F(n-1) + F(n-2) 可以写成矩阵乘法：[[F(n+1),F(n)],[F(n),F(n-1)]] = [[1,1],[1,0]]^n。所以求 F(10) 就是求 A^10（A = [[1,1],[1,0]]）的右上角，初始 R 为单位矩阵 [[1,0],[0,1]]。',
        'R 是单位矩阵，相当于乘法的 1', '目标：A^10 的右上角 = F(10)');

      snap('10 的二进制是 1010，从最低位开始扫描：位为 1 就把当前底数 A 乘进 R，位为 0 就不乘；每轮结束 A 自乘一次、n 右移一位。',
        'n = 10 = 1010₂，共 4 轮', 'A 每平方一次，代表 2 的更高次幂');

      addRow(1, 5, [[2, 1], [1, 1]], [[1, 0], [0, 1]]);
      snap('第 1 轮：n = 10 的最低位是 0，R 不乘 A，仍是 [[1,0],[0,1]]；A = A × A = [[1,1],[1,0]] 平方 = [[1×1+1×1, 1×1+1×0],[1×1+0×1, 1×1+0×0]] = [[2,1],[1,1]]，n 右移一位变成 5。',
        'R 不变，A 变成 [[2,1],[1,1]]，n = 5', '第 1 轮：位 0 → 只平方');

      addRow(2, 2, [[5, 3], [3, 2]], [[2, 1], [1, 1]]);
      snap('第 2 轮：n = 5 的最低是 1，R = R × A = [[1,0],[0,1]] × [[2,1],[1,1]] = [[2,1],[1,1]]；接着 A = A 平方 = [[2,1],[1,1]] × [[2,1],[1,1]] = [[2×2+1×1, 2×1+1×1],[1×2+1×1, 1×1+1×1]] = [[5,3],[3,2]]，n 右移变成 2。',
        'R = [[2,1],[1,1]]，A = [[5,3],[3,2]]，n = 2', '第 2 轮：位 1 → 乘 R，再平方');

      addRow(3, 1, [[34, 21], [21, 13]], [[2, 1], [1, 1]]);
      snap('第 3 轮：n = 2 的最低是 0，R 保持 [[2,1],[1,1]]；A = A 平方 = [[5,3],[3,2]] × [[5,3],[3,2]] = [[25+9, 15+6],[15+6, 9+4]] = [[34,21],[21,13]]，n 右移变成 1。',
        'R 不变，A = [[34,21],[21,13]]，n = 1', '第 3 轮：位 0 → 只平方');

      addRow(4, 0, [[34, 21], [21, 13]], [[89, 55], [55, 34]]);
      snap('第 4 轮：n = 1 的最低是 1，R = R × A = [[2,1],[1,1]] × [[34,21],[21,13]]：左上 2×34+1×21 = 89、右上 2×21+1×13 = 55、左下 1×34+1×21 = 55、右下 1×21+1×13 = 34，得到 R = [[89,55],[55,34]]；n 右移变成 0，循环结束。',
        'R = [[89,55],[55,34]]，n = 0', '第 4 轮：位 1 → 乘 R，n 归零');

      snap('读答案：R 的右上角 R[0][1] = 55 就是 F(10)。同时左上 89 = F(11)、右下 34 = F(9)，四个位置互相印证矩阵结构 [[F(n+1),F(n)],[F(n),F(n-1)]]。',
        'F(9) = 34，F(10) = 55，F(11) = 89', 'fib(10) = 55');

      snap('对比逐项递推要加 9 次，这里只有 4 轮、共 4 次 2×2 矩阵乘法（3 次平方 A + 1 次乘 R），n 每轮减半，复杂度 O(log n)。',
        '4 次矩阵乘法 vs 9 次加法', '答案：fib(10) = 55');

      snap('换更大的 n 也一样：矩阵快速幂和 5.1 的整数快速幂是同一套框架，只是把「数相乘」换成「矩阵相乘」，实际实现时每步都要对模数取模，避免超大整数。',
        '框架相同，乘法换成矩阵', 'O(log n) 求第 n 项');

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });
})();
