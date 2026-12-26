const DEVICE_LOCK_TTL_MS = 24 * 60 * 60 * 1000;

const submissionStorageKey = (company: string, token: string) =>
  `sigeac:onboarding-submitted:${company}:${token}`;

export const readDeviceSubmissionLock = (
  company: string,
  token: string,
  linkUpdatedAt?: string | null,
): boolean => {
  if (typeof window === "undefined" || !company || !token) return false;
  try {
    const raw = window.localStorage.getItem(
      submissionStorageKey(company, token),
    );
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      submittedAt?: number;
      linkUpdatedAt?: string | null;
    };
    if (
      !parsed.submittedAt ||
      Date.now() - parsed.submittedAt > DEVICE_LOCK_TTL_MS
    ) {
      window.localStorage.removeItem(submissionStorageKey(company, token));
      return false;
    }
    if (
      linkUpdatedAt &&
      parsed.linkUpdatedAt &&
      parsed.linkUpdatedAt !== linkUpdatedAt
    ) {
      window.localStorage.removeItem(submissionStorageKey(company, token));
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

export const writeDeviceSubmissionLock = (
  company: string,
  token: string,
  linkUpdatedAt?: string | null,
) => {
  if (typeof window === "undefined" || !company || !token) return;
  try {
    window.localStorage.setItem(
      submissionStorageKey(company, token),
      JSON.stringify({
        submittedAt: Date.now(),
        linkUpdatedAt: linkUpdatedAt ?? null,
      }),
    );
  } catch {
    // Modo privado o almacenamiento lleno: el backend mantiene la guardia por IP.
  }
};
