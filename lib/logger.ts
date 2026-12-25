export function logError(event: string, error: unknown, context: Record<string, string | number | boolean | null> = {}) {
  const detail = error instanceof Error
    ? { name: error.name, message: error.message }
    : { message: String(error) };

  console.error(JSON.stringify({
    level: 'error',
    event,
    timestamp: new Date().toISOString(),
    ...context,
    error: detail,
  }));
}
