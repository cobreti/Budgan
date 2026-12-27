import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { App } from './app';
import { AUTH_SERVICE } from '@services/auth.service';
import { LOCALE_SERVICE, LocaleServiceImpl } from '@services/locale.service';
import { MainMenuService } from '@services/main-menu.service';
import { AuthServiceNoopImpl } from '@services/pwa/auth-pwa.service';
import { THEME_SERVICE } from '@services/theme.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideTranslateService({ defaultLanguage: 'en' }),
        { provide: LOCALE_SERVICE, useClass: LocaleServiceImpl },
        // The real theme service needs localStorage, which the test environment lacks.
        { provide: THEME_SERVICE, useValue: { isDark: signal(false), toggle: vi.fn() } },
        { provide: AUTH_SERVICE, useClass: AuthServiceNoopImpl },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the header, main menu and main area', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).not.toBeNull();
    expect(compiled.querySelector('mat-sidenav')).not.toBeNull();
    expect(compiled.querySelector('app-main-menu')).not.toBeNull();
    expect(compiled.querySelector('main')).not.toBeNull();
  });

  it('should open the side menu when the menu service is toggled', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const sidenav = (fixture.nativeElement as HTMLElement).querySelector('mat-sidenav');
    expect(sidenav?.classList).not.toContain('mat-drawer-opened');

    TestBed.inject(MainMenuService).toggleMenu();
    await fixture.whenStable();

    expect(sidenav?.classList).toContain('mat-drawer-opened');
  });
});
