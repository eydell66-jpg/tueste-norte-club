"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  formatearFechaMadrid,
  type EstadoSuscripcion,
} from "@/lib/suscripcion";

type ErrorRespuesta = {
  error?: string;
  disponibleEn?: string | null;
};

type AccionEnCurso = "pausar" | "reactivar" | `plan-${number}` | null;

export function PanelSuscripcion({
  estadoInicial,
}: {
  estadoInicial: EstadoSuscripcion;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoSuscripcion>(estadoInicial);
  const [mostrarConfirmacionPausa, setMostrarConfirmacionPausa] =
    useState(false);
  const [accionEnCurso, setAccionEnCurso] = useState<AccionEnCurso>(null);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const ocupado = accionEnCurso !== null;
  const bloqueoPausaActivo = estado.bloqueoPausaHasta !== null;

  async function ejecutarPeticion(
    url: string,
    accion: AccionEnCurso,
    mensajeExito: string,
    body?: Record<string, unknown>,
  ) {
    setAccionEnCurso(accion);
    setError(null);
    setMensaje(null);

    try {
      const respuesta = await fetch(url, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (respuesta.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      const data = (await respuesta.json()) as EstadoSuscripcion &
        ErrorRespuesta;

      if (!respuesta.ok) {
        if (respuesta.status === 429 && data.disponibleEn) {
          setError(
            `${data.error ?? "Acción bloqueada temporalmente."} Podrás intentarlo de nuevo el ${formatearFechaMadrid(data.disponibleEn, true)} (Europe/Madrid).`,
          );
        } else {
          setError(data.error ?? "No se pudo completar la operación.");
        }
        return;
      }

      setEstado(data);
      setMensaje(mensajeExito);
      setMostrarConfirmacionPausa(false);
      router.refresh();
    } catch {
      setError("Ha ocurrido un error de conexión. Inténtalo de nuevo.");
    } finally {
      setAccionEnCurso(null);
      setMostrarConfirmacionPausa(false);
    }
  }

  function confirmarPausa() {
    void ejecutarPeticion(
      "/api/club/suscripcion/pausar",
      "pausar",
      "Tu suscripción está ahora pausada.",
    );
  }

  function reactivarSuscripcion() {
    void ejecutarPeticion(
      "/api/club/suscripcion/reactivar",
      "reactivar",
      "Tu suscripción está activa de nuevo.",
    );
  }

  function cambiarPlan(planId: number, cancelaPendiente: boolean, nombre: string) {
    const texto = cancelaPendiente
      ? `Se ha cancelado el cambio pendiente. Sigues en ${nombre}.`
      : `Cambio programado a ${nombre}.`;

    void ejecutarPeticion("/api/club/suscripcion/plan", `plan-${planId}`, texto, {
      planId,
    });
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      {mensaje ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {mensaje}
        </div>
      ) : null}

      {/* Resumen de estado y plan actual */}
      <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-stone-500">Plan actual</p>
            <h2 className="text-xl font-bold text-amber-900">
              {estado.planActual.nombre}
            </h2>
            {estado.planActual.descripcion ? (
              <p className="mt-1 text-stone-600">
                {estado.planActual.descripcion}
              </p>
            ) : null}
          </div>

          <span
            className={
              estado.pausada
                ? "rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900"
                : "rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800"
            }
          >
            {estado.estado}
          </span>
        </div>

        <p className="mt-4">
          <span className="font-semibold">
            {estado.planActual.precioMensual.toFixed(2)} €
          </span>{" "}
          al mes · {estado.planActual.gramosMes} g de café
        </p>

        <p className="mt-2 text-sm text-stone-600">
          Socia desde {formatearFechaMadrid(estado.fechaAlta)}
        </p>

        <p className="mt-2 text-sm text-stone-600">
          Cambios de plan restantes en {estado.anioCambios}:{" "}
          <span className="font-semibold text-stone-900">
            {estado.cambiosRestantes} de {estado.maxCambiosAnio}
          </span>
        </p>

        {estado.pausada && estado.pausadaHasta ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            Tu suscripción está pausada. Se reactivará automáticamente el{" "}
            <span className="font-semibold">
              {formatearFechaMadrid(estado.pausadaHasta)}
            </span>{" "}
            (hora de España).
          </div>
        ) : null}

        {estado.planPendiente ? (
          <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm text-stone-800">
            Cambio pendiente a{" "}
            <span className="font-semibold">{estado.planPendiente.nombre}</span>{" "}
            a partir del{" "}
            <span className="font-semibold">
              {formatearFechaMadrid(estado.planPendiente.desde)}
            </span>{" "}
            (hora de España).
          </div>
        ) : null}
      </article>

      {/* Pausar / reactivar suscripción */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-stone-900">
          Pausa de la suscripción
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Puedes pausar tu suscripción hasta 3 meses seguidos sin darte de baja.
          Los pedidos ya creados no se modifican.
        </p>

        <div className="mt-4">
          {estado.pausada ? (
            <button
              type="button"
              onClick={reactivarSuscripcion}
              disabled={ocupado || bloqueoPausaActivo}
              className="rounded-lg bg-amber-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {accionEnCurso === "reactivar"
                ? "Reactivando..."
                : "Reactivar suscripción"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMensaje(null);
                setMostrarConfirmacionPausa(true);
              }}
              disabled={ocupado || bloqueoPausaActivo}
              className="rounded-lg border border-amber-900 px-5 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Pausar suscripción
            </button>
          )}

          {bloqueoPausaActivo && estado.bloqueoPausaHasta ? (
            <p className="mt-3 text-sm text-stone-600">
              Por seguridad deben pasar 48 horas entre cambios. Podrás{" "}
              {estado.pausada ? "reactivar" : "pausar"} tu suscripción a partir
              del{" "}
              <span className="font-semibold">
                {formatearFechaMadrid(estado.bloqueoPausaHasta, true)}
              </span>{" "}
              (Europe/Madrid).
            </p>
          ) : null}
        </div>
      </section>

      {/* Cambio de plan */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-stone-900">Cambio de plan</h2>
        <p className="mt-1 text-sm text-stone-600">
          Lo que cambies hasta el día 25 a las 23:59 (Europe/Madrid) afecta al
          envío del mes siguiente; después, al del otro mes. Máximo{" "}
          {estado.maxCambiosAnio} cambios por año natural.
        </p>

        {estado.pausada ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            No puedes cambiar de plan mientras tu suscripción está pausada.
          </p>
        ) : null}

        {!estado.pausada && estado.cambiosRestantes === 0 ? (
          <p className="mt-3 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
            Has alcanzado el límite de {estado.maxCambiosAnio} cambios de plan
            este año.
          </p>
        ) : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {estado.planesDisponibles.map((plan) => {
            const esActual = plan.id === estado.planActual.id;
            const esPendiente = estado.planPendiente?.id === plan.id;
            const hayPendiente = estado.planPendiente !== null;
            const cancelaPendiente = hayPendiente && esActual;
            const sinCambios = estado.cambiosRestantes === 0;

            const deshabilitado =
              ocupado ||
              estado.pausada ||
              esPendiente ||
              (!hayPendiente && esActual) ||
              (!cancelaPendiente && sinCambios);

            let textoBoton = `Cambiar a ${plan.nombre}`;
            if (!hayPendiente && esActual) textoBoton = "Tu plan actual";
            else if (esPendiente) textoBoton = "Cambio programado";
            else if (cancelaPendiente)
              textoBoton = "Volver a este plan (cancelar pendiente)";
            else if (accionEnCurso === `plan-${plan.id}`)
              textoBoton = "Guardando...";

            return (
              <article
                key={plan.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-amber-900">{plan.nombre}</h3>
                    {esActual ? (
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                        Actual
                      </span>
                    ) : null}
                    {esPendiente ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                        Pendiente
                      </span>
                    ) : null}
                  </div>
                  {plan.descripcion ? (
                    <p className="mt-1 text-sm text-stone-600">
                      {plan.descripcion}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">
                      {plan.precioMensual.toFixed(2)} €
                    </span>{" "}
                    / mes · {plan.gramosMes} g
                  </p>
                  {cancelaPendiente ? (
                    <p className="mt-2 text-xs text-stone-600">
                      Cancela el cambio pendiente sin gastar ni devolver cambios
                      anuales.
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={deshabilitado}
                  onClick={() =>
                    cambiarPlan(plan.id, cancelaPendiente, plan.nombre)
                  }
                  className="mt-4 w-full rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                >
                  {textoBoton}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Diálogo de confirmación de pausa */}
      {mostrarConfirmacionPausa ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-confirmar-pausa"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !ocupado) {
              setMostrarConfirmacionPausa(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="titulo-confirmar-pausa"
              className="text-xl font-bold text-stone-900"
            >
              ¿Pausar tu suscripción?
            </h2>
            <p className="mt-3 text-sm text-stone-700">
              Al pausar se detendrán los envíos de café. Los pedidos que ya
              estén creados no se modifican.
            </p>
            <p className="mt-2 text-sm text-stone-600">
              La pausa dura como máximo 3 meses seguidos; después se reactivará
              sola. Tras pausar deberás esperar 48 horas para poder reactivarla.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={ocupado}
                onClick={() => setMostrarConfirmacionPausa(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={confirmarPausa}
                className="rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {accionEnCurso === "pausar"
                  ? "Pausando..."
                  : "Confirmar pausa"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
