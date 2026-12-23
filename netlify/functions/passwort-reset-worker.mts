import { resetAnfrageVerarbeiten } from '../../src/lib/server/passwort-reset-warteschlange';

export const config = { schedule: '* * * * *' };

export default async function () {
  // Bound each invocation; the next scheduled run handles remaining requests.
  const ende = Date.now() + 15_000;
  for (let i = 0; i < 20 && Date.now() < ende; i++) {
    try {
      if (!await resetAnfrageVerarbeiten()) break;
    } catch {
      // Do not log account data, tokens or provider error details.
      break;
    }
  }
  return new Response(null, { status: 204 });
}
