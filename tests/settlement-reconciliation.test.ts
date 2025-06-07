import { reconcile } from '../services/settlement';

reconcile().catch((error) => console.log('settlement reconciliation test error:', error));
