/**
 * Node.js Stream Utilities for CSV Import & Export (BDF Module 7)
 * Demonstrates custom Transform streams, safe chunk buffering, and CSV formula-injection defense.
 */
const { Transform } = require('node:stream');

const CSV_HEADERS = ['customerCode', 'fullName', 'email', 'phone', 'company', 'city', 'address', 'status', 'createdAt'];

// Quote-aware single CSV line parser
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

// Neutralizes CSV formula injection (=, +, -, @, \t, \r)
function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Transform stream: raw text chunks -> parsed row objects ({ rowNumber, data })
class CsvParseTransform extends Transform {
  constructor() {
    super({ readableObjectMode: true });
    this.remainder = '';
    this.headers = null;
    this.rowNumber = 0;
  }

  _transform(chunk, _encoding, callback) {
    const text = this.remainder + chunk.toString('utf8');
    const lines = text.split(/\r?\n/);
    this.remainder = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.replace(/^\uFEFF/, '');
      if (!line.trim()) continue;
      this._handleLine(line);
    }
    callback();
  }

  _flush(callback) {
    if (this.remainder.trim()) {
      this._handleLine(this.remainder.replace(/^\uFEFF/, ''));
    }
    callback();
  }

  _handleLine(line) {
    this.rowNumber += 1;
    const cols = parseCsvLine(line);
    if (!this.headers) {
      this.headers = cols.map((h) => h.trim());
      return;
    }
    const row = {};
    this.headers.forEach((header, idx) => {
      row[header] = cols[idx] ?? '';
    });
    this.push({ rowNumber: this.rowNumber, data: row });
  }
}

// Transform stream: Customer document -> safe CSV text chunk
class CustomerCsvExportTransform extends Transform {
  constructor() {
    super({ writableObjectMode: true });
    this.headerSent = false;
  }

  _transform(doc, _encoding, callback) {
    let prefix = '';
    if (!this.headerSent) {
      prefix = `${CSV_HEADERS.join(',')}\n`;
      this.headerSent = true;
    }
    const line = CSV_HEADERS.map((key) => {
      const val = key === 'createdAt' && doc[key] ? new Date(doc[key]).toISOString() : doc[key];
      return escapeCsvCell(val);
    }).join(',');
    this.push(`${prefix}${line}\n`);
    callback();
  }

  _flush(callback) {
    if (!this.headerSent) {
      this.push(`${CSV_HEADERS.join(',')}\n`);
    }
    callback();
  }
}

module.exports = {
  CSV_HEADERS,
  parseCsvLine,
  escapeCsvCell,
  CsvParseTransform,
  CustomerCsvExportTransform,
};
