/**
 * KiCad 原理图解析：符号库图形、引脚、连线、标签、层次图与 RenderItem 输出。
 *
 * 几何约定：符号库坐标 y 向上，页面坐标 y 向下；实例先按 at 角度在页面坐标系做逆时针旋转、
 * 再按 mirror 做上下（x）/左右（y）翻转，最后平移到实例位置。引脚方向与文本位置同样变换。
 * 坐标单位 mm。
 */

import { parseSexpr, children, child, nodes, atom, num, isNode } from './sexpr.js';
import { readPartFields } from './bom.js';

const DEFAULT_LINE_WIDTH = 0.1524;
const DEFAULT_TEXT_HEIGHT = 1.27;
const NO_CONNECT_SIZE = 1.27;
const MAX_WARNINGS = 200;
const LAYER = { graphics: 'sch', fill: 'sch-fill', wire: 'sch-wire' };
const TOP_GRAPHICS = new Set(['polyline', 'rectangle', 'circle', 'arc', 'bezier']);

const IDENTITY_TRANSFORM = {
  point: (x, y) => ({ x, y }),
  vector: (x, y) => ({ x, y }),
};

function round(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function finiteOr(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readFlag(node) {
  if (!isNode(node)) return false;
  const value = atom(node, 0);
  if (typeof value === 'number') return value !== 0;
  const text = String(value ?? '').trim().toLowerCase();
  return text === 'yes' || text === 'true' || text === '1';
}

function hasAtomToken(node, token) {
  if (!isNode(node)) return false;
  return node.items.some((item) => !isNode(item) && item === token);
}

// 隐藏标记兼容新格式 (hide yes) 与旧格式裸 hide
function readHidden(node) {
  if (!isNode(node)) return false;
  const hideNode = child(node, 'hide');
  if (hideNode) return atom(hideNode, 0) === null ? true : readFlag(hideNode);
  return hasAtomToken(node, 'hide');
}

function readBoolean(parent, name, fallback) {
  const node = child(parent, name);
  if (!node) return hasAtomToken(parent, name) ? true : fallback;
  return readFlag(node);
}

function readFontHeight(effects) {
  const font = child(effects, 'font');
  const size = child(font, 'size');
  return finiteOr(num(size, 0), DEFAULT_TEXT_HEIGHT);
}

function readProperties(node) {
  const properties = new Map();
  for (const propertyNode of children(node, 'property')) {
    const name = String(atom(propertyNode, 0) ?? '');
    if (!name) continue;
    const at = child(propertyNode, 'at');
    properties.set(name, {
      name,
      value: String(atom(propertyNode, 1) ?? ''),
      x: num(at, 0),
      y: num(at, 1),
      angle: finiteOr(num(at, 2), 0),
      height: readFontHeight(child(propertyNode, 'effects')),
      hidden: readHidden(propertyNode),
    });
  }
  return properties;
}

function readInstanceReference(instanceNode) {
  const instances = child(instanceNode, 'instances');
  if (!instances) return '';
  for (const projectNode of children(instances, 'project')) {
    for (const pathNode of children(projectNode, 'path')) {
      const reference = atom(child(pathNode, 'reference'), 0);
      if (reference !== null && reference !== undefined && String(reference) !== '') return String(reference);
    }
  }
  return '';
}

function readStrokeWidth(node, fallback = DEFAULT_LINE_WIDTH) {
  const stroke = child(node, 'stroke');
  const width = num(child(stroke, 'width'), 0);
  return typeof width === 'number' && width > 0 ? width : fallback;
}

function readFillType(node) {
  const fill = child(node, 'fill');
  if (!fill) return 'none';
  const type = atom(child(fill, 'type'), 0);
  return typeof type === 'string' && type ? type : 'none';
}

function readPoints(ptsNode) {
  const points = [];
  for (const xy of children(ptsNode, 'xy')) {
    const x = num(xy, 0);
    const y = num(xy, 1);
    if (typeof x === 'number' && typeof y === 'number') points.push({ x, y });
  }
  return points;
}

function readPin(pinNode) {
  const at = child(pinNode, 'at');
  const nameNode = child(pinNode, 'name');
  const numberNode = child(pinNode, 'number');
  return {
    x: finiteOr(num(at, 0), 0),
    y: finiteOr(num(at, 1), 0),
    angle: finiteOr(num(at, 2), 0),
    length: Math.max(0, finiteOr(num(child(pinNode, 'length'), 0), 0)),
    name: String(atom(nameNode, 0) ?? ''),
    number: String(atom(numberNode, 0) ?? ''),
    hidden: readHidden(pinNode),
  };
}

function readGraphic(node) {
  const kind = node.name;
  if (kind === 'rectangle') {
    const startNode = child(node, 'start');
    const endNode = child(node, 'end');
    const sx = finiteOr(num(startNode, 0), 0);
    const sy = finiteOr(num(startNode, 1), 0);
    const ex = finiteOr(num(endNode, 0), 0);
    const ey = finiteOr(num(endNode, 1), 0);
    return { kind, start: { x: sx, y: sy }, end: { x: ex, y: ey }, width: readStrokeWidth(node), fill: readFillType(node) };
  }
  if (kind === 'polyline') {
    const points = readPoints(child(node, 'pts'));
    if (points.length < 2) return null;
    return { kind, points, width: readStrokeWidth(node), fill: readFillType(node) };
  }
  if (kind === 'circle') {
    const centerNode = child(node, 'center');
    const radius = num(child(node, 'radius'), 0);
    return {
      kind,
      cx: finiteOr(num(centerNode, 0), 0),
      cy: finiteOr(num(centerNode, 1), 0),
      radius: Math.abs(finiteOr(radius, 0)),
      width: readStrokeWidth(node),
      fill: readFillType(node),
    };
  }
  if (kind === 'arc') {
    const startNode = child(node, 'start');
    const midNode = child(node, 'mid');
    const endNode = child(node, 'end');
    return {
      kind,
      start: { x: finiteOr(num(startNode, 0), 0), y: finiteOr(num(startNode, 1), 0) },
      mid: { x: finiteOr(num(midNode, 0), 0), y: finiteOr(num(midNode, 1), 0) },
      end: { x: finiteOr(num(endNode, 0), 0), y: finiteOr(num(endNode, 1), 0) },
      width: readStrokeWidth(node),
      fill: readFillType(node),
    };
  }
  if (kind === 'bezier') {
    return { kind, points: readPoints(child(node, 'pts')), width: readStrokeWidth(node), fill: readFillType(node) };
  }
  return null;
}

function parseUnitStyle(subName, parentName) {
  const parentBase = parentName.includes(':') ? parentName.slice(parentName.indexOf(':') + 1) : parentName;
  const candidates = [];
  if (subName.startsWith(parentName + '_')) candidates.push(subName.slice(parentName.length + 1));
  else if (subName.startsWith(parentBase + '_')) candidates.push(subName.slice(parentBase.length + 1));
  else candidates.push(subName);
  for (const suffix of candidates) {
    const parts = suffix.split('_');
    if (parts.length < 2) continue;
    const unitText = parts[parts.length - 2];
    const styleText = parts[parts.length - 1];
    if (!/^\d+$/.test(unitText) || !/^\d+$/.test(styleText)) continue;
    return { unit: Number(unitText), style: Number(styleText) };
  }
  return null;
}

/**
 * 生成符号实例的库坐标到页面坐标变换。
 * @param {number} angleDeg 实例角度（度，页面坐标系视觉逆时针）
 * @param {boolean} mirrorX 上下翻转
 * @param {boolean} mirrorY 左右翻转
 * @param {number} originX 实例页面 x
 * @param {number} originY 实例页面 y
 */
function createTransform(angleDeg, mirrorX, mirrorY, originX, originY) {
  const normalized = ((finiteOr(angleDeg, 0) % 360) + 360) % 360;
  const quarterText = normalized / 90;
  const isQuarter = Math.abs(quarterText - Math.round(quarterText)) < 1e-9;
  const quarter = isQuarter ? Math.round(quarterText) % 4 : -1;

  const rotate = (x, y) => {
    if (quarter === 0) return { x, y };
    if (quarter === 1) return { x: y, y: -x };
    if (quarter === 2) return { x: -x, y: -y };
    if (quarter === 3) return { x: -y, y: x };
    const rad = (normalized * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return { x: x * cos + y * sin, y: -x * sin + y * cos };
  };

  const apply = (x, y) => {
    const page = rotate(x, -y);
    let dx = page.x;
    let dy = page.y;
    if (mirrorX) dy = -dy;
    if (mirrorY) dx = -dx;
    return { x: dx, y: dy };
  };

  return {
    point: (x, y) => {
      const offset = apply(x, y);
      return { x: originX + offset.x, y: originY + offset.y };
    },
    vector: (x, y) => apply(x, y),
  };
}

function pageAngle(dx, dy) {
  let degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (degrees < 0) degrees += 360;
  return round(degrees, 3);
}

function emitRectangle(record, transform, items) {
  const start = transform.point(record.start.x, record.start.y);
  const end = transform.point(record.end.x, record.end.y);
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const w = Math.abs(end.x - start.x);
  const h = Math.abs(end.y - start.y);
  items.push({ t: 'rect', layer: LAYER.graphics, x: round(x), y: round(y), w: round(w), h: round(h), width: round(record.width), fill: false });
  if (record.fill !== 'none' && w > 0 && h > 0) {
    items.push({ t: 'rect', layer: LAYER.fill, x: round(x), y: round(y), w: round(w), h: round(h), width: 0, fill: true });
  }
}

function emitPolyline(record, transform, items) {
  const points = record.points.map((point) => {
    const mapped = transform.point(point.x, point.y);
    return [round(mapped.x), round(mapped.y)];
  });
  items.push({ t: 'poly', layer: LAYER.graphics, points, width: round(record.width), fill: false });
  if (record.fill !== 'none' && points.length >= 3) {
    const fillPoints = points.slice();
    const first = fillPoints[0];
    const last = fillPoints[fillPoints.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) fillPoints.push([first[0], first[1]]);
    items.push({ t: 'poly', layer: LAYER.fill, points: fillPoints, width: 0, fill: true });
  }
}

function emitCircle(record, transform, items) {
  const center = transform.point(record.cx, record.cy);
  items.push({ t: 'circle', layer: LAYER.graphics, cx: round(center.x), cy: round(center.y), r: round(record.radius), width: round(record.width), fill: false });
  if (record.fill !== 'none' && record.radius > 0) {
    items.push({ t: 'circle', layer: LAYER.fill, cx: round(center.x), cy: round(center.y), r: round(record.radius), width: 0, fill: true });
  }
}

function emitArc(record, transform, items, stats) {
  const start = transform.point(record.start.x, record.start.y);
  const mid = transform.point(record.mid.x, record.mid.y);
  const end = transform.point(record.end.x, record.end.y);
  items.push({
    t: 'arc',
    layer: LAYER.graphics,
    sx: round(start.x), sy: round(start.y),
    mx: round(mid.x), my: round(mid.y),
    ex: round(end.x), ey: round(end.y),
    width: round(record.width),
  });
  if (record.fill !== 'none' && stats) stats.arcFill += 1;
}

function emitGraphic(record, transform, items, stats) {
  if (!record) return;
  if (record.kind === 'bezier') {
    if (stats) stats.bezier += 1;
    return;
  }
  if (record.kind === 'rectangle') return emitRectangle(record, transform, items);
  if (record.kind === 'polyline') return emitPolyline(record, transform, items);
  if (record.kind === 'circle') return emitCircle(record, transform, items);
  if (record.kind === 'arc') return emitArc(record, transform, items, stats);
  return undefined;
}

function emitPin(pin, libEntry, transform, items, ref) {
  if (pin.hidden) return;
  const anchor = transform.point(pin.x, pin.y);
  const radians = (pin.angle * Math.PI) / 180;
  const direction = transform.vector(Math.cos(radians), Math.sin(radians));
  const end = { x: anchor.x + direction.x * pin.length, y: anchor.y + direction.y * pin.length };
  // 名称/编号被符号库隐藏时置空：RenderItem 只承载绘制依据，客户端无需再判断隐藏标记
  const item = {
    t: 'pin',
    ref,
    pin: pin.number,
    x: round(anchor.x, 6),
    y: round(anchor.y, 6),
    x2: round(end.x),
    y2: round(end.y),
    name: libEntry.hidePinNames ? '' : pin.name,
    number: libEntry.hidePinNumbers ? '' : pin.number,
    length: round(pin.length),
    angle: pageAngle(direction.x, direction.y),
  };
  if (pin.name && libEntry.hidePinNames) item.hideName = true;
  if (pin.number && libEntry.hidePinNumbers) item.hideNumber = true;
  items.push(item);
}

function readLibSymbols(root, pushWarning) {
  const table = new Map();
  const libSymbolsNode = child(root, 'lib_symbols');
  if (!libSymbolsNode) {
    pushWarning('原理图缺少符号库记录，器件图形无法完整显示。');
    return table;
  }
  for (const symbolNode of children(libSymbolsNode, 'symbol')) {
    const name = String(atom(symbolNode, 0) ?? '');
    if (!name) continue;
    const pinNamesNode = child(symbolNode, 'pin_names');
    const pinNumbersNode = child(symbolNode, 'pin_numbers');
    const inBomNode = child(symbolNode, 'in_bom');
    const onBoardNode = child(symbolNode, 'on_board');
    const libProperties = readProperties(symbolNode);
    const entry = {
      name,
      power: child(symbolNode, 'power') !== null,
      inBom: inBomNode ? readFlag(inBomNode) : true,
      onBoard: onBoardNode ? readFlag(onBoardNode) : true,
      hidePinNames: readHidden(pinNamesNode),
      hidePinNumbers: readHidden(pinNumbersNode),
      footprint: libProperties.get('Footprint')?.value || '',
      subSymbols: [],
    };
    for (const subNode of children(symbolNode, 'symbol')) {
      const subName = String(atom(subNode, 0) ?? '');
      const parsed = parseUnitStyle(subName, name);
      if (!parsed) {
        pushWarning('符号 ' + name + ' 的子单元无法识别，已按默认图形处理。');
      }
      const subSymbol = { unit: parsed ? parsed.unit : 0, style: parsed ? parsed.style : 1, graphics: [], pins: [] };
      for (const recordNode of nodes(subNode)) {
        if (recordNode.name === 'pin') {
          subSymbol.pins.push(readPin(recordNode));
          continue;
        }
        if (recordNode.name === 'text') continue;
        const graphic = readGraphic(recordNode);
        if (graphic) subSymbol.graphics.push(graphic);
      }
      entry.subSymbols.push(subSymbol);
    }
    table.set(name, entry);
  }
  return table;
}

function resolveLibSymbol(table, libId, libName) {
  const candidates = [libId, libName];
  if (libId.includes(':')) candidates.push(libId.slice(libId.indexOf(':') + 1));
  if (libName.includes(':')) candidates.push(libName.slice(libName.indexOf(':') + 1));
  for (const candidate of candidates) {
    if (candidate && table.has(candidate)) return table.get(candidate);
  }
  return null;
}

function processSymbol(instanceNode, libSymbols, items, symbols, pushWarning) {
  const libId = String(atom(child(instanceNode, 'lib_id'), 0) ?? '');
  const libName = String(atom(child(instanceNode, 'lib_name'), 0) ?? '');
  const at = child(instanceNode, 'at');
  const x = finiteOr(num(at, 0), 0);
  const y = finiteOr(num(at, 1), 0);
  const angle = finiteOr(num(at, 2), 0);
  const unit = Math.max(1, Math.round(finiteOr(num(child(instanceNode, 'unit'), 0), 1)));
  const bodyStyle = Math.max(1, Math.round(finiteOr(num(child(instanceNode, 'body_style'), 0), 1)));
  const mirrors = children(instanceNode, 'mirror').map((node) => String(atom(node, 0) ?? '').toLowerCase());
  const mirrorX = mirrors.includes('x');
  const mirrorY = mirrors.includes('y');
  const properties = readProperties(instanceNode);
  const refProperty = properties.get('Reference');
  const valueProperty = properties.get('Value');
  const footprintProperty = properties.get('Footprint');
  const ref = (refProperty && refProperty.value.trim()) || readInstanceReference(instanceNode);
  const value = valueProperty ? valueProperty.value : '';
  const libEntry = resolveLibSymbol(libSymbols, libId, libName);
  // 部分转换器把封装只写入 lib_symbols，实例属性为空。库字段是同一符号的
  // 明确默认封装，可以作为只读回退，避免核对页把整批合法器件误报为缺封装。
  const assignedFootprint = footprintProperty?.value.trim() || '';
  const footprint = assignedFootprint || libEntry?.footprint?.trim() || '';
  const dnp = readBoolean(instanceNode, 'dnp', false);
  const inBom = readBoolean(instanceNode, 'in_bom', libEntry ? libEntry.inBom : true);
  const transform = createTransform(angle, mirrorX, mirrorY, x, y);

  if (libEntry) {
    let drawn = 0;
    for (const subSymbol of libEntry.subSymbols) {
      if (subSymbol.unit !== 0 && subSymbol.unit !== unit) continue;
      if (subSymbol.style !== 0 && subSymbol.style !== bodyStyle) continue;
      for (const graphic of subSymbol.graphics) {
        emitGraphic(graphic, transform, items, null);
        drawn += 1;
      }
      for (const pin of subSymbol.pins) emitPin(pin, libEntry, transform, items, ref);
    }
    if (drawn === 0) pushWarning('符号 ' + (libId || libName) + ' 没有可显示的图形记录。');
  } else {
    pushWarning('原理图里缺少符号 ' + (libId || libName || '') + ' 的图形定义（位号 ' + (ref || '?') + '），已跳过该图形。');
  }

  for (const property of properties.values()) {
    if (property.hidden || !property.value) continue;
    if (typeof property.x !== 'number' || typeof property.y !== 'number') continue;
    items.push({
      t: 'text',
      x: round(property.x),
      y: round(property.y),
      text: property.value,
      property: property.name,
      ref,
      height: round(property.height),
      angle: round(property.angle, 3),
    });
  }

  symbols.push({
    ref: ref || '?',
    valueEditable: Boolean(ref && !ref.startsWith('#') && !ref.includes('?') && !libEntry?.power && valueProperty),
    value,
    libId,
    unit,
    dnp,
    inBom,
    onBoard: readBoolean(instanceNode, 'on_board', libEntry?.onBoard ?? true),
    ...readPartFields(properties),
    footprint,
    footprintSource: assignedFootprint ? 'schematic' : footprint ? 'library' : '',
    x: round(x),
    y: round(y),
    angle: round(angle, 3),
  });
}

function emitNoConnect(x, y, items) {
  const half = NO_CONNECT_SIZE / 2;
  const width = DEFAULT_LINE_WIDTH;
  items.push({ t: 'line', layer: LAYER.graphics, x1: round(x - half), y1: round(y - half), x2: round(x + half), y2: round(y + half), width, cap: 'round' });
  items.push({ t: 'line', layer: LAYER.graphics, x1: round(x - half), y1: round(y + half), x2: round(x + half), y2: round(y - half), width, cap: 'round' });
}

function readSheets(root, items, pushWarning) {
  const sheets = [];
  const sheetInstances = child(root, 'sheet_instances');
  if (sheetInstances) {
    for (const pathNode of children(sheetInstances, 'path')) {
      const sheetPath = String(atom(pathNode, 0) ?? '/');
      const page = String(atom(child(pathNode, 'page'), 0) ?? '');
      sheets.push({ path: sheetPath, page, name: sheetPath === '/' ? 'Root' : sheetPath });
    }
  }
  for (const sheetNode of children(root, 'sheet')) {
    const at = child(sheetNode, 'at');
    const size = child(sheetNode, 'size');
    const x = finiteOr(num(at, 0), 0);
    const y = finiteOr(num(at, 1), 0);
    const w = Math.abs(finiteOr(num(size, 0), 0));
    const h = Math.abs(finiteOr(num(size, 1), 0));
    const properties = readProperties(sheetNode);
    const nameProperty = properties.get('Sheetname') || properties.get('Sheet name');
    const fileProperty = properties.get('Sheetfile') || properties.get('Sheet file');
    const name = nameProperty ? nameProperty.value : '';
    const file = fileProperty ? fileProperty.value : '';
    const pins = [];
    for (const pinNode of children(sheetNode, 'pin')) {
      const atNode = child(pinNode, 'at');
      pins.push({
        name: String(atom(pinNode, 0) ?? ''),
        type: String(atom(pinNode, 1) ?? ''),
        x: round(finiteOr(num(atNode, 0), 0)),
        y: round(finiteOr(num(atNode, 1), 0)),
        angle: round(finiteOr(num(atNode, 2), 0), 3),
      });
    }
    items.push({ t: 'sheet', x: round(x), y: round(y), w: round(w), h: round(h), name, pins });
    sheets.push({ name, file, x: round(x), y: round(y), w: round(w), h: round(h), pins });
    if (name) pushWarning('层次图 ' + name + ' 仅记录图框，不递归展开子图。');
  }
  return sheets;
}

function readTitleBlock(root) {
  const node = child(root, 'title_block');
  if (!node) return null;
  const field = (name) => String(atom(child(node, name), 0) ?? '').trim();
  const titleBlock = {
    title: field('title'),
    date: field('date'),
    rev: field('rev'),
    company: field('company'),
    comments: children(node, 'comment').map((comment) => String(atom(comment, 1) ?? '')).filter(Boolean),
  };
  return Object.values(titleBlock).some((value) => Array.isArray(value) ? value.length : value) ? titleBlock : null;
}

const PAPER_SIZES = {
  A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148],
  LETTER: [215.9, 279.4], LEGAL: [215.9, 355.6], TABLOID: [279.4, 431.8], USLETTER: [215.9, 279.4], USLEGAL: [215.9, 355.6],
};

function readPaper(root) {
  const node = child(root, 'paper');
  if (!node) return null;
  const name = String(atom(node, 0) ?? 'A4').toUpperCase();
  const size = PAPER_SIZES[name];
  if (!size) return { name, portrait: false, widthMm: 0, heightMm: 0 };
  const portrait = node.items.includes('portrait');
  return { name, portrait, widthMm: portrait ? size[0] : size[1], heightMm: portrait ? size[1] : size[0] };
}

function accumulateText(bounds, item) {
  const height = finiteOr(item.height, DEFAULT_TEXT_HEIGHT);
  const text = String(item.text ?? '');
  const width = Math.max(height, text.length * height * 0.6);
  bounds.add(item.x, item.y);
  bounds.add(item.x + width, item.y);
  bounds.add(item.x, item.y - height);
  bounds.add(item.x + width, item.y - height);
}

function createBounds() {
  const state = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const add = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < state.minX) state.minX = x;
    if (y < state.minY) state.minY = y;
    if (x > state.maxX) state.maxX = x;
    if (y > state.maxY) state.maxY = y;
  };
  return { state, add };
}

