import { reconcile } from './settlement';

reconcile().catch((error) => console.log('settlement reconciliation test error:', error));
