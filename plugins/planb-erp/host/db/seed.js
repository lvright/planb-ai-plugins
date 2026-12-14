/**
 * 演示数据种子：一家 2026 年启用、以智能控制设备为主业的制造企业。
 *
 * 种植顺序：基础资料与科目 → 期初余额、期初库存、期初应收应付与固定资产 →
 * 1-11 月已结账的历史业务 → 12 月未结账的当前业务。
 * 历史凭证与业务单据由同一组数字生成，因此总账、报表、账龄、库存金额互相勾稽。
 */
import {
  addDays, addPeriod, all, get, nextNumber, nowStamp, periodEnd, periodOfDate,
  periodStart, round2, run, text, today, transaction,
} from '../services/common.js'
import { postAutoVoucher } from '../services/voucher.js'

const ACCOUNTS = [
  ['1001', '库存现金', '', '资产', 'debit', 1, 1],
  ['1002', '银行存款', '', '资产', 'debit', 1, 0],
  ['100201', '工商银行基本户', '1002', '资产', 'debit', 2, 1],
  ['100202', '招商银行一般户', '1002', '资产', 'debit', 2, 1],
  ['1121', '应收票据', '', '资产', 'debit', 1, 1],
  ['1122', '应收账款', '', '资产', 'debit', 1, 1],
  ['1123', '预付账款', '', '资产', 'debit', 1, 1],
  ['1131', '其他应收款', '', '资产', 'debit', 1, 1],
  ['1231', '坏账准备', '', '资产', 'credit', 1, 1],
  ['1402', '在途物资', '', '资产', 'debit', 1, 1],
  ['1403', '原材料', '', '资产', 'debit', 1, 1],
  ['1405', '库存商品', '', '资产', 'debit', 1, 1],
  ['1408', '委托加工物资', '', '资产', 'debit', 1, 1],
  ['1411', '周转材料', '', '资产', 'debit', 1, 1],
  ['1471', '存货跌价准备', '', '资产', 'credit', 1, 1],
  ['1501', '长期股权投资', '', '资产', 'debit', 1, 1],
  ['1601', '固定资产', '', '资产', 'debit', 1, 1],
  ['1602', '累计折旧', '', '资产', 'credit', 1, 1],
  ['1604', '在建工程', '', '资产', 'debit', 1, 1],
  ['1606', '固定资产清理', '', '资产', 'debit', 1, 1],
  ['1701', '无形资产', '', '资产', 'debit', 1, 1],
  ['1702', '累计摊销', '', '资产', 'credit', 1, 1],
  ['1801', '长期待摊费用', '', '资产', 'debit', 1, 1],
  ['2001', '短期借款', '', '负债', 'credit', 1, 1],
  ['2201', '应付票据', '', '负债', 'credit', 1, 1],
  ['2202', '应付账款', '', '负债', 'credit', 1, 1],
  ['2203', '预收账款', '', '负债', 'credit', 1, 1],
  ['2211', '应付职工薪酬', '', '负债', 'credit', 1, 0],
  ['221101', '工资', '2211', '负债', 'credit', 2, 1],
  ['221102', '社会保险费', '2211', '负债', 'credit', 2, 1],
  ['221103', '住房公积金', '2211', '负债', 'credit', 2, 1],
  ['221104', '职工福利费', '2211', '负债', 'credit', 2, 1],
  ['2221', '应交税费', '', '负债', 'credit', 1, 0],
  ['222101', '应交增值税', '2221', '负债', 'credit', 2, 0],
  ['22210101', '进项税额', '222101', '负债', 'debit', 3, 1],
  ['22210102', '销项税额', '222101', '负债', 'credit', 3, 1],
  ['22210103', '转出未交增值税', '222101', '负债', 'debit', 3, 1],
  ['22210104', '未交增值税', '222101', '负债', 'credit', 3, 1],
  ['222102', '应交城市维护建设税', '2221', '负债', 'credit', 2, 1],
  ['222103', '应交教育费附加', '2221', '负债', 'credit', 2, 1],
  ['222104', '应交地方教育附加', '2221', '负债', 'credit', 2, 1],
  ['222105', '应交企业所得税', '2221', '负债', 'credit', 2, 1],
  ['222106', '应交个人所得税', '2221', '负债', 'credit', 2, 1],
  ['2231', '应付利息', '', '负债', 'credit', 1, 1],
  ['2241', '其他应付款', '', '负债', 'credit', 1, 1],
  ['2501', '长期借款', '', '负债', 'credit', 1, 1],
  ['2701', '长期应付款', '', '负债', 'credit', 1, 1],
  ['4001', '实收资本', '', '权益', 'credit', 1, 1],
  ['4002', '资本公积', '', '权益', 'credit', 1, 1],
  ['4101', '盈余公积', '', '权益', 'credit', 1, 1],
  ['4103', '本年利润', '', '权益', 'credit', 1, 1],
  ['4104', '利润分配', '', '权益', 'credit', 1, 0],
  ['410401', '未分配利润', '4104', '权益', 'credit', 2, 1],
  ['5001', '生产成本', '', '成本', 'debit', 1, 1],
  ['5101', '制造费用', '', '成本', 'debit', 1, 1],
  ['6001', '主营业务收入', '', '收入', 'credit', 1, 1],
  ['6051', '其他业务收入', '', '收入', 'credit', 1, 1],
  ['6111', '投资收益', '', '收入', 'credit', 1, 1],
  ['6301', '营业外收入', '', '收入', 'credit', 1, 1],
  ['6401', '主营业务成本', '', '费用', 'debit', 1, 1],
  ['6402', '其他业务成本', '', '费用', 'debit', 1, 1],
  ['6403', '税金及附加', '', '费用', 'debit', 1, 0],
  ['640301', '城市维护建设税', '6403', '费用', 'debit', 2, 1],
  ['640302', '教育费附加', '6403', '费用', 'debit', 2, 1],
  ['640303', '地方教育附加', '6403', '费用', 'debit', 2, 1],
  ['6601', '销售费用', '', '费用', 'debit', 1, 0],
  ['660101', '工资', '6601', '费用', 'debit', 2, 1],
  ['660102', '差旅费', '6601', '费用', 'debit', 2, 1],
  ['660103', '业务招待费', '6601', '费用', 'debit', 2, 1],
  ['660104', '广告宣传费', '6601', '费用', 'debit', 2, 1],
  ['660105', '运输费', '6601', '费用', 'debit', 2, 1],
  ['660106', '折旧费', '6601', '费用', 'debit', 2, 1],
  ['6602', '管理费用', '', '费用', 'debit', 1, 0],
  ['660201', '工资', '6602', '费用', 'debit', 2, 1],
  ['660202', '社会保险费', '6602', '费用', 'debit', 2, 1],
  ['660203', '折旧费', '6602', '费用', 'debit', 2, 1],
  ['660204', '办公费', '6602', '费用', 'debit', 2, 1],
  ['660205', '房租物业', '6602', '费用', 'debit', 2, 1],
  ['660206', '差旅费', '6602', '费用', 'debit', 2, 1],
  ['660207', '业务招待费', '6602', '费用', 'debit', 2, 1],
  ['660209', '水电费', '6602', '费用', 'debit', 2, 1],
  ['660210', '其他', '6602', '费用', 'debit', 2, 1],
  ['6603', '财务费用', '', '费用', 'debit', 1, 0],
  ['660301', '利息支出', '6603', '费用', 'debit', 2, 1],
  ['660302', '手续费', '6603', '费用', 'debit', 2, 1],
  ['6604', '研发费用', '', '费用', 'debit', 1, 0],
  ['660401', '人员人工', '6604', '费用', 'debit', 2, 1],
  ['660402', '直接投入', '6604', '费用', 'debit', 2, 1],
  ['6711', '营业外支出', '', '费用', 'debit', 1, 1],
  ['6801', '所得税费用', '', '费用', 'debit', 1, 1],
]

const VOUCHER_TYPES = [
  ['记', '记账凭证', 'all', '记', 'active', 1],
  ['收', '收款凭证', 'debit', '收', 'active', 2],
  ['付', '付款凭证', 'credit', '付', 'active', 3],
  ['转', '转账凭证', 'all', '转', 'active', 4],
]

const CASH_FLOW_ITEMS = [
  ['CF01', '销售商品、提供劳务收到的现金', '经营', 'in'],
  ['CF02', '收到的税费返还', '经营', 'in'],
  ['CF03', '收到其他与经营活动有关的现金', '经营', 'in'],
  ['CF04', '购买商品、接受劳务支付的现金', '经营', 'out'],
  ['CF05', '支付给职工以及为职工支付的现金', '经营', 'out'],
  ['CF06', '支付的各项税费', '经营', 'out'],
  ['CF07', '支付其他与经营活动有关的现金', '经营', 'out'],
  ['CF08', '购建固定资产、无形资产和其他长期资产支付的现金', '投资', 'out'],
  ['CF09', '处置固定资产、无形资产和其他长期资产收回的现金净额', '投资', 'in'],
  ['CF10', '吸收投资收到的现金', '筹资', 'in'],
  ['CF11', '取得借款收到的现金', '筹资', 'in'],
  ['CF12', '偿还债务支付的现金', '筹资', 'out'],
  ['CF13', '分配股利、利润或偿付利息支付的现金', '筹资', 'out'],
]

const DEPARTMENTS = [
  ['D01', '总经办', '', '李国强', 'CC-001'],
  ['D02', '财务部', '', '张慧', 'CC-002'],
  ['D03', '销售部', '', '陈峰', 'CC-003'],
  ['D04', '采购部', '', '赵刚', 'CC-004'],
  ['D05', '生产部', '', '周强', 'CC-005'],
  ['D06', '研发部', '', '郑伟', 'CC-006'],
  ['D07', '仓储部', '', '马涛', 'CC-007'],
  ['D08', '质检部', '', '吴芳', 'CC-008'],
]

const EMPLOYEES = [
  ['E001', '李国强', 'D01', '总经理', 45000],
  ['E002', '张慧', 'D02', '财务经理', 28000],
  ['E003', '王敏', 'D02', '总账会计', 15000],
  ['E004', '刘洋', 'D02', '出纳', 11000],
  ['E005', '陈峰', 'D03', '销售总监', 22000],
  ['E006', '李婷', 'D03', '销售经理', 14000],
  ['E007', '王磊', 'D03', '销售经理', 14000],
  ['E008', '赵刚', 'D04', '采购经理', 20000],
  ['E009', '刘敏', 'D04', '采购专员', 11000],
  ['E010', '周强', 'D05', '生产经理', 20000],
  ['E011', '孙浩', 'D05', '车间主任', 15000],
  ['E012', '郑伟', 'D06', '研发经理', 25000],
  ['E013', '吴芳', 'D08', '质量工程师', 12000],
  ['E014', '马涛', 'D07', '仓储主管', 10000],
  ['E015', '何军', 'D05', '装配技工', 8000],
  ['E016', '徐亮', 'D05', '装配技工', 8000],
  ['E017', '杨帆', 'D05', 'SMT 操作员', 7500],
  ['E018', '罗静', 'D05', '测试员', 7500],
]

const CUSTOMERS = [
  ['C-001', '深圳华远智造科技有限公司', '华远智造', '战略客户', '91440300MA5F1A2B3C', '周明', '13800138001', '深圳市南山区科技园北区', 2000000, 45, '陈峰'],
  ['C-002', '东莞锐科电子有限公司', '锐科电子', '重点客户', '91441900MA4W2C3D4E', '林珊', '13800138002', '东莞市松山湖园区工业北路', 1500000, 30, '李婷'],
  ['C-003', '佛山汇成自动化设备有限公司', '汇成自动化', '重点客户', '91440600MA51E4F5G6', '黄志强', '13800138003', '佛山市南海区狮山镇', 1200000, 30, '陈峰'],
  ['C-004', '苏州恒力装备制造有限公司', '恒力装备', '战略客户', '91320500MA1H6J7K8L', '沈国平', '13800138004', '苏州市吴中区木渎镇', 1800000, 60, '王磊'],
  ['C-005', '广州明远新能源科技有限公司', '明远新能源', '成长客户', '91440100MA59M9N1P2', '陈晓东', '13800138005', '广州市黄埔区科学城', 900000, 30, '李婷'],
  ['C-006', '宁波德立机械有限公司', '德立机械', '成长客户', '91330200MA2Q3R4S5T', '胡斌', '13800138006', '宁波市鄞州区姜山镇', 800000, 30, '王磊'],
  ['C-007', '上海景行智能科技有限公司', '景行智能', '重点客户', '91310100MA1U6V7W8X', '顾晓雯', '13800138007', '上海市闵行区莘庄工业区', 1000000, 45, '陈峰'],
  ['C-008', '惠州联创电子有限公司', '联创电子', '普通客户', '91441300MA4Y9Z1A2B', '赖建平', '13800138008', '惠州市仲恺高新区', 600000, 30, '李婷'],
]

