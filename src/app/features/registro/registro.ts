import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/auth/auth.service';

type Modo = 'login' | 'crear';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    RouterLink
  ],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegistroComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly modo = signal<Modo>('login');
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly formulario = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]]
  });

  private returnUrl = '/inicio';

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    const solicitado = params.get('returnUrl');
    if (this.auth.esRutaInterna(solicitado) && !solicitado.startsWith('/registro')) {
      this.returnUrl = solicitado;
    }
    this.modo.set(params.get('modo') === 'crear' ? 'crear' : 'login');

    // Si ya tiene sesión, no tiene sentido mostrar esta pantalla.
    await this.auth.esperarSesion();
    if (this.auth.isAuthenticated) {
      void this.router.navigateByUrl(this.returnUrl);
    }
  }

  protected cambiarModo(): void {
    this.modo.update((m) => (m === 'login' ? 'crear' : 'login'));
    this.error.set(null);
  }

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { email, clave } = this.formulario.getRawValue();
    void this.ejecutar(() =>
      this.modo() === 'crear' ? this.auth.crearCuenta(email, clave) : this.auth.iniciarConCorreo(email, clave)
    );
  }

  protected conGoogle(): void {
    void this.ejecutar(() => this.auth.iniciarConGoogle());
  }

  private async ejecutar(accion: () => Promise<void>): Promise<void> {
    this.enviando.set(true);
    this.error.set(null);
    try {
      await accion();
      await this.router.navigateByUrl(this.returnUrl);
    } catch (e) {
      this.error.set(this.auth.mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
