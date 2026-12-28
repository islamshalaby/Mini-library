import { TerminusModule } from '@nestjs/terminus';

/**
 * Named Terminus registration, so `imports` arrays hold only names (TD-048).
 * Its logger is off: the error filter already logs each 503 once.
 */
export const terminusRegistration = TerminusModule.forRoot({ logger: false });
