/* 第 3 章 · 字符串动画：KMP 匹配 / Trie 字典树 / 字符串哈希 / Manacher 最长回文 / AC 自动机
 * 通过 window.ALGO_VIZ 自注册；只调用 V.view.*，不访问 DOM。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* =========================================================
   * 3.1 KMP 匹配
   * ======================================================= */
  V.register({
    id: 'kmp',
    no: '3.1',
    ch: '第 3 章 · 字符串',
    title: 'KMP 匹配',
    item: 'a3-1',
    desc: '先对模式串 P 递推前缀函数 pi，匹配失配时让 P 右滑到 pi[j-1] 而主串指针 i 原地不动，全程 O(n + m)。',
    legend: [
      { c: '--accent', t: '当前比较位 i / j' },
      { c: '--warn', t: '失配位 / 回退目标 pi[j-1]' },
      { c: '--ok', t: '已匹配的前缀' }
    ],
    build: function () {
      var S = 'ABABABCABA';
      var P = 'ABABC';
      var piStr = ['·', '·', '·', '·', '·'];
      var list = [];

      function snap(cap, shift, sM, pM, piM, note) {
        push(list, cap, {
          rows: [
            { label: 'S', s: S, marks: sM || {} },
            { label: 'P', s: P, offset: shift || 0, marks: pM || {} },
            { label: 'pi', s: piStr.join(''), offset: shift || 0, marks: piM || {} }
          ],
          note: note || ''
        });
      }

      /* --- 第一段：递推前缀函数 pi --- */
      piStr[0] = '0';
      snap('分两段演示：先用模式串 P = ABABC 递推前缀函数 pi，再用 pi 去匹配 S = ABABABCABA。pi[i] 表示 P[0..i] 的最长「公共真前后缀」长度，pi[0] 恒为 0。',
        0, {}, { 0: 'pivot' }, { 0: 'cur' }, 'pi[0] = 0');

      piStr[1] = '0';
      snap('i = 1、j = pi[0] = 0：比较 P[1] = B 与 P[0] = A，不相等；j 已经是 0，没有更短的前缀可退，所以 pi[1] = 0。',
        0, {}, { 1: 'cur', 0: 'pivot' }, { 1: 'cur' }, 'pi[1] = 0');

      piStr[2] = '1';
      snap('i = 2、j = pi[1] = 0：比较 P[2] = A 与 P[0] = A，相等，j 自增到 1，于是 pi[2] = 1 —— "ABA" 的最长公共前后缀就是 "A"。',
        0, {}, { 2: 'cur', 0: 'done' }, { 2: 'cur' }, 'pi[2] = 1');

      piStr[3] = '2';
      snap('i = 3、j = pi[2] = 1：比较 P[3] = B 与 P[1] = B，又相等，j 变成 2，pi[3] = 2 —— "ABAB" 的前缀 "AB" 同时也是它的后缀。',
        0, {}, { 3: 'cur', 0: 'done', 1: 'done' }, { 3: 'cur' }, 'pi[3] = 2');

      snap('i = 4、j = pi[3] = 2：比较 P[4] = C 与 P[2] = A，失配。于是回退 j = pi[j-1] = pi[1] = 0，换成更短的前缀再试。',
        0, {}, { 4: 'cur', 2: 'pivot' }, { 1: 'pivot' }, '失配 → j = pi[1] = 0');

      piStr[4] = '0';
      snap('j 退到 0 后再比 P[4] = C 与 P[0] = A，仍不相等，而 j 已到 0 无法再退，所以 pi[4] = 0。pi = [0, 0, 1, 2, 0] 全部求完。',
        0, {}, { 4: 'cur', 0: 'pivot' }, { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'cur' }, 'pi = [0, 0, 1, 2, 0]');

      /* --- 第二段：用 pi 匹配主串 S --- */
      snap('开始匹配：i 指向 S[0]，模式串对齐到位置 0，j = 0。比较 S[0] = A 与 P[0] = A，相等，i 与 j 同时加 1，j = 1。',
        0, { 0: 'cur' }, { 0: 'cur' }, {}, 'i = 0，j: 0 → 1');

      snap('i = 1、j = 1：S[1] = B 与 P[1] = B 相等，已匹配的前缀长到 "AB"，j = 2。',
        0, { 0: 'done', 1: 'cur' }, { 0: 'done', 1: 'cur' }, {}, 'i = 1，j = 2');

      snap('i = 2、j = 2：S[2] = A 与 P[2] = A 相等，j = 3，已匹配 3 个字符 "ABA"。',
        0, { 0: 'done', 1: 'done', 2: 'cur' }, { 0: 'done', 1: 'done', 2: 'cur' }, {}, 'i = 2，j = 3');

      snap('i = 3、j = 3：S[3] = B 与 P[3] = B 相等，j = 4，已匹配 "ABAB"，只差模式串最后一个字符。',
        0, { 0: 'done', 1: 'done', 2: 'done', 3: 'cur' }, { 0: 'done', 1: 'done', 2: 'done', 3: 'cur' }, {}, 'i = 3，j = 4');

      snap('i = 4、j = 4：P[4] = C 与 S[4] = A 不匹配。前 4 个字符 "ABAB" 是匹配的，于是 j 回退到 pi[3] = 2，模式串右滑 2 位，而 i 停在 4 不动。',
        0, { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'pivot' },
        { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'pivot' },
        { 3: 'pivot' }, '失配 → j = pi[3] = 2，P 右滑 2 位');

      snap('右滑后 P[0..1] = "AB" 正好对准 S[2..3]，这 2 个字符不必重比。i = 4、j = 2：S[4] = A 与 P[2] = A 相等，j = 3。',
        2, { 2: 'done', 3: 'done', 4: 'cur' }, { 0: 'done', 1: 'done', 2: 'cur' }, {}, 'i = 4，j = 3');

      snap('i = 5、j = 3：S[5] = B 与 P[3] = B 相等，j = 4，这一段匹配的是 S[2..5] = "ABAB"。',
        2, { 2: 'done', 3: 'done', 4: 'done', 5: 'cur' }, { 0: 'done', 1: 'done', 2: 'done', 3: 'cur' }, {}, 'i = 5，j = 4');

      snap('i = 6、j = 4：S[6] = C 与 P[4] = C 相等，j 涨到 5 = 模式串长度，匹配成功！起点 = i - m + 1 = 6 - 5 + 1 = 2，即 S[2..6] = "ABABC"。',
        2, { 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'found' },
        { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'found' }, {}, '命中：S[2..6] = "ABABC"');

      snap('输出结果后继续：j 回退到 pi[4] = 0，i 前进到 7。比较 S[7] = A 与 P[0] = A，相等，j = 1。',
        7, { 7: 'cur' }, { 0: 'cur' }, { 4: 'pivot' }, 'j = pi[4] = 0，从 i = 7 继续');

      snap('i = 8、j = 1：S[8] = B 与 P[1] = B 相等，j = 2，这一段只剩主串末尾两个字符可试。',
        7, { 7: 'done', 8: 'cur' }, { 0: 'done', 1: 'cur' }, {}, 'i = 8，j = 2');

      snap('i = 9、j = 2：S[9] = A 与 P[2] = A 相等，j = 3；但 i 已经扫到主串末尾，匹配结束，没有第二处完整命中。',
        7, { 7: 'done', 8: 'done', 9: 'cur' }, { 0: 'done', 1: 'done', 2: 'cur' }, {}, 'i 到达末尾，j = 3');

      snap('结论：S 中只有 1 处匹配（起点 2）。整个过程 i 只从 0 走到 9 一遍，失配全靠 pi 让模式串右滑，时间 O(n + m)，不会像朴素算法那样回退主串指针。',
        7, { 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'found' }, {}, {}, '答案：1 处匹配，起点 2');

      return list;
    },
    draw: function (cur) {
      V.view.string(cur);
    }
  });

  /* =========================================================
   * 3.2 Trie 字典树
   * ======================================================= */
  V.register({
    id: 'trie',
    no: '3.2',
    ch: '第 3 章 · 字符串',
    title: 'Trie 字典树',
    item: 'a3-2',
    desc: '把单词按字符逐层挂到树上，公共前缀共用同一段路径；插入与查询都只需走 O(L) 步。',
    legend: [
      { c: '--accent', t: '当前字符所在的节点' },
      { c: '--ok', t: '已插入的路径 / 单词词尾' },
      { c: '--warn', t: '查询走不通的位置' }
    ],
    build: function () {
      /* 节点按创建顺序排列：0 根，1 c，2 a，3 t，4 r，5 d，6 o，7 g */
      var nodes0 = [
        { v: '*', left: 1, right: 5 },
        { v: 'c', left: 2, right: null },
        { v: 'a', left: 3, right: 4 },
        { v: 't', sub: '词尾' },
        { v: 'r', sub: '词尾' },
        { v: 'd', left: 6, right: null },
        { v: 'o', left: 7, right: null },
        { v: 'g', sub: '词尾' }
      ];
      var pos0 = [
        [0.05, 0.50], [0.27, 0.24], [0.50, 0.24], [0.75, 0.06],
        [0.75, 0.42], [0.27, 0.76], [0.50, 0.76], [0.75, 0.76]
      ];
      var list = [];

      function mk(extra) {
        var o = { 3: 'found', 4: 'found', 7: 'found' };
        var k;
        for (k in extra) o[k] = extra[k];
        return o;
      }

      function snap(cap, k, mark, note) {
        var nds = [];
        var ps = [];
        var mk2 = {};
        var key;
        var i;
        for (i = 0; i < k; i++) {
          var nd = nodes0[i];
          nds.push({
            v: nd.v,
            left: (nd.left !== undefined && nd.left !== null && nd.left < k) ? nd.left : null,
            right: (nd.right !== undefined && nd.right !== null && nd.right < k) ? nd.right : null,
            sub: nd.sub
          });
          ps.push(pos0[i]);
        }
        for (key in (mark || {})) {
          if (+key < k) mk2[key] = mark[key];
        }
        push(list, cap, { nodes: nds, pos: ps, mark: mk2, note: note || '' });
      }

      snap('Trie 从一个不代表任何字符的根节点开始，从根往下的每条路径就是一个前缀。先插入 cat：根的孩子们里没有 c，新建节点 c。',
        2, mk({ 1: 'cur' }), '已建 2 个节点（含根）');

      snap('cat 的第 2 个字符 a：节点 c 下面还没有孩子，新建 a。',
        3, mk({ 1: 'done', 2: 'cur' }), '当前路径 c → a');

      snap('cat 的第 3 个字符 t：新建 t，并把 t 标成词尾（节点下方的标注），cat 插入完成。',
        4, mk({ 1: 'done', 2: 'done' }), 'cat 插入完成，t 为词尾');

      snap('插入 car：从根出发，c 已经在根的孩子里，直接沿这条边往下走，不新建节点。',
        4, mk({ 1: 'cur', 2: 'done' }), 'c 已存在，复用');

      snap('car 的第 2 个字符 a：节点 c 下面已经有 a，继续复用，前缀 c → a 与 cat 共用。',
        4, mk({ 1: 'done', 2: 'cur' }), 'a 已存在，复用');

      snap('car 的第 3 个字符 r：节点 a 的孩子只有 t，没有 r，新建 r 并标成词尾。cat 与 car 只差最后这 1 个节点。',
        5, mk({ 1: 'done', 2: 'done', 4: 'cur' }), 'car 插入完成，r 为词尾');

      snap('插入 dog：根的孩子们只有 c，没有 d，新建 d。',
        6, mk({ 1: 'done', 2: 'done', 5: 'cur' }), '新建 d');

      snap('dog 的第 2 个字符 o：d 下面还没有孩子，新建 o。',
        7, mk({ 1: 'done', 2: 'done', 5: 'done', 6: 'cur' }), '新建 o');

      snap('dog 的第 3 个字符 g：新建 g 并标成词尾，dog 插入完成。整棵树共 8 个节点（含根），三条单词路径。',
        8, mk({ 1: 'done', 2: 'done', 5: 'done', 6: 'done' }), '8 个节点覆盖 cat / car / dog');

      snap('查询 cat：根 → c → a → t 每一步都能找到孩子，最后停在 t；t 带词尾标记，说明 cat 确实是插入过的单词，返回 true。',
        8, mk({ 1: 'done', 2: 'done' }), 'cat 命中，返回 true');

      snap('查询 ca：根 → c → a 也能走通，但 a 不是词尾，只能说明 ca 是某个单词的前缀，并不是单词本身，返回 false。',
        8, mk({ 1: 'done', 2: 'pivot' }), 'ca 只是前缀，返回 false');

      snap('查询 cab：走完 c → a 之后，a 的孩子只有 t 和 r，没有 b，中途就断开，立刻判定 cab 不存在，返回 false，不必再往下比。',
        8, mk({ 1: 'done', 2: 'pivot' }), 'c → a → b 断链，返回 false');

      snap('Trie 小结：插入和查询都只花 O(L)（L 为单词长度），与已保存的单词数量无关；cat 与 car 共用 c → a 两个节点，公共前缀只存一份。',
        8, mk({}), '插入 / 查询均为 O(L)');

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* =========================================================
   * 3.3 字符串哈希
   * ======================================================= */
  V.register({
    id: 'hash',
    no: '3.3',
    ch: '第 3 章 · 字符串',
    title: '字符串哈希',
    item: 'a3-3',
    desc: '用 h[i] = (h[i-1]*base + s[i]) % M 递推前缀哈希，之后任意子串的哈希都能用两次乘减在 O(1) 内求出。',
    legend: [
      { c: '--accent', t: '当前计算 / 当前验证的行' },
      { c: '--ok', t: '子串判等结论' }
    ],
    build: function () {
      var src = 'abcab';
      var base = 131;
      var MOD = 1000000007;
      var n = src.length;
      var h = [0];
      var pw = [1];
      var i;
      for (i = 1; i <= n; i++) {
        h[i] = (h[i - 1] * base + src.charCodeAt(i - 1)) % MOD;
        pw[i] = (pw[i - 1] * base) % MOD;
      }

      function subHash(l, r) {
        var v = (h[r] - (h[l - 1] * pw[r - l + 1]) % MOD) % MOD;
        if (v < 0) v += MOD;
        return v;
      }

      var head = ['i', 's[i]', 'h[i] / hash', '算式'];
      var rows = [];
      var list = [];

      function snap(cap, hot, suffix, note) {
        push(list, cap, {
          head: head,
          rows: rows.slice(),
          hot: hot,
          title: 's = "' + src + '"，base = 131，M = 1000000007',
          suffix: suffix || '',
          note: note || ''
        });
      }

      rows.push(['0', '—', '0', 'h[0] = 0（空前缀）']);
      snap('字符串哈希把整个串压成一个整数来比较。约定 base = 131、M = 1000000007，h[0] = 0 表示空前缀的哈希。',
        0, '', '准备递推');

      rows.push(['1', 'a', String(h[1]), '0*131 + 97 = 97']);
      snap('i = 1、字符 a 的 ASCII 码是 97：h[1] = (h[0]*131 + 97) % M = 0 + 97 = 97。',
        1, '', 'h[1] = 97');

      rows.push(['2', 'b', String(h[2]), '97*131 + 98 = 12805']);
      snap('i = 2、字符 b = 98：h[2] = (97*131 + 98) % M = 12707 + 98 = 12805，还没到 M，不用取模。',
        2, '', 'h[2] = 12805');

      rows.push(['3', 'c', String(h[3]), '12805*131 + 99 = 1677554']);
      snap('i = 3、字符 c = 99：h[3] = (12805*131 + 99) = 1677455 + 99 = 1677554，前缀 "abc" 的哈希。',
        3, '', 'h[3] = 1677554');

      rows.push(['4', 'a', String(h[4]), '1677554*131 + 97']);
      snap('i = 4、字符 a = 97：h[4] = (1677554*131 + 97) = 219759574 + 97 = 219759671，仍然小于 M。',
        4, '', 'h[4] = 219759671');

      var c5 = src.charCodeAt(4);
      var tot5 = h[4] * base + c5;
      var q5 = Math.floor(tot5 / MOD);
      rows.push(['5', 'b', String(h[5]), 'h[4]*131 + 98 取模 M']);
      snap('i = 5、字符 b = 98：h[4]*131 + 98 = 219759671*131 + 98 = ' + tot5 +
        '，已经超过 M，减去 ' + q5 + ' 个 M 后 h[5] = ' + h[5] + '。',
        5, '', 'h[5] = ' + h[5] + '（取模后）');

      snap('前缀哈希数组建好了：h = [0, 97, 12805, 1677554, 219759671, ' + h[5] + ']，只花 O(n) 时间，后面所有子串判断都靠它。',
        5, '', '预处理 O(n) 完成');

      snap('任意子串 s[l..r] 的哈希：hash(l, r) = (h[r] - h[l-1]*131^(r-l+1)) mod M。用 h[l-1] 乘上 131 的 (r-l+1) 次幂，把高位「减掉」，剩下的就是这一段。',
        -1, 'hash(l, r) = h[r] - h[l-1]*131^(r-l+1) mod M', '子串哈希公式');

      var h12 = subHash(1, 2);
      rows.push(['1..2', 'ab', String(h12), 'h[2] - h[0]*131^2 = 12805']);
      snap('验证 s[1..2] = "ab"：hash = h[2] - h[0]*131^2 = 12805 - 0 = 12805。',
        6, '', 'hash(1,2) = 12805');

      var t45 = (h[3] * pw[2]) % MOD;
      var h45 = subHash(4, 5);
      rows.push(['4..5', 'ab', String(h45), 'h[5] - h[3]*131^2 = 12805']);
      snap('再看 s[4..5] 也是 "ab"：h[3]*131^2 = 1677554*17161 = ' + (h[3] * pw[2]) + '，取模 M 得 ' + t45 +
        '；于是 h[5] - ' + t45 + ' = ' + h[5] + ' - ' + t45 + ' = ' + h45 + '，与 s[1..2] 的哈希完全相同，O(1) 就判定两段相等。',
        7, '', 'hash(4,5) = ' + h45 + '，与 hash(1,2) 相同');

      var h23 = subHash(2, 3);
      rows.push(['2..3', 'bc', String(h23), 'h[3] - h[1]*131^2 = 12937']);
      snap('换成 s[2..3] = "bc"：h[3] - h[1]*131^2 = 1677554 - 97*17161 = 1677554 - 1664617 = ' + h23 +
        '，与 12805 不同，说明两段内容确实不一样。',
        8, '', 'hash(2,3) = ' + h23 + ' ≠ 12805');

      snap('小结：预处理 O(n) 求 h 与 131 的幂，之后每次子串判等只要 O(1) 的两次乘减；M 取大质数让冲突概率极低，要求绝对正确时用双 base 双模数。',
        -1, '', '单次询问 O(1)');

      return list;
    },
    draw: function (cur) {
      V.view.list(cur);
    }
  });

  /* =========================================================
   * 3.4 Manacher 最长回文
   * ======================================================= */
  V.register({
    id: 'manacher',
    no: '3.4',
    ch: '第 3 章 · 字符串',
    title: 'Manacher 最长回文',
    item: 'a3-4',
    desc: '插入分隔符统一奇偶回文，维护最右回文边界 [C, R]，用镜像点 2C-i 的半径做下界，把扩展次数均摊成 O(n)。',
    legend: [
      { c: '--accent', t: '当前中心 i' },
      { c: '--warn', t: '镜像点 2C−i' },
      { c: '--ok', t: '本轮扩展出去的字符' }
    ],
    build: function () {
      var T = '#a#b#a#';
      var pStr = ['·', '·', '·', '·', '·', '·', '·'];
      var list = [];

      function snap(cap, tM, pM, note) {
        push(list, cap, {
          rows: [
            { label: 'T', s: T, marks: tM || {} },
            { label: 'p', s: pStr.join(''), marks: pM || {} }
          ],
          note: note || ''
        });
      }

      snap('先把分隔符插到原串每个字符之间：原串 "aba" 变成 T = "#a#b#a#"，长度 2n+1 = 7。这样偶数长度的回文也被变成了以某个字符为中心的奇回文，一套逻辑就能处理。',
        {}, {}, '尚未计算任何半径');

      pStr[0] = '1';
      snap('i = 0、T[0] = "#"：左边没有任何字符，回文只能包含它自己，p[0] = 1。此时中心 C = 0、最右边界 R = 0。',
        { 0: 'cur' }, { 0: 'cur' }, 'C = 0，R = 0');

      pStr[1] = '2';
      snap('i = 1、字符 "a"：i = 1 已经越过 R = 0，没有镜像可用，只能暴力向两边扩：T[0] = T[2] = "#" 相等，再往左越界，停下，p[1] = 2。更新 C = 1、R = 1 + 2 - 1 = 2。',
        { 0: 'done', 1: 'cur', 2: 'done' }, { 1: 'cur' }, 'C = 1，R = 2（回文 #a#）');

      pStr[2] = '1';
      snap('i = 2、字符 "#"：i = 2 ≤ R = 2，落在当前回文内。镜像点 2C - i = 2*1 - 2 = 0，p[0] = 1，先取 min(p[0], R - i + 1 = 1) = 1；再向外扩，T[1] = "a" 与 T[3] = "b" 不等，停在 1，所以 p[2] = 1。',
        { 2: 'cur', 0: 'pivot' }, { 2: 'cur' }, 'C = 1，R = 2，镜像点 0');

      pStr[3] = '4';
      snap('i = 3、字符 "b"：i = 3 > R = 2，又在边界外，只能暴力扩展：T[2] 与 T[4] 都是 "#"、T[1] 与 T[5] 都是 "a"、T[0] 与 T[6] 都是 "#"，三对全部相等，p[3] = 4。R 更新为 3 + 4 - 1 = 6，C = 3。',
        { 3: 'cur', 0: 'done', 1: 'done', 2: 'done', 4: 'done', 5: 'done', 6: 'done' },
        { 3: 'cur' }, 'C = 3，R = 6（整个 T 都是回文）');

      pStr[4] = '1';
      snap('i = 4、字符 "#"：i = 4 ≤ R = 6，在回文内。镜像点 2C - i = 2*3 - 4 = 2，p[2] = 1，先取 min(p[2], R - i + 1 = 3) = 1；再向外试扩，T[3] = "b" 与 T[5] = "a" 不等，停在 1，p[4] = 1。',
        { 4: 'cur', 2: 'pivot' }, { 4: 'cur' }, 'C = 3，R = 6，镜像点 2');

      pStr[5] = '2';
      snap('i = 5、字符 "a"：镜像点 2*3 - 5 = 1，p[1] = 2，而 R - i + 1 = 6 - 5 + 1 = 2，取 min(2, 2) = 2 直接得到 p[5] = 2 —— 一次扩展都不用做，这就是镜像加速。',
        { 5: 'cur', 1: 'pivot' }, { 5: 'cur' }, 'C = 3，R = 6，镜像 p[1] = 2 → p[5] = 2');

      pStr[6] = '1';
      snap('i = 6、字符 "#"：镜像点 2*3 - 6 = 0，p[0] = 1，R - i + 1 = 1，取 min = 1；再往外扩就超过右边界越界了，p[6] = 1。',
        { 6: 'cur', 0: 'pivot' }, { 6: 'cur' }, 'C = 3，R = 6，p[6] = 1');

      snap('半径数组扫描完毕：p = [1, 2, 1, 4, 1, 2, 1]。每个位置要么被镜像直接给出答案，要么只在越过 R 时向右扩展一次，总扩展次数不超过 2n，整体 O(n)。',
        {}, { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'done' }, 'p = [1, 2, 1, 4, 1, 2, 1]');

      snap('找最大值：p[3] = 4 最大。换算回原串：最长回文长度 = p[i] - 1 = 4 - 1 = 3，起点 = (i - p[i] + 1) / 2 = (3 - 4 + 1) / 2 = 0，所以最长回文是 S[0..2] = "aba"。',
        { 0: 'done', 1: 'done', 2: 'done', 3: 'cur' }, { 3: 'found' }, '最长回文 "aba"，长度 3');

      snap('记住不变式：始终维护最右回文边界 [C, R]。i ≤ R 时先用镜像点 2C-i 的半径取下界再继续比；i > R 时没有信息可用，只能从头扩。',
        { 3: 'cur' }, { 3: 'found' }, '不变式：C = 3，R = 6');

      snap('对比暴力法 O(n^2)：Manacher 复用了镜像信息，把每个位置的平均扩展次数压到常数，所以总复杂度 O(n)、空间 O(n)。',
        {}, { 3: 'found' }, '总复杂度 O(n)');

      return list;
    },
    draw: function (cur) {
      V.view.string(cur);
    }
  });

  /* =========================================================
   * 3.5 AC 自动机
   * ======================================================= */
  V.register({
    id: 'ac',
    no: '3.5',
    ch: '第 3 章 · 字符串',
    title: 'AC 自动机',
    item: 'a3-5',
    desc: '在 Trie 上 BFS 求 fail 指针（失配时跳到最长的真后缀节点），再让文本在自动机上走一遍，一次扫描找出所有单词。',
    legend: [
      { c: '--accent', t: '当前节点 / 正在求 fail 的节点' },
      { c: '--warn', t: 'fail 指针（虚线）' },
      { c: '--ok', t: '已命中的单词路径' }
    ],
    build: function () {
      /* 0 根，1 h，2 e(he)，3 r(her)，4 s，5 h，6 e(she) */
      var nodes0 = [
        { v: '*', left: 1, right: 4 },
        { v: 'h', left: 2, right: null },
        { v: 'e', left: 3, right: null, sub: 'he' },
        { v: 'r', sub: 'her' },
        { v: 's', left: 5, right: null },
        { v: 'h', left: 6, right: null },
        { v: 'e', sub: 'she' }
      ];
      var pos0 = [
        [0.05, 0.50], [0.28, 0.22], [0.52, 0.22], [0.78, 0.22],
        [0.28, 0.78], [0.52, 0.78], [0.78, 0.78]
      ];
      var list = [];

      function mk(extra) {
        var o = { 2: 'found', 3: 'found', 6: 'found' };
        var k;
        for (k in extra) o[k] = extra[k];
        return o;
      }

      function snap(cap, k, fail, mark, note) {
        var nds = [];
        var ps = [];
        var mk2 = {};
        var key;
        var i;
        for (i = 0; i < k; i++) {
          var nd = nodes0[i];
          nds.push({
            v: nd.v,
            left: (nd.left !== undefined && nd.left !== null && nd.left < k) ? nd.left : null,
            right: (nd.right !== undefined && nd.right !== null && nd.right < k) ? nd.right : null,
            sub: nd.sub
          });
          ps.push(pos0[i]);
        }
        for (key in (mark || {})) {
          if (+key < k) mk2[key] = mark[key];
        }
        push(list, cap, { nodes: nds, pos: ps, mark: mk2, fail: fail || [], note: note || '' });
      }

      /* --- 建 Trie --- */
      snap('先建 Trie：插入 he，根的孩子们里没有 h，新建节点 h。节点下方的标注表示「以它为结尾的单词」。',
        2, [], mk({ 1: 'cur' }), '建 Trie：he');

      snap('接着是 e：h 下面还没有孩子，新建 e，并让 e 成为单词 he 的结尾。',
        3, [], mk({ 1: 'done' }), 'he 插入完成，e 为词尾');

      snap('插入 her：沿 h → e 走，这两个节点都已存在，只需在 e 下面新建 r，并把它标成单词 her 的结尾。he 与 her 共用前缀 he。',
        4, [], mk({ 1: 'done', 2: 'done', 3: 'cur' }), 'her 插入完成，r 为词尾');

      snap('插入 she：根的孩子们只有 h，没有 s，新建 s。',
        5, [], mk({ 1: 'done', 2: 'done', 3: 'done', 4: 'cur' }), '新建 s');

      snap('s 下面新建 h —— 注意这个 h 与根下的 h 是两个不同节点，代表的前缀分别是 h 和 sh，绝不能合并。',
        6, [], mk({ 2: 'done', 3: 'done', 4: 'done', 5: 'cur' }), '新建 h（前缀 sh）');

      snap('最后新建 e 并让它成为 she 的结尾。至此 Trie 有 7 个节点（含根），三条单词路径：he、her、she。',
        7, [], mk({ 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'cur' }), 'Trie 建成：he / her / she');

      /* --- BFS 求 fail --- */
      snap('开始 BFS 求 fail 指针：根的两个孩子 h 与 s 没有真后缀可用，fail 一律指向根（虚线）。深度 1 的节点总是最先确定。',
        7, [[1, 0], [4, 0]], mk({ 1: 'cur', 4: 'cur' }), 'fail(h) = 根，fail(s) = 根');

      snap('节点 e（路径 h→e）：父是 h，fail(h) = 根；根的孩子里没有 e，所以 fail(e) = 根。',
        7, [[1, 0], [4, 0], [2, 0]], mk({ 1: 'done', 2: 'cur', 4: 'done' }), 'fail(e) = 根');

      snap('节点 r（路径 h→e→r）：父是 e，fail(e) = 根；根的孩子里没有 r，于是 fail(r) = 根。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0]], mk({ 1: 'done', 2: 'done', 3: 'cur', 4: 'done' }),
        'fail(r) = 根');

      snap('节点 h（路径 s→h）：父是 s，fail(s) = 根；根的孩子里有 h，所以 fail 指向节点 h(1)。规则正是「父的 fail 有相同字符的孩子，就指过去」。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1]], mk({ 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'cur' }),
        'fail(s→h) = h(1)');

      snap('节点 e（路径 s→h→e）：父是节点 5，fail(5) = 节点 1（h）；节点 1 的孩子里有 e，于是 fail 指向节点 2。这样 she 的后缀 he 直接复用了 he 的路径。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]],
        mk({ 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'cur' }),
        'fail(she) = e(2)');

      /* --- 文本匹配 --- */
      snap('fail 全部求完。现在把文本 T = "ushers" 从根开始逐字符送进自动机：能沿孩子走就沿孩子走，走不通就顺着 fail 跳，直到能走或回到根。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 0: 'cur' }),
        '文本 "ushers"，当前节点 = 根，i = 0');

      snap('文本第 1 个字符 u：根的孩子只有 h 和 s，没有 u，失配后仍然停在根，什么也没输出。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 0: 'cur' }),
        '字符 u → 停在根，i = 0');

      snap('文本第 2 个字符 s：根有 s 孩子，沿边走，当前节点 = 节点 4，代表已匹配前缀 "s"。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 4: 'cur' }),
        '字符 s → 节点 4（前缀 s），i = 1');

      snap('文本第 3 个字符 h：节点 4 有 h 孩子，走到节点 5，已匹配前缀 "sh"。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 4: 'done', 5: 'cur' }),
        '字符 h → 节点 5（前缀 sh），i = 2');

      snap('文本第 4 个字符 e：节点 5 有 e 孩子，走到节点 6；节点 6 是单词 she 的结尾，于是输出命中：she 结束于 i = 3，起点 3 - 3 + 1 = 1。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 4: 'done', 5: 'done', 6: 'cur' }),
        '命中 she：S[1..3]，i = 3');

      snap('文本第 5 个字符 r：节点 6 没有 r 孩子，沿 fail 跳到节点 2（前缀 e）；节点 2 有 r 孩子，走到节点 3，它是 her 的结尾，输出 her 结束于 i = 4，起点 2。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 2: 'cur', 3: 'cur', 6: 'done' }),
        '沿 fail(6)=2 跳转 → 节点 3，命中 her，i = 4');

      snap('文本第 6 个字符 s：节点 3 没有 s 孩子，fail(3) = 根；根有 s 孩子，回到节点 4（前缀 s），这一轮没有新命中。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]], mk({ 4: 'cur' }),
        '字符 s → 回到节点 4，i = 5');

      snap('文本扫完，共命中 2 处：she（起点 1）、her（起点 2）。建 Trie 花 O(总词长)，求 fail 花 O(节点数 × 字母表)，匹配只扫描一遍文本，与单词个数无关。',
        7, [[1, 0], [4, 0], [2, 0], [3, 0], [5, 1], [6, 2]],
        mk({ 2: 'done', 3: 'done', 5: 'done', 6: 'done' }),
        '共命中 2 个单词：she@1、her@2');

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });
})();
