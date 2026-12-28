// 原理图决定采购清单。板上实物只参与核对、封装回填和定位。
import { identifyComponent } from './package-identity.js';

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

const partFields = [
  ['mpn', '制造商料号', ['mpn', 'mfrpn', 'mfgpn', 'manufacturerpart', 'manufacturerpartnumber', 'manufacturernumber', '制造商料号', '制造商型号', '厂家型号']],
  ['manufacturer', '制造商', ['manufacturer', 'mfr', 'mfg', '制造商', '厂家', '品牌']],
  ['supplierCode', '供应商料号', ['lcsc', 'lcscid', 'lcscpart', 'lcscpartnumber', 'supplierpart', 'supplierpartnumber', '立创料号', '供应商料号']],
  ['tolerance', '公差', ['tolerance', '公差', '精度']],
  ['voltage', '额定电压', ['voltage', 'ratedvoltage', 'voltagerating', '额定电压', '耐压']],
  ['power', '额定功率', ['power', 'ratedpower', 'powerrating', '额定功率', '功率']],
];

// 只读实例明示的字段，避免把 Value、位号或库名当成订货料号。
export function readPartFields(properties) {
  const fields = new Map();
  for (const [key, entry] of properties) {
    const value = textOf(entry?.value ?? entry);
    if (value) fields.set(textOf(key).toLowerCase().replace(/[\s_.#-]/g, ''), value);
  }
  const result = {};
  for (const [key, , aliases] of partFields) {
    const name = aliases.find((alias) => fields.has(alias));
    if (name) result[key] = fields.get(name);
  }
  return result;
}

function byReference(records) {
  const groups = new Map();
  for (const record of records || []) {
    const ref = textOf(record?.ref);
    if (!ref || ref.startsWith('#')) continue;
    if (!groups.has(ref)) groups.set(ref, []);
    groups.get(ref).push(record);
  }
  return groups;
}

function partKey(symbol) {
  return [textOf(symbol.value), textOf(symbol.footprint), textOf(symbol.libId),
    symbol.dnp === true, symbol.inBom !== false, symbol.onBoard !== false,
    ...partFields.map(([key]) => textOf(symbol[key]))];
}

// 同一个物理元件可以有多个独立单元。单元号重复或料号、装配条件相互矛盾时不能猜测采购数量。
function ambiguousSymbols(list) {
  if (list.length < 2) return false;
  const units = new Set();
  const signature = JSON.stringify(partKey(list[0]));
  for (const symbol of list) {
    const unit = Number(symbol.unit);
    if (!symbol.libId || !Number.isInteger(unit) || unit < 1 || units.has(unit) ||
        JSON.stringify(partKey(symbol)) !== signature) return true;
    units.add(unit);
  }
  return false;
}

export function duplicateSymbolRefs(symbols) {
  return [...byReference(symbols)].filter(([, list]) => ambiguousSymbols(list)).map(([ref]) => ref);
}

function inspectPart(ref, symbols, footprints, pads, options) {
  const ambiguous = ambiguousSymbols(symbols);
  const symbol = ambiguous ? undefined : symbols[0];
  const fp = footprints.length === 1 ? footprints[0] : undefined;
  const issues = [];
  const boardOnly = fp && (fp.boardOnly || fp.mechanicalOnly);
  const annotated = !ref.includes('?');
  if (!annotated) issues.push('位号未标注');
  if (ambiguous) issues.push('原理图位号重复或多单元属性冲突，未计入 BOM');
  if (footprints.length > 1) issues.push('PCB 位号重复，无法唯一定位');
  if (options.pcb && symbol && symbol.onBoard !== false && !footprints.length) issues.push('PCB 缺少器件');
  if (options.hasSchematic && fp && !boardOnly && !symbols.length) issues.push('原理图缺少器件');
  if (symbol && fp) {
    if (symbol.onBoard === false || fp.boardOnly) issues.push('图板归属标记不一致');
    if (textOf(symbol.value) !== textOf(fp.value)) issues.push('值不一致，板上为 ' + (textOf(fp.value) || '空'));
    if (textOf(symbol.footprint) !== textOf(fp.libId)) issues.push('封装不一致，板上为 ' + (fp.libId || '空'));
    if (typeof fp.dnp === 'boolean' && fp.dnp !== !!symbol.dnp) issues.push('贴装标记不一致，板上' + (fp.dnp ? '不贴装' : '贴装'));
    if (typeof fp.excludeFromBom === 'boolean' && fp.excludeFromBom !== (symbol.inBom === false)) issues.push('是否计入 BOM 的标记不一致');
    for (const [key, label] of partFields) {
      if (symbol[key] && fp[key] && textOf(symbol[key]) !== textOf(fp[key])) issues.push(label + '不一致，板上为 ' + fp[key]);
    }
  }
  const included = !!symbol && annotated && symbol.inBom !== false && (!symbol.dnp || options.includeDnp !== false);
  const value = textOf((symbol || fp)?.value) || '?';
  const footprint = textOf(symbol ? symbol.footprint : fp?.libId);
  if (included && !symbol.dnp && value === '?') issues.push('器件值未指定');
  if (included && !footprint && symbol.onBoard !== false) issues.push('缺少封装');
  const identity = identifyComponent(fp || { ref, value, libId: footprint }, fp && annotated ? pads : []);
  issues.push(...identity.issues);
  const fields = {};
  const boardFields = [];
  for (const [key, label] of partFields) {
    const field = textOf(symbol?.[key]) || textOf(fp?.[key]);
    if (symbol && field && !textOf(symbol[key])) boardFields.push(label);
    if (field) fields[key] = field;
  }
  const source = !footprint ? '' : symbol ? (symbol.footprintSource || 'schematic') : 'board';
  return {
    ref, value, footprint, footprintSource: source, ...fields, boardFields,
    label: identity.label, confidence: identity.confidence, issues,
    units: ambiguous ? 0 : symbols.length,
    layer: fp?.layer || '', canLocate: !!fp && annotated, included,
    dnp: Boolean((symbol || fp)?.dnp),
    status: !annotated || ambiguous ? '待确认' : symbol ? (
      symbol.inBom === false ? '不计入 BOM' : symbol.onBoard === false ? '不上板' : symbol.dnp ? '不贴装' : '贴装'
    ) : fp?.mechanicalOnly ? '机械孔' : '仅 PCB',
  };
}

export function buildBom(symbols, options = {}) {
  const schematic = byReference(Array.isArray(symbols) ? symbols : []);
  const board = byReference(options.pcb?.footprints);
  const pads = byReference(options.pcb?.items?.filter((item) => item.t === 'pad'));
  const refs = new Set([...schematic.keys(), ...board.keys()]);
  const groups = new Map();
  const audit = [];
  let components = 0;
  let dnp = 0;
  for (const ref of refs) {
    const list = schematic.get(ref) || [];
    const entry = inspectPart(ref, list, board.get(ref) || [], pads.get(ref) || [], options);
    audit.push(entry);
    if (!entry.included) continue;
    const symbol = list[0];
    const { value, footprint } = entry;
    const fields = {};
    for (const [key] of partFields) if (entry[key]) fields[key] = entry[key];
    // 空值、空封装和有分歧的位号单列，防止混入外观相同的正常物料。
    const isolate = value === '?' || !footprint || entry.issues.length;
    // 自动生成的符号可能每个实例占一个库 ID。明确料号相同时按物料合并。
    const libId = entry.mpn || entry.supplierCode ? '' : symbol.libId;
    const key = JSON.stringify([...partKey({ ...symbol, ...fields, libId }), isolate ? ref : '']);
    if (!groups.has(key)) {
      groups.set(key, {
        value, footprint, ...fields, refs: [], qty: 0, dnp: entry.dnp,
        libId: textOf(symbol.libId), onBoard: symbol.onBoard !== false,
        ...(!footprint && symbol.onBoard !== false ? { missingFootprint: true } : {}),
        ...(entry.issues.length ? { review: entry.issues.join('；') } : {}),
      });
    }
    const group = groups.get(key);
    if (group.libId !== textOf(symbol.libId)) group.libId = '';
    group.refs.push(ref);
    group.qty += 1;
    components += 1;
    if (entry.dnp) dnp += 1;
  }
  const rows = [...groups.values()];
  for (const row of rows) row.refs.sort(naturalCompare);
  rows.sort((a, b) => naturalCompare(a.value, b.value) || naturalCompare(a.footprint, b.footprint) ||
    Number(a.dnp) - Number(b.dnp) || naturalCompare(a.refs[0], b.refs[0]));
  audit.sort((a, b) => Number(!!b.issues.length) - Number(!!a.issues.length) || naturalCompare(a.ref, b.ref));
  return { rows, totals: { lines: rows.length, components, dnp }, audit };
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

export function bomTable(rows) {
  const table = [['位号', '数量', '值', '封装', '备注(DNP)', ...partFields.map(([, label]) => label), '符号库', '核对提示']];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== 'object') continue;
    const refs = Array.isArray(row.refs) ? row.refs.join(' ') : String(row.refs ?? '');
    const qty = Number(row.qty) || (Array.isArray(row.refs) ? row.refs.length : 0);
    const notes = [dnpRemark(row), row.onBoard === false ? '不上板' : ''].filter(Boolean).join('、');
    table.push([refs, qty, row.value ?? '', row.footprint ?? '', notes,
      ...partFields.map(([key]) => row[key] || ''), row.libId || '', row.review || '']);
  }
  return table;
}

export function bomToCsv(rows) {
  const lines = bomTable(rows).map((fields) => fields.map(escapeCsvField).join(','));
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
  lines.push('| 位号 | 数量 | 值与规格 | 封装 | 制造商与料号 | 供应商料号 | 备注 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const row of list) {
    const refs = Array.isArray(row.refs) ? row.refs.join(' ') : String(row.refs ?? '');
    const qty = row.qty ?? (Array.isArray(row.refs) ? row.refs.length : 0);
    const footprint = row.footprint || (row.missingFootprint ? '（缺封装）' : '');
    const value = [row.value, row.tolerance, row.voltage, row.power].filter(Boolean).join(' ');
    const part = [row.manufacturer, row.mpn].filter(Boolean).join(' ');
    const note = [dnpRemark(row), row.onBoard === false ? '不上板' : '', row.review].filter(Boolean).join('、');
    lines.push('| ' + [refs, qty, value, footprint, part, row.supplierCode, note].map(escapeMarkdownCell).join(' | ') + ' |');
  }
  lines.push('');
  lines.push('共 ' + list.length + ' 行，' + components + ' 件' + (dnp > 0 ? '，其中不贴装 ' + dnp + ' 件' : '') + '。');
  if (list.some((row) => row.missingFootprint)) {
    lines.push('');
    lines.push('> 有行缺少封装，装配前需补齐封装。');
  }
  return lines.join('\n') + '\n';
}
