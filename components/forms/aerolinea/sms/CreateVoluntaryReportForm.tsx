"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@/lib/zod-resolver";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import {
  useCreateVoluntaryReport,
  useUpdateVoluntaryReport,
} from "@/actions/sms/reporte_voluntario/actions";
import { useGetNextReportNumber } from "@/hooks/sms/reporte_voluntario/useGetNextReportNumber";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { VoluntaryReport } from "@/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Loader2, Plus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { useCompanyStore } from "@/stores/CompanyStore";
import FolderSelect from "@/components/library/FolderSelect";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { phoneSchema } from "@/lib/phone";
import { useResettingState } from "@/hooks/useResettingState";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";

interface FormProps {
  onClose: () => void;
  initialData?: VoluntaryReport;
  isEditing?: boolean;
}

export function CreateVoluntaryReportForm({
  onClose,
  isEditing,
  initialData,
}: FormProps) {
  const { selectedCompany } = useCompanyStore();
  const { createVoluntaryReport } = useCreateVoluntaryReport();
  const { updateVoluntaryReport } = useUpdateVoluntaryReport();
  // Al editar, parten de lo que ya trae el reporte.
  const [isAnonymous, setIsAnonymous] = useResettingState(
    !(
      initialData &&
      isEditing &&
      initialData.reporter_email &&
      initialData.reporter_name &&
      initialData.reporter_last_name &&
      initialData.reporter_phone
    ),
    [initialData, isEditing],
  );
  const router = useRouter();
  const [consequences, setConsequences] = useResettingState<string[]>(
    () =>
      initialData && isEditing && initialData.possible_consequences
        ? initialData.possible_consequences
            .split(",")
            .filter((item) => item.trim() !== "")
        : [],
    [initialData, isEditing],
  );
  const [newConsequence, setNewConsequence] = useState("");

  const { user } = useAuth();

  const userRoles = user?.roles?.map((role) => role.name) || [];

  const shouldEnableField = userRoles.some((role) =>
    ["SUPERUSER", "ANALISTA_SMS", "JEFE_SMS"].includes(role),
  );

  const { data: nextNumberData, isLoading: isLoadingNextNumber } =
    useGetNextReportNumber(
      selectedCompany?.slug || null,
      !isEditing && shouldEnableField,
    );

  const FormSchema = z.object({
    identification_date: z
      .date()
      .refine((val) => !isNaN(val.getTime()), { message: "Invalid Date" }),
    report_date: z
      .date()
      .refine((val) => !isNaN(val.getTime()), { message: "Invalid Date" }),

    report_number: shouldEnableField
      ? z
          .string()
          .min(1, "El número de reporte es obligatorio")
          .refine((val) => !isNaN(Number(val)), {
            message: "El valor debe ser un número",
          })
      : z
          .string()
          .refine((val) => val === "" || !isNaN(Number(val)), {
            message: "El valor debe ser un número o estar vacío",
          })
          .optional(),

    danger_location: z
      .string()
      .min(1, "La base de localización es obligatoria"),
    danger_area: z.string().min(1, "El área de identificación es obligatoria"),
    airport_location: z
      .string()
      .min(1, "El lugar de identificación es obligatorio"),
    description: z
      .string()
      .min(3, {
        message: "La descripción debe tener al menos 3 caracteres",
      })
      .max(900, {
        message: "La descripción no debe exceder los 900 caracteres",
      }),
    possible_consequences: z
      .string()
      .min(3, {
        message: "Las consecuencias deben tener al menos 3 caracteres",
      })
      .max(255, {
        message: "Las consecuencias no debe exceder los 255 caracteres",
      }),

    reporter_name: z
      .string()
      .min(3, {
        message: "El nombre de quien reporta debe tener al menos 3 letras.",
      })
      .max(40)
      .optional(),
    reporter_last_name: z
      .string()
      .min(3, {
        message: "El Apellido de quien reporta debe tener al menos 3 letras.",
      })
      .max(40)
      .optional(),
    reporter_phone: phoneSchema().optional(),

    reporter_email: z
      .string()
      .min(10, {
        message: "El correo electrónico debe tener al menos 10 caracteres",
      })
      .email({ message: "Formato de correo electrónico inválido" })
      .optional(),
    image: z
      .instanceof(File)
      .refine((file) => file.size <= 10 * 1024 * 1024, "Max 10MB")
      .refine(
        (file) => ["image/jpeg", "image/png"].includes(file.type),
        "Solo JPEG/PNG",
      )
      .optional(),

    document: z
      .instanceof(File)
      .refine((file) => file.size <= 10 * 1024 * 1024, "Máximo 10MB")
      .refine(
        (file) => file.type === "application/pdf",
        "Solo se permiten archivos PDF",
      )
      .optional(),

    library_folder_paths: z.array(z.string()).optional().default([]),
  });

  type FormSchemaType = z.infer<typeof FormSchema>;

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      report_number: initialData?.report_number || "",
      danger_area: initialData?.danger_area || "",
      danger_location: initialData?.danger_location || "",
      description: initialData?.description || "",
      possible_consequences: initialData?.possible_consequences || "",
      airport_location: initialData?.airport_location || "",

      identification_date: initialData?.identification_date
        ? parseCalendarDate(initialData.identification_date)
        : companyNow(),

      report_date: initialData?.report_date
        ? parseCalendarDate(initialData.report_date)
        : companyNow(),

      ...(initialData?.reporter_name && {
        reporter_name: initialData.reporter_name,
      }),
      ...(initialData?.reporter_last_name && {
        reporter_last_name: initialData.reporter_last_name,
      }),
      ...(initialData?.reporter_email && {
        reporter_email: initialData.reporter_email,
      }),
      ...(initialData?.reporter_phone && {
        reporter_phone: initialData.reporter_phone,
      }),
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
  const imagePreviewUrl = useObjectUrl(
    selectedImage instanceof File ? selectedImage : null,
  );

  useEffect(() => {
    if (initialData && isEditing) {
      if (initialData.report_number) {
        form.setValue("report_number", initialData.report_number);
      }
    } else if (!isEditing && shouldEnableField && nextNumberData?.next_number) {
      form.setValue("report_number", String(nextNumberData.next_number));
    }
  }, [initialData, isEditing, shouldEnableField, nextNumberData, form]); // Only run when these values change

  const addConsequence = () => {
    if (newConsequence.trim() !== "") {
      const updatedConsequences = [...consequences, newConsequence.trim()];
      setConsequences(updatedConsequences);
      setNewConsequence("");
      form.setValue("possible_consequences", updatedConsequences.join(","), {
        shouldValidate: true,
      });
    }
  };

  const removeConsequence = (index: number) => {
    const updatedConsequences = consequences.filter((_, i) => i !== index);
    setConsequences(updatedConsequences);

    form.setValue("possible_consequences", updatedConsequences.join(","), {
      shouldValidate: true,
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addConsequence();
    }
  };

  const isSubmitting =
    createVoluntaryReport.isPending || updateVoluntaryReport.isPending;

  const onSubmit = async (data: FormSchemaType) => {
    if (isAnonymous) {
      data.reporter_name = "";
      data.reporter_last_name = "";
      data.reporter_email = "";
      data.reporter_phone = "";
    }

    const identificationDate = toCalendarPayload(data.identification_date)!;
    const reportDate = toCalendarPayload(data.report_date)!;

    if (initialData && isEditing) {
      const value = {
        company: selectedCompany!.slug,
        id: initialData.id.toString(),
        data: {
          ...data,
          identification_date: identificationDate,
          report_date: reportDate,
          status: initialData.status,
          danger_identification_id: initialData?.danger_identification_id,
        },
      };
      try {
        await updateVoluntaryReport.mutateAsync(value);
      } catch (error) {
        console.error("Error al actualizar el reporte:", error);
        return;
      }
    } else {
      const value = {
        company: selectedCompany!.slug,
        reportData: {
          ...data,
          identification_date: identificationDate,
          report_date: reportDate,
          status: shouldEnableField ? "ABIERTO" : "PROCESO",
        },
      };
      try {
        const response = await createVoluntaryReport.mutateAsync(value);
        if (shouldEnableField) {
          router.push(
            `/${selectedCompany?.slug}/sms/reportes/reportes_voluntarios/${response.voluntary_report_id}`,
          );
        } else {
          router.push(`/${selectedCompany?.slug}/dashboard`);
        }
      } catch (error) {
        console.error("Error al crear el reporte:", error);
        return;
      }
    }
    onClose();
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="w-full max-w-4xl mx-auto p-6 space-y-6"
      >
        <FormLabel className="text-2xl font-bold text-center w-full block">
          Reporte Voluntario de Peligro
        </FormLabel>

        <div className="space-y-6">
          {shouldEnableField && (
            <FormField
              control={form.control}
              name="report_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Código del Reporte Voluntario</FormLabel>
                  <FormControl>
                    <div className="relative flex items-center text-muted-foreground">
                      <span className="absolute left-2 select-none">RPV-</span>
                      <Input
                        {...field}
                        placeholder={isLoadingNextNumber ? "Cargando..." : ""}
                        readOnly={true}
                        tabIndex={-1}
                        className="bg-muted cursor-not-allowed pl-12 font-bold"
                      />
                      {isLoadingNextNumber && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
          )}

          {/* Sección de Fechas */}
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            data-tour="voluntario-fechas"
          >
            <FormField
              control={form.control}
              name="identification_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha de Identificación</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP", { locale: es })
                          ) : (
                            <span>Seleccione una fecha</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        autoFocus
                        startMonth={new Date(2000, 0)}
                        endMonth={new Date(companyNow().getFullYear(), 11)}
                        captionLayout="dropdown"
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="report_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha de Reporte</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP", { locale: es })
                          ) : (
                            <span>Seleccione una fecha</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        autoFocus
                        startMonth={new Date(2000, 0)}
                        endMonth={new Date(companyNow().getFullYear(), 11)}
                        captionLayout="dropdown"
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Sección de Localización */}
          <div data-tour="voluntario-localizacion">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="danger_location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base de Localización</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar localización" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="PZO">Puerto Ordaz</SelectItem>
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
                    <FormLabel>Área de Identificación</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar área" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="OPERACIONES">OPERACIONES</SelectItem>
                        <SelectItem value="MANTENIMIENTO">
                          MANTENIMIENTO
                        </SelectItem>
                        <SelectItem value="ADMINISTRACION_RRHH">
                          ADMINISTRACION Y RRHH
                        </SelectItem>
                        <SelectItem value="CONTROL_CALIDAD">
                          CONTROL DE CALIDAD
                        </SelectItem>
                        <SelectItem value="IT">
                          TECNOLOGIA E INFORMACION
                        </SelectItem>
                        <SelectItem value="AVSEC">AVSEC</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="airport_location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lugar de Identificación</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="CALLE_RODAJE">
                        CALLE DE RODAJE
                      </SelectItem>
                      <SelectItem value="HANGAR13B">HANGAR13B</SelectItem>
                      <SelectItem value="HANGAR17/18C">
                        HANGAR17/18 C
                      </SelectItem>
                      <SelectItem value="AEROPUERTO_CANAIMA">
                        AEROPUERTO CANAIMA
                      </SelectItem>
                      <SelectItem value="PLATAFORMA">PLATAFORMA</SelectItem>
                      <SelectItem value="PISTA_ATERRIZAJE">
                        PISTA DE ATERRIZAJE
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Sección de Descripción y Consecuencias */}
          <div data-tour="voluntario-detalle">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción de peligro</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Breve descripción del peligro"
                      {...field}
                      className="min-h-25"
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="possible_consequences"
              render={() => (
                <FormItem>
                  <FormLabel>Consecuencias según su criterio</FormLabel>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Escriba una consecuencia"
                        value={newConsequence}
                        onChange={(e) => setNewConsequence(e.target.value)}
                        onKeyPress={handleKeyPress}
                      />
                      <Button
                        type="button"
                        onClick={addConsequence}
                        size="icon"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {consequences.map((consequence, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-1 p-2 border rounded-md bg-muted/20 text-sm"
                        >
                          <span>{consequence}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeConsequence(index)}
                            className="h-6 w-6"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div data-tour="voluntario-reportante">
          {/* Sección de Información del Reportero */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="anonymous-report"
                checked={isAnonymous}
                onCheckedChange={(checked) => {
                  if (typeof checked === "boolean") {
                    setIsAnonymous(checked);
                  }
                }}
              />
              <Label htmlFor="anonymous-report" className="text-sm">
                Reporte anónimo
              </Label>
            </div>

            {!isAnonymous && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="reporter_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Nombre de quien reporta"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="reporter_last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apellido</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Apellido de quien reporta"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="reporter_email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Correo electrónico</FormLabel>
                      <FormControl>
                        <Input placeholder="ejemplo@gmail.com" {...field} />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="reporter_phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <PhoneInput
                          name={field.name}
                          ref={field.ref}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </div>
            )}
          </div>
        </div>

        {/* Sección de Carga de Archivos */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          data-tour="voluntario-archivos"
        >
          <FormField
            control={form.control}
            name="image"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Imagen del Reporte</FormLabel>
                <div className="flex flex-col gap-4">
                  {/* Vista previa de imagen — solo si hay una fuente válida */}
                  {(imagePreviewUrl || initialData?.imageUrl) && (
                    <div className="relative w-24 h-24 border rounded-md overflow-hidden">
                      <Image
                        src={imagePreviewUrl || initialData?.imageUrl || ""}
                        alt="Preview"
                        fill
                        className="object-contain"
                      />
                    </div>
                  )}
                  <FormControl>
                    <Input
                      type="file"
                      accept="image/jpeg, image/png, image/jpg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) field.onChange(file);
                      }}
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
                <FormLabel>Documento PDF</FormLabel>
                <div className="flex items-center gap-4">
                  {field.value && (
                    <div>
                      <p className="text-sm text-gray-500">
                        Archivo seleccionado:
                      </p>
                      <p className="font-semibold text-sm">
                        {field.value.name}
                      </p>
                    </div>
                  )}
                  <FormControl>
                    <Input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => field.onChange(e.target.files?.[0])}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {selectedDocument && (
          <FormField
            control={form.control}
            name="library_folder_paths"
            render={({ field }) => (
              <FormItem data-tour="voluntario-carpeta">
                <FormLabel>Carpetas en Librería</FormLabel>
                <FolderSelect
                  company={selectedCompany?.slug}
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

        <div className="flex justify-center items-center gap-x-4">
          <Separator className="flex-1" />
          <p className="text-muted-foreground">SIGEAC</p>
          <Separator className="flex-1" />
        </div>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full"
          data-tour="voluntario-submit"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            "Enviar Reporte"
          )}
        </Button>
      </form>
    </Form>
  );
}
