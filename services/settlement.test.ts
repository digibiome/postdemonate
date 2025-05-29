import { simulate } from './settlement';

simulate()
  .catch((error) => console.log('settlement test error:', error))
  .finally(() => console.log('settlement simulated'));
