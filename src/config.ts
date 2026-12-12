import { BacAccount } from './types';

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
    accountNumber: '751758781',
    holderName: 'Angel Gustavo Florentino Donaire',
    currency: 'Lempiras (HNL)',
    accountType: 'Cuenta en Moneda Local',
  },
];
