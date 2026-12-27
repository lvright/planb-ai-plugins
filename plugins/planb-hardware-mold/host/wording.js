/**
 * 面向用户的文案净化：把内部文件名、技术名词与程序实现说法换成制造业业务说法
 */

const TEXT_RULES = [
  [/Python 辅助进程没有返回加工图结果/g, '制图环境没有返回图纸结果'],
  [/Python 辅助进程没有返回结果/g, '分析环境没有返回结果'],
  [/Python 辅助进程失败/g, '几何计算未完成'],
  [/Python 依赖缺失/g, '缺少几何计算组件'],
  [/Python 处理超时/g, '几何计算超时'],
  [/无法启动 Python/g, '无法启动几何计算环境'],
  [/写入 Python 请求失败/g, '几何计算准备失败'],
  [/找不到 Python 辅助脚本/g, '缺少几何计算组件'],
  [/找不到板件分析 Python 脚本[^。]*/g, '板件分析组件不完整，请重新安装插件后再试'],
  [/找不到加工图 Python 脚本[^。]*/g, '二维图纸组件不完整，请重新安装插件后再试'],
  [/找不到图纸转 PDF 的 Python 脚本[^。]*/g, '图纸转换组件不完整，请重新安装插件后再试'],
  [/Python 脚本/g, '几何处理组件'],
  [/缺少 Python 几何环境/g, '缺少几何分析环境'],
  [/缺少 Python 环境/g, '缺少几何分析环境'],
  [/未找到 cadquery\/OCP 的 Python 环境/g, '未找到可用的几何分析环境'],
  [/Python 未生成产品预览网格/g, '未生成产品预览网格'],
  [/Python/g, '计算环境'],
  [/cadquery \/ OCP \/ ezdxf \/ numpy/g, '三维几何与图纸组件'],
  [/cadquery\/OCP\/ezdxf\/numpy/g, '三维几何与图纸组件'],
  [/cadquery \/ OCP/g, '三维几何组件'],
  [/cadquery\/OCP/g, '三维几何组件'],
  [/planb-cadquery|fabbox-cadquery/g, '图纸与几何解析组件'],
  [/CADQuery/g, '三维几何组件'],
  [/cadquery/g, '三维几何组件'],
  [/ezdxf/g, '图纸读取组件'],
  [/matplotlib/g, '图纸渲染组件'],
  [/PyMuPDF|fitz/g, 'PDF 识别组件'],
  [/numpy/g, '计算组件'],
  [/OCP HLRBRep（可见线 VCompound \+ 轮廓线 OutLineVCompound）/g, '实体棱线投影'],
  [/OCP HLRBRep/g, '实体棱线投影'],
  [/OCC HLR 真实投影/g, '实体棱线投影'],
  [/OCC HLR/g, '实体投影'],
  [/HLR 投影/g, '投影'],
  [/HLR 加工图/g, '加工图纸'],
  [/HLR 图纸/g, '加工图纸'],
  [/HLR 等轴测投影/g, '等轴测投影'],
  [/HLR 可见线/g, '可见轮廓线'],
  [/等轴测 HLR/g, '等轴测图'],
  [/HLR/g, '投影'],
  [/OCP/g, '三维几何组件'],
  [/XCAF 命名着色装配 STEP/g, '带名称与颜色的装配模型'],
  [/XCAF 命名着色装配/g, '带名称与颜色的装配模型'],
  [/XCAF 命名装配/g, '带名称的装配模型'],
  [/XCAF 装配 STEP/g, '装配模型'],
  [/XCAF 装配/g, '装配模型'],
  [/XCAF/g, '装配'],
  [/schema 不符（应为 [^）]*）/g, '数据版本不匹配，已按可用结果继续'],
  [/schema 不符/g, '数据版本不匹配'],
  [/schema/g, '数据版本'],
  [/不是 JSON 对象/g, '内容格式不正确'],
  [/不是合法 JSON/g, '内容格式不正确'],
  [/合法 JSON/g, '正确的内容格式'],
  [/JSON 对象/g, '内容对象'],
  [/JSON/g, '数据'],
  [/parts-manifest\.json/g, '零件清单'],
  [/3d\/零件清单/g, '零件清单'],
  [/machining-plan\.json/g, '加工计划'],
  [/3d\/加工计划/g, '加工计划'],
  [/forming-plan\.json/g, '成形计划'],
  [/3d\/成形计划/g, '成形计划'],
  [/preview-meshes\.json/g, '预览网格'],
  [/assembly-report\.json/g, '装配报告'],
  [/3d\/装配报告/g, '装配报告'],
  [/01-die-assembly/g, '模具总装图'],
  [/02-strip-layout/g, '排样图'],
  [/03-punch-die-plate/g, '凸模固定板与凹模板'],
  [/04-parts-detail/g, '零件明细与技术要求'],
  [/02-process-layout/g, '成形工序与排样图'],
  [/03-working-parts/g, '工作零件图'],
  [/input-report\.md/g, '板件分析报告'],
  [/report\.json/g, '方案报告'],
  [/scheme\.md/g, '方案说明书'],
  [/report\.html/g, '方案报告'],
  [/process\.md/g, '工艺说明'],
  [/quote\.md/g, '报价单'],
  [/rfq\.md/g, '供应商询价包'],
  [/bom\.csv/g, '物料清单'],
  [/standard-parts\.csv/g, '标准件清单'],
  [/process\.csv/g, '工艺路线'],
  [/quote\.csv/g, '报价明细'],
  [/die-assembly\.step/g, '模具装配模型'],
  [/die-assembly\.stl/g, '模具装配模型'],
  [/isometric\.svg/g, '等轴测图'],
  [/profile\s*冲头/g, '异形冲头'],
  [/异形 profile/g, '异形'],
  [/profile/g, '异形'],
  [/bbox/g, '外形尺寸'],
  [/包围盒/g, '外形尺寸'],
  [/detail=machining/g, '加工级'],
  [/detail=schematic/g, '示意级'],
  [/FEA/g, '有限元仿真'],
  [/没有可用的 DIMENSION 标定，比例按单位换算；建议人工核对/g, '没有可用的尺寸标注用于比例标定，比例按图纸单位换算，建议人工核对'],
  [/未能从 DXF 标题栏识别图号/g, '未能从图纸标题栏识别图号'],
  [/未能从 DXF 识别 BOM 表[^。]*/g, '未能从图纸识别物料明细表（可能是简化文件或缺少明细信息）'],
  [/钣金视图识别失败[^。]*/g, '未能识别钣金展开视图，已按平板件近似处理'],
  [/\bDIMENSION\b/g, '尺寸标注'],
  [/minimal DXF/g, '简化二维图纸'],
  [/\bplugins\/[^\s，；）]*/g, '插件组件'],
  [/\b3D\s*/g, '三维'],
  [/\b2D\s*/g, '二维'],
  [/STEP\/STP\/IGES/g, '三维实体模型'],
  [/STEP\/IGES/g, '三维实体模型'],
  [/DXF\/DWG\/PDF/g, '二维图纸'],
  [/\bSTEP\/STL\s*/g, '三维模型'],
  [/\bDXF\/SVG\s*/g, '二维图纸'],
  [/\bPDF\/PNG\s*/g, '打印版与图片'],
  [/\bSTEP\s*/g, '三维模型'],
  [/\bSTL\s*/g, '三维模型'],
  [/\bDXF\s*/g, '二维图纸'],
  [/\bSVG\s*/g, '矢量图'],
  [/\bPDF\s*/g, '打印版'],
  [/\bPNG\s*/g, '图片'],
  [/\$INSUNITS\b/g, '图纸单位'],
]

