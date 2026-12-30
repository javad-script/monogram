export function success<T>(data: T) {
  return { success: true as const, data, error: null };
}

export function failure(code: string, message: string) {
  return { success: false as const, data: null, error: { code, message } };
}
