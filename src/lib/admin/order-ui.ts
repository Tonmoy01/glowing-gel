import {
  ALL_ORDER_STATUSES,
  ORDER_STATUS_META,
  type Order,
  type OrderStatus,
} from './order-types';
import {
  formatCurrency,
  formatOrderDate,
  formatOrderDateTime,
  orderService,
} from './order-service';
import { getApiOrderById, updateApiOrderStatus } from './order-service';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderStatusBadgeHtml(status: OrderStatus): string {
  const meta = ORDER_STATUS_META[status];
  return `<span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}">
    <span class="h-1.5 w-1.5 rounded-full ${meta.dotClass}"></span>
    ${escapeHtml(meta.label)}
  </span>`;
}

export interface RenderOrdersOptions {
  compact?: boolean;
  tableBody: HTMLElement;
  mobileList: HTMLElement;
  emptyState: HTMLElement;
  onViewOrder: (orderId: string) => void;
  onStatusChange?: (orderId: string, newStatus: OrderStatus) => void;
  onDeleteOrder?: (orderId: string) => void;
}

export function renderOrdersList(
  orders: Order[],
  options: RenderOrdersOptions
): void {
  const {
    compact = false,
    tableBody,
    mobileList,
    emptyState,
    onViewOrder,
    onStatusChange,
    onDeleteOrder,
  } = options;

  if (orders.length === 0) {
    tableBody.innerHTML = '';
    mobileList.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  tableBody.innerHTML = orders
    .map((order) => {
      const statusOptions = ALL_ORDER_STATUSES.map(
        (s) =>
          `<option value="${s}" ${s === order.status ? 'selected' : ''}>${escapeHtml(ORDER_STATUS_META[s].label)}</option>`
      ).join('');

      const statusCell = onStatusChange
        ? `<div class="flex items-center gap-2">
            ${renderStatusBadgeHtml(order.status)}
            <select
              data-inline-status="${escapeHtml(order.id)}"
              aria-label="Change status for ${escapeHtml(order.id)}"
              class="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-xs text-slate-600 hover:border-slate-300 focus:border-slate-400 focus:outline-none cursor-pointer"
            >
              ${statusOptions}
            </select>
          </div>`
        : renderStatusBadgeHtml(order.status);

      return `<tr class="group transition-colors hover:bg-slate-50/80">
        <td class="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 tabular-nums">
          <button type="button" data-view-order="${escapeHtml(order.id)}" class="hover:underline cursor-pointer">
            ${escapeHtml(order.id)}
          </button>
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
          ${escapeHtml(order.customerName)}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-slate-600 tabular-nums">
          ${escapeHtml(order.phone)}
        </td>
        ${
          !compact
            ? `<td class="max-w-[240px] truncate px-4 py-3.5 text-xs text-slate-500" title="${escapeHtml(order.address)}">
                ${escapeHtml(order.address)}
              </td>`
            : ''
        }
        <td class="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
          ${escapeHtml(formatOrderDate(order.createdAt))}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right font-medium text-slate-900 tabular-nums">
          ${escapeHtml(formatCurrency(order.totalAmount))}
        </td>
        ${
          !compact
            ? `<td class="whitespace-nowrap px-4 py-3.5">
                <span class="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  ${escapeHtml(order.paymentMethod)}
                </span>
              </td>`
            : ''
        }
        <td class="whitespace-nowrap px-4 py-3.5">
          ${statusCell}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right">
          <button
            type="button"
            data-view-order="${escapeHtml(order.id)}"
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            View
          </button>
          ${
            onDeleteOrder
              ? `<button type="button" data-delete-order="${escapeHtml(order.id)}" class="ml-1 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 cursor-pointer">Delete</button>`
              : ''
          }
        </td>
      </tr>`;
    })
    .join('');

  mobileList.innerHTML = orders
    .map((order) => {
      return `<div class="p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <button
              type="button"
              data-view-order="${escapeHtml(order.id)}"
              class="tabular-nums text-sm font-semibold text-slate-900 hover:underline cursor-pointer"
            >
              ${escapeHtml(order.id)}
            </button>
            <p class="text-xs text-slate-500">${escapeHtml(formatOrderDate(order.createdAt))}</p>
          </div>
          ${renderStatusBadgeHtml(order.status)}
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span class="text-slate-400">Customer</span>
            <p class="font-medium text-slate-800 truncate">${escapeHtml(order.customerName)}</p>
          </div>
          <div class="text-right">
            <span class="text-slate-400">Phone</span>
            <p class="tabular-nums font-medium text-slate-800">${escapeHtml(order.phone)}</p>
          </div>
        </div>

        ${
          !compact
            ? `<p class="text-xs text-slate-500 line-clamp-2">${escapeHtml(order.address)}</p>`
            : ''
        }

        <div class="flex items-center justify-between border-t border-slate-100 pt-2.5">
          <div class="flex items-center gap-2">
            <span class="tabular-nums text-sm font-semibold text-slate-900">${escapeHtml(formatCurrency(order.totalAmount))}</span>
            <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">${escapeHtml(order.paymentMethod)}</span>
          </div>
          <button
            type="button"
            data-view-order="${escapeHtml(order.id)}"
            class="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            View Details
          </button>
          ${
            onDeleteOrder
              ? `<button type="button" data-delete-order="${escapeHtml(order.id)}" class="inline-flex items-center rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer">Delete</button>`
              : ''
          }
        </div>
      </div>`;
    })
    .join('');

  // Bind View buttons
  const bindViewButtons = (container: HTMLElement) => {
    container.querySelectorAll<HTMLElement>('[data-view-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orderId = btn.dataset.viewOrder;
        if (orderId) onViewOrder(orderId);
      });
    });
  };

  bindViewButtons(tableBody);
  bindViewButtons(mobileList);

  if (onDeleteOrder) {
    [tableBody, mobileList].forEach((container) => {
      container.querySelectorAll<HTMLButtonElement>('[data-delete-order]').forEach((button) => {
        button.addEventListener('click', () => {
          const orderId = button.dataset.deleteOrder;
          if (orderId) onDeleteOrder(orderId);
        });
      });
    });
  }

  if (onStatusChange) {
    tableBody
      .querySelectorAll<HTMLSelectElement>('[data-inline-status]')
      .forEach((select) => {
        select.addEventListener('change', () => {
          const orderId = select.dataset.inlineStatus;
          if (orderId) {
            onStatusChange(orderId, select.value as OrderStatus);
          }
        });
      });
  }
}

