import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption } from '@angular/material/core';
import { MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { LOCALE_SERVICE, LocaleService } from '@services/locale.service';
import { ACCOUNT_SERVICE, AccountService } from '@services/account.service';
import { COLUMNS_MAPPING_SERVICE, ColumnsMappingService } from '@services/columns-mapping.service';
import { ColumnsMappingFormComponent } from '@components/columns-mapping-form/columns-mapping-form.component';
import { ID_GENERATOR_SERVICE, IdGeneratorService } from '@services/id-generator.service';
import { AccountType } from '@models/accountModel';
import { PageMenuComponent } from '@components/page-menu/page-menu.component';
import { PageMenuButtonComponent } from '@components/page-menu/page-menu-button/page-menu-button.component';
import { PageComponent } from '@components/page/page.component';
import { PageBodyComponent } from '@components/page-body/page-body.component';

@Component({
  selector: 'app-new-account',
  templateUrl: './new-account.component.html',
  styleUrl: './new-account.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageComponent, ReactiveFormsModule, MatFormField, MatLabel, MatError, MatInput, MatSelect, MatOption, MatButton, TranslatePipe, PageBodyComponent, PageMenuComponent, PageMenuButtonComponent, ColumnsMappingFormComponent],
})
export class NewAccountComponent {
  private readonly _accountService = inject<AccountService>(ACCOUNT_SERVICE);
  private readonly _columnsMappingService = inject<ColumnsMappingService>(COLUMNS_MAPPING_SERVICE);
  private readonly _router = inject(Router);
  private readonly _locale = inject<LocaleService>(LOCALE_SERVICE);

  private readonly _idGenerator = inject<IdGeneratorService>(ID_GENERATOR_SERVICE);
  private readonly _mappingForm = viewChild.required(ColumnsMappingFormComponent);

  readonly mappingValid = signal(false);
  readonly saving = signal(false);

  protected readonly accountTypes: AccountType[] = ['debit', 'credit'];

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    accountType: new FormControl<AccountType>('debit', { nonNullable: true, validators: [Validators.required] }),
  });

  accountTypeLabelKey(type: AccountType): string {
    return type === 'credit' ? 'newAccount.accountTypeCredit' : 'newAccount.accountTypeDebit';
  }

  async onCreate(): Promise<void> {
    const mappingValues = this._mappingForm().getValue();
    if (this.form.invalid || !mappingValues || this.saving()) return;
    const { name, accountType } = this.form.getRawValue();
    this.saving.set(true);
    try {
      // The mapping is owned by the account: its name is a generated UUID.
      const mapping = await this._columnsMappingService.save({
        ...mappingValues,
        name: this._idGenerator.generateId(),
      });
      if (!mapping.success) {
        this.form.setErrors({ mappingSaveFailed: true });
        return;
      }
      const result = await this._accountService.create(name, mapping.value.id!, accountType);
      if (!result.success) {
        await this._columnsMappingService.delete(mapping.value.id!);
        this.form.controls.name.setErrors({ nameExists: true });
        return;
      }
      await this._router.navigate([this._locale.currentLocale()]);
    } finally {
      this.saving.set(false);
    }
  }

  onCancel(): void {
    this._router.navigate([this._locale.currentLocale()]);
  }
}
