import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService, RolUsuario } from '../../core/auth/auth.service';

interface ItemMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
  /** Rol mínimo para ver el enlace; sin valor = visible para todos (catálogo público). */
  minRol?: RolUsuario;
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
        { ruta: '/prestamos', etiqueta: 'Préstamos', icono: 'swap_horiz', minRol: 'INVITADO' },
        { ruta: '/usuarios', etiqueta: 'Lectores', icono: 'badge', minRol: 'TRABAJADOR' },
        { ruta: '/notificaciones', etiqueta: 'Notificaciones', icono: 'notifications', minRol: 'INVITADO' }
      ]
    },
    {
      titulo: 'Mensajería',
      items: [
        { ruta: '/mensajeria', etiqueta: 'RabbitMQ', icono: 'hub', minRol: 'TRABAJADOR' },
        { ruta: '/kafka', etiqueta: 'Kafka', icono: 'stream', minRol: 'TRABAJADOR' }
      ]
    }
  ];

  protected readonly esMovil = toSignal(
    inject(BreakpointObserver)
      .observe(Breakpoints.Handset)
      .pipe(map((resultado) => resultado.matches)),
    { initialValue: false }
  );

  /** Grupos con solo los enlaces que el rol actual puede usar; los grupos vacíos se ocultan. */
  protected gruposVisibles(): GrupoMenu[] {
    const visible = (item: ItemMenu) => !item.minRol || !this.auth.isEnabled || this.auth.tieneRol(item.minRol);
    return this.grupos
      .map((grupo) => ({ ...grupo, items: grupo.items.filter(visible) }))
      .filter((grupo) => grupo.items.length > 0);
  }

  protected etiquetaRol(rol: string): string {
    return { ADMIN: 'Administrador', TRABAJADOR: 'Trabajador', INVITADO: 'Invitado' }[rol] ?? rol;
  }

  protected readonly modoSidenav = () =>
    this.esMovil() ? 'over' : 'side';

  protected readonly abiertoPorDefecto = () =>
    !this.esMovil();
}