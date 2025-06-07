import { advise } from '@/services/settlement';

advise()
  .catch((error) => console.log('settlement advice error:', error))
  .finally(() => console.log('settlement advised'));
