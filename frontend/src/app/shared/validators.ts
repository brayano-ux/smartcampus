import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** ≥ 8 caractères, au moins une majuscule, un chiffre et un caractère spécial (règle du contrat d'API). */
export const passwordStrength: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = (control.value ?? '') as string;
  if (!value) return null;
  const ok = value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
  return ok ? null : { passwordStrength: true };
};

/** Validateur de groupe : deux champs identiques. */
export function matchFields(field: string, confirmField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(field)?.value;
    const confirm = group.get(confirmField);
    if (!confirm) return null;
    if (a !== confirm.value) {
      confirm.setErrors({ ...(confirm.errors ?? {}), mismatch: true });
      return { mismatch: true };
    }
    if (confirm.hasError('mismatch')) {
      const { mismatch: _ignored, ...rest } = confirm.errors ?? {};
      confirm.setErrors(Object.keys(rest).length ? rest : null);
    }
    return null;
  };
}

/** Numéro de téléphone international simple (+237 6XX…). */
export const PHONE_PATTERN = /^\+?[0-9 ()-]{6,20}$/;

/** Date du jour au format ISO (yyyy-MM-dd), heure locale. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Convertit une valeur <input type="datetime-local"> en ISO-8601 UTC, et inversement. */
export function localInputToIso(value: string | null | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function isoToLocalInput(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
