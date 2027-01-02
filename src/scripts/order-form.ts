declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: {
      track: (event: string, data?: Record<string, unknown>) => void;
    };
  }
}

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';

export function normalizeBdPhone(rawPhone: string): string {
  return rawPhone
    .replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)))
    .replace(/[\s-]/g, '')
    .replace(/^(\+?88)/, '');
}

export function isValidBdPhone(phone: string): boolean {
  return /^01[3-9]\d{8}$/.test(phone);
}

export function initOrderForm(): void {
  const form = document.getElementById('order') as HTMLFormElement | null;
  const msg = document.getElementById('msg') as HTMLParagraphElement | null;
  if (!form || !msg) return;

  const orderUrl = (form.dataset.orderUrl ?? '').trim();
  let isSubmitting = false;

  form.addEventListener('submit', (e: SubmitEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(form);
    const btn = form.querySelector('button');
    if (!btn) return;

    // Honeypot check
    if (formData.get('website')) return;

    const rawPhone = String(formData.get('phone') ?? '');
    const normalizedPhone = normalizeBdPhone(rawPhone);
    if (!isValidBdPhone(normalizedPhone)) {
      msg.textContent = 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।';
      return;
    }

    formData.set('phone', normalizedPhone);
    formData.delete('website');

    if (!orderUrl) {
      msg.textContent = 'অর্ডার সিস্টেম এখনো চালু হয়নি।';
      return;
    }

    isSubmitting = true;
    btn.disabled = true;
    msg.textContent = 'পাঠানো হচ্ছে...';

    const params = new URLSearchParams();
    formData.forEach((value, key) => {
      params.append(key, String(value));
    });

    fetch(orderUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: params })
      .then(async (res) => {
        const json = await res.json() as {
          ok?: boolean;
          message?: string;
          errors?: Array<{ message?: string }>;
          order?: { totalAmount?: number };
        };
        if (!res.ok || !json.ok) {
          const error = new Error(json.errors?.[0]?.message ?? json.message ?? 'অর্ডার যায়নি। আবার চেষ্টা করুন।');
          throw error;
        }
        return json;
      })
      .then((json) => {
        if (!json.ok) throw new Error('Order failed');
        const eventPayload = {
          content_name: 'Glowing Gel',
          value: json.order?.totalAmount ?? 890,
          currency: 'BDT',
        };
        if (window.fbq) window.fbq('track', 'Purchase', eventPayload);
        if (window.ttq) window.ttq.track('CompletePayment', eventPayload);
        form.reset();
        isSubmitting = false;
        msg.textContent = 'ধন্যবাদ! অর্ডার পেয়েছি, কনফার্ম করতে ফোন করা হবে।';
      })
      .catch((error: unknown) => {
        isSubmitting = false;
        btn.disabled = false;
        msg.textContent = error instanceof Error ? error.message : 'অর্ডার যায়নি। আবার চেষ্টা করুন।';
      });
  });
}
