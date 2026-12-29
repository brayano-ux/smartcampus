import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

/** Message d'erreur français pour un contrôle de formulaire touché et invalide. */
@Component({
  selector: 'app-field-error',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    @let c = control();
    @if (c && c.invalid && (c.touched || c.dirty)) {
      <span class="error"><fa-icon icon="circle-exclamation" />{{ message(c) }}</span>
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input<AbstractControl | null>(null);
  /** Message personnalisé pour l'erreur « pattern ». */
  readonly patternMessage = input('Format invalide.');

  protected message(c: AbstractControl): string {
    const e = c.errors ?? {};
    if (e['required']) return 'Ce champ est obligatoire.';
    if (e['email']) return 'Adresse e-mail invalide.';
    if (e['minlength']) return `Au moins ${e['minlength'].requiredLength} caractères.`;
    if (e['maxlength']) return `Au plus ${e['maxlength'].requiredLength} caractères.`;
    if (e['min']) return `La valeur minimale est ${e['min'].min}.`;
    if (e['max']) return `La valeur maximale est ${e['max'].max}.`;
    if (e['pattern']) return this.patternMessage();
    if (e['passwordStrength']) return 'Au moins 8 caractères dont une majuscule, un chiffre et un caractère spécial.';
    if (e['mismatch']) return 'Les mots de passe ne correspondent pas.';
    if (e['server']) return e['server'];
    return 'Valeur invalide.';
  }
}
