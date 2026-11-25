import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import axe from 'axe-core';
import { ForgotPasswordComponent } from './forgot-password';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create forgot password component at step 1 and validate email', async () => {
    expect(component).toBeTruthy();
    expect(component.currentStep).toBe(1);
    await component.onSendOtp();
    expect(component.errorMessage).toBeTruthy();
  });

  it('should have zero WCAG 2.2 AA violations across all 3 OTP recovery steps', async () => {
    for (const step of [1, 2, 3] as const) {
      component.currentStep = step;
      fixture.detectChanges();
      const results = await axe.run(fixture.nativeElement, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        rules: { 'color-contrast': { enabled: false } }
      });
      expect(results.violations).toEqual([]);
    }
  });
});
