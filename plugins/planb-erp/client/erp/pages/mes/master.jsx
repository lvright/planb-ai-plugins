/**
 * 兼容旧路由 mes-master：车间基础已拆分。
 *
 * 工作中心维护移到基础资料「车间基础」（pages/production/work-centers.jsx），
 * 工艺路线与工序维护移到生产「工艺路线」（pages/production/process-routes.jsx）。
 * MES 看板空状态与旧书签仍按 mes-master 跳转，这里直接渲染工作中心页，
 * 避免旧入口打开「页面不存在」；新维护入口以导航树为准。
 */
export { default } from '../production/work-centers.jsx'
