import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-pie',
  imports: [Logo],
  templateUrl: './pie.html',
  styleUrl: './pie.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pie {
  protected readonly anio = new Date().getFullYear();
}
