import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('123', 10);
  
  await prisma.user.upsert({
    where: { email: 'admin@turnos.com' },
    update: {},
    create: {
      email: 'admin@turnos.com',
      password: hashedPassword,
      role: Role.ADMIN
    }
  });

  console.log('Usuario admin creado: admin@turnos.com / 123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });