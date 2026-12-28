import { TestBed } from '@angular/core/testing';
import { AmountFormatServiceImpl } from './amount-format.service';

describe('AmountFormatServiceImpl', () => {
  let service: AmountFormatServiceImpl;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AmountFormatServiceImpl);
  });

  it.each([
    [0, '0.00'],
    [25, '25.00'],
    [16.5, '16.50'],
    [2.346, '2.35'],
    [999.99, '999.99'],
    [1000, '1 000.00'],
    [-999.99, '-999.99'],
    [-1685.4, '-1 685.40'],
    [1234567.891, '1 234 567.89'],
  ])('formats %s as "%s"', (amount, expected) => {
    expect(service.format(amount)).toBe(expected);
  });

  it('separates thousands with a normal space', () => {
    expect(service.format(1000).charCodeAt(1)).toBe(32);
  });
});
