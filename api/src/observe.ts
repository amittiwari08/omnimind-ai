import { createObserveModule } from '@nestjs/observe';

const { ObserveModule, ObserveInstrument } = createObserveModule();

const appKey = process.env.OBSERVE_APP_KEY;
const appSecret = process.env.OBSERVE_APP_SECRET;

// Telemetry is optional: without both keys nothing is loaded or sent.
const enabled = Boolean(appKey && appSecret);

export const observeImports = enabled
  ? [ObserveModule.forRoot({ appKey, appSecret, serviceId: 'api' })]
  : [];

export const observeInstrument = enabled ? ObserveInstrument : undefined;