/**
 * 把内部技术说法换成业务说法，保留数值、文件名与结论
 */
export function businessText(value) {
  let text = String(value === undefined || value === null ? '' : value)
  for (const [pattern, replacement] of TEXT_RULES) text = text.replace(pattern, replacement)
  return text
}

/**
 * 子进程或异常信息只保留可读原因，堆栈与原始输出不返回给用户
 */
export function businessError(value, fallback) {
  const raw = String(value === undefined || value === null ? '' : value).trim()
  const safeFallback = String(fallback || '操作未完成，请检查输入后重试')
  if (!raw) return safeFallback
  if (/Traceback|File "[^"]*", line|\b(?:ImportError|ModuleNotFoundError|RuntimeError|ValueError|TypeError|KeyError|Exception)\b|stderr|stdout/i.test(raw)) {
    return safeFallback
  }
  const line = raw.split(/\r?\n/)[0].trim().slice(0, 240)
  if (!line) return safeFallback
  return businessText(line)
}

/** 板厚来源的业务叫法 */
export function thicknessSourceLabel(value) {
  const labels = { input: '输入参数', drawing: '图纸标注', 'material-default': '材料默认值', '3d': '三维模型', '3d-floor': '三维底部配对面实测' }
  const key = String(value || '').trim()
  if (!key) return '未标注'
  return labels[key] || businessText(key)
}

/** 展开方式的业务叫法 */
export function flatPatternModeLabel(value, fallback) {
  const labels = { 'formed-shell-blank': '成形件按面积估算毛坯', 'bent-flat-pattern': '弯曲展开（中面展开）', 'flat-view': '平板视图' }
  const key = String(value || '').trim()
  if (labels[key]) return labels[key]
  return businessText(key || fallback || '平板视图')
}

/** 展开来源的业务叫法 */
export function flatPatternSourceLabel(value, fallback) {
  const labels = {
    'generic-drawing': '图纸主视图轮廓',
    'sheetmetal-core': '钣金视图展开',
    'sheetmetal-core/views': '钣金多视图展开',
    'sheetmetal-core/reconstruct': '钣金视图重建展开',
    'step-forming': '三维成形件分析',
  }
  const key = String(value || '').trim()
  if (labels[key]) return labels[key]
  return businessText(key || fallback || '图纸解析')
}
