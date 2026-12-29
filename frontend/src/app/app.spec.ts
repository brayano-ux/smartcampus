import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { provideIcons } from './core/icons';
import { ToastService } from './core/services/toast.service';
import { labelOf } from './shared/labels';
import { passwordStrength } from './shared/validators';
import { FormControl } from '@angular/forms';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideIcons()],
    }).compileComponents();
  });

  it('crée le composant racine', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('affiche les toasts du ToastService', async () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(ToastService).success('Enregistré');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Enregistré');
  });
});

describe('Utilitaires partagés', () => {
  it('traduit les statuts en français', () => {
    expect(labelOf('enrollmentStatus', 'PENDING')).toBe('En attente');
    expect(labelOf('role', 'ETUDIANT')).toBe('Étudiant');
  });

  it('valide la robustesse du mot de passe', () => {
    expect(passwordStrength(new FormControl('faible'))).toEqual({ passwordStrength: true });
    expect(passwordStrength(new FormControl('Motdepasse@2026'))).toBeNull();
  });
});
