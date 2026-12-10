import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  MAX_SPREADSHEET_ROWS,
  convertAndSanitizeDocx,
  parseSpreadsheetWorkbook,
  sanitizeDocxHtml,
  toSpreadsheetColumnLabel,
} from './office-preview.utils';

async function buildSampleDocxBuffer(options: { includeMedia?: boolean; empty?: boolean } = {}): Promise<ArrayBuffer> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
  ${
    options.includeMedia
      ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/pixel.png"/>'
      : ''
  }
</Relationships>`
  );

  zip.file(
    'word/numbering.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl>
  </w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>`
  );

  if (options.includeMedia) {
    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    zip.file('word/media/pixel.png', pngBase64, { base64: true });
  }

  const bodyXml = options.empty
    ? `<w:p><w:r><w:t></w:t></w:r></w:p>`
    : `
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:t>Quarterly Document Review</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>Bold Summary</w:t></w:r>
      <w:r><w:t xml:space="preserve"> and </w:t></w:r>
      <w:r><w:rPr><w:i/></w:rPr><w:t>italic notes</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>
      <w:r><w:t>First checklist bullet</w:t></w:r>
    </w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Region</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Amount</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>APAC</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>$42,000</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    ${
      options.includeMedia
        ? `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="9525" cy="9525"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:blipFill><a:blip r:embed="rId2" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
        : ''
    }`;

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${bodyXml}</w:body>
</w:document>`
  );

  return zip.generateAsync({ type: 'arraybuffer' });
}

describe('office-preview.utils', () => {
  it('generates Excel column labels accurately past Z', () => {
    expect(toSpreadsheetColumnLabel(0)).toBe('A');
    expect(toSpreadsheetColumnLabel(25)).toBe('Z');
    expect(toSpreadsheetColumnLabel(26)).toBe('AA');
    expect(toSpreadsheetColumnLabel(27)).toBe('AB');
  });

  it('parses multi-worksheet XLSX including empty cells and empty worksheets cleanly', async () => {
    const wb = XLSX.utils.book_new();
    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['Item', 'Q1', '', 'Notes'],
      ['Cloud Hosting', 1250, null, 'Approved'],
      ['Audit Review', '', 400, ''],
    ]);
    const emptySheet = XLSX.utils.aoa_to_sheet([]);

    XLSX.utils.book_append_sheet(wb, summarySheet, 'Budget');
    XLSX.utils.book_append_sheet(wb, emptySheet, 'EmptyTab');

    const raw = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const parsed = await parseSpreadsheetWorkbook(raw);

    expect(parsed.sheets.length).toBe(2);
    expect(parsed.sheets[0].name).toBe('Budget');
    expect(parsed.sheets[0].columnHeaders).toEqual(['A', 'B', 'C', 'D']);
    expect(parsed.sheets[0].rows[0]).toEqual(['Item', 'Q1', '', 'Notes']);
    expect(parsed.sheets[0].rows[1]).toEqual(['Cloud Hosting', '1250', '', 'Approved']);
    expect(parsed.sheets[0].rows[2]).toEqual(['Audit Review', '', '400', '']);
    expect(parsed.sheets[0].isEmpty).toBe(false);

    expect(parsed.sheets[1].name).toBe('EmptyTab');
    expect(parsed.sheets[1].isEmpty).toBe(true);
  });

  it('parses legacy XLS workbooks and caps oversized sheets safely', async () => {
    const rows = Array.from({ length: MAX_SPREADSHEET_ROWS + 50 }, (_, idx) => [`Row ${idx + 1}`, idx]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'LargeData');

    const xlsRaw = XLSX.write(wb, { type: 'array', bookType: 'xls' }) as ArrayBuffer;
    const parsed = await parseSpreadsheetWorkbook(xlsRaw);

    expect(parsed.sheets[0].name).toBe('LargeData');
    expect(parsed.sheets[0].totalRows).toBe(MAX_SPREADSHEET_ROWS + 50);
    expect(parsed.sheets[0].rows.length).toBe(MAX_SPREADSHEET_ROWS);
    expect(parsed.sheets[0].truncatedRows).toBe(true);
  });

  it('throws readable errors for corrupted or empty spreadsheet buffers', async () => {
    await expect(parseSpreadsheetWorkbook(new ArrayBuffer(0))).rejects.toThrow(/empty/i);
    const garbage = new TextEncoder().encode('NOT-A-VALID-EXCEL-FILE').buffer;
    await expect(parseSpreadsheetWorkbook(garbage)).rejects.toThrow(/corrupted|unsupported|worksheets/i);
  });

  it('converts DOCX headings, bold, italic, lists, tables, and embedded PNG images', async () => {
    const docxBuffer = await buildSampleDocxBuffer({ includeMedia: true });
    const parsed = await convertAndSanitizeDocx(docxBuffer);

    expect(parsed.isEmpty).toBe(false);
    expect(parsed.sanitizedHtml).toContain('<h1>Quarterly Document Review</h1>');
    expect(parsed.sanitizedHtml).toContain('<strong>Bold Summary</strong>');
    expect(parsed.sanitizedHtml).toContain('<em>italic notes</em>');
    expect(parsed.sanitizedHtml).toContain('<ul>');
    expect(parsed.sanitizedHtml).toContain('<table>');
    expect(parsed.sanitizedHtml).toContain('APAC');
    expect(parsed.sanitizedHtml).toContain('<img src="data:image/png;base64,');
  });

  it('detects empty DOCX documents cleanly', async () => {
    const emptyDocx = await buildSampleDocxBuffer({ empty: true });
    const parsed = await convertAndSanitizeDocx(emptyDocx);
    expect(parsed.isEmpty).toBe(true);
  });

  it('sanitizes XSS vectors inside DOCX HTML while preserving safe content', async () => {
    const dirtyHtml = `
      <h1>Safe Title</h1>
      <script>window.pwned = true;</script>
      <img src="x" onerror="alert('xss')" />
      <img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj4=" />
      <img src="data:image/png;base64,iVBORw0KGgo=" alt="Safe pixel" />
      <iframe src="https://evil.example"></iframe>
      <a href="javascript:alert(1)">Bad link</a>
      <a href="https://spreadme.example.com/docs">Safe link</a>
    `;

    const clean = await sanitizeDocxHtml(dirtyHtml);
    expect(clean).toContain('<h1>Safe Title</h1>');
    expect(clean).toContain('<img src="data:image/png;base64,iVBORw0KGgo=" alt="Safe pixel">');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('svg+xml');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');
  });

  it('throws readable errors for corrupted DOCX buffers', async () => {
    await expect(convertAndSanitizeDocx(new ArrayBuffer(0))).rejects.toThrow(/empty/i);
    const corrupted = new TextEncoder().encode('CORRUPT-ZIP-BYTES').buffer;
    await expect(convertAndSanitizeDocx(corrupted)).rejects.toThrow(/corrupted|not a valid/i);
  });
});
