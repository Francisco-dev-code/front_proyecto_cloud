import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FirebaseError, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import { environment } from '../../../environments/environment';
import { firebaseConfigurado } from './auth.config';

/** Datos mínimos del usuario autenticado que usa la interfaz. */
export interface CuentaUsuario {
  uid: string;
  /** Email del usuario (se muestra en la barra y viaja como "usuario" en los eventos). */
  username: string;
  nombre: string | null;
  proveedor: string;
}

export type RolUsuario = 'ADMIN' | 'TRABAJADOR' | 'INVITADO';

/** Jerarquía acumulativa, igual que en el backend: ADMIN > TRABAJADOR > INVITADO. */
const NIVEL: Record<RolUsuario, number> = { INVITADO: 1, TRABAJADOR: 2, ADMIN: 3 };

/**
 * Autenticación con Firebase Authentication (IDaaS).
 * - Google: flujo OAuth 2.0 / OpenID Connect en ventana emergente.
 * - Email y contraseña: cuentas propias del proyecto Firebase.
 * En ambos casos Firebase entrega un ID token (JWT RS256) que el interceptor envía
 * como Bearer al API Manager. El SDK lo renueva solo antes de que venza (1 h).
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly rolActual = signal<RolUsuario | null>(null);
  private rolListo: Promise<RolUsuario | null> = Promise.resolve(null);
  private readonly auth: Auth | null;
  private readonly usuario = signal<User | null>(null);
  private readonly sesionLista: Promise<void>;

  constructor() {
    if (!firebaseConfigurado()) {
      console.warn('Firebase no está configurado: completa environment.firebase para habilitar el login.');
      this.auth = null;
      this.sesionLista = Promise.resolve();
      return;
    }

    const { apiKey, authDomain, projectId, appId } = environment.firebase;
    this.auth = getAuth(initializeApp({ apiKey, authDomain, projectId, appId }));
    // El rol se pide apenas Firebase resuelve la sesión (también al recargar la página).
    onAuthStateChanged(this.auth, (user) => {
      this.usuario.set(user);
      this.cargarRol(user);
    });
    // Firebase restaura la sesión guardada de forma asíncrona al cargar la página.
    this.sesionLista = this.auth.authStateReady();
  }

  get isEnabled(): boolean {
    return this.auth !== null;
  }

  get isAuthenticated(): boolean {
    return this.usuario() !== null;
  }

  get account(): CuentaUsuario | null {
    const u = this.usuario();
    if (!u) {
      return null;
    }
    return {
      uid: u.uid,
      username: u.email ?? u.uid,
      nombre: u.displayName,
      proveedor: u.providerData[0]?.providerId ?? 'password'
    };
  }

  /** Rol que asigna el API Manager (GET /api/me); null mientras carga o sin sesión. */
  get rol(): RolUsuario | null {
    return this.rolActual();
  }

  /**
   * ¿El usuario tiene al menos ese rol? Solo decide qué se MUESTRA; quien autoriza
   * de verdad es el gateway/backend (403 si no corresponde).
   */
  tieneRol(minimo: RolUsuario): boolean {
    const rol = this.rolActual();
    return rol !== null && NIVEL[rol] >= NIVEL[minimo];
  }

  /** Espera la sesión y el rol (para guards de rutas). */
  async esperarRol(): Promise<RolUsuario | null> {
    await this.sesionLista;
    return this.rolListo;
  }

  /** Espera a que Firebase restaure (o descarte) la sesión guardada. */
  esperarSesion(): Promise<void> {
    return this.sesionLista;
  }

  /** Lleva a la pantalla de acceso en modo "iniciar sesión". */
  login(returnUrl = '/inicio'): void {
    this.irAAcceso('login', returnUrl);
  }

  /** Lleva a la pantalla de acceso en modo "crear cuenta". */
  registrarse(returnUrl = '/inicio'): void {
    this.irAAcceso('crear', returnUrl);
  }

  async iniciarConGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(this.requerirAuth(), provider);
  }

  async iniciarConCorreo(email: string, clave: string): Promise<void> {
    await signInWithEmailAndPassword(this.requerirAuth(), email.trim(), clave);
  }

  async crearCuenta(email: string, clave: string): Promise<void> {
    await createUserWithEmailAndPassword(this.requerirAuth(), email.trim(), clave);
  }

  logout(): void {
    if (!this.auth) {
      return;
    }
    void signOut(this.auth).then(() => this.router.navigateByUrl('/inicio'));
  }

  /** ID token vigente (Firebase lo renueva si está por vencer). */
  async acquireToken(): Promise<string> {
    const user = this.auth?.currentUser;
    if (!user) {
      throw new Error('No existe una sesión autenticada en Firebase.');
    }
    return user.getIdToken();
  }

  /** Solo se aceptan rutas internas ("/libros"), nunca URLs externas. */
  esRutaInterna(url: string | null | undefined): url is string {
    return !!url && url.startsWith('/') && !url.startsWith('//');
  }

  /** Traduce los códigos de error de Firebase a un mensaje para el usuario. */
  mensajeError(error: unknown): string {
    const codigo = error instanceof FirebaseError ? error.code : '';
    const mensajes: Record<string, string> = {
      'auth/invalid-credential': 'Email o contraseña incorrectos.',
      'auth/invalid-email': 'El email no es válido.',
      'auth/user-disabled': 'La cuenta está deshabilitada.',
      'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/too-many-requests': 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
      'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de terminar.',
      'auth/popup-blocked': 'El navegador bloqueó la ventana emergente de Google.',
      'auth/unauthorized-domain':
        'Este dominio no está autorizado en Firebase (Authentication > Settings > Authorized domains).',
      'auth/operation-not-allowed': 'Ese método de inicio de sesión no está habilitado en Firebase.',
      'auth/network-request-failed': 'No hay conexión con Firebase.'
    };
    return mensajes[codigo] ?? 'No se pudo completar el inicio de sesión.';
  }

  /** El rol lo decide el backend (por email); el front solo lo muestra. */
  private cargarRol(user: User | null): void {
    this.rolActual.set(null);
    if (!user) {
      this.rolListo = Promise.resolve(null);
      return;
    }
    const base = environment.apiUrl.replace(/\/+$/, '');
    this.rolListo = new Promise((resolve) => {
      this.http.get<{ rol: RolUsuario }>(`${base}/api/me`).subscribe({
        next: (respuesta) => {
          this.rolActual.set(respuesta.rol);
          resolve(respuesta.rol);
        },
        error: () => resolve(null)
      });
    });
  }

  private irAAcceso(modo: 'login' | 'crear', returnUrl: string): void {
    const destino = this.esRutaInterna(returnUrl) && !returnUrl.startsWith('/registro') ? returnUrl : '/inicio';
    void this.router.navigate(['/registro'], { queryParams: { modo, returnUrl: destino } });
  }

  private requerirAuth(): Auth {
    if (!this.auth) {
      throw new Error('Firebase no está configurado.');
    }
    return this.auth;
  }
}
