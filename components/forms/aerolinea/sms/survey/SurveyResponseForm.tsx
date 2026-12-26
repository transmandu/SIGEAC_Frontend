"use client";

import { useCreateSurveyAnswers } from "@/actions/sms/survey/actions";
import {
  QuizResults,
  QuizResultsDialog,
} from "@/components/dialogs/aerolinea/sms/QuizResultDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useGetSurveyByNumber } from "@/hooks/sms/survey/useGetSurveyByNumber";
import { zodResolver } from "@/lib/zod-resolver";
import { z } from "zod";
import { Loader2, CheckCircle2, AlertCircle, Check } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { QuestionItem } from "./QuestionItem";
import { createSurveyValidator } from "@/components/forms/validators/sms/createSurveyValidator";
import { useEmailValidation } from "@/hooks/sms/survey/useEmailValidation";
import { useGetEmailCompletedSurvey } from "@/hooks/sms/survey/useGetEmailCompletedSurvey";
import { Card, CardContent } from "@/components/ui/card";
import { TagBadge } from "@/components/misc/TagBadge";
import { EmptyState } from "@/components/misc/EmptyState";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { useTurnstileCaptcha } from "@/hooks/security/useTurnstileCaptcha";

type SurveyResponseType = {
  survey_number: string;
  email?: string;
  responses: {
    question_id: number;
    answer: {
      text?: string;
      option_ids?: number[];
    };
  }[];
};

