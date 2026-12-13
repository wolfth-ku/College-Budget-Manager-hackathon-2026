import prisma from '../api/db.js';
import testUser from '../api/testUser.js';

/* Seed the test user that the login route accepts. */
async function main(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { username: testUser.username },
    update: { password: testUser.password },
    create: {
      username: testUser.username,
      password: testUser.password
    }
  });

  console.log('Seeded user "' + user.username + '" (id ' + user.id + ')');
}

main()
  .then(function () {
    return prisma.$disconnect();
  })
  .catch(function (err: unknown) {
    console.error(err);
    return prisma.$disconnect().then(function () {
      process.exit(1);
    });
  });
