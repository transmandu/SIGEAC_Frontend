"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  AlertTriangle,
  CalendarDays,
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
} from "@/actions/mantenimiento/sms/reporte_voluntario/actions";
import { ReportSubmittedCard } from "@/app/[company]/general/reporte/_components/ReportSubmittedCard";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
  type FieldLabels,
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
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { useResettingState } from "@/hooks/useResettingState";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { locationShortLabel } from "@/lib/locations";
import { phoneSchema } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { VoluntaryReport } from "@/types/sms/mantenimiento";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_CONSEQUENCES_LENGTH = 255;

const IDENTIFICATION_AREAS = [
  { value: "TALLER", label: "Taller" },
  { value: "MANTENIMIENTO", label: "Mantenimiento" },
  { value: "OFICINA", label: "Oficinas" },
  { value: "OTROS", label: "Otros" },
] as const;

const FIELD_LABELS: FieldLabels = {
  identification_date: "Fecha de identificación",
  report_date: "Fecha de reporte",
  location_id: "Base donde se genera",
  identification_area: "Área de identificación",
  description: "Descripción del peligro",
  possible_consequences: "Posibles consecuencias",
  reporter_name: "Nombre",
  reporter_last_name: "Apellido",
  reporter_phone: "Teléfono",
  reporter_email: "Correo electrónico",
  image: "Imagen del reporte",
  document: "Documento adjunto",
  library_folder_paths: "Carpetas en biblioteca",
};

interface FormProps {
  onClose: () => void;
  initialData?: VoluntaryReport;
  isEditing?: boolean;
  requireCaptcha?: boolean;
}

const toInitialDateString = (value?: string | Date | null): string => {
  if (value) {
    const parsed = parseCalendarDate(value);
    const iso = toCalendarPayload(parsed);
    if (iso) return iso;
  }
  return toCalendarPayload(companyNow()) ?? "";
};

