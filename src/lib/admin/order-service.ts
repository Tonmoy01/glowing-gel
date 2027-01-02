import { MOCK_ORDERS } from './mock-orders';
import type {
  DashboardStats,
  Order,
  OrderQueryParams,
  OrderStatus,
  PaginatedOrdersResult,
} from './order-types';
import { getAdminAccessToken } from './auth-service';

/**
 * Service interface designed for future backend API integration.
 * Planned endpoints:
 *  - GET    /api/admin/orders
 *  - GET    /api/admin/orders/:id
 *  - PATCH  /api/admin/orders/:id/status
 *  - GET    /api/admin/dashboard/stats
 */
export interface OrderService {
  getOrders(params?: OrderQueryParams): PaginatedOrdersResult;
  getAllOrders(): Order[];
  getOrderById(id: string): Order | undefined;
  updateOrderStatus(id: string, status: OrderStatus): Order | undefined;
  deleteOrder(id: string): boolean;
  getDashboardStats(referenceDate?: string): DashboardStats;
  getRecentOrders(limit?: number): Order[];
  resetMockData(): void;
}

/**
 * Reference "today" date string (YYYY-MM-DD) for the mock dataset so stats
 * remain deterministic during frontend development.
 */
export const MOCK_REFERENCE_DATE = '2026-12-30';

export function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

export function formatOrderDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatOrderDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getIsoDatePart(isoDate: string): string {
  return isoDate.slice(0, 10);
}

class MockOrderService implements OrderService {
  private orders: Order[];

  constructor(initialOrders: Order[]) {
    this.orders = initialOrders.map((order) => ({ ...order }));
  }

  getAllOrders(): Order[] {
    return this.orders.map((order) => ({ ...order }));
  }

  getOrders(params: OrderQueryParams = {}): PaginatedOrdersResult {
    const {
      search = '',
      status = 'all',
      dateFrom = '',
      dateTo = '',
      page = 1,
      pageSize = 10,
    } = params;

    const normalizedQuery = search.trim().toLowerCase();

    const filtered = this.orders.filter((order) => {
      if (status !== 'all' && order.status !== status) {
        return false;
      }

      if (normalizedQuery) {
        const matchesId = order.id.toLowerCase().includes(normalizedQuery);
        const matchesName = order.customerName.toLowerCase().includes(normalizedQuery);
        const matchesPhone = order.phone.toLowerCase().includes(normalizedQuery);
        if (!matchesId && !matchesName && !matchesPhone) {
          return false;
        }
      }

      const orderDatePart = getIsoDatePart(order.createdAt);
      if (dateFrom && orderDatePart < dateFrom) {
        return false;
      }
      if (dateTo && orderDatePart > dateTo) {
        return false;
      }

      return true;
    });

    const safePageSize = Math.max(1, pageSize);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIndex = (safePage - 1) * safePageSize;
    const paginatedOrders = filtered
      .slice(startIndex, startIndex + safePageSize)
      .map((order) => ({ ...order }));

    return {
      orders: paginatedOrders,
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    };
  }

  getOrderById(id: string): Order | undefined {
    const found = this.orders.find((order) => order.id === id);
    return found ? { ...found } : undefined;
  }

  updateOrderStatus(id: string, status: OrderStatus): Order | undefined {
    const index = this.orders.findIndex((order) => order.id === id);
    if (index === -1) {
      return undefined;
    }
    this.orders[index] = {
      ...this.orders[index],
      status,
    };
    return { ...this.orders[index] };
  }

  deleteOrder(id: string): boolean {
    const index = this.orders.findIndex((order) => order.id === id);
    if (index === -1) return false;
    this.orders.splice(index, 1);
    return true;
  }

  getDashboardStats(referenceDate: string = MOCK_REFERENCE_DATE): DashboardStats {
    let pendingOrders = 0;
    let confirmedOrders = 0;
    let processingOrders = 0;
    let shippedOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;
    let totalRevenue = 0;
    let todaysOrders = 0;

    for (const order of this.orders) {
      switch (order.status) {
        case 'pending':
          pendingOrders++;
          break;
        case 'confirmed':
          confirmedOrders++;
          break;
        case 'processing':
          processingOrders++;
          break;
        case 'shipped':
          shippedOrders++;
          break;
        case 'delivered':
          deliveredOrders++;
          break;
        case 'cancelled':
          cancelledOrders++;
          break;
      }

      if (order.status !== 'cancelled') {
        totalRevenue += order.totalAmount;
      }

      if (getIsoDatePart(order.createdAt) === referenceDate) {
        todaysOrders++;
      }
    }

    return {
      totalOrders: this.orders.length,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
      todaysOrders,
    };
  }

