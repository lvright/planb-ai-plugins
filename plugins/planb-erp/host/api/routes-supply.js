/**
 * 供应链与生产路由：汇总销售、采购、库存、生产四个域。
 */
import { routes as salesRoutes } from './routes-sales.js'
import { routes as purchaseRoutes } from './routes-purchase.js'
import { routes as inventoryRoutes } from './routes-inventory.js'
import { routes as productionRoutes } from './routes-production.js'

export const routes = [
  ...salesRoutes,
  ...purchaseRoutes,
  ...inventoryRoutes,
  ...productionRoutes,
]
