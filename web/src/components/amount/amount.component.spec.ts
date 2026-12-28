import { TestBed } from '@angular/core/testing';
import { AmountComponent } from './amount.component';
import { AMOUNT_FORMAT_SERVICE, AmountFormatServiceImpl } from '@services/amount-format.service';

describe('AmountComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: AMOUNT_FORMAT_SERVICE, useClass: AmountFormatServiceImpl }],
    });
  });

  async function render(value: number | undefined) {
    const fixture = TestBed.createComponent(AmountComponent);
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    return fixture;
  }

  it('should render the amount with a thousands separator', async () => {
    const fixture = await render(-1685.4);
    expect(fixture.nativeElement.textContent).toBe('-1 685.40');
  });

  it('should render nothing when there is no amount', async () => {
    const fixture = await render(undefined);
    expect(fixture.nativeElement.textContent).toBe('');
  });

  it('should update when the amount changes', async () => {
    const fixture = await render(1);
    fixture.componentRef.setInput('value', 2300);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('2 300.00');
  });
});
