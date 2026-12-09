import { Component, computed, input } from '@angular/core';
import { getFileBadgeStyle } from '../../utils/formatters';

@Component({
  selector: 'app-file-type-badge',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase"
      [class]="badgeClasses()"
    >
      {{ fileType() }}
    </span>
  `,
})
export class FileTypeBadgeComponent {
  readonly fileType = input.required<string>();
  readonly badgeClasses = computed(() => {
    const style = getFileBadgeStyle(this.fileType());
    return `${style.bg} ${style.text} ${style.border}`;
  });
}
