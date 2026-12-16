import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService, RolUsuario } from '../../core/auth/auth.service';
import { LibroService } from '../../core/services/libro.service';
import { AutorService } from '../../core/services/autor.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { PrestamoService } from '../../core/services/prestamo.service';
import { Libro } from '../../core/models/libro.model';
import { PortadaComponent } from '../../shared/portada/portada';

interface Contador {
  etiqueta: string;
  valor: number | null;
  icono: string;
  ruta: string;
  /** Rol mínimo para verlo; sin valor = público. */
  minRol?: RolUsuario;
}

interface Atajo {
  ruta: string;
  icono: string;
  accion: string;
  detalle: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, RouterLink, PortadaComponent],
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

  protected readonly libros = signal<Libro[]>([]);
  private readonly conteos = signal<Record<string, number | null>>({});
  protected readonly autenticado = signal(false);
  protected readonly nombre = signal<string | null>(null);

  /** Un libro disponible elegido al azar en cada visita: el inicio cambia cada vez. */
  protected readonly destacado = signal<Libro | null>(null);

  /** Los últimos títulos incorporados (id más alto primero). */
  protected readonly recientes = computed(() =>
    [...this.libros()].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)).slice(0, 10)
  );

  protected readonly contadores = computed<Contador[]>(() => {
    const c = this.conteos();
    const todos: Contador[] = [
      { etiqueta: 'Libros', valor: this.libros().length, icono: 'menu_book', ruta: '/libros' },
      { etiqueta: 'Autores', valor: c['autores'] ?? null, icono: 'history_edu', ruta: '/autores' },
      { etiqueta: 'Categorías', valor: c['categorias'] ?? null, icono: 'category', ruta: '/categorias' },
      { etiqueta: 'Préstamos activos', valor: c['prestamos'] ?? null, icono: 'swap_horiz', ruta: '/prestamos', minRol: 'INVITADO' },
      { etiqueta: 'Lectores', valor: c['lectores'] ?? null, icono: 'badge', ruta: '/usuarios', minRol: 'TRABAJADOR' }
    ];
    return todos.filter((t) => !t.minRol || this.auth.tieneRol(t.minRol));
  });

  protected readonly atajos = computed<Atajo[]>(() => {
    if (!this.auth.tieneRol('TRABAJADOR')) {
      return [];
    }
    return [
      { ruta: '/prestamos', icono: 'swap_horiz', accion: 'Registrar un préstamo', detalle: 'o marcar una devolución' },
      { ruta: '/libros', icono: 'library_add', accion: 'Agregar un libro', detalle: 'al catálogo' },
      { ruta: '/mensajeria', icono: 'hub', accion: 'Revisar colas y DLQ', detalle: 'de RabbitMQ' },
      { ruta: '/kafka', icono: 'stream', accion: 'Ver tópicos y eventos', detalle: 'de Kafka' }
    ];
  });

  ngOnInit(): void {
    this.cargarCatalogo();
    // Firebase restaura la sesión y el rol de forma asíncrona: se espera antes de pedir datos privados.
    void this.auth.esperarRol().then(() => {
      this.autenticado.set(this.auth.isAuthenticated);
      const cuenta = this.auth.account;
      this.nombre.set(cuenta?.nombre ?? cuenta?.username.split('@')[0] ?? null);
      this.cargarPrivados();
    });
  }

  protected nombreAutor(libro: Libro): string {
    return libro.autorNombre ?? '';
  }

  protected otroDestacado(): void {
    this.elegirDestacado();
  }

  private cargarCatalogo(): void {
    forkJoin({
      libros: this.libroService.getAll(),
      autores: this.autorService.getAll(),
      categorias: this.categoriaService.getAll()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ libros, autores, categorias }) => {
          this.libros.set(libros);
          this.conteos.update((c) => ({ ...c, autores: autores.length, categorias: categorias.length }));
          this.elegirDestacado();
        },
        // Si el backend aún no responde, el inicio queda sin datos pero no se rompe.
        error: () => undefined
      });
  }

  /** Cada contador privado se pide por separado: un 403 en uno no afecta a los demás. */
  private cargarPrivados(): void {
    if (this.auth.tieneRol('INVITADO')) {
      this.prestamoService
        .getAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (p) => this.conteos.update((c) => ({ ...c, prestamos: p.filter((x) => x.estado !== 'DEVUELTO').length })),
          error: () => undefined
        });
    }
    if (this.auth.tieneRol('TRABAJADOR')) {
      this.usuarioService
        .getAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (u) => this.conteos.update((c) => ({ ...c, lectores: u.length })),
          error: () => undefined
        });
    }
  }

  private elegirDestacado(): void {
    const candidatos = this.libros().filter((l) => l.cantidadDisponible > 0 && l.id !== this.destacado()?.id);
    const lista = candidatos.length > 0 ? candidatos : this.libros();
    this.destacado.set(lista.length > 0 ? lista[Math.floor(Math.random() * lista.length)] : null);
  }
}