export interface ModalController {
  open: (orderId: string) => void;
  close: () => void;
}

export function setupOrderDetailsModal(
  onStatusUpdated: (updatedOrder: Order) => void
): ModalController {
  const modal = document.getElementById('order-details-modal');
  const backdrop = document.getElementById('order-modal-backdrop');
  const closeBtn = document.getElementById('order-modal-close');
  const closeFooterBtn = document.getElementById('order-modal-close-footer');
  const copyPhoneBtn = document.getElementById('modal-copy-phone');
  const copyAddressBtn = document.getElementById('modal-copy-address');
  const statusSelect = document.getElementById('modal-status-select') as HTMLSelectElement | null;
  const statusSaveBtn = document.getElementById('modal-status-save');

  let activeOrderId: string | null = null;
  let activeOrder: Order | null = null;

  function populate(order: Order) {
    const titleEl = document.getElementById('modal-order-title');
    const dateEl = document.getElementById('modal-order-date');
    const badgeEl = document.getElementById('modal-status-badge');
    const nameEl = document.getElementById('modal-customer-name');
    const phoneEl = document.getElementById('modal-customer-phone');
    const addressEl = document.getElementById('modal-customer-address');
    const productEl = document.getElementById('modal-product-name');
    const unitPriceEl = document.getElementById('modal-unit-price');
    const qtyEl = document.getElementById('modal-quantity');
    const paymentEl = document.getElementById('modal-payment-method');
    const totalEl = document.getElementById('modal-total-amount');

    if (titleEl) titleEl.textContent = `Order ${order.id}`;
    if (dateEl) dateEl.textContent = formatOrderDateTime(order.createdAt);
    if (badgeEl) badgeEl.innerHTML = renderStatusBadgeHtml(order.status);
    if (nameEl) nameEl.textContent = order.customerName;
    if (phoneEl) phoneEl.textContent = order.phone;
    if (addressEl) addressEl.textContent = order.address;
    if (productEl) productEl.textContent = order.productName;
    if (unitPriceEl) unitPriceEl.textContent = formatCurrency(order.unitPrice);
    if (qtyEl) qtyEl.textContent = String(order.quantity);
    if (paymentEl) paymentEl.textContent = 'Cash on Delivery (COD)';
    if (totalEl) totalEl.textContent = formatCurrency(order.totalAmount);
    if (statusSelect) statusSelect.value = order.status;
  }

  async function open(orderId: string) {
    const apiEnabled = Boolean(import.meta.env.PUBLIC_API_BASE_URL);
    const order = apiEnabled
      ? await getApiOrderById(orderId)
      : orderService.getOrderById(orderId);
    if (!order || !modal) return;
    activeOrderId = order.id;
    activeOrder = order;
    populate(order);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.classList.add('overflow-hidden');
  }

  function close() {
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.classList.remove('overflow-hidden');
    activeOrderId = null;
    activeOrder = null;
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      window.showAdminToast?.(`${label} copied to clipboard`, 'success');
    } catch {
      window.showAdminToast?.(`Unable to copy ${label.toLowerCase()}`, 'warning');
    }
  }

  backdrop?.addEventListener('click', close);
  closeBtn?.addEventListener('click', close);
  closeFooterBtn?.addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
      close();
    }
  });

  copyPhoneBtn?.addEventListener('click', () => {
    if (activeOrder) copyText(activeOrder.phone, 'Phone number');
  });

  copyAddressBtn?.addEventListener('click', () => {
    if (activeOrder) copyText(activeOrder.address, 'Address');
  });

  statusSaveBtn?.addEventListener('click', async () => {
    if (!activeOrderId || !statusSelect) return;
    const nextStatus = statusSelect.value as OrderStatus;
    const apiEnabled = Boolean(import.meta.env.PUBLIC_API_BASE_URL);
    const updated = apiEnabled
      ? await updateApiOrderStatus(activeOrderId, nextStatus)
      : orderService.updateOrderStatus(activeOrderId, nextStatus);
    if (updated) {
      activeOrder = updated;
      populate(updated);
      onStatusUpdated(updated);
      const message = import.meta.env.PUBLIC_API_BASE_URL
        ? `Order ${updated.id} marked as ${ORDER_STATUS_META[updated.status].label}`
        : `Order ${updated.id} marked as ${ORDER_STATUS_META[updated.status].label} (temporary mock state)`;
      window.showAdminToast?.(message, 'success');
    }
  });

  return { open, close };
}
