import { BacAccount, WhatsAppContact } from './types';

export const STORE_NAME = 'Bazar Navideño';
export const STORE_TAGLINE = 'Piezas únicas de temporada';
export const CURRENCY_SYMBOL = 'L';

// Apertura oficial: Domingo 20 de diciembre de 2026, 12:00 AM (Hora Honduras UTC-6)
export const BAZAAR_OPENING_ISO = '2026-12-20T00:00:00-06:00';
export const BAZAAR_OPENING_TIME = new Date(BAZAAR_OPENING_ISO).getTime();

// Cierre oficial: Hoy martes 29 de diciembre de 2026, 7:00 PM (Hora Honduras UTC-6)
export const BAZAAR_CLOSING_ISO = '2026-12-29T19:00:00-06:00';
export const BAZAAR_CLOSING_TIME = new Date(BAZAAR_CLOSING_ISO).getTime();

export const APPS_SCRIPT_URL = (
  import.meta.env.VITE_APPS_SCRIPT_URL || ''
).trim();

export const BAC_ACCOUNTS: BacAccount[] = [
  {
    id: 'bac-oscar',
    bank: 'BAC Credomatic',
    accountNumber: '793174670',
    holderName: 'Oscar Andres Coello Avila',
    currency: 'Lempiras (HNL)',
    accountType: 'Cuenta en Moneda Local',
  },
  {
    id: 'bac-angel',
    bank: 'BAC Credomatic',
    accountNumber: '791648180',
    holderName: 'ANGEL GUSTAVO FLORENTINO DONAIRE',
    currency: 'Lempiras (HNL)',
    accountType: 'Cuenta en Moneda Local',
  },
];

export const WHATSAPP_CONTACTS: WhatsAppContact[] = [
  {
    name: 'Oscar Coello',
    displayPhone: '+504 8843-2262',
    waNumber: '50488432262',
  },
  {
    name: 'Angel Florentino',
    displayPhone: '+504 3239-4660',
    waNumber: '50432394660',
  },
];
