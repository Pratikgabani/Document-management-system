export const MAX_SPREADSHEET_ROWS = 2000;
export const MAX_SPREADSHEET_COLS = 60;

export interface ParsedWorksheet {
  name: string;
  rows: string[][];
  columnHeaders: string[];
  startRowNumber: number;
  totalRows: number;
  totalCols: number;
  truncatedRows: boolean;
  truncatedCols: boolean;
  isEmpty: boolean;
}

export interface ParsedWorkbook {
  sheets: ParsedWorksheet[];
}

export interface ParsedDocxDocument {
  sanitizedHtml: string;
  warnings: string[];
  isEmpty: boolean;
}

const DOCX_ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'sub',
  'sup',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
  'a',
  'img',
  'span',
  'div',
];

const DOCX_ALLOWED_ATTR = [
  'href',
  'title',
  'target',
  'rel',
  'src',
  'alt',
  'width',
  'height',
  'colspan',
  'rowspan',
  'scope',
];

const SAFE_DOCX_URI_REGEX =
  /^(?:(?:https?|mailto):|data:image\/(?:png|jpeg|jpg|gif|webp|bmp);base64,|#)/i;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(?:png|jpeg|jpg|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i;

export function toSpreadsheetColumnLabel(colIndex: number): string {
  let index = Math.max(0, Math.floor(colIndex));
  let label = '';
  while (index >= 0) {
    label = String.fromCharCode((index % 26) + 65) + label;
    index = Math.floor(index / 26) - 1;
  }
  return label;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  }
  return String(value);
}

function hasExcelSignature(bytes: Uint8Array, expectedType?: string): boolean {
  if (bytes.length < 4) return false;

  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // PK.. (.xlsx)
  const normalizedType = (expectedType || '').trim().toUpperCase();
  if (normalizedType === 'XLSX') {
    return isZip;
  }

  const isOle2 =
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0; // D0CF11E0 (.xls BIFF8)
  const isLegacyBiff =
    bytes[0] === 0x09 && (bytes[1] === 0x08 || bytes[1] === 0x04 || bytes[1] === 0x02 || bytes[1] === 0x00);
  const startOffset =
    bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0; // Optional UTF-8 BOM
  const firstNonSpace = (() => {
    for (let i = startOffset; i < Math.min(bytes.length, 64); i++) {
      if (bytes[i] !== 0x20 && bytes[i] !== 0x09 && bytes[i] !== 0x0d && bytes[i] !== 0x0a) {
        return bytes[i];
      }
    }
    return 0;
  })();
  const isXmlOrHtmlSpreadsheet = firstNonSpace === 0x3c; // '<'

  return isZip || isOle2 || isLegacyBiff || isXmlOrHtmlSpreadsheet;
}

/**
 * Parses an XLSX or XLS binary buffer into normalized worksheets using SheetJS,
 * bounding extreme dimensions cleanly so large workbooks stay responsive in browser DOM.
 */
export async function parseSpreadsheetWorkbook(
  buffer: ArrayBuffer,
  expectedType?: string
): Promise<ParsedWorkbook> {
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('The spreadsheet file is empty or could not be retrieved.');
  }

  const bytes = new Uint8Array(buffer);
  if (!hasExcelSignature(bytes, expectedType)) {
    throw new Error(
      'Unable to parse spreadsheet. The file is corrupted or does not match a supported Excel (.xlsx / .xls) format.'
    );
  }

  const xlsxModule = await import('xlsx');
  const XLSX = typeof xlsxModule.read === 'function' ? xlsxModule : xlsxModule.default;

  let workbook;
  try {
    workbook = XLSX.read(bytes, {
      type: 'array',
      cellDates: true,
      cellNF: true,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('password') || msg.includes('encrypt')) {
      throw new Error(
        'Password-protected spreadsheets cannot be previewed in the browser. Download the file to open it locally.'
      );
    }
    throw new Error(
      'Unable to parse spreadsheet. The file may be corrupted or use an unsupported Excel format.'
    );
  }

  const sheetNames = Array.isArray(workbook?.SheetNames) ? workbook.SheetNames : [];
  if (sheetNames.length === 0) {
    throw new Error('This workbook does not contain any worksheets.');
  }

  const sheets: ParsedWorksheet[] = sheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName];
    const ref = worksheet?.['!ref'];

    if (!worksheet || !ref) {
      return {
        name: sheetName,
        rows: [],
        columnHeaders: [],
        startRowNumber: 1,
        totalRows: 0,
        totalCols: 0,
        truncatedRows: false,
        truncatedCols: false,
        isEmpty: true,
      };
    }

    const decoded = XLSX.utils.decode_range(ref);
    const totalRows = Math.max(0, decoded.e.r - decoded.s.r + 1);
    const totalCols = Math.max(0, decoded.e.c - decoded.s.c + 1);
    const truncatedRows = totalRows > MAX_SPREADSHEET_ROWS;
    const truncatedCols = totalCols > MAX_SPREADSHEET_COLS;

    const boundedRange = {
      s: { r: decoded.s.r, c: decoded.s.c },
      e: {
        r: Math.min(decoded.e.r, decoded.s.r + MAX_SPREADSHEET_ROWS - 1),
        c: Math.min(decoded.e.c, decoded.s.c + MAX_SPREADSHEET_COLS - 1),
      },
    };

    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      range: boundedRange,
      defval: '',
      blankrows: true,
      raw: false,
    });

    const displayColCount = Math.min(totalCols, MAX_SPREADSHEET_COLS);
    const columnHeaders = Array.from({ length: displayColCount }, (_, idx) =>
      toSpreadsheetColumnLabel(decoded.s.c + idx)
    );

    const normalizedRows: string[][] = rawMatrix.map((row) => {
      const cells = Array.isArray(row) ? row : [];
      return Array.from({ length: displayColCount }, (_, colIdx) => formatCellValue(cells[colIdx]));
    });

    const hasAnyValue = normalizedRows.some((row) => row.some((cell) => cell !== ''));

    return {
      name: sheetName,
      rows: hasAnyValue ? normalizedRows : [],
      columnHeaders: hasAnyValue ? columnHeaders : [],
      startRowNumber: decoded.s.r + 1,
      totalRows,
      totalCols,
      truncatedRows,
      truncatedCols,
      isEmpty: !hasAnyValue,
    };
  });

  return { sheets };
}

