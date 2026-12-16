"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Lock,
  Plus,
  QrCode,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateEmployeeForm } from "@/components/forms/general/CreateEmployeeForm";
import { PanelSection, SwitchRow } from "@/components/forms/PanelSection";
import { ShareLinkResult } from "@/components/library/ShareLinkResult";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { useCanManageHr } from "@/hooks/helpers/useCanManageHr";
import {
  useGetEmployeeOnboardingLink,
  useToggleEmployeeOnboardingLink,
} from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import { useCompanyStore } from "@/stores/CompanyStore";

type DialogMode = "choose" | "direct" | "link";

function OnboardingLinkPanel({
  company,
  companyName,
  onBack,
}: {
  company: string;
  companyName?: string;
  onBack: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const {
    data: link,
    isLoading,
    isError,
    refetch,
  } = useGetEmployeeOnboardingLink(company, true);
  const toggleLink = useToggleEmployeeOnboardingLink();

  const shareUrl =
    link?.url_path && typeof window !== "undefined"
      ? `${window.location.origin}${link.url_path}`
      : "";

  const handleCopy = async (urlToCopy: string) => {
    if (!urlToCopy) return;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      toast.success("Enlace copiado al portapapeles.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("No se pudo copiar el enlace.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <DialogButton
          tone="secondary"
          className="h-8 px-2.5 text-xs"
          icon={<ArrowLeft className="size-3.5" />}
          onClick={onBack}
        >
          Cambiar método
        </DialogButton>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700/60">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="mx-auto size-48 rounded-xl" />
        </div>
      ) : isError || !link ? (
        <EmptyState
          tone="error"
          icon={QrCode}
          title="No se pudo cargar el enlace de registro"
          action={
            <DialogButton tone="secondary" onClick={() => refetch()}>
              Reintentar
            </DialogButton>
          }
        />
      ) : (
        <>
          <PanelSection
            icon={ShieldCheck}
            title="Estado del formulario público"
            hint="Actívelo únicamente cuando espere recibir solicitudes de registro de nuevos ingresos."
            action={
              <TagBadge tone={link.is_active ? "emerald" : "slate"}>
                {link.is_active ? "Habilitado" : "Deshabilitado"}
              </TagBadge>
            }
          >
            <SwitchRow
              id="onboarding-link-enabled"
              label="Habilitar enlace público de registro"
              description={
                link.is_active
                  ? "Cualquier persona con el enlace podrá enviar sus datos personales para revisión."
                  : "El enlace está bloqueado y no admite nuevas solicitudes hasta que lo habilite."
              }
              checked={link.is_active}
              disabled={toggleLink.isPending}
              onCheckedChange={(checked) =>
                toggleLink.mutate({ company, isActive: checked })
              }
            />
          </PanelSection>

          {link.is_active && shareUrl ? (
            <PanelSection
              icon={QrCode}
              title="Enlace y código QR"
              hint="Compártalo con el nuevo ingreso para que envíe sus datos personales."
            >
              <ShareLinkResult
                url={shareUrl}
                title={`Registro de empleado${companyName ? ` - ${companyName}` : ""}`}
                message="Hola, le comparto el enlace para enviar sus datos personales de registro en SIGEAC:"
                subject={`SIGEAC · Registro de nuevo empleado${companyName ? ` (${companyName})` : ""}`}
                copied={copied}
                onCopy={handleCopy}
              />
            </PanelSection>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm text-muted-foreground dark:border-slate-700/60 dark:bg-slate-900/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Lock className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  Enlace pausado por seguridad
                </p>
                <p className="text-xs leading-relaxed">
                  Active el interruptor superior para mostrar el código QR, el
                  enlace y las opciones para compartirlo.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CreateEmployeeModeBody({
  mode,
  setMode,
  companySlug,
  companyName,
  onClose,
}: {
  mode: DialogMode;
  setMode: (mode: DialogMode) => void;
  companySlug?: string;
  companyName?: string;
  onClose: () => void;
}) {
  if (mode === "direct") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <DialogButton
            tone="secondary"
            className="h-8 px-2.5 text-xs"
            icon={<ArrowLeft className="size-3.5" />}
            onClick={() => setMode("choose")}
          >
            Cambiar método
          </DialogButton>
        </div>
        <CreateEmployeeForm onSuccess={onClose} />
      </div>
    );
  }

  if (mode === "link" && companySlug) {
    return (
      <OnboardingLinkPanel
        company={companySlug}
        companyName={companyName}
        onBack={() => setMode("choose")}
      />
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => setMode("direct")}
        className="group relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-primary/40"
      >
        <ChevronRight className="absolute top-4 right-4 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UserRound className="size-5" />
        </div>
        <p className="text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
          Crear empleado
        </p>
        <p className="w-full text-left text-xs leading-relaxed text-muted-foreground">
          Registre manualmente la ficha personal, asignación laboral y acceso al
          sistema.
        </p>
      </button>

      <button
        type="button"
        disabled={!companySlug}
        onClick={() => setMode("link")}
        className="group relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-primary/40"
      >
        <ChevronRight className="absolute top-4 right-4 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <QrCode className="size-5" />
        </div>
        <p className="text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
          Enviar enlace de registro
        </p>
        <p className="w-full text-left text-xs leading-relaxed text-muted-foreground">
          Comparta un enlace o código QR para que la persona envíe sus datos
          personales para revisión y aprobación.
        </p>
      </button>
    </div>
  );
}

export function CreateEmployeeDialog() {
  const [open, setOpen] = useActionDialog("crear-empleado");
  const searchParams = useSearchParams();
  const canManageHr = useCanManageHr();
  const { selectedCompany } = useCompanyStore();

  const initialMode: DialogMode =
    searchParams.get("modo") === "directo" ? "direct" : "choose";
  const [mode, setMode] = useState<DialogMode>(initialMode);

  // El alta de empleados corresponde a RRHH o SUPERUSER (la API lo exige igual).
  if (!canManageHr) return null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setMode(initialMode);
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <ActionTriggerButton>
          <Plus className="mr-2 size-4" />
          Crear empleado
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        icon={UserRound}
        title="Crear empleado"
        description="Elija si desea registrar al empleado directamente o enviar el enlace público de registro."
        className="sm:max-w-3xl"
        lockOutside={mode === "direct"}
      >
        <CreateEmployeeModeBody
          key={`${open}-${initialMode}`}
          mode={mode}
          setMode={setMode}
          companySlug={selectedCompany?.slug}
          companyName={selectedCompany?.name}
          onClose={() => setOpen(false)}
        />
      </FormDialogContent>
    </Dialog>
  );
}
