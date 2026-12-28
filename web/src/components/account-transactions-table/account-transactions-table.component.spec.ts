import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { AccountTransactionsTableComponent } from './account-transactions-table.component';
import { ACCOUNT_TRANSACTION_SERVICE } from '@services/account-transaction.service';
import { AccountTransactionRecordType } from '@models/accountTransactionModel';
import { AMOUNT_FORMAT_SERVICE, AmountFormatServiceImpl } from '@services/amount-format.service';

describe('AccountTransactionsTableComponent amounts', () => {
  const transaction = (amount: number, balance?: number) => ({
    id: `${amount}`,
    amount,
    balance,
    recordType: AccountTransactionRecordType.normal,
  });

  async function renderRows() {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService({ defaultLanguage: 'en' }),
        { provide: AMOUNT_FORMAT_SERVICE, useClass: AmountFormatServiceImpl },
        {
          provide: ACCOUNT_TRANSACTION_SERVICE,
          useValue: {
            transactionsVersion: signal(0),
            getPageByAccount: async () => ({
              transactions: [transaction(2300, 7244.93), transaction(-1685.4)],
              totalPages: 1,
            }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AccountTransactionsTableComponent);
    fixture.componentRef.setInput('accountId', 'account-1');
    await fixture.whenStable();
    fixture.detectChanges();
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll('tr.mat-mdc-row')].map(
      (row) => [...row.querySelectorAll('td')].slice(3),
    );
  }

  it('should format amounts and balances, leaving a missing balance empty', async () => {
    const rows = await renderRows();
    expect(rows.map((cells) => cells.map((c) => c.textContent?.trim()))).toEqual([
      ['2 300.00', '7 244.93'],
      ['-1 685.40', ''],
    ]);
  });

  it('should mark positive and negative amount cells', async () => {
    const [[income], [expense]] = await renderRows();
    expect(income.classList).toContain('transaction-table__amount--positive');
    expect(expense.classList).toContain('transaction-table__amount--negative');
  });
});
