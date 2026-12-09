import { Component, computed, input } from '@angular/core';
import { LucideFileSpreadsheet, LucideFileText, LucideImage } from '@lucide/angular';
import { getFileBadgeStyle } from '../../utils/formatters';

@Component({
  selector: 'app-file-type-icon',
  standalone: true,
  imports: [LucideFileText, LucideFileSpreadsheet, LucideImage],
  template: `
    <div
      class="flex shrink-0 items-center justify-center rounded-lg border"
      [class]="containerClasses()"
      [attr.aria-hidden]="true"
    >
      @if (kind() === 'spreadsheet') {
        <svg lucideFileSpreadsheet [size]="iconSize()"></svg>
      } @else if (kind() === 'image') {
        <svg lucideImage [size]="iconSize()"></svg>
      } @else {
        <svg lucideFileText [size]="iconSize()"></svg>
      }
    </div>
  `,
})
export class FileTypeIconComponent {
  readonly fileType = input.required<string>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  readonly kind = computed<'pdf' | 'word' | 'spreadsheet' | 'image' | 'other'>(() => {
    const type = (this.fileType() || '').toUpperCase();
    if (type === 'PDF') return 'pdf';
    if (type === 'DOC' || type === 'DOCX') return 'word';
    if (type === 'XLS' || type === 'XLSX') return 'spreadsheet';
    if (type === 'PNG' || type === 'JPG' || type === 'JPEG') return 'image';
    return 'other';
  });

  readonly iconSize = computed(() => {
    const s = this.size();
    if (s === 'sm') return 14;
    if (s === 'lg') return 20;
    return 16;
  });

  readonly containerClasses = computed(() => {
    const tone = getFileBadgeStyle(this.fileType());
    const boxSize =
      this.size() === 'sm' ? 'h-7 w-7' : this.size() === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
    return `${boxSize} ${tone.bg} ${tone.text} ${tone.border}`;
  });
}
