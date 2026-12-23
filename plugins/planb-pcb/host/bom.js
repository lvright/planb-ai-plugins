/**
 * BOM 分组与导出。
 *
 * 位号以 # 开头（电源符号）、含 ?（未注释）、inBom 为 false 的符号不进 BOM；
 * DNP 位号仍计入组件数，行上标 dnp 并单独统计 totals.dnp。
 * 分组键为 value + footprint，位号按自然顺序排序（R2 在 R10 之前）。
 */

/**
 * 位号/取值自然排序的比较函数。
 * @param {unknown} left 左值
 * @param {unknown} right 右值
 * @returns {number} 负数表示 left 在前
 */
export function naturalCompare(left, right) {
  const a = String(left ?? '');
  const b = String(right ?? '');
  const pattern = /\d+|\D+/g;
  const leftParts = a.match(pattern) || [];
  const rightParts = b.match(pattern) || [];
  const length = Math.min(leftParts.length, rightParts.length);
  for (let index = 0; index < length; index += 1) {
    const leftPart = leftParts[index];
    const rightPart = rightParts[index];
    const leftNumber = /^\d+$/.test(leftPart);
    const rightNumber = /^\d+$/.test(rightPart);
    if (leftNumber && rightNumber) {
      const diff = Number(leftPart) - Number(rightPart);
      if (diff !== 0) return diff;
    } else if (leftPart !== rightPart) {
      return leftPart < rightPart ? -1 : 1;
    }
  }
  return leftParts.length - rightParts.length;
}

function textOf(value) {
  return String(value ?? '').trim();
}

function isNoRef(ref) {
  return ref.startsWith('#') || ref.includes('?');
}

/**
 * 由原理图符号列表生成 BOM。
 * @param {Array<Record<string, unknown>>} symbols 符号列表（含 ref/value/footprint/libId/dnp/inBom）
 * @param {{ includeDnp?: boolean }} [options] includeDnp 为 false 时剔除 DNP 位号
 * @returns {{ rows: Array<Record<string, unknown>>, totals: { lines: number, components: number, dnp: number } }}
 */
export function buildBom(symbols, options = {}) {
  const includeDnp = options.includeDnp !== false;
  const groups = new Map();
  let components = 0;
  let dnp = 0;

  for (const symbol of Array.isArray(symbols) ? symbols : []) {
    if (!symbol || typeof symbol !== 'object') continue;
    const ref = textOf(symbol.ref);
    if (!ref || isNoRef(ref)) continue;
    if (symbol.inBom === false) continue;
    const isDnp = symbol.dnp === true;
    if (isDnp && !includeDnp) continue;

    const value = textOf(symbol.value) || '?';
    const footprint = textOf(symbol.footprint);
    const libId = textOf(symbol.libId);
    // 缺值器件不能仅凭空字段认定为同一料号。
    const key = JSON.stringify([value, footprint, value === '?' ? ref : '']);
    let group = groups.get(key);
    if (!group) {
      group = { value, footprint, refs: [], libId: libId || '', dnpRefs: [] };
      groups.set(key, group);
    }
    group.refs.push(ref);
    if (isDnp) group.dnpRefs.push(ref);
    if (!group.libId && libId) group.libId = libId;
    components += 1;
    if (isDnp) dnp += 1;
  }

  const rows = [];
  for (const group of groups.values()) {
    group.refs.sort(naturalCompare);
    const row = {
      value: group.value,
      footprint: group.footprint,
      qty: group.refs.length,
      refs: group.refs,
      dnp: group.dnpRefs.length > 0,
      libId: group.libId,
    };
    if (!group.footprint) row.missingFootprint = true;
    if (group.dnpRefs.length > 0 && group.dnpRefs.length < group.refs.length) {
      row.dnpRefs = group.dnpRefs.slice().sort(naturalCompare);
    }
    rows.push(row);
  }

  rows.sort((left, right) => {
    const byValue = naturalCompare(left.value, right.value);
    if (byValue !== 0) return byValue;
    const byFootprint = naturalCompare(left.footprint, right.footprint);
    if (byFootprint !== 0) return byFootprint;
    return naturalCompare(String(left.dnp), String(right.dnp));
  });

  return { rows, totals: { lines: rows.length, components, dnp } };
}

// DNP 备注：整行为 DNP 时写 DNP，只有部分位号 DNP 时列出具体位号，避免误伤同组器件
function dnpRemark(row) {
  if (row.dnp && Array.isArray(row.dnpRefs) && row.dnpRefs.length > 0) {
    return 'DNP: ' + row.dnpRefs.join(' ');
  }
  if (row.dnp) return 'DNP';
  return '';
}

function escapeCsvField(value) {
  const text = String(value ?? '');
  if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

/**
 * 生成带 UTF-8 BOM 的 CSV 文本（字段：位号,数量,值,封装,备注(DNP)）。
 * @param {Array<Record<string, unknown>>} rows buildBom 返回的行
 * @returns {string} CSV 文本，CRLF 换行
 */
export function bomToCsv(rows) {
  const header = ['位号', '数量', '值', '封装', '备注(DNP)'];
  const lines = [header.map(escapeCsvField).join(',')];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== 'object') continue;
    const refs = Array.isArray(row.refs) ? row.refs.join(' ') : String(row.refs ?? '');
    const qty = Number(row.qty) || (Array.isArray(row.refs) ? row.refs.length : 0);
    const fields = [refs, qty, row.value ?? '', row.footprint ?? '', dnpRemark(row)];
    lines.push(fields.map(escapeCsvField).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function escapeMarkdownCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

/**
 * 生成 BOM Markdown 表格。
 * @param {Array<Record<string, unknown>>} rows buildBom 返回的行
 * @param {string} [projectName] 工程名，用于标题
 * @returns {string} Markdown 文本
 */
export function bomToMarkdown(rows, projectName) {
  const list = Array.isArray(rows) ? rows.filter((row) => row && typeof row === 'object') : [];
  const name = textOf(projectName);
  let components = 0;
  let dnp = 0;
  for (const row of list) {
    const qty = Number(row.qty) || (Array.isArray(row.refs) ? row.refs.length : 0);
    components += qty;
    if (row.dnp) {
      dnp += Array.isArray(row.dnpRefs) && row.dnpRefs.length > 0 ? row.dnpRefs.length : qty;
    }
  }
  const lines = [];
  lines.push(name ? '# 物料清单 · ' + name : '# 物料清单');
  lines.push('');
  lines.push('| 位号 | 数量 | 值 | 封装 | 备注 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const row of list) {
    const refs = Array.isArray(row.refs) ? row.refs.join(' ') : String(row.refs ?? '');
    const qty = row.qty ?? (Array.isArray(row.refs) ? row.refs.length : 0);
    const footprint = row.footprint || (row.missingFootprint ? '（缺封装）' : '');
    lines.push('| ' + [refs, qty, row.value ?? '', footprint, dnpRemark(row)].map(escapeMarkdownCell).join(' | ') + ' |');
  }
  lines.push('');
  lines.push('共 ' + list.length + ' 行，' + components + ' 件' + (dnp > 0 ? '，其中不贴装 ' + dnp + ' 件' : '') + '。');
  if (list.some((row) => row.missingFootprint)) {
    lines.push('');
    lines.push('> 有行缺少封装，装配前需补齐封装。');
  }
  return lines.join('\n') + '\n';
}
