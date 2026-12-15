/* 算法学习手册 · 交互版
 * 数据全部来自 js/data.js（window.ALGO_DATA），运行时不读取任何 Markdown 文件。
 */
(function () {
  'use strict';

  var D = window.ALGO_DATA;
  if (!D) {
    document.getElementById('content').innerHTML = '<p style="padding:24px">数据加载失败：请确认 js/data.js 存在。</p>';
    return;
  }

  /* ===== 常量与状态 ===== */
  var PKEY = 'algo-manual-progress';
  var TKEY = 'algo-manual-theme';
  var LKEY = 'algo-manual-lang';

  var content = document.getElementById('content');
  var nav = document.getElementById('nav');
  var crumb = document.getElementById('crumb');
  var search = document.getElementById('search');
  var pcNum = document.getElementById('pc-num');
  var pcBar = document.getElementById('pc-bar');
  var main = document.getElementById('main');
  var sidebar = document.getElementById('sidebar');
  var scrim = document.getElementById('scrim');

  var done = new Set(loadJSON(PKEY, []));
  var curLang = safeGet(LKEY) || 'javascript';
  var collapsed = {};          // 章节折叠状态（会话内）
  var searching = false;
  var activeTag = 'all';       // 目录标签筛选：all / 二叉树

  /* ===== 索引 ===== */
  var ITEM_MAP = {};
  var CH_MAP = {};
  var SEQUENCE = [];
  var ANCHOR_MAP = {};
  var ORDER = [];

  D.chapters.forEach(function (c) {
    CH_MAP[c.id] = c;
    c.items.forEach(function (it) {
      ITEM_MAP[it.id] = it;
      ANCHOR_MAP[it.no + '-' + slugify(it.title)] = it.id;
    });
  });

  // 全书按难度排序的阅读顺序（编号 1～40），兼容没有 sequence 的旧数据
  ORDER = (D.sequence || []).map(function (id) { return ITEM_MAP[id]; }).filter(Boolean);
  if (ORDER.length !== Object.keys(ITEM_MAP).length) {
    ORDER = [];
    D.chapters.forEach(function (c) {
      c.items.forEach(function (it) { ORDER.push(it); });
    });
  }
  ORDER.sort(function (a, b) { return Number(a.no) - Number(b.no); });
  ORDER.forEach(function (it) {
    SEQUENCE.push({
      route: '#/' + it.id,
      label: it.no + ' ' + it.title,
      type: 'item',
      data: it
    });
  });

  var PAGE_MAP = {};
  D.pages.forEach(function (p) {
    PAGE_MAP[p.id] = p;
    SEQUENCE.push({
      route: '#/' + p.id,
      label: pageTitle(p),
      type: 'page',
      data: p
    });
  });

  // 搜索用文本
  Object.keys(ITEM_MAP).forEach(function (id) {
    var it = ITEM_MAP[id];
    var ch = CH_MAP[it.chapter];
    it._s = (
      it.no + ' ' + it.title + ' ' + (ch ? ch.title : '') + ' ' +
      stripMd(it.principle) + ' ' + stripMd(it.problems) + ' ' + stripMd(it.pitfalls)
    ).toLowerCase();
  });

  /* ===== 工具函数 ===== */
  function safeGet(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }

  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) { /* 忽略隐私模式等异常 */ }
  }

  function loadJSON(k, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(k) || 'null');
      return Array.isArray(v) ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripMd(s) {
    return String(s || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\*\*([^*]*)\*\*/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#>*|-]/g, ' ')
      .replace(/\s+/g, ' ');
  }

  function pageTitle(p) {
    return p.num <= 8 ? '第 ' + p.num + ' 章 ' + p.title : p.title;
  }

  function isCJK(ch) {
    return /[\u3000-\u303f\u4e00-\u9fa5\uff00-\uffef]/.test(ch);
  }

  // 与文档锚点保持一致：小写、去掉括号、空格转连字符
  function slugify(s) {
    return String(s)
      .toLowerCase()
      .replace(/[（(]([^）)]*)[）)]/g, '$1')
      .replace(/[\s·]+/g, '-')
      .replace(/[^0-9a-z\u4e00-\u9fa5-]/g, '');
  }

  /* ===== 行内 Markdown ===== */
  function inlineMd(text) {
    var codes = [];
    var out = esc(text);

    // 行内代码先占位，避免后续规则污染
    out = out.replace(/`([^`]+)`/g, function (m, c) {
      codes.push(c);
      return '\u0000' + (codes.length - 1) + '\u0000';
    });

    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, txt, href) {
      var h = resolveHref(href);
      var ext = /^https?:/i.test(h);
      return '<a href="' + esc(h) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + txt + '</a>';
    });

    out = out.replace(/\u0000(\d+)\u0000/g, function (m, i) {
      return '<code>' + codes[+i] + '</code>';
    });

    return out;
  }

  // 把文档里的锚点映射到站内路由
  function resolveHref(href) {
    if (href.charAt(0) !== '#') return href;
    if (href.indexOf('#/') === 0) return href;
    if (href.indexOf('附录') >= 0) return '#/appendix';

    var anchor = href.slice(1);
    if (ANCHOR_MAP[anchor]) return '#/' + ANCHOR_MAP[anchor];

    var m = href.match(/^#第-(\d+)-章/);
    if (m) {
      var ch = D.chapters.filter(function (c) { return String(c.num) === m[1]; })[0];
      return ch ? '#/' + ch.items[0].id : '#/';
    }

    return href;
  }

  /* ===== 块级 Markdown ===== */
  function isTableSep(line) {
    return /^\s*\|?\s*:?-{2,}/.test(line) && line.indexOf('|') >= 0;
  }

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
    return s.split('|').map(function (x) { return x.trim(); });
  }

  function joinPara(lines) {
    var s = lines[0];
    for (var k = 1; k < lines.length; k++) {
      var a = s.charAt(s.length - 1);
      var b = lines[k].charAt(0);
      s += (isCJK(a) || isCJK(b)) ? '' : ' ';
      s += lines[k];
    }
    return s;
  }

  function renderMd(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      // 围栏代码
      if (/^```/.test(line)) {
        var lang = line.slice(3).trim();
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push('<pre class="code">' + renderCode(buf.join('\n'), lang || 'text') + '</pre>');
        continue;
      }

      // 标题
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var lv = Math.min(Math.max(h[1].length, 2), 6);
        out.push('<h' + lv + '>' + inlineMd(h[2]) + '</h' + lv + '>');
        i++;
        continue;
      }

      // 分隔线
      if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }

      // 表格
      if (line.trim().charAt(0) === '|' && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var head = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim().charAt(0) === '|') {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var t = '<table><thead><tr>';
        head.forEach(function (c) { t += '<th>' + inlineMd(c) + '</th>'; });
        t += '</tr></thead><tbody>';
        rows.forEach(function (r) {
          t += '<tr>';
          for (var k = 0; k < head.length; k++) t += '<td>' + inlineMd(r[k] || '') + '</td>';
          t += '</tr>';
        });
        t += '</tbody></table>';
        out.push(t);
        continue;
      }

      // 引用
      if (/^\s*>\s?/.test(line)) {
        var quote = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + renderMd(quote.join('\n')) + '</blockquote>');
        continue;
      }

      // 无序列表
      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = '<ul>';
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          var item = [lines[i].replace(/^\s*[-*+]\s+/, '')];
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i])) {
            item.push(lines[i].trim());
            i++;
          }
          ul += '<li>' + inlineMd(joinPara(item)) + '</li>';
        }
        ul += '</ul>';
        out.push(ul);
        continue;
      }

      // 有序列表
      if (/^\s*\d+\.\s+/.test(line)) {
        var ol = '<ol>';
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          var it2 = [lines[i].replace(/^\s*\d+\.\s+/, '')];
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) {
            it2.push(lines[i].trim());
            i++;
          }
          ol += '<li>' + inlineMd(joinPara(it2)) + '</li>';
        }
        ol += '</ol>';
        out.push(ol);
        continue;
      }

      // 普通段落
      var para = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^```/.test(lines[i]) &&
        !/^(#{1,6})\s+/.test(lines[i]) &&
        !/^\s*(---+|\*\*\*+)\s*$/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !(lines[i].trim().charAt(0) === '|' && i + 1 < lines.length && isTableSep(lines[i + 1]))
      ) {
        para.push(lines[i]);
        i++;
      }
      if (para.length) out.push('<p>' + inlineMd(joinPara(para)) + '</p>');
      else i++; // 兜底，避免死循环
    }

    return out.join('\n');
  }

  /* ===== 代码高亮 ===== */
  var KW = {
    javascript: toSet('const let var function return if else for while do break continue class new this of in typeof instanceof switch case default try catch finally throw await async yield delete void extends super static get set true false null undefined'),
    python: toSet('def class return if elif else for while break continue import from as with try except finally raise lambda yield in not and or is None True False global nonlocal pass assert del async await')
  };

  function toSet(s) {
    var o = {};
    s.split(' ').forEach(function (w) { o[w] = 1; });
    return o;
  }

  function hlLine(line, lang) {
    var py = lang === 'python';
    var kws = KW[py ? 'python' : 'javascript'];
    var out = '';
    var i = 0;
    var n = line.length;

    while (i < n) {
      var c = line.charAt(i);

      // 注释
      if ((py && c === '#') || (!py && c === '/' && line.charAt(i + 1) === '/')) {
        out += '<span class="tok-c">' + esc(line.slice(i)) + '</span>';
        break;
      }

      // 字符串
      if (c === '"' || c === "'" || (!py && c === '`')) {
        var q = c;
        var j = i + 1;
        while (j < n) {
          if (line.charAt(j) === '\\') { j += 2; continue; }
          if (line.charAt(j) === q) { j++; break; }
          j++;
        }
        out += '<span class="tok-s">' + esc(line.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      // 数字
      if (/[0-9]/.test(c)) {
        var k = i + 1;
        while (k < n && /[0-9a-fA-FxXoObBeE._]/.test(line.charAt(k))) k++;
        out += '<span class="tok-n">' + esc(line.slice(i, k)) + '</span>';
        i = k;
        continue;
      }

      // 标识符 / 关键字
      if (/[A-Za-z_$]/.test(c)) {
        var m = i + 1;
        while (m < n && /[A-Za-z0-9_$]/.test(line.charAt(m))) m++;
        var w = line.slice(i, m);
        out += kws[w] ? '<span class="tok-k">' + esc(w) + '</span>' : esc(w);
        i = m;
        continue;
      }

      out += esc(c);
      i++;
    }

    return out;
  }

  function renderCode(code, lang) {
    return String(code).split('\n').map(function (line, idx) {
      var body = (lang === 'javascript' || lang === 'python') ? hlLine(line, lang) : esc(line);
      return '<div class="cl"><span class="ln">' + (idx + 1) + '</span><span class="lc">' + body + '</span></div>';
    }).join('');
  }

  /* ===== 导航 ===== */
  function navItemHtml(it) {
    var c = CH_MAP[it.chapter];
    var tags = (it.tags || []).join(' ');
    return '<a class="nav-item" href="#/' + it.id + '" data-route="#/' + it.id + '" data-id="' + it.id + '" data-tags="' + esc(tags) + '">' +
      '<span class="no">' + it.no + '</span>' +
      '<span class="tt-wrap"><span class="tt">' + esc(it.title) + '</span>' +
      '<span class="meta"><span class="ch">' + esc(c ? c.title : '') + '</span>' +
      ((it.tags || []).length ? '<span class="mark">' + esc(it.tags[0]) + '</span>' : '') +
      '</span></span>' +
      '<span class="lv lv' + it.difficulty + '">' + esc(it.level) + '</span>' +
      '<span class="dot"></span></a>';
  }

  function buildNav() {
    var html = '<a class="nav-item" href="#/" data-route="#/">' +
      '<span class="no">◆</span><span class="tt">概览</span></a>';

    var LEVELS = [
      { d: 1, name: '入门' },
      { d: 2, name: '进阶' },
      { d: 3, name: '困难' }
    ];

    LEVELS.forEach(function (lv) {
      var list = ORDER.filter(function (it) {
        var tagged = activeTag === 'all' || (it.tags || []).indexOf(activeTag) >= 0;
        var special = CH_MAP[it.chapter] && CH_MAP[it.chapter].special;
        return it.difficulty === lv.d && tagged && !special;
      });
      if (!list.length) return;
      html += '<div class="nav-group" data-ch="L' + lv.d + '">' +
        '<div class="nav-group-title" data-ch="L' + lv.d + '">' +
        '<span class="num">' + list.length + '</span><span>' + lv.name + '</span></div>' +
        '<div class="nav-items">' + list.map(navItemHtml).join('') + '</div></div>';
    });

    // 独立专题分组（如二叉树专题），不参与难度分组
    D.chapters.filter(function (c) { return c.special; }).forEach(function (c) {
      var list = c.items.filter(function (it) {
        return activeTag === 'all' || (it.tags || []).indexOf(activeTag) >= 0;
      });
      if (!list.length) return;
      html += '<div class="nav-group" data-ch="' + c.id + '">' +
        '<div class="nav-group-title" data-ch="' + c.id + '">' +
        '<span class="num">专</span><span>' + esc(c.title) + '</span></div>' +
        '<div class="nav-items">' + list.map(navItemHtml).join('') + '</div></div>';
    });

    html += '<div class="nav-group" data-ch="pages">' +
      '<div class="nav-group-title"><span class="num">路</span><span>路线与速查</span></div>' +
      '<div class="nav-items">' +
      D.pages.map(function (p) {
        return '<a class="nav-item" href="#/' + p.id + '" data-route="#/' + p.id + '">' +
          '<span class="no">' + (p.id === 'ch8' ? '路' : '附') + '</span>' +
          '<span class="tt">' + esc(p.title) + '</span><span class="dot"></span></a>';
      }).join('') +
      '</div></div>';

    nav.innerHTML = html;

    nav.querySelectorAll('.nav-group-title').forEach(function (t) {
      t.addEventListener('click', function () {
        if (searching) return;
        var g = t.parentNode;
        var id = g.getAttribute('data-ch');
        collapsed[id] = !collapsed[id];
        g.classList.toggle('collapsed', !!collapsed[id]);
      });
    });

    nav.querySelectorAll('.nav-item').forEach(function (a) {
      a.addEventListener('click', closeSidebar);
    });

    updateProgress();
  }

  // 目录标签筛选（全部 / 二叉树）
  function bindTagFilter() {
    var box = document.getElementById('tag-filter');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('.tag-btn');
      if (!btn) return;
      activeTag = btn.getAttribute('data-tag') || 'all';
      box.querySelectorAll('.tag-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      collapsed = {};
      buildNav();
      markActive(location.hash || '#/');
    });
  }

  function markActive(route) {
    nav.querySelectorAll('.nav-item').forEach(function (a) {
      var on = a.getAttribute('data-route') === route;
      a.classList.toggle('active', on);
      if (on && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
    });
  }

  function updateProgress() {
    var total = D.meta.total;
    var n = 0;
    done.forEach(function (id) { if (ITEM_MAP[id]) n++; });

    pcNum.textContent = n + ' / ' + total;
    pcBar.style.width = (total ? (n / total * 100) : 0) + '%';

    Object.keys(ITEM_MAP).forEach(function (id) {
      var a = nav.querySelector('.nav-item[data-id="' + id + '"]');
      if (a) a.classList.toggle('done', done.has(id));
    });
  }

  /* ===== 搜索 ===== */
  function applySearch(q) {
    q = q.trim().toLowerCase();
    searching = q.length > 0;

    nav.querySelectorAll('.nav-group').forEach(function (g) {
      var visible = 0;
      g.querySelectorAll('.nav-item[data-id]').forEach(function (a) {
        var it = ITEM_MAP[a.getAttribute('data-id')];
        var hit = !searching || (it && it._s.indexOf(q) >= 0);
        a.style.display = hit ? '' : 'none';
        if (hit) visible++;
      });
      if (searching) {
        g.classList.remove('collapsed');
        g.style.display = visible ? '' : 'none';
      } else {
        g.style.display = '';
        g.classList.toggle('collapsed', !!collapsed[g.getAttribute('data-ch')]);
      }
    });

    if (searching) {
      var home = nav.querySelector('.nav-item[data-route="#/"]');
      if (home) home.style.display = 'none';
    } else {
      var h2 = nav.querySelector('.nav-item[data-route="#/"]');
      if (h2) h2.style.display = '';
    }
  }

  /* ===== 页面渲染 ===== */
  function renderHome() {
    var chaptersHtml = D.chapters.map(function (c) {
      var desc = c.desc ? stripMd(c.desc) : c.items.map(function (it) { return it.title; }).join('、');
      return '<a class="chapter-card" href="#/' + c.items[0].id + '">' +
        '<div class="cc-top"><span class="cc-num">第 ' + c.num + ' 章</span>' +
        '<span class="cc-count">' + c.items.length + ' 个算法</span></div>' +
        '<h3>' + esc(c.title) + '</h3><p>' + esc(desc) + '</p></a>';
    }).join('');

    var pagesHtml = D.pages.map(function (p) {
      var desc = p.id === 'ch8'
        ? '三阶段学习路线、按题型索引表与刷题方法。'
        : '所有算法的时间 / 空间复杂度与关键前提，一页速查。';
      return '<a class="chapter-card" href="#/' + p.id + '">' +
        '<div class="cc-top"><span class="cc-num">' + (p.id === 'ch8' ? '学习路线' : '附录') + '</span>' +
        '<span class="cc-count">' + (p.id === 'ch8' ? '路线 + 索引' : '速查表') + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3><p>' + esc(desc) + '</p></a>';
    }).join('');

    content.innerHTML =
      '<div class="hero">' +
      '<h1>' + esc(D.meta.title) + '</h1>' +
      '<p>' + D.meta.total + ' 个常用算法的原理、实现与常见题型，全部代码提供 ' +
      '<strong>JavaScript</strong> 与 <strong>Python</strong> 两套实现，可离线浏览。</p>' +
      '</div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + D.meta.total + '</b><span>算法条目</span></div>' +
      '<div class="stat"><b>' + D.meta.chapters + '</b><span>章节</span></div>' +
      '<div class="stat"><b>' + D.meta.codes + '</b><span>代码片段</span></div>' +
      '</div>' +
      '<div class="section-title"><h2>按章节浏览</h2><span>点击卡片进入该章第一个算法</span></div>' +
      '<div class="chapter-grid">' + chaptersHtml + '</div>' +
      '<div class="section-title"><h2>学习路线</h2><span>先打基础，再练思维，最后按需查阅</span></div>' +
      '<div class="chapter-grid">' + pagesHtml + '</div>';

    crumb.textContent = '概览';
    markActive('#/');
    main.scrollTop = 0;
  }

  function renderItem(it) {
    stopViz();
    var ch = CH_MAP[it.chapter] || { num: '', title: '' };
    var impls = it.impls || [];
    var langs = [];
    if (impls.some(function (x) { return x.lang === 'javascript'; })) langs.push('javascript');
    if (impls.some(function (x) { return x.lang === 'python'; })) langs.push('python');
    if (!langs.length) langs.push('javascript');

    var lang = langs.indexOf(curLang) >= 0 ? curLang : langs[0];

    var tabs = langs.map(function (l) {
      return '<button class="tab' + (l === lang ? ' active' : '') + '" data-lang="' + l + '">' +
        (l === 'javascript' ? 'JavaScript' : 'Python') + '</button>';
    }).join('');

    var isDone = done.has(it.id);
    var prev = SEQUENCE[findSeq('#/' + it.id) - 1];
    var next = SEQUENCE[findSeq('#/' + it.id) + 1];
    var demo = demoOf(it.id);

    content.innerHTML =
      '<div class="page-head">' +
      '<div class="tags">' +
      '<span class="tag">第 ' + ch.num + ' 章 · ' + esc(ch.title) + '</span>' +
      '<span class="tag ghost">No. ' + it.no + '</span>' +
      '<span class="tag lv lv' + it.difficulty + '">' + esc(it.level) + '</span>' +
      ((it.tags || []).indexOf('二叉树') >= 0 ? '<span class="tag mark">二叉树</span>' : '') +
      '</div>' +
      '<h1>' + esc(it.title) + '</h1>' +
      '<div class="sub">' + esc(ch.title) + ' · JavaScript / Python 双语言实现</div>' +
      '<div class="head-actions">' +
      '<button class="btn' + (isDone ? ' ok' : '') + '" id="done-btn" aria-pressed="' + isDone + '">' +
      (isDone ? '✓ 已掌握' : '标记为已掌握') + '</button>' +
      '</div>' +
      '</div>' +
      '<div class="card"><h2>原理</h2><div class="prose">' + renderMd(it.principle) + '</div></div>' +
      '<div class="card wb-card">' +
      '<div class="wb-head">' +
      '<div class="wb-switch" id="wb-switch">' +
      '<button class="wb-btn active" data-pane="code" aria-selected="true">代码实现</button>' +
      (demo ? '<button class="wb-btn" data-pane="viz" aria-selected="false">动画演示</button>' : '') +
      '</div>' +
      '<div class="wb-tools" id="wb-tools">' +
      '<div class="tabs">' + tabs + '</div>' +
      '<button class="copy-btn" id="copy-btn">复制</button>' +
      '</div>' +
      '</div>' +
      '<div class="wb-body">' +
      '<div class="wb-pane is-active" id="pane-code">' +
      '<pre class="code" id="code-area">' + renderCode(codeOf(it, lang), lang) + '</pre>' +
      '</div>' +
      (demo
        ? '<div class="wb-pane" id="pane-viz">' +
          '<p class="viz-lead">' + esc(demo.desc) + '</p>' +
          '<div id="viz-mount"></div>' +
          '<p class="viz-hint">空格 播放 / 暂停，← → 单步；拖动进度条可跳到任意一步。' +
          '<a href="visual.html#' + demo.id + '">在新页面打开 →</a></p>' +
          '</div>'
        : '') +
      '</div>' +
      '</div>' +
      '<div class="card"><h2>常见题型</h2><div class="prose">' + renderMd(it.problems) + '</div></div>' +
      '<div class="card pitfalls"><h2>复杂度与易错点</h2><div class="prose">' + renderMd(it.pitfalls) + '</div></div>' +
      pagerHtml(prev, next);

    crumb.textContent = '第 ' + ch.num + ' 章 ' + ch.title + ' / ' + it.no + ' ' + it.title;
    markActive('#/' + it.id);

    var codeArea = document.getElementById('code-area');
    var copyBtn = document.getElementById('copy-btn');

    content.querySelectorAll('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = btn.getAttribute('data-lang');
        curLang = l;
        safeSet(LKEY, l);
        content.querySelectorAll('.tab').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        codeArea.innerHTML = renderCode(codeOf(it, l), l);
      });
    });

    copyBtn.addEventListener('click', function () {
      copyText(codeOf(it, lang), copyBtn);
    });

    // 代码 / 动画 面板切换（两栏同高，靠 CSS 固定高度，切换不改变卡片尺寸）
    var wbBtns = content.querySelectorAll('.wb-btn');
    var wbTools = document.getElementById('wb-tools');
    wbBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pane = btn.getAttribute('data-pane');
        wbBtns.forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', String(b === btn));
        });
        content.querySelectorAll('.wb-pane').forEach(function (p) {
          p.classList.toggle('is-active', p.id === 'pane-' + pane);
        });
        // 语言切换与复制只对代码面板有意义
        if (wbTools) wbTools.style.visibility = pane === 'code' ? '' : 'hidden';

        if (pane === 'viz') {
          // 动画容器在隐藏状态下量不到尺寸，显示后重新测量画布
          if (window.ALGO_VIZ && window.ALGO_VIZ.resize) window.ALGO_VIZ.resize();
        } else if (window.ALGO_VIZ && window.ALGO_VIZ.pause) {
          window.ALGO_VIZ.pause();
        }
      });
    });

    // 挂载动画播放器（原理 → 实现 → 动画 的第三块）
    if (demo && window.ALGO_VIZ) {
      window.ALGO_VIZ.mount(document.getElementById('viz-mount'), demo.id);
    }

    var doneBtn = document.getElementById('done-btn');
    doneBtn.addEventListener('click', function () {
      if (done.has(it.id)) done.delete(it.id);
      else done.add(it.id);
      safeSet(PKEY, JSON.stringify(Array.from(done)));
      var on = done.has(it.id);
      doneBtn.classList.toggle('ok', on);
      doneBtn.textContent = on ? '✓ 已掌握' : '标记为已掌握';
      doneBtn.setAttribute('aria-pressed', String(on));
      updateProgress();
    });

    main.scrollTop = 0;
  }

  function codeOf(it, lang) {
    var parts = (it.impls || []).filter(function (x) { return x.lang === lang; })
      .map(function (x) { return x.code; });
    return parts.join('\n\n');
  }

  // 按条目 id 找到对应的动画演示
  function demoOf(itemId) {
    var V = window.ALGO_VIZ;
    if (!V || !V.demos) return null;
    return V.demos.filter(function (d) { return d.item === itemId; })[0] || null;
  }

  // 切页前先停掉上一个动画，避免定时器残留
  function stopViz() {
    if (window.ALGO_VIZ && window.ALGO_VIZ.unmount) window.ALGO_VIZ.unmount();
  }

  function renderPage(p) {
    stopViz();
    var idx = findSeq('#/' + p.id);
    var prev = SEQUENCE[idx - 1];
    var next = SEQUENCE[idx + 1];
    var title = pageTitle(p);

    content.innerHTML =
      '<div class="page-head">' +
      '<div class="tags"><span class="tag">' + (p.id === 'ch8' ? '学习路线' : '附录') + '</span></div>' +
      '<h1>' + esc(title) + '</h1>' +
      '</div>' +
      '<div class="card"><div class="prose">' + renderMd(p.md) + '</div></div>' +
      pagerHtml(prev, next);

    crumb.textContent = title;
    markActive('#/' + p.id);
    main.scrollTop = 0;
  }

  function pagerHtml(prev, next) {
    var html = '<div class="pager">';
    html += prev
      ? '<a class="prev" href="' + prev.route + '"><span class="dir">← 上一节</span>' + esc(prev.label) + '</a>'
      : '<a class="prev" href="#/"><span class="dir">← 返回</span>概览</a>';
    html += next
      ? '<a class="next" href="' + next.route + '"><span class="dir">下一节 →</span>' + esc(next.label) + '</a>'
      : '<a class="next" href="#/"><span class="dir">返回 →</span>概览</a>';
    html += '</div>';
    return html;
  }

  function findSeq(route) {
    for (var i = 0; i < SEQUENCE.length; i++) {
      if (SEQUENCE[i].route === route) return i;
    }
    return -1;
  }

  /* ===== 复制 ===== */
  function copyText(text, btn) {
    function ok() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '已复制';
      btn.classList.add('copied');
      setTimeout(function () {
        btn.textContent = old;
        btn.classList.remove('copied');
      }, 1400);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { fallback(); });
    } else {
      fallback();
    }

    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { /* 忽略 */ }
      document.body.removeChild(ta);
    }
  }

  /* ===== 路由 ===== */
  function onHash() {
    var raw = location.hash.replace(/^#\/?/, '');
    try { raw = decodeURIComponent(raw); } catch (e) { /* 忽略非法转义 */ }

    closeSidebar();

    if (!raw) { renderHome(); return; }

    // 章节快捷入口 #/c2 → 该章第一个算法
    var cm = raw.match(/^c(\d+)$/);
    if (cm) {
      var c = D.chapters.filter(function (x) { return String(x.num) === cm[1]; })[0];
      if (c) { location.replace('#/' + c.items[0].id); return; }
    }

    if (ITEM_MAP[raw]) { renderItem(ITEM_MAP[raw]); return; }
    if (PAGE_MAP[raw]) { renderPage(PAGE_MAP[raw]); return; }

    renderHome();
  }

  /* ===== 主题 / 侧栏 ===== */
  function initTheme() {
    var t = safeGet(TKEY) || document.documentElement.getAttribute('data-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', t);

    document.getElementById('theme-btn').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      safeSet(TKEY, next);
      // 动画画布用的是 CSS 变量取色，换主题后需要重新取色重绘
      if (window.ALGO_VIZ && window.ALGO_VIZ.refresh) window.ALGO_VIZ.refresh();
    });
  }

  function openSidebar() {
    sidebar.classList.add('open');
    scrim.classList.add('show');
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    scrim.classList.remove('show');
  }

  /* ===== 启动 ===== */
  function init() {
    initTheme();
    buildNav();
    onHash();

    window.addEventListener('hashchange', onHash);

    search.addEventListener('input', function () { applySearch(search.value); });
    bindTagFilter();

    document.getElementById('menu-btn').addEventListener('click', openSidebar);
    scrim.addEventListener('click', closeSidebar);

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        search.focus();
      } else if (e.key === 'Escape') {
        if (document.activeElement === search) {
          search.value = '';
          applySearch('');
          search.blur();
        }
        closeSidebar();
      }
    });

    // 内容区站内链接直接走 hash，无需额外处理
  }

  init();
})();
