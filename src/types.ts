export type ProductStatus = 'Disponible' | 'Reservado' | 'Agotado';

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  photos: string[];
  status: ProductStatus;
}

export interface BacAccount {
  id: string;
  bank: string;
  accountNumber: string;
  holderName: string;
  currency: string;
  accountType: string;
}

export interface WhatsAppContact {
  name: string;
  displayPhone: string;
  waNumber: string;
}

export type PaymentMethod = 'transferencia' | 'efectivo' | 'ambos';

export interface OrderSubmission {
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  bacAccountUsed: string;
  itemIds: string[];
  itemsSummary: string;
  total: number;
  transferTotal: number;
  cashTotal: number;
  receiptBase64: string;
  receiptMimeType: string;
  receiptFileName: string;
}

export interface OrderResponse {
  ok: boolean;
  orderId?: string;
  error?: 'ITEMS_UNAVAILABLE' | 'INVALID_REQUEST' | 'SERVER_ERROR';
  unavailableIds?: string[];
  message?: string;
}

export interface SaleRecord {
  timestamp: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  bacAccountUsed: string;
  itemIds: string;
  itemsSummary: string;
  total: number;
  receiptUrl: string;
  paymentStatus: string;
  delivered: boolean;
  deliveryLocation: string;
  deliveryNotes: string;
}

export interface SaleUpdateSubmission {
  pin: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  bacAccountUsed: string;
  itemIds: string;
  itemsSummary: string;
  total: number;
  receiptUrl: string;
  paymentStatus: string;
  delivered: boolean;
  deliveryLocation: string;
  deliveryNotes: string;
}

export interface SaleUpdateResponse {
  ok: boolean;
  sale?: SaleRecord;
  error?: string;
  message?: string;
}

export interface PhotoUploadItem {
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface NewProductSubmission {
  pin: string;
  name: string;
  price: number;
  category: string;
  description: string;
  photos: PhotoUploadItem[];
}

export interface NewProductResponse {
  ok: boolean;
  id?: string;
  photosCount?: number;
  error?: string;
  message?: string;
}
