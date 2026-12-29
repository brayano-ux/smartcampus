import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { ScheduleSlotResponse } from '../../core/models';
import { DAYS } from '../labels';
import { HourMinutePipe } from '../pipes';

const START_HOUR = 7;
const END_HOUR = 20;
const HOUR_PX = 60;

function minutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Grille hebdomadaire lundi → samedi des créneaux d'emploi du temps. */
@Component({
  selector: 'app-week-grid',
  imports: [FaIconComponent, HourMinutePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="week-wrap">
      <div class="week" [style.--hours]="hours.length">
        <div class="corner"></div>
        @for (d of days; track d.value) {
          <div class="day-head" [class.today]="d.value === today">{{ d.label }}</div>
        }

        <div class="times">
          @for (h of hours; track h) {
            <span [style.top.px]="(h - startHour) * hourPx">{{ h }}:00</span>
          }
        </div>

        @for (d of days; track d.value) {
          <div class="day-col" [class.today]="d.value === today" [style.height.px]="(hours.length - 1) * hourPx">
            @for (s of byDay()[d.value]; track s.id) {
              <button
                type="button"
                class="slot"
                [class]="'type-' + s.sessionType"
                [class.clickable]="editable()"
                [style.top.px]="top(s)"
                [style.height.px]="height(s)"
                [disabled]="!editable()"
                (click)="slotClick.emit(s)"
                [attr.aria-label]="s.courseTitle + ', ' + d.label + ' de ' + s.startTime + ' à ' + s.endTime"
              >
                <span class="time">{{ s.startTime | hm }} – {{ s.endTime | hm }} · {{ s.sessionType }}</span>
                <strong>{{ s.courseCode }}</strong>
                <span class="title">{{ s.courseTitle }}</span>
                <span class="meta"><fa-icon icon="door-open" /> {{ s.roomCode }}</span>
                @if (s.teacherName) {
                  <span class="meta"><fa-icon icon="chalkboard-user" /> {{ s.teacherName }}</span>
                }
              </button>
            }
          </div>
        }
      </div>
    </div>
    <div class="legend">
      <span><i class="dot type-CM"></i> Cours magistral</span>
      <span><i class="dot type-TD"></i> Travaux dirigés</span>
      <span><i class="dot type-TP"></i> Travaux pratiques</span>
    </div>
  `,
  styles: `
    .week-wrap { overflow-x: auto; }
    .week {
      display: grid; grid-template-columns: 56px repeat(6, minmax(120px, 1fr)); min-width: 820px;
      position: relative;
    }
    .corner { border-bottom: 1px solid var(--sc-border); }
    .day-head {
      padding: 0.6rem; text-align: center; font-weight: 700; font-size: var(--sc-fs-sm); color: var(--sc-navy);
      border-bottom: 1px solid var(--sc-border); background: var(--sc-primary-tint-2);
    }
    .day-head.today { background: var(--sc-primary-tint); color: var(--sc-primary-strong); }
    .times { position: relative; }
    .times span {
      position: absolute; right: 8px; transform: translateY(-50%); font-size: var(--sc-fs-xs); color: var(--sc-muted);
    }
    .times span:first-child { transform: none; }
    .day-col {
      position: relative; border-left: 1px solid var(--sc-border);
      background-image: linear-gradient(to bottom, var(--sc-border) 1px, transparent 1px);
      background-size: 100% 60px;
    }
    .day-col.today { background-color: #fafdff; }
    .slot {
      position: absolute; left: 4px; right: 4px; display: flex; flex-direction: column; gap: 1px; overflow: hidden;
      padding: 0.35rem 0.5rem; border: none; border-left: 4px solid var(--sc-primary); border-radius: 8px;
      background: var(--sc-primary-tint); color: var(--sc-ink); font: inherit; font-size: var(--sc-fs-xs);
      text-align: left; cursor: default; line-height: 1.3;
    }
    .slot:disabled { opacity: 1; }
    .slot.clickable { cursor: pointer; }
    .slot.clickable:hover { box-shadow: var(--sc-shadow); }
    .slot strong { font-size: var(--sc-fs-sm); color: var(--sc-navy); }
    .slot .time { font-weight: 600; color: var(--sc-ink-soft); }
    .slot .title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .slot .meta { color: var(--sc-ink-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .type-TD { border-left-color: var(--sc-success) !important; background: var(--sc-success-tint) !important; }
    .type-TP { border-left-color: #e0a030 !important; background: var(--sc-warning-tint) !important; }
    .legend { display: flex; gap: 1.25rem; flex-wrap: wrap; margin-top: 0.75rem; font-size: var(--sc-fs-xs); color: var(--sc-ink-soft); }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 0.35rem; background: var(--sc-primary); }
    .dot.type-TD { background: var(--sc-success) !important; }
    .dot.type-TP { background: #e0a030 !important; }
  `,
})
export class WeekGridComponent {
  readonly slots = input<ScheduleSlotResponse[]>([]);
  readonly editable = input(false);
  readonly slotClick = output<ScheduleSlotResponse>();

  protected readonly days = DAYS.slice(0, 6);
  protected readonly startHour = START_HOUR;
  protected readonly hourPx = HOUR_PX;
  protected readonly hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
  protected readonly today = ((new Date().getDay() + 6) % 7) + 1;

  protected readonly byDay = computed(() => {
    const map: Record<number, ScheduleSlotResponse[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
    for (const s of this.slots()) (map[s.dayOfWeek] ??= []).push(s);
    return map;
  });

  protected top(s: ScheduleSlotResponse): number {
    return Math.max(0, ((minutes(s.startTime) - START_HOUR * 60) / 60) * HOUR_PX);
  }

  protected height(s: ScheduleSlotResponse): number {
    return Math.max(28, ((minutes(s.endTime) - minutes(s.startTime)) / 60) * HOUR_PX - 2);
  }
}