function accumulateItem(bounds, item) {
  switch (item.t) {
    case 'line':
      bounds.add(item.x1, item.y1);
      bounds.add(item.x2, item.y2);
      break;
    case 'rect':
    case 'sheet':
      bounds.add(item.x, item.y);
      bounds.add(item.x + item.w, item.y + item.h);
      break;
    case 'circle':
      bounds.add(item.cx - item.r, item.cy - item.r);
      bounds.add(item.cx + item.r, item.cy + item.r);
      break;
    case 'arc':
      bounds.add(item.sx, item.sy);
      bounds.add(item.mx, item.my);
      bounds.add(item.ex, item.ey);
      break;
    case 'poly':
      for (const point of item.points) bounds.add(point[0], point[1]);
      break;
    case 'pin':
      bounds.add(item.x, item.y);
      bounds.add(item.x2, item.y2);
      break;
    case 'junction':
    case 'label':
      bounds.add(item.x, item.y);
      break;
    case 'text':
      accumulateText(bounds, item);
      break;
    default:
      break;
  }
}

function computeBbox(items) {
  const bounds = createBounds();
  for (const item of items) accumulateItem(bounds, item);
  const { state } = bounds;
  if (!Number.isFinite(state.minX) || !Number.isFinite(state.maxX)) {
    return { x: 0, y: 0, w: 297, h: 210 };
  }
  const width = state.maxX - state.minX;
  const height = state.maxY - state.minY;
  const padX = Math.max(width * 0.05, 0.5);
  const padY = Math.max(height * 0.05, 0.5);
  return {
    x: round(state.minX - padX),
    y: round(state.minY - padY),
    w: round(width + padX * 2),
    h: round(height + padY * 2),
  };
}

