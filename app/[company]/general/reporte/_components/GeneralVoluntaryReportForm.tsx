"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  CalendarDays,
  Hash,
  Loader2,
  MapPin,
  Paperclip,
  Plus,
  Send,
  UserRound,
  X,
} from "lucide-react";

import {
  useCreateVoluntaryReport,
  useUpdateVoluntaryReport,
} from "@/actions/sms/reporte_voluntario/actions";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelFieldLabel,
  PanelSection,
  SwitchRow,
} from "@/components/forms/PanelSection";
import FolderSelect from "@/components/library/FolderSelect";
import { DateField } from "@/components/misc/DateField";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { TagBadge } from "@/components/misc/TagBadge";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useTurnstileCaptcha } from "@/hooks/security/useTurnstileCaptcha";
import { useGetNextReportNumber } from "@/hooks/sms/reporte_voluntario/useGetNextReportNumber";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { useResettingState } from "@/hooks/useResettingState";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { VoluntaryReport } from "@/types";

import { ReportSubmittedCard } from "./ReportSubmittedCard";
import {
  AREA_OPTIONS,
  DANGER_LOCATIONS,
  FIELD_LABELS,
  LOCATION_OPTIONS,
  MAX_CONSEQUENCES_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_FILE_BYTES,
  createVoluntaryReportSchema,
  toInitialDateString,
  type VoluntaryReportFormValues,
} from "./voluntary-report.schema";

interface FormProps {
  onClose: () => void;
  initialData?: VoluntaryReport & { library_folder_paths?: string[] };
  isEditing?: boolean;
  requireCaptcha?: boolean;
}

