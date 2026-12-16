import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

interface ItemMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
}

interface GrupoMenu {
  titulo: string | null;
  items: ItemMenu[];
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatSidenavModule,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly router = inject(Router);

  /** Menú agrupado por área: catálogo, circulación e infraestructura de mensajería. */
  protected readonly grupos: GrupoMenu[] = [
    {
      titulo: null,
      items: [{ ruta: '/inicio', etiqueta: 'Inicio', icono: 'space_dashboard' }]
    },
    {
      titulo: 'Catálogo',
      items: [
        { ruta: '/libros', etiqueta: 'Libros', icono: 'menu_book' },
        { ruta: '/autores', etiqueta: 'Autores', icono: 'history_edu' },
        { ruta: '/categorias', etiqueta: 'Categorías', icono: 'category' }
      ]
    },
    {
      titulo: 'Circulación',
      items: [
        { ruta: '/prestamos', etiqueta: 'Préstamos', icono: 'swap_horiz' },
        { ruta: '/usuarios', etiqueta: 'Lectores', icono: 'badge' },
        { ruta: '/notificaciones', etiqueta: 'Notificaciones', icono: 'notifications' }
      ]
    },
    {
      titulo: 'Mensajería',
      items: [
        { ruta: '/mensajeria', etiqueta: 'RabbitMQ', icono: 'hub' },
        { ruta: '/kafka', etiqueta: 'Kafka', icono: 'stream' }
      ]
    }
  ];

  protected readonly esMovil = toSignal(
    inject(BreakpointObserver)
      .observe(Breakpoints.Handset)
      .pipe(map((resultado) => resultado.matches)),
    { initialValue: false }
  );

  protected etiquetaRol(rol: string): string {
    return { ADMIN: 'Administrador', TRABAJADOR: 'Trabajador', INVITADO: 'Invitado' }[rol] ?? rol;
  }

  protected readonly modoSidenav = () =>
    this.esMovil() ? 'over' : 'side';

  protected readonly abiertoPorDefecto = () =>
    !this.esMovil();
}