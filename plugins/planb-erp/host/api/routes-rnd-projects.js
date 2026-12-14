/**
 * 研发项目与研发项目模板路由：/erp/api/rnd-projects 与 /erp/api/rnd-project-templates。
 *
 * 处理器只整理查询参数、取当前操作员并写审计；项目 / 任务 / 里程碑 / 模板的字段校验、
 * 模板套用、销售订单绑定、来源与流程链路聚合与风险规则都在 services/ 下。写方法由路由器按
 * business.write 权限统一拦截，登录后只读可看。任务与里程碑用独立子路径，模板用独立前缀，
 * 避免与 /rnd-projects/:id 的两段式模式互相抢占。
 */
import { queryText } from './helpers.js'
import {
  completeMilestone, createMilestone, createProject, createTask, deleteMilestone, deleteProject,
  deleteTask, getProject, listProjects, listRndOwners, RND_PROJECT_META, saveProject,
  updateMilestone, updateTask,
} from '../services/rnd-projects.js'
import {
  createTemplate, deleteTemplate, getTemplate, listTemplates, RND_TEMPLATE_META, saveTemplate,
} from '../services/rnd-project-templates.js'

function listQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    phase: queryText(api.query, 'phase'),
    owner: queryText(api.query, 'owner'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function templateQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    phase: queryText(api.query, 'phase'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '50'),
  }
}

function actorOf(api) {
  return api.store.currentUser()
}

function textOf(value) {
  return value === undefined || value === null ? '' : String(value)
}

function projectDisplayOf(result) {
  const row = result && result.row ? result.row : {}
  return textOf(row.number) + ' · ' + textOf(row.name)
}

/** 项目创建 / 保存的审计摘要：带上模板、来源订单与流程完成阶段，便于事后追溯来源。 */
function projectSourceTextOf(result) {
  const row = result && result.row ? result.row : {}
  const parts = []
  if (row.template_name) parts.push('模板 ' + row.template_name)
  if (row.sales_order_number) parts.push('销售订单 ' + row.sales_order_number)
  const flow = result && result.flow ? result.flow : null
  if (flow) parts.push('流程阶段 ' + flow.completed_stages + '/' + flow.total_stages)
  return parts.length ? ' · ' + parts.join(' · ') : ''
}

export const routes = [
  // 模板字典接口必须排在 /rnd-project-templates/:id 之前，否则 meta 会被当成模板 ID
  ['GET', '/rnd-project-templates/meta', (api) => ({ ...RND_TEMPLATE_META, owners: listRndOwners(api.db) })],
  ['GET', '/rnd-project-templates', (api) => listTemplates(api.db, templateQuery(api))],
  ['POST', '/rnd-project-templates', (api) => {
    const result = createTemplate(api.db, api.body)
    api.audit('rnd.template.create', 'rnd_project_template', result.id,
      result.code + ' · ' + result.name + ' · 阶段 ' + result.phase_label + ' · 任务 ' + result.task_total +
      ' 个、里程碑 ' + result.milestone_total + ' 个')
    return { row: result }
  }],
  ['GET', '/rnd-project-templates/:id', (api) => ({ row: getTemplate(api.db, api.params.id) })],
  ['PUT', '/rnd-project-templates/:id', (api) => {
    const result = saveTemplate(api.db, api.params.id, api.body)
    api.audit('rnd.template.update', 'rnd_project_template', result.id,
      result.code + ' · ' + result.name + ' · ' + result.status_label + ' · 任务 ' + result.task_total +
      ' 个、里程碑 ' + result.milestone_total + ' 个')
    return { row: result }
  }],
  ['DELETE', '/rnd-project-templates/:id', (api) => {
    const result = deleteTemplate(api.db, api.params.id)
    api.audit('rnd.template.delete', 'rnd_project_template', result.id, result.code + ' · ' + result.name)
    return result
  }],
  // 项目字典接口同样排在 /rnd-projects/:id 之前
  ['GET', '/rnd-projects/meta', (api) => ({ ...RND_PROJECT_META, owners: listRndOwners(api.db) })],
  ['GET', '/rnd-projects', (api) => listProjects(api.db, listQuery(api))],
  ['POST', '/rnd-projects', (api) => {
    const result = createProject(api.db, api.body, actorOf(api))
    api.audit('rnd.project.create', 'rnd_project', result.row.id,
      projectDisplayOf(result) + ' · 阶段 ' + result.row.phase_label + ' · 负责人 ' + (result.row.owner || '未指定') +
      projectSourceTextOf(result))
    return result
  }],
  ['PUT', '/rnd-projects/tasks/:taskId', (api) => {
    const result = updateTask(api.db, api.params.taskId, api.body)
    api.audit('rnd.project.task.update', 'rnd_project_task', result.row.id,
      '项目 #' + result.row.project_id + ' 任务「' + result.row.name + '」 ' + result.row.status_label + ' 进度 ' + result.row.progress + '%')
    return result
  }],
  ['DELETE', '/rnd-projects/tasks/:taskId', (api) => {
    const result = deleteTask(api.db, api.params.taskId)
    api.audit('rnd.project.task.delete', 'rnd_project_task', result.id, '项目 #' + result.project_id + ' 任务「' + result.name + '」')
    return result
  }],
  ['PUT', '/rnd-projects/milestones/:id', (api) => {
    const result = updateMilestone(api.db, api.params.id, api.body)
    api.audit('rnd.project.milestone.update', 'rnd_project_milestone', result.row.id,
      '项目 #' + result.row.project_id + ' 里程碑「' + result.row.name + '」 ' + result.row.status_label + ' 计划 ' + result.row.plan_date)
    return result
  }],
  ['DELETE', '/rnd-projects/milestones/:id', (api) => {
    const result = deleteMilestone(api.db, api.params.id)
    api.audit('rnd.project.milestone.delete', 'rnd_project_milestone', result.id,
      '项目 #' + result.project_id + ' 里程碑「' + result.name + '」')
    return result
  }],
  ['POST', '/rnd-projects/milestones/:id/complete', (api) => {
    const result = completeMilestone(api.db, api.params.id, api.body)
    api.audit('rnd.project.milestone.complete', 'rnd_project_milestone', result.row.id,
      '项目 #' + result.row.project_id + ' 里程碑「' + result.row.name + '」实际达成 ' + result.row.actual_date)
    return result
  }],
  ['POST', '/rnd-projects/:id/tasks', (api) => {
    const result = createTask(api.db, api.params.id, api.body)
    api.audit('rnd.project.task.create', 'rnd_project_task', result.row.id,
      '项目 #' + result.project_id + ' 新增任务「' + result.row.name + '」 ' + result.row.status_label + ' 进度 ' + result.row.progress + '%')
    return result
  }],
  ['POST', '/rnd-projects/:id/milestones', (api) => {
    const result = createMilestone(api.db, api.params.id, api.body)
    api.audit('rnd.project.milestone.create', 'rnd_project_milestone', result.row.id,
      '项目 #' + result.project_id + ' 新增里程碑「' + result.row.name + '」计划 ' + result.row.plan_date)
    return result
  }],
  ['GET', '/rnd-projects/:id', (api) => getProject(api.db, api.params.id)],
  ['PUT', '/rnd-projects/:id', (api) => {
    const result = saveProject(api.db, api.params.id, api.body)
    api.audit('rnd.project.update', 'rnd_project', result.row.id,
      projectDisplayOf(result) + ' · ' + result.row.status_label + ' / ' + result.row.phase_label +
      ' · 任务 ' + result.summary.task_total + ' 个、里程碑 ' + result.summary.milestone_total + ' 个、关联 ' + result.row.link_count + ' 项' +
      projectSourceTextOf(result))
    return result
  }],
  ['DELETE', '/rnd-projects/:id', (api) => {
    const result = deleteProject(api.db, api.params.id)
    api.audit('rnd.project.delete', 'rnd_project', result.id,
      result.number + ' · ' + result.name + '（级联删除任务 ' + result.tasks_removed + ' 个、里程碑 ' + result.milestones_removed + ' 个）')
    return result
  }],
]
