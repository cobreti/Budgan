import { ChangeDetectionStrategy, ChangeDetectorRef, Component, effect, inject, input, signal } from '@angular/core';
import moment from 'moment';
import {
  MatAccordion,
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { TranslatePipe } from '@ngx-translate/core';
import { ACCOUNT_TRANSACTION_SERVICE, AccountTransactionService } from '@services/account-transaction.service';
import { LOCALE_SERVICE, LocaleService } from '@services/locale.service';
import { monthBounds, MonthRange, monthsBetween, toMonthKey } from '@/utils/recurring-month';
import { BalanceTrendGraphComponent } from '@views/accounts/account-graphs/balance-trend-graph/balance-trend-graph.component';
import { RecurringPieChartComponent } from '@views/accounts/account-graphs/recurring-pie-chart/recurring-pie-chart.component';
import {
  ACCOUNT_RECURRING_TRANSACTION_SERVICE,
  AccountRecurringTransactionService,
  StructuredTransactionsByRecurringId,
} from '@/services/account-recurring-transaction.service';
import { DateMonthRange, DateRangeComponent } from '@/components/date-range/date-range';
import { AccountTransactionModel } from '@/Models/accountTransactionModel';

@Component({
  selector: 'app-account-graphs',
  templateUrl: './account-graphs.component.html',
  styleUrl: './account-graphs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BalanceTrendGraphComponent,
    RecurringPieChartComponent,
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    TranslatePipe,
    DateRangeComponent,
  ],
})
export class AccountGraphsComponent {
  private readonly _transactionService = inject<AccountTransactionService>(ACCOUNT_TRANSACTION_SERVICE);
  private readonly _recurringTransactionService = inject<AccountRecurringTransactionService>(
    ACCOUNT_RECURRING_TRANSACTION_SERVICE
  );

  private readonly _locale = inject<LocaleService>(LOCALE_SERVICE);
  private readonly _cdr = inject(ChangeDetectorRef);

  readonly accountId = input.required<string>();
  readonly dateMonthRange = signal<DateMonthRange>({});

  readonly selectedStartMonth = signal<string | null>(null);
  readonly selectedEndMonth = signal<string | null>(null);

  protected readonly startMonth = signal<string | null>(null);
  protected readonly endMonth = signal<string | null>(null);

  readonly recurringTransactions = signal<StructuredTransactionsByRecurringId>({});
  readonly nonRecurringTransactions = signal<AccountTransactionModel[]>([]);

  constructor() {
    // Discovers which months are selectable and picks a default month, from
    // the account's full transaction history — so the pickers stay available
    // and in sync with what the graphs below actually show.
    effect(() => {
      const id = this.accountId();
      this._transactionService.transactionsVersion();
      this._loadAvailableMonths(id);
    });

    effect(async () => {
      const id = this.accountId();
      const { startMonth, endMonth } = this.dateMonthRange();

      if (startMonth && endMonth) {
        this.selectedStartMonth.set(startMonth);
        this.selectedEndMonth.set(endMonth);

        await this.updateRecurringTransactions(id, startMonth, endMonth);
        await this.updateNonRecurringTransactions(id, startMonth, endMonth);
      }
    });
  }

  monthLabel(month: string): string {
    return moment(month, 'YYYY-MM').locale(this._locale.currentLocale()).format('MMMM YYYY');
  }

  private async updateRecurringTransactions(accountId: string, startMonth: string, endMonth: string): Promise<void> {
    const start = monthBounds(startMonth).start;
    const end = monthBounds(endMonth).end;

    const recurringTrxs = await this._recurringTransactionService.getStructuredRecurringTransactionsByAccount(
      accountId,
      start,
      end
    );
    this.recurringTransactions.set(recurringTrxs);
  }

  private async updateNonRecurringTransactions(accountId: string, startMonth: string, endMonth: string): Promise<void> {
    const start = monthBounds(startMonth).start;
    const end = monthBounds(endMonth).end;

    const nonRecurringTrxs = await this._transactionService.getNonRecurrentTransactionsByAccount(accountId, start, end);
    this.nonRecurringTransactions.set(nonRecurringTrxs);
  }

  private async _loadAvailableMonths(accountId: string): Promise<void> {
    const dateRange = await this._transactionService.getAccountDateRange(accountId);

    const startDate = dateRange.startDate;
    const endDate = dateRange.endDate;

    if (!startDate || !endDate) {
      this.startMonth.set(null);
      this.endMonth.set(null);
      this._cdr.markForCheck();
      return;
    }

    const startMonthKey = toMonthKey(startDate);
    const endMonthKey = toMonthKey(endDate);
    const range: MonthRange | null = startMonthKey && endMonthKey ? { start: startMonthKey, end: endMonthKey } : null;

    const months = range ? monthsBetween(range) : [];

    // Default to the full available span; keep an existing selection if it's
    // still valid within the (possibly changed) range, otherwise reset it.
    const currentStart = this.startMonth();
    const currentEnd = this.endMonth();
    const validStart = currentStart && months.includes(currentStart) ? currentStart : (months[0] ?? null);
    const validEnd = currentEnd && months.includes(currentEnd) ? currentEnd : (months[months.length - 1] ?? null);

    this.startMonth.set(validStart);
    this.endMonth.set(validStart && validEnd && validEnd < validStart ? validStart : validEnd);

    this._cdr.markForCheck();
  }
}