export default function SurveyResponseForm({
  requireCaptcha = true,
}: {
  requireCaptcha?: boolean;
}) {
  const params = useParams();
  const company = params.company as string;
  const surveyNumber = params.survey_number as string;
  const { createSurveyAnswers } = useCreateSurveyAnswers();
  const { user, loading: authLoading } = useAuth();
  const captcha = useTurnstileCaptcha(requireCaptcha);

  const {
    data: survey,
    isLoading,
    error,
  } = useGetSurveyByNumber({
    survey_number: surveyNumber,
    company,
  });

  const emailValidation = useEmailValidation(
    survey?.id?.toString() || "",
    company,
  );

  // Reutilizamos useGetEmailCompletedSurvey pasando el username como identificador
  // El backend busca en columnas email OR user_id, por lo que funciona para ambos casos
  const { data: authUserHasCompleted, isLoading: authCheckLoading } =
    useGetEmailCompletedSurvey({
      id: survey?.id?.toString() || "",
      email: user?.username || "",
      company,
    });

  const hasCompleted = user
    ? !!authUserHasCompleted
    : emailValidation.hasCompleted;
  const isCheckLoading = user ? authCheckLoading : emailValidation.isLoading;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [quizResults, setQuizResults] = useState<QuizResults | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const surveyResponseSchema: z.ZodType<SurveyResponseType> = survey
    ? createSurveyValidator(survey, user, emailValidation)
    : z.object({
        survey_number: z.string(),
        email: user
          ? z.string().optional()
          : z
              .string()
              .email("Correo electrónico inválido")
              .min(1, "El correo electrónico es obligatorio"),
        responses: z.array(
          z.object({
            question_id: z.number(),
            answer: z.object({
              text: z.string().optional(),
              option_ids: z.array(z.number()).optional(),
            }),
          }),
        ),
      });

  const form = useForm<SurveyResponseType>({
    resolver: zodResolver(surveyResponseSchema),
    defaultValues: {
      survey_number: surveyNumber,
      email: "",
      responses: [],
    },
    mode: "onChange",
  });

  const watchedEmail = useWatch({ control: form.control, name: "email" });
  const { setEmail } = emailValidation;

  // El hook debouncea el correo antes de consultar si ya respondió, así que
  // acá solo se le pasa lo que se va escribiendo.
  useEffect(() => {
    if (watchedEmail) {
      setEmail(watchedEmail);
    }
  }, [watchedEmail, setEmail]);

  useEffect(() => {
    if (survey?.questions && !isSubmitted) {
      const responses = survey.questions.map((question: any) => ({
        question_id: question.id,
        answer: question.type === "OPEN" ? { text: "" } : { option_ids: [] },
      }));

      form.reset({
        survey_number: surveyNumber,
        email: "",
        responses,
      });
    }
  }, [survey, surveyNumber, form, isSubmitted]);

  const onSubmit = async (data: SurveyResponseType) => {
    const captchaToken = captcha.requireToken();
    if (captcha.enabled && !captchaToken) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formattedData = {
        company: company,
        answers: {
          survey_number: data.survey_number,
          // Solo incluir email si el usuario NO está autenticado
          ...(user ? {} : { email: data.email }),
          responses: data.responses,
          ...(captchaToken ? { captcha_token: captchaToken } : {}),
        },
      };

      const response = await createSurveyAnswers.mutateAsync(formattedData);

      if (response.survey_type === "QUIZ" && response.quiz_results) {
        setQuizResults(response.quiz_results);
        setShowResults(true);
        setIsSubmitted(true);
      } else {
        setIsSubmitted(true);
      }
    } catch (error: any) {
      if (captcha.enabled) captcha.reset();
      setSubmitError(
        error.response?.data?.errors?.captcha_token?.[0] ||
          error.response?.data?.message ||
          error.message ||
          "Error al enviar las respuestas. Intente nuevamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (error || !survey) {
    return <ErrorState />;
  }

  if (isSubmitted) {
    return (
      <SuccessState
        surveyType={survey.type}
        quizResults={quizResults}
        showResults={showResults}
        onShowResultsChange={setShowResults}
        isAuthenticated={!!user}
      />
    );
  }

  // El campo email solo se muestra cuando: auth ya cargó Y el usuario NO está autenticado
  const showEmailField = !authLoading && !user;

  return (
    <div className="w-full max-w-4xl lg:max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
      <SurveyHeader survey={survey} />

      {user && hasCompleted && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            Ya respondió esta encuesta con su cuenta. No es posible enviar una
            nueva respuesta.
          </p>
        </div>
      )}

      {submitError && <ValidationError message={submitError} />}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Campo de email con validación en tiempo real */}
          {showEmailField && (
            <EmailField form={form} emailValidation={emailValidation} />
          )}

          {/* Preguntas del survey */}
          {survey.questions.map((question: any, index: number) => (
            <QuestionItem
              key={question.id}
              question={question}
              index={index}
              form={form}
            />
          ))}

          {captcha.enabled && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60">
              <div className="space-y-2">
                <TurnstileWidget
                  key={captcha.resetKey}
                  onVerify={captcha.onVerify}
                  onExpire={captcha.onExpire}
                  onError={captcha.onError}
                />
                {captcha.error && (
                  <p
                    role="alert"
                    className="text-center text-sm text-destructive"
                  >
                    {captcha.error}
                  </p>
                )}
              </div>
            </div>
          )}

          <SubmitButton
            isSubmitting={isSubmitting}
            isValid={form.formState.isValid}
            hasCompleted={hasCompleted}
            isCheckLoading={isCheckLoading}
            isCaptchaBlocked={captcha.enabled && !captcha.token}
          />
        </form>
      </Form>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex justify-center items-center min-h-100">
      <div className="flex flex-col items-center text-center space-y-4">
        <h2 className="font-light sm:font-light text-xl">
          Cargando encuesta...
        </h2>
        <Loader2 className="h-12 w-12 sm:h-20 sm:w-20 animate-spin" />
      </div>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex min-h-75 items-center justify-center p-4">
      <EmptyState
        tone="error"
        icon={AlertCircle}
        title="No se pudo cargar la encuesta"
        description="Verifique el enlace e intente nuevamente."
      />
    </div>
  );
}

