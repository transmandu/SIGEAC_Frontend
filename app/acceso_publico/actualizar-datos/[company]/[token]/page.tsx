"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { CheckCircle2, Clock, Loader2, ShieldAlert } from "lucide-react";

import FormattedInstant from "@/components/misc/FormattedInstant";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";

import { DniVerificationStep } from "./_components/DniVerificationStep";
import { PublicBasicDataForm } from "./_components/PublicBasicDataForm";
import {
  StatusCard,
  type LinkStatus,
  type PublicLinkInfo,
  type VerifiedEmployee,
} from "./_components/PublicUpdateStatusCard";

export default function PublicEmployeeUpdatePage() {
  const params = useParams<{ company: string; token: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const company = params?.company ?? "";
  const token = params?.token ?? "";
  const deviceTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      return undefined;
    }
  }, []);

  const [infoLoading, setInfoLoading] = useState(true);
  const [info, setInfo] = useState<PublicLinkInfo | null>(null);
  const [dniInput, setDniInput] = useState("");
  const [dniError, setDniError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifiedDni, setVerifiedDni] = useState<string | null>(null);
  const [employee, setEmployee] = useState<VerifiedEmployee | null>(null);
  const [completed, setCompleted] = useState(false);

  const fetchPublicInfo = useCallback(async (): Promise<PublicLinkInfo> => {
    if (!company || !token) {
      return {
        status: "not_found",
        session_match: "none",
        expires_at: null,
        used_at: null,
        company: null,
        employee_hint: null,
      };
    }

    try {
      const { data } = await axiosInstance.get<PublicLinkInfo>(
        `/${company}/public/employee-update/${token}`,
      );
      return data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        const body = error.response.data as Partial<PublicLinkInfo> | undefined;
        return {
          status: "not_found",
          session_match: "none",
          expires_at: null,
          used_at: null,
          company: body?.company ?? null,
          employee_hint: null,
        };
      }

      notifyError(error, { action: "verificar el enlace" });
      return {
        status: "not_found",
        session_match: "none",
        expires_at: null,
        used_at: null,
        company: null,
        employee_hint: null,
      };
    }
  }, [company, token]);

  const reloadInfo = useCallback(async () => {
    setInfoLoading(true);
    const data = await fetchPublicInfo();
    setInfo(data);
    setInfoLoading(false);
  }, [fetchPublicInfo]);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    const syncState = () => {
      void fetchPublicInfo().then((data) => {
        if (cancelled) return;
        setInfo(data);
        setInfoLoading(false);
      });
    };

    syncState();

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        syncState();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [authLoading, fetchPublicInfo]);

  useEffect(() => {
    if (info?.session_match === "self") {
      router.replace("/cuenta?resaltar=actualizar-datos-basicos");
    }
  }, [info?.session_match, router]);

  const handleVerifyDni = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = dniInput.trim();

    if (!cleaned) {
      setDniError("Ingrese su número de cédula.");
      return;
    }

    setVerifying(true);
    setDniError(null);
    try {
      const { data } = await axiosInstance.post<{ employee: VerifiedEmployee }>(
        `/${company}/public/employee-update/${token}/verify`,
        { dni: cleaned },
      );
      setVerifiedDni(cleaned);
      setEmployee(data.employee);
    } catch (error) {
      if (isAxiosError(error)) {
        const httpStatus = error.response?.status;
        const body = error.response?.data as
          | { message?: string; status?: LinkStatus }
          | undefined;

        if (httpStatus === 422) {
          setDniError(
            body?.message ||
              "La cédula ingresada no coincide con el titular de este enlace.",
          );
          return;
        }

        if (
          (httpStatus === 409 || httpStatus === 410) &&
          body?.status &&
          ["used", "expired", "revoked"].includes(body.status)
        ) {
          setInfo((prev) =>
            prev ? { ...prev, status: body.status as LinkStatus } : prev,
          );
          return;
        }

        if (httpStatus === 403) {
          void reloadInfo();
          return;
        }
      }

      notifyError(error, { action: "verificar su identidad" });
    } finally {
      setVerifying(false);
    }
  };

  if (authLoading || infoLoading || !info) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Verificando enlace de actualización...
          </p>
        </div>
      </div>
    );
  }

  if (info.session_match === "self") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Redirigiendo a Mi Cuenta...
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Ya tiene una sesión activa en SIGEAC. Puede actualizar sus datos
            directamente desde su ficha laboral.
          </p>
        </div>
      </div>
    );
  }

  if (info.session_match === "other" || Boolean(user)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="rose"
          title="Acceso bloqueado"
          description="No puede modificar los datos personales de otro empleado mientras mantiene una sesión iniciada en SIGEAC. Si este enlace corresponde a otra persona, cierre su sesión actual o ábralo en una ventana privada."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/cuenta")}
            >
              Ir a Mi Cuenta
            </Button>
          }
        />
      </div>
    );
  }

  if (completed) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={CheckCircle2}
          tone="emerald"
          title="Datos actualizados correctamente"
          description="Sus datos básicos fueron guardados y Recursos Humanos ha sido notificado. Este enlace era de un solo uso y ya fue desactivado."
        />
      </div>
    );
  }

  if (info.status === "used") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={CheckCircle2}
          tone="slate"
          title="Este enlace ya fue utilizado"
          description="Los enlaces de actualización son de un solo uso. Si necesita realizar un nuevo cambio, solicite otro enlace a Recursos Humanos."
          extra={
            info.used_at ? (
              <p className="text-xs text-muted-foreground">
                Utilizado el{" "}
                <FormattedInstant
                  value={info.used_at}
                  format="dateTime"
                  timeZone={deviceTimeZone}
                />
              </p>
            ) : null
          }
        />
      </div>
    );
  }

  if (info.status === "expired") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={Clock}
          tone="amber"
          title="Este enlace ha expirado"
          description="El tiempo de vigencia de este enlace venció. Solicite un nuevo enlace a Recursos Humanos para actualizar sus datos."
        />
      </div>
    );
  }

  if (info.status === "revoked") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="rose"
          title="Este enlace fue revocado"
          description="Este enlace ya no es válido. Si aún necesita actualizar sus datos, solicite uno nuevo a Recursos Humanos."
        />
      </div>
    );
  }

  if (info.status !== "active") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="slate"
          title="Enlace no válido"
          description="No encontramos un enlace de actualización activo con esta dirección. Verifique que el enlace esté completo o solicite uno nuevo a Recursos Humanos."
        />
      </div>
    );
  }

  if (employee && verifiedDni) {
    return (
      <div className="px-4 py-8 sm:px-6 lg:py-10">
        <PublicBasicDataForm
          company={company}
          token={token}
          dni={verifiedDni}
          employee={employee}
          companyName={info.company?.name}
          onSuccess={() => setCompleted(true)}
          onLinkUnavailable={(status) =>
            setInfo((prev) => (prev ? { ...prev, status } : prev))
          }
        />
      </div>
    );
  }

  return (
    <DniVerificationStep
      companyName={info.company?.name}
      employeeHint={info.employee_hint}
      expiresAt={info.expires_at}
      deviceTimeZone={deviceTimeZone}
      dniInput={dniInput}
      dniError={dniError}
      verifying={verifying}
      onDniChange={(value) => {
        setDniInput(value);
        if (dniError) setDniError(null);
      }}
      onSubmit={handleVerifyDni}
    />
  );
}
