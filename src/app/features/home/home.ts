import { Component, OnInit, inject, signal, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { LibroService } from '../../core/services/libro.service';
import { AutorService } from '../../core/services/autor.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { PrestamoService } from '../../core/services/prestamo.service';

interface Tarjeta {
  etiqueta: string;
  valor: number;
  icono: string;
  ruta: string;
  /** Visible sin sesión (el catálogo es público). */
  publica: boolean;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);
  private readonly libroService = inject(LibroService);
  private readonly autorService = inject(AutorService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly prestamoService = inject(PrestamoService);

  protected readonly tarjetas = signal<Tarjeta[]>([
    { etiqueta: 'Libros', valor: 0, icono: 'menu_book', ruta: '/libros', publica: true },
    { etiqueta: 'Autores', valor: 0, icono: 'history_edu', ruta: '/autores', publica: true },
    { etiqueta: 'Categorías', valor: 0, icono: 'category', ruta: '/categorias', publica: true },
    { etiqueta: 'Lectores', valor: 0, icono: 'badge', ruta: '/usuarios', publica: false },
    { etiqueta: 'Préstamos activos', valor: 0, icono: 'swap_horiz', ruta: '/prestamos', publica: false }
  ]);

  protected readonly autenticado = signal(false);
  /** Parte local del email (antes de @) para el saludo. */
  protected readonly nombre = signal<string | null>(null);
  private cargado = false;

  ngOnInit(): void {
    // Firebase restaura la sesión guardada de forma asíncrona: se espera antes de cargar.
    void this.auth.esperarSesion().then(() => this.evaluarSesion());
  }

  private evaluarSesion(): void {
    const activa = !this.auth.isEnabled || this.auth.isAuthenticated;
    this.autenticado.set(activa);
    this.nombre.set(this.auth.account?.nombre ?? this.auth.account?.username.split('@')[0] ?? null);

    // El catálogo es público; los datos privados se cargan aparte si hay sesión.
    if (!this.cargado) {
      this.cargado = true;
      this.cargarResumen();
    }
  }

  private cargarResumen(): void {
    forkJoin({
      libros: this.libroService.getAll(),
      autores: this.autorService.getAll(),
      categorias: this.categoriaService.getAll()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ libros, autores, categorias }) => {
          const publicas: Tarjeta[] = [
            { etiqueta: 'Libros', valor: libros.length, icono: 'menu_book', ruta: '/libros', publica: true },
            { etiqueta: 'Autores', valor: autores.length, icono: 'history_edu', ruta: '/autores', publica: true },
            {
              etiqueta: 'Categorías',
              valor: categorias.length,
              icono: 'category',
              ruta: '/categorias',
              publica: true
            },
            { etiqueta: 'Lectores', valor: 0, icono: 'badge', ruta: '/usuarios', publica: false },
            {
              etiqueta: 'Préstamos activos',
              valor: 0,
              icono: 'swap_horiz',
              ruta: '/prestamos',
              publica: false
            }
          ];
          this.tarjetas.set(publicas);

          if (this.auth.isAuthenticated) {
            this.cargarDatosPrivados(publicas);
          }
        },
        error: () => {
          // Si el backend aún no está disponible, se deja el panel en cero sin bloquear la vista.
        }
      });
  }

  private cargarDatosPrivados(publicas: Tarjeta[]): void {
    forkJoin({
      usuarios: this.usuarioService.getAll(),
      prestamos: this.prestamoService.getAll()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ usuarios, prestamos }) =>
          this.tarjetas.set([
            ...publicas.slice(0, 3),
            { etiqueta: 'Lectores', valor: usuarios.length, icono: 'badge', ruta: '/usuarios', publica: false },
            {
              etiqueta: 'Préstamos activos',
              valor: prestamos.filter((p) => p.estado !== 'DEVUELTO').length,
              icono: 'swap_horiz',
              ruta: '/prestamos',
              publica: false
            }
          ]),
        error: () => {
          // Sin sesión válida estos contadores se dejan en cero.
        }
      });
  }
}
