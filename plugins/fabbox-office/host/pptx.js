'use strict'

/**
 * PowerPoint 门面：生成走 bundle 的版式引擎，读取走本地 XML 解析器。
 *
 * 生成引擎在构建期打包为 host/pptx/pptx.bundle.cjs（见 scripts/build-pptx.mjs），
 * 运行时不需要 node_modules，也不调用 Office / LibreOffice。
 */

const path = require('node:path')
const { renderDeck, THEMES } = require(path.join(__dirname, 'pptx', 'pptx.bundle.cjs'))
const { readPptx } = require('./pptx-read.js')

/**
 * @param {object} spec 演示文稿规格（主题 + 幻灯片）
 * @param {object} options { theme }
 * @returns {Promise<Buffer>}
 */
async function buildPptx(spec, options = {}) {
  const bytes = await renderDeck(spec, options)
  return Buffer.from(bytes)
}

module.exports = { buildPptx, readPptx, THEMES }
