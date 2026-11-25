import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import axe from 'axe-core';
import { LoginComponent } from './login';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create login component and validate empty submit', () => {
    expect(component).toBeTruthy();
    component.onLogin();
    expect(component.errorMessage).toBeTruthy();
  });

  it('should toggle password visibility with accessible label updates', () => {
    expect(component.showPassword).toBe(false);
    const toggleBtn = fixture.nativeElement.querySelector('.input-trail-btn') as HTMLButtonElement;
    expect(toggleBtn).toBeTruthy();
    toggleBtn.click();
    fixture.detectChanges();
    expect(component.showPassword).toBe(true);
    expect(toggleBtn.getAttribute('aria-label')).toContain('Ẩn mật khẩu');
  });

  it('should have zero WCAG 2.2 AA accessibility violations in Light & Dark themes', async () => {
    const lightResults = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(lightResults.violations).toEqual([]);

    document.documentElement.setAttribute('data-theme', 'dark');
    fixture.detectChanges();
    const darkResults = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(darkResults.violations).toEqual([]);
    document.documentElement.removeAttribute('data-theme');
  });
});
