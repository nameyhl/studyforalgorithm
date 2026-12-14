/* 第 7 章 · 随机化与近似：快速选择 / Miller-Rabin 素性测试 / 模拟退火
 * 每一步都带中文讲解，视图全部走 ALGO_VIZ.view / kit。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  function cp(o) {
    return JSON.parse(JSON.stringify(o || {}));
  }

  // 差值可能很小，三位小数会变成 0.000，这时多留一位
  function dstr(v) {
    var s = v.toFixed(3);
    if (s === '0.000' || s === '-0.000') s = v.toFixed(4);
    return s;
  }

  function powmod(a, e, n) {
    var r = 1;
    var b = a % n;
    while (e > 0) {
      if (e % 2 === 1) r = r * b % n;
      b = b * b % n;
      e = Math.floor(e / 2);
    }
    return r;
  }

  /* ==================== 7.1 快速选择 ==================== */
  V.register({
    id: 'quickselect',
    no: '7.1',
    ch: '第 7 章 · 随机化与近似',
    title: '快速选择',
    item: 'a7-1',
    desc: '和快排一样就地划分，但只往包含第 k 位的那一侧递归：每轮丢掉一半，平均 O(n) 就能找到第 k 小的元素。',
    legend: [
      { c: '--warn', t: '基准 pivot' },
      { c: '--accent', t: '正在比较 / 交换' },
      { c: '--ok', t: '答案已归位' }
    ],
    build: function () {
      var a = [42, 17, 8, 23, 55, 19, 68, 91];
      var k = 4;
      var target = k - 1;
      var list = [];
      var l = 0;
      var r = a.length - 1;
      var i;
      var j;

      function snap(cap, o) {
        o = o || {};
        push(list, cap, {
          arr: a.slice(),
          marks: cp(o.marks),
          ptr: cp(o.ptr),
          ranges: cp(o.ranges),
          note: o.note || ''
        });
      }

      snap('任务：在 8 个数里找第 k = 4 小的元素，也就是排序后下标 k-1 = 3 上的那个数。快速选择只递归包含第 3 位的那一侧。', {
        ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
        note: '区间 [0, 7]，目标下标 3'
      });

      var p = Math.floor((l + r) / 2);
      var pivot = a[p];
      var m0 = {};
      m0[p] = 'pivot';
      m0[r] = 'swap';
      snap('区间 [0, 7] 的中点下标是 ' + p + '，取 a[' + p + '] = ' + pivot + ' 作基准；为方便就地划分，先把基准换到末尾 a[7] = ' + a[r] + '。', {
        marks: m0,
        ptr: { i: l },
        ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
        note: 'pivot = ' + pivot
      });

      var tmp = a[p];
      a[p] = a[r];
      a[r] = tmp;
      snap('交换后 ' + pivot + ' 停在末尾 a[7]，i = 0 指向「小于基准区」的下一个空位，j 从 0 开始逐个与基准比较。', {
        marks: { 7: 'pivot' },
        ptr: { i: 0, j: 0 },
        ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
        note: 'pivot = ' + pivot + ' 暂放在 a[7]'
      });

      i = l;
      for (j = l; j < r; j++) {
        var vj = a[j];
        if (vj < pivot) {
          if (i !== j) {
            var vi = a[i];
            a[i] = vj;
            a[j] = vi;
            var mm = { 7: 'pivot' };
            mm[i] = 'swap';
            mm[j] = 'swap';
            snap('j = ' + j + '：a[' + j + '] = ' + vj + ' < ' + pivot + '，与空位 a[' + i + '] = ' + vi +
              ' 交换；i 前进到 ' + (i + 1) + '。', {
              marks: mm,
              ptr: { i: i + 1, j: j + 1 },
              ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
              note: '左侧区已有 ' + (i + 1) + ' 个数'
            });
            i++;
          } else {
            var ms = { 7: 'pivot' };
            ms[i] = 'cur';
            snap('j = ' + j + '：a[' + j + '] = ' + vj + ' < ' + pivot + '，而且 i 与 j 重合，本来就在左侧区内，不用交换；i 前进到 ' +
              (i + 1) + '。', {
              marks: ms,
              ptr: { i: i + 1, j: j + 1 },
              ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
              note: '左侧区已有 ' + (i + 1) + ' 个数'
            });
            i++;
          }
        } else {
          var mr = { 7: 'pivot' };
          mr[j] = 'cur';
          snap('j = ' + j + '：a[' + j + '] = ' + vj + ' ≥ ' + pivot + '，属于右侧区，不动，i 停在 ' + i + '。', {
            marks: mr,
            ptr: { i: i, j: j + 1 },
            ranges: { 区间: { l: 0, r: 7, kind: 'cur' } },
            note: '左侧区仍是 ' + i + ' 个数'
          });
        }
      }

      var last = a[i];
      a[i] = a[r];
      a[r] = last;
      var mDone = {};
      mDone[i] = 'done';
      snap('划分结束：把末尾的基准换回 i = ' + i + '，a[' + i + '] = ' + pivot + '；左侧 a[0..' + (i - 1) +
        '] 共 ' + i + ' 个数都小于 ' + pivot + '，右侧都大于等于它。基准下标 ' + i + ' 恰好等于 k-1 = ' + target +
        '，不必再找，答案就是 a[' + i + '] = ' + pivot + '。', {
        marks: mDone,
        ranges: { 命中: { l: i, r: i, kind: 'found' } },
        note: '第 4 小 = ' + pivot
      });

      snap('只划分了一轮就结束：右侧 a[4..7] 全部 ≥ 23，不可能影响第 4 小；左侧只有 3 个数。快速选择每轮丢掉一半，平均 O(n)，而完整排序要 O(n log n)。', {
        marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
        note: '答案 a[3] = ' + a[3] + '，只做了 1 次划分'
      });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ==================== 7.2 Miller-Rabin 素性测试 ==================== */
  V.register({
    id: 'miller',
    no: '7.2',
    ch: '第 7 章 · 随机化与近似',
    title: 'Miller-Rabin 素性测试',
    item: 'a7-2',
    desc: '把 n-1 写成 d·2^s，取底数 a 算 a^d mod n 后连续平方 s 次：中途出现 n-1 就通过；若首项既不为 1 也不为 n-1 且始终不出现 n-1，则 n 一定是合数。',
    legend: [
      { c: '--accent', t: '当前这一行（第 k 次平方）' },
      { c: '--warn', t: '卡在首项 / 出现 1 的异常' },
      { c: '--ok', t: '本轮结论' }
    ],
    build: function () {
      var list = [];
      var rows = [];

      function snap(cap, o) {
        o = o || {};
        push(list, cap, {
          head: ['n', '底数 a', 'a^d mod n', '第 k 次平方', 'x mod n'],
          rows: rows.slice(),
          hot: rows.length - 1,
          title: o.title || '',
          suffix: o.suffix || '',
          note: o.note || ''
        });
      }

      function row(nn, aa, base, kk, xx) {
        rows.push([String(nn), String(aa), String(base), 'k=' + kk, String(xx)]);
      }

      snap('Miller-Rabin 的核心：把 n-1 写成 d · 2^s（d 为奇数），取底数 a，先算 x0 = a^d mod n，再连续平方 s 次。规则：中途出现 n-1 就通过；若首项既不为 1 也不为 n-1、且始终见不到 n-1，则 n 一定是合数。', {
        title: '第一步：把 n-1 拆成 d · 2^s',
        suffix: '',
        note: '底数越多，判素的可信度越高'
      });

      row(97, 2, 8, 0, 8);
      snap('n = 97：n-1 = 96 = 3 × 2^5，所以 d = 3、s = 5；底数取 a = 2，首项 a^d mod n = 2³ mod 97 = 8。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: 'd = 3，s = 5，底数 a = 2'
      });

      row(97, 2, 8, 1, 64);
      snap('首项 8 既不是 1 也不是 n-1 = 96，暂时不下结论；开始平方：x1 = 8² = 64，取模后仍是 64。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: '8 ≠ 1 且 ≠ 96，继续平方'
      });

      row(97, 2, 8, 2, 22);
      snap('64 仍不等于 1 或 96，继续平方：64² = 4096 = 97 × 42 + 22，得到 x2 = 22。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: '4096 mod 97 = 22'
      });

      row(97, 2, 8, 3, 96);
      snap('22² = 484 = 97 × 4 + 96，得到 96 = n-1：平方链里出现 n-1，等价于 a^(d·2^k) ≡ -1，这一轮「通过」。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: '出现 n-1 = 96，判定通过'
      });

      row(97, 2, 8, 4, 1);
      snap('再平方：96² ≡ (-1)² = 1，之后一直停在 1，不会再有新信息。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: '出现 n-1 之后的平方都是 1'
      });

      row(97, 2, 8, 5, 1);
      snap('第 5 次平方仍是 1，s = 5 次预算用完；底数 a = 2 通过，97 是素数的可能性极高。', {
        title: '第一轮：n = 97',
        suffix: 'n = 97 → 通过（素数）',
        note: '5 次平方全部走完'
      });

      snap('记住反面规则：首项既不为 1 也不为 n-1，且 s-1 次平方都没出现 n-1，则 n 一定是合数。97 没有触发，所以 a = 2 这一轮通过。', {
        title: '反面规则',
        suffix: 'n = 97 → 通过（素数）',
        note: '下一轮换卡迈克尔数 561 试试'
      });

      rows = [];
      row(561, 2, 263, 0, 263);
      snap('换卡迈克尔数 n = 561：n-1 = 560 = 35 × 2^4，d = 35、s = 4，底数仍是 a = 2；首项 2³⁵ mod 561 = 263。', {
        title: '第二轮：n = 561',
        suffix: 'n = 561 → 合数',
        note: 'd = 35，s = 4，底数 a = 2'
      });

      row(561, 2, 263, 1, 166);
      snap('首项 263 既不是 1 也不是 n-1 = 560，其实已经足以断定 561 是合数；继续平方看证据：263² = 69169 = 561 × 123 + 166。', {
        title: '第二轮：n = 561',
        suffix: 'n = 561 → 合数',
        note: '263 ≠ 1 且 ≠ 560'
      });

      row(561, 2, 263, 2, 67);
      snap('166² = 27556 = 561 × 49 + 67，还是没有出现 560，平方链继续。', {
        title: '第二轮：n = 561',
        suffix: 'n = 561 → 合数',
        note: '第 2 次平方得 67'
      });

      row(561, 2, 263, 3, 1);
      snap('67² = 4489 = 561 × 8 + 1，平方后落到 1，而前一值 67 既不是 1 也不是 560 —— 出现非平凡的平方根，实锤合数。', {
        title: '第二轮：n = 561',
        suffix: 'n = 561 → 合数',
        note: '平方回到 1，前一值 ≠ ±1'
      });

      row(561, 2, 263, 4, 1);
      snap('第 4 次平方仍是 1，s = 4 用完；结论：561 = 3 × 11 × 17，是合数。', {
        title: '第二轮：n = 561',
        suffix: 'n = 561 → 合数',
        note: '561 = 3 × 11 × 17'
      });

      snap('卡迈克尔数能骗过 Fermat 小定理（a^560 ≡ 1 mod 561），却骗不过「平方链里必须出现 ±1」的检查 —— 这就是 Miller-Rabin 要多平方几步的原因。', {
        title: '结论',
        suffix: '561 合数 / 97 素数',
        note: '单轮判素失败概率 ≤ 1/4'
      });

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });

  /* ==================== 7.3 模拟退火 ==================== */
  V.register({
    id: 'sa',
    no: '7.3',
    ch: '第 7 章 · 随机化与近似',
    title: '模拟退火',
    item: 'a7-3',
    desc: '在解空间里随机取候选解：更好就接受；更差则以 exp(Δ/T) 的概率接受，温度 T 从 1 慢慢降到 0，高温敢乱走、低温只收敛。',
    legend: [
      { c: '--accent', t: '当前这一轮' },
      { c: '--ok', t: '接受候选解' },
      { c: '--warn', t: '拒绝候选解' }
    ],
    build: function () {
      var list = [];
      var rows = [];
      var T = 1.0;
      var x = 0.20;
      var cands = [0.42, 0.34, 0.55, 0.68, 0.58, 0.74, 0.64, 0.72, 0.52, 0.69, 0.55, 0.70];
      var rnds = [0.15, 0.07, 0.02, 0.30, 0.10, 0.42, 0.55, 0.20, 0.72, 0.35, 0.68, 0.12];
      var i;

      function f(v) {
        return 1 - (v - 0.7) * (v - 0.7);
      }

      function snap(cap, o) {
        o = o || {};
        push(list, cap, {
          head: ['温度 T', '当前解 x', '候选 x\'', '目标 f', '是否接受'],
          rows: rows.slice(),
          hot: rows.length - 1,
          title: o.title || '',
          suffix: o.suffix || '',
          note: o.note || ''
        });
      }

      snap('目标是最大化 f(x) = 1 - (x - 0.7)²，最优解 x* = 0.70、f = 1。温度 T 从 1.0 起步，每轮乘 0.68，直到 T < 0.01 停止。', {
        title: '',
        suffix: '第 0 轮：初始解 x = 0.20，f = ' + f(x).toFixed(4),
        note: '当前解 x 在 [0, 1] 中随机取'
      });

      for (i = 0; i < cands.length; i++) {
        var cx = cands[i];
        var df = f(cx) - f(x);
        var pr = df >= 0 ? 1 : Math.exp(df / T);
        var accept = df >= 0 || rnds[i] < pr;
        rows.push([T.toFixed(3), x.toFixed(2), cx.toFixed(2), f(cx).toFixed(4), accept ? '接受' : '拒绝']);

        var cap;
        if (df >= 0) {
          cap = 'T = ' + T.toFixed(2) + '：当前 x = ' + x.toFixed(2) + '（f = ' + f(x).toFixed(4) +
            '），候选 x\' = ' + cx.toFixed(2) + ' 把 f 提到 ' + f(cx).toFixed(4) + '（+' + dstr(df) +
            '），更优解直接接受。';
        } else {
          cap = 'T = ' + T.toFixed(2) + '：候选 x\' = ' + cx.toFixed(2) + ' 让 f 从 ' + f(x).toFixed(4) +
            ' 掉到 ' + f(cx).toFixed(4) + '（差 ' + dstr(-df) + '），按 exp(' + dstr(df) + ' / ' +
            T.toFixed(2) + ') ≈ ' + pr.toFixed(2) + ' 的概率接受；随机数 ' + rnds[i].toFixed(2) +
            (accept ? ' < ' : ' > ') + pr.toFixed(2) + ' → ' +
            (accept ? (T > 0.4 ? '仍然接受，高温阶段允许接受差解。' : '仍然接受，温度在降但概率还不小。')
                    : '拒绝，低温下几乎只接受更优解。');
        }

        if (accept) x = cx;

        snap(cap, {
          title: '',
          suffix: '第 ' + (i + 1) + ' 轮：当前最优 x = ' + x.toFixed(2) + '，f = ' + f(x).toFixed(4),
          note: '冷却：T = ' + T.toFixed(3) + ' → 下一轮 ' + (T * 0.68).toFixed(3)
        });

        T *= 0.68;
      }

      snap('T 降到 ' + T.toFixed(4) + '，已经低于 0.01，退火结束：最终解 x = ' + x.toFixed(2) + '，f = ' +
        f(x).toFixed(4) + '，正好落在最优 x* = 0.70 上。高温阶段敢接受差解（第 2、5 轮），低温阶段只接受改进，最终收敛。', {
        title: '',
        suffix: '第 12 轮：最优 x = ' + x.toFixed(2) + '，f = ' + f(x).toFixed(4),
        note: '温度 1.000 → 0.010，共 12 轮'
      });

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });
})();
