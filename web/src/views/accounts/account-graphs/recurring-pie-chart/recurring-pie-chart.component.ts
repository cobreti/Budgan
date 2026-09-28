import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartData, ChartOptions, LegendItem } from 'chart.js';
import { MatOption } from '@angular/material/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect, MatSelectChange, MatSelectTrigger } from '@angular/material/select';
import { ACCOUNT_TRANSACTION_SERVICE, AccountTransactionService } from '@services/account-transaction.service';
import { StructuredTransactionsByRecurringId } from '@services/account-recurring-transaction.service';
import { ViewType } from '@/utils/recurring-month';
import { AccountTransactionModel } from '@/Models/accountTransactionModel';
import { PiechartTransactionsTableComponent } from './piechart-transactions-table/piechart-transactions-table';
import { CommonModule } from '@angular/common';

type RecurringSlice = {
  description: string;
  amount: number;
  income: number;
  expense: number;
};

export type TransactionsByCuratedDescription = Record<string, AccountTransactionModel[]>;

@Component({
  selector: 'app-recurring-pie-chart',
  templateUrl: './recurring-pie-chart.component.html',
  styleUrl: './recurring-pie-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslatePipe,
    BaseChartDirective,
    MatFormField,
    MatLabel,
    MatSelect,
    MatSelectTrigger,
    MatOption,
    PiechartTransactionsTableComponent,
    CommonModule,
  ],
})
export class RecurringPieChartComponent {
  private readonly _transactionService = inject<AccountTransactionService>(ACCOUNT_TRANSACTION_SERVICE);
  private readonly _cdr = inject(ChangeDetectorRef);

  readonly recurringTransactions = input.required<StructuredTransactionsByRecurringId>({});
  readonly nonRecurringTransactions = input.required<AccountTransactionModel[]>();

  protected readonly viewTypes: ViewType[] = ['all', 'expense', 'income'];
  protected readonly viewType = signal<ViewType>('all');

  protected readonly slices = signal<RecurringSlice[]>([]);

  readonly selectedTransactions = signal<AccountTransactionModel[]>([]);
  selectedRecurringTransactionDescription = '';
  readonly selectedColor = signal<string | undefined>(undefined);
  readonly selectedName = signal<string | undefined>(undefined);
  activeRecurringTransactionDescriptions: string[] = [];
  transactionsByCuratedDescription: TransactionsByCuratedDescription = {};

  // Indices manually hidden by clicking a legend entry (Chart.js toggles a
  // pie slice's visibility per data index, not per dataset). Kept in sync
  // with the chart via chartOptions.plugins.legend.onClick below.
  protected readonly hiddenIndices = signal<ReadonlySet<number>>(new Set());

  readonly chartData = computed<ChartData<'pie'>>(() => {
    const slices = this.slices();
    return {
      labels: slices.map((s) => s.description),
      datasets: [{ data: slices.map((s) => s.amount) }],
    };
  });

  // Complete total always includes every detected recurring item, regardless
  // of what the user has hidden from the chart's legend.
  readonly completeTotal = computed(() => this.slices().reduce((sum, s) => sum + s.amount, 0));

  readonly completeIncome = computed(() => this.slices().reduce((sum, s) => sum + s.income, 0));

  readonly completeExpenses = computed(() => this.slices().reduce((sum, s) => sum + s.expense, 0));

  // Calculated total only counts slices still visible on the chart.
  readonly visibleTotal = computed(() => {
    const hidden = this.hiddenIndices();
    if (hidden.size === 0) return this.completeTotal();
    return this.slices().reduce((sum, s, i) => (hidden.has(i) ? sum : sum + s.amount), 0);
  });

  readonly chartOptions: ChartOptions<'pie'> = {
    responsive: true,
    // The chart fills whatever box its container is given (see
    // .recurring-pie-chart__chart-container) instead of deriving its own
    // height from an aspect ratio, so it never grows past the card's bounds.
    maintainAspectRatio: false,
    plugins: {
      // 'right' stacks the legend as a vertical list beside the chart. Items
      // follow the dataset's own order, which `slices` already sorts by
      // amount descending, so the legend reads highest-to-lowest top to bottom.
      legend: {
        position: 'right',
        align: 'start',
        // Reimplements Chart.js's default pie/doughnut legend click (toggle
        // the data index's visibility) so we can mirror the resulting hidden
        // state into hiddenIndices() for the total calculation.
        onClick: (_event, legendItem: LegendItem, legend) => {
          const index = legendItem.index;
          if (index === undefined) return;
          const d = this.slices()[index];
          this.selectedRecurringTransactionDescription = d.description;
          this.updateSelectedTransactions(this.selectedRecurringTransactionDescription);
          this.selectedColor.set(legendItem.fillStyle?.toString());
          this.selectedName.set(legendItem.text);
        },
      },
    },
  };

