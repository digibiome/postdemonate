import { cronbee } from 'cronbee';

async function list() {
  return await cronbee.load();
}
list().then((result) => console.log(result));
