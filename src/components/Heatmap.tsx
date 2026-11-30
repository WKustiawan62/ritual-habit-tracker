import { WEEKDAY_LABELS } from '../constants';
import {
  addDays,
  differenceInDays,
  eachDate,
  endOfWeek,
  formatFullDate,
  formatMonthLabel,
  getWeekday,
} from '../domain/date';
import { isDueOn } from '../domain/habits';
import type { Completion, Habit, ISODate } from '../types';

interface HeatmapProps {
  habit: Habit;
  completions: Completion[];
  today: ISODate;
  activeUntil: ISODate;
}

const CELL = 17;
const GAP = 4;
const LABEL_WIDTH = 30;
const TOP = 26;

export function Heatmap({ habit, completions, today, activeUntil }: HeatmapProps) {
  const end = endOfWeek(activeUntil);
  const start = addDays(end, -90);
  const dates = eachDate({ start, end });
  const weeks = Math.ceil(dates.length / 7);
  const width = LABEL_WIDTH + weeks * (CELL + GAP) + 4;
  const height = TOP + 7 * (CELL + GAP) + 4;
  const completedDates = new Set(
    completions
      .filter((completion) => completion.habitId === habit.id && !completion.deletedAt)
      .map((completion) => completion.date),
  );
  const monthLabels: { x: number; label: string }[] = [];
  let previousMonth = '';
  for (let week = 0; week < weeks; week += 1) {
    const date = addDays(start, week * 7);
    const month = formatMonthLabel(date);
    if (month !== previousMonth) {
      monthLabels.push({ x: LABEL_WIDTH + week * (CELL + GAP), label: month });
      previousMonth = month;
    }
  }
  const visibleCompletions = dates.filter(
    (date) => completedDates.has(date) && date <= activeUntil,
  ).length;

  return (
    <div className="overflow-x-auto pb-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Heatmap ${habit.name}, ${visibleCompletions} penyelesaian dalam 13 minggu sampai ${formatFullDate(activeUntil)}`}
        className="min-w-[300px]"
      >
        <title>{`Heatmap ${habit.name}: ${visibleCompletions} hari selesai`}</title>
        {monthLabels.map((month) => (
          <text
            key={month.label}
            x={month.x}
            y={13}
            fill="currentColor"
            className="fill-on-surface-variant text-[10px]"
          >
            {month.label}
          </text>
        ))}
        {[1, 3, 5].map((weekday) => (
          <text
            key={weekday}
            x={0}
            y={TOP + ((weekday + 6) % 7) * (CELL + GAP) + 12}
            fill="currentColor"
            className="fill-on-surface-variant text-[9px]"
          >
            {WEEKDAY_LABELS[weekday]}
          </text>
        ))}
        {dates.map((date) => {
          const weekIndex = Math.floor(differenceInDays(date, start) / 7);
          const row = (getWeekday(date) + 6) % 7;
          const completed = completedDates.has(date);
          const due = date <= activeUntil && isDueOn(habit, date);
          const isToday = date === today;
          return (
            <rect
              key={date}
              data-date={date}
              data-completed={completed}
              x={LABEL_WIDTH + weekIndex * (CELL + GAP)}
              y={TOP + row * (CELL + GAP)}
              width={CELL}
              height={CELL}
              rx={4}
              fill={completed && date <= activeUntil ? habit.color : undefined}
              stroke={isToday ? 'currentColor' : 'none'}
              strokeWidth={isToday ? 1.5 : 0}
              className={
                completed && date <= activeUntil
                  ? ''
                  : due
                    ? 'fill-surface-container-highest'
                    : 'fill-surface-container-low'
              }
            >
              <title>{`${formatFullDate(date)}: ${completed ? 'selesai' : due ? 'belum selesai' : 'tidak jatuh tempo'}`}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
