/* 第 9 章「二叉树专题」动画：遍历 / BST 查找 / 最近公共祖先 / 最大路径和
 * 视图统一走 ALGO_VIZ.view.tree。
 */
(function () {
  'use strict';

  var V = window.ALGO_VIZ;
  if (!V) return;

  function push(list, cap, state) {
    list.push({ cap: cap, state: state });
  }

  /* ==================== 41 二叉树遍历 ==================== */
  V.register({
    id: 'traversal',
    no: '41',
    ch: '第 9 章 · 二叉树专题',
    title: '二叉树遍历',
    item: 'a9-1',
    desc: '同一棵树，换一下访问根的位置就得到前序 / 中序 / 后序；层序则用队列逐层展开。注意每个节点只在规定时机被访问一次。',
    legend: [
      { c: '--accent', t: '当前访问节点' },
      { c: '--ok', t: '本阶段已访问' }
    ],
    build: function () {
      var nodes = [
        { v: 1, left: 1, right: 2 },
        { v: 2, left: 3, right: 4 },
        { v: 3, right: 5 },
        { v: 4 },
        { v: 5 },
        { v: 6 }
      ];
      var list = [];

      push(list, '同一棵二叉树：根 1，左子树 2（孩子 4、5），右子树 3（右孩子 6）。下面依次演示四种遍历。', {
        nodes: nodes,
        mark: {},
        done: [],
        note: ''
      });

      var phases = [
        { name: '前序', seq: [0, 1, 3, 4, 2, 5], rule: '根 → 左 → 右' },
        { name: '中序', seq: [3, 1, 4, 0, 2, 5], rule: '左 → 根 → 右' },
        { name: '后序', seq: [3, 4, 1, 5, 2, 0], rule: '左 → 右 → 根' },
        { name: '层序', seq: [0, 1, 2, 3, 4, 5], rule: '按层从左到右（队列）' }
      ];

      phases.forEach(function (ph) {
        var visited = [];
        ph.seq.forEach(function (idx, k) {
          visited = visited.concat([idx]);
          push(list, ph.name + '（' + ph.rule + '）第 ' + (k + 1) + ' 步：访问节点 ' + nodes[idx].v + '。', {
            nodes: nodes,
            mark: (function () { var m = {}; m[idx] = 'cur'; return m; })(),
            done: visited.slice(0, -1),
            note: ph.name + '：' + visited.map(function (i) { return nodes[i].v; }).join(' ')
          });
        });
      });

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* ==================== 42 二叉搜索树 ==================== */
  V.register({
    id: 'bst',
    no: '42',
    ch: '第 9 章 · 二叉树专题',
    title: '二叉搜索树查找',
    item: 'a9-2',
    desc: 'BST 的约束是整棵左子树都小于根、整棵右子树都大于根，所以查找只需要沿一条路径下降，每次排除一半子树。',
    legend: [
      { c: '--accent', t: '当前比较节点' },
      { c: '--ok', t: '找到目标' }
    ],
    build: function () {
      var nodes = [
        { v: 8, left: 1, right: 2 },
        { v: 3, left: 3, right: 4 },
        { v: 10, left: 5, right: 6 },
        { v: 1 },
        { v: 6, left: 7, right: 8 },
        { v: 9 },
        { v: 14, left: 9 },
        { v: 4 },
        { v: 7 },
        { v: 13 }
      ];
      var pos = [
        [0.5, 0.12],
        [0.28, 0.38], [0.72, 0.38],
        [0.1, 0.64], [0.38, 0.64], [0.62, 0.64], [0.86, 0.64],
        [0.28, 0.9], [0.46, 0.9], [0.72, 0.9]
      ];
      var list = [];
      var target = 7;

      var snap = function (cap, i, done, note) {
        var m = {};
        if (i >= 0) m[i] = 'cur';
        push(list, cap, {
          nodes: nodes,
          pos: pos,
          mark: m,
          done: done || [],
          note: note
        });
      };

      snap('目标 target = 7。从根节点 8 开始，每一步只走一个分支。', 0, [], '8');
      snap('7 < 8，目标在左子树，走向节点 3。', 1, [0], '8 → 3');
      snap('7 > 3，目标在右子树，走向节点 6。', 4, [0, 1], '8 → 3 → 6');
      snap('7 > 6，继续走右子树，到达节点 7。', 8, [0, 1, 4], '8 → 3 → 6 → 7');
      snap('节点值等于 target，查找成功，返回该节点。比较次数 4 次，而不是遍历全部 10 个节点。', 8, [0, 1, 4, 8], '命中 7');

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* ==================== 43 最近公共祖先 ==================== */
  V.register({
    id: 'lca',
    no: '43',
    ch: '第 9 章 · 二叉树专题',
    title: '最近公共祖先',
    item: 'a9-3',
    desc: '从根往下找：如果两个目标都落在同一侧，就继续往那一侧走；第一次出现分叉（或当前就是某个目标）的节点就是最近公共祖先。',
    legend: [
      { c: '--accent', t: '当前子树根' },
      { c: '--warn', t: '目标节点 p / q' },
      { c: '--ok', t: '最近公共祖先' }
    ],
    build: function () {
      var nodes = [
        { v: 3, left: 1, right: 2, sub: 'root' },
        { v: 5, left: 3, right: 4 },
        { v: 1, left: 5, right: 6 },
        { v: 6 },
        { v: 2, left: 7, right: 8 },
        { v: 0 },
        { v: 8 },
        { v: 7, sub: 'p' },
        { v: 4, sub: 'q' }
      ];
      var pos = [
        [0.5, 0.1],
        [0.28, 0.36], [0.72, 0.36],
        [0.14, 0.62], [0.4, 0.62], [0.62, 0.62], [0.86, 0.62],
        [0.32, 0.88], [0.5, 0.88]
      ];
      var list = [];
      var base = { 7: 'pivot', 8: 'pivot' };

      var snap = function (cap, i, marks, note) {
        var m = {};
        Object.keys(base).forEach(function (k) { m[k] = base[k]; });
        Object.keys(marks || {}).forEach(function (k) { m[k] = marks[k]; });
        push(list, cap, {
          nodes: nodes,
          pos: pos,
          mark: m,
          done: [],
          note: note
        });
      };

      snap('求 p = 7 与 q = 4 的最近公共祖先。从根节点 3 开始判断。', 0, {}, '');
      snap('7 和 4 都在 3 的左子树（5 这一侧），当前节点不可能是 LCA，进入左子树。', 1, {}, '都偏左');
      snap('在节点 5 上看：7 和 4 都在右子树（2 这一侧），继续往右。', 4, {}, '都偏右');
      snap('在节点 2 上看：7 在左孩子、4 在右孩子，首次出现分叉，节点 2 就是最近公共祖先。', 4, { 4: 'done' }, 'LCA = 2');

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* ==================== 44 二叉树最大路径和 ==================== */
  V.register({
    id: 'maxpath',
    no: '44',
    ch: '第 9 章 · 二叉树专题',
    title: '二叉树最大路径和',
    item: 'a9-4',
    desc: '后序遍历求每个节点向下的最大单边贡献 gain，再用「左 + 根 + 右」更新全局答案。返回给父节点时只能选一侧。',
    legend: [
      { c: '--accent', t: '当前处理节点' },
      { c: '--ok', t: '已算出贡献' },
      { c: '--warn', t: '产生更优答案' }
    ],
    build: function () {
      var nodes = [
        { v: -10, left: 1, right: 2 },
        { v: 9 },
        { v: 20, left: 3, right: 4 },
        { v: 15 },
        { v: 7 }
      ];
      var pos = [
        [0.5, 0.12],
        [0.26, 0.42], [0.7, 0.42],
        [0.6, 0.72], [0.82, 0.72]
      ];
      var list = [];

      var snap = function (cap, i, done, note) {
        var m = {};
        if (i >= 0) m[i] = 'cur';
        push(list, cap, {
          nodes: nodes,
          pos: pos,
          mark: m,
          done: done || [],
          note: note
        });
      };

      snap('负数节点是这题的难点。先做后序遍历，叶子先算：9 是叶子。', 1, [], 'gain(9) = 9');
      snap('15 是叶子，向下的最大贡献就是它本身。', 3, [1], 'gain(15) = 15');
      snap('7 是叶子，贡献为 7。', 4, [1, 3], 'gain(7) = 7');
      snap('回到 20：左 15 + 根 20 + 右 7 = 42，先更新全局答案；向上返回 20 + max(15, 7) = 35。', 2, [1, 3, 4], 'best = 42');
      snap('回到根 -10：9 + (-10) + 35 = 34，不如 42；向上返回 -10 + max(9, 35) = 25。', 0, [1, 3, 4, 2], '34 < 42，不更新');
      snap('遍历结束，最大路径和是 15 → 20 → 7 这条倒 V 形路径，答案 42。', 2, [1, 3, 4, 5], '答案 = 42');

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });
})();