export function CreateGenVolReport({
  onClose,
  isEditing = false,
  initialData,
  requireCaptcha = false,
}: FormProps) {
  const { company } = useParams<{ company: string }>();
  const { isAuthenticated } = useAuth();
  const { createVoluntaryReport } = useCreateVoluntaryReport();
  const { updateVoluntaryReport } = useUpdateVoluntaryReport();
  const captcha = useTurnstileCaptcha(requireCaptcha);
  const { data: locations, isLoading: isLocationsLoading } =
    useGetLocationsByCompany(company);

  // Al editar un reporte con datos de quien reporta, deja de ser anónimo.
  const [isAnonymous, setIsAnonymous] = useResettingState(
    !(
      initialData &&
      isEditing &&
      (initialData.reporter_email ||
        initialData.reporter_name ||
        initialData.reporter_last_name ||
        initialData.reporter_phone)
    ),
    [initialData, isEditing],
  );

  const [consequenceInput, setConsequenceInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const todayIso = toCalendarPayload(companyNow()) ?? "";

  const formSchema = useMemo(
    () =>
      z.object({
        identification_date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
        report_date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
        location_id: z.string().min(1, "Seleccione una base."),
        identification_area: z
          .string()
          .min(1, "Seleccione el área de identificación."),
        description: z
          .string()
          .trim()
          .min(3, "La descripción debe tener al menos 3 caracteres.")
          .max(
            MAX_DESCRIPTION_LENGTH,
            `La descripción no debe exceder los ${MAX_DESCRIPTION_LENGTH} caracteres.`,
          ),
        possible_consequences: z
          .string()
          .trim()
          .min(3, "Agregue al menos una consecuencia válida.")
          .max(
            MAX_CONSEQUENCES_LENGTH,
            `Las consecuencias no deben exceder los ${MAX_CONSEQUENCES_LENGTH} caracteres en total.`,
          ),
        reporter_name: z
          .string()
          .trim()
          .max(40, "El nombre no debe exceder los 40 caracteres.")
          .optional()
          .or(z.literal("")),
        reporter_last_name: z
          .string()
          .trim()
          .max(40, "El apellido no debe exceder los 40 caracteres.")
          .optional()
          .or(z.literal("")),
        reporter_phone: phoneSchema().optional().or(z.literal("")),
        reporter_email: z
          .string()
          .trim()
          .email("Ingrese un correo electrónico válido.")
          .max(70, "El correo electrónico no debe exceder los 70 caracteres.")
          .optional()
          .or(z.literal("")),
        image: z
          .instanceof(File)
          .refine(
            (file) => file.size <= MAX_FILE_BYTES,
            "La imagen no debe superar los 10 MB.",
          )
          .refine(
            (file) =>
              ["image/jpeg", "image/png", "image/webp"].includes(file.type),
            "Solo se admiten imágenes JPG, PNG o WebP.",
          )
          .optional(),
        document: z
          .instanceof(File)
          .refine(
            (file) => file.size <= MAX_FILE_BYTES,
            "El documento no debe superar los 10 MB.",
          )
          .refine(
            (file) => file.type === "application/pdf",
            "Solo se permiten archivos PDF.",
          )
          .optional(),
        library_folder_paths: z.array(z.string()).optional().default([]),
      }),
    [],
  );

  type FormSchemaType = z.infer<typeof formSchema>;

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: initialData?.description ?? "",
      possible_consequences: initialData?.possible_consequences ?? "",
      location_id: initialData?.location?.id?.toString() ?? "",
      identification_area: initialData?.identification_area ?? "",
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

  const currentConsequencesStr = useWatch({
    control: form.control,
    name: "possible_consequences",
  });
  const descriptionValue = useWatch({
    control: form.control,
    name: "description",
  });
  const selectedDocument = useWatch({
    control: form.control,
    name: "document",
  });
  const selectedImage = useWatch({
    control: form.control,
    name: "image",
  });

  const imagePreviewUrl = useObjectUrl(selectedImage);
  const existingImageUrl =
    !imagePreviewUrl &&
    initialData?.image &&
    typeof initialData.image === "string"
      ? initialData.image.startsWith("data:image")
        ? initialData.image
        : `data:image/jpeg;base64,${initialData.image}`
      : null;
  const previewSrc = imagePreviewUrl ?? existingImageUrl;

  const consequencesList = useMemo(
    () =>
      currentConsequencesStr
        ? currentConsequencesStr
            .split("~")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
    [currentConsequencesStr],
  );

  const handleAddConsequence = () => {
    const trimmed = consequenceInput.trim().replace(/~/g, "-");
    if (!trimmed) return;

    const candidate = [...consequencesList, trimmed].join("~");
    if (candidate.length > MAX_CONSEQUENCES_LENGTH) {
      form.setError("possible_consequences", {
        type: "manual",
        message: `Las consecuencias no deben exceder los ${MAX_CONSEQUENCES_LENGTH} caracteres en total.`,
      });
      return;
    }

    form.setValue("possible_consequences", candidate, { shouldValidate: true });
    setConsequenceInput("");
  };

  const handleRemoveConsequence = (indexToRemove: number) => {
    const updated = consequencesList.filter((_, idx) => idx !== indexToRemove);
    form.setValue("possible_consequences", updated.join("~"), {
      shouldValidate: true,
    });
  };

  const onError = invalidFormHandler(FIELD_LABELS);

  const isBusy =
    createVoluntaryReport.isPending ||
    updateVoluntaryReport.isPending ||
    form.formState.isSubmitting;

  const onSubmit = async (data: FormSchemaType) => {
    const sanitizedData = {
      ...data,
      reporter_name: isAnonymous ? "" : (data.reporter_name ?? ""),
      reporter_last_name: isAnonymous ? "" : (data.reporter_last_name ?? ""),
      reporter_email: isAnonymous ? "" : (data.reporter_email ?? ""),
      reporter_phone: isAnonymous ? "" : (data.reporter_phone ?? ""),
    };

    try {
      if (initialData && isEditing) {
        await updateVoluntaryReport.mutateAsync({
          company,
          id: initialData.id.toString(),
          data: {
            ...sanitizedData,
            status: initialData.status,
          },
        });
      } else {
        const captchaToken = captcha.requireToken();
        if (captcha.enabled && !captchaToken) return;

        await createVoluntaryReport.mutateAsync({
          company,
          reportData: {
            ...sanitizedData,
            status: "EN_PROCESO",
            ...(captchaToken ? { captcha_token: captchaToken } : {}),
          },
        });
      }
    } catch (error) {
      if (captcha.enabled) captcha.reset();
      const fieldErrors = serverFieldErrors(error);
      if (fieldErrors) {
        applyServerFieldErrors(form.setError, fieldErrors, FIELD_LABELS);
      }
      return;
    }

    if (captcha.enabled) captcha.reset();
    const freshToday = toCalendarPayload(companyNow()) ?? "";
    form.reset({
      description: "",
      possible_consequences: "",
      location_id: "",
      identification_area: "",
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
    setIsAnonymous(true);
    setConsequenceInput("");
    if (!isEditing && (!isAuthenticated || requireCaptcha)) {
      setSubmitted(true);
    }
    onClose();
  };

  if (submitted) {
    return (
      <ReportSubmittedCard
        companySlug={company ?? ""}
        reportType="voluntario"
        onSubmitAnother={() => setSubmitted(false)}
      />
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onError)}
        className="flex w-full flex-col gap-5"
      >
        <div data-tour="voluntario-fechas">
          <PanelSection
            icon={CalendarDays}
            title="1. Tiempos del reporte"
            hint="Indique la fecha en que emite el reporte y cuándo identificó el peligro."
            action={<TagBadge tone="sky">H74-SMS-001</TagBadge>}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            </div>
          </PanelSection>
        </div>

        <div data-tour="voluntario-localizacion">
          <PanelSection
            icon={MapPin}
            title="2. Localización"
            hint="Indique la base y el área donde se identificó el peligro."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="location_id"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Base donde se genera *
                    </PanelFieldLabel>
                    {isLocationsLoading ? (
                      <div className="flex h-10 items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        Cargando bases...
                      </div>
                    ) : (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione una base" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locations?.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id.toString()}>
                              {locationShortLabel(loc)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="identification_area"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Área de identificación del peligro *
                    </PanelFieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClass}>
                          <SelectValue placeholder="Seleccione un área" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {IDENTIFICATION_AREAS.map((area) => (
                          <SelectItem key={area.value} value={area.value}>
                            {area.label}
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

        <div data-tour="voluntario-reportante">
          <PanelSection
            icon={UserRound}
            title="3. Información del reportante"
            hint="Puede enviar este reporte de forma anónima o incluir sus datos de contacto."
          >
            <div className="flex flex-col gap-4">
              <SwitchRow
                id="omac-voluntary-anonymous"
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

        <div data-tour="voluntario-detalle">
          <PanelSection
            icon={AlertTriangle}
            title="4. Detalles del peligro"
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
                          {(currentConsequencesStr ?? "").length} /{" "}
                          {MAX_CONSEQUENCES_LENGTH}
                        </span>
                      }
                    >
                      Consecuencias según su criterio *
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
                        {consequencesList.map((cons, index) => (
                          <TagBadge
                            key={`${cons}-${index}`}
                            tone="blue"
                            className="h-auto max-w-full py-1 whitespace-normal wrap-anywhere"
                          >
                            <span>{cons}</span>
                            <button
                              type="button"
                              aria-label={`Quitar consecuencia ${cons}`}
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

        <div data-tour="voluntario-archivos">
          <PanelSection
            icon={Paperclip}
            title="5. Evidencia adjunta"
            hint="Opcional. Adjunte una imagen o un documento PDF de respaldo."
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
                        <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-border/60 bg-muted/20">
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
                    <FormItem className="sm:col-span-2">
                      <PanelFieldLabel preventClick>
                        Carpetas en biblioteca
                      </PanelFieldLabel>
                      <FolderSelect
                        company={company}
                        value={field.value ?? []}
                        onChange={(paths) => field.onChange(paths)}
                      />
                      <p className="text-xs text-muted-foreground">
                        El documento también estará disponible en la biblioteca
                        dentro de estas carpetas.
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
              disabled={isBusy || (captcha.enabled && !captcha.token)}
              type="submit"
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
