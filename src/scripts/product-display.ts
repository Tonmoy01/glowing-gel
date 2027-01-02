import { getProductImageUrl, getPublicProduct } from '../lib/admin/product-service';

export async function initProductDisplay(): Promise<void> {
  const baseUrl = (import.meta.env.PUBLIC_API_BASE_URL ?? '').trim();
  if (!baseUrl) return;

  try {
    const product = await getPublicProduct();
    const image = document.querySelector<HTMLImageElement>('[data-product-image]');
    if (image) image.src = getProductImageUrl(product.imageUrl);

    const priceText = `৳${product.price.toLocaleString('en-BD')}`;
    document.querySelectorAll<HTMLElement>('[data-product-price]').forEach((element) => {
      element.textContent = priceText;
    });

    const orderButton = document.querySelector<HTMLButtonElement>('[data-order-submit]');
    if (orderButton) orderButton.textContent = `অর্ডার কনফার্ম করুন (${priceText})`;
  } catch (error) {
    console.error('Unable to load current product details.', error);
  }
}
