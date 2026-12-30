/**
 * Shared DOM helpers for admin authentication forms.
 */

const BASE_INPUT_CLASSES = [
  'border-slate-200',
  'focus:border-slate-400',
  'focus:ring-slate-900/10',
];

const ERROR_INPUT_CLASSES = [
  'border-rose-300',
  'focus:border-rose-500',
  'focus:ring-rose-500/15',
];

export function setFieldError(inputId: string, message: string | null): void {
  const input = document.getElementById(inputId) as HTMLInputElement | null;
  const errorEl = document.getElementById(`${inputId}-error`);
  if (!input || !errorEl) return;

  if (message) {
    input.setAttribute('aria-invalid', 'true');
    input.classList.remove(...BASE_INPUT_CLASSES);
    input.classList.add(...ERROR_INPUT_CLASSES);
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  } else {
    input.removeAttribute('aria-invalid');
    input.classList.remove(...ERROR_INPUT_CLASSES);
    input.classList.add(...BASE_INPUT_CLASSES);
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }
}

export function showAuthAlert(
  alertId: string,
  variant: 'error' | 'success',
  message: string
): void {
  const alertEl = document.getElementById(alertId);
  if (!alertEl) return;

  const messageEl = alertEl.querySelector<HTMLElement>('[data-alert-message]');
  const errorIcon = alertEl.querySelector<SVGElement>('[data-alert-icon-error]');
  const successIcon = alertEl.querySelector<SVGElement>('[data-alert-icon-success]');

  alertEl.classList.remove(
    'hidden',
    'border-rose-200',
    'bg-rose-50',
    'text-rose-800',
    'border-emerald-200',
    'bg-emerald-50',
    'text-emerald-800'
  );

  if (variant === 'error') {
    alertEl.classList.add('border-rose-200', 'bg-rose-50', 'text-rose-800');
    errorIcon?.classList.remove('hidden');
    successIcon?.classList.add('hidden');
  } else {
    alertEl.classList.add('border-emerald-200', 'bg-emerald-50', 'text-emerald-800');
    successIcon?.classList.remove('hidden');
    errorIcon?.classList.add('hidden');
  }

  if (messageEl) {
    messageEl.textContent = message;
  }
}

export function hideAuthAlert(alertId: string): void {
  const alertEl = document.getElementById(alertId);
  alertEl?.classList.add('hidden');
}

export function setSubmitLoading(
  button: HTMLButtonElement | null,
  isLoading: boolean,
  idleLabel: string,
  loadingLabel: string
): void {
  if (!button) return;
  const labelEl = button.querySelector<HTMLElement>('[data-btn-label]');
  const spinnerEl = button.querySelector<SVGElement>('[data-btn-spinner]');

  button.disabled = isLoading;
  if (labelEl) {
    labelEl.textContent = isLoading ? loadingLabel : idleLabel;
  }
  spinnerEl?.classList.toggle('hidden', !isLoading);
}
