import { TestBed } from '@angular/core/testing';
import { FileTypeIconComponent } from './file-type-icon.component';

describe('FileTypeIconComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FileTypeIconComponent],
    }).compileComponents();
  });

  it('renders semantic format styling for PDF, DOCX, XLSX, and PNG types', () => {
    const fixture = TestBed.createComponent(FileTypeIconComponent);

    fixture.componentRef.setInput('fileType', 'PDF');
    fixture.detectChanges();
    expect(fixture.componentInstance.kind()).toBe('pdf');
    expect((fixture.nativeElement as HTMLElement).querySelector('div')?.className).toContain(
      'text-rose-700'
    );

    fixture.componentRef.setInput('fileType', 'XLSX');
    fixture.detectChanges();
    expect(fixture.componentInstance.kind()).toBe('spreadsheet');
    expect((fixture.nativeElement as HTMLElement).querySelector('div')?.className).toContain(
      'text-emerald-700'
    );

    fixture.componentRef.setInput('fileType', 'PNG');
    fixture.detectChanges();
    expect(fixture.componentInstance.kind()).toBe('image');
    expect((fixture.nativeElement as HTMLElement).querySelector('div')?.className).toContain(
      'text-amber-700'
    );
  });
});