/**
 * Sanitizes HTML produced from DOCX conversion using DOMPurify to neutralize XSS vectors
 * while preserving readable formatting, tables, lists, links, and embedded raster images.
 */
export async function sanitizeDocxHtml(rawHtml: string): Promise<string> {
  const dompurifyModule = await import('dompurify');
  const createOrInstance = (dompurifyModule as { default?: unknown }).default ?? dompurifyModule;
  const DOMPurify =
    typeof (createOrInstance as { sanitize?: unknown }).sanitize === 'function'
      ? (createOrInstance as {
          sanitize: (dirty: string, cfg?: Record<string, unknown>) => string;
          addHook: (entryPoint: string, cb: (node: Element) => void) => void;
          removeHook: (entryPoint: string) => void;
        })
      : (createOrInstance as (win: Window) => {
          sanitize: (dirty: string, cfg?: Record<string, unknown>) => string;
          addHook: (entryPoint: string, cb: (node: Element) => void) => void;
          removeHook: (entryPoint: string) => void;
        })(window);

  DOMPurify.addHook('afterSanitizeAttributes', (node: Element) => {
    const tag = node.tagName ? node.tagName.toUpperCase() : '';
    if (tag === 'A') {
      const href = (node.getAttribute('href') || '').trim();
      if (!href || !SAFE_DOCX_URI_REGEX.test(href) || href.toLowerCase().startsWith('data:')) {
        node.removeAttribute('href');
      } else {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    } else if (tag === 'IMG') {
      const src = (node.getAttribute('src') || '').trim();
      if (!SAFE_DATA_IMAGE_REGEX.test(src)) {
        node.remove();
      }
    }
  });

  try {
    return DOMPurify.sanitize(rawHtml || '', {
      ALLOWED_TAGS: DOCX_ALLOWED_TAGS,
      ALLOWED_ATTR: DOCX_ALLOWED_ATTR,
      FORBID_TAGS: [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'form',
        'input',
        'textarea',
        'button',
        'svg',
        'math',
        'link',
        'meta',
      ],
      ALLOW_DATA_ATTR: false,
      ALLOWED_URI_REGEXP: SAFE_DOCX_URI_REGEX,
    });
  } finally {
    DOMPurify.removeHook('afterSanitizeAttributes');
  }
}

/**
 * Converts a DOCX binary buffer to sanitized HTML using Mammoth and DOMPurify.
 */
export async function convertAndSanitizeDocx(buffer: ArrayBuffer): Promise<ParsedDocxDocument> {
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('The Word document is empty or could not be retrieved.');
  }

  const mammothModule = await import('mammoth');
  const mammoth =
    typeof mammothModule.convertToHtml === 'function' ? mammothModule : mammothModule.default;

  const globalObj = globalThis as unknown as {
    Buffer?: { from(data: ArrayBuffer): unknown };
  };
  const mammothInput =
    typeof globalObj.Buffer?.from === 'function'
      ? ({ arrayBuffer: buffer, buffer: globalObj.Buffer.from(buffer) } as unknown as {
          arrayBuffer: ArrayBuffer;
        })
      : { arrayBuffer: buffer };

  let result;
  try {
    result = await mammoth.convertToHtml(mammothInput, {
      includeDefaultStyleMap: true,
      convertImage: mammoth.images.dataUri,
      externalFileAccess: false,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('encrypt') || msg.includes('password')) {
      throw new Error(
        'Password-protected Word documents cannot be previewed in the browser. Download the file to open it locally.'
      );
    }
    throw new Error(
      'Unable to parse DOCX file. The document may be corrupted or not a valid Word (.docx) archive.'
    );
  }

  const sanitizedHtml = await sanitizeDocxHtml(result.value || '');
  const warnings = (result.messages || [])
    .filter((m) => m && m.type === 'warning' && m.message)
    .map((m) => m.message);

  const textOnly = sanitizedHtml
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  const hasRichVisual = /<(?:img|table|hr)\b/i.test(sanitizedHtml);

  return {
    sanitizedHtml,
    warnings,
    isEmpty: textOnly.length === 0 && !hasRichVisual,
  };
}