function SuccessState({
  surveyType,
  quizResults,
  showResults,
  onShowResultsChange,
  isAuthenticated,
}: {
  surveyType: string;
  quizResults: QuizResults | null;
  showResults: boolean;
  onShowResultsChange: (open: boolean) => void;
  isAuthenticated: boolean;
}) {
  if (surveyType !== "QUIZ") {
    return (
      <div className="max-w-2xl mx-auto p-6 text-center">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/80 p-6 dark:border-emerald-400/30 dark:bg-emerald-950/30">
          <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mb-2 text-xl font-bold text-emerald-800 dark:text-emerald-200">
            ¡Encuesta completada!
          </h2>
          <p className="text-emerald-700 dark:text-emerald-300">
            Gracias por participar en nuestra encuesta.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl lg:max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
      {quizResults && (
        <QuizResultsDialog
          results={quizResults}
          open={showResults}
          onOpenChange={onShowResultsChange}
        />
      )}

      <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/80 p-6 text-center dark:border-emerald-400/30 dark:bg-emerald-950/30">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-600 dark:text-emerald-400" />
        <h2 className="mb-2 text-xl font-bold text-emerald-800 dark:text-emerald-200">
          ¡Trivia completada!
        </h2>
        <p className="mb-4 text-emerald-700 dark:text-emerald-300">
          Revise sus resultados.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            onClick={() => onShowResultsChange(true)}
            variant="default"
            className="w-full sm:w-auto bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            Ver resultados
          </Button>

          {!isAuthenticated && (
            <Button variant="outline" className="w-full sm:w-auto" asChild>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SurveyHeader({ survey }: { survey: any }) {
  return (
    <div className="text-center space-y-3">
      <h1 className="text-2xl font-bold">{survey.title}</h1>
      <div className="flex items-center justify-center gap-2 text-sm sm:text-base">
        <span className="tabular-nums text-muted-foreground">
          {survey.survey_number}
        </span>
        <span className="text-muted-foreground">•</span>
        <TagBadge tone={survey.type === "QUIZ" ? "rose" : "emerald"}>
          {survey.type === "QUIZ" ? "Trivia" : "Encuesta"}
        </TagBadge>
      </div>
    </div>
  );
}

function ValidationError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 dark:border-red-400/35 dark:bg-red-500/15"
    >
      <p className="text-sm text-red-700 dark:text-red-300">{message}</p>
    </div>
  );
}

function EmailField({
  form,
  emailValidation,
}: {
  form: any;
  emailValidation: any;
}) {
  const { hasCompleted, isLoading } = emailValidation;

  return (
    <Card className="rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
      <CardContent className="pt-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium">
                Correo electrónico <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="correo@ejemplo.com"
                    {...field}
                    className={cn(fieldClass, "mt-1 pr-10")}
                  />
                  <div className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2">
                    {isLoading && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500 dark:text-blue-400" />
                    )}
                    {!isLoading && hasCompleted && (
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    )}
                    {!isLoading &&
                      !hasCompleted &&
                      field.value &&
                      field.value.includes("@") && (
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                  </div>
                </div>
              </FormControl>
              <FormMessage />
              {!isLoading && hasCompleted && (
                <p className="mt-1 text-sm text-destructive">
                  Este correo electrónico ya ha respondido esta encuesta
                </p>
              )}
              {!isLoading &&
                !hasCompleted &&
                field.value &&
                field.value.includes("@") && (
                  <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400">
                    Correo electrónico válido y disponible
                  </p>
                )}
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}

function SubmitButton({
  isSubmitting,
  isValid,
  hasCompleted,
  isCheckLoading,
  isCaptchaBlocked,
}: {
  isSubmitting: boolean;
  isValid: boolean;
  hasCompleted: boolean;
  isCheckLoading: boolean;
  isCaptchaBlocked: boolean;
}) {
  const isDisabled =
    isSubmitting ||
    !isValid ||
    hasCompleted ||
    isCheckLoading ||
    isCaptchaBlocked;

  return (
    <div className="flex justify-center pt-4">
      <Button
        type="submit"
        size="lg"
        disabled={isDisabled}
        className="w-full sm:w-auto sm:min-w-40"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Enviando...
          </>
        ) : (
          "Enviar respuestas"
        )}
      </Button>
    </div>
  );
}
