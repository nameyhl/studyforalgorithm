/* 排序类补充演示：归并排序 / 堆排序 / Top-K 小顶堆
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

  function allDone(n) {
    var m = {};
    for (var i = 0; i < n; i++) m[i] = 'done';
    return m;
  }

  /* ==================== 1.2 归并排序 ==================== */
  V.register({
    id: 'merge',
    no: '1.2',
    ch: '第 1 章 · 排序与查找',
    title: '归并排序',
    item: 'a1-2',
    desc: '递归把区间二分到单个元素，再用双指针把小段合并进辅助数组 tmp，最后整段回写，稳定且 O(n log n)。',
    legend: [
      { c: '--accent', t: '左段 / 指针 i' },
      { c: '--warn', t: '右段 / 指针 j' },
      { c: '--ok', t: '已写入 tmp 或已有序' }
    ],
    build: function () {
      var a = [38, 27, 43, 3, 9, 82, 10];
      var t = ['', '', '', '', '', '', ''];
      var list = [];

      var snap = function (cap, o) {
        o = o || {};
        push(list, cap, {
          arr: a.slice(),
          marks: cp(o.marks),
          ptr: cp(o.ptr),
          ranges: cp(o.ranges),
          tmp: { name: 'tmp', arr: t.slice(), marks: cp(o.tmarks) }
        });
      };

      snap('初始数组 [' + a.join(', ') + ']，调用 mergeSort(0, 6)：递归二分到只剩 1 个元素，再逐层合并。', {
        ranges: { all: { l: 0, r: 6, kind: 'cur' } }
      });

      snap('区间 [0, 6] 二分：mid = (0 + 6) / 2 = 3，得到左段 [0, 3] 与右段 [4, 6]，先递归排序左段。', {
        ranges: { left: { l: 0, r: 3, kind: 'cur' }, right: { l: 4, r: 6, kind: 'pivot' } }
      });

      snap('左段 [0, 3] 再二分：mid = 1，得到 [0, 1] 与 [2, 3]；[0, 1] 的两段各只有 1 个元素，天然有序，开始合并：i = 0，j = 1。', {
        ranges: { L: { l: 0, r: 0, kind: 'cur' }, R: { l: 1, r: 1, kind: 'pivot' } },
        ptr: { i: 0, j: 1 },
        marks: { 0: 'cur', 1: 'pivot' }
      });

      t[0] = 27;
      t[1] = 38;
      snap('比较 a[i] = 38 与 a[j] = 27：27 更小，先写入 tmp[0]，j 右移到 2 越界；左段剩下的 38 直接搬进 tmp[1]。', {
        ranges: { L: { l: 0, r: 0, kind: 'cur' }, R: { l: 1, r: 1, kind: 'pivot' } },
        ptr: { i: 1 },
        marks: { 0: 'cur', 1: 'swap' },
        tmarks: { 0: 'done', 1: 'done' }
      });

      a[0] = 27;
      a[1] = 38;
      snap('把 tmp[0..1] = [27, 38] 回写 a[0..1]，区间 [0, 1] 有序。', {
        marks: { 0: 'done', 1: 'done' },
        tmarks: { 0: 'done', 1: 'done' }
      });
      t[0] = '';
      t[1] = '';

      snap('接着合并 [2, 3]：i = 2（a[2] = 43），j = 3（a[3] = 3），两段各 1 个元素。', {
        ranges: { L: { l: 2, r: 2, kind: 'cur' }, R: { l: 3, r: 3, kind: 'pivot' } },
        ptr: { i: 2, j: 3 },
        marks: { 2: 'cur', 3: 'pivot' }
      });

      t[2] = 3;
      snap('3 < 43，右段的 3 先写入 tmp[2]，j 右移到 4 越界。', {
        ranges: { L: { l: 2, r: 2, kind: 'cur' }, R: { l: 3, r: 3, kind: 'pivot' } },
        ptr: { i: 2 },
        marks: { 2: 'cur', 3: 'swap' },
        tmarks: { 2: 'done' }
      });

      t[3] = 43;
      a[2] = 3;
      a[3] = 43;
      snap('右段取空，左段的 a[2] = 43 搬进 tmp[3]；随后回写 a[2..3] = [3, 43]。', {
        marks: { 2: 'done', 3: 'done' },
        tmarks: { 2: 'done', 3: 'done' }
      });
      t[2] = '';
      t[3] = '';

      snap('左半 [0, 3] 的两段 [27, 38] 与 [3, 43] 都已有序，开始跨段合并：i = 0，j = 2。', {
        ranges: { L: { l: 0, r: 1, kind: 'cur' }, R: { l: 2, r: 3, kind: 'pivot' } },
        ptr: { i: 0, j: 2 },
        marks: { 0: 'cur', 2: 'pivot' }
      });

      t[0] = 3;
      snap('比较 a[i] = 27 与 a[j] = 3：3 更小，写入 tmp[0]，j 后移到 3。', {
        ranges: { L: { l: 0, r: 1, kind: 'cur' }, R: { l: 2, r: 3, kind: 'pivot' } },
        ptr: { i: 0, j: 3 },
        marks: { 0: 'cur', 2: 'swap' },
        tmarks: { 0: 'done' }
      });

      t[1] = 27;
      snap('比较 a[0] = 27 与 a[3] = 43：27 更小，写入 tmp[1]，i 后移到 1。', {
        ranges: { L: { l: 0, r: 1, kind: 'cur' }, R: { l: 2, r: 3, kind: 'pivot' } },
        ptr: { i: 1, j: 3 },
        marks: { 0: 'swap', 3: 'cur' },
        tmarks: { 0: 'done', 1: 'done' }
      });

      t[2] = 38;
      snap('比较 a[1] = 38 与 a[3] = 43：38 更小，写入 tmp[2]，i 后移到 2，越过 mid = 1 越界；右段剩下的 43 直接搬入 tmp[3]。', {
        ranges: { L: { l: 0, r: 1, kind: 'cur' }, R: { l: 2, r: 3, kind: 'pivot' } },
        ptr: { j: 3 },
        marks: { 1: 'swap', 3: 'cur' },
        tmarks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }
      });

      a[0] = 3;
      a[1] = 27;
      a[2] = 38;
      a[3] = 43;
      snap('回写 a[0..3]，左半区间变成有序的 [3, 27, 38, 43]。', {
        marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }
      });
      t[0] = '';
      t[1] = '';
      t[2] = '';
      t[3] = '';

      snap('右段 [4, 6] 二分：mid = 5，先合并 [4, 5]：i = 4（a[4] = 9），j = 5（a[5] = 82）。', {
        ranges: { L: { l: 4, r: 4, kind: 'cur' }, R: { l: 5, r: 5, kind: 'pivot' } },
        ptr: { i: 4, j: 5 },
        marks: { 4: 'cur', 5: 'pivot' }
      });

      t[4] = 9;
      t[5] = 82;
      snap('9 < 82，tmp[4] = 9，i 右移到 5 越界；剩下的 82 直接搬进 tmp[5]，回写 a[4..5] 仍是 [9, 82]。', {
        ranges: { L: { l: 4, r: 4, kind: 'cur' }, R: { l: 5, r: 5, kind: 'pivot' } },
        ptr: { i: 4 },
        marks: { 4: 'done', 5: 'done' },
        tmarks: { 4: 'done', 5: 'done' }
      });
      t[4] = '';
      t[5] = '';

      snap('合并 [4, 6]：左段 [9, 82]、右段 [10]，i = 4，j = 6。', {
        ranges: { L: { l: 4, r: 5, kind: 'cur' }, R: { l: 6, r: 6, kind: 'pivot' } },
        ptr: { i: 4, j: 6 },
        marks: { 4: 'cur', 6: 'pivot' }
      });

      t[4] = 9;
      snap('比较 9 与 10：9 更小，写入 tmp[4]，i 后移到 5。', {
        ranges: { L: { l: 4, r: 5, kind: 'cur' }, R: { l: 6, r: 6, kind: 'pivot' } },
        ptr: { i: 5, j: 6 },
        marks: { 4: 'swap', 6: 'cur' },
        tmarks: { 4: 'done' }
      });

      t[5] = 10;
      snap('比较 a[5] = 82 与 a[6] = 10：10 更小，写入 tmp[5]，j 后移到 7 越界。', {
        ranges: { L: { l: 4, r: 5, kind: 'cur' }, R: { l: 6, r: 6, kind: 'pivot' } },
        ptr: { i: 5 },
        marks: { 5: 'cur', 6: 'swap' },
        tmarks: { 4: 'done', 5: 'done' }
      });

      t[6] = 82;
      a[4] = 9;
      a[5] = 10;
      a[6] = 82;
      snap('右段取空，左段剩下的 82 搬入 tmp[6]；回写 a[4..6] = [9, 10, 82]，数组现在是 [3, 27, 38, 43, 9, 10, 82]。', {
        marks: { 4: 'done', 5: 'done', 6: 'done' },
        tmarks: { 4: 'done', 5: 'done', 6: 'done' }
      });
      t[4] = '';
      t[5] = '';
      t[6] = '';

      snap('最后一次合并 [0, 6]：左段 [3, 27, 38, 43] 与右段 [9, 10, 82]，i = 0，j = 4。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 0, j: 4 },
        marks: { 0: 'cur', 4: 'pivot' }
      });

      t[0] = 3;
      snap('比较 a[i] = 3 与 a[j] = 9：3 更小，写入 tmp[0]，i 后移到 1。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 1, j: 4 },
        marks: { 0: 'swap', 4: 'cur' },
        tmarks: { 0: 'done' }
      });

      t[1] = 9;
      snap('比较 a[1] = 27 与 a[4] = 9：9 更小，写入 tmp[1]，j 后移到 5。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 1, j: 5 },
        marks: { 1: 'cur', 4: 'swap' },
        tmarks: { 0: 'done', 1: 'done' }
      });

      t[2] = 10;
      snap('比较 a[1] = 27 与 a[5] = 10：10 更小，写入 tmp[2]，j 后移到 6。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 1, j: 6 },
        marks: { 1: 'cur', 5: 'swap' },
        tmarks: { 0: 'done', 1: 'done', 2: 'done' }
      });

      t[3] = 27;
      snap('比较 a[1] = 27 与 a[6] = 82：27 更小，写入 tmp[3]，i 后移到 2。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 2, j: 6 },
        marks: { 1: 'swap', 6: 'cur' },
        tmarks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }
      });

      t[4] = 38;
      snap('比较 a[2] = 38 与 a[6] = 82：38 更小，写入 tmp[4]，i 后移到 3。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { i: 3, j: 6 },
        marks: { 2: 'swap', 6: 'cur' },
        tmarks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done' }
      });

      t[5] = 43;
      t[6] = 82;
      snap('比较 a[3] = 43 与 a[6] = 82：43 更小，写入 tmp[5]，i 后移到 4 越过 mid = 3 越界；右段剩下的 82 搬入 tmp[6]，tmp = [3, 9, 10, 27, 38, 43, 82]。', {
        ranges: { L: { l: 0, r: 3, kind: 'cur' }, R: { l: 4, r: 6, kind: 'pivot' } },
        ptr: { j: 6 },
        marks: { 3: 'swap', 6: 'cur' },
        tmarks: allDone(7)
      });

      a[0] = 3;
      a[1] = 9;
      a[2] = 10;
      a[3] = 27;
      a[4] = 38;
      a[5] = 43;
      a[6] = 82;
      snap('把 tmp 回写到 a：数组最终有序 [3, 9, 10, 27, 38, 43, 82]，归并排序完成。', {
        marks: allDone(7),
        tmarks: allDone(7)
      });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });

  /* ==================== 1.3 堆排序 ==================== */
  V.register({
    id: 'heap',
    no: '1.3',
    ch: '第 1 章 · 排序与查找',
    title: '堆排序',
    item: 'a1-3',
    desc: '把数组看成完全二叉树（i 的孩子是 2i+1、2i+2），从 n/2-1 倒序下沉建大顶堆，再反复把堆顶换到末尾并缩小堆。',
    legend: [
      { c: '--accent', t: '正在比较 / 交换的结点' },
      { c: '--warn', t: 'largest（孩子中的最大者）' },
      { c: '--ok', t: '已归位（堆外）' }
    ],
    build: function () {
      var a = [4, 9, 6, 8, 3, 1, 5];
      var n = a.length;
      var list = [];

      var nodesOf = function () {
        var nodes = [];
        for (var i = 0; i < n; i++) {
          nodes.push({
            v: a[i],
            left: 2 * i + 1 < n ? 2 * i + 1 : null,
            right: 2 * i + 2 < n ? 2 * i + 2 : null,
            sub: String(i)
          });
        }
        return nodes;
      };

      var snap = function (cap, o) {
        o = o || {};
        push(list, cap, {
          nodes: nodesOf(),
          mark: cp(o.mark),
          done: (o.done || []).slice(),
          note: o.note || ''
        });
      };

      snap('堆是完全二叉树，用数组存时下标 i 的左孩子是 2i+1、右孩子是 2i+2。初始数组 [4, 9, 6, 8, 3, 1, 5]，n = 7。', {
        note: '结点下方数字是它在数组里的下标'
      });

      snap('建堆从最后一个非叶结点 i = n/2 - 1 = 2 开始倒序下沉：结点 6 的孩子是 1 和 5，6 最大，largest = 2，不需要交换。', {
        mark: { 2: 'pivot', 5: 'cur', 6: 'cur' },
        note: 'i = 2：largest = 2（值 6）'
      });

      snap('i = 1：结点 9 的孩子是 8 和 3，9 仍是最大，largest = 1，不交换。', {
        mark: { 1: 'pivot', 3: 'cur', 4: 'cur' },
        note: 'i = 1：largest = 1（值 9）'
      });

      a[0] = 9;
      a[1] = 4;
      snap('i = 0：根 4 与孩子 9、6 比较，largest = 1（值 9），交换 a[0] ↔ a[1]，数组变成 [9, 4, 6, 8, 3, 1, 5]。', {
        mark: { 0: 'swap', 1: 'swap' },
        note: 'largest = 1，交换根与左孩子'
      });

      a[1] = 8;
      a[3] = 4;
      snap('继续下沉被换到下标 1 的 4：它的孩子是 8 和 3，largest = 3（值 8），交换 → [9, 8, 6, 4, 3, 1, 5]；i = 3 已无孩子，大顶堆建成。', {
        mark: { 1: 'swap', 3: 'swap' },
        note: '建堆完成，堆顶 9 是最大值'
      });

      a[0] = 5;
      a[6] = 9;
      snap('把堆顶 9 与末尾 a[6] = 5 交换：9 归位到下标 6，堆大小从 7 缩到 6，之后只在下标 0~5 内操作。', {
        mark: { 0: 'swap', 6: 'swap' },
        done: [6],
        note: '堆大小 = 6（下标 0~5）'
      });

      a[0] = 8;
      a[1] = 4;
      a[3] = 5;
      snap('堆顶变成 5，下沉：5 与孩子 8、6 中较大的 8 交换 → [8, 5, 6, 4, 3, 1]；再与孩子 4、3 中较大的 4 交换 → [8, 4, 6, 5, 3, 1]，堆恢复。', {
        mark: { 0: 'pivot', 1: 'cur' },
        done: [6],
        note: '两次交换后根结点恢复为最大值 8'
      });

      a[0] = 1;
      a[5] = 8;
      snap('堆顶 8 与末尾 a[5] = 1 交换：8 归位到下标 5，堆大小缩到 5。', {
        mark: { 0: 'swap', 5: 'swap' },
        done: [5, 6],
        note: '堆大小 = 5（下标 0~4）'
      });

      a[0] = 6;
      a[2] = 1;
      snap('下沉：1 与孩子 4、6 中较大的 6 交换 → [6, 4, 1, 5, 3]；i = 2 在堆大小 5 内已无孩子，停止。', {
        mark: { 0: 'pivot', 2: 'cur' },
        done: [5, 6],
        note: '堆大小 = 5，堆顶 6'
      });

      a[0] = 3;
      a[4] = 6;
      snap('堆顶 6 与末尾 a[4] = 3 交换：6 归位到下标 4，堆大小缩到 4。', {
        mark: { 0: 'swap', 4: 'swap' },
        done: [4, 5, 6],
        note: '堆大小 = 4（下标 0~3）'
      });

      a[0] = 4;
      a[1] = 3;
      snap('下沉：3 与孩子 4、1 中较大的 4 交换 → [4, 3, 1, 5]；i = 1 的孩子下标 3、4 中 4 已在堆外，停止。', {
        mark: { 0: 'pivot', 1: 'cur' },
        done: [4, 5, 6],
        note: '堆大小 = 4，堆顶 4'
      });

      a[0] = 5;
      a[3] = 4;
      snap('堆顶 4 与末尾 a[3] = 5 交换：4 归位到下标 3，堆大小缩到 3。', {
        mark: { 0: 'swap', 3: 'swap' },
        done: [3, 4, 5, 6],
        note: '堆大小 = 3（下标 0~2）'
      });

      snap('下沉：堆顶 5 与孩子 3、1 比较，5 最大，largest = 0，不交换，堆仍是 [5, 3, 1]。', {
        mark: { 0: 'pivot', 1: 'cur', 2: 'cur' },
        done: [3, 4, 5, 6],
        note: 'largest = 0（值 5）'
      });

      a[0] = 1;
      a[2] = 5;
      snap('堆顶 5 与末尾 a[2] = 1 交换：5 归位到下标 2，堆大小缩到 2。', {
        mark: { 0: 'swap', 2: 'swap' },
        done: [2, 3, 4, 5, 6],
        note: '堆大小 = 2（下标 0~1）'
      });

      a[0] = 3;
      a[1] = 1;
      snap('下沉：1 与唯一的孩子 3 交换，堆恢复为 [3, 1]。', {
        mark: { 0: 'pivot', 1: 'cur' },
        done: [2, 3, 4, 5, 6],
        note: '堆大小 = 2，堆顶 3'
      });

      a[0] = 1;
      a[1] = 3;
      snap('堆顶 3 与末尾 a[1] = 1 交换：3 归位到下标 1，堆大小缩到 1。', {
        mark: { 0: 'swap', 1: 'swap' },
        done: [1, 2, 3, 4, 5, 6],
        note: '堆大小 = 1'
      });

      snap('堆里只剩 a[0] = 1，排序完成，结果 [1, 3, 4, 5, 6, 8, 9]。', {
        done: [0, 1, 2, 3, 4, 5, 6],
        note: '全部归位，堆为空'
      });

      return list;
    },
    draw: function (cur) {
      V.view.tree(cur);
    }
  });

  /* ==================== 1.5 Top-K 小顶堆 ==================== */
  V.register({
    id: 'topk',
    no: '1.5',
    ch: '第 1 章 · 排序与查找',
    title: 'Top-K 小顶堆',
    item: 'a1-5',
    desc: '用大小为 k 的小顶堆保存当前最大的 k 个数：堆未满直接入堆，堆满后只有比堆顶大的元素才替换堆顶并下沉。',
    legend: [
      { c: '--accent', t: '当前遍历元素' },
      { c: '--warn', t: '堆顶（当前第 k 大）' },
      { c: '--ok', t: '已处理元素 / 堆内元素' }
    ],
    build: function () {
      var a = [5, 1, 9, 3, 7, 8, 2, 6];
      var k = 3;
      var h = [];
      var list = [];

      var snap = function (cap, o) {
        o = o || {};
        push(list, cap, {
          arr: a.slice(),
          marks: cp(o.marks),
          ptr: cp(o.ptr),
          ranges: {},
          tmp: { name: '小顶堆（k = 3）', arr: h.slice(), marks: cp(o.hmarks) },
          note: o.note || ''
        });
      };

      var seen = function (upto) {
        var m = {};
        for (var i = 0; i < upto; i++) m[i] = 'done';
        return m;
      };

      snap('任务：在 [' + a.join(', ') + '] 中找第 k = 3 大的元素。维护一个大小为 3 的小顶堆，堆顶就是目前遍历到的第 3 大。', {
        note: '堆为空，开始从左往右扫描数组'
      });

      h.push(5);
      snap('a[0] = 5：堆还没满（大小 < 3），直接入堆 → [5]。', {
        marks: { 0: 'cur' },
        hmarks: { 0: 'pivot' },
        note: '堆大小 1，堆顶 5'
      });

      h.push(1);
      h[0] = 1;
      h[1] = 5;
      snap('a[1] = 1：直接入堆 → [5, 1]；1 < 父结点 5，上浮交换 → [1, 5]，堆顶变成 1。', {
        marks: { 1: 'cur' },
        hmarks: { 0: 'pivot', 1: 'swap' },
        note: '堆大小 2，堆顶 1'
      });

      h.push(9);
      snap('a[2] = 9：入堆 → [1, 5, 9]；9 比父结点 5 大，不用上浮。堆已满，堆顶 1 就是当前的第 3 大。', {
        marks: { 2: 'cur' },
        hmarks: { 0: 'pivot' },
        note: '堆满：堆顶 1 = 当前第 3 大'
      });

      h[0] = 5;
      h[1] = 3;
      h[2] = 9;
      snap('a[3] = 3：3 > 堆顶 1，用它替换堆顶 → [3, 5, 9]；3 比两个孩子都小，与较小的孩子 5 交换 → [5, 3, 9]，堆顶变为 5。', {
        marks: { 3: 'cur' },
        hmarks: { 0: 'pivot', 1: 'swap' },
        note: '堆顶 5 = 当前第 3 大'
      });

      h[0] = 3;
      h[1] = 7;
      h[2] = 9;
      snap('a[4] = 7：7 > 堆顶 5，替换堆顶 → [7, 3, 9]；再与较小的孩子 3 交换 → [3, 7, 9]，堆顶变为 3。', {
        marks: { 4: 'cur' },
        hmarks: { 0: 'pivot', 1: 'swap' },
        note: '堆顶 3 = 当前第 3 大'
      });

      h[0] = 7;
      h[1] = 8;
      h[2] = 9;
      snap('a[5] = 8：8 > 堆顶 3，替换堆顶 → [8, 7, 9]；再与较小的孩子 7 交换 → [7, 8, 9]，堆顶变为 7。', {
        marks: { 5: 'cur' },
        hmarks: { 0: 'pivot', 1: 'swap' },
        note: '堆顶 7 = 当前第 3 大'
      });

      snap('a[6] = 2：2 < 堆顶 7，说明堆里已有 3 个数比它大，2 不可能进 Top-3，直接跳过。', {
        marks: { 6: 'cur' },
        hmarks: { 0: 'pivot' },
        note: '2 < 7，跳过'
      });

      snap('a[7] = 6：6 < 堆顶 7，同样跳过，堆不变。', {
        marks: { 7: 'cur' },
        hmarks: { 0: 'pivot' },
        note: '6 < 7，跳过'
      });

      var mDone = seen(8);
      snap('遍历结束，堆中 [7, 8, 9] 就是最大的 3 个数：堆顶 7 是第 3 大，8 和 9 是前两名。', {
        marks: mDone,
        hmarks: { 0: 'pivot', 1: 'done', 2: 'done' },
        note: 'Top-3 = [7, 8, 9]，第 3 大 = 7'
      });

      return list;
    },
    draw: function (cur) {
      V.view.array(cur);
    }
  });
})();
