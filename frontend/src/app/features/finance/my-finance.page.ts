import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FinanceResponse } from '../../core/models';
import { SHARED_UI } from '../../shared';
import { FinanceService } from './finance.service';

@Component({
  selector: 'app-my-finance-page',
  imports: [...SHARED_UI, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Ma situation financière" subtitle="Frais de scolarité, paiements et solde" icon="wallet" />

    @if (loading()) {
      <app-loading />
    } @else if (finance(); as f) {
      <div class="grid cols-3 mb-2">
        <app-stat-card label="Total dû" [value]="f.totalDue | money: f.currency" icon="receipt" tone="navy" />
        <app-stat-card label="Total payé" [value]="f.totalPaid | money: f.currency" icon="coins" tone="success" />
        <app-stat-card label="Reste à payer" [value]="f.balance | money: f.currency" icon="wallet" [tone]="f.balance > 0 ? 'danger' : 'success'" />
      </div>

      <div class="card mb-2">
        <div class="row-between text-sm">
          <span class="fw-600">Progression du règlement</span>
          <span>{{ percent() }} %</span>
        </div>
        <div class="bar"><span [style.width.%]="percent()"></span></div>
        @if (f.balance <= 0) {
          <p class="text-sm text-success mt-1"><fa-icon icon="circle-check" /> Vos frais de scolarité sont entièrement réglés.</p>
        } @else {
          <p class="text-sm text-muted mt-1"><fa-icon icon="circle-info" /> Les paiements (espèces, Mobile Money, virement) sont enregistrés par la scolarité sur présentation du reçu.</p>
        }
      </div>

      <div class="grid cols-2">
        <section class="card flush">
          <div class="card-header"><h2><span class="card-icon"><fa-icon icon="receipt" /></span> Frais</h2></div>
          @if (f.fees.length) {
            <table class="table">
              <thead><tr><th>Libellé</th><th class="text-right">Montant</th></tr></thead>
              <tbody>
                @for (fee of f.fees; track fee.id) {
                  <tr><td>{{ fee.label }}</td><td class="text-right fw-600">{{ fee.amount | money: f.currency }}</td></tr>
                }
              </tbody>
            </table>
          } @else {
            <app-empty-state icon="receipt" title="Aucun frais défini" />
          }
        </section>
        <section class="card flush">
          <div class="card-header"><h2><span class="card-icon"><fa-icon icon="coins" /></span> Paiements</h2></div>
          @if (f.payments.length) {
            <table class="table">
              <thead><tr><th>Date</th><th>Mode</th><th>Référence</th><th class="text-right">Montant</th></tr></thead>
              <tbody>
                @for (p of f.payments; track p.id) {
                  <tr>
                    <td class="nowrap">{{ p.paidAt | date: 'd MMM y' }}</td>
                    <td>{{ p.method | label: 'paymentMethod' }}</td>
                    <td class="mono text-xs">{{ p.reference || '—' }}</td>
                    <td class="text-right fw-600">{{ p.amount | money: f.currency }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <app-empty-state icon="coins" title="Aucun paiement enregistré" />
          }
        </section>
      </div>
    } @else {
      <div class="card"><app-empty-state icon="wallet" title="Situation indisponible" message="Aucune inscription en cours n'a été trouvée." /></div>
    }
  `,
  styles: `
    .bar { height: 10px; border-radius: 999px; background: var(--sc-primary-tint); overflow: hidden; margin-top: 0.6rem; }
    .bar span { display: block; height: 100%; background: linear-gradient(90deg, var(--sc-primary), var(--sc-success)); border-radius: 999px; }
  `,
})
export class MyFinancePage implements OnInit {
  private readonly service = inject(FinanceService);
  protected readonly finance = signal<FinanceResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly percent = computed(() => {
    const f = this.finance();
    if (!f || !f.totalDue) return 0;
    return Math.min(100, Math.round((f.totalPaid / f.totalDue) * 100));
  });

  ngOnInit(): void {
    this.service.myFinance().subscribe({
      next: (f) => {
        this.finance.set(f);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
