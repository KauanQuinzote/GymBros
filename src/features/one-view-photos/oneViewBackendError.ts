export function isOneViewBackendUnavailable(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  return ['PGRST202', 'PGRST205', '42P01', '42703'].some((code) => code === error.code);
}