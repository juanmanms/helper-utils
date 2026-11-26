export function validateDynamicQrInput(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const input = body as { label?: unknown; destination?: unknown };
  if (typeof input.label !== 'string' || typeof input.destination !== 'string') return null;

  const label = input.label.trim();
  const destinationInput = input.destination.trim();
  if (!label || label.length > 100 || !destinationInput || destinationInput.length > 2048) {
    return null;
  }

  try {
    const destination = new URL(destinationInput);
    if (
      (destination.protocol !== 'http:' && destination.protocol !== 'https:') ||
      destination.username ||
      destination.password
    ) {
      return null;
    }

    return { label, destination: destination.toString() };
  } catch {
    return null;
  }
}