  getRecentOrders(limit: number = 6): Order[] {
    return this.orders
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((order) => ({ ...order }));
  }

  resetMockData(): void {
    this.orders = MOCK_ORDERS.map((order) => ({ ...order }));
  }
}

const API_BASE_URL = (import.meta.env.PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

function statusFromApi(status: string): OrderStatus {
  return status.toLowerCase() as OrderStatus;
}

function mapApiOrder(order: Record<string, unknown>): Order {
  return {
    id: String(order.id),
    customerName: String(order.customerName ?? ''),
    phone: String(order.customerPhone ?? ''),
    address: String(order.customerAddress ?? ''),
    productName: String(order.productName ?? 'Glowing Gel'),
    quantity: Number(order.quantity ?? 1),
    unitPrice: Number(order.unitPrice ?? 890),
    totalAmount: Number(order.totalAmount ?? 890),
    paymentMethod: 'COD',
    status: statusFromApi(String(order.status ?? 'PENDING')),
    createdAt: String(order.createdAt),
  };
}

function apiHeaders(): HeadersInit {
  const token = getAdminAccessToken();
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}

class ApiOrderService implements OrderService {
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers: { ...apiHeaders(), ...(options.headers ?? {}) },
    });
    const json = await res.json() as { success?: boolean; message?: string; data?: T };
    if (!res.ok) throw new Error(json.message ?? 'Order API request failed');
    return (json.data ?? json) as T;
  }

  getOrders(params: OrderQueryParams = {}): PaginatedOrdersResult {
    // The UI calls this synchronously; API-backed rendering is handled by async wrappers below.
    throw new Error('Use API async methods');
  }

  getAllOrders(): Order[] {
    throw new Error('Use API async methods');
  }

  getOrderById(_id: string): Order | undefined {
    throw new Error('Use API async methods');
  }

  updateOrderStatus(_id: string, _status: OrderStatus): Order | undefined {
    throw new Error('Use API async methods');
  }

  deleteOrder(_id: string): boolean {
    throw new Error('Use API async methods');
  }

  getDashboardStats(_referenceDate?: string): DashboardStats {
    throw new Error('Use API async methods');
  }

  getRecentOrders(_limit?: number): Order[] {
    throw new Error('Use API async methods');
  }

  resetMockData(): void {}
}

export const orderService: OrderService = API_BASE_URL
  ? new ApiOrderService()
  : new MockOrderService(MOCK_ORDERS);

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAdminAccessToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  const json = await res.json() as { success?: boolean; message?: string; data?: T };
  if (!res.ok) throw new Error(json.message ?? 'Order API request failed');
  return (json.data ?? json) as T;
}

export async function getApiOrders(params: OrderQueryParams = {}): Promise<PaginatedOrdersResult> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.status && params.status !== 'all') query.set('status', params.status.toUpperCase());
  if (params.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params.dateTo) query.set('dateTo', params.dateTo);
  if (params.page) query.set('page', String(params.page));
  if (params.pageSize) query.set('pageSize', String(params.pageSize));

  const result = await apiFetch<{ orders: Record<string, unknown>[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(
    `/api/orders${query.size ? `?${query.toString()}` : ''}`
  );
  return {
    orders: result.orders.map(mapApiOrder),
    total: result.pagination.total,
    page: result.pagination.page,
    pageSize: result.pagination.pageSize,
    totalPages: result.pagination.totalPages,
  };
}

export async function getApiDashboardStats(): Promise<DashboardStats> {
  const stats = await apiFetch<Record<string, number>>('/api/dashboard/stats');
  return {
    totalOrders: stats.totalOrders ?? 0,
    pendingOrders: stats.pendingOrders ?? 0,
    confirmedOrders: stats.confirmedOrders ?? 0,
    processingOrders: stats.processingOrders ?? 0,
    shippedOrders: stats.shippedOrders ?? 0,
    deliveredOrders: stats.deliveredOrders ?? 0,
    cancelledOrders: stats.cancelledOrders ?? 0,
    totalRevenue: stats.totalSales ?? 0,
    todaysOrders: stats.todaysOrders ?? 0,
  };
}

export async function updateApiOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  const result = await apiFetch<{ order: Record<string, unknown> }>(
    `/api/orders/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: JSON.stringify({ status: status.toUpperCase() }) }
  );
  return mapApiOrder(result.order);
}

export async function deleteApiOrder(id: string): Promise<void> {
  await apiFetch<{ deleted: boolean }>(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function getApiOrderById(id: string): Promise<Order> {
  const result = await apiFetch<{ order: Record<string, unknown> }>(
    `/api/orders/${encodeURIComponent(id)}`
  );
  return mapApiOrder(result.order);
}
