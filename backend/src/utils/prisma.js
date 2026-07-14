import { PrismaClient } from '@prisma/client';

let prismaInstance = null;

function getPrismaInstance() {
  if (!prismaInstance) {
    // When recreating or initializing, read DATABASE_URL directly from process.env
    prismaInstance = new PrismaClient({
      datasources: {
        db: {
          url: process.env.DATABASE_URL
        }
      }
    });
  }
  return prismaInstance;
}

// Export a Proxy that forwards all property accesses to the current instance.
// Also intercepts the special 'recreate' method to discard the active connection and create a new instance.
const prisma = new Proxy({}, {
  get(target, prop) {
    if (prop === 'recreate') {
      return () => {
        if (prismaInstance) {
          prismaInstance.$disconnect().catch(() => {});
        }
        prismaInstance = null; // Forces getPrismaInstance() to create a new one next time it is called
      };
    }
    return getPrismaInstance()[prop];
  }
});

export default prisma;