const SUPPLIERS = [
  ['S-001', '宝钢金属材料有限公司', '宝钢金属', '原材料供应商', '913100001000123456', '张伟', '13900139001', '上海市宝山区同济路', 45, '赵刚'],
  ['S-002', '台达电子（东莞）有限公司', '台达电子', '电子件供应商', '914419007654321098', '刘敏', '13900139002', '东莞市石碣镇', 30, '刘敏'],
  ['S-003', '立讯精密工业股份有限公司', '立讯精密', '线束连接器', '914403007123456789', '周强', '13900139003', '深圳市宝安区沙井街道', 30, '赵刚'],
  ['S-004', '深圳华强电子元器件有限公司', '华强电子', '电子件供应商', '914403001234567890', '王芳', '13900139004', '深圳市福田区华强北', 30, '刘敏'],
  ['S-005', '佛山金钰五金制品有限公司', '金钰五金', '结构件供应商', '914406005678901234', '李军', '13900139005', '佛山市顺德区北滘镇', 30, '赵刚'],
  ['S-006', '广州顺捷物流有限公司', '顺捷物流', '物流服务', '914401003456789012', '陈丽', '13900139006', '广州市白云区太和镇', 15, '刘敏'],
]

const MATERIALS = [
  ['RM-AL-001', '6061 铝板', '2.0mm 1220x2440', '原材料', 'kg', 3000, 20000, 26, 0, 13],
  ['RM-ST-002', '304 不锈钢板', '1.5mm 1220x2440', '原材料', 'kg', 4000, 24000, 18, 0, 13],
  ['RM-PCB-003', '控制主板', '四层板 180x120', '原材料', 'pcs', 800, 6000, 32, 0, 13],
  ['RM-CHIP-004', 'MCU 芯片', 'STM32F407', '原材料', 'pcs', 1500, 10000, 18.5, 0, 13],
  ['RM-CON-005', '接线端子', '4P 5.08mm', '原材料', 'pcs', 5000, 50000, 2.4, 0, 13],
  ['RM-PWR-006', '开关电源', '24V 5A 导轨式', '原材料', 'pcs', 300, 3000, 68, 0, 13],
  ['RM-SCR-007', '不锈钢螺钉', 'M3x8 十字', '原材料', 'pcs', 20000, 200000, 0.12, 0, 13],
  ['RM-CABLE-008', '线束', '600mm 8 芯', '原材料', 'pcs', 1000, 20000, 16, 0, 13],
  ['RM-HEAT-009', '铝散热片', '60x60x20', '原材料', 'pcs', 1000, 8000, 4.5, 0, 13],
  ['RM-FAN-010', '轴流风扇', '12V 80mm', '原材料', 'pcs', 500, 5000, 22, 0, 13],
  ['FG-CTRL-101', '智能控制柜', 'QK-800', '成品', 'set', 10, 200, 0, 46000, 13],
  ['FG-BOX-102', '配电箱', 'PX-400', '成品', 'set', 15, 300, 0, 12600, 13],
  ['FG-PANEL-103', '触控操作面板', 'TP-10', '成品', 'set', 20, 400, 0, 7800, 13],
  ['FG-HARNESS-104', '定制线束组件', 'HC-600', '成品', 'set', 30, 500, 0, 980, 13],
  ['FG-MOD-105', '数据采集模块', 'DAQ-16', '成品', 'set', 10, 200, 0, 5600, 13],
  ['FG-CAB-106', '机柜组件', '2U 标准', '成品', 'set', 10, 200, 0, 2200, 13],
]

const WAREHOUSES = [
  ['WH-A', '主料仓', '一号厂房一层', '马涛'],
  ['WH-B', '成品仓', '二号厂房一层', '马涛'],
  ['WH-C', '车间线边仓', '一号厂房装配线', '孙浩'],
]

const OPENING_STOCK = [
  ['RM-AL-001', 'WH-A', 9000, 26],
  ['RM-ST-002', 'WH-A', 18000, 18],
  ['RM-PCB-003', 'WH-A', 5000, 32],
  ['RM-CHIP-004', 'WH-A', 8000, 18.5],
  ['RM-CON-005', 'WH-A', 40000, 2.4],
  ['RM-PWR-006', 'WH-A', 2000, 68],
  ['RM-SCR-007', 'WH-A', 150000, 0.12],
  ['RM-CABLE-008', 'WH-A', 10650, 16],
  ['FG-CTRL-101', 'WH-B', 40, 28000],
  ['FG-BOX-102', 'WH-B', 60, 8600],
  ['FG-PANEL-103', 'WH-B', 100, 4500],
  ['FG-HARNESS-104', 'WH-B', 100, 496],
]

const OPENING_BALANCES = [
  ['1001', 86500, 0],
  ['100201', 3200000, 0],
  ['100202', 1660000, 0],
  ['1122', 1842300, 0],
  ['1123', 120000, 0],
  ['1131', 68000, 0],
  ['1403', 1286400, 0],
  ['1405', 2135600, 0],
  ['1601', 8600000, 0],
  ['1602', 0, 2148000],
  ['1701', 600000, 0],
  ['1702', 0, 90000],
  ['2001', 0, 2000000],
  ['2202', 0, 1568400],
  ['221101', 0, 286000],
  ['22210104', 0, 138600],
  ['2241', 0, 95000],
  ['4001', 0, 10000000],
  ['4101', 0, 500000],
  ['410401', 0, 2772800],
]

const OPENING_AR = [
  ['AR-2025-0001', 'C-001', 620000, '2026-01-15'],
  ['AR-2025-0002', 'C-002', 480000, '2026-01-20'],
  ['AR-2025-0003', 'C-003', 392300, '2025-12-28'],
  ['AR-2025-0004', 'C-004', 350000, '2026-02-05'],
]

const OPENING_AP = [
  ['AP-2025-0001', 'S-001', 700000, '2026-01-10'],
  ['AP-2025-0002', 'S-002', 468400, '2026-01-18'],
  ['AP-2025-0003', 'S-003', 400000, '2026-01-25'],
]

const ASSETS = [
  ['FA-2023-001', 'SMT 贴片机', '机器设备', 'D05', '一号厂房 SMT 线', '2023-03-15', 3200000, 5, 120, 'straight', 850000, 2350000],
  ['FA-2023-002', '数控折弯机', '机器设备', 'D05', '一号厂房钣金区', '2023-06-20', 1200000, 5, 120, 'straight', 268000, 932000],
  ['FA-2024-001', '激光切割机', '机器设备', 'D05', '一号厂房钣金区', '2024-01-10', 2100000, 5, 120, 'straight', 470000, 1630000],
  ['FA-2024-002', '装配线传送系统', '机器设备', 'D05', '二号厂房装配线', '2024-04-18', 1500000, 5, 96, 'straight', 348000, 1152000],
  ['FA-2025-001', '成品检测试验台', '电子设备', 'D08', '质检实验室', '2025-01-05', 600000, 5, 60, 'straight', 212000, 388000],
]

const BOMS = [
  ['BOM-CTRL-01', '智能控制柜 QK-800', 'FG-CTRL-101', 'A', 1, [
    ['RM-AL-001', 12, 0.03], ['RM-ST-002', 6, 0.02], ['RM-PCB-003', 1, 0.01],
    ['RM-CHIP-004', 2, 0.005], ['RM-CON-005', 4, 0.01], ['RM-PWR-006', 1, 0],
    ['RM-CABLE-008', 2, 0.01], ['RM-SCR-007', 40, 0.03], ['RM-HEAT-009', 1, 0],
    ['RM-FAN-010', 2, 0],
  ]],
  ['BOM-BOX-01', '配电箱 PX-400', 'FG-BOX-102', 'A', 1, [
    ['RM-AL-001', 8, 0.03], ['RM-ST-002', 10, 0.02], ['RM-PCB-003', 1, 0.01],
    ['RM-CON-005', 6, 0.01], ['RM-SCR-007', 30, 0.03],
  ]],
  ['BOM-PANEL-01', '触控操作面板 TP-10', 'FG-PANEL-103', 'A', 1, [
    ['RM-PCB-003', 1, 0.01], ['RM-CHIP-004', 2, 0.005], ['RM-CON-005', 2, 0.01],
    ['RM-CABLE-008', 1, 0.01], ['RM-SCR-007', 8, 0.03],
  ]],
  ['BOM-HARNESS-01', '定制线束组件 HC-600', 'FG-HARNESS-104', 'A', 1, [
    ['RM-CABLE-008', 2, 0.01], ['RM-CON-005', 2, 0.01], ['RM-SCR-007', 10, 0.03],
  ]],
]

const MONTH_REVENUE = [1620000, 1480000, 1860000, 1920000, 1780000, 2020000, 1880000, 1950000, 2120000, 2040000, 2180000]

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  const result = run(db, sql, keys.map((key) => data[key]))
  return Number(result.lastInsertRowid)
}

function idOf(db, table, column, value) {
  const row = get(db, 'SELECT id FROM ' + table + ' WHERE ' + column + ' = ?', [value])
  if (!row) throw new Error('演示数据缺少 ' + table + '.' + column + '=' + value)
  return Number(row.id)
}

function splitAmount(total, weights) {
  const amount = round2(total)
  const sumWeights = weights.reduce((sum, item) => sum + item, 0) || 1
  const parts = weights.map((weight) => round2(amount * weight / sumWeights))
  const diff = round2(amount - parts.reduce((sum, item) => sum + item, 0))
  if (parts.length) parts[parts.length - 1] = round2(parts[parts.length - 1] + diff)
  return parts
}

function stockRow(db, materialId, warehouseId) {
  return get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [materialId, warehouseId])
}

function addMovement(db, input) {
  insert(db, 'inventory_movements', {
    number: text(input.number),
    date: input.date,
    period: periodOfDate(input.date),
    type: input.type,
    material_id: Number(input.material_id),
    warehouse_id: Number(input.warehouse_id),
    qty: round2(input.qty),
    unit_cost: round2(input.unit_cost),
    amount: round2(input.amount),
    source_type: text(input.source_type),
    source_id: input.source_id || null,
    batch: text(input.batch),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
}

function stockIn(db, materialId, warehouseId, qty, unitCost, input = {}) {
  const amount = round2(input.amount !== undefined ? input.amount : qty * unitCost)
  const existing = stockRow(db, materialId, warehouseId)
  if (!existing) {
    insert(db, 'inventory_stock', {
      material_id: materialId, warehouse_id: warehouseId, qty: round2(qty), cost_amount: amount,
      avg_cost: round2(unitCost), updated_at: nowStamp(),
    })
  } else {
    const totalQty = round2(existing.qty + qty)
    const totalCost = round2(existing.cost_amount + amount)
    run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
      totalQty, totalCost, totalQty > 0 ? round2(totalCost / totalQty) : 0, nowStamp(), existing.id,
    ])
  }
  addMovement(db, { ...input, material_id: materialId, warehouse_id: warehouseId, qty, unit_cost: qty > 0 ? round2(amount / qty) : unitCost, amount, type: input.type || 'in' })
  return amount
}

/**
 * 从某个仓库的物料池里按库存金额比例出库指定金额，返回实际出库明细。
 * 按金额而不是数量出库，能让演示数据的库存金额与总账严格勾稽。
 */
function stockOutAmount(db, warehouseId, category, amount, input = {}) {
  const target = round2(amount)
  const rows = all(db, `SELECT s.*, m.code, m.name FROM inventory_stock s
    JOIN materials m ON m.id = s.material_id
    WHERE s.warehouse_id = ? AND m.category = ? AND s.cost_amount > 0
    ORDER BY s.id`, [warehouseId, category])
  const available = rows.reduce((sum, row) => round2(sum + Number(row.cost_amount)), 0)
  if (available <= 0) throw new Error('库存不足：' + category + ' 无可出库金额。')
  const takeTotal = Math.min(target, available)
  const parts = splitAmount(takeTotal, rows.map((row) => Number(row.cost_amount)))
  const movements = []
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]
    const part = parts[index]
    if (part <= 0) continue
    const avg = Number(row.avg_cost) || 0
    const qty = avg > 0 ? round2(part / avg) : 0
    const actual = round2(part)
    run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, updated_at = ? WHERE id = ?', [
      round2(Math.max(0, Number(row.qty) - qty)), round2(Math.max(0, Number(row.cost_amount) - actual)), nowStamp(), row.id,
    ])
    addMovement(db, {
      ...input, material_id: Number(row.material_id), warehouse_id: warehouseId, qty: -qty,
      unit_cost: avg, amount: -actual, type: input.type || 'out',
    })
    movements.push({ material_id: Number(row.material_id), code: row.code, name: row.name, qty, unit_cost: avg, amount: actual })
  }
  return { amount: round2(movements.reduce((sum, item) => round2(sum + item.amount), 0)), movements }
}

