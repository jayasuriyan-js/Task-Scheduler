export interface CronPreset {
  label: string;
  description: string;
  expression: string;
}

export const CRON_PRESETS: CronPreset[] = [
  {
    label: 'Every 5 min',
    description: 'High-frequency health checks',
    expression: '*/5 * * * *',
  },
  {
    label: 'Every 15 min',
    description: 'Incremental queue syncing',
    expression: '*/15 * * * *',
  },
  {
    label: 'Hourly',
    description: 'Top of every hour',
    expression: '0 * * * *',
  },
  {
    label: 'Daily at 2 AM',
    description: 'Off-peak maintenance window',
    expression: '0 2 * * *',
  },
  {
    label: 'Weekdays at 9 AM',
    description: 'Business hours report',
    expression: '0 9 * * 1-5',
  },
  {
    label: 'Weekly (Sun 3 AM)',
    description: 'Deep archive & compaction',
    expression: '0 3 * * 0',
  },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseField(field: string, min: number, max: number): number[] | null {
  const result = new Set<number>();
  const parts = field.trim().split(',');

  for (const part of parts) {
    if (!part) return null;

    if (part === '*') {
      for (let i = min; i <= max; i++) result.add(i);
      continue;
    }

    const stepMatch = part.match(/^(\*|\d+-\d+|\d+)\/(\d+)$/);
    if (stepMatch) {
      const base = stepMatch[1];
      const step = Number(stepMatch[2]);
      if (!Number.isInteger(step) || step <= 0) return null;

      let start = min;
      let end = max;
      if (base !== '*') {
        if (base.includes('-')) {
          const [s, e] = base.split('-').map(Number);
          if (Number.isNaN(s) || Number.isNaN(e) || s < min || e > max || s > e) return null;
          start = s;
          end = e;
        } else {
          const s = Number(base);
          if (Number.isNaN(s) || s < min || s > max) return null;
          start = s;
        }
      }
      for (let i = start; i <= end; i += step) result.add(i);
      continue;
    }

    const rangeMatch = part.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (Number.isNaN(start) || Number.isNaN(end) || start < min || end > max || start > end) {
        return null;
      }
      for (let i = start; i <= end; i++) result.add(i);
      continue;
    }

    if (/^\d+$/.test(part)) {
      const val = Number(part);
      if (val < min || val > max) return null;
      result.add(val);
      continue;
    }

    return null;
  }

  return Array.from(result).sort((a, b) => a - b);
}

export function validateCronExpression(expression: string): { valid: boolean; error?: string } {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) {
    return { valid: false, error: 'Cron expression must have 5 fields: minute hour day month weekday.' };
  }
  const ranges: Array<[string, number, number]> = [
    ['minute', 0, 59],
    ['hour', 0, 23],
    ['day of month', 1, 31],
    ['month', 1, 12],
    ['day of week', 0, 6],
  ];
  for (let i = 0; i < 5; i++) {
    const parsed = parseField(fields[i], ranges[i][1], ranges[i][2]);
    if (!parsed || parsed.length === 0) {
      return { valid: false, error: `Invalid ${ranges[i][0]} value "${fields[i]}".` };
    }
  }
  return { valid: true };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatHourMinute(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${pad(minute)} ${period}`;
}

export function describeCron(expression: string): string {
  const trimmed = expression.trim();
  const check = validateCronExpression(trimmed);
  if (!check.valid) return 'Invalid cron expression';

  const [min, hour, dom, mon, dow] = trimmed.split(/\s+/);

  if (min === '*' && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return 'Every minute';
  }
  if (min.startsWith('*/') && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return `Every ${min.slice(2)} minutes`;
  }
  if (min === '0' && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return 'Every hour, on the hour';
  }
  if (/^\d+$/.test(min) && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return `Every hour at minute :${pad(Number(min))}`;
  }
  if (min === '0' && hour.startsWith('*/') && dom === '*' && mon === '*' && dow === '*') {
    return `Every ${hour.slice(2)} hours`;
  }
  if (/^\d+$/.test(min) && /^\d+$/.test(hour)) {
    const timeStr = formatHourMinute(Number(hour), Number(min));
    if (dom === '*' && mon === '*' && dow === '*') {
      return `Every day at ${timeStr}`;
    }
    if (dom === '*' && mon === '*' && dow === '1-5') {
      return `Every weekday (Mon–Fri) at ${timeStr}`;
    }
    if (dom === '*' && mon === '*' && dow === '0,6') {
      return `Every weekend at ${timeStr}`;
    }
    if (dom === '*' && mon === '*' && /^\d+$/.test(dow)) {
      return `Every ${WEEKDAYS[Number(dow)]} at ${timeStr}`;
    }
    if (/^\d+$/.test(dom) && mon === '*' && dow === '*') {
      return `On day ${dom} of every month at ${timeStr}`;
    }
    if (/^\d+$/.test(dom) && /^\d+$/.test(mon) && dow === '*') {
      return `Annually on ${MONTHS[Number(mon) - 1]} ${dom} at ${timeStr}`;
    }
  }

  const parts: string[] = [];
  if (min !== '*') parts.push(`min ${min}`);
  if (hour !== '*') parts.push(`hour ${hour}`);
  if (dom !== '*') parts.push(`day ${dom}`);
  if (mon !== '*') parts.push(`month ${mon}`);
  if (dow !== '*') parts.push(`weekday ${dow}`);
  return `Runs on schedule (${parts.join(', ')})`;
}

export function getNextCronRuns(expression: string, count = 3, fromDate = new Date()): Date[] {
  const check = validateCronExpression(expression);
  if (!check.valid) return [];

  const [minF, hourF, domF, monF, dowF] = expression.trim().split(/\s+/);
  const mins = parseField(minF, 0, 59)!;
  const hours = parseField(hourF, 0, 23)!;
  const doms = parseField(domF, 1, 31)!;
  const mons = parseField(monF, 1, 12)!;
  const dows = parseField(dowF, 0, 6)!;

  const minSet = new Set(mins);
  const hourSet = new Set(hours);
  const domSet = new Set(doms);
  const monSet = new Set(mons);
  const dowSet = new Set(dows);

  const results: Date[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxIterations = 60 * 24 * 366; // up to 1 year ahead
  let iterations = 0;

  while (results.length < count && iterations < maxIterations) {
    iterations++;
    if (!monSet.has(cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    const domWildcard = domF === '*';
    const dowWildcard = dowF === '*';
    const domMatch = domSet.has(cursor.getDate());
    const dowMatch = dowSet.has(cursor.getDay());
    const dayMatches =
      domWildcard && dowWildcard
        ? true
        : domWildcard
          ? dowMatch
          : dowWildcard
            ? domMatch
            : domMatch || dowMatch;

    if (!dayMatches) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    if (!hourSet.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }

    if (!minSet.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
      continue;
    }

    results.push(new Date(cursor.getTime()));
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
  }

  return results;
}