export function GeneralVoluntaryReportForm({
  onClose,
  isEditing = false,
  initialData,
  requireCaptcha = false,
}: FormProps) {
  const router = useRouter();
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const companySlug = (params.company as string) || selectedCompany?.slug;
  const { user, isAuthenticated } = useAuth();
  const { createVoluntaryReport } = useCreateVoluntaryReport();
  const { updateVoluntaryReport } = useUpdateVoluntaryReport();
  const captcha = useTurnstileCaptcha(requireCaptcha);

  const userRoles = user?.roles?.map((role) => role.name) ?? [];
  const shouldEnableField =
    !requireCaptcha &&
    userRoles.some((role) =>
      ["SUPERUSER", "ANALISTA_SMS", "JEFE_SMS"].includes(role),
    );

  // Solo consulta el correlativo cuando el usuario tiene rol SMS y está creando,
  // evitando errores 403 en roles generales.
  const { data: nextNumberData, isPending: isLoadingNextNumber } =
    useGetNextReportNumber(
      shouldEnableField && !isEditing ? (companySlug ?? null) : null,
    );

  const [isAnonymous, setIsAnonymous] = useResettingState(
    !(
      initialData &&
      isEditing &&
      (initialData.reporter_name ||
        initialData.reporter_last_name ||
        initialData.reporter_email ||
        initialData.reporter_phone)
    ),
    [initialData, isEditing],
  );

  const [consequenceInput, setConsequenceInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const formSchema = useMemo(
    () => createVoluntaryReportSchema({ shouldEnableField, isAnonymous }),
    [shouldEnableField, isAnonymous],
  );

  const form = useForm<VoluntaryReportFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      report_number: initialData?.report_number ?? "",
      danger_area: initialData?.danger_area ?? "",
      danger_location: initialData?.danger_location ?? "",
      airport_location: initialData?.airport_location ?? "",
      description: initialData?.description ?? "",
      possible_consequences: initialData?.possible_consequences ?? "",
      identification_date: toInitialDateString(
        initialData?.identification_date,
      ),
      report_date: toInitialDateString(initialData?.report_date),
      reporter_name: initialData?.reporter_name ?? "",
      reporter_last_name: initialData?.reporter_last_name ?? "",
      reporter_email: initialData?.reporter_email ?? "",
      reporter_phone: initialData?.reporter_phone ?? "",
      library_folder_paths: initialData?.library_folder_paths ?? [],
    },
  });

  const selectedDocument = useWatch({
    control: form.control,
    name: "document",
  });
  const selectedImage = useWatch({
    control: form.control,
    name: "image",
  });
  const descriptionValue = useWatch({
    control: form.control,
    name: "description",
  });
  const consequencesStr = useWatch({
    control: form.control,
    name: "possible_consequences",
  });

  const imagePreviewUrl = useObjectUrl(selectedImage);
  const existingImageUrl =
    !imagePreviewUrl && initialData?.imageUrl ? initialData.imageUrl : null;
  const previewSrc = imagePreviewUrl ?? existingImageUrl;

  const consequencesList = useMemo(
    () =>
      consequencesStr
        ? consequencesStr
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
    [consequencesStr],
  );

  useEffect(() => {
    if (initialData && isEditing) {
      if (initialData.report_number) {
        form.setValue("report_number", initialData.report_number);
      }
    } else if (!isEditing && shouldEnableField && nextNumberData?.next_number) {
      form.setValue("report_number", String(nextNumberData.next_number), {
        shouldValidate: true,
      });
    }
  }, [initialData, isEditing, shouldEnableField, nextNumberData, form]);

  const handleAddConsequence = () => {
    const trimmed = consequenceInput.trim().replace(/,/g, "-");
    if (!trimmed) return;

    const currentList = consequencesList;
    const candidate = [...currentList, trimmed].join(",");
    if (candidate.length > MAX_CONSEQUENCES_LENGTH) {
      form.setError("possible_consequences", {
        type: "manual",
        message: `El total de consecuencias no debe exceder los ${MAX_CONSEQUENCES_LENGTH} caracteres.`,
      });
      return;
    }

    form.setValue("possible_consequences", candidate, { shouldValidate: true });
    setConsequenceInput("");
  };

  const handleRemoveConsequence = (indexToRemove: number) => {
    const updated = consequencesList.filter((_, idx) => idx !== indexToRemove);
    form.setValue("possible_consequences", updated.join(","), {
      shouldValidate: true,
    });
  };

  const onInvalid = invalidFormHandler(FIELD_LABELS);

  const isBusy =
    createVoluntaryReport.isPending ||
    updateVoluntaryReport.isPending ||
    form.formState.isSubmitting;

  const onSubmit = async (data: VoluntaryReportFormValues) => {
    if (!companySlug) return;

    const sanitizedPayload = {
      ...data,
      reporter_name: isAnonymous ? "" : (data.reporter_name ?? ""),
      reporter_last_name: isAnonymous ? "" : (data.reporter_last_name ?? ""),
      reporter_email: isAnonymous ? "" : (data.reporter_email ?? ""),
      reporter_phone: isAnonymous ? "" : (data.reporter_phone ?? ""),
    };

    try {
      if (initialData && isEditing) {
        await updateVoluntaryReport.mutateAsync({
          company: companySlug,
          id: initialData.id.toString(),
          data: {
            ...sanitizedPayload,
            status: initialData.status,
            danger_identification_id: initialData.danger_identification_id,
          },
        });
        onClose();
      } else {
        const captchaToken = captcha.requireToken();
        if (captcha.enabled && !captchaToken) return;

        const response = await createVoluntaryReport.mutateAsync({
          company: companySlug,
          reportData: {
            ...sanitizedPayload,
            status: shouldEnableField ? "ABIERTO" : "PROCESO",
            ...(captchaToken ? { captcha_token: captchaToken } : {}),
          },
        });

        if (!isAuthenticated || requireCaptcha) {
          const freshToday = toCalendarPayload(companyNow()) ?? "";
          form.reset({
            report_number: "",
            danger_area: "",
            danger_location: "",
            airport_location: "",
            description: "",
            possible_consequences: "",
            identification_date: freshToday,
            report_date: freshToday,
            reporter_name: "",
            reporter_last_name: "",
            reporter_email: "",
            reporter_phone: "",
            image: undefined,
            document: undefined,
            library_folder_paths: [],
          });
          setConsequenceInput("");
          setIsAnonymous(true);
          if (captcha.enabled) captcha.reset();
          setSubmitted(true);
          onClose();
          return;
        }

        if (shouldEnableField && response?.voluntary_report_id) {
          router.push(
            `/${companySlug}/sms/reportes/reportes_voluntarios/${response.voluntary_report_id}`,
          );
        } else {
          router.push(`/${companySlug}/dashboard`);
        }
        onClose();
      }
    } catch (error) {
      if (captcha.enabled) captcha.reset();
      const fieldErrors = serverFieldErrors(error);
      if (fieldErrors) {
        applyServerFieldErrors(form.setError, fieldErrors, FIELD_LABELS);
      }
    }
  };

  if (submitted && companySlug) {
    return (
      <ReportSubmittedCard
        companySlug={companySlug}
        reportType="voluntario"
        onSubmitAnother={() => setSubmitted(false)}
      />
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="flex w-full flex-col gap-5"
      >
        {shouldEnableField && (
          <PanelSection
            icon={Hash}
            title="Correlativo del reporte"
            hint="Asignado automáticamente por el sistema para personal SMS."
            compact
          >
            <FormField
              control={form.control}
              name="report_number"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <PanelFieldLabel>Código del reporte *</PanelFieldLabel>
                  <FormControl>
                    <div className="relative flex items-center">
                      <span className="pointer-events-none absolute left-3 z-10 text-sm font-semibold text-muted-foreground select-none">
                        RPV-
                      </span>
                      <Input
                        {...field}
                        readOnly
                        tabIndex={-1}
                        placeholder={isLoadingNextNumber ? "Cargando..." : ""}
                        className={cn(
                          fieldClass,
                          "pl-13 pr-9 font-semibold tabular-nums",
                        )}
                      />
                      {isLoadingNextNumber && (
                        <Loader2 className="pointer-events-none absolute right-3 z-10 size-4 animate-spin text-muted-foreground" />
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </PanelSection>
        )}

        <div data-tour="voluntario-fechas">
          <PanelSection
            icon={CalendarDays}
            title="Fechas del reporte"
            hint="Indique cuándo identificó el peligro y la fecha en que emite el reporte."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="identification_date"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Fecha de identificación *</PanelFieldLabel>
                    <FormControl>
                      <DateField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        max={todayIso}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="report_date"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Fecha de reporte *</PanelFieldLabel>
                    <FormControl>
                      <DateField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        max={todayIso}
                        clearable={false}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </div>

        <div data-tour="voluntario-localizacion">
          <PanelSection
            icon={MapPin}
            title="Localización"
            hint="Indique la base, el área y el lugar exacto donde ocurre el peligro."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                control={form.control}
                name="danger_location"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Base de localización *
                    </PanelFieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClass}>
                          <SelectValue placeholder="Seleccione una base" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DANGER_LOCATIONS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="danger_area"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Área de identificación *
                    </PanelFieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClass}>
                          <SelectValue placeholder="Seleccione un área" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {AREA_OPTIONS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="airport_location"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2 lg:col-span-1">
                    <PanelFieldLabel preventClick>
                      Lugar de identificación *
                    </PanelFieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClass}>
                          <SelectValue placeholder="Seleccione un lugar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LOCATION_OPTIONS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </div>

        <div data-tour="voluntario-detalle">
          <PanelSection
            icon={AlertTriangle}
            title="Detalles del peligro"
            hint="Describa el peligro detectado y agregue las consecuencias que considera posibles."
          >
            <div className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel
                      action={
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {(descriptionValue ?? "").length} /{" "}
                          {MAX_DESCRIPTION_LENGTH}
                        </span>
                      }
                    >
                      Descripción del peligro *
                    </PanelFieldLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={MAX_DESCRIPTION_LENGTH}
                        placeholder="Describa de forma clara el peligro identificado..."
                        className={cn(textareaClass, "min-h-28")}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="possible_consequences"
                render={() => (
                  <FormItem>
                    <PanelFieldLabel
                      action={
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {(consequencesStr ?? "").length} /{" "}
                          {MAX_CONSEQUENCES_LENGTH}
                        </span>
                      }
                    >
                      Posibles consecuencias según su criterio *
                    </PanelFieldLabel>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <FormControl>
                        <Input
                          value={consequenceInput}
                          onChange={(e) => setConsequenceInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddConsequence();
                            }
                          }}
                          placeholder="Escriba una consecuencia y presione Enter"
                          className={cn(fieldClass, "flex-1")}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddConsequence}
                        disabled={!consequenceInput.trim()}
                        className="h-10 shrink-0 gap-1.5 rounded-lg max-sm:w-full"
                      >
                        <Plus className="size-4" />
                        Agregar
                      </Button>
                    </div>

                    {consequencesList.length > 0 && (
                      <div className="flex flex-wrap gap-2 rounded-lg border border-border/60 bg-muted/20 p-3">
                        {consequencesList.map((item, index) => (
                          <TagBadge
                            key={`${item}-${index}`}
                            tone="blue"
                            className="h-auto max-w-full py-1 whitespace-normal wrap-anywhere"
                          >
                            <span>{item}</span>
                            <button
                              type="button"
                              aria-label={`Quitar consecuencia ${item}`}
                              onClick={() => handleRemoveConsequence(index)}
                              className="ml-0.5 rounded-sm p-0.5 text-current/70 transition-colors hover:bg-blue-500/15 hover:text-destructive focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                            >
                              <X className="size-3.5" />
                            </button>
                          </TagBadge>
                        ))}
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </div>

        <div data-tour="voluntario-reportante">
          <PanelSection
            icon={UserRound}
            title="Información del reportante"
            hint="Puede enviar este reporte de forma anónima o incluir sus datos de contacto."
          >
            <div className="flex flex-col gap-4">
              <SwitchRow
                id="airline-voluntary-anonymous"
                checked={isAnonymous}
                onCheckedChange={(checked) => setIsAnonymous(checked)}
                label="Realizar este reporte de forma anónima"
                description="Si mantiene esta opción activa, sus datos personales no se enviarán con el reporte."
              />

              {!isAnonymous && (
                <div className="grid grid-cols-1 gap-4 border-t border-border/60 pt-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="reporter_name"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Nombre</PanelFieldLabel>
                        <FormControl>
                          <Input
                            {...field}
                            maxLength={40}
                            placeholder="Nombre de quien reporta"
                            className={fieldClass}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reporter_last_name"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Apellido</PanelFieldLabel>
                        <FormControl>
                          <Input
                            {...field}
                            maxLength={40}
                            placeholder="Apellido de quien reporta"
                            className={fieldClass}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reporter_email"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Correo electrónico</PanelFieldLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="email"
                            maxLength={70}
                            placeholder="correo@ejemplo.com"
                            className={fieldClass}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reporter_phone"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Teléfono</PanelFieldLabel>
                        <FormControl>
                          <PhoneInput
                            name={field.name}
                            ref={field.ref}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>
          </PanelSection>
        </div>

        <div data-tour="voluntario-archivos">
          <PanelSection
            icon={Paperclip}
            title="Evidencia adjunta"
            hint="Opcional. Adjunte una fotografía o documento PDF de respaldo."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Imagen del reporte</PanelFieldLabel>
                    <div className="flex flex-col gap-3">
                      {previewSrc && (
                        <div className="relative size-24 overflow-hidden rounded-lg border border-border/60 bg-muted/20">
                          <Image
                            src={previewSrc}
                            alt="Vista previa de la imagen adjunta"
                            fill
                            unoptimized
                            className="object-contain p-1"
                          />
                        </div>
                      )}
                      <FormControl>
                        <FilePickerField
                          file={field.value}
                          onChange={field.onChange}
                          acceptedTypes={[
                            "image/jpeg",
                            "image/png",
                            "image/webp",
                          ]}
                          acceptedExtensions={["jpg", "jpeg", "png", "webp"]}
                          typesLabel="JPG, PNG o WebP"
                          maxBytes={MAX_FILE_BYTES}
                          emptyLabel="Seleccionar imagen"
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="document"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Documento PDF</PanelFieldLabel>
                    <FormControl>
                      <FilePickerField
                        file={field.value}
                        onChange={field.onChange}
                        acceptedTypes={["application/pdf"]}
                        acceptedExtensions={["pdf"]}
                        typesLabel="PDF"
                        maxBytes={MAX_FILE_BYTES}
                        emptyLabel="Seleccionar documento PDF"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedDocument && isAuthenticated && (
                <FormField
                  control={form.control}
                  name="library_folder_paths"
                  render={({ field }) => (
                    <FormItem
                      className="sm:col-span-2"
                      data-tour="voluntario-carpeta"
                    >
                      <PanelFieldLabel preventClick>
                        Carpetas en biblioteca
                      </PanelFieldLabel>
                      <FolderSelect
                        company={companySlug}
                        value={field.value ?? []}
                        onChange={(paths) => field.onChange(paths)}
                      />
                      <p className="text-xs text-muted-foreground">
                        El documento guardado también estará disponible en la
                        biblioteca dentro de estas carpetas.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </PanelSection>
        </div>

        <div
          className={cn(
            "flex flex-col gap-4 border-t border-border/60 pt-4",
            captcha.enabled &&
              "sm:flex-row sm:items-center sm:justify-between",
          )}
        >
          {captcha.enabled && (
            <div className="w-full space-y-1.5 sm:max-w-sm">
              <TurnstileWidget
                key={captcha.resetKey}
                onVerify={captcha.onVerify}
                onExpire={captcha.onExpire}
                onError={captcha.onError}
              />
              {captcha.error && (
                <p
                  role="alert"
                  className="text-center text-xs text-destructive sm:text-left"
                >
                  {captcha.error}
                </p>
              )}
            </div>
          )}

          <div
            className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row sm:justify-end"
            data-tour="voluntario-submit"
          >
            <Button
              type="submit"
              disabled={isBusy || (captcha.enabled && !captcha.token)}
              className="h-10 min-w-44 gap-2 max-sm:w-full"
            >
              {isBusy ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {isEditing ? "Guardando cambios..." : "Enviando reporte..."}
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  {isEditing ? "Guardar cambios" : "Enviar reporte"}
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
