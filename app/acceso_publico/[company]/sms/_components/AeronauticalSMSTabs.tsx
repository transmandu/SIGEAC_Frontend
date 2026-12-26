"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Images,
  Shield,
  Target,
  Users,
} from "lucide-react";

import { PolicyCard } from "@/components/cards/PolicyCard";
import { ImageGalleryDialog } from "@/components/dialogs/general/ImageGalleryDialog";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AeronauticalpolicyImages,
  emergencyPlansh74,
  policyCardsData,
  policyImagesOmac,
  smsConcepts,
} from "@/lib/constants/sms-data";
import { cn } from "@/lib/utils";
import AeronauticalStrategiesTab from "./AeronauticalStrategiesTab";
import { HangarActionPlanCard } from "./HangarActionPlanCard";
import { HangarActionPlanDialog } from "./HangarActionPlanDialog";
import { HangarActionTriggerButton } from "./HangarActionTriggerButton";
import {
  HangarSegmentedTabs,
  HangarSegmentedTabsContent,
  HangarSegmentedTabsList,
  HangarSegmentedTabsTrigger,
} from "./HangarSegmentedTabs";
import { PersonCard } from "./PersonCard";
import { PillarCard } from "./PillarCard";

interface SurveyNumbersShape {
  SMS_SURVEY?: string;
  SMS_QUIZ?: string;
}

interface SMSTabsProps {
  company: string;
  surveyNumbers?: SurveyNumbersShape;
  mode?: "authenticated" | "public";
}

const tabItems = [
  { value: "empresa", label: "Empresa y políticas", icon: Building2 },
  { value: "estrategias", label: "Estrategias", icon: Target },
  { value: "plan-respuesta", label: "Plan de respuesta", icon: AlertTriangle },
  { value: "galeria", label: "Galería", icon: BookOpen },
  { value: "personal-clave", label: "Personal clave", icon: Users },
];

