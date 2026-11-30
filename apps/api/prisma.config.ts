import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Master data (channels, products, prices, provinces, roles, …) and the admin user from
    // ADMIN_* in .env; also runs after `migrate reset`
    // (prisma runs this without a shell, so the steps live in the db:seed:run script)
    seed: 'pnpm run db:seed:run',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
