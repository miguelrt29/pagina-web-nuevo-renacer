import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Logo provisional dibujado en SVG; reemplazar por el archivo oficial cuando esté disponible. */
@Component({
  selector: 'app-logo',
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {}
