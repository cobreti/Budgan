import { Injectable, InjectionToken } from '@angular/core';

export interface AmountFormatService {
  /** Formats an amount with 2 decimals and a space as thousands separator, e.g. `-1 685.40`. */
  format(amount: number): string;
}

export const AMOUNT_FORMAT_SERVICE = new InjectionToken<AmountFormatService>('AmountFormatService');

@Injectable({
  providedIn: 'root',
})
export class AmountFormatServiceImpl implements AmountFormatService {
  format(amount: number): string {
    const [intPart, decPart] = amount.toFixed(2).split('.');
    const sign = intPart.startsWith('-') ? '-' : '';
    const intAbs = sign ? intPart.slice(1) : intPart;
    const grouped = intAbs.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${sign}${grouped}.${decPart}`;
  }
}
