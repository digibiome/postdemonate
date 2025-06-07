import { reconcile } from '../services/remittance';

reconcile().catch((error) => console.log('remittance reconciliation test error:', error));
