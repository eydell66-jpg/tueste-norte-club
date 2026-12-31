export const TZ_NEGOCIO = "Europe/Madrid";
export const MAX_CAMBIOS_ANIO = 6;
export const ESPERA_PAUSA_SEGUNDOS = 48 * 3600;
export const MESES_PAUSA_MAX = 3;

export type EstadoNombre = "Activa" | "Pausada";

export type PlanResumen = {
  id: number;
  nombre: string;
  descripcion: string | null;
  precioMensual: number;
  gramosMes: number;
};

export type EstadoSuscripcion = {
  nombre: string;
  fechaAlta: string;
  estado: EstadoNombre;
  pausada: boolean;
  pausadaHasta: string | null;
  bloqueoPausaHasta: string | null;
  planActual: PlanResumen;
  planPendiente: (PlanResumen & { desde: string }) | null;
  cambiosRealizados: number;
  cambiosRestantes: number;
  maxCambiosAnio: number;
  anioCambios: number;
  planesDisponibles: PlanResumen[];
};

type PartesFecha = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const madridPartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ_NEGOCIO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function getMadridParts(fecha: Date): PartesFecha {
  const parts = madridPartsFormatter.formatToParts(fecha);
  const map: Record<string, number> = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function madridOffsetMs(utcMs: number): number {
  const parts = getMadridParts(new Date(utcMs));
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - utcMs;
}

function madridWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): Date {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  const firstPass = targetAsUtc - madridOffsetMs(targetAsUtc);
  // Segunda pasada por si la hora local cruza un cambio CET/CEST
  const secondPass = targetAsUtc - madridOffsetMs(firstPass);
  return new Date(secondPass);
}

function sumarMeses(year: number, month: number, delta: number): { year: number; month: number } {
  const indice = month - 1 + delta;
  const yearOffset = Math.floor(indice / 12);
  return {
    year: year + yearOffset,
    month: ((indice % 12) + 12) % 12 + 1,
  };
}

function diasEnMes(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Convierte una fecha a segundos Unix enteros (coincide con Drizzle mode: 'timestamp'). */
export function aSegundosUnix(fecha: Date): number {
  return Math.floor(fecha.getTime() / 1000);
}

/** Año natural actual en zona horaria Europe/Madrid. */
export function getAnioMadrid(now: Date): number {
  return getMadridParts(now).year;
}

/**
 * Fecha en la que entra en vigor un cambio de plan:
 * - Hasta el día 25 a las 23:59:59 (Europe/Madrid): día 1 del mes siguiente.
 * - Desde el día 26 a las 00:00:00 (Europe/Madrid): día 1 del otro mes.
 */
export function calcularFechaEfectivaPlan(now: Date): Date {
  const { year, month, day } = getMadridParts(now);
  const mesesASumar = day <= 25 ? 1 : 2;
  const destino = sumarMeses(year, month, mesesASumar);
  return madridWallTimeToUtc(destino.year, destino.month, 1, 0, 0, 0);
}

/** Fecha de reactivación automática: 3 meses naturales desde ahora (Europe/Madrid). */
export function calcularPausaHasta(now: Date): Date {
  const { year, month, day, hour, minute, second } = getMadridParts(now);
  const destino = sumarMeses(year, month, MESES_PAUSA_MAX);
  const diaAjustado = Math.min(day, diasEnMes(destino.year, destino.month));
  return madridWallTimeToUtc(destino.year, destino.month, diaAjustado, hour, minute, second);
}

/** La suscripción está pausada si y solo si pausada_hasta es posterior a ahora. */
export function estaPausada(pausadaHasta: Date | null, now: Date): boolean {
  if (!pausadaHasta) return false;
  return aSegundosUnix(pausadaHasta) > aSegundosUnix(now);
}

/** Calcula si sigue vigente la espera de 48 h tras el último cambio de pausa. */
export function calcularDesbloqueoPausa(
  ultimoCambioPausa: Date | null,
  now: Date,
): { bloqueado: boolean; disponibleEn: Date | null } {
  if (!ultimoCambioPausa) {
    return { bloqueado: false, disponibleEn: null };
  }

  const disponibleEnSegundos = aSegundosUnix(ultimoCambioPausa) + ESPERA_PAUSA_SEGUNDOS;
  const bloqueado = disponibleEnSegundos > aSegundosUnix(now);

  return {
    bloqueado,
    disponibleEn: bloqueado ? new Date(disponibleEnSegundos * 1000) : null,
  };
}

/** Cambios consumidos en el año natural actual (Europe/Madrid). */
export function calcularCambiosRealizados(
  cambiosPlan: number,
  anioCambios: number | null,
  now: Date,
): number {
  return anioCambios === getAnioMadrid(now) ? cambiosPlan : 0;
}

/** Cambios de plan disponibles en el año natural actual (Europe/Madrid). */
export function calcularCambiosRestantes(
  cambiosPlan: number,
  anioCambios: number | null,
  now: Date,
): number {
  const realizados = calcularCambiosRealizados(cambiosPlan, anioCambios, now);
  return Math.max(0, MAX_CAMBIOS_ANIO - realizados);
}

/**
 * Resuelve el plan efectivo actual y el pendiente aplicando promoción perezosa
 * cuando plan_siguiente_desde ya ha llegado.
 */
export function resolverPlanesEfectivos(
  cliente: {
    planId: number;
    planSiguienteId: number | null;
    planSiguienteDesde: Date | null;
  },
  now: Date,
): {
  planActualId: number;
  planPendienteId: number | null;
  planPendienteDesde: Date | null;
  pendienteYaEfectivo: boolean;
} {
  const tienePendiente =
    cliente.planSiguienteId !== null && cliente.planSiguienteDesde !== null;

  if (!tienePendiente) {
    return {
      planActualId: cliente.planId,
      planPendienteId: null,
      planPendienteDesde: null,
      pendienteYaEfectivo: false,
    };
  }

  const yaEfectivo =
    aSegundosUnix(cliente.planSiguienteDesde!) <= aSegundosUnix(now);

  if (yaEfectivo) {
    return {
      planActualId: cliente.planSiguienteId!,
      planPendienteId: null,
      planPendienteDesde: null,
      pendienteYaEfectivo: true,
    };
  }

  return {
    planActualId: cliente.planId,
    planPendienteId: cliente.planSiguienteId,
    planPendienteDesde: cliente.planSiguienteDesde,
    pendienteYaEfectivo: false,
  };
}

/** Formatea una fecha en español usando la zona horaria Europe/Madrid. */
export function formatearFechaMadrid(fecha: Date | string, conHora = false): string {
  const date = typeof fecha === "string" ? new Date(fecha) : fecha;
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: TZ_NEGOCIO,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}
