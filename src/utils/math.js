// ============================================================
// Utilitaires mathématiques
// ============================================================

/** Borne une valeur dans [min, max]. */
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/** Nombre aléatoire dans [min, max[. */
export const rand = (min, max) => min + Math.random() * (max - min);

/**
 * Mutation gaussienne approximée (somme de 2 uniformes -> distribution
 * triangulaire centrée). Si `bounds = [min, max]` est fourni, le résultat
 * est borné. Utilisé pour la dérive génétique des traits.
 */
export const mutate = (value, amount, bounds = null) => {
  const noise = ((Math.random() + Math.random()) - 1) * amount;
  const result = value + noise;
  return bounds ? clamp(result, bounds[0], bounds[1]) : result;
};