export const AeronauticalSMSTabs = ({
  company,
  surveyNumbers,
  mode = "public",
}: SMSTabsProps) => {
  const router = useRouter();
  const [isConceptOpen, setIsConceptOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const storageBaseUrl = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;

  const voluntaryHref =
    mode === "authenticated"
      ? `/${company}/general/reporte/voluntario`
      : `/acceso_publico/${company}/sms/crear_reporte/voluntario`;

  const obligatoryHref =
    mode === "authenticated"
      ? `/${company}/general/reporte/obligatorio`
      : `/acceso_publico/${company}/sms/crear_reporte/obligatorio`;

  const responsibilities = [
    {
      image: `${storageBaseUrl}images/sms/risk_icon.png`,
      title: "Responsabilidades SMS Dueños de Proceso",
      items: [
        "Mitigar los riesgos identificados.",
        "Participar en simulacros y actividades SMS.",
        "Aplicar y divulgar las políticas de seguridad.",
        "Promover acciones preventivas en su área.",
      ],
    },
    {
      image: `${storageBaseUrl}images/sms/caution.png`,
      title: "Responsabilidades SMS Resto del Personal",
      items: [
        "Identificar peligros y reportarlos oportunamente.",
        "Participar en simulacros y actividades SMS.",
        "Conocer y cumplir las políticas vigentes.",
        "Mantener una actuación segura y colaborativa.",
      ],
    },
  ];

  const companyGallery = useMemo(
    () => [
      {
        src: `${storageBaseUrl}images/sms/sms_airplane_page.png`,
        alt: "Operaciones aeronáuticas y cultura de seguridad",
      },
      ...AeronauticalpolicyImages,
      {
        src: `${storageBaseUrl}images/sms/h74_sms_logo.png`,
        alt: "Identidad visual del portal SMS aeronáutico",
      },
      {
        src: `${storageBaseUrl}images/sms/LOGO.png`,
        alt: "Imagen institucional del sistema SMS",
      },
    ],
    [storageBaseUrl],
  );

  const corporatePillars = [
    {
      title: "Misión",
      image: `${storageBaseUrl}images/sms/mision_h74.png`,
    },
    {
      title: "Visión",
      image: `${storageBaseUrl}images/sms/vision_h74.png`,
    },
  ];

  const omacGroupSMS = [
    {
      title: "Comité de Seguridad Operacional",
      image: `${storageBaseUrl}images/sms/comite_sms.png`,
    },
    {
      title: "Grupo de Acción de Seguridad Operacional",
      image: `${storageBaseUrl}images/sms/grupo_de_seguridad.png`,
    },
  ];

  const reportActions = [
    {
      title: "Reporte voluntario",
      description:
        "Comunique situaciones, riesgos o hallazgos de forma preventiva.",
      icon: FileText,
      onClick: () => router.push(voluntaryHref),
      className:
        "border border-amber-500/25 bg-linear-to-br from-amber-400/[0.11] via-white to-white hover:border-amber-500/50 hover:shadow-sm dark:border-amber-400/25 dark:from-amber-400/[0.12] dark:via-slate-900/80 dark:to-slate-900/60 dark:hover:border-amber-400/50",
      iconClass:
        "bg-amber-400 text-slate-950 shadow-2xs dark:bg-amber-400 dark:text-slate-950",
    },
    {
      title: "Reporte obligatorio",
      description:
        "Registre eventos que requieren trazabilidad formal y seguimiento.",
      icon: Shield,
      onClick: () => router.push(obligatoryHref),
      className:
        "border border-slate-200 bg-white hover:border-amber-500/45 hover:bg-amber-400/[0.04] hover:shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-amber-400/45 dark:hover:bg-amber-400/[0.06]",
      iconClass:
        "bg-amber-400 text-slate-950 shadow-2xs dark:bg-amber-400 dark:text-slate-950",
    },
  ];

  const keyPersonnel = [
    {
      initials: "DE",
      role: "Ejecutivo responsable",
      description:
        "Coordina la respuesta integral, activa los protocolos y lidera la toma de decisiones durante eventos críticos.",
      image: `${storageBaseUrl}images/sms/ejecutivo_responsable.png`,
    },
    {
      initials: "SMS",
      role: "Gerente SMS",
      description:
        "Supervisa la cultura de reporte, el análisis de riesgos y la mejora continua de la seguridad operacional.",
      image: `${storageBaseUrl}images/sms/gerente_sms.png`,
    },
    {
      initials: "OPS",
      role: "Coordinadora SMS",
      description:
        "Asegura la ejecución segura de las operaciones y la alineación del personal con los estándares operacionales.",
      image: `${storageBaseUrl}images/sms/coordinadora_sms.png`,
    },
    {
      initials: "MNT",
      role: "Analista SMS",
      description:
        "Garantiza la condición aeronavegable, la prevención técnica y la trazabilidad de las acciones correctivas.",
      image: `${storageBaseUrl}images/sms/analista_sms.png`,
    },
  ];

  const currentGalleryImage = companyGallery[galleryIndex];

  const previousGalleryImage = () => {
    setGalleryIndex(
      (prev) => (prev - 1 + companyGallery.length) % companyGallery.length,
    );
  };

  const nextGalleryImage = () => {
    setGalleryIndex((prev) => (prev + 1) % companyGallery.length);
  };

  return (
    <HangarSegmentedTabs defaultValue="empresa" className="w-full">
      <HangarSegmentedTabsList>
        {tabItems.map((tab) => {
          const Icon = tab.icon;

          return (
            <HangarSegmentedTabsTrigger key={tab.value} value={tab.value}>
              <Icon className="size-4 shrink-0" />
              <span>{tab.label}</span>
            </HangarSegmentedTabsTrigger>
          );
        })}
      </HangarSegmentedTabsList>

      <HangarSegmentedTabsContent value="empresa" className="mt-6 space-y-6">
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
            <Card className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
              <CardContent className="space-y-6 p-5 sm:p-6 lg:p-8">
                <div className="space-y-3">
                  <TagBadge tone="amber">Cultura organizacional</TagBadge>

                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold tracking-tight sm:text-2xl lg:text-3xl">
                      Identidad corporativa y lineamientos del sistema
                    </h2>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                      Consulte la misión, la visión y los principios que orientan
                      la seguridad operacional en nuestra organización.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {corporatePillars.map((pillar) => (
                    <PillarCard
                      key={pillar.title}
                      title={pillar.title}
                      image={pillar.image}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
              <CardHeader className="space-y-1.5">
                <CardTitle className="text-xl">Reportes de seguridad</CardTitle>
                <p className="text-sm leading-6 text-muted-foreground">
                  Seleccione el tipo de reporte que desea registrar.
                </p>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
                {reportActions.map((action) => {
                  const Icon = action.icon;

                  return (
                    <button
                      key={action.title}
                      type="button"
                      onClick={action.onClick}
                      className={`group rounded-xl p-4 text-left transition-all ${action.className}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2">
                          <div
                            className={`flex size-10 items-center justify-center rounded-lg ${action.iconClass}`}
                          >
                            <Icon className="size-5" />
                          </div>
                          <p className="font-semibold text-foreground">
                            {action.title}
                          </p>
                          <p className="text-sm leading-6 text-muted-foreground">
                            {action.description}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 size-4 shrink-0 text-amber-600 transition-transform group-hover:translate-x-1 dark:text-amber-400" />
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
            <CardHeader className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <BookOpen className="size-5 text-amber-600 dark:text-amber-400" />
                Política de seguridad operacional
              </CardTitle>
              <p className="text-sm leading-6 text-muted-foreground">
                Principios rectores de una operación segura, justa y enfocada en
                la gestión de riesgos.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {policyCardsData.map((policy, index) => (
                  <PolicyCard
                    key={`${policy.description}-${index}`}
                    index={index}
                    icon={policy.icon}
                    description={policy.description}
                    className="h-full border border-border/60 bg-background/90 shadow-xs"
                    iconClassName="bg-amber-400/15 ring-1 ring-amber-500/25 dark:bg-amber-400/12 dark:ring-amber-400/25"
                    iconSvgClassName="text-amber-600 dark:text-amber-400"
                  />
                ))}
              </div>

              <div className="flex justify-center pt-1">
                <ImageGalleryDialog
                  images={policyImagesOmac}
                  trigger={
                    <HangarActionTriggerButton
                      type="button"
                      size="sm"
                      className="max-sm:h-10 max-sm:w-full"
                    >
                      <Images className="size-4" />
                      Ver políticas completas
                    </HangarActionTriggerButton>
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </HangarSegmentedTabsContent>

      <HangarSegmentedTabsContent value="galeria" className="mt-6 space-y-4">
        <Card className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
          <CardHeader className="space-y-1.5">
            <CardTitle className="flex items-center gap-2 text-xl">
              <BookOpen className="size-5 text-amber-600 dark:text-amber-400" />
              Galería institucional
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="overflow-hidden rounded-xl border border-border/60 bg-muted/20">
              <div className="relative h-64 sm:h-95 lg:h-115">
                <Image
                  src={currentGalleryImage.src}
                  alt={currentGalleryImage.alt}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-transparent to-transparent" />

                <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-4 text-white sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:p-5">
                  <div className="max-w-2xl space-y-1.5 sm:space-y-2">
                    <p className="text-xs tracking-widest text-slate-200 tabular-nums">
                      {galleryIndex + 1} / {companyGallery.length}
                    </p>
                    <p className="text-base font-semibold sm:text-2xl">
                      {currentGalleryImage.alt}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label="Imagen anterior"
                      className="size-10 rounded-lg bg-white/15 text-white hover:bg-white/25"
                      onClick={previousGalleryImage}
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label="Imagen siguiente"
                      className="size-10 rounded-lg bg-white/15 text-white hover:bg-white/25"
                      onClick={nextGalleryImage}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 sm:grid-cols-4 sm:gap-3 sm:p-3">
                {companyGallery.map((image, index) => (
                  <button
                    key={`${image.alt}-${index}`}
                    type="button"
                    onClick={() => setGalleryIndex(index)}
                    className={`relative h-14 overflow-hidden rounded-lg border sm:h-20 ${
                      index === galleryIndex
                        ? "border-amber-500 ring-2 ring-amber-500/40"
                        : "border-border/60 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={image.src}
                      alt={image.alt}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <ImageGalleryDialog
                images={companyGallery}
                trigger={
                  <HangarActionTriggerButton
                    type="button"
                    size="sm"
                    className="max-sm:h-10 max-sm:w-full"
                  >
                    <Images className="size-4" />
                    Ver galería completa
                  </HangarActionTriggerButton>
                }
              />
            </div>
          </CardContent>
        </Card>
      </HangarSegmentedTabsContent>

      <HangarSegmentedTabsContent
        value="personal-clave"
        className="mt-6 space-y-6"
      >
        <Card className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
          <CardHeader className="space-y-1.5">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Users className="size-5 text-amber-600 dark:text-amber-400" />
              Personal clave
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 xl:grid-cols-2">
            {keyPersonnel.map((person) => (
              <PersonCard
                key={person.role}
                role={person.role}
                image={person.image}
                description={person.description}
              />
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
          <CardHeader className="space-y-1.5">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Users className="size-5 text-amber-600 dark:text-amber-400" />
              Grupos
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 md:grid-cols-2">
            {omacGroupSMS.map((group) => (
              <PillarCard
                key={group.title}
                title={group.title}
                image={group.image}
              />
            ))}
          </CardContent>
        </Card>
      </HangarSegmentedTabsContent>

      <HangarSegmentedTabsContent
        value="estrategias"
        className="mt-6 space-y-4"
      >
        <AeronauticalStrategiesTab
          company={company}
          mode={mode}
          isConceptOpen={isConceptOpen}
          setIsConceptOpen={setIsConceptOpen}
          smsConcepts={smsConcepts}
          responsibilities={responsibilities}
          surveyNumbers={surveyNumbers}
        />
      </HangarSegmentedTabsContent>

      <HangarSegmentedTabsContent
        value="plan-respuesta"
        className="mt-6 space-y-4"
      >
        <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
          <CardHeader>
            <CardTitle className="text-base sm:text-xl">
              Plan de respuesta ante la emergencia de {company.toUpperCase()}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm sm:text-base">
            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {emergencyPlansh74.map((plan, index) => {
                const isFiveItems = emergencyPlansh74.length === 5;
                const isLastOddOnTablet =
                  emergencyPlansh74.length % 2 === 1 &&
                  index === emergencyPlansh74.length - 1;

                return (
                  <div
                    key={index}
                    className={cn(
                      "flex items-stretch sm:col-span-2 lg:col-span-2",
                      isFiveItems && index === 3 && "lg:col-start-2",
                      isLastOddOnTablet && "sm:col-start-2 lg:col-start-auto",
                    )}
                  >
                    <HangarActionPlanDialog
                      title={`${plan.cardData?.stepsTitle}`}
                      actionSteps={plan.actionSteps}
                    >
                      <HangarActionPlanCard
                        imageUrl={plan.cardData.imageUrl}
                        imageAlt={plan.cardData.imageAlt}
                        title={plan.cardData.title}
                        description={plan.cardData.description}
                        actionLink={plan.cardData.actionLink}
                      />
                    </HangarActionPlanDialog>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </HangarSegmentedTabsContent>
    </HangarSegmentedTabs>
  );
};
