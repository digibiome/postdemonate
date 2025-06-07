import { simulate } from '../services/settlement';

simulate()
  .catch((error) => console.log('settlement test error:', error))
  .finally(() => console.log('settlement simulated'));
