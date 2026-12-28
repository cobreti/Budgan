import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  ViewChild,
} from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { TranslatePipe } from '@ngx-translate/core';
import {
  ACCOUNT_RECURRING_TRANSACTION_SERVICE,
  AccountRecurringTransactionService,
} from '@/services/account-recurring-transaction.service';
import { AccountRecurringTransactionModel } from '@/Models/accountRecurringTransactionModel';
import { AmountComponent } from '@components/amount/amount.component';

@Component({
  selector: 'app-account-recurring-transactions-table',
  templateUrl: './account-recurring-transactions-table.component.html',
  styleUrl: './account-recurring-transactions-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTableModule, MatSortModule, TranslatePipe, AmountComponent],
})
export class AccountRecurringTransactionsTableComponent implements AfterViewInit {
  private readonly _recurringTransactionService =
    inject<AccountRecurringTransactionService>(
      ACCOUNT_RECURRING_TRANSACTION_SERVICE
    );

  @ViewChild(MatSort) sort!: MatSort;

  readonly accountId = input.required<string>();

  readonly transactions = signal<AccountRecurringTransactionModel[]>([]);

  readonly pageSize = 25;
  readonly displayedColumns = [
    'description',
    'firstOccurrenceDate',
    'lastOccurrenceDate',
    'transactionCount',
    'averageAmount',
  ];

  dataSource = new MatTableDataSource<AccountRecurringTransactionModel>();

  constructor() {
    effect(() => {
      const accountId = this.accountId();
      this._loadPage(accountId);
    });
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  private async _loadPage(accountId: string): Promise<void> {
    const result =
      await this._recurringTransactionService.getListByAccount(accountId);
    this.transactions.set(result);
    this.dataSource.data = result;
  }

  isPositiveAmount(row: AccountRecurringTransactionModel): boolean {
    return row.averageAmount > 0;
  }

  isNegativeAmount(row: AccountRecurringTransactionModel): boolean {
    return row.averageAmount < 0;
  }
}
