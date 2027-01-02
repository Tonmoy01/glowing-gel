import { getAdminAccessToken } from './auth-service';

export interface ProductSettings {
  id: string;
  name: string;
  size: string;
  price: number;
  imageUrl: string;
}

const API_BASE_URL = (import.meta.env.PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

async function requestProduct(path: string, options: RequestInit = {}): Promise<ProductSettings> {
  if (!API_BASE_URL) throw new Error('Backend API is not configured.');

  const token = getAdminAccessToken();
  const isMultipart = options.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(!isMultipart ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  const body = await response.json() as {
    success?: boolean;
    message?: string;
    data?: { product?: ProductSettings };
  };
  if (!response.ok || !body.data?.product) {
    throw new Error(body.message ?? 'Unable to load product settings.');
  }
  return body.data.product;
}

export function getPublicProduct(): Promise<ProductSettings> {
  return requestProduct('/api/product');
}

export function getAdminProduct(): Promise<ProductSettings> {
  return requestProduct('/api/product');
}

export function getProductImageUrl(imageUrl: string): string {
  if (!imageUrl.startsWith('/uploads/') || !API_BASE_URL) return imageUrl;
  return new URL(imageUrl, API_BASE_URL).toString();
}

export function saveAdminProduct(data: { price: number; image?: File }): Promise<ProductSettings> {
  const formData = new FormData();
  formData.append('price', String(data.price));
  if (data.image) formData.append('image', data.image);

  return requestProduct('/api/dashboard/product', {
    method: 'PATCH',
    body: formData,
  });
}
