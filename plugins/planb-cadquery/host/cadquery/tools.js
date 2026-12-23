/**
 * CADQuery 域工具定义
 */
import { TOOL_GENERATE, TOOL_LOCAL, TOOL_REFERENCE } from '../tool-names.js'

export const CADQUERY_TOOL_DEFINITIONS = {}

CADQUERY_TOOL_DEFINITIONS[TOOL_GENERATE] = {
      name: TOOL_GENERATE,
      description: '【自由形状建模】按自然语言描述的几何要求生成复杂零件；交付时标注「自由形状建模」，二维工程图交给二维出图插件。建模脚本中把最终模型赋给 result，插件把三维模型、二维图纸和预览图导出到会话工作区 cad/ 目录。适用于零件、支架、外壳、板件、孔与圆角、截面图等。每个三维结果导出前都会做有效性检查：模型必须是有效实体且体积非零，否则不导出并说明原因。',
      parameters: {
        type: 'object',
        properties: {
          script: { type: 'string', description: '完整的建模脚本；cq、cadquery 与 exporters 已预置，把最终模型赋给 result。示例：result = cq.Workplane("XY").box(60, 40, 20).faces(">Z").workplane().hole(10)' },
          name: { type: 'string', description: '输出文件主文件名（不含扩展名），请使用中文命名，例如「安装板」；未填写时默认「模型」。' },
          formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'dxf', 'svg'] }, description: '需要导出的内容，默认全部；三维结果会自动附带预览图。二维截面图使用 dxf/svg。' },
          summary: { type: 'string', description: '交付物卡片上的一句中文说明。' },
          timeoutSeconds: { type: 'number', description: '可选：单次生成超时秒数（10–600）。' },
        },
        required: ['script'],
        additionalProperties: false,
      },
    }

CADQUERY_TOOL_DEFINITIONS[TOOL_LOCAL] = {
      name: TOOL_LOCAL,
      description: '【混合策略】本地参数化建模，不调用大模型。按 plate / bracket / flange / shaft / hinge 模板生成模型，输出三维模型与预览图。复杂自由形状仍用 cadquery_generate。',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['plate', 'bracket', 'flange', 'shaft', 'hinge'] },
          name: { type: 'string', description: '输出文件主文件名，请使用中文命名；未填写时默认「模型」。' },
          params: { type: 'object', description: 'plate(length,width,thickness,holes,fillet); bracket(length,width,height,thickness,holes); flange(outerDiameter,bore,thickness,boltCircle,boltDiameter,boltCount); shaft(segments); hinge(leafLength,leafWidth,thickness,gap,pinDiameter)' },
          formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'dxf', 'svg'] } },
          summary: { type: 'string', description: '交付物卡片上的一句中文说明。' },
        },
        required: ['kind'],
        additionalProperties: false,
      },
    }

CADQUERY_TOOL_DEFINITIONS[TOOL_REFERENCE] = {
      name: TOOL_REFERENCE,
      description: '返回简明的建模速查与示例，涵盖实体、板件、孔、圆角、截面（二维图纸）与装配。编写较复杂的建模内容前可先调用。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    }
