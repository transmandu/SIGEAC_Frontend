import axios from "axios";
import Cookies from "js-cookie";

const PUBLIC_ROUTES = ["/acceso_publico"];

const isPublicRoute = (pathname: string) =>
  PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  timeout: 30_000,
  withCredentials: true,
  headers: {
    skip_zrok_interstitial: true,
  },
});

/**
 * Los PDF se arman en el servidor con LibreOffice: un paquete de OT puede
 * tardar decenas de segundos (varias hojas) y con el timeout global de 30 s la
 * petición se cancelaba mientras el backend seguía generando. Estas llamadas
 * piden un margen mayor.
 */
export const PDF_GENERATION_TIMEOUT = 120_000;

/** Subidas y descargas de archivos pesados (p. ej. videos de hasta 200+ MB). */
export const MEDIA_TRANSFER_TIMEOUT = 10 * 60_000;

// El id del socket identifica a la sesión que originó un cambio, para que los
// eventos que el servidor emite de vuelta no la hagan refetchear encima de su
// propio update optimista. Se lee de window y no de lib/echo porque echo importa
// este módulo: importarlo aquí cerraría el ciclo.
const getSocketId = (): string | null => {
  if (typeof window === "undefined") return null;

  try {
    return window.__echo?.socketId() ?? null;
  } catch {
    // socketId() lanza si el socket todavía no conectó.
    return null;
  }
};

// 1. Interceptor de Petición: Asegura que el token lleve el formato correcto
axiosInstance.interceptors.request.use(
  (config) => {
    const token = Cookies.get("auth_token");

    if (token) {
      // Laravel necesita que el header empiece con "Bearer "
      config.headers.Authorization = withBearer(token);
    }

    const socketId = getSocketId();

    if (socketId) {
      config.headers["X-Socket-Id"] = socketId;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

const withBearer = (token: string) =>
  token.startsWith("Bearer ") ? token : `Bearer ${token}`;

/**
 * Un 401 solo describe la sesión cuyo token viajó en esa petición. Si la cookie
 * ya trae otro token (el usuario volvió a iniciar sesión mientras la petición
 * seguía en vuelo, o salió de la anterior sin cookie), la respuesta es de una
 * sesión muerta y no debe tocar la nueva: antes borraba la cookie recién creada
 * o cerraba la sesión recién abierta, y el login quedaba pegado.
 */
export const isStaleSessionResponse = (sentHeaders?: unknown): boolean => {
  const current = Cookies.get("auth_token");

  if (!current) return false;

  // En error.config las cabeceras son un AxiosHeaders: get() no distingue
  // mayúsculas, y el acceso directo cubre el caso de un objeto plano. Si esto
  // devolviera siempre undefined, todo 401 pasaría por "obsoleto" y la
  // expiración dejaría de cerrar la sesión.
  const headers = sentHeaders as
    { get?: (name: string) => unknown; Authorization?: unknown } | undefined;

  const sent =
    typeof headers?.get === "function"
      ? headers.get("Authorization")
      : headers?.Authorization;

  return withBearer(current) !== sent;
};

// El manejo del 401 (limpiar sesión y expulsar al login) vive en un único
// interceptor registrado por AuthContext, que es quien puede además resetear el
// estado de React y navegar. Estas rutas quedan fuera: su 401 es una respuesta
// normal (credenciales malas, token ya revocado), no una sesión caída.
const AUTH_PATHS = ["/login", "/register", "/logout"];

// Coincidencia por ruta completa: con includes(), "/register" también atrapaba
// rutas como ".../register-attendance" y su 401 dejaba de cerrar la sesión.
export const isAuthEndpoint = (url?: string) => {
  if (!url) return false;

  const path = url.split("?")[0].replace(/\/+$/, "");

  return AUTH_PATHS.some((auth) => path === auth || path.endsWith(auth));
};

/**
 * Revoca en el servidor el token de la sesión que se cierra. Quien llama debe
 * ESPERARLO antes de navegar: en paralelo con router.replace() el navegador
 * cancelaba la petición (aparecía "canceled" en red) y el token seguía vivo. El
 * token viaja explícito porque el interceptor de petición lee la cookie y esta
 * se borra justo después. Es de mejor esfuerzo y con tope de tiempo: si falla,
 * la sesión local se cierra igual y el token vence solo.
 */
export const revokeSession = async (): Promise<void> => {
  const token = Cookies.get("auth_token");

  if (!token) return;

  try {
    await axiosInstance.post("/logout", null, {
      headers: { Authorization: withBearer(token) },
      timeout: 3_000,
    });
  } catch {
    // Sin red o token ya muerto: no hay nada más que revocar.
  }
};

export default axiosInstance;
