import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import axe from 'axe-core';
import { RegisterComponent } from './register';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create register component and validate required fields and password confirmation', () => {
    expect(component).toBeTruthy();
    component.onRegister();
    expect(component.errorMessage).toBeTruthy();

    component.registerData = {
      lastName: 'Nguyễn Văn',
      firstName: 'An',
      username: 'nguyenvanan',
      email: 'vanan@example.com',
      phone: '0901234567',
      gender: 'Nam',
      dob: '2000-01-01',
      password: 'password123',
      confirmPassword: 'mismatchPassword'
    };
    component.onRegister();
    expect(component.errorMessage).toContain('Mật khẩu');
  });

  it('should have zero WCAG 2.2 AA accessibility violations', async () => {
    const results = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(results.violations).toEqual([]);
  });
});
