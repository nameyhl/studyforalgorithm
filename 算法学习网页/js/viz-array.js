/* 第 8 章「高频技巧」动画：双指针 / 滑动窗口 / 前缀和 / 单调栈
 * 视图统一走 ALGO_VIZ.view.array，不直接操作 DOM。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* ==================== 8.1 双指针（对撞） ==================== */
  V.register({
    id: 'twoptr',
    no: '8.1',
    ch: '第 8 章 · 高频技巧',
    title: '双指针（对撞）',
    item: 'a8-1',
    desc: '有序数组求两数之和：lo 从左、hi 从右向中间夹逼，和偏小就右移 lo，和偏大就左移 hi，每一步排除一侧，O(n) 出解。',
    legend: [
      { c: '--accent', t: '左指针 lo' },
      { c: '--warn', t: '右指针 hi' },
      { c: '--ok', t: '命中答案' }
    ],
    build: function () {
      var a = [2, 7, 11, 15, 19, 24];
      var target = 30;
      var list = [];

      var snap = function (cap, lo, hi, marks, note) {
        push(list, cap, {
          arr: a.slice(),
          marks: marks || {},
          ptr: { lo: lo, hi: hi },
          ranges: { '搜索区间': { l: lo, r: hi, kind: 'cur' } },
          note: note
        });
      };

      snap('初始：lo = 0 指向 a[0] = 2，hi = 5 指向 a[5] = 24，目标和 target = 30。',
        0, 5, { 0: 'cur', 5: 'pivot' }, '2 + 24 = 26');
      snap('2 + 24 = 26 < 30，和偏小：右端已经是最大值，只能让 lo 右移去换更大的左端。',
        1, 5, { 1: 'cur', 5: 'pivot' }, '7 + 24 = 31');
      snap('7 + 24 = 31 > 30，和偏大：只能让 hi 左移去换更小的右端。',
        1, 4, { 1: 'cur', 4: 'pivot' }, '7 + 19 = 26');
      snap('7 + 19 = 26 < 30，仍然偏小，lo 继续右移。',
        2, 4, { 2: 'cur', 4: 'pivot' }, '11 + 19 = 30');
      snap('11 + 19 = 30 = target，命中！返回下标 [2, 4]（若按 1 基计数则为 [3, 5]）。',
        2, 4, { 2: 'done', 4: 'done' }, '11 + 19 = 30 ✓');

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ==================== 8.2 滑动窗口 ==================== */
  V.register({
    id: 'win',
    no: '8.2',
    ch: '第 8 章 · 高频技巧',
    title: '滑动窗口',
    item: 'a8-2',
    desc: '左右指针框出一个连续窗口：r 负责扩张，遇到重复字符时 l 跳到重复字符的下一位，全程每个下标最多进出窗口一次。',
    legend: [
      { c: '--accent', t: '当前窗口' },
      { c: '--warn', t: '造成冲突的重复字符' },
      { c: '--ok', t: '最长窗口' }
    ],
    build: function () {
      var s = 'abcabcbb'.split('');
      var list = [];
      var last = {};
      var l = 0;
      var best = 0;
      var bestRange = [0, 0];

      var snap = function (cap, wl, wr, marks, note, kind) {
        push(list, cap, {
          arr: s.slice(),
          marks: marks || {},
          ptr: { l: wl, r: wr },
          ranges: { '窗口': { l: wl, r: wr, kind: kind || 'cur' } },
          note: note
        });
      };

      snap('初始：窗口为空，l 指向 0，用哈希表记录每个字符最近一次出现的下标。',
        0, 0, { 0: 'cur' }, 'best = 0');

      for (var r = 0; r < s.length; r++) {
        var ch = s[r];

        if (last[ch] !== undefined && last[ch] >= l) {
          var dm = {};
          dm[last[ch]] = 'pivot';
          dm[r] = 'cur';
          snap('扩张到 a[' + r + '] = ' + ch + '，它上次出现在下标 ' + last[ch] + '，仍在窗口内，窗口不合法。',
            l, r, dm, '重复：' + ch, 'pivot');

          l = last[ch] + 1;
          var nm = {};
          nm[r] = 'cur';
          snap('把 l 跳到 ' + l + '（重复字符的下一格），窗口收缩为 [' + l + ', ' + r + ']，重新合法。',
            l, r, nm, 'best = ' + best);
        }

        last[ch] = r;
        var len = r - l + 1;
        if (len > best) {
          best = len;
          bestRange = [l, r];
        }

        var mm = {};
        mm[r] = 'cur';
        snap('把 a[' + r + '] = ' + ch + ' 纳入窗口：当前合法窗口 [' + l + ', ' + r + ']，长度 ' + len + '，最优 best = ' + best + '。',
          l, r, mm, 'best = ' + best);
      }

      var fm = {};
      for (var i = bestRange[0]; i <= bestRange[1]; i++) fm[i] = 'done';
      snap('扫描结束：最长无重复子串是 "' + s.slice(bestRange[0], bestRange[1] + 1).join('') + '"，长度 ' + best + '。',
        bestRange[0], bestRange[1], fm, 'best = ' + best, 'done');

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ==================== 8.3 前缀和 ==================== */
  V.register({
    id: 'prefix',
    no: '8.3',
    ch: '第 8 章 · 高频技巧',
    title: '前缀和',
    item: 'a8-3',
    desc: '先花 O(n) 把 pre[i] = a[0..i-1] 的和算出来，之后任意区间求和都只需一次减法：sum(l, r) = pre[r+1] - pre[l]。',
    legend: [
      { c: '--accent', t: '当前元素' },
      { c: '--ok', t: '已填好的前缀和' },
      { c: '--warn', t: '查询区间' }
    ],
    build: function () {
      var a = [3, 1, 4, 1, 5, 9];
      var pre = [0];
      var list = [];

      var snap = function (cap, marks, tmarks, ranges) {
        var t = pre.slice();
        while (t.length < a.length + 1) t.push('');
        push(list, cap, {
          arr: a.slice(),
          marks: marks || {},
          tmp: { name: 'pre', arr: t, marks: tmarks || {} },
          ranges: ranges || {},
          note: ''
        });
      };

      snap('初始化：pre 长度为 n + 1，pre[0] = 0 表示「前 0 个元素之和」。',
        { 0: 'cur' }, { 0: 'done' }, {});

      for (var i = 0; i < a.length; i++) {
        pre.push(pre[i] + a[i]);
        var mk = {};
        mk[i] = 'cur';
        var tk = {};
        tk[i + 1] = 'done';
        snap('pre[' + (i + 1) + '] = pre[' + i + '] + a[' + i + '] = ' + pre[i] + ' + ' + a[i] + ' = ' + pre[i + 1] + '。',
          mk, tk, {});
      }

      var l = 2;
      var r = 4;
      var rm = {};
      for (var k = l; k <= r; k++) rm[k] = 'cur';
      snap('查询区间和：sum(' + l + ', ' + r + ') = pre[' + (r + 1) + '] - pre[' + l + '] = ' + pre[r + 1] + ' - ' + pre[l] + ' = ' + (pre[r + 1] - pre[l]) + '，只要一次减法。',
        rm, {}, { '查询区间': { l: l, r: r, kind: 'pivot' } });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ==================== 8.4 单调栈 ==================== */
  V.register({
    id: 'monostack',
    no: '8.4',
    ch: '第 8 章 · 高频技巧',
    title: '单调栈',
    item: 'a8-4',
    desc: '从左到右扫描，栈内下标对应的值保持递减；新元素比栈顶大时不断弹出，每个被弹出的下标就在这一刻找到了自己的「下一个更大元素」。',
    legend: [
      { c: '--accent', t: '当前元素' },
      { c: '--ok', t: '已确定答案' },
      { c: '--warn', t: '栈中待定 / 无更大元素' }
    ],
    build: function () {
      var a = [2, 1, 2, 4, 3];
      var ans = [-1, -1, -1, -1, -1];
      var st = [];
      var list = [];

      var snap = function (cap, i, marks) {
        var stackVals = st.map(function (idx) { return a[idx]; });
        push(list, cap, {
          arr: a.slice(),
          marks: marks || {},
          ptr: i >= 0 ? { i: i } : {},
          tmp: { name: '单调栈（底 → 顶）', arr: stackVals, marks: {} },
          note: ''
        });
      };

      snap('初始化：ans 全部为 -1，单调栈为空，从左到右依次扫描每个元素。', -1, {});

      for (var i = 0; i < a.length; i++) {
        var popped = [];
        while (st.length && a[st[st.length - 1]] < a[i]) {
          var j = st.pop();
          ans[j] = a[i];
          popped.push(j);

          var mk = {};
          mk[i] = 'cur';
          mk[j] = 'done';
          snap('a[' + i + '] = ' + a[i] + ' 大于栈顶下标 ' + j + ' 的值 a[' + j + '] = ' + a[j] + '：弹出 ' + j + '，令 ans[' + j + '] = ' + a[i] + '。',
            i, mk);
        }

        st.push(i);

        var mk2 = {};
        mk2[i] = 'cur';
        for (var q = 0; q < a.length; q++) {
          if (ans[q] !== -1 && q !== i) mk2[q] = 'done';
        }
        snap(popped.length
          ? '本轮弹出 ' + popped.join('、') + ' 之后，把下标 ' + i + '（值 ' + a[i] + '）入栈，栈内值继续保持单调递减。'
          : 'a[' + i + '] = ' + a[i] + ' 不大于栈顶，说明栈顶还在等更大的数，直接把下标 ' + i + ' 入栈。',
          i, mk2);
      }

      var fin = {};
      for (var t = 0; t < a.length; t++) fin[t] = ans[t] === -1 ? 'pivot' : 'done';
      snap('扫描结束：栈中剩余的下标后面没有更大的数，保持 -1。最终 ans = [' + ans.join(', ') + ']。',
        -1, fin);

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });
})();
