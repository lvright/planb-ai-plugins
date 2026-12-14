/**
 * KiCad 工程文件解析与工程发现。
 *
 * .kicad_pro 是 JSON：只取展示用的元信息与可选层叠，缺字段不算错误；
 * 工程发现按目录递归扫描，只返回真实存在的 .kicad_pro / .kicad_pcb 文件。
 */

import fs from 'node:fs';
import path from 'node:path';

const MAX_DEPTH = 6;
const MAX_DIR_ENTRIES = 2000;
const SKIP_DIRS = new Set(['node_modules', '.git']);
const PROJECT_EXT = '.kicad_pro';
const BOARD_EXT = '.kicad_pcb';
const SCHEMATIC_EXT = '.kicad_sch';

function toText(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function firstFinite(...values) {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '') {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function readTextVariables(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [key, value] of Object.entries(raw)) {
    const text = toText(value);
    if (text) result[key] = text;
  }
  return result;
}

// 通用 KiCad 工程没有标题字段；标题常放在文本变量里，先取常见键名，再匹配 *PROJECT_NAME 一类键
function pickTitle(json, textVariables) {
  const meta = json.meta;
  if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
    const direct = toText(meta.title).trim();
    if (direct) return direct;
  }
  for (const key of ['PROJECT_NAME', 'PROJECT_TITLE', 'PROJECT', 'TITLE', 'NAME']) {
    const value = textVariables[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  for (const [key, value] of Object.entries(textVariables)) {
    if (/(^|_)PROJECT_NAME$/i.test(key) && typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function inferStackupType(name) {
  if (/\.cu$/i.test(name) || /copper/i.test(name)) return 'copper';
  if (/core|prepreg|dielectric|fr4/i.test(name)) return 'dielectric';
  if (/silk|mask|paste|edge|adhesive/i.test(name)) return 'other';
  return 'other';
}

function normalizeStackupList(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const key of ['layers', 'items', 'stackup']) {
      if (Array.isArray(raw[key])) return raw[key];
    }
  }
  return null;
}

function readStackupEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const name = toText(raw.name || raw.layer || raw.layerName || raw.layer_name).trim();
  if (!name) return null;
  const type = toText(raw.type || raw.kind || raw.layerType || raw.layer_type).trim().toLowerCase();
  const entry = { name, type: type || inferStackupType(name) };
  const thickness = firstFinite(raw.thicknessMm, raw.thickness_mm, raw.thickness);
  if (thickness !== null && thickness > 0) entry.thicknessMm = Math.round(thickness * 1e4) / 1e4;
  return entry;
}

function extractStackup(json, warnings) {
  const candidates = [];
  if (json.board && typeof json.board === 'object') {
    if (json.board.design_settings && typeof json.board.design_settings === 'object') {
      candidates.push(json.board.design_settings.stackup);
    }
    candidates.push(json.board.stackup);
  }
  if (json.design_settings && typeof json.design_settings === 'object') candidates.push(json.design_settings.stackup);
  if (json.pcbnew && typeof json.pcbnew === 'object') candidates.push(json.pcbnew.stackup);
  if (json.pcb && typeof json.pcb === 'object') candidates.push(json.pcb.stackup);

  for (const raw of candidates) {
    const list = normalizeStackupList(raw);
    if (!list) continue;
    const stackup = [];
    let skipped = 0;
    for (const item of list) {
      const entry = readStackupEntry(item);
      if (entry) stackup.push(entry);
      else skipped += 1;
    }
    if (skipped > 0) warnings.push('层叠信息有 ' + skipped + ' 项缺少可识别的层名，已跳过。');
    return stackup;
  }
  return [];
}

/**
 * 解析 .kicad_pro 文本。
 * @param {string | Buffer} text 工程文件内容
 * @returns {{ meta: { title?: string, textVariables?: Record<string, string> }, stackup: Array<{ name: string, type: string, thicknessMm?: number }>, warnings: string[] }}
 */
export function parseKicadPro(text) {
  const warnings = [];
  const meta = {};
  let json;
  try {
    json = JSON.parse(String(text ?? ''));
  } catch (error) {
    warnings.push('工程文件不是有效 JSON：' + (error && error.message ? error.message : '未知解析错误'));
    return { meta, stackup: [], warnings };
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    warnings.push('工程文件根节点不是 JSON 对象，已忽略。');
    return { meta, stackup: [], warnings };
  }

  const textVariables = readTextVariables(json.text_variables);
  if (Object.keys(textVariables).length > 0) meta.textVariables = textVariables;
  const title = pickTitle(json, textVariables);
  if (title) meta.title = title;

  return { meta, stackup: extractStackup(json, warnings), warnings };
}

function safeStat(target) {
  try {
    return fs.statSync(target);
  } catch {
    return null;
  }
}

function listDirectory(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return { files: [], dirs: [] };
  }
  entries.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const limited = entries.slice(0, MAX_DIR_ENTRIES);
  const files = [];
  const dirs = [];
  for (const entry of limited) {
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
      dirs.push(entry.name);
    } else if (entry.isFile()) {
      files.push(entry.name);
    }
  }
  return { files, dirs };
}

