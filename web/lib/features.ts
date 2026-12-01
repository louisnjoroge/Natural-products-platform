// On/off switches. A feature can be fully built but hidden until it's switched on.
// In production these come from the feature_flags table (or an environment variable).
export const FEATURES = {
  /** Premium multi-maker basket. Built; hidden until the platform has earned trust. */
  getItForMe: process.env.NEXT_PUBLIC_FEATURE_GET_IT_FOR_ME === "true",
} as const;
