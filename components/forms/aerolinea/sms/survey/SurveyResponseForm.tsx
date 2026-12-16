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
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { QuestionItem } from "./QuestionItem";
import { createSurveyValidator } from "@/components/forms/validators/sms/createSurveyValidator";
import { useEmailValidation } from "@/hooks/sms/survey/useEmailValidation";
import { useGetEmailCompletedSurvey } from "@/hooks/sms/survey/useGetEmailCompletedSurvey";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export default function SurveyResponseForm() {
  const params = useParams();
  const company = params.company as string;
  const surveyNumber = params.survey_number as string;
  const { createSurveyAnswers } = useCreateSurveyAnswers();
  const { user, loading: authLoading } = useAuth();
  const captcha = useTurnstileCaptcha(true);
  const router = useRouter();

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
              .email("Email inválido")
              .min(1, "El email es obligatorio"),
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
          "Error al enviar las respuestas. Intenta nuevamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewAttempt = () => {
    router.refresh();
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
        onNewAttempt={handleNewAttempt}
      />
    );
  }

  const requiredQuestions = survey.questions.filter((q: any) => q.is_required);
  const requiredCount = requiredQuestions.length;
  // El campo email solo se muestra cuando: auth ya cargó Y el usuario NO está autenticado
  const showEmailField = !authLoading && !user;

  return (
    <div className="w-full max-w-4xl lg:max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
      <SurveyHeader
        survey={survey}
        requiredCount={requiredCount}
        showEmailField={showEmailField}
      />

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
                  className="text-sm text-destructive text-center"
                >
                  {captcha.error}
                </p>
              )}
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
    <div className="flex justify-center items-center min-h-75">
      <div className="text-center">
        <p className="text-red-600">No se pudo cargar la encuesta</p>
        <p className="text-gray-600 text-sm mt-1">
          Verifica el enlace e intenta nuevamente
        </p>
      </div>
    </div>
  );
}

function SuccessState({
  surveyType,
  quizResults,
  showResults,
  onShowResultsChange,
  onNewAttempt,
}: any) {
  if (surveyType !== "QUIZ") {
    return (
      <div className="max-w-2xl mx-auto p-6 text-center">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-green-800 mb-2">
            ¡Encuesta Completada!
          </h2>
          <p className="text-green-700">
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

      <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
        <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-green-800 mb-2">
          ¡Quiz Completado!
        </h2>
        <p className="text-green-700 mb-4">Revisa tus resultados.</p>
        <div className="flex gap-4 sm:flex-col items-center justify-center">
          <Button
            onClick={() => onShowResultsChange(true)}
            variant="default"
            className="bg-green-600 text-white hover:bg-green-700"
          >
            Ver Resultados
          </Button>

          <Link
            href={`${process.env.NEXT_PUBLIC_URL}login}`}
            className="w-full sm:w-auto"
          >
            <Button
              variant="outline"
              className="w-full border-gray-400 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              Iniciar Sesión
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function SurveyHeader({ survey, requiredCount, showEmailField }: any) {
  return (
    <div className="text-center space-y-3">
      <h1 className="text-2xl font-bold">{survey.title}</h1>
      <div className="text-sm sm:text-base">
        <span>{survey.survey_number}</span>
        <span className="mx-2">•</span>
        <Badge
          variant={survey.type === "QUIZ" ? "default" : "secondary"}
          className={
            survey.type === "QUIZ"
              ? "bg-red-500 text-white"
              : "bg-green-500 text-white"
          }
        >
          {survey.type === "QUIZ" ? "TRIVIA" : "ENCUESTA"}
        </Badge>
      </div>
    </div>
  );
}

function ValidationError({ message }: { message: string }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <p className="text-red-800 text-sm">{message}</p>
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
    <Card>
      <CardContent className="pt-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium">
                Correo Electrónico <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="example@email.com"
                    {...field}
                    className="mt-1 pr-10"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {isLoading && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                    )}
                    {!isLoading && hasCompleted && (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                    {!isLoading &&
                      !hasCompleted &&
                      field.value &&
                      field.value.includes("@") && (
                        <Check className="h-4 w-4 text-green-500" />
                      )}
                  </div>
                </div>
              </FormControl>
              <FormMessage />
              {!isLoading && hasCompleted && (
                <p className="text-red-600 text-sm mt-1">
                  Este email ya ha respondido esta encuesta
                </p>
              )}
              {!isLoading &&
                !hasCompleted &&
                field.value &&
                field.value.includes("@") && (
                  <p className="text-green-600 text-sm mt-1">
                    Email válido y disponible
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
        className="min-w-40"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Enviando...
          </>
        ) : (
          "Enviar Respuestas"
        )}
      </Button>
    </div>
  );
}
