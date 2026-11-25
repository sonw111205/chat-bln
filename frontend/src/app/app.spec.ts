import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

function srgbChannelToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbChannelToLinear(r) + 0.7152 * srgbChannelToLinear(g) + 0.0722 * srgbChannelToLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('App & Quiet Signal Design System Contrast', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should create root application shell', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should satisfy WCAG 2.2 AA contrast ratios (>= 4.5:1 text, >= 3.0:1 UI controls) in Light & Dark themes', () => {
    // Light theme text pairs
    expect(contrastRatio('#090D16', '#FFFFFF')).toBeGreaterThanOrEqual(15);
    expect(contrastRatio('#090D16', '#F8FAFC')).toBeGreaterThanOrEqual(14);
    expect(contrastRatio('#334155', '#FFFFFF')).toBeGreaterThanOrEqual(7);
    expect(contrastRatio('#475569', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#475569', '#F1F5F9')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', '#0F52BA')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#0F52BA', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#15803D', '#F0FDF4')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#B45309', '#FFFBEB')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#B91C1C', '#FEF2F2')).toBeGreaterThanOrEqual(4.5);

    // Dark theme text pairs
    expect(contrastRatio('#F8FAFC', '#090D16')).toBeGreaterThanOrEqual(15);
    expect(contrastRatio('#F8FAFC', '#0F1623')).toBeGreaterThanOrEqual(14);
    expect(contrastRatio('#CBD5E1', '#0F1623')).toBeGreaterThanOrEqual(10);
    expect(contrastRatio('#94A3B8', '#0F1623')).toBeGreaterThanOrEqual(5.5);
    expect(contrastRatio('#94A3B8', '#162032')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', '#2563EB')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', '#1D4ED8')).toBeGreaterThanOrEqual(5.5);
    expect(contrastRatio('#60A5FA', '#0F1623')).toBeGreaterThanOrEqual(6.5);

    // Focus ring visibility (>= 3.0:1 against surface)
    expect(contrastRatio('#0F52BA', '#FFFFFF')).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio('#60A5FA', '#0F1623')).toBeGreaterThanOrEqual(3.0);
  });
});
