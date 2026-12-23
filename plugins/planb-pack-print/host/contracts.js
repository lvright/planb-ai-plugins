/**
 * 包装印刷方案的跨模块契约。
 *
 * 宿主几何、工艺/报价与客户端预览都围绕这里的字段名协作；字段只增不改，
 * 新增字段必须同时更新本文件与 .pack 预览的降级渲染。所有长度单位 mm、
 * 金额单位 CNY、角度单位 deg（局部铰链旋转角，右手定则绕 axis）。
 */

export const PLUGIN_ID = 'planb-pack-print'
export const PLUGIN_VERSION = '0.4.0'
export const FILE_EXTENSION = 'pack'
export const DEFAULT_SUBDIR = 'pack'
export const SCENE_SCHEMA = 'planb-pack/scene/v1'
export const REPORT_SCHEMA = 'planb-pack/report/v1'
export const SPEC_SCHEMA = 'planb-pack/spec/v1'
/** 宿主对 .pack 的预览上限是 2 MB；数据应远低于该上限。 */
export const MAX_PREVIEW_BYTES = 1900 * 1024

export const PANEL_COLORS = {
  panel: '#b7cae1',
  glue: '#e3c48b',
  dust: '#9dc6b0',
  tuck: '#a8c1e6',
  lip: '#d4b7df',
  major: '#a8c1e6',
  minor: '#b1d2bf',
}

export const STAGE = {
  BODY: 'body',
  BOTTOM_MINOR: 'bottom-minor',
  BOTTOM_MAJOR: 'bottom-major',
  BOTTOM_DUST: 'bottom-dust',
  BOTTOM_TUCK: 'bottom-tuck',
  BOTTOM_LIP: 'bottom-lip',
  TOP_MINOR: 'top-minor',
  TOP_MAJOR: 'top-major',
  TOP_DUST: 'top-dust',
  TOP_TUCK: 'top-tuck',
  TOP_LIP: 'top-lip',
}

/**
 * @typedef {object} FoldNode
 * @property {string} id
 * @property {string} name
 * @property {string|null} parentId
 * @property {'panel'|'glue'|'dust'|'tuck'|'lip'|'major'|'minor'} kind
 * @property {'front'|'right'|'back'|'left'|'glue'|'top-dust'|'top-tuck'|'top-lip'|'bottom-dust'|'bottom-tuck'|'bottom-lip'|'top-major'|'top-minor'|'bottom-major'|'bottom-minor'|string} role
 * @property {number[][]} polygon 平面展开坐标 [[x,y],...]，坐标原点与 flat 相同
 * @property {{origin:[number,number,number],axis:[number,number,number]}|null} hinge 相对父节点的铰链；根节点为 null
 * @property {number} targetDeg 局部目标旋转角；根节点为 0
 * @property {string} stage 折叠阶段 id
 * @property {string} color
 * @property {number} opacity
 */

/**
 * @typedef {object} FlatSheet
 * @property {number} widthMm
 * @property {number} heightMm
 * @property {number} minX
 * @property {number} minY
 * @property {Array<{points:number[][],kind:'cut'|'crease'|'perf'|'bleed'|'glue',label?:string}>} paths
 * @property {Array<{x:number,y:number,text:string,size:number,weight:number,anchor?:string}>} labels
 * @property {Array<{x1:number,y1:number,x2:number,y2:number,offset:number,text:string,orientation:'h'|'v'}>} dims
 * @property {number[][]} bleedOutline 外接出血线（关闭折线）
 * @property {{dielineAreaMm2:number,boardAreaMm2:number,printableAreaMm2:number,glueAreaMm2:number,panelCount:number}} metrics
 */

/**
 * @typedef {object} FoldPlan
 * @property {FoldNode[]} nodes 父节点必须先于子节点出现
 * @property {Array<{id:string,label:string,start:number,end:number,description:string,nodeIds:string[]}>} stages
 * @property {{min:[number,number,number],max:[number,number,number],size:[number,number,number]}} foldedBBox
 * @property {string[]} notes
 */

/**
 * @typedef {object} BoxStructure
 * @property {string} style
 * @property {string} styleName
 * @property {string} styleCode
 * @property {'folding-carton'|'corrugated'|'flexible'|'commercial'|'label'} family
 * @property {{lengthMm:number,widthMm:number,depthMm:number,boardThicknessMm:number,innerLengthMm:number,innerWidthMm:number,innerDepthMm:number}} dimensions
 * @property {object} board
 * @property {FlatSheet} flat
 * @property {FoldPlan} fold
 * @property {{vertices:number[][],faces:number[][],bbox:{min:number[],max:number[]},triangleCount:number,vertexCount:number}} mesh 完全折合状态
 * @property {object} metrics
 */

