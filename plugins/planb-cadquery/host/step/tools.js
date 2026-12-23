/**
 * STEP 域工具定义
 */
import { TOOL_DXF_CLEAN, TOOL_STEP_HEAL, TOOL_STEP_INSPECT } from '../tool-names.js'

export const STEP_TOOL_DEFINITIONS = {}

STEP_TOOL_DEFINITIONS[TOOL_STEP_INSPECT] = {
      name: TOOL_STEP_INSPECT,
      description: '【三维模型特征识别】导入已有三维模型，返回外形尺寸、体积、实体数和加工特征清单（孔/口袋/台阶/通道/倒角/圆角，带直径、切深、外廓）。只读，不写文件。按几何规则识别：圆角、孔、口袋、台阶可信度高，通道与倒角中等；槽并入口袋，细长程度可结合外廓尺寸判断。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '三维模型文件路径（绝对路径或相对会话工作区）。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

STEP_TOOL_DEFINITIONS[TOOL_STEP_HEAL] = {
      name: TOOL_STEP_HEAL,
      description: '【三维模型几何清理】做容差修复并合并共面/共圆柱碎面，输出清理后的模型与前后对比（面、壳、实体、自由边、体积、有效性）。修完不合法、实体变少或体积漂移超过 1% 时会自动退回原几何。适合在导入外部模型作为基准或装配件之前使用。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '三维模型文件路径（绝对路径或相对会话工作区）。' },
          toleranceMm: { type: 'number', description: '缝合/修复容差，默认 0.001 mm。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 cad/healed。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

STEP_TOOL_DEFINITIONS[TOOL_DXF_CLEAN] = {
      name: TOOL_DXF_CLEAN,
      description: '【二维图纸几何清理】端点吸附（容差聚类）、重复线与圆合并、零长度与零半径实体删除、单位归一，输出清理后的二维图纸与前后对比。适合在图纸转三维之前使用，解决“看着闭合实际断开”“同一段线画两遍”“比例差 25.4 倍”等问题。只支持 DXF 图纸。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '二维图纸文件路径（绝对路径或相对会话工作区）。' },
          toleranceMm: { type: 'number', description: '端点吸附/重复判定容差，默认 0.01 mm。' },
          scaleToMm: { type: 'boolean', description: '是否按图纸单位设置换算到毫米（默认 false，只报告不缩放）。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 cad/cleaned。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }
