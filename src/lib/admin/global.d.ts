export {};

declare global {
  interface Window {
    showAdminToast?: (
      message: string,
      variant?: 'success' | 'info' | 'warning'
    ) => void;
    openOrderModal?: (orderId: string) => void;
  }
}