  constructor() {
    // Recomputed whenever the account, view type, or selected range changes.
    effect(() => {
      const viewType = this.viewType();
      this._transactionService.transactionsVersion();
      this.updateTransactions(viewType);
    });
  }

  viewTypeLabelKey(viewType: ViewType): string {
    if (viewType === 'expense') return 'recurringPieChart.expenses';
    if (viewType === 'income') return 'recurringPieChart.incomes';
    return 'recurringPieChart.all';
  }

  onViewTypeChange(change: MatSelectChange): void {
    this.viewType.set(change.value as ViewType);
  }

  formatTotal(amount: number): string {
    const [intPart, decPart] = amount.toFixed(2).split('.');
    const sign = intPart.startsWith('-') ? '-' : '';
    const intAbs = sign ? intPart.slice(1) : intPart;
    const grouped = intAbs.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${sign}${grouped}.${decPart}`;
  }

  onPieChartTransactionsTableClosed() {
    this.selectedTransactions.set([]);
    this.selectedRecurringTransactionDescription = '';
  }

  private async updateTransactions(viewType: ViewType): Promise<void> {
    this.slices.set([]);
    this.activeRecurringTransactionDescriptions = [];

    this.transactionsByCuratedDescription = this.getTransactionsByCuratedDescription();

    for (const [desc, transactions] of Object.entries(this.transactionsByCuratedDescription)) {
      let income = 0,
        expense = 0;

      for (const trx of transactions) {
        if (trx.amount < 0) {
          expense += Math.abs(trx.amount);
        } else {
          income += Math.abs(trx.amount);
        }
      }

      const totalAmount = transactions.reduce((sum, t) => {
        if (viewType == 'expense' && t.amount < 0) {
          return sum + Math.abs(t.amount);
        } else if (viewType == 'income' && t.amount > 0) {
          return sum + t.amount;
        } else if (viewType == 'all') {
          return sum + Math.abs(t.amount);
        }
        return sum;
      }, 0);
      if (totalAmount > 0) {
        this.activeRecurringTransactionDescriptions = [...this.activeRecurringTransactionDescriptions, desc];
        this.slices.update((prev) => [...prev, { description: desc, amount: totalAmount, income, expense }]);
      }
    }

    this.slices.update((prev) => prev.sort((a, b) => b.amount - a.amount));
    this.updateSelectedTransactions(this.selectedRecurringTransactionDescription);

    this.hiddenIndices.set(new Set());
    this._cdr.markForCheck();
  }

  private getTransactionsByCuratedDescription(): TransactionsByCuratedDescription {
    const transactionsByCuratedDescription: TransactionsByCuratedDescription = {};

    for (const [_, transactions] of Object.entries(this.recurringTransactions())) {
      const curatedDescription = transactions[0].curatedDescription;
      const existingTransactions = transactionsByCuratedDescription[curatedDescription] ?? [];
      transactionsByCuratedDescription[curatedDescription] = [...existingTransactions, ...transactions];
    }

    transactionsByCuratedDescription['other'] = this.nonRecurringTransactions();

    return transactionsByCuratedDescription;
  }

  private updateSelectedTransactions(desc: string) {
    if (desc && this.activeRecurringTransactionDescriptions.includes(desc)) {
      switch (this.viewType()) {
        case 'all':
          this.selectedTransactions.set(this.transactionsByCuratedDescription[desc]);
          break;
        case 'expense':
          this.selectedTransactions.set(this.transactionsByCuratedDescription[desc].filter((x) => x.amount < 0));
          break;
        case 'income':
          this.selectedTransactions.set(this.transactionsByCuratedDescription[desc].filter((x) => x.amount >= 0));
          break;
      }

      // this.selectedTransactions.set(this.transactionsByCuratedDescription[desc]);
    } else {
      this.selectedTransactions.set([]);
    }
  }
}
