import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

/** Tonos de encuadernación para las portadas dibujadas (se elige uno estable por título). */
const TELAS = ['#1f4d3a', '#6b2d2a', '#23395b', '#7a5a1e', '#3e4a52', '#4b3a5a', '#2f5d5a'];

/**
 * Portada de un libro. Intenta la imagen de Open Library por ISBN y, si no existe
 * o no carga, dibuja una portada propia con título y autor: nunca queda un hueco.
 */
@Component({
  selector: 'app-portada',
  standalone: true,
  templateUrl: './portada.html',
  styleUrl: './portada.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortadaComponent {
  readonly isbn = input<string | null | undefined>(null);
  readonly titulo = input.required<string>();
  readonly autor = input<string | null | undefined>(null);

  protected readonly sinImagen = signal(false);

  protected readonly urlImagen = computed(() => {
    const digitos = (this.isbn() ?? '').replace(/[^0-9Xx]/g, '');
    // default=false: Open Library responde 404 si no tiene portada (y se usa la dibujada).
    return digitos.length >= 10 ? `https://covers.openlibrary.org/b/isbn/${digitos}-M.jpg?default=false` : null;
  });

  protected readonly tela = computed(() => {
    let h = 0;
    for (const c of this.titulo()) {
      h = (h * 31 + c.charCodeAt(0)) >>> 0;
    }
    return TELAS[h % TELAS.length];
  });

  protected alCargar(evento: Event): void {
    // Algunas respuestas válidas son imágenes de 1x1: se tratan como "sin portada".
    if ((evento.target as HTMLImageElement).naturalWidth < 10) {
      this.sinImagen.set(true);
    }
  }
}
