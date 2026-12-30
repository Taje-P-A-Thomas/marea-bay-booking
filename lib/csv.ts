// CSV for the owner's export. Every cell is quoted, and a cell that starts like a spreadsheet formula
// (= + - @, tab or return) gets a leading apostrophe so opening the file can't run anything.

export type Cell = string | number | boolean | null | undefined

export function csvCell(v: Cell) {
  let s = v === null || v === undefined ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}

export const toCsv = (rows: Cell[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