function createWarningCollector(limit) {
  const list = [];
  const seen = new Set();
  const max = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : MAX_WARNINGS;
  const push = (message) => {
    const text = String(message ?? '').replace(/\s+/g, ' ').trim();
    if (!text || seen.has(text) || list.length >= max) return;
    seen.add(text);
    list.push(text.length > 199 ? text.slice(0, 199) + '…' : text);
  };
  return { list, push };
}

/**
 * 解析 .kicad_sch 文本并生成原理图预览数据。
 * @param {string | Buffer} text 原理图文件内容
 * @param {{ maxWarnings?: number }} [options] maxWarnings 警告条数上限（默认 200）
 * @returns {{ schematic: { bbox: { x: number, y: number, w: number, h: number }, items: Array<Record<string, unknown>>, sheets: Array<Record<string, unknown>>, symbols: Array<Record<string, unknown>> }, warnings: string[] }}
 */
export function parseKicadSchematic(text, options = {}) {
  const warnings = createWarningCollector(options.maxWarnings);
  let root;
  try {
    root = parseSexpr(text);
  } catch (error) {
    throw new Error('原理图文件无法解析，请确认文件完整。');
  }
  if (!isNode(root) || root.name !== 'kicad_sch') {
    throw new Error('不是有效的 KiCad 原理图文件。');
  }

  const libSymbols = readLibSymbols(root, warnings.push);
  const items = [];
  const symbols = [];
  const stats = { bezier: 0, arcFill: 0 };

  for (const node of nodes(root)) {
    if (!TOP_GRAPHICS.has(node.name)) continue;
    const graphic = readGraphic(node);
    emitGraphic(graphic, IDENTITY_TRANSFORM, items, stats);
  }

  for (const wireNode of children(root, 'wire')) {
    const points = readPoints(child(wireNode, 'pts'));
    const width = readStrokeWidth(wireNode);
    for (let index = 1; index < points.length; index += 1) {
      const from = points[index - 1];
      const to = points[index];
      items.push({ t: 'line', layer: LAYER.wire, x1: round(from.x, 6), y1: round(from.y, 6), x2: round(to.x, 6), y2: round(to.y, 6), width: round(width), cap: 'round' });
    }
  }

  for (const junctionNode of children(root, 'junction')) {
    const at = child(junctionNode, 'at');
    items.push({ t: 'junction', x: round(finiteOr(num(at, 0), 0), 6), y: round(finiteOr(num(at, 1), 0), 6) });
  }

  const noConnects = [];
  for (const noConnectNode of children(root, 'no_connect')) {
    const at = child(noConnectNode, 'at');
    noConnects.push({ x: num(at, 0), y: num(at, 1) });
    emitNoConnect(finiteOr(num(at, 0), 0), finiteOr(num(at, 1), 0), items);
  }

  for (const instanceNode of children(root, 'symbol')) {
    processSymbol(instanceNode, libSymbols, items, symbols, warnings.push);
  }

  const labelKinds = [
    { name: 'label', kind: 'local' },
    { name: 'global_label', kind: 'global' },
    { name: 'hier_label', kind: 'hier' },
  ];
  for (const { name, kind } of labelKinds) {
    for (const labelNode of children(root, name)) {
      const at = child(labelNode, 'at');
      items.push({
        t: 'label',
        x: round(finiteOr(num(at, 0), 0), 6),
        y: round(finiteOr(num(at, 1), 0), 6),
        text: String(atom(labelNode, 0) ?? ''),
        angle: round(finiteOr(num(at, 2), 0), 3),
        kind,
      });
    }
  }

  for (const textNode of children(root, 'text')) {
    const at = child(textNode, 'at');
    items.push({
      t: 'text',
      x: round(finiteOr(num(at, 0), 0)),
      y: round(finiteOr(num(at, 1), 0)),
      text: String(atom(textNode, 0) ?? ''),
      height: round(readFontHeight(child(textNode, 'effects'))),
      angle: round(finiteOr(num(at, 2), 0), 3),
    });
  }

  const sheets = readSheets(root, items, warnings.push);

  const buses = children(root, 'bus');
  for (const busNode of buses) {
    const points = readPoints(child(busNode, 'pts'));
    const busWidth = Math.max(0.25, finiteOr(readStrokeWidth(busNode), 0.25));
    for (let index = 1; index < points.length; index += 1) {
      items.push({ t: 'line', layer: 'sch-bus', x1: round(points[index - 1].x, 6), y1: round(points[index - 1].y, 6), x2: round(points[index].x, 6), y2: round(points[index].y, 6), width: round(busWidth), cap: 'round' });
    }
  }
  const BusEntries = children(root, 'bus_entry');
  for (const entryNode of BusEntries) {
    const at = child(entryNode, 'at');
    const size = child(entryNode, 'size');
    const x = finiteOr(num(at, 0), 0);
    const y = finiteOr(num(at, 1), 0);
    const dx = finiteOr(num(size, 0), 0);
    const dy = finiteOr(num(size, 1), 0);
    items.push({ t: 'line', layer: 'sch-bus-entry', x1: round(x, 6), y1: round(y, 6), x2: round(x + dx, 6), y2: round(y + dy, 6), width: 0.15, cap: 'round' });
  }
  const busCount = buses.length + BusEntries.length;
  if (stats.bezier > 0) warnings.push('原理图含 ' + stats.bezier + ' 段贝塞尔曲线，已跳过该图形。');
  if (stats.arcFill > 0) warnings.push('原理图含 ' + stats.arcFill + ' 个带填充的圆弧，填充部分未渲染。');

  let bbox = computeBbox(items);
  const titleBlock = readTitleBlock(root);
  const paper = readPaper(root);
  let pageFrame = false;
  if (titleBlock && paper && paper.widthMm > 0 && paper.heightMm > 0) {
    const contentArea = bbox.w * bbox.h;
    if (contentArea / (paper.widthMm * paper.heightMm) >= 0.45) {
      bbox = { x: 0, y: 0, w: paper.widthMm, h: paper.heightMm };
      pageFrame = true;
    }
  }
  if (items.length === 0) warnings.push('未找到可渲染的图元，画幅按 A4 页面估算。');

  return { schematic: { bbox, items, sheets, symbols, noConnects, hasBus: busCount > 0, busCount, titleBlock, paper, pageFrame }, warnings: warnings.list };
}
