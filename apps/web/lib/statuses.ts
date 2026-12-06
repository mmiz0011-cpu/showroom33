export const PRODUCT_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  SUBMITTED: 'На модерации',
  APPROVED: 'Одобрен',
  REJECTED: 'Отклонён',
  SHIPPING: 'В пути',
  DELIVERED: 'Получен',
  PREPARING: 'Готовится к выставке',
  DISPLAYED: 'На витрине',
  RETURNED: 'Возвращён',
  ARCHIVED: 'Архив',
};

export const PRODUCT_STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  SUBMITTED: 'bg-yellow-100 text-yellow-700',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  SHIPPING: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-indigo-100 text-indigo-700',
  PREPARING: 'bg-purple-100 text-purple-700',
  DISPLAYED: 'bg-emerald-100 text-emerald-700',
  RETURNED: 'bg-gray-100 text-gray-600',
  ARCHIVED: 'bg-gray-100 text-gray-500',
};

export function getProductStatusLabel(status: string): string {
  return PRODUCT_STATUS_LABELS[status] || status;
}

export function getProductStatusColor(status: string): string {
  return PRODUCT_STATUS_COLORS[status] || 'bg-gray-100 text-gray-700';
}
