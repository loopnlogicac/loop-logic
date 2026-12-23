// Turns an "Ask AI" answer into plain display blocks. Models sometimes write light Markdown,
// simple LaTeX and the ids of the passages they used ("[lib-ds-stack]"); learners should see
// formatted text instead. The sources are already listed under the answer, so the ids are dropped.
// Pure functions with no DOM and no HTML strings: ask.js builds the elements with textContent.

const ID = /^(?:lib-[\w-]+|(?:tutorial|material):\S+|https?:\/\/\S+)$/;

/** Removes "[id]" and "[id, id]" markers. Ordinary brackets such as a[i] or [1, 2] stay. */
export function stripCitations(text, sourceIds = []) {
  const known = new Set(sourceIds);
  return text.replace(/[ \t]*\[([^[\]\n]{1,600})\]/g, (all, inner) => {
    const parts = inner.split(/[,;]\s*/).map((p) => p.trim()).filter(Boolean);
    return parts.length && parts.every((p) => known.has(p) || ID.test(p)) ? '' : all;
  });
}

const SYMBOLS = {
  times: '×', cdot: '·', div: '÷', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈',
  sum: 'Σ', sqrt: '√', infty: '∞', to: '→', rightarrow: '→', in: '∈', log: 'log', ln: 'ln', max: 'max', min: 'min',
  alpha: 'α', beta: 'β', theta: 'θ', lambda: 'λ', mu: 'μ', sigma: 'σ', pi: 'π', Theta: 'Θ', Omega: 'Ω',
};
const group = (s) => (/[\s+\-×·/]/.test(s.trim()) ? `(${s.trim()})` : s.trim());

/** Simple LaTeX as readable text: \frac{TP}{TP + FP} becomes TP / (TP + FP). */
export function plainMath(tex) {
  let s = tex.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, '$1');
  for (let i = 0, before = ''; i < 5 && s !== before; i++) {
    before = s;
    s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `${group(a)} / ${group(b)}`);
  }
  return s
    .replace(/\\(?:left|right)(?![A-Za-z])/g, '')
    .replace(/\\([A-Za-z]+)/g, (all, name) => (Object.hasOwn(SYMBOLS, name) ? SYMBOLS[name] : all))
    .replace(/\\[,;:! ]/g, ' ').replace(/\\([%$#&_{}])/g, '$1')
    .replace(/([_^])\{([^{}]*)\}/g, (_, mark, x) => mark + (x.length > 1 ? `(${x})` : x))
    .replace(/\s+/g, ' ').trim();
}

const MATH = /\$\$([^$]+)\$\$|\$([^$\n]+)\$|\\\((.+?)\\\)|\\\[([\s\S]+?)\\\]/g;
/** Two prices in one sentence ("$5 and $10") are not a formula. */
const isMath = (s) => /[\\=^_]/.test(s) || /^[A-Za-z]$/.test(s.trim());
const replaceMath = (text) => text.replace(MATH, (all, a, b, c, d) => {
  const body = a ?? b ?? c ?? d;
  return c !== undefined || d !== undefined || isMath(body) ? plainMath(body) : all;
});

/** Everything that is not `code`, cleaned; code is left exactly as written. */
function clean(text, sourceIds) {
  return text.split(/(`[^`\n]+`)/).map((part, i) => (i % 2 ? part : replaceMath(stripCitations(part, sourceIds)))).join('');
}

/** "a **b** `c`" → [{ text }, { bold }, { code }] */
export function inline(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/`([^`\n]+)`|\*\*(?=\S)(.+?)(?<=\S)\*\*/g)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push(m[1] !== undefined ? { code: m[1] } : { bold: m[2].replace(/`([^`]+)`/g, '$1') });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Blocks to draw: { type: 'p', parts } · { type: 'ul', items: [parts] } · { type: 'code', text }. */
export function answerBlocks(answer, sourceIds = []) {
  const blocks = [];
  // Odd pieces are fenced code. A fence that never closes stays ordinary text.
  String(answer ?? '').split(/```[^\n`]*\n([\s\S]*?)```/).forEach((piece, i) => {
    if (i % 2) { blocks.push({ type: 'code', text: piece.replace(/\n$/, '') }); return; }
    let para = [];
    const flush = () => {
      const text = para.join('\n').trim();
      if (text) blocks.push({ type: 'p', parts: inline(text) });
      para = [];
    };
    for (const line of clean(piece, sourceIds).split('\n')) {
      const bullet = /^\s*[-*•]\s+(.+)$/.exec(line);
      if (bullet) {
        flush();
        const open = blocks.at(-1);
        if (open?.type === 'ul' && !open.closed) open.items.push(inline(bullet[1].trim()));
        else blocks.push({ type: 'ul', items: [inline(bullet[1].trim())] });
        continue;
      }
      if (line.trim()) {
        const open = blocks.at(-1);
        if (open?.type === 'ul') open.closed = true;
        para.push(line.replace(/^\s*#{1,6}\s+/, '').trimEnd());
      } else flush();
    }
    flush();
  });
  return blocks.map(({ closed, ...b }) => b);
}
