import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AcademicYear, EnrollmentResponse, Fee, Level, PageResponse, Payment, PaymentMethod } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI, optionsOf } from '../../shared';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { FinanceService } from './finance.service';

/** SCOLARITE / ADMIN : enregistrement des paiements par inscription et grille des frais. */
@Component({
  selector: 'app-payments-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './payments.page.html',
})
export class PaymentsPage implements OnInit {
  private readonly finance = inject(FinanceService);
  private readonly enrollments = inject(EnrollmentsService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly methods = optionsOf('paymentMethod');
  protected readonly tab = signal<'payments' | 'fees'>('payments');
  protected readonly years = signal<AcademicYear[]>([]);
  protected readonly levels = signal<Level[]>([]);
  protected readonly yearId = signal<number | null>(null);
  protected readonly levelId = signal<number | null>(null);

  // Paiements
  protected readonly enrollmentPage = signal<PageResponse<EnrollmentResponse> | null>(null);
  protected readonly loadingEnrollments = signal(false);
  protected readonly selected = signal<EnrollmentResponse | null>(null);
  protected readonly payments = signal<Payment[]>([]);
  protected readonly levelFees = signal<Fee[]>([]);
  protected readonly loadingPayments = signal(false);
  protected readonly paid = computed(() => this.payments().reduce((s, p) => s + Number(p.amount), 0));
  protected readonly due = computed(() => this.levelFees().reduce((s, f) => s + Number(f.amount), 0));
  protected readonly paymentOpen = signal(false);
  protected readonly savingPayment = signal(false);
  protected readonly paymentForm = this.fb.nonNullable.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    method: ['CASH' as PaymentMethod, Validators.required],
    reference: ['', Validators.maxLength(60)],
  });

  // Frais
  protected readonly fees = signal<Fee[]>([]);
  protected readonly loadingFees = signal(false);
  protected readonly feeOpen = signal(false);
  protected readonly editingFee = signal<Fee | null>(null);
  protected readonly feeForm = this.fb.group({
    label: ['', [Validators.required, Validators.maxLength(120)]],
    amount: [null as number | null, [Validators.required, Validators.min(0)]],
    academicYearId: [null as number | null, Validators.required],
    levelId: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    this.academic.academicYears().subscribe((y) => {
      this.years.set(y);
      this.yearId.set(y.find((x) => x.current)?.id ?? null);
      this.loadEnrollments();
    });
    this.academic.levels().subscribe((l) => this.levels.set(l));
  }

  protected switchTab(tab: 'payments' | 'fees'): void {
    this.tab.set(tab);
    if (tab === 'fees') this.loadFees();
  }

  protected onFilter(): void {
    if (this.tab() === 'fees') this.loadFees();
    else this.loadEnrollments();
  }

  // ------------------------------------------------------------------ Paiements
  protected loadEnrollments(page = 0): void {
    this.loadingEnrollments.set(true);
    this.enrollments
      .search({ status: 'VALIDATED', academicYearId: this.yearId(), levelId: this.levelId(), page, size: 15 })
      .subscribe({
        next: (p) => {
          this.enrollmentPage.set(p);
          this.loadingEnrollments.set(false);
        },
        error: () => this.loadingEnrollments.set(false),
      });
  }

  protected select(e: EnrollmentResponse): void {
    this.selected.set(e);
    this.loadPayments(e);
    this.finance
      .fees({ academicYearId: e.academicYearId, levelId: e.levelId })
      .subscribe((f) => this.levelFees.set(f));
  }

  private loadPayments(e: EnrollmentResponse): void {
    this.loadingPayments.set(true);
    this.finance.payments(e.id).subscribe({
      next: (p) => {
        this.payments.set(p);
        this.loadingPayments.set(false);
      },
      error: () => this.loadingPayments.set(false),
    });
  }

  protected openPayment(): void {
    const remaining = Math.max(0, this.due() - this.paid());
    this.paymentForm.reset({ amount: remaining || 0, method: 'CASH', reference: '' });
    this.paymentOpen.set(true);
  }

  protected savePayment(): void {
    const e = this.selected();
    if (!e) return;
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }
    const v = this.paymentForm.getRawValue();
    this.savingPayment.set(true);
    this.finance
      .recordPayment({ enrollmentId: e.id, amount: Number(v.amount), method: v.method, reference: v.reference.trim() || null })
      .subscribe({
        next: () => {
          this.savingPayment.set(false);
          this.paymentOpen.set(false);
          this.toast.success('Paiement enregistré');
          this.loadPayments(e);
        },
        error: () => this.savingPayment.set(false),
      });
  }

  // ------------------------------------------------------------------ Frais
  protected loadFees(): void {
    this.loadingFees.set(true);
    this.finance.fees({ academicYearId: this.yearId(), levelId: this.levelId() }).subscribe({
      next: (f) => {
        this.fees.set(f);
        this.loadingFees.set(false);
      },
      error: () => this.loadingFees.set(false),
    });
  }

  protected openFee(fee?: Fee): void {
    this.editingFee.set(fee ?? null);
    this.feeForm.reset({
      label: fee?.label ?? '',
      amount: fee?.amount ?? null,
      academicYearId: fee?.academicYearId ?? this.yearId(),
      levelId: fee?.levelId ?? this.levelId(),
    });
    this.feeOpen.set(true);
  }

  protected saveFee(): void {
    if (this.feeForm.invalid) {
      this.feeForm.markAllAsTouched();
      return;
    }
    const v = this.feeForm.getRawValue();
    const editing = this.editingFee();
    this.finance
      .saveFee(
        { label: v.label!.trim(), amount: Number(v.amount), academicYearId: v.academicYearId!, levelId: v.levelId! },
        editing?.id,
      )
      .subscribe(() => {
        this.toast.success(editing ? 'Frais modifiés' : 'Frais ajoutés');
        this.feeOpen.set(false);
        this.loadFees();
      });
  }

  protected async deleteFee(fee: Fee): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Supprimer les frais',
      message: `Supprimer « ${fee.label} » (${fee.levelName ?? ''}) ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.finance.deleteFee(fee.id).subscribe(() => {
      this.toast.success('Frais supprimés');
      this.loadFees();
    });
  }
}
