"use strict";
/* Minimal 5-field cron parser: minute hour day-of-month month day-of-week.
   Supports star, star/step, a-b, a-b/step, comma lists, and JAN-DEC / SUN-SAT names. */

const MONTH_NAMES = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const DOW_NAMES = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
const FIELDS = [
  { key: "minute", label: "minute", min: 0, max: 59, names: null },
  { key: "hour",   label: "hour",   min: 0, max: 23, names: null },
  { key: "dom",    label: "day of month", min: 1, max: 31, names: null },
  { key: "month",  label: "month",  min: 1, max: 12, names: MONTH_NAMES },
  { key: "dow",    label: "day of week", min: 0, max: 7, names: DOW_NAMES },
];

function valueOf(token, field) {
  const upper = token.toUpperCase();
  if (field.names && field.names.includes(upper)) {
    return field.min + field.names.indexOf(upper);
  }
  if (!/^\d+$/.test(token)) throw new Error(`Bad value "${token}" in ${field.label} field`);
  const n = Number(token);
  if (n < field.min || n > field.max) {
    throw new Error(`${field.label} value ${n} out of range ${field.min}-${field.max}`);
  }
  return n;
}

function parseField(text, field) {
  const values = new Set();
  for (const part of text.split(",")) {
    const [range, stepText, ...extra] = part.split("/");
    if (extra.length) throw new Error(`Bad ${field.label} field: "${part}"`);
    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isInteger(step) || step < 1) throw new Error(`Bad step in "${part}"`);
    let lo, hi;
    if (range === "*") {
      lo = field.min; hi = field.max;
    } else if (range.includes("-")) {
      const [a, b] = range.split("-");
      lo = valueOf(a, field); hi = valueOf(b, field);
      if (lo > hi) throw new Error(`Reversed range "${range}" in ${field.label} field`);
    } else {
      lo = hi = valueOf(range, field);
      if (stepText !== undefined) hi = field.max; // "2/5" means 2-max step 5
    }
    for (let v = lo; v <= hi; v += step) values.add(field.key === "dow" && v === 7 ? 0 : v);
  }
  return { values, restricted: text !== "*" };
}

function parseCron(expression) {
  const parts = String(expression).trim().split(/\s+/);
  if (parts.length !== 5) throw new Error(`Expected 5 fields, got ${parts.length}`);
  const parsed = {};
  FIELDS.forEach((field, i) => { parsed[field.key] = parseField(parts[i], field); });
  return parsed;
}

function matches(parsed, date) {
  if (!parsed.minute.values.has(date.getMinutes())) return false;
  if (!parsed.hour.values.has(date.getHours())) return false;
  if (!parsed.month.values.has(date.getMonth() + 1)) return false;
  const domOk = parsed.dom.values.has(date.getDate());
  const dowOk = parsed.dow.values.has(date.getDay());
  // Standard cron: when both day fields are restricted, either one matching fires.
  if (parsed.dom.restricted && parsed.dow.restricted) return domOk || dowOk;
  return domOk && dowOk;
}

function nextRuns(expression, count = 5, from = new Date()) {
  const parsed = parseCron(expression);
  const runs = [];
  const cursor = new Date(from);
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  const limit = 60 * 24 * 366 * 2; // search up to ~2 years ahead
  for (let i = 0; i < limit && runs.length < count; i++) {
    if (matches(parsed, cursor)) runs.push(new Date(cursor));
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return runs;
}

function describeField(parsedField, field, format) {
  const vals = [...parsedField.values].sort((a, b) => a - b);
  const full = field.key === "dow" ? 7 : field.max - field.min + 1;
  if (vals.length === full) return `every ${field.label}`;
  return `${field.label} ${vals.map(format).join(", ")}`;
}

function describe(expression) {
  const parsed = parseCron(expression);
  const pad = (n) => String(n).padStart(2, "0");
  const parts = [
    describeField(parsed.minute, FIELDS[0], (v) => pad(v)),
    describeField(parsed.hour, FIELDS[1], (v) => pad(v)),
    describeField(parsed.dom, FIELDS[2], String),
    describeField(parsed.month, FIELDS[3], (v) => MONTH_NAMES[v - 1]),
    describeField(parsed.dow, FIELDS[4], (v) => DOW_NAMES[v]),
  ];
  return "Runs when " + parts.join(", ") + ".";
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { parseCron, nextRuns, describe };
}