function stockInWeights(db, warehouseId, category, amount, weights, unitCostOf, input = {}) {
  const rows = all(db, 'SELECT * FROM materials WHERE category = ? ORDER BY id', [category])
  const selected = rows.filter((row) => weights[row.code] !== undefined)
  const parts = splitAmount(amount, selected.map((row) => weights[row.code]))
  const movements = []
  for (let index = 0; index < selected.length; index += 1) {
    const row = selected[index]
    const part = parts[index]
    if (part <= 0) continue
    const unitCost = unitCostOf ? unitCostOf(row) : Number(row.purchase_price) || 1
    const qty = unitCost > 0 ? round2(part / unitCost) : 0
    stockIn(db, Number(row.id), warehouseId, qty, unitCost, { ...input, amount: part })
    movements.push({ material_id: Number(row.id), code: row.code, name: row.name, qty, unit_cost: unitCost, amount: part })
  }
  return { amount: round2(parts.reduce((sum, item) => sum + item, 0)), movements }
}

function createReceivableRow(db, input) {
  return insert(db, 'receivables', {
    number: input.number,
    date: input.date,
    period: periodOfDate(input.date),
    customer_id: Number(input.customer_id),
    source_type: text(input.source_type, 'sales_invoice'),
    source_id: input.source_id || null,
    currency: 'CNY',
    amount: round2(input.amount),
    tax_amount: round2(input.tax_amount),
    received_amount: round2(input.received_amount || 0),
    balance: round2(input.balance !== undefined ? input.balance : input.amount),
    due_date: text(input.due_date),
    status: text(input.status, 'open'),
    salesman: text(input.salesman),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
}

function createPayableRow(db, input) {
  return insert(db, 'payables', {
    number: input.number,
    date: input.date,
    period: periodOfDate(input.date),
    supplier_id: Number(input.supplier_id),
    source_type: text(input.source_type, 'purchase_invoice'),
    source_id: input.source_id || null,
    currency: 'CNY',
    amount: round2(input.amount),
    tax_amount: round2(input.tax_amount),
    paid_amount: round2(input.paid_amount || 0),
    balance: round2(input.balance !== undefined ? input.balance : input.amount),
    due_date: text(input.due_date),
    status: text(input.status, 'open'),
    buyer: text(input.buyer),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
}

function recalcStock(db) {
  const rows = all(db, 'SELECT material_id, warehouse_id, SUM(qty) AS qty, SUM(amount) AS amount FROM inventory_movements GROUP BY material_id, warehouse_id')
  run(db, 'DELETE FROM inventory_stock')
  for (const row of rows) {
    const qty = round2(row.qty)
    const amount = round2(row.amount)
    insert(db, 'inventory_stock', {
      material_id: Number(row.material_id), warehouse_id: Number(row.warehouse_id), qty,
      cost_amount: amount, avg_cost: qty > 0 ? round2(amount / qty) : 0, updated_at: nowStamp(),
    })
  }
}

function seedCore(db) {
  insert(db, 'company', {
    id: 1, code: 'QIMING', name: '深圳启明精密制造有限公司', short_name: '启明精密',
    tax_no: '91440300MA5G8H2J4K', address: '深圳市宝安区新桥街道创新科技园 6 栋',
    phone: '0755-2666 8899', legal_person: '李国强', industry: '智能控制设备制造',
    base_currency: 'CNY', start_period: '2026-01', current_period: '2026-12', fiscal_year: 2026,
    invoice_title: '深圳启明精密制造有限公司', bank_name: '中国工商银行深圳新桥支行',
    bank_account: '6222 0210 0100 6688 991', updated_at: nowStamp(),
  })
  for (const item of VOUCHER_TYPES) insert(db, 'voucher_types', { code: item[0], name: item[1], direction: item[2], prefix: item[3], status: item[4], sort: item[5] })
  for (const item of CASH_FLOW_ITEMS) insert(db, 'cash_flow_items', { code: item[0], name: item[1], category: item[2], direction: item[3] })
  for (const item of DEPARTMENTS) insert(db, 'departments', { code: item[0], name: item[1], parent_id: null, manager: item[3], cost_center: item[4] })
  for (const item of EMPLOYEES) {
    insert(db, 'employees', {
      code: item[0], name: item[1], department_id: idOf(db, 'departments', 'code', item[2]), position: item[3],
      phone: '135' + item[0].slice(1) + '8866', join_date: '2022-03-01', base_salary: item[4], status: 'active',
      bank_account: '6222 0201 0200 ' + item[0].slice(1) + ' 3355',
    })
  }
  for (const item of CUSTOMERS) {
    insert(db, 'customers', {
      code: item[0], name: item[1], short_name: item[2], category: item[3], tax_no: item[4], contact: item[5],
      phone: item[6], address: item[7], credit_limit: item[8], credit_days: item[9], currency: 'CNY',
      salesman: item[10], status: 'active', email: item[0].toLowerCase() + '@example.com',
    })
  }
  for (const item of SUPPLIERS) {
    insert(db, 'suppliers', {
      code: item[0], name: item[1], short_name: item[2], category: item[3], tax_no: item[4], contact: item[5],
      phone: item[6], address: item[7], payment_days: item[8], currency: 'CNY', buyer: item[9], status: 'active',
    })
  }
  for (const item of WAREHOUSES) insert(db, 'warehouses', { code: item[0], name: item[1], location: item[2], keeper: item[3] })
  for (const item of ['银行转账', '电汇', '承兑汇票', '现金', '支票']) {
    insert(db, 'settlement_methods', { code: 'SM-' + item, name: item, type: item === '现金' ? 'cash' : 'bank' })
  }
  insert(db, 'currencies', { code: 'CNY', name: '人民币', symbol: '¥', rate: 1, is_base: 1 })
  insert(db, 'currencies', { code: 'USD', name: '美元', symbol: '$', rate: 7.12, is_base: 0 })
  insert(db, 'currencies', { code: 'EUR', name: '欧元', symbol: '€', rate: 7.78, is_base: 0 })
  insert(db, 'bank_accounts', { code: 'BA-001', name: '工商银行基本户', bank_name: '中国工商银行深圳新桥支行', account_no: '6222 0210 0100 6688 991', balance: 3200000, account_code: '100201' })
  insert(db, 'bank_accounts', { code: 'BA-002', name: '招商银行一般户', bank_name: '招商银行深圳宝安支行', account_no: '7559 0188 2266 0101', balance: 1660000, account_code: '100202' })
  insert(db, 'projects', { code: 'PRJ-2026-01', name: '华远智造 QK-800 产线升级', customer_id: idOf(db, 'customers', 'code', 'C-001'), manager: '陈峰', start_date: '2026-03-01', end_date: '2026-12-31', budget: 3200000, status: 'active' })
  insert(db, 'projects', { code: 'PRJ-2026-02', name: '恒力装备配电系统改造', customer_id: idOf(db, 'customers', 'code', 'C-004'), manager: '王磊', start_date: '2026-06-01', end_date: '2027-03-31', budget: 2600000, status: 'active' })
  for (const item of ['admin', 'accountant', 'cashier']) {
    insert(db, 'users', {
      username: item,
      display_name: item === 'admin' ? '张慧' : item === 'accountant' ? '王敏' : '刘洋',
      role: item === 'admin' ? 'admin' : item === 'accountant' ? 'accountant' : 'cashier',
      department_id: idOf(db, 'departments', 'code', 'D02'), status: 'active', created_at: nowStamp(),
    })
  }
}

function seedAccounts(db) {
  for (const item of ACCOUNTS) {
    insert(db, 'accounts', {
      code: item[0], name: item[1], parent_code: item[2], category: item[3], direction: item[4],
      level: item[5], is_leaf: item[6], currency: 'CNY', auxiliary: '', status: 'active',
    })
  }
  for (const item of OPENING_BALANCES) {
    insert(db, 'opening_balances', { period: '2026-01', account_code: item[0], debit: item[1], credit: item[2], aux: '' })
  }
  for (let month = 1; month <= 12; month += 1) {
    const period = '2026-' + String(month).padStart(2, '0')
    insert(db, 'periods', { year: 2026, month, start_date: periodStart(period), end_date: periodEnd(period), status: 'open' })
  }
}

function seedMasters(db) {
  for (const [materialIndex, item] of MATERIALS.entries()) {
    insert(db, 'materials', {
      code: item[0], name: item[1], spec: item[2], category: item[3], unit: item[4],
      safety_stock: item[5], max_stock: item[6], purchase_price: item[7], sale_price: item[8],
      tax_rate: item[9], cost_method: 'weighted', default_warehouse_id: idOf(db, 'warehouses', 'code', item[3] === '成品' ? 'WH-B' : 'WH-A'),
      barcode: '69' + String(1000000000 + materialIndex * 7919 + item[0].length * 13).slice(0, 11), status: 'active',
    })
  }
  for (const item of OPENING_STOCK) {
    const unitCost = Number(item[3])
    stockIn(db, idOf(db, 'materials', 'code', item[0]), idOf(db, 'warehouses', 'code', item[1]), Number(item[2]), unitCost, {
      type: 'opening', date: '2025-12-31', source_type: 'opening', number: 'QC-2025',
    })
  }
  for (const item of OPENING_AR) {
    createReceivableRow(db, {
      number: item[0], date: '2025-12-20', customer_id: idOf(db, 'customers', 'code', item[1]),
      amount: item[2], tax_amount: round2(item[2] * 0.13 / 1.13), due_date: item[3], source_type: 'opening',
      salesman: get(db, 'SELECT salesman FROM customers WHERE id = ?', [idOf(db, 'customers', 'code', item[1])]).salesman,
    })
  }
  for (const item of OPENING_AP) {
    createPayableRow(db, {
      number: item[0], date: '2025-12-22', supplier_id: idOf(db, 'suppliers', 'code', item[1]),
      amount: item[2], tax_amount: round2(item[2] * 0.13 / 1.13), due_date: item[3], source_type: 'opening',
    })
  }
  for (const item of ASSETS) {
    const monthly = round2(item[6] * (1 - item[7] / 100) / item[8])
    insert(db, 'assets', {
      code: item[0], name: item[1], category: item[2], department_id: idOf(db, 'departments', 'code', item[3]),
      location: item[4], start_date: item[5], original_value: item[6], salvage_rate: item[7],
      useful_life_months: item[8], method: item[9], accumulated_dep: item[10], net_value: item[11],
      monthly_dep: monthly, account_code: '1601', dep_account_code: '1602', expense_account_code: '660203',
      status: 'in_use', created_at: nowStamp(),
    })
  }
  for (const item of BOMS) {
    const materialId = idOf(db, 'materials', 'code', item[2])
    const bomId = insert(db, 'boms', {
      code: item[0], name: item[1], material_id: materialId, version: item[3], qty: item[4],
      status: 'active', cost: 0, remark: '', created_at: nowStamp(),
    })
    let cost = 0
    for (const line of item[5]) {
      const lineMaterial = get(db, 'SELECT * FROM materials WHERE code = ?', [line[0]])
      const unitCost = Number(lineMaterial.purchase_price) || Number(lineMaterial.sale_price) || 0
      cost = round2(cost + unitCost * line[1] * (1 + line[2]))
      insert(db, 'bom_lines', {
        bom_id: bomId, material_id: Number(lineMaterial.id), qty: line[1], scrap_rate: line[2], unit_cost: unitCost,
      })
    }
    run(db, 'UPDATE boms SET cost = ? WHERE id = ?', [cost, bomId])
  }
}

function payrollAmounts(db) {
  const employees = all(db, 'SELECT e.*, d.code AS dept_code FROM employees e LEFT JOIN departments d ON d.id = e.department_id WHERE e.status = ?', ['active'])
  const lines = []
  for (const employee of employees) {
    const base = Number(employee.base_salary) || 0
    const bonus = round2(base * 0.12)
    const allowance = 800
    const gross = round2(base + bonus + allowance)
    const social = round2(gross * 0.105)
    const fund = round2(gross * 0.07)
    const tax = round2(Math.max(0, (gross - social - fund - 5000) * 0.1 - 210))
    const net = round2(gross - social - fund - tax)
    lines.push({
      employee_id: Number(employee.id), department_id: Number(employee.department_id), dept_code: employee.dept_code,
      name: employee.name, base_salary: base, bonus, allowance, overtime: 0, deduction: 0,
      social_insurance: social, housing_fund: fund, tax, net_pay: net, gross,
      account_code: employee.dept_code === 'D05' ? '5001' : employee.dept_code === 'D03' ? '660101' : employee.dept_code === 'D06' ? '660401' : '660201',
    })
  }
  return lines
}

function accountBalanceUpTo(db, accountCode, period) {
  const opening = get(db, 'SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances WHERE account_code = ? AND period <= ?', [accountCode, period])
  const base = accountCode.startsWith('2') || accountCode.startsWith('4') ? -1 : 1
  const openingValue = opening ? Number(opening.n) : 0
  const flow = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND v.period <= ? AND e.account_code = ?`, [period, accountCode])
  const flowValue = flow ? Number(flow.n) : 0
  const raw = round2(openingValue + flowValue)
  return base > 0 ? raw : -raw
}

function createHistoricVouchers(db, month) {
  const period = '2026-' + String(month).padStart(2, '0')
  const date = period + '-18'
  const revenueBase = MONTH_REVENUE[month - 1]
  const costBase = round2(revenueBase * 0.63)
  const purchaseAmount = round2(revenueBase * 0.58)
  const issueAmount = round2(purchaseAmount * 0.94)
  const utilities = 40000
  const depreciation = round2(all(db, 'SELECT COALESCE(SUM(monthly_dep), 0) AS n FROM assets WHERE status = ?', ['in_use'])[0].n)
  const payroll = payrollAmounts(db)
  const grossTotal = round2(payroll.reduce((sum, line) => sum + line.gross, 0))
  const deductionTotal = round2(payroll.reduce((sum, line) => sum + line.social_insurance + line.housing_fund + line.tax, 0))
  const netTotal = round2(grossTotal - deductionTotal)
  const productionLabor = round2(payroll.filter((line) => line.account_code === '5001').reduce((sum, line) => sum + line.gross, 0))
  const employerSocial = round2(grossTotal * 0.16)
  const productionSocial = round2(employerSocial * productionLabor / grossTotal)

  const bankId = idOf(db, 'bank_accounts', 'code', 'BA-001')
  const cashId = idOf(db, 'bank_accounts', 'code', 'BA-002')
  void cashId

  // 采购入库：原材料按固定权重分摊，AP 与库存同步增加
  const rawWeights = { 'RM-AL-001': 30, 'RM-ST-002': 28, 'RM-PCB-003': 14, 'RM-CHIP-004': 10, 'RM-CON-005': 8, 'RM-PWR-006': 6 }
  const purchaseTax = round2(purchaseAmount * 0.13)
  const inbound = stockInWeights(db, idOf(db, 'warehouses', 'code', 'WH-A'), '原材料', purchaseAmount, rawWeights, null, {
    type: 'purchase_in', date, source_type: 'history', number: 'LS-' + period,
  })
  const supplier = get(db, 'SELECT * FROM suppliers WHERE code = ?', ['S-001'])
  const purchaseInvoiceId = insert(db, 'purchase_invoices', {
    number: 'CG-' + period + '-0001', date, period, supplier_id: supplier.id, amount: purchaseAmount,
    tax_amount: purchaseTax, total: round2(purchaseAmount + purchaseTax), status: 'posted', posted_at: nowStamp(),
  })
  insert(db, 'purchase_invoice_lines', {
    invoice_id: purchaseInvoiceId, material_id: inbound.movements[0] ? inbound.movements[0].material_id : idOf(db, 'materials', 'code', 'RM-AL-001'),
    name: '原材料一批', qty: 0, price: 0, tax_rate: 13, amount: purchaseAmount, tax_amount: purchaseTax, total: round2(purchaseAmount + purchaseTax),
  })
  const payable = createPayableRow(db, {
    number: 'AP-' + period + '-0001', date, supplier_id: supplier.id, amount: round2(purchaseAmount + purchaseTax),
    tax_amount: purchaseTax, due_date: addDays(date, Number(supplier.payment_days) || 30), source_type: 'purchase_invoice', source_id: purchaseInvoiceId,
  })
  postAutoVoucher(db, {
    date, type_code: '转', source: 'purchase', source_id: String(purchaseInvoiceId), summary: '采购原材入库 ' + period,
    entries: [
      { account_code: '1403', debit: purchaseAmount, summary: '采购原材料' },
      { account_code: '22210101', debit: purchaseTax, summary: '进项税额' },
      { account_code: '2202', credit: round2(purchaseAmount + purchaseTax), summary: '应付材料款' },
    ],
  })

  // 生产领料：原材料池按金额比例出库，生产成本归集
  const issue = stockOutAmount(db, idOf(db, 'warehouses', 'code', 'WH-A'), '原材料', issueAmount, {
    type: 'production_out', date, source_type: 'history', number: 'LL-' + period,
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '生产领料 ' + period,
    entries: [
      { account_code: '5001', debit: issue.amount, summary: '直接材料' },
      { account_code: '1403', credit: issue.amount, summary: '原材料领用' },
    ],
  })

  // 工资、社保与制造费用
  const salaryByAccount = new Map()
  for (const line of payroll) {
    const account = line.account_code === '5001' ? '5001' : line.account_code
    salaryByAccount.set(account, round2((salaryByAccount.get(account) || 0) + line.gross))
  }
  const salaryEntries = []
  for (const [account, amount] of salaryByAccount.entries()) salaryEntries.push({ account_code: account, debit: amount, summary: '计提工资' })
  salaryEntries.push({ account_code: '221101', credit: grossTotal, summary: '应付工资' })
  postAutoVoucher(db, { date, type_code: '转', summary: '计提职工薪酬 ' + period, entries: salaryEntries })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '代扣社保公积金与个税 ' + period,
    entries: [
      { account_code: '221101', debit: deductionTotal, summary: '代扣款' },
      { account_code: '221102', credit: round2(payroll.reduce((sum, line) => sum + line.social_insurance, 0)), summary: '社保' },
      { account_code: '2241', credit: round2(payroll.reduce((sum, line) => sum + line.housing_fund, 0)), summary: '公积金' },
      { account_code: '222106', credit: round2(payroll.reduce((sum, line) => sum + line.tax, 0)), summary: '个税' },
    ],
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '单位社保 ' + period,
    entries: [
      { account_code: '5001', debit: productionSocial, summary: '生产人员社保' },
      { account_code: '660202', debit: round2(employerSocial - productionSocial), summary: '管理人员社保' },
      { account_code: '221102', credit: employerSocial, summary: '社保' },
    ],
  })
  postAutoVoucher(db, {
    date, type_code: '付', summary: '发放工资 ' + period,
    entries: [
      { account_code: '221101', debit: netTotal, summary: '发放工资' },
      { account_code: '100201', credit: netTotal, summary: '银行代发' },
    ],
  })
  postAutoVoucher(db, {
    date, type_code: '付', summary: '制造费用与办公支出 ' + period,
    entries: [
      { account_code: '5101', debit: utilities, summary: '车间水电' },
      { account_code: '660205', debit: 45000, summary: '厂房租金' },
      { account_code: '660204', debit: 10000, summary: '办公费' },
      { account_code: '660102', debit: 18000, summary: '差旅费' },
      { account_code: '660104', debit: 30000, summary: '市场推广' },
      { account_code: '660105', debit: 25000, summary: '物流运输' },
      { account_code: '660209', debit: 8000, summary: '办公水电' },
      { account_code: '660302', debit: 2000, summary: '银行手续费' },
      { account_code: '100201', credit: round2(utilities + 45000 + 10000 + 18000 + 30000 + 25000 + 8000 + 2000), summary: '银行支付' },
    ],
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '制造费用结转 ' + period,
    entries: [
      { account_code: '5001', debit: utilities, summary: '结转制造费用' },
      { account_code: '5101', credit: utilities, summary: '制造费用转出' },
    ],
  })

  // 完工入库：材料 + 生产工资 + 制造费用
  const finishedAmount = round2(issue.amount + productionLabor + productionSocial + utilities)
  const finishedWeights = { 'FG-CTRL-101': 55, 'FG-BOX-102': 25, 'FG-PANEL-103': 15, 'FG-HARNESS-104': 5 }
  const completion = stockInWeights(db, idOf(db, 'warehouses', 'code', 'WH-B'), '成品', finishedAmount, finishedWeights, (row) => Number(row.sale_price) * 0.58, {
    type: 'production_in', date, source_type: 'history', number: 'RG-' + period,
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '产成品完工入库 ' + period,
    entries: [
      { account_code: '1405', debit: completion.amount, summary: '库存商品' },
      { account_code: '5001', credit: completion.amount, summary: '结转生产成本' },
    ],
  })

  // 折旧
  const assetRows = all(db, 'SELECT * FROM assets WHERE status = ?', ['in_use'])
  const depEntries = [{ account_code: '660203', debit: depreciation, summary: '固定资产折旧' }, { account_code: '1602', credit: depreciation, summary: '累计折旧' }]
  const depVoucher = postAutoVoucher(db, { date: period + '-28', type_code: '转', summary: '计提折旧 ' + period, entries: depEntries })
  for (const asset of assetRows) {
    const amount = round2(Number(asset.monthly_dep))
    const priorRow = get(db, 'SELECT COALESCE(SUM(amount), 0) AS n FROM asset_depreciations WHERE asset_id = ? AND status = ?', [asset.id, 'posted'])
    const prior = priorRow ? Number(priorRow.n) : 0
    insert(db, 'asset_depreciations', {
      period, asset_id: Number(asset.id), amount, accumulated_after: round2(Number(asset.accumulated_dep) + prior + amount),
      net_after: round2(Number(asset.net_value) - prior - amount), status: 'posted', voucher_id: depVoucher.id, created_at: nowStamp(),
    })
  }

  // 销售开票与成本结转
  const customers = all(db, 'SELECT * FROM customers ORDER BY id')
  const customerA = customers[(month * 2) % customers.length]
  const customerB = customers[(month * 2 + 3) % customers.length]
  const invoiceSplits = splitAmount(revenueBase, [55, 45])
  let outputVat = 0
  for (let index = 0; index < invoiceSplits.length; index += 1) {
    const amount = invoiceSplits[index]
    const tax = round2(amount * 0.13)
    outputVat = round2(outputVat + tax)
    const customer = index === 0 ? customerA : customerB
    const invoiceId = insert(db, 'sales_invoices', {
      number: 'XS-' + period + '-' + String(index + 1).padStart(4, '0'), date, period, order_id: null,
      customer_id: customer.id, amount, tax_amount: tax, total: round2(amount + tax), status: 'posted',
      posted_at: nowStamp(), remark: '历史销售发票',
    })
    insert(db, 'sales_invoice_lines', {
      invoice_id: invoiceId, material_id: idOf(db, 'materials', 'code', index === 0 ? 'FG-CTRL-101' : 'FG-BOX-102'),
      name: index === 0 ? '智能控制柜 QK-800' : '配电箱 PX-400', qty: index === 0 ? 16 : 40,
      price: index === 0 ? round2(amount / 16) : round2(amount / 40), tax_rate: 13, amount, tax_amount: tax, total: round2(amount + tax),
    })
    createReceivableRow(db, {
      number: 'AR-' + period + '-' + String(index + 1).padStart(4, '0'), date, customer_id: customer.id,
      amount: round2(amount + tax), tax_amount: tax, due_date: addDays(date, Number(customer.credit_days) || 30),
      source_type: 'sales_invoice', source_id: invoiceId, salesman: customer.salesman,
    })
    postAutoVoucher(db, {
      date, type_code: '转', source: 'sales', source_id: String(invoiceId), summary: '销售开票 ' + customer.short_name,
      entries: [
        { account_code: '1122', debit: round2(amount + tax), summary: '应收货款', customer_id: Number(customer.id) },
        { account_code: '6001', credit: amount, summary: '主营业务收入' },
        { account_code: '22210102', credit: tax, summary: '销项税额' },
      ],
    })
  }
  const salesCost = stockOutAmount(db, idOf(db, 'warehouses', 'code', 'WH-B'), '成品', costBase, {
    type: 'sales_out', date, source_type: 'history', number: 'CK-' + period,
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '结转销售成本 ' + period,
    entries: [
      { account_code: '6401', debit: salesCost.amount, summary: '主营业务成本' },
      { account_code: '1405', credit: salesCost.amount, summary: '库存商品' },
    ],
  })

  // 税费：增值税、附加税、缴纳上月税款
  const inputVat = round2(purchaseAmount * 0.13 + (45000 + 10000 + 18000 + 30000 + 25000 + 8000 + 2000) * 0.06)
  const vatPayable = Math.max(0, round2(outputVat - inputVat))
  const surtax = round2(vatPayable * 0.12)
  const cityTax = round2(surtax * 7 / 12)
  const eduTax = round2(surtax * 3 / 12)
  const localEdu = round2(surtax - cityTax - eduTax)
  postAutoVoucher(db, {
    date, type_code: '转', summary: '结转本期增值税 ' + period,
    entries: [
      { account_code: '22210103', debit: vatPayable, summary: '转出未交增值税' },
      { account_code: '22210104', credit: vatPayable, summary: '未交增值税' },
    ],
  })
  postAutoVoucher(db, {
    date, type_code: '转', summary: '计提附加税费 ' + period,
    entries: [
      { account_code: '640301', debit: cityTax, summary: '城建税' },
      { account_code: '640302', debit: eduTax, summary: '教育费附加' },
      { account_code: '640303', debit: localEdu, summary: '地方教育附加' },
      { account_code: '222102', credit: cityTax, summary: '应交城建税' },
      { account_code: '222103', credit: eduTax, summary: '应交教育费附加' },
      { account_code: '222104', credit: localEdu, summary: '应交地方教育附加' },
    ],
  })
  const previousPeriod = addPeriod(period, -1)
  const taxDueList = month === 1
    ? [{ account: '22210104', amount: 138600, summary: '缴纳增值税' }]
    : [
      { account: '22210104', amount: accountBalanceUpTo(db, '22210104', previousPeriod), summary: '缴纳增值税' },
      { account: '222102', amount: accountBalanceUpTo(db, '222102', previousPeriod), summary: '城建税' },
      { account: '222103', amount: accountBalanceUpTo(db, '222103', previousPeriod), summary: '教育费附加' },
      { account: '222104', amount: accountBalanceUpTo(db, '222104', previousPeriod), summary: '地方教育附加' },
    ]
  const taxEntries = []
  let taxDue = 0
  for (const item of taxDueList) {
    const amount = round2(item.amount)
    if (amount <= 0.004) continue
    taxDue = round2(taxDue + amount)
    taxEntries.push({ account_code: item.account, debit: amount, summary: item.summary })
  }
  if (taxDue > 0.004) {
    taxEntries.push({ account_code: '100201', credit: taxDue, summary: '银行缴税', cash_flow_item: 'CF06' })
    postAutoVoucher(db, {
      date: period + '-25', type_code: '付', summary: '缴纳上月增值税及附加 ' + period, entries: taxEntries,
    })
  }

  // 回款与付款：按先到期先核销，单个客户/供应商生成一张收付款单
  const receiptTarget = 1900000
  const receiptGroups = allocateFefo(db, 'receivables', 'customer_id', 'balance', 'received_amount', receiptTarget)
  let receiptTotal = 0
  for (const [customerId, allocations] of receiptGroups.entries()) {
    const amount = round2(allocations.reduce((sum, item) => sum + item.amount, 0))
    receiptTotal = round2(receiptTotal + amount)
    const receiptId = insert(db, 'receipts', {
      number: 'SK-' + period + '-' + String(customerId).padStart(3, '0'), date: period + '-26', period,
      customer_id: customerId, bank_account_id: bankId, settlement_method: '银行转账', amount,
      allocated_amount: amount, status: 'posted', maker: '刘洋', created_at: nowStamp(),
    })
    allocateAndMark(db, 'receivable', receiptId, allocations)
  }
  postAutoVoucher(db, {
    date: period + '-26', type_code: '收', summary: '销售回款 ' + period,
    entries: [
      { account_code: '100201', debit: receiptTotal, summary: '银行收款', cash_flow_item: 'CF01' },
      { account_code: '1122', credit: receiptTotal, summary: '核销应收账款' },
    ],
  })

  const paymentTarget = round2(purchaseAmount * 1.13 * 0.95)
  const paymentGroups = allocateFefo(db, 'payables', 'supplier_id', 'balance', 'paid_amount', paymentTarget)
  let paymentTotal = 0
  for (const [supplierId, allocations] of paymentGroups.entries()) {
    const amount = round2(allocations.reduce((sum, item) => sum + item.amount, 0))
    paymentTotal = round2(paymentTotal + amount)
    const paymentId = insert(db, 'payments', {
      number: 'FK-' + period + '-' + String(supplierId).padStart(3, '0'), date: period + '-27', period,
      supplier_id: supplierId, bank_account_id: bankId, settlement_method: '电汇', amount,
      allocated_amount: amount, status: 'posted', maker: '刘洋', created_at: nowStamp(),
    })
    allocateAndMark(db, 'payable', paymentId, allocations)
  }
  postAutoVoucher(db, {
    date: period + '-27', type_code: '付', summary: '采购付款 ' + period,
    entries: [
      { account_code: '2202', debit: paymentTotal, summary: '核销应付账款' },
      { account_code: '100201', credit: paymentTotal, summary: '银行付款', cash_flow_item: 'CF04' },
    ],
  })

  // 月末结转损益：收入、成本费用全部转入本年利润
  const plRows = all(db, `SELECT e.account_code, a.name, a.category, SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id JOIN accounts a ON a.code = e.account_code
    WHERE v.period = ? AND v.status = 'posted' AND v.source <> 'closing' AND a.category IN ('收入', '费用')
    GROUP BY e.account_code, a.name, a.category`, [period])
  const closeEntries = []
  let income = 0
  let expense = 0
  for (const row of plRows) {
    if (row.category === '收入') {
      const amount = round2(row.credit - row.debit)
      if (amount > 0) {
        income = round2(income + amount)
        closeEntries.push({ account_code: row.account_code, debit: amount, summary: '结转' + row.name })
      }
    } else {
      const amount = round2(row.debit - row.credit)
      if (amount > 0) {
        expense = round2(expense + amount)
        closeEntries.push({ account_code: row.account_code, credit: amount, summary: '结转' + row.name })
      }
    }
  }
  const profit = round2(income - expense)
  if (profit >= 0) closeEntries.push({ account_code: '4103', credit: profit, summary: '结转本年利润' })
  else closeEntries.push({ account_code: '4103', debit: -profit, summary: '结转本年利润' })
  postAutoVoucher(db, {
    date: periodEnd(period), type_code: '转', source: 'closing', source_id: period,
    summary: period + ' 结转损益', entries: closeEntries,
  })

  // 期间快照：把折旧、工资、成本归集写入报表可直接读取的辅助表
  insert(db, 'cost_allocations', {
    period, material_cost: issue.amount, labor_cost: round2(productionLabor + productionSocial),
    overhead_cost: utilities, total_cost: round2(issue.amount + productionLabor + productionSocial + utilities),
    finished_cost: completion.amount, status: 'posted', created_at: nowStamp(),
  })
  const payrollPeriodId = insert(db, 'payroll_periods', {
    period, status: 'posted', total_gross: grossTotal, total_deduction: deductionTotal, total_net: netTotal, created_at: nowStamp(),
  })
  for (const line of payroll) {
    insert(db, 'payroll_lines', {
      period, employee_id: line.employee_id, department_id: line.department_id, base_salary: line.base_salary,
      bonus: line.bonus, allowance: line.allowance, overtime: line.overtime, deduction: line.deduction,
      social_insurance: line.social_insurance, housing_fund: line.housing_fund, tax: line.tax,
      net_pay: line.net_pay, account_code: line.account_code,
    })
  }
  run(db, 'UPDATE payroll_periods SET id = id WHERE id = ?', [payrollPeriodId])

  // 月度结账
  run(db, 'UPDATE periods SET status = ?, closed_at = ?, closed_by = ? WHERE year = 2026 AND month = ?', ['closed', nowStamp(), '张慧', month])
  run(db, 'UPDATE company SET current_period = ? WHERE id = 1', [addPeriod(period, 1)])
  return { period, revenueBase, costBase, profit, vatPayable }
}

function getAll(db, sql, params = []) {
  return get(db, sql, params)
}

/**
 * 先到期先核销：把指定金额分摊到未结清单据，按客户/供应商聚合。
 */
function allocateFefo(db, table, groupColumn, balanceColumn, paidColumn, target) {
  const rows = all(db, 'SELECT * FROM ' + table + ' WHERE balance > 0.004 AND status IN (?, ?) ORDER BY date, id', ['open', 'partial'])
  const groups = new Map()
  let remaining = round2(target)
  for (const row of rows) {
    if (remaining <= 0.004) break
    const take = round2(Math.min(remaining, Number(row.balance)))
    if (take <= 0) continue
    remaining = round2(remaining - take)
    const key = Number(row[groupColumn])
    const list = groups.get(key) || []
    list.push({ id: Number(row.id), amount: take, table, balanceColumn, paidColumn })
    groups.set(key, list)
  }
  return groups
}

function allocateAndMark(db, kind, documentId, allocations) {
  const table = kind === 'receivable' ? 'receivables' : 'payables'
  const paidColumn = kind === 'receivable' ? 'received_amount' : 'paid_amount'
  const linkTable = kind === 'receivable' ? 'receipt_allocations' : 'payment_allocations'
  const linkColumn = kind === 'receivable' ? 'receipt_id' : 'payment_id'
  for (const item of allocations) {
    const current = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [item.id])
    if (!current) continue
    const paid = round2(Number(current[paidColumn]) + item.amount)
    const balance = round2(Number(current.balance) - item.amount)
    run(db, 'UPDATE ' + table + ' SET ' + paidColumn + ' = ?, balance = ?, status = ? WHERE id = ?', [
      paid, balance, balance <= 0.004 ? 'settled' : 'partial', item.id,
    ])
    insert(db, linkTable, { [linkColumn]: documentId, [table === 'receivables' ? 'receivable_id' : 'payable_id']: item.id, amount: item.amount })
  }
}

export function seedDatabase(db, options = {}) {
  const seeded = get(db, "SELECT value FROM app_meta WHERE key = 'seeded'")
  if (seeded && seeded.value === '1' && !options.force) return { seeded: false }
  seedCore(db)
  seedAccounts(db)
  seedMasters(db)
  const history = []
  for (let month = 1; month <= 11; month += 1) history.push(createHistoricVouchers(db, month))
  seedDecember(db)
  run(db, 'UPDATE inventory_stock SET updated_at = ?', [nowStamp()])
  run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded', '1')")
  run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', '1')")
  for (const item of history) {
    insert(db, 'audit_logs', {
      at: item.period + '-28 18:00:00', actor: '张慧', action: 'period.close', entity: 'period',
      entity_id: item.period, detail: '结转损益并结账，本期利润 ' + item.profit.toFixed(2),
    })
  }
  insert(db, 'audit_logs', {
    at: nowStamp(), actor: '系统', action: 'demo.seed', entity: 'system', entity_id: '',
    detail: '已生成 2026 年 1-11 月历史业务与 12 月当前业务',
  })
  return { seeded: true, months: history.length }
}

function seedDecember(db) {
  const period = '2026-12'
  const date = '2026-12-07'
  const bankAcc = idOf(db, 'bank_accounts', 'code', 'BA-001')

  // 销售订单
  const so1 = insert(db, 'sales_orders', {
    number: 'XS-202612-0001', date, period, customer_id: idOf(db, 'customers', 'code', 'C-004'), salesman: '王磊',
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-B'), amount: 432000, tax_amount: 56160, total: 488160,
    status: 'confirmed', delivery_date: '2026-12-15', remark: '恒力装备配电系统改造首批', created_at: nowStamp(), updated_at: nowStamp(),
  })
  insert(db, 'sales_order_lines', { order_id: so1, material_id: idOf(db, 'materials', 'code', 'FG-CTRL-101'), qty: 6, price: 46000, tax_rate: 13, amount: 276000, tax_amount: 35880, total: 311880 })
  insert(db, 'sales_order_lines', { order_id: so1, material_id: idOf(db, 'materials', 'code', 'FG-PANEL-103'), qty: 20, price: 7800, tax_rate: 13, amount: 156000, tax_amount: 20280, total: 176280 })
  const so2 = insert(db, 'sales_orders', {
    number: 'XS-202612-0002', date: '2026-12-04', period, customer_id: idOf(db, 'customers', 'code', 'C-007'), salesman: '陈峰',
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-B'), amount: 378000, tax_amount: 49140, total: 427140,
    status: 'draft', delivery_date: '2026-12-22', created_at: nowStamp(), updated_at: nowStamp(),
  })
  insert(db, 'sales_order_lines', { order_id: so2, material_id: idOf(db, 'materials', 'code', 'FG-BOX-102'), qty: 30, price: 12600, tax_rate: 13, amount: 378000, tax_amount: 49140, total: 427140 })
  const so3 = insert(db, 'sales_orders', {
    number: 'XS-202612-0003', date: '2026-12-05', period, customer_id: idOf(db, 'customers', 'code', 'C-002'), salesman: '李婷',
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-B'), amount: 378000, tax_amount: 49140, total: 427140,
    status: 'confirmed', delivery_date: '2026-12-18', created_at: nowStamp(), updated_at: nowStamp(),
  })
  insert(db, 'sales_order_lines', { order_id: so3, material_id: idOf(db, 'materials', 'code', 'FG-CTRL-101'), qty: 4, price: 45500, tax_rate: 13, amount: 182000, tax_amount: 23660, total: 205660 })
  insert(db, 'sales_order_lines', { order_id: so3, material_id: idOf(db, 'materials', 'code', 'FG-HARNESS-104'), qty: 200, price: 980, tax_rate: 13, amount: 196000, tax_amount: 25480, total: 221480 })

  // 采购订单
  const po1 = insert(db, 'purchase_orders', {
    number: 'CG-202612-0001', date, period, supplier_id: idOf(db, 'suppliers', 'code', 'S-001'), buyer: '赵刚',
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'), amount: 485000, tax_amount: 63050, total: 548050,
    status: 'confirmed', arrival_date: '2026-12-14', created_at: nowStamp(), updated_at: nowStamp(),
  })
  insert(db, 'purchase_order_lines', { order_id: po1, material_id: idOf(db, 'materials', 'code', 'RM-AL-001'), qty: 8000, price: 26.5, tax_rate: 13, amount: 212000, tax_amount: 27560, total: 239560 })
  insert(db, 'purchase_order_lines', { order_id: po1, material_id: idOf(db, 'materials', 'code', 'RM-ST-002'), qty: 15000, price: 18.2, tax_rate: 13, amount: 273000, tax_amount: 35490, total: 308490 })
  const po2 = insert(db, 'purchase_orders', {
    number: 'CG-202612-0002', date: '2026-12-06', period, supplier_id: idOf(db, 'suppliers', 'code', 'S-002'), buyer: '刘敏',
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'), amount: 123000, tax_amount: 15990, total: 138990,
    status: 'draft', arrival_date: '2026-12-20', created_at: nowStamp(), updated_at: nowStamp(),
  })
  insert(db, 'purchase_order_lines', { order_id: po2, material_id: idOf(db, 'materials', 'code', 'RM-PCB-003'), qty: 2000, price: 33, tax_rate: 13, amount: 66000, tax_amount: 8580, total: 74580 })
  insert(db, 'purchase_order_lines', { order_id: po2, material_id: idOf(db, 'materials', 'code', 'RM-CHIP-004'), qty: 3000, price: 19, tax_rate: 13, amount: 57000, tax_amount: 7410, total: 64410 })

  // 出库单（草稿）
  const ob1 = insert(db, 'sales_outbounds', {
    number: 'CK-202612-0001', date: '2026-12-08', period, order_id: so1, customer_id: idOf(db, 'customers', 'code', 'C-004'),
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-B'), amount: 432000, cost_amount: 0, status: 'draft',
    remark: '销售订单 XS-202612-0001 发货', created_by: '马涛', created_at: nowStamp(),
  })
  insert(db, 'sales_outbound_lines', { outbound_id: ob1, material_id: idOf(db, 'materials', 'code', 'FG-CTRL-101'), qty: 6, price: 46000, amount: 276000 })
  insert(db, 'sales_outbound_lines', { outbound_id: ob1, material_id: idOf(db, 'materials', 'code', 'FG-PANEL-103'), qty: 20, price: 7800, amount: 156000 })
  const pb1 = insert(db, 'purchase_inbounds', {
    number: 'RK-202612-0001', date: '2026-12-09', period, order_id: po1, supplier_id: idOf(db, 'suppliers', 'code', 'S-001'),
    warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'), amount: 485000, status: 'draft',
    remark: '采购订单 CG-202612-0001 到货', created_by: '马涛', created_at: nowStamp(),
  })
  insert(db, 'purchase_inbound_lines', { inbound_id: pb1, material_id: idOf(db, 'materials', 'code', 'RM-AL-001'), qty: 8000, price: 26.5, amount: 212000 })
  insert(db, 'purchase_inbound_lines', { inbound_id: pb1, material_id: idOf(db, 'materials', 'code', 'RM-ST-002'), qty: 15000, price: 18.2, amount: 273000 })

  // 已过账的 12 月销售发票、回款、采购发票与付款
  const decInvoices = [
    { customer: 'C-001', material: 'FG-CTRL-101', qty: 8, price: 46000, taxRate: 13, salesman: '陈峰' },
    { customer: 'C-003', material: 'FG-BOX-102', qty: 24, price: 12600, taxRate: 13, salesman: '陈峰' },
    { customer: 'C-005', material: 'FG-PANEL-103', qty: 30, price: 7800, taxRate: 13, salesman: '李婷' },
  ]
  for (let index = 0; index < decInvoices.length; index += 1) {
    const item = decInvoices[index]
    const amount = round2(item.qty * item.price)
    const tax = round2(amount * item.taxRate / 100)
    const customer = get(db, 'SELECT * FROM customers WHERE code = ?', [item.customer])
    const invoiceId = insert(db, 'sales_invoices', {
      number: 'XS-202612-000' + (index + 10), date: '2026-12-0' + (index + 2), period,
      customer_id: customer.id, amount, tax_amount: tax, total: round2(amount + tax), status: 'posted',
      posted_at: nowStamp(), remark: '12 月销售开票', created_at: nowStamp(),
    })
    insert(db, 'sales_invoice_lines', {
      invoice_id: invoiceId, material_id: idOf(db, 'materials', 'code', item.material),
      name: get(db, 'SELECT name FROM materials WHERE code = ?', [item.material]).name,
      qty: item.qty, price: item.price, tax_rate: item.taxRate, amount, tax_amount: tax, total: round2(amount + tax),
    })
    const receivableId = createReceivableRow(db, {
      number: 'AR-202612-000' + (index + 1), date: '2026-12-0' + (index + 2), customer_id: customer.id,
      amount: round2(amount + tax), tax_amount: tax, due_date: addDays('2026-12-0' + (index + 2), Number(customer.credit_days) || 30),
      source_type: 'sales_invoice', source_id: invoiceId, salesman: customer.salesman,
    })
    run(db, 'UPDATE sales_invoices SET receivable_id = ?, voucher_id = ? WHERE id = ?', [receivableId, null, invoiceId])
    postAutoVoucher(db, {
      date: '2026-12-0' + (index + 2), type_code: '转', source: 'sales', source_id: String(invoiceId),
      summary: '销售开票 ' + customer.short_name,
      entries: [
        { account_code: '1122', debit: round2(amount + tax), summary: '应收货款', customer_id: Number(customer.id) },
        { account_code: '6001', credit: amount, summary: '主营业务收入' },
        { account_code: '22210102', credit: tax, summary: '销项税额' },
      ],
    })
  }
  const decCost = stockOutAmount(db, idOf(db, 'warehouses', 'code', 'WH-B'), '成品', 689600, {
    type: 'sales_out', date: '2026-12-05', source_type: 'history', number: 'CK-202612-9001',
  })
  postAutoVoucher(db, {
    date: '2026-12-05', type_code: '转', summary: '结转 12 月销售成本',
    entries: [
      { account_code: '6401', debit: decCost.amount, summary: '主营业务成本' },
      { account_code: '1405', credit: decCost.amount, summary: '库存商品' },
    ],
  })

  const receiptGroups = allocateFefo(db, 'receivables', 'customer_id', 'balance', 'received_amount', 880000)
  let receiptTotal = 0
  for (const [customerId, allocations] of receiptGroups.entries()) {
    const amount = round2(allocations.reduce((sum, item) => sum + item.amount, 0))
    receiptTotal = round2(receiptTotal + amount)
    const receiptId = insert(db, 'receipts', {
      number: 'SK-202612-' + String(customerId).padStart(3, '0'), date: '2026-12-06', period,
      customer_id: customerId, bank_account_id: bankAcc, settlement_method: '银行转账', amount,
      allocated_amount: amount, status: 'posted', maker: '刘洋', created_at: nowStamp(),
    })
    allocateAndMark(db, 'receivable', receiptId, allocations)
  }
  postAutoVoucher(db, {
    date: '2026-12-06', type_code: '收', summary: '客户回款 2026-12',
    entries: [
      { account_code: '100201', debit: receiptTotal, summary: '银行收款', cash_flow_item: 'CF01' },
      { account_code: '1122', credit: receiptTotal, summary: '核销应收账款' },
    ],
  })

  const supplier = get(db, 'SELECT * FROM suppliers WHERE code = ?', ['S-002'])
  const piAmount = 268000
  const piTax = round2(piAmount * 0.13)
  const piId = insert(db, 'purchase_invoices', {
    number: 'CG-202612-0003', date: '2026-12-03', period, supplier_id: supplier.id, amount: piAmount,
    tax_amount: piTax, total: round2(piAmount + piTax), status: 'posted', posted_at: nowStamp(), created_at: nowStamp(),
  })
  insert(db, 'purchase_invoice_lines', {
    invoice_id: piId, material_id: idOf(db, 'materials', 'code', 'RM-PCB-003'), name: '控制主板',
    qty: 4000, price: 67, tax_rate: 13, amount: piAmount, tax_amount: piTax, total: round2(piAmount + piTax),
  })
  const payableId = createPayableRow(db, {
    number: 'AP-202612-0001', date: '2026-12-03', supplier_id: supplier.id, amount: round2(piAmount + piTax),
    tax_amount: piTax, due_date: addDays('2026-12-03', Number(supplier.payment_days) || 30), source_type: 'purchase_invoice', source_id: piId,
  })
  run(db, 'UPDATE purchase_invoices SET payable_id = ? WHERE id = ?', [payableId, piId])
  stockInWeights(db, idOf(db, 'warehouses', 'code', 'WH-A'), '原材料', piAmount, { 'RM-PCB-003': 45, 'RM-CHIP-004': 35, 'RM-CON-005': 20 }, null, {
    type: 'purchase_in', date: '2026-12-03', source_type: 'history', number: 'RK-202612-9001',
  })
  postAutoVoucher(db, {
    date: '2026-12-03', type_code: '转', summary: '采购电子料入库',
    entries: [
      { account_code: '1403', debit: piAmount, summary: '采购原材料' },
      { account_code: '22210101', debit: piTax, summary: '进项税额' },
      { account_code: '2202', credit: round2(piAmount + piTax), summary: '应付材料款' },
    ],
  })

  const paymentGroups = allocateFefo(db, 'payables', 'supplier_id', 'balance', 'paid_amount', 520000)
  let paymentTotal = 0
  for (const [supplierId, allocations] of paymentGroups.entries()) {
    const amount = round2(allocations.reduce((sum, item) => sum + item.amount, 0))
    paymentTotal = round2(paymentTotal + amount)
    const paymentId = insert(db, 'payments', {
      number: 'FK-202612-' + String(supplierId).padStart(3, '0'), date: '2026-12-06', period,
      supplier_id: supplierId, bank_account_id: bankAcc, settlement_method: '电汇', amount,
      allocated_amount: amount, status: 'posted', maker: '刘洋', created_at: nowStamp(),
    })
    allocateAndMark(db, 'payable', paymentId, allocations)
  }
  postAutoVoucher(db, {
    date: '2026-12-06', type_code: '付', summary: '供应商付款 2026-12',
    entries: [
      { account_code: '2202', debit: paymentTotal, summary: '核销应付账款' },
      { account_code: '100201', credit: paymentTotal, summary: '银行付款', cash_flow_item: 'CF04' },
    ],
  })

  // 12 月费用与现金支出
  postAutoVoucher(db, {
    date: '2026-12-04', type_code: '付', summary: '12 月办公费与差旅费',
    entries: [
      { account_code: '660204', debit: 8600, summary: '办公用品' },
      { account_code: '660102', debit: 12600, summary: '销售差旅' },
      { account_code: '660205', debit: 45000, summary: '12 月房租' },
      { account_code: '100201', credit: round2(8600 + 12600 + 45000), summary: '银行支付' },
    ],
  })
  postAutoVoucher(db, {
    date: '2026-12-06', type_code: '付', summary: '现金报销',
    entries: [
      { account_code: '660204', debit: 2000, summary: '现金办公费' },
      { account_code: '1001', credit: 2000, summary: '现金支付' },
    ],
  })

  // 生产订单、BOM 展开与工序
  const workOrders = [
    { material: 'FG-CTRL-101', bom: 'BOM-CTRL-01', qty: 20, status: 'released', start: '2026-12-08', end: '2026-12-15', workshop: '一号厂房装配线', priority: 'high' },
    { material: 'FG-PANEL-103', bom: 'BOM-PANEL-01', qty: 50, status: 'in_progress', start: '2026-12-02', end: '2026-12-12', workshop: '一号厂房装配线', priority: 'normal' },
    { material: 'FG-BOX-102', bom: 'BOM-BOX-01', qty: 30, status: 'planned', start: '2026-12-16', end: '2026-12-24', workshop: '二号厂房钣金线', priority: 'normal' },
    { material: 'FG-HARNESS-104', bom: 'BOM-HARNESS-01', qty: 120, status: 'completed', start: '2026-11-28', end: '2026-12-05', workshop: '二号厂房线束线', priority: 'normal' },
  ]
  for (let index = 0; index < workOrders.length; index += 1) {
    const item = workOrders[index]
    const bom = get(db, 'SELECT * FROM boms WHERE code = ?', [item.bom])
    const wo = insert(db, 'work_orders', {
      number: 'WO-202612-' + String(index + 1).padStart(4, '0'), date: index === 3 ? '2026-11-28' : '2026-12-0' + (index + 1),
      period, material_id: idOf(db, 'materials', 'code', item.material), bom_id: bom.id, qty: item.qty,
      completed_qty: item.status === 'completed' ? item.qty : 0, plan_start: item.start, plan_end: item.end,
      actual_start: item.status === 'in_progress' ? '2026-12-02' : item.status === 'completed' ? '2026-11-28' : null,
      actual_end: item.status === 'completed' ? '2026-12-05' : null, workshop: item.workshop,
      status: item.status, priority: item.priority, remark: '', created_at: nowStamp(),
    })
    const lines = all(db, 'SELECT * FROM bom_lines WHERE bom_id = ?', [bom.id])
    for (const line of lines) {
      insert(db, 'work_order_materials', {
        work_order_id: wo, material_id: Number(line.material_id), required_qty: round2(line.qty * item.qty),
        issued_qty: item.status === 'in_progress' ? round2(line.qty * item.qty * 0.4) : item.status === 'completed' ? round2(line.qty * item.qty) : 0,
        unit_cost: Number(line.unit_cost), amount: round2(line.unit_cost * line.qty * item.qty),
      })
    }
    const operations = [
      ['钣金下料', '钣金线', 6, item.status === 'completed' ? 'done' : item.status === 'in_progress' ? 'doing' : 'pending'],
      ['贴片与装配', 'SMT 线', 10, item.status === 'completed' ? 'done' : item.status === 'in_progress' ? 'doing' : 'pending'],
      ['整机调试与老化', '测试区', 4, item.status === 'completed' ? 'done' : 'pending'],
    ]
    for (let seq = 0; seq < operations.length; seq += 1) {
      insert(db, 'work_order_operations', {
        work_order_id: wo, seq: seq + 1, name: operations[seq][0], work_center: operations[seq][1],
        plan_hours: operations[seq][2], actual_hours: operations[seq][3] === 'doing' ? round2(operations[seq][2] * 0.5) : 0,
        operator: '孙浩', status: operations[seq][3],
      })
    }
  }

  // 库存单据：其他入库、其他出库、调拨、盘点
  const otherIn = insert(db, 'inventory_bills', {
    number: 'QT-202612-0001', date: '2026-12-05', period, type: 'other_in', warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'),
    partner_type: '', partner_id: null, amount: 0, status: 'draft', remark: '供应商赠品入库', created_at: nowStamp(),
  })
  insert(db, 'inventory_bill_lines', { bill_id: otherIn, material_id: idOf(db, 'materials', 'code', 'RM-SCR-007'), qty: 5000, unit_cost: 0.12, amount: 600 })
  const otherOut = insert(db, 'inventory_bills', {
    number: 'QT-202612-0002', date: '2026-12-06', period, type: 'other_out', warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'),
    partner_type: 'department', partner_id: idOf(db, 'departments', 'code', 'D05'), amount: 0, status: 'draft', remark: '车间领用辅料', created_at: nowStamp(),
  })
  insert(db, 'inventory_bill_lines', { bill_id: otherOut, material_id: idOf(db, 'materials', 'code', 'RM-CON-005'), qty: 200, unit_cost: 2.4, amount: 480 })
  const transfer = insert(db, 'inventory_transfers', {
    number: 'DB-202612-0001', date: '2026-12-06', period, from_warehouse_id: idOf(db, 'warehouses', 'code', 'WH-A'),
    to_warehouse_id: idOf(db, 'warehouses', 'code', 'WH-C'), amount: 12800, status: 'draft', remark: '线边仓移库', created_at: nowStamp(),
  })
  insert(db, 'inventory_transfer_lines', { transfer_id: transfer, material_id: idOf(db, 'materials', 'code', 'RM-CHIP-004'), qty: 400, cost_price: 18.5, cost_amount: 7400 })
  insert(db, 'inventory_transfer_lines', { transfer_id: transfer, material_id: idOf(db, 'materials', 'code', 'RM-PCB-003'), qty: 150, cost_price: 36, cost_amount: 5400 })
  const checkId = insert(db, 'inventory_checks', {
    number: 'PD-202612-0001', date: '2026-12-06', period, warehouse_id: idOf(db, 'warehouses', 'code', 'WH-B'),
    amount: 0, status: 'draft', remark: '成品仓月度盘点', created_at: nowStamp(),
  })
  for (const row of all(db, 'SELECT * FROM inventory_stock s JOIN materials m ON m.id = s.material_id WHERE s.warehouse_id = ? AND m.category = ?', [idOf(db, 'warehouses', 'code', 'WH-B'), '成品'])) {
    insert(db, 'inventory_check_lines', {
      check_id: checkId, material_id: Number(row.material_id), book_qty: row.qty,
      actual_qty: round2(Number(row.qty) - (Number(row.material_id) % 2 === 0 ? 0 : 1)),
      diff_qty: Number(row.material_id) % 2 === 0 ? 0 : -1, cost_price: row.avg_cost,
      diff_amount: Number(row.material_id) % 2 === 0 ? 0 : round2(-Number(row.avg_cost)),
    })
  }

  // 银行流水：与账面未达账项形成调节表
  const statementRows = [
    ['2026-12-02', '收到华远智造货款', 320000, 0, '深圳华远智造科技有限公司', 'SK20261202001'],
    ['2026-12-03', '支付台达电子货款', 0, 268000, '台达电子（东莞）有限公司', 'FK20261203001'],
    ['2026-12-04', '支付房租', 0, 45000, '新桥科技园物业', 'FK20261204001'],
    ['2026-12-05', '收到锐科电子货款', 186000, 0, '东莞锐科电子有限公司', 'SK20261205001'],
    ['2026-12-06', '代发工资', 0, 286000, '启明精密代发', 'XZ20261206001'],
    ['2026-12-06', '收到汇成自动化货款', 95000, 0, '佛山汇成自动化设备有限公司', 'SK20261206001'],
    ['2026-12-07', '支付供应商货款', 0, 520000, '立讯精密工业股份有限公司', 'FK20261207001'],
  ]
  let running = 0
  for (const row of statementRows) {
    running = round2(running + row[2] - row[3])
    insert(db, 'bank_statements', {
      bank_account_id: bankAcc, date: row[0], period, summary: row[1], income: row[2], expense: row[3],
      balance: running, counterparty: row[4], ref_no: row[5], reconciled: 0, created_at: nowStamp(),
    })
  }

  // 预算
  const budgetAccounts = [
    ['6601', 180000], ['6602', 260000], ['6604', 120000], ['6403', 20000],
  ]
  for (let month = 1; month <= 12; month += 1) {
    const p = '2026-' + String(month).padStart(2, '0')
    for (const [account, amount] of budgetAccounts) {
      insert(db, 'budgets', { year: 2026, period: p, department_id: null, account_code: account, amount, control: 'warn' })
    }
    for (const department of ['D03', 'D05', 'D06']) {
      insert(db, 'budgets', { year: 2026, period: p, department_id: idOf(db, 'departments', 'code', department), account_code: '6602', amount: 60000, control: 'warn' })
    }
  }

  // 个税与工资（12 月草稿）
  const payroll = payrollAmounts(db)
  const grossTotal = round2(payroll.reduce((sum, line) => sum + line.gross, 0))
  const deductionTotal = round2(payroll.reduce((sum, line) => sum + line.social_insurance + line.housing_fund + line.tax, 0))
  const netTotal = round2(grossTotal - deductionTotal)
  insert(db, 'payroll_periods', {
    period, status: 'draft', total_gross: grossTotal, total_deduction: deductionTotal, total_net: netTotal, created_at: nowStamp(),
  })
  for (const line of payroll) {
    insert(db, 'payroll_lines', {
      period, employee_id: line.employee_id, department_id: line.department_id, base_salary: line.base_salary,
      bonus: line.bonus, allowance: line.allowance, overtime: line.overtime, deduction: line.deduction,
      social_insurance: line.social_insurance, housing_fund: line.housing_fund, tax: line.tax,
      net_pay: line.net_pay, account_code: line.account_code,
    })
  }

  // 成本归集草稿
  insert(db, 'cost_allocations', {
    period, material_cost: 0, labor_cost: 0, overhead_cost: 0, total_cost: 0, finished_cost: 0,
    status: 'draft', created_at: nowStamp(),
  })

  // 质量检验
  const inspections = [
    ['IQC-202612-0001', 'incoming', 'purchase_inbound', 1, 'RM-PCB-003', 4000, 3960, 40, 'pass'],
    ['FQC-202612-0001', 'final', 'work_order', 4, 'FG-HARNESS-104', 120, 118, 2, 'fail'],
    ['IPQC-202612-0001', 'process', 'work_order', 2, 'FG-PANEL-103', 50, 50, 0, 'pass'],
  ]
  for (let index = 0; index < inspections.length; index += 1) {
    const item = inspections[index]
    insert(db, 'quality_inspections', {
      number: item[0], date: period + '-0' + (index + 2), period, type: item[1],
      source_type: item[2], source_id: item[3], material_id: idOf(db, 'materials', 'code', item[4]),
      qty: item[5], qualified_qty: item[6], unqualified_qty: item[7], result: item[8],
      inspector: '吴芳', status: 'completed', created_at: nowStamp(),
    })
  }

  // 手工凭证：12 月待处理草稿
  const draftOne = get(db, 'SELECT * FROM voucher_types WHERE code = ?', ['记'])
  void draftOne
  insert(db, 'vouchers', {
    number: '记-0001', period, date: '2026-12-07', type_code: '记', summary: '12 月市场推广费待摊',
    attachment_count: 2, status: 'draft', maker: '王敏', auditor: '', source: 'manual', source_id: '',
    created_at: nowStamp(), updated_at: nowStamp(),
  })
  const draftVoucherId = Number(get(db, 'SELECT id FROM vouchers WHERE number = ? AND period = ?', ['记-0001', period]).id)
  insert(db, 'voucher_entries', {
    voucher_id: draftVoucherId, line_no: 1, summary: '市场推广费', account_code: '660104', account_name: '广告宣传费',
    debit: 68000, credit: 0, currency: 'CNY', rate: 1, amount_fc: 68000, aux: '',
  })
  insert(db, 'voucher_entries', {
    voucher_id: draftVoucherId, line_no: 2, summary: '待认证进项税', account_code: '22210101', account_name: '进项税额',
    debit: 4080, credit: 0, currency: 'CNY', rate: 1, amount_fc: 4080, aux: '',
  })
  insert(db, 'voucher_entries', {
    voucher_id: draftVoucherId, line_no: 3, summary: '应付广告费', account_code: '2202', account_name: '应付账款',
    debit: 0, credit: 72080, currency: 'CNY', rate: 1, amount_fc: 72080, aux: '',
  })

  // 税务：12 月发票与申报草稿
  const taxOutput = all(db, 'SELECT * FROM sales_invoices WHERE period = ? AND status = ?', [period, 'posted'])
  for (const invoice of taxOutput) {
    insert(db, 'tax_invoices', {
      number: 'FP-XS-' + invoice.number, date: invoice.date, period, type: 'output', invoice_no: '04400' + invoice.id,
      partner_type: 'customer', partner_id: invoice.customer_id, amount: invoice.amount, tax_rate: 13,
      tax_amount: invoice.tax_amount, total: invoice.total, status: 'posted', source_type: 'sales_invoice', source_id: invoice.id, created_at: nowStamp(),
    })
  }
  const taxInput = all(db, 'SELECT * FROM purchase_invoices WHERE period = ? AND status = ?', [period, 'posted'])
  for (const invoice of taxInput) {
    insert(db, 'tax_invoices', {
      number: 'FP-CG-' + invoice.number, date: invoice.date, period, type: 'input', invoice_no: '04400' + (invoice.id + 100),
      partner_type: 'supplier', partner_id: invoice.supplier_id, amount: invoice.amount, tax_rate: 13,
      tax_amount: invoice.tax_amount, total: invoice.total, status: 'posted', source_type: 'purchase_invoice', source_id: invoice.id, created_at: nowStamp(),
    })
  }
  insert(db, 'tax_filings', {
    period: '2026-11', tax_type: 'vat', taxable: 2118000, tax_amount: 152600, status: 'paid', filed_at: '2026-12-02', paid_at: '2026-12-05', remark: '11 月增值税',
  })
  insert(db, 'tax_filings', { period, tax_type: 'vat', taxable: 0, tax_amount: 0, status: 'draft', remark: '12 月增值税待申报' })

  // 最后按总账校准银行账户余额与库存金额
  recalcBankBalances(db)
}

function recalcBankBalances(db) {
  const rows = all(db, `SELECT b.id, b.account_code,
      COALESCE((SELECT SUM(e.debit - e.credit) FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
        WHERE v.status = 'posted' AND e.account_code = b.account_code), 0) AS flow
    FROM bank_accounts b`)
  const opening = { '100201': 3200000, '100202': 1660000 }
  for (const row of rows) {
    run(db, 'UPDATE bank_accounts SET balance = ? WHERE id = ?', [round2((opening[row.account_code] || 0) + Number(row.flow)), row.id])
  }
}

/**
 * 新组织账套初始化：写入公司档案、标准科目表、会计期间与基础档案，不生成任何业务单据。
 * 新组织从空账开始，演示业务数据由工作台的「演示数据重置」按需生成。
 */
export function seedOrganization(db, input = {}) {
  const companyInput = input && typeof input === 'object' ? input : {}
  const orgName = text(companyInput.name, '未命名组织')
  const baseCurrency = text(companyInput.base_currency, 'CNY')
  const fiscalYear = Number(companyInput.fiscal_year) || new Date().getFullYear()
  const startPeriod = /^\d{4}-\d{2}$/.test(text(companyInput.start_period))
    ? text(companyInput.start_period)
    : fiscalYear + '-01'
  const currentPeriod = /^\d{4}-\d{2}$/.test(text(companyInput.current_period))
    ? text(companyInput.current_period)
    : startPeriod
  insert(db, 'company', {
    id: 1,
    code: text(companyInput.code),
    name: orgName,
    short_name: text(companyInput.short_name, orgName),
    tax_no: text(companyInput.tax_no),
    address: text(companyInput.address),
    phone: text(companyInput.phone),
    legal_person: text(companyInput.legal_person),
    industry: text(companyInput.industry, '制造业'),
    base_currency: baseCurrency,
    start_period: startPeriod,
    current_period: currentPeriod,
    fiscal_year: fiscalYear,
    invoice_title: text(companyInput.invoice_title, orgName),
    bank_name: text(companyInput.bank_name),
    bank_account: text(companyInput.bank_account),
    updated_at: nowStamp(),
  })
  for (const item of ACCOUNTS) {
    insert(db, 'accounts', {
      code: item[0], name: item[1], parent_code: item[2], category: item[3], direction: item[4],
      level: item[5], is_leaf: item[6], currency: baseCurrency, auxiliary: '', status: 'active',
    })
  }
  for (let month = 1; month <= 12; month += 1) {
    const period = fiscalYear + '-' + String(month).padStart(2, '0')
    insert(db, 'periods', { year: fiscalYear, month, start_date: periodStart(period), end_date: periodEnd(period), status: 'open' })
  }
  for (const item of VOUCHER_TYPES) {
    insert(db, 'voucher_types', { code: item[0], name: item[1], direction: item[2], prefix: item[3], status: item[4], sort: item[5] })
  }
  for (const item of CASH_FLOW_ITEMS) {
    insert(db, 'cash_flow_items', { code: item[0], name: item[1], category: item[2], direction: item[3] })
  }
  insert(db, 'currencies', { code: 'CNY', name: '人民币', symbol: '¥', rate: 1, is_base: baseCurrency === 'CNY' ? 1 : 0 })
  if (baseCurrency !== 'CNY') {
    insert(db, 'currencies', { code: baseCurrency, name: baseCurrency, symbol: baseCurrency, rate: 1, is_base: 1 })
  }
  for (const name of ['银行转账', '电汇', '承兑汇票', '现金', '支票']) {
    insert(db, 'settlement_methods', { code: 'SM-' + name, name, type: name === '现金' ? 'cash' : 'bank' })
  }
}

// 售前报价与采购申请的演示价格政策：按客户/供应商 + 物料 + 生效日期唯一，已存在时忽略
const DEMO_SALES_POLICIES = [
  ['C-004', 'FG-CTRL-101', 45500, '2026-10-01', '', '战略客户年度协议价'],
  ['C-004', 'FG-PANEL-103', 7600, '2026-10-01', '', '战略客户年度协议价'],
  ['C-007', 'FG-BOX-102', 12400, '2026-11-01', '', '重点客户返单价'],
  ['C-002', 'FG-HARNESS-104', 960, '2026-12-01', '2027-06-30', '阶段性促销价'],
]

const DEMO_PURCHASE_POLICIES = [
  ['S-001', 'RM-AL-001', 25.8, '2026-10-01', '', '年度框架采购价'],
  ['S-001', 'RM-ST-002', 17.9, '2026-10-01', '', '年度框架采购价'],
  ['S-002', 'RM-PCB-003', 31.5, '2026-11-15', '', '电子件季度议价'],
]

/**
 * 幂等补齐售前与采购申请演示数据：价格政策按唯一键忽略重复，报价单/申请单按单号判重。
 * 演示基础档案不存在的账套（新组织空账、用户自建账套）整体跳过，避免写入悬挂引用；
 * 成功写入后落 app_meta 标记，旧账套升级后首次打开账套即自动补齐。
 */
export function ensureSalesPurchaseSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'sales_purchase_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const customerOf = (code) => get(db, 'SELECT * FROM customers WHERE code = ?', [code])
  const materialOf = (code) => get(db, 'SELECT * FROM materials WHERE code = ?', [code])
  const departmentOf = (code) => get(db, 'SELECT * FROM departments WHERE code = ?', [code])
  const customers = { 'C-002': customerOf('C-002'), 'C-004': customerOf('C-004'), 'C-007': customerOf('C-007') }
  const materials = {}
  for (const code of ['FG-CTRL-101', 'FG-PANEL-103', 'FG-BOX-102', 'FG-HARNESS-104', 'FG-MOD-105',
    'RM-AL-001', 'RM-ST-002', 'RM-PCB-003', 'RM-CON-005']) {
    materials[code] = materialOf(code)
  }
  const departments = { D04: departmentOf('D04'), D05: departmentOf('D05') }
  const suppliers = { 'S-001': get(db, 'SELECT * FROM suppliers WHERE code = ?', ['S-001']), 'S-002': get(db, 'SELECT * FROM suppliers WHERE code = ?', ['S-002']) }
  const coreMissing = !customers['C-004'] || !customers['C-007'] || !departments.D04 || !departments.D05 ||
    !materials['FG-CTRL-101'] || !materials['FG-PANEL-103'] || !materials['FG-BOX-102'] || !materials['FG-MOD-105'] ||
    !materials['RM-AL-001'] || !materials['RM-ST-002'] || !materials['RM-PCB-003'] || !materials['RM-CON-005']
  if (coreMissing) return { seeded: false, reason: '缺少演示基础档案' }
  const lineOf = (materialCode, qty, price, taxRate) => {
    const amount = round2(qty * price)
    const taxAmount = round2(amount * taxRate / 100)
    return {
      material_id: materials[materialCode].id,
      qty,
      price,
      tax_rate: taxRate,
      amount,
      tax_amount: taxAmount,
      total: round2(amount + taxAmount),
      remark: '',
    }
  }
  const quotations = [
    {
      number: 'BJ-202612-0001', date: '2026-12-03', period: '2026-12', customer: 'C-004', salesman: '王磊',
      status: 'confirmed', confirmedAt: '2026-12-03 16:20:00', remark: '恒力装备控制柜与面板选型报价',
      lines: [lineOf('FG-CTRL-101', 5, 45500, 13), lineOf('FG-PANEL-103', 12, 7600, 13)],
    },
    {
      number: 'BJ-202612-0002', date: '2026-12-06', period: '2026-12', customer: 'C-007', salesman: '陈峰',
      status: 'draft', confirmedAt: null, remark: '景行智能配电箱与采集模块报价',
      lines: [lineOf('FG-BOX-102', 8, 12400, 13), lineOf('FG-MOD-105', 20, 5600, 13)],
    },
  ]
  const requisitions = [
    {
      number: 'SQ-202612-0001', date: '2026-12-02', period: '2026-12', applicant: '赵刚', department: 'D04',
      requiredDate: '2026-12-15', status: 'approved', submittedAt: '2026-12-02 15:00:00',
      approvedBy: '张慧', approvedAt: '2026-12-02 17:40:00', remark: '12 月铝板与不锈钢补充采购',
      lines: [lineOf('RM-AL-001', 2000, 25.8, 13), lineOf('RM-ST-002', 5000, 17.9, 13)],
    },
    {
      number: 'SQ-202612-0002', date: '2026-12-05', period: '2026-12', applicant: '何军', department: 'D05',
      requiredDate: '2026-12-20', status: 'submitted', submittedAt: '2026-12-05 14:10:00',
      approvedBy: '', approvedAt: null, remark: '装配线控制主板与端子补料',
      lines: [lineOf('RM-PCB-003', 500, 31.5, 13), lineOf('RM-CON-005', 3000, 2.4, 13)],
    },
  ]
  return transaction(db, () => {
    for (const [customerCode, materialCode, price, from, to, remark] of DEMO_SALES_POLICIES) {
      const customer = customers[customerCode] || customerOf(customerCode)
      const material = materials[materialCode] || materialOf(materialCode)
      if (!customer || !material) continue
      run(db, 'INSERT OR IGNORE INTO sales_prices (customer_id, material_id, price, tax_rate, effective_from, effective_to, status, remark, created_at, updated_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [customer.id, material.id, price, material.tax_rate, from, to, 'active', remark, nowStamp(), nowStamp()])
    }
    for (const [supplierCode, materialCode, price, from, to, remark] of DEMO_PURCHASE_POLICIES) {
      const supplier = suppliers[supplierCode] || get(db, 'SELECT * FROM suppliers WHERE code = ?', [supplierCode])
      const material = materials[materialCode] || materialOf(materialCode)
      if (!supplier || !material) continue
      run(db, 'INSERT OR IGNORE INTO purchase_prices (supplier_id, material_id, price, tax_rate, effective_from, effective_to, status, remark, created_at, updated_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [supplier.id, material.id, price, material.tax_rate, from, to, 'active', remark, nowStamp(), nowStamp()])
    }
    for (const item of quotations) {
      if (get(db, 'SELECT id FROM sales_quotations WHERE number = ?', [item.number])) continue
      const amount = round2(item.lines.reduce((sum, line) => round2(sum + line.amount), 0))
      const taxAmount = round2(item.lines.reduce((sum, line) => round2(sum + line.tax_amount), 0))
      const quotationId = insert(db, 'sales_quotations', {
        number: item.number, date: item.date, period: item.period, customer_id: customers[item.customer].id,
        salesman: item.salesman, warehouse_id: null, amount, tax_amount: taxAmount, total: round2(amount + taxAmount),
        status: item.status, remark: item.remark, order_id: null, order_number: '',
        confirmed_at: item.confirmedAt, converted_at: null, cancelled_at: null, created_at: nowStamp(), updated_at: nowStamp(),
      })
      for (const line of item.lines) insert(db, 'sales_quotation_lines', { quotation_id: quotationId, ...line })
    }
    for (const item of requisitions) {
      if (get(db, 'SELECT id FROM purchase_requisitions WHERE number = ?', [item.number])) continue
      const amount = round2(item.lines.reduce((sum, line) => round2(sum + line.amount), 0))
      const taxAmount = round2(item.lines.reduce((sum, line) => round2(sum + line.tax_amount), 0))
      const requisitionId = insert(db, 'purchase_requisitions', {
        number: item.number, date: item.date, period: item.period, applicant: item.applicant,
        department_id: departments[item.department].id, required_date: item.requiredDate,
        amount, tax_amount: taxAmount, total: round2(amount + taxAmount), status: item.status, remark: item.remark,
        submitted_at: item.submittedAt, approved_by: item.approvedBy, approved_at: item.approvedAt,
        rejected_reason: '', order_id: null, order_number: '', converted_at: null, cancelled_at: null,
        created_at: nowStamp(), updated_at: nowStamp(),
      })
      for (const line of item.lines) insert(db, 'purchase_requisition_lines', { requisition_id: requisitionId, ...line })
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('sales_purchase_seed', '1')")
    return { seeded: true, quotations: quotations.length, requisitions: requisitions.length }
  })
}

