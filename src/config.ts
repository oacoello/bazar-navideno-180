import { BacAccount, WhatsAppContact } from './types';

export const STORE_NAME = 'Bazar Navideño';
export const STORE_TAGLINE = 'Piezas únicas de temporada';
export const CURRENCY_SYMBOL = 'L';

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
