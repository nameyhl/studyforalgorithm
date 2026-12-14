/* 第 2 章 · 图论进阶动画：DFS / 拓扑排序 / Kruskal 最小生成树 / Dinic 最大流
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
   * 2.2 DFS 深度优先搜索
   * ======================================================= */
  V.register({
    id: 'dfs',
    no: '2.2',
    ch: '第 2 章 · 图论',
    title: 'DFS 深度优先搜索',
    item: 'a2-2',
    desc: '用栈模拟递归：沿一条边一路深入，走不通就弹栈回溯，再试下一个未访问的邻居。',
    legend: [
      { c: '--accent', t: '栈顶 / 当前节点' },
      { c: '--ok', t: '已访问（数字为访问次序）' },
      { c: '--muted', t: '尚未访问' }
    ],
    build: function () {
      var def = {
        nodes: {
          A: [0.10, 0.50], B: [0.30, 0.30], C: [0.30, 0.74],
          D: [0.50, 0.16], E: [0.52, 0.44], F: [0.52, 0.82], G: [0.74, 0.44]
        },
        edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['E', 'G']]
      };
      var list = [];
      var seen = {};
      var stack = [];

      function snap(cap, hot, curId) {
        var nk = {};
        var nl = {};
        Object.keys(seen).forEach(function (v) {
          nk[v] = 'visited';
          nl[v] = String(seen[v]);
        });
        if (curId && seen[curId]) {
          nk[curId] = 'cur';
          nl[curId] = String(seen[curId]);
        }
        push(list, cap, {
          def: def,
          nodeKind: nk,
          nodeLabel: nl,
          edgeHot: hot || [],
          path: stack.slice(),
          note: stack.length
            ? '栈 = [' + stack.join(', ') + ']，栈顶在最右端'
            : '栈已清空'
        });
      }

      seen.A = 1;
      stack.push('A');
      snap('从 A 出发：把 A 标记为已访问（第 1 个）并压入栈，此时栈 = [A]，栈顶就是当前节点。', [], 'A');

      seen.B = 2;
      stack.push('B');
      snap('栈顶 A 的未访问邻居有 B、C，先取 B：沿 A→B 深入，B 压栈成为第 2 个点。', ['AB'], 'B');

      seen.D = 3;
      stack.push('D');
      snap('栈顶换成 B：邻居 A 已访问、D 未访问，沿 A→B→D 一路深入，D 压栈成为第 3 个点。', ['BD'], 'D');

      stack.pop();
      snap('D 的邻居都访问过了（它只连着 B），无路可走：弹出 D，回溯到 B，栈缩回 [A, B]。', ['BD'], 'B');

      seen.E = 4;
      stack.push('E');
      snap('回到 B 继续找未访问的邻居：E 还没访问，E 压栈成为第 4 个点。', ['BE'], 'E');

      seen.G = 5;
      stack.push('G');
      snap('栈顶 E：邻居 B 已访问、G 未访问，G 压栈，栈深达到 4 层，当前路径 A→B→E→G。', ['EG'], 'G');

      stack.pop();
      snap('栈顶 G 的唯一邻居 E 已访问，G 走不通：弹出 G，回溯到 E。', ['EG'], 'E');

      stack.pop();
      snap('E 的邻居 B、G 都访问过了，继续弹出 E，回溯到 B。', [], 'B');

      stack.pop();
      snap('B 的三个邻居 A、D、E 全部访问完，弹出 B，回溯到 A，A 的左边这一支彻底走完。', [], 'A');

      seen.C = 6;
      stack.push('C');
      snap('栈顶 A 还有未访问的邻居 C，另开一条分支：C 压栈，成为第 6 个访问的点。', ['AC'], 'C');

      seen.F = 7;
      stack.push('F');
      snap('栈顶 C：邻居 A 已访问、F 未访问，F 压栈成为第 7 个点。', ['CF'], 'F');

      stack.pop();
      snap('栈顶 F 的唯一邻居 C 已访问，弹出 F，回溯到 C。', ['CF'], 'C');

      stack.pop();
      snap('C 的邻居 A、F 都访问过了，弹出 C，回溯到 A。', [], 'A');

      stack.pop();
      snap('A 的邻居 B、C 两支都走完，弹出 A，栈空，DFS 结束。访问顺序：A → B → D → E → G → C → F。', []);

      return list;
    },
    draw: function (cur) {
      V.view.graph(cur);
    }
  });

  /* =========================================================
   * 2.4 拓扑排序（Kahn）
   * ======================================================= */
  V.register({
    id: 'topo',
    no: '2.4',
    ch: '第 2 章 · 图论',
    title: '拓扑排序',
    item: 'a2-4',
    desc: 'Kahn 算法：反复取出入度为 0 的点输出，并把它的出边「删掉」（后继入度减 1），直到队列为空。',
    legend: [
      { c: '--accent', t: '刚出队 / 正在删的出边' },
      { c: '--warn', t: '队列中待处理' },
      { c: '--ok', t: '已写入拓扑序' }
    ],
    build: function () {
      var def = {
        nodes: {
          A: [0.12, 0.26], B: [0.12, 0.72], C: [0.40, 0.14],
          D: [0.40, 0.56], E: [0.68, 0.34], F: [0.88, 0.68]
        },
        edges: [['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F']]
      };
      var indeg = { A: 0, B: 0, C: 1, D: 2, E: 2, F: 2 };
      var queue = [];
      var order = [];
      var list = [];

      function snap(cap, hot, curId) {
        var nk = {};
        var nl = {};
        Object.keys(indeg).forEach(function (v) {
          nk[v] = '';
          nl[v] = String(indeg[v]);
        });
        order.forEach(function (v) { nk[v] = 'done'; });
        queue.forEach(function (v) {
          if (nk[v] !== 'done') nk[v] = 'queued';
        });
        if (curId) nk[curId] = 'cur';
        push(list, cap, {
          def: def,
          nodeKind: nk,
          nodeLabel: nl,
          edgeHot: hot || [],
          directed: true,
          note: '队列 [' + (queue.length ? queue.join(', ') : '空') + ']　已输出 ' + (order.length ? order.join(' → ') : '—')
        });
      }

      snap('初始化：统计每个点的入度，得到 A:0、B:0、C:1、D:2、E:2、F:2。节点下方的数字就是它当前的入度。', []);

      queue.push('A');
      queue.push('B');
      snap('入度为 0 的 A 与 B 先入队，队列 = [A, B]，队首是 A。', []);

      order.push('A');
      queue.shift();
      snap('出队 A（拓扑序第 1 个），接着删除它的出边。', [], 'A');

      indeg.C = 0;
      queue.push('C');
      snap('删掉 A→C：C 的入度从 1 减到 0，于是 C 入队，队列 = [B, C]。', ['AC'], 'A');

      indeg.D = 1;
      snap('再删 A→D：D 的入度从 2 减到 1，还不为 0，D 暂不进队列。A 的所有出边处理完了。', ['AD'], 'A');

      order.push('B');
      queue.shift();
      snap('出队队首 B，它是拓扑序的第 2 个点。', [], 'B');

      indeg.D = 0;
      queue.push('D');
      snap('删掉 B→D：D 的入度从 1 减到 0，D 入队，队列 = [C, D]。', ['BD'], 'B');

      order.push('C');
      queue.shift();
      snap('出队 C，它是拓扑序的第 3 个点。', [], 'C');

      indeg.E = 1;
      snap('删掉 C→E：E 的入度从 2 减到 1，还不够，E 不入队。队列 = [D]。', ['CE'], 'C');

      order.push('D');
      queue.shift();
      snap('出队 D，它是拓扑序的第 4 个点。', [], 'D');

      indeg.E = 0;
      queue.push('E');
      snap('接着删 D→E：E 的入度从 1 减到 0，E 入队，队列 = [E]。', ['DE'], 'D');

      indeg.F = 1;
      snap('再删 D→F：F 的入度从 2 减到 1，F 先不入队，此时队列 = [E]。', ['DF'], 'D');

      order.push('E');
      queue.shift();
      snap('出队 E，它是拓扑序的第 5 个点。', [], 'E');

      indeg.F = 0;
      queue.push('F');
      snap('删掉 E→F：F 的入度从 1 减到 0，F 入队，队列 = [F]。', ['EF'], 'E');

      order.push('F');
      queue.shift();
      snap('出队 F，它是拓扑序的第 6 个点；F 没有出边，队列变空，Kahn 算法结束。', [], 'F');

      snap('拓扑序 = A → B → C → D → E → F，6 个点全部输出，说明这张有向图没有环。', []);

      return list;
    },
    draw: function (cur) {
      V.view.graph(cur);
    }
  });

  /* =========================================================
   * 2.6 最小生成树 Kruskal
   * ======================================================= */
  V.register({
    id: 'mst',
    no: '2.6',
    ch: '第 2 章 · 图论',
    title: '最小生成树 Kruskal',
    item: 'a2-6',
    desc: '把所有边按权值升序排队，逐条考察：两端不在同一集合就选入并合并集合，否则会成环，直接舍弃。',
    legend: [
      { c: '--accent', t: '当前考察 / 已选中的边' },
      { c: '--ok', t: '已并入生成树的点' },
      { c: '--muted', t: '仍孤立、尚未连通的点' }
    ],
    build: function () {
      var def = {
        nodes: {
          A: [0.10, 0.20], B: [0.34, 0.34], C: [0.10, 0.78],
          D: [0.58, 0.14], E: [0.62, 0.60], F: [0.88, 0.80]
        },
        edges: [
          ['B', 'D', 1], ['E', 'F', 2], ['B', 'E', 5], ['A', 'B', 6],
          ['D', 'E', 6], ['C', 'F', 7], ['A', 'C', 8], ['C', 'E', 9]
        ]
      };
      var parent = { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F' };
      var picked = [];
      var list = [];

      function snap(cap, extraHot, curNodes, note) {
        var hot = picked.slice();
        if (extraHot) hot = hot.concat(extraHot);
        var inTree = {};
        picked.forEach(function (e) {
          inTree[e[0]] = 1;
          inTree[e[1]] = 1;
        });
        var nk = {};
        var nl = {};
        Object.keys(parent).forEach(function (v) {
          nk[v] = inTree[v] ? 'visited' : '';
          nl[v] = parent[v] === v ? '' : '∈' + parent[v];
        });
        (curNodes || []).forEach(function (v) { nk[v] = 'cur'; });
        push(list, cap, {
          def: def,
          nodeKind: nk,
          nodeLabel: nl,
          edgeHot: hot,
          note: note
        });
      }

      snap('Kruskal 开始：6 个点各自成一个集合，并查集里 parent 都指向自己，一共要选出 6 − 1 = 5 条边。', [], [], '已选 0 条，累计权值 0');

      snap('8 条边按权值升序排队：B–D(1)、E–F(2)、B–E(5)、A–B(6)、D–E(6)、C–F(7)、A–C(8)、C–E(9)。', [], [], '已选 0 条，累计权值 0');

      picked.push('BD');
      parent.D = 'B';
      snap('当前考察权值 w = 1 的边 B–D：B 与 D 属于两个不同的集合，选入生成树，这是第 1 条边，累计权值 1。',
        ['BD'], ['B', 'D'], '已选 1 条：B–D(1)，累计权值 1');

      picked.push('EF');
      parent.F = 'E';
      snap('下一条 E–F，w = 2：E 与 F 也分属不同集合，选入，这是第 2 条边，累计权值 1 + 2 = 3。',
        ['EF'], ['E', 'F'], '已选 2 条，累计权值 3');

      picked.push('BE');
      parent.E = 'B';
      parent.F = 'B';
      snap('下一条 B–E，w = 5：B 所在集合 {B, D} 与 E 所在集合 {E, F} 不同，合并后选入，这是第 3 条边，累计权值 3 + 5 = 8。',
        ['BE'], ['B', 'E'], '已选 3 条，累计权值 8');

      picked.push('AB');
      parent.A = 'B';
      snap('下一条 A–B，w = 6：A 还是孤立点，选入后并入 {B, D, E, F} 这棵大树，这是第 4 条边，累计权值 8 + 6 = 14。',
        ['AB'], ['A', 'B'], '已选 4 条，累计权值 14');

      snap('下一条 D–E 的权值同样是 6：但 D 与 E 已在同一集合（D–B–E 已经连通），加入会成环，必须舍弃。',
        ['DE'], ['D', 'E'], '仍是 4 条，累计权值 14');

      picked.push('CF');
      parent.C = 'B';
      snap('下一条 C–F，w = 7：C 仍是孤立点，F 已在树中，选入，这是第 5 条边，累计权值 14 + 7 = 21。',
        ['CF'], ['C', 'F'], '已选 5 条，累计权值 21');

      snap('已经选满 5 条边，但程序仍会检查剩下的边：A–C（w = 8）两端已在同一集合，加入会成环，舍弃。',
        ['AC'], ['A', 'C'], '已选 5 条，累计权值 21');

      snap('C–E（w = 9）同理：C 与 E 早已连通，加进去只会成环，直接跳过，Kruskal 结束。',
        ['CE'], ['C', 'E'], '已选 5 条，累计权值 21');

      snap('最小生成树 = { B–D(1), E–F(2), B–E(5), A–B(6), C–F(7) }，总权值 1 + 2 + 5 + 6 + 7 = 21，6 个点全连通且没有环。',
        [], [], '总权值 21');

      return list;
    },
    draw: function (cur) {
      V.view.graph(cur);
    }
  });

  /* =========================================================
   * 2.7 最大流 Dinic
   * ======================================================= */
  V.register({
    id: 'dinic',
    no: '2.7',
    ch: '第 2 章 · 图论',
    title: '最大流 Dinic',
    item: 'a2-7',
    desc: '每轮先用 BFS 按残余容量给点分层，再只在「层号 +1」的边上 DFS 反复推流，找不到增广路时即为最大流。',
    legend: [
      { c: '--accent', t: '本次的瓶颈边' },
      { c: '--ok', t: '当前增广路' },
      { c: '--warn', t: '已标上层号的点' }
    ],
    build: function () {
      var def = {
        nodes: {
          S: [0.10, 0.50], A: [0.30, 0.16], B: [0.30, 0.84],
          C: [0.54, 0.26], D: [0.64, 0.74], T: [0.88, 0.50]
        },
        edges: [
          ['S', 'A', 4], ['S', 'B', 3], ['A', 'C', 2], ['A', 'D', 2],
          ['B', 'C', 2], ['B', 'D', 3], ['C', 'T', 3], ['D', 'T', 2]
        ]
      };
      var list = [];

      function snap(cap, lv, pathArr, hot, note) {
        var nk = {};
        var nl = {};
        Object.keys(def.nodes).forEach(function (v) {
          if (lv[v] === undefined) {
            nk[v] = '';
          } else {
            nk[v] = 'queued';
            nl[v] = 'L' + lv[v];
          }
        });
        if (lv.S !== undefined) nk.S = 'cur';
        if (lv.T !== undefined && (!pathArr || !pathArr.length)) nk.T = 'found';
        (pathArr || []).forEach(function (v) { nk[v] = 'cur'; });
        push(list, cap, {
          def: def,
          nodeKind: nk,
          nodeLabel: nl,
          edgeHot: hot || [],
          path: pathArr || [],
          directed: true,
          note: note
        });
      }

      var R1 = { S: 0, A: 1, B: 1, C: 2, D: 2, T: 3 };

      snap('初始化：8 条边的容量标在边中间，所有边的流量都是 0，当前总流量 0。接下来每轮做「BFS 分层 + 分层图上推流」两件事。',
        {}, [], [], '总流量 0');

      snap('第 1 轮 BFS 分层：从源点 S 出发，只走残余容量大于 0 的边，S 的层号 level = 0。',
        { S: 0 }, [], [], 'level：S = 0');

      snap('S 的两条出边 S→A(4)、S→B(3) 都还有剩余容量，于是 A、B 的 level = 1。',
        { S: 0, A: 1, B: 1 }, [], ['SA', 'SB'], 'level：A = 1，B = 1');

      snap('继续扩一层：A→C(2)、A→D(2) 与 B→C(2)、B→D(3) 把 C、D 都标成 level = 2。',
        { S: 0, A: 1, B: 1, C: 2, D: 2 }, [], ['AC', 'AD', 'BC', 'BD'], 'level：C = 2，D = 2');

      snap('最后一层：C→T(3)、D→T(2) 把汇点 T 标为 level = 3。分层图 S:0 → {A,B}:1 → {C,D}:2 → T:3。',
        R1, [], ['CT', 'DT'], 'level：T = 3，共 4 层');

      snap('在分层图上 DFS，每步只走层号 +1 的边：找到增广路 S→A→C→T。三条边容量为 4、2、3，瓶颈是 A→C 的 2。',
        R1, ['S', 'A', 'C', 'T'], ['AC'], '瓶颈 2，本次增广 2，增广后总流量 2');

      snap('沿路推 2 单位流量：S→A 剩 2、A→C 剩 0、C→T 剩 1；同时反向边 A→S、C→A、T→C 各获得 2 的残余容量，以后可以退流。累计流量 2。',
        R1, ['S', 'A', 'C', 'T'], ['AC'], '总流量 2');

      snap('继续 DFS：S→A→D→T，A→D 只剩 2、D→T 也只有 2，瓶颈仍为 2，再推 2 单位，累计流量 4。',
        R1, ['S', 'A', 'D', 'T'], ['AD'], '瓶颈 2，本次增广 2，增广后总流量 4');

      snap('残余容量更新：S→A 由 4 变成 0，A→D 与 D→T 也都归零，源点 S 经 A 的这条分支已经彻底用满。',
        R1, [], ['AD'], '总流量 4');

      snap('改从 S 的另一条出边出发：S→B→C→T，B→C 剩 2、C→T 只剩 1，瓶颈为 1，推 1 单位，累计流量 5。',
        R1, ['S', 'B', 'C', 'T'], ['CT'], '瓶颈 1，本次增广 1，增广后总流量 5');

      snap('C→T 的残余容量归零；再试 B→D→T，D→T 也已经是 0。本轮分层图再也走不到 T，得到一个阻塞流，流量 5。',
        R1, [], [], '总流量 5（阻塞流）');

      snap('第 2 轮 BFS：S→A 残余为 0 走不通，只能从 S→B（剩 2）到达 B，再由 B→C、B→D 把 C、D 标为 level = 2；但 C→T、D→T 都是 0，T 无法被标号。',
        { S: 0, B: 1, C: 2, D: 2 }, [], ['SB', 'BC', 'BD'], 'level：T 未被标号');

      snap('汇点 T 不在分层图里 ⇒ 残余网络中 S 已走不到 T。按最大流最小割定理，当前流量就是最大流：最大流 = 5；最小割是 C→T(3) 与 D→T(2)，割容量 3 + 2 = 5。',
        { S: 0, B: 1, C: 2, D: 2 }, [], ['CT', 'DT'], '最大流 = 5，最小割 C→T + D→T = 5');

      return list;
    },
    draw: function (cur) {
      V.view.graph(cur);
    }
  });
})();
