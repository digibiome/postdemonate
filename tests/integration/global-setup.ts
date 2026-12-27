import 'dotenv/config';
import {
  createTemplateDatabase,
  dropDatabase,
  TEMPLATE_DATABASE,
  withAdminClient,
} from '@/tests/integration/database';

export async function setup() {
  await createTemplateDatabase();
}

export async function teardown() {
  await withAdminClient((client) => dropDatabase(client, TEMPLATE_DATABASE));
}
