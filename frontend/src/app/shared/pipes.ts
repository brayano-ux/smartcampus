import { Pipe, PipeTransform } from '@angular/core';
import { DAYS, LabelKind, labelOf } from './labels';

/** `status | label:'enrollmentStatus'` → libellé français. */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined, kind: LabelKind): string {
    return labelOf(kind, value);
  }
}

/** `1 | dayOfWeek` → « Lundi » ; `1 | dayOfWeek:'short'` → « Lun ». */
@Pipe({ name: 'dayOfWeek' })
export class DayOfWeekPipe implements PipeTransform {
  transform(value: number | null | undefined, format: 'long' | 'short' = 'long'): string {
    const day = DAYS.find((d) => d.value === value);
    if (!day) return '—';
    return format === 'short' ? day.short : day.label;
  }
}

/** Montant en FCFA : `150000 | money` → « 150 000 FCFA ». */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  private readonly fmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  transform(value: number | null | undefined, currency = 'XAF'): string {
    if (value === null || value === undefined) return '—';
    const symbol = currency === 'XAF' ? 'FCFA' : currency;
    return `${this.fmt.format(value)} ${symbol}`;
  }
}

/** Note sur 20 : `12.5 | grade` → « 12,50 ». */
@Pipe({ name: 'grade' })
export class GradePipe implements PipeTransform {
  private readonly fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '—' : this.fmt.format(value);
  }
}

/** « HH:mm:ss » → « HH:mm ». */
@Pipe({ name: 'hm' })
export class HourMinutePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? value.slice(0, 5) : '—';
  }
}