/**
 * @typedef {object} ImpositionPlan
 * @property {{id:string,name:string,widthMm:number,heightMm:number,grainAxis:string}} parent
 * @property {{id:string,name:string,widthMm:number,heightMm:number,cols:number,rows:number,cuts:number}} printSheet
 * @property {number} piecesPerParent
 * @property {number} pieceWidthMm 含出血与间距的拼版单元宽
 * @property {number} pieceHeightMm
 * @property {number} dielineWidthMm
 * @property {number} dielineHeightMm
 * @property {number} cols
 * @property {number} rows
 * @property {number} ups
 * @property {boolean} rotated 盒型是否旋转 90°
 * @property {boolean} grainOk 纹向/楞向是否满足
 * @property {string} grainNote
 * @property {number} utilizationPct 成品刀模面积 / 印刷纸面积
 * @property {number} sheetAreaM2
 * @property {number} pieceAreaM2
 * @property {number} sheetsRequired 净印刷张数
 * @property {number} grossSheets 含放数/损耗
 * @property {number} spoilagePct
 * @property {Array<{index:number,row:number,col:number,xMm:number,yMm:number,rotated:boolean}>} placements
 * @property {object} margins {leftMm,rightMm,topMm,bottomMm,gripMm}
 * @property {object} marks 拼版标记参数
 * @property {{parentSheets:number,openingCuts:Array<{direction:'v'|'h',positionMm:number,note:string}>,instructions:string[]}} cutPlan
 * @property {Array<{id:string,name:string,ups:number,utilizationPct:number,sheets:number,grainOk:boolean}>} candidates
 * @property {string[]} warnings
 */

/**
 * @typedef {object} PrintingPlan
 * @property {string} method
 * @property {string} methodName
 * @property {string} reason
 * @property {{process:number,spots:string[],total:number,plateCount:number,description:string}} colors
 * @property {number} printSides
 * @property {number} passes
 * @property {{name:string,speedSheetsPerHour:number,hourRateCny:number,maxSheetMm:object}} press
 * @property {{coveragePct:number,grams:number,costCny:number,note:string}} ink
 * @property {{sheets:number,hours:number,costCny:number}} makeReady
 * @property {{sheets:number,hours:number,costCny:number}} run
 * @property {number} spoilagePct
 * @property {Array<{id:string,name:string,unit:string,quantity:number,amountCny:number,setupCny:number,note:string}>} finishing
 * @property {Array<{seq:number,id:string,name:string,department:string,description:string,hours:number,quantity:string,note:string}>} steps
 * @property {Array<{id:string,name:string,criterion:string,method:string,stage:string}>} qc
 * @property {{bleedMm:number,safeMm:number,guidelines:string[],minLinePt:number,barcodeQuietZoneMm:number}} artwork
 * @property {string[]} warnings
 */

/**
 * @typedef {object} CostPlan
 * @property {string} currency
 * @property {string} region
 * @property {string} regionName
 * @property {number} quantity
 * @property {Array<{id:string,group:string,name:string,quantity:number,unit:string,unitPriceCny:number,amountCny:number,note:string}>} lines
 * @property {Array<{id:string,name:string,amountCny:number,pct:number}>} groups
 * @property {number} materialCny
 * @property {number} printingCny
 * @property {number} finishingCny
 * @property {number} toolingCny
 * @property {number} laborCny
 * @property {number} packagingCny
 * @property {number} freightCny
 * @property {number} managementCny
 * @property {number} profitCny
 * @property {number} taxCny
 * @property {number} totalCny
 * @property {number} unitCny
 * @property {number} unitExTaxCny
 * @property {number} toolingPerUnitCny
 * @property {{low:number,high:number,confidence:string,note:string}} estimateRange
 * @property {object} terms
 * @property {string} quoteNo
 * @property {string[]} assumptions
 * @property {string[]} drivers
 * @property {object} bom
 */

/**
 * @typedef {object} PackScene
 * @property {string} schema
 * @property {{status:'blocked'|'review',label:string,checks:Array<{code:string,level:string,title:string,detail:string}>}} [preflight]
 * @property {string} version
 * @property {string} id
 * @property {string} name
 * @property {string} generatedAt
 * @property {object} summary
 * @property {object} spec
 * @property {BoxStructure} box
 * @property {ImpositionPlan} imposition
 * @property {PrintingPlan} printing
 * @property {Array<object>} bom
 * @property {CostPlan} cost
 * @property {Array<object>} process
 * @property {Array<{severity:string,code:string,title:string,detail:string,suggestion:string}>} risks
 * @property {string[]} assumptions
 * @property {string[]} warnings
 * @property {string[]} boundaries
 * @property {Array<{id:string,label:string,path:string,format:string}>} artifacts
 * @property {object} exportGuide
 */

/**
 * @typedef {object} ImpositionArgs
 * @property {BoxStructure} box
 * @property {object} spec
 * @property {object} catalog
 */

/**
 * @typedef {object} DielineFiles
 * @property {string} svg
 * @property {string} dxf
 * @property {{widthMm:number,heightMm:number,entityCount:number}} metrics
 */

/**
 * @typedef {object} ImpositionFiles
 * @property {string} svg
 * @property {string} dxf
 * @property {string} cuttingSvg
 * @property {{widthMm:number,heightMm:number,entityCount:number}} metrics
 */

export const SCENE_TABS = [
  { id: 'overview', label: '概览' },
  { id: '3d', label: '3D 折叠' },
  { id: '2d', label: '2D 刀模' },
  { id: 'imposition', label: '拼版开纸' },
  { id: 'printing', label: '印刷工艺' },
  { id: 'bom', label: 'BOM' },
  { id: 'quote', label: '报价' },
  { id: 'risks', label: '风险' },
]
