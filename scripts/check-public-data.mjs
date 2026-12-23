import { existsSync } from 'node:fs';
for (const name of ['user_mailbox.json','user_inventory.json']) {
  if (existsSync(new URL('../public/api/'+name,import.meta.url))) {
    throw new Error('Account export in public/api. Remove it from the public folder before building.');
  }
}
