/**
 * 图纸 域工具定义
 */
import { TOOL_ASSEMBLY_BUILD, TOOL_DELIVER, TOOL_DRAWING_COMPARE, TOOL_DRAWING_RECONST, TOOL_DRAWING_SET, TOOL_DRAWING_VIEWS, TOOL_DXF_AUDIT, TOOL_DXF_EXTRACT, TOOL_PART_BUILD, TOOL_PART_PLAN, TOOL_PROFILE_EXTRACT, TOOL_SHEET_CENSUS } from '../tool-names.js'

export const DRAWING_TOOL_DEFINITIONS = {}

DRAWING_TOOL_DEFINITIONS[TOOL_DRAWING_SET] = {
      name: TOOL_DRAWING_SET,
      description: '【图纸集审计】扫描一整套 2D 图纸 PDF（多零件图纸集）并输出审计报告：标题栏（图号/名称/材料/比例）、零件明细表、图纸树、缺失零件图、图号冲突/借用/重复、图纸可矢量化情况与近似视图数。只读审计，不生成三维模型；结果写入会话工作区 drawing-set/，生成中文命名的《图纸集审计报告》。当用户提供整套图纸要求生成三维模型时，先调用本工具，再按明细表与比例逐件建模。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '图纸目录的绝对路径（包含 .pdf 文件），例如 /Users/me/drawings/evaporator。也可在后续版本传入单文件列表。' },
          outputSubdir: { type: 'string', description: '会话工作区内的输出子目录，默认 drawing-set。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DRAWING_VIEWS] = {
      name: TOOL_DRAWING_VIEWS,
      description: '【图纸视图提取】对单张或多张 2D 图纸 PDF 做视图分割与尺寸提取：按轮廓线宽与图框切出各视图，裁剪视图图片；用图纸标注反解每张图比例，把轮廓线段、圆孔候选与尺寸文字换算成毫米并记录为视图数据。用于逐件建模前的参数提取，不生成三维模型。输入图纸目录，可指定文件子集。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '图纸目录绝对路径（含 .pdf）。' },
          files: { type: 'array', items: { type: 'string' }, description: '可选：只处理这些文件名（如 ["02-01左集流管B.pdf"]）。' },
          outputSubdir: { type: 'string', description: '工作区输出子目录，默认 drawing-set/views。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_PART_BUILD] = {
      name: TOOL_PART_BUILD,
      description: '【逐件建模 · 参数化模板】按图纸参数用参数化模板生成零件：折弯板（宽/高/厚/折边/圆角）、口型管（宽/高/长/壁厚）、平板件、轮廓拉伸、回转、多轮廓组合与轮廓包络，自动导出三维模型、网格与预览图并做外形尺寸与质量自检。输入参数通常来自视图提取结果与明细表重量；仅用于已确认的零件族，复杂特征后续扩展。',
      parameters: {
        type: 'object',
        properties: {
          template: { type: 'string', enum: ['bent_plate', 'rect_tube', 'flat_plate', 'extrude_profile', 'revolve_profile', 'multi_profile', 'visual_hull'], description: '零件族模板。' },
          params: {
            type: 'object',
            description: '模板参数。bent_plate: width,height,thickness,flange,fillet,density；rect_tube: width,height,length,wall,slots{count,pitch,length,width},holes{count,pitch,diameter},density；flat_plate: width,height,thickness,cornerRadius,holes[{x,y,diameter}],slots[{x,y,length,width,angle}],outerSlot{length,width},density；extrude_profile: profile[[x,y],...],thickness,plane,holes[{x,y,diameter}],slots[{x,y,length,width,angle}],density；revolve_profile: profile[[r,z],...],angle,density；multi_profile: base{profile,thickness}, add[{profile,thickness,z}], subtract[{profile,thickness,z}], density；visual_hull: views[{axis:X|Y|Z, profile[[a,b],...], depth}], subtractions[{axis,profile,depth}], density。',
          },
          name: { type: 'string', description: '输出文件主文件名，请使用中文命名；未填写时按模板给出中文默认名（如 折弯板、口型管）。' },
          summary: { type: 'string', description: '交付物卡片上的一句中文说明。' },
          profileJson: { type: 'string', description: '可选：轮廓提取产出的轮廓数据文件路径；用于轮廓拉伸或多轮廓模板，自动填入外轮廓与高置信度孔/槽。' },
          minConfidence: { type: 'string', enum: ['high', 'medium', 'low'], description: '自动采纳孔的置信度要求，默认 high。' },
          includeSlots: { type: 'boolean', description: '是否自动采纳槽候选（默认 false，避免文字或尺寸线误判）。' },
          targetVolume: { type: 'number', description: '可选：目标体积（立方毫米）；多轮廓模板会组合空腔逼近该体积。' },
          bomPath: { type: 'string', description: '可选：物料清单文件路径，用于自动读取目标质量。' },
          partName: { type: 'string', description: '可选：BOM 中零件名称（用于匹配质量）。' },
          partCode: { type: 'string', description: '可选：BOM 中件号/代号。' },
        },
        required: ['template', 'params'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_ASSEMBLY_BUILD] = {
      name: TOOL_ASSEMBLY_BUILD,
      description: '【通用装配】按装配计划（零件、导入模型、方块、圆柱、球体、线性阵列与位置/旋转）装配并导出三维模型与预览图；也可用内置示例模板 core_assembly/total_assembly。报告整体外形尺寸、目标尺寸偏差、干涉快速筛查与实体干涉（可按计划标注允许的插入/接触）。装配计划不绑定具体产品，适用于任意图纸集。',
      parameters: {
        type: 'object',
        properties: {
          plan: { type: 'object', description: '通用装配计划（含间隙阈值与干涉容差）：包含名称、目标外形尺寸、允许接触或插入的零件对、干涉容差、间隙阈值与零件清单（标签、类型、尺寸或模型路径、位置、旋转、阵列）。也可以直接传计划文件路径。' },
          template: { type: 'string', enum: ['core_assembly', 'total_assembly'], description: '可选内置示例模板（核心装配/总成装配）；通用场景请用装配计划。' },
          params: { type: 'object', description: '内置示例模板参数（仅 template 使用）。' },
          name: { type: 'string', description: '输出主文件名，请使用中文命名；未填写时默认按模板给出中文名称（核心装配/总成装配）。' },
        },
        required: ['template', 'params'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_SHEET_CENSUS] = {
      name: TOOL_SHEET_CENSUS,
      description: '【图纸张次与缺页审计】解析图纸集每张 PDF 标题栏的「共N张 第M张」，按图号分组输出张次覆盖与缺页清单（例如总成图共 7 张但只有第 2 张，则缺阀装配页），用于给装配关系标注假设。只读图纸目录，报告写入 drawing-set/sheet-census，生成中文命名的《图纸张次报告》。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '图纸目录绝对路径（含 PDF）。' },
          auditJson: { type: 'string', description: '可选：图纸集审计生成的审计数据文件路径（复用图号解析）。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 drawing-set/sheet-census。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DRAWING_COMPARE] = {
      name: TOOL_DRAWING_COMPARE,
      description: '【重投影对比】把三维模型按指定视图方向做正交投影，与视图提取得到的图纸视图图片做缩放/旋转对齐，输出轮廓重合度、边线覆盖率、平均边线偏差与重投影对比图，用于发现轮廓或尺寸偏差。',
      parameters: {
        type: 'object',
        properties: {
          step: { type: 'string', description: '三维模型文件路径（工作区相对或绝对）。' },
          drawingPng: { type: 'string', description: '图纸视图图片（或整页图；建议使用已裁剪的视图图片）。' },
          direction: { type: 'string', enum: ['front', 'back', 'top', 'bottom', 'left', 'right', 'iso'], description: '投影方向，默认主视。' },
          projectionDir: { type: 'array', items: { type: 'number' }, description: '可选：直接指定投影方向向量。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 drawing-set/compare。' },
        },
        required: ['step', 'drawingPng'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_PART_PLAN] = {
      name: TOOL_PART_PLAN,
      description: '【零件计划推断】读取视图提取结果，按外包尺寸、最长尺寸、材料厚度与明细表重量推导候选零件模板（平板件、口型管、折弯板）及参数，输出中文命名的零件计划文件供人工复核后，再用零件模板工具建模。不绑定具体产品。',
      parameters: {
        type: 'object',
        properties: {
          viewsJson: { type: 'string', description: '视图数据文件路径（工作区相对或绝对）。' },
          name: { type: 'string', description: '输出计划文件名（请使用中文命名，默认取图名或「零件计划」）。' },
          material: { type: 'string', description: '标题栏材料文本，如 "3003,T1.2"，用于提取厚度。' },
          thickness: { type: 'number', description: '可选：直接给厚度。' },
          weightG: { type: 'number', description: '可选：BOM 单件重量，用于反推管壁厚。' },
          density: { type: 'number', description: '可选：材料密度 g/cm3，默认 2.7。' },
          outputSubdir: { type: 'string', description: '输出目录，默认 drawing-set/part-plans。' },
        },
        required: ['viewsJson'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DRAWING_RECONST] = {
      name: TOOL_DRAWING_RECONST,
      description: '【图纸 → 三维模型 · 确定性重建】读取 DWG/DXF/PDF（单文件或整个目录）：从图纸提取视图、轮廓、孔与尺寸，按图纸几何重建，输出每件三维模型、网格、预览图、重投影对比图与中文命名的《重建报告》（含外形尺寸、体积、轮廓重合度、假设与需人工确认项）。几何不靠模型猜测；标记为需人工确认的零件只是待确认结果，必须人工复核，不要声称已通过自检或能直接用于生产。多视图、截面扫掠、回转等策略依赖对应重建能力就绪，未就绪时会明确报错而不是猜测。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'DWG/DXF/PDF 文件或包含它们的目录（工作区相对或绝对只读路径）。' },
          part: { type: 'string', description: '可选：只重建名称/图号/文件名包含该子串的零件。' },
          parts: { type: 'array', items: { type: 'string' }, description: '可选：多个零件名/图号子串。' },
          strategy: { type: 'string', enum: ['auto', 'profile_extrude', 'multi_view', 'section_sweep', 'revolve'], description: '重建策略，默认自动（单视图轮廓拉伸）；多视图策略需要对应的重建能力已就绪。' },
          thickness: { type: 'number', description: '显式板厚 mm（优先级最高；不传时从与主视图共享尺寸的侧视图推断）。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 drawing-set/recon。' },
          formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'png'] }, description: '输出内容，默认全部（重投影对比图始终生成）。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DXF_EXTRACT] = {
      name: TOOL_DXF_EXTRACT,
      description: '【DWG/DXF 输入】读取 DWG/DXF 图纸并识别几何、标注、文字与图层，输出每张图的视图与比例数据。先确认零件名、材料、板厚与数量，再用零件计划或零件模板工具；不要用摊平线框猜测细节。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'DWG 或 DXF 文件路径，或包含它们的目录。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 drawing-set/vector。' },
          clean: { type: 'boolean', description: '提取前先做几何清理（端点吸附/去重/退化删除），默认 false。' },
          toleranceMm: { type: 'number', description: '清理容差，默认 0.01 mm；只对 clean=true 生效。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DXF_AUDIT] = {
      name: TOOL_DXF_AUDIT,
      description: '【DWG/DXF 图纸集审计】扫描目录内的 DWG/DXF 图纸：识别标题栏、明细表与视图；输出覆盖率、缺图、无明细表、无图号与失败清单。适合 DWG 图纸集，不绑定具体产品；生成中文命名的《图纸集审计报告》。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '包含 .dwg/.dxf 的目录。' },
          outputSubdir: { type: 'string', description: '工作区输出目录，默认 drawing-set/vector-audit。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_PROFILE_EXTRACT] = {
      name: TOOL_PROFILE_EXTRACT,
      description: '【通用轮廓提取】从视图图片提取最大外轮廓并换算为毫米点列，用于零件模板的轮廓拉伸与回转；矢量视图可直接取闭合轮廓；剖面视图可传 hatchMode=material 用材料剖面轮廓与空腔建模。',
      parameters: {
        type: 'object',
        properties: {
          viewsJson: { type: 'string', description: '视图数据文件路径（工作区相对或绝对）。' },
          viewIndex: { type: 'number', description: '可选：视图序号，默认取最大视图。' },
          png: { type: 'string', description: '可选：直接指定视图图片；默认使用视图数据中记录的图片。' },
          hatchMode: { type: 'string', enum: ['outer', 'material'], description: '可选：outer（默认，外轮廓）或 material（剖面视图用 HATCH 材料轮廓 + 空腔 pocket 建模）。' },
          outputSubdir: { type: 'string', description: '输出目录，默认 drawing-set/profiles。' },
        },
        required: ['viewsJson'],
        additionalProperties: false,
      },
    }

DRAWING_TOOL_DEFINITIONS[TOOL_DELIVER] = {
      name: TOOL_DELIVER,
      description: '【交付包】把当前会话工作区的 drawing-set/（审计、视图、轮廓、对比）与 cad/（零件、装配模型与预览图）中的成果收集到交付目录，生成中文命名的《交付说明》与可选压缩包。默认输出到 ~/Downloads/Planb/<name>/；禁止写入项目或会话工作区（包括工作区内的 deliverables/）。需要交付时先询问用户目标目录，用户未指定再用默认下载目录。',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '交付包名称，请使用中文，默认「图纸三维交付」。' },
          outDir: { type: 'string', description: '可选：交付包目标目录的绝对路径（包内容直接写入该目录），默认 ~/Downloads/Planb/<name>/；必须位于当前会话工作区之外。' },
        },
        additionalProperties: false,
      },
    }