function baseNameOf(fileName, extension) {
  return fileName.slice(0, fileName.length - extension.length);
}

function buildProjectRecord(dir, name, fileNames) {
  const byBase = new Map();
  let hasProjectOrBoard = false;
  for (const fileName of fileNames) {
    let kind = null;
    let extension = null;
    if (fileName.toLowerCase().endsWith(PROJECT_EXT)) {
      kind = 'pro';
      extension = PROJECT_EXT;
    } else if (fileName.toLowerCase().endsWith(BOARD_EXT)) {
      kind = 'pcb';
      extension = BOARD_EXT;
    } else if (fileName.toLowerCase().endsWith(SCHEMATIC_EXT)) {
      kind = 'sch';
      extension = SCHEMATIC_EXT;
    }
    if (!kind) continue;
    const base = baseNameOf(fileName, extension);
    if (!byBase.has(base)) byBase.set(base, { pro: [], pcb: [], sch: [] });
    byBase.get(base)[kind].push(fileName);
    if (kind !== 'sch') hasProjectOrBoard = true;
  }
  if (!hasProjectOrBoard) return null;

  const shape = byBase.get(name) || { pro: [], pcb: [], sch: [] };
  const proFile = shape.pro.length > 0 ? path.join(dir, shape.pro[0]) : null;
  const boardFile = shape.pcb.length > 0 ? path.join(dir, shape.pcb[0]) : null;

  let schematicNames = shape.sch.slice();
  if (schematicNames.length === 0) {
    // 根图与工程不同名时（少数导出工具），退一步取目录里唯一的原理图
    const allSchematics = fileNames.filter((fileName) => fileName.toLowerCase().endsWith(SCHEMATIC_EXT));
    if (allSchematics.length === 1) schematicNames = allSchematics;
  }

  const related = [proFile, boardFile, ...schematicNames.map((fileName) => path.join(dir, fileName))].filter(Boolean);
  let sizeBytes = 0;
  let mtimeMs = 0;
  for (const file of related) {
    const stat = safeStat(file);
    if (!stat || !stat.isFile()) continue;
    sizeBytes += stat.size;
    if (stat.mtimeMs > mtimeMs) mtimeMs = stat.mtimeMs;
  }

  return {
    name,
    dir,
    proFile,
    boardFile,
    schematicFiles: schematicNames.map((fileName) => path.join(dir, fileName)),
    sizeBytes,
    mtimeMs,
  };
}

/**
 * 递归扫描工作区里的 KiCad 工程。
 * @param {string} workspacePath 工作区根目录
 * @returns {Array<{ name: string, dir: string, proFile: string | null, boardFile: string | null, schematicFiles: string[], sizeBytes: number, mtimeMs: number }>}
 */
export function findKiCadProjects(workspacePath) {
  const root = path.resolve(String(workspacePath ?? ''));
  const rootStat = safeStat(root);
  if (!rootStat || !rootStat.isDirectory()) return [];

  const projects = [];
  const pending = [{ dir: root, depth: 0 }];
  while (pending.length > 0) {
    const current = pending.pop();
    const { files, dirs } = listDirectory(current.dir);
    if (files.length > 0) {
      const byBase = new Map();
      for (const fileName of files) {
        let extension = null;
        if (fileName.toLowerCase().endsWith(PROJECT_EXT)) extension = PROJECT_EXT;
        else if (fileName.toLowerCase().endsWith(BOARD_EXT)) extension = BOARD_EXT;
        if (!extension) continue;
        const base = baseNameOf(fileName, extension);
        if (!byBase.has(base)) byBase.set(base, new Set());
        byBase.get(base).add(extension);
      }
      for (const base of [...byBase.keys()].sort()) {
        const record = buildProjectRecord(current.dir, base, files);
        if (record) projects.push(record);
      }
    }
    if (current.depth >= MAX_DEPTH) continue;
    for (const name of dirs) pending.push({ dir: path.join(current.dir, name), depth: current.depth + 1 });
  }

  projects.sort((left, right) => {
    if (left.name !== right.name) return left.name < right.name ? -1 : 1;
    return left.dir < right.dir ? -1 : left.dir > right.dir ? 1 : 0;
  });
  return projects;
}
