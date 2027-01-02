// 轻量 Markdown 渲染核心（无依赖，纯函数）
// 单独成文件：浏览器用 <script> 加载，Node 测试可直接 require
// 支持：fenced 代码块（含流式未闭合块）、H1-H6 标题、无序/有序/任务列表、
//       GFM 表格、引用、分隔线、粗体、斜体、删除线、行内代码、http(s) 链接
// 所有文本先 HTML 转义再套用标记，避免 AI 输出注入 HTML
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.MarkdownCore = api;
    // 兼容既有调用点（output.js / assistant.js / preview.js 直接用裸函数名）
    root.escapeHtml = api.escapeHtml;
    root.inlineMd = api.inlineMd;
    root.renderMarkdown = api.renderMarkdown;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 行内标记：先整体 HTML 转义（防注入），再套用 行内代码 → 链接 → 删除线 → 粗体 → 斜体
  // 行内代码用占位符保护，避免代码里的 ** / * / ~~ 被当成强调标记
  function inlineMd(text) {
    const codes = [];
    let s = escapeHtml(text).replace(/`([^`]+)`/g, (m, c) => {
      const id = '\u0001IC' + codes.length + '\u0001';
      codes.push(c);
      return id;
    });
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" data-ext="1">${t}</a>`);
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/\u0001IC(\d+)\u0001/g, (m, i) => '<code>' + codes[Number(i)] + '</code>');
    return s;
  }

  function renderCodeBlock(b) {
    const cls = b.streaming ? 'md-codeblock md-codeblock-streaming' : 'md-codeblock';
    return (
      `<div class="${cls}">` +
      '<div class="md-codeblock-head"><span class="md-codeblock-lang">' + escapeHtml(b.lang || 'code') +
      '</span><button type="button" class="md-copy">复制</button></div>' +
      '<pre><code>' + escapeHtml(b.code) + '</code></pre>' +
      '</div>'
    );
  }

  function splitTableRow(line) {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return trimmed.split('|').map((cell) => cell.trim());
  }

  function isTableDelimiter(line) {
    const trimmed = line.trim();
    if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
    const cells = splitTableRow(trimmed);
    return cells.length >= 1 && cells.every((c) => /^:?-{3,}:?$/.test(c));
  }

  function parseTableAligns(line) {
    return splitTableRow(line).map((c) => {
      const left = c.startsWith(':');
      const right = c.endsWith(':');
      if (left && right) return 'center';
      if (right) return 'right';
      return 'left';
    });
  }

  // 渲染完整 markdown 文本为 HTML 字符串
  function renderMarkdown(text) {
    const source = String(text || '').replace(/\r\n/g, '\n');
    if (!source) return '';
    const codeBlocks = [];
    // 1) 提取行首开始的完整 fenced 代码块，内容原样保留（渲染时转义）
    let withoutCode = source.replace(/^```([a-zA-Z0-9_+-]*)[ \t]*\n?([\s\S]*?)^```[ \t]*$/gm, (m, lang, code) => {
      const id = '\u0000CB' + codeBlocks.length + '\u0000';
      codeBlocks.push({ lang: lang || '', code: code.replace(/\n$/, ''), streaming: false });
      return id;
    });
    // 兼容单行或非行首闭合的完整代码块（例如 ```code``` 或末尾 ```）
    withoutCode = withoutCode.replace(/^```([a-zA-Z0-9_+-]*)[ \t]*\n?([\s\S]*?)```/gm, (m, lang, code) => {
      const id = '\u0000CB' + codeBlocks.length + '\u0000';
      codeBlocks.push({ lang: lang || '', code: code.replace(/\n$/, ''), streaming: false });
      return id;
    });
    // 兼容流式输出时尚未闭合的末尾代码块，避免渲染成纯文本后再突然跳动
    withoutCode = withoutCode.replace(/^```([a-zA-Z0-9_+-]*)[ \t]*\n([\s\S]*)$/m, (m, lang, code) => {
      const id = '\u0000CB' + codeBlocks.length + '\u0000';
      codeBlocks.push({ lang: lang || '', code: code.replace(/\n$/, ''), streaming: true });
      return id;
    });

    // 2) 逐行解析块级结构
    const lines = withoutCode.split('\n');
    const html = [];
    let listType = null; // 'ul' | 'ol' | null
    let quoteLines = [];

    const closeList = () => {
      if (listType) { html.push(`</${listType}>`); listType = null; }
    };
    const closeQuote = () => {
      if (quoteLines.length) {
        html.push('<blockquote>' + quoteLines.map(inlineMd).join('<br>') + '</blockquote>');
        quoteLines = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const cbMatch = line.match(/^\u0000CB(\d+)\u0000$/);
      if (cbMatch) {
        closeList();
        closeQuote();
        html.push(renderCodeBlock(codeBlocks[Number(cbMatch[1])]));
        continue;
      }
      if (/^\s*$/.test(line)) {
        closeList();
        closeQuote();
        continue;
      }
      // 引用（合并连续多行）
      if (/^>\s?/.test(line)) {
        closeList();
        quoteLines.push(line.replace(/^>\s?/, ''));
        continue;
      }
      closeQuote();

      // GFM 表格（当前行含 | 且下一行是合法分隔行）
      if (line.includes('|') && i + 1 < lines.length && isTableDelimiter(lines[i + 1])) {
        closeList();
        const headers = splitTableRow(line);
        const aligns = parseTableAligns(lines[i + 1]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i]) && !/^\u0000CB\d+\u0000$/.test(lines[i])) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        i -= 1;
        const ths = headers.map((h, idx) => {
          const align = aligns[idx] && aligns[idx] !== 'left' ? ` style="text-align:${aligns[idx]}"` : '';
          return `<th${align}>${inlineMd(h)}</th>`;
        }).join('');
        const trs = rows.map((row) => {
          const tds = headers.map((_, idx) => {
            const align = aligns[idx] && aligns[idx] !== 'left' ? ` style="text-align:${aligns[idx]}"` : '';
            return `<td${align}>${inlineMd(row[idx] ?? '')}</td>`;
          }).join('');
          return `<tr>${tds}</tr>`;
        }).join('');
        html.push(`<div class="md-table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
        continue;
      }

      // 标题 H1-H6
      if (/^#{1,6}\s+/.test(line)) {
        closeList();
        const level = line.match(/^(#{1,6})\s+/)[1].length;
        html.push(`<h${level}>` + inlineMd(line.replace(/^#{1,6}\s+/, '')) + `</h${level}>`);
        continue;
      }

      // 任务列表（- [x] / - [ ]）
      const taskMatch = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        if (listType !== 'ul') { closeList(); html.push('<ul>'); listType = 'ul'; }
        const checked = taskMatch[1].toLowerCase() === 'x' ? ' checked' : '';
        html.push(`<li class="md-task"><input type="checkbox" disabled${checked}><span>${inlineMd(taskMatch[2])}</span></li>`);
        continue;
      }

      // 无序列表
      if (/^\s*[-*]\s+/.test(line)) {
        if (listType !== 'ul') { closeList(); html.push('<ul>'); listType = 'ul'; }
        html.push('<li>' + inlineMd(line.replace(/^\s*[-*]\s+/, '')) + '</li>');
        continue;
      }

      // 有序列表
      if (/^\s*\d+[.、]\s+/.test(line)) {
        if (listType !== 'ol') { closeList(); html.push('<ol>'); listType = 'ol'; }
        html.push('<li>' + inlineMd(line.replace(/^\s*\d+[.、]\s+/, '')) + '</li>');
        continue;
      }

      // 分隔线
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        closeList();
        html.push('<hr>');
        continue;
      }

      closeList();
      html.push('<p>' + inlineMd(line) + '</p>');
    }
    closeList();
    closeQuote();
    return html.join('\n');
  }

  return { escapeHtml, inlineMd, renderMarkdown };
});
