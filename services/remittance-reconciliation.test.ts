import { reconcile } from './remittance';

reconcile().catch((error) => console.log('remittance reconciliation test error:', error));
