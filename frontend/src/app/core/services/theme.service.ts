import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'dms_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly theme = signal<ThemeMode>(this.resolveInitialTheme());
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    this.applyThemeToDom(this.theme());

    effect(() => {
      this.applyThemeToDom(this.theme());
    });

    this.listenForSystemPreferenceChanges();
  }

  setTheme(mode: ThemeMode): void {
    this.persistTheme(mode);
    this.theme.set(mode);
    this.applyThemeToDom(mode);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private resolveInitialTheme(): ThemeMode {
    const stored = this.readStoredTheme();
    if (stored) {
      return stored;
    }

    const win = this.document.defaultView;
    if (win?.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }

    return 'light';
  }

  private readStoredTheme(): ThemeMode | null {
    try {
      const value = this.document.defaultView?.localStorage?.getItem(THEME_STORAGE_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch {
      return null;
    }
  }

  private persistTheme(mode: ThemeMode): void {
    try {
      this.document.defaultView?.localStorage?.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
  }

  private applyThemeToDom(mode: ThemeMode): void {
    const root = this.document.documentElement;
    if (!root) {
      return;
    }

    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
  }

  private listenForSystemPreferenceChanges(): void {
    const win = this.document.defaultView;
    const mediaQuery = win?.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mediaQuery) {
      return;
    }

    const handleChange = (event: MediaQueryListEvent) => {
      if (!this.readStoredTheme()) {
        const nextMode: ThemeMode = event.matches ? 'dark' : 'light';
        this.theme.set(nextMode);
        this.applyThemeToDom(nextMode);
      }
    };

    mediaQuery.addEventListener?.('change', handleChange);
    this.destroyRef.onDestroy(() => {
      mediaQuery.removeEventListener?.('change', handleChange);
    });
  }
}
