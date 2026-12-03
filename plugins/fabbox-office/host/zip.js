'use strict'

/**
 * 最小 ZIP 读写器（仅 Node 标准库）。
 *
 * Office 文件就是 ZIP 容器 + OOXML 部件：写只需 local header / central directory /
 * EOCD 三段，读只需中央目录定位后 inflate。这里刻意不支持 ZIP64 与加密，
 * 遇到时明确报错而不是生成半截文件——OOXML 包实际不会用到这两项。
 */

const zlib = require('node:zlib')

const SIG_LOCAL = 0x04034b50
const SIG_CENTRAL = 0x02014b50
const SIG_EOCD = 0x06054b50
const FLAG_UTF8 = 0x0800
const METHOD_STORE = 0
const METHOD_DEFLATE = 8
const ZIP64_MARKER = 0xffffffff
/** 读外部文件时的解压上限，防止压缩炸弹把主进程内存打满。 */
const MAX_TOTAL_BYTES = 256 * 1024 * 1024
const MAX_ENTRY_BYTES = 128 * 1024 * 1024

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[index] = value >>> 0
  }
  return table
})()

function crc32(buffer) {
  let crc = 0xffffffff
  for (let index = 0; index < buffer.length; index += 1) {
    crc = CRC_TABLE[(crc ^ buffer[index]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear())
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() / 2) & 0x1f)
  const day = (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f)
  return { time: time & 0xffff, date: day & 0xffff }
}

function toBuffer(entry) {
  if (Buffer.isBuffer(entry)) return entry
  if (entry instanceof Uint8Array) return Buffer.from(entry)
  return Buffer.from(String(entry ?? ''), 'utf8')
}

/**
 * 写出 ZIP。entries 顺序即部件顺序，调用方保持稳定顺序便于比对。
 * @param {Array<{ name: string, data: Buffer|string }>} entries
 * @returns {Buffer}
 */
function writeZip(entries) {
  if (!Array.isArray(entries) || entries.length === 0) throw new Error('ZIP 至少需要一个条目')
  const { time, date } = dosDateTime()
  const locals = []
  const centrals = []
  let offset = 0
  for (const entry of entries) {
    const name = String(entry && entry.name ? entry.name : '')
    if (!name || name.startsWith('/') || name.includes('..')) throw new Error('非法的 ZIP 条目名：' + name)
    const raw = toBuffer(entry.data)
    const crc = crc32(raw)
    let method = METHOD_DEFLATE
    let body = zlib.deflateRawSync(raw, { level: 9 })
    if (body.length >= raw.length) {
      method = METHOD_STORE
      body = raw
    }
    const nameBuffer = Buffer.from(name, 'utf8')
    const local = Buffer.alloc(30 + nameBuffer.length)
    local.writeUInt32LE(SIG_LOCAL, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(FLAG_UTF8, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt16LE(time, 10)
    local.writeUInt16LE(date, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(body.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBuffer.length, 26)
    local.writeUInt16LE(0, 28)
    nameBuffer.copy(local, 30)
    locals.push(local, body)

    const central = Buffer.alloc(46 + nameBuffer.length)
    central.writeUInt32LE(SIG_CENTRAL, 0)
    central.writeUInt16LE(0x0314, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(FLAG_UTF8, 8)
    central.writeUInt16LE(method, 10)
    central.writeUInt16LE(time, 12)
    central.writeUInt16LE(date, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(body.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBuffer.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)
    nameBuffer.copy(central, 46)
    centrals.push(central)
    offset += local.length + body.length
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(SIG_EOCD, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralSize, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)
  return Buffer.concat([...locals, ...centrals, eocd])
}

function findEocd(buffer) {
  const floor = Math.max(0, buffer.length - 0xffff - 22)
  for (let index = buffer.length - 22; index >= floor; index -= 1) {
    if (buffer.readUInt32LE(index) === SIG_EOCD) return index
  }
  return -1
}

/**
 * 读取中央目录（不解压）。用于结构校验与按需读取。
 * @returns {Array<{ name: string, method: number, compressedSize: number, size: number, crc: number, localOffset: number, flags: number }>}
 */
function listZip(buffer) {
  if (!Buffer.isBuffer(buffer)) throw new Error('ZIP 输入必须是 Buffer')
  const eocd = findEocd(buffer)
  if (eocd < 0) throw new Error('不是有效的 ZIP：找不到中央目录结尾')
  const count = buffer.readUInt16LE(eocd + 10)
  const centralOffset = buffer.readUInt32LE(eocd + 16)
  if (centralOffset === ZIP64_MARKER || count === 0xffff) throw new Error('不支持 ZIP64 包')
  const entries = []
  let offset = centralOffset
  for (let index = 0; index < count; index += 1) {
    if (offset + 46 > buffer.length) throw new Error('ZIP 中央目录被截断')
    if (buffer.readUInt32LE(offset) !== SIG_CENTRAL) throw new Error('ZIP 中央目录签名不匹配')
    const flags = buffer.readUInt16LE(offset + 8)
    const method = buffer.readUInt16LE(offset + 10)
    const crc = buffer.readUInt32LE(offset + 16)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const size = buffer.readUInt32LE(offset + 24)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength)
    if (compressedSize === ZIP64_MARKER || size === ZIP64_MARKER || localOffset === ZIP64_MARKER) {
      throw new Error('不支持 ZIP64 条目：' + name)
    }
    entries.push({ name, method, compressedSize, size, crc, localOffset, flags })
    offset += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

/**
 * 解压全部部件。返回 Map<部件名, Buffer>。
 * @returns {Map<string, Buffer>}
 */
function readZip(buffer) {
  const out = new Map()
  const entries = listZip(buffer)
  const total = entries.reduce((sum, entry) => sum + entry.size, 0)
  if (total > MAX_TOTAL_BYTES) throw new Error('ZIP 解压后总大小超过 ' + Math.round(MAX_TOTAL_BYTES / 1024 / 1024) + ' MB，已拒绝读取')
  for (const entry of entries) {
    if (entry.flags & 0x0001) throw new Error('ZIP 条目已加密，不支持：' + entry.name)
    const header = entry.localOffset
    if (header + 30 > buffer.length || buffer.readUInt32LE(header) !== SIG_LOCAL) {
      throw new Error('ZIP 本地文件头损坏：' + entry.name)
    }
    const nameLength = buffer.readUInt16LE(header + 26)
    const extraLength = buffer.readUInt16LE(header + 28)
    const start = header + 30 + nameLength + extraLength
    const end = start + entry.compressedSize
    if (end > buffer.length) throw new Error('ZIP 条目被截断：' + entry.name)
    if (entry.size > MAX_ENTRY_BYTES) throw new Error('ZIP 条目过大：' + entry.name)
    const body = buffer.subarray(start, end)
    let data
    if (entry.method === METHOD_STORE) data = Buffer.from(body)
    else if (entry.method === METHOD_DEFLATE) data = zlib.inflateRawSync(body)
    else throw new Error('不支持的 ZIP 压缩方法 ' + entry.method + '：' + entry.name)
    if (data.length !== entry.size) throw new Error('ZIP 条目长度不符：' + entry.name)
    if (crc32(data) !== entry.crc) throw new Error('ZIP 条目 CRC 校验失败：' + entry.name)
    out.set(entry.name, data)
  }
  return out
}

module.exports = { writeZip, readZip, listZip, crc32 }
