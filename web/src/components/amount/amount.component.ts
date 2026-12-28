import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AMOUNT_FORMAT_SERVICE, AmountFormatService } from '@services/amount-format.service';

@Component({
  selector: 'app-amount',
  template: '{{ text() }}',
  styles: ':host { white-space: nowrap; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmountComponent {
  private readonly _amountFormat = inject<AmountFormatService>(AMOUNT_FORMAT_SERVICE);

  readonly value = input.required<number | undefined>();

  protected readonly text = computed(() => {
    const value = this.value();
    return value === undefined ? '' : this._amountFormat.format(value);
  });
}
