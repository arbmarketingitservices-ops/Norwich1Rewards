import { PrismaClient, MerchantStatus, MerchantTeamRole, UserRole } from "@prisma/client";
const prisma = new PrismaClient();
const city = await prisma.city.upsert({ where: { slug: "norwich" }, update: {}, create: { name: "Norwich", slug: "norwich" } });
const users = [
  { email: "alex@demo.norwichone.local", name: "Alex", role: UserRole.CUSTOMER },
  { email: "itech@demo.norwichone.local", name: "iTech Norwich Tester", role: UserRole.MERCHANT },
  { email: "castle@demo.norwichone.local", name: "Castle Mobile Demo User", role: UserRole.MERCHANT },
  { email: "citytech@demo.norwichone.local", name: "City Tech Demo User", role: UserRole.MERCHANT },
  { email: "admin@demo.norwichone.local", name: "Norwich One Admin", role: UserRole.ADMIN },
];
for (const user of users) await prisma.user.upsert({ where: { email: user.email }, update: user, create: user });
const alex = await prisma.user.findUniqueOrThrow({ where: { email: users[0].email } });
await prisma.customerProfile.upsert({ where: { userId: alex.id }, update: {}, create: { userId: alex.id } });
for (const seed of [
  { slug: "itech-norwich-dev", name: "iTech Norwich", status: MerchantStatus.DEVELOPMENT, isFictional: false, userEmail: users[1].email },
  { slug: "castle-mobile-demo", name: "Castle Mobile Demo", status: MerchantStatus.DEMO, isFictional: true, userEmail: users[2].email },
  { slug: "city-tech-demo", name: "City Tech Demo", status: MerchantStatus.DEMO, isFictional: true, userEmail: users[3].email },
]) {
  const merchant = await prisma.merchant.upsert({ where: { slug: seed.slug }, update: { name: seed.name }, create: { name: seed.name, slug: seed.slug, status: seed.status, isFictional: seed.isFictional, cityId: city.id } });
  const user = await prisma.user.findUniqueOrThrow({ where: { email: seed.userEmail } });
  await prisma.merchantUser.upsert({ where: { userId_merchantId: { userId: user.id, merchantId: merchant.id } }, update: { teamRole: MerchantTeamRole.OWNER }, create: { userId: user.id, merchantId: merchant.id, teamRole: MerchantTeamRole.OWNER } });
  if (!await prisma.shopLocation.findFirst({ where: { merchantId: merchant.id } })) await prisma.shopLocation.create({ data: { merchantId: merchant.id, cityId: city.id, label: "Development location", area: "Norwich" } });
}
if (!await prisma.merchantApplication.findFirst({where:{workEmail:"hello@finecityphones.demo"}})) await prisma.merchantApplication.create({data:{cityId:city.id,shopName:"Fine City Phones",applicantName:"Morgan Lee",workEmail:"hello@finecityphones.demo",phone:"01603 000 101",address:"12 Demo Lane",postcode:"NR1 1AA",services:"Phone repairs, diagnostics, refurbished devices and accessories."}});
for (const [manufacturer, family, model, slug] of [
  ["Apple", "iPhone", "iPhone 13", "apple-iphone-13"], ["Apple", "iPhone", "iPhone 14", "apple-iphone-14"], ["Apple", "iPhone", "iPhone 15", "apple-iphone-15"],
  ["Samsung", "Galaxy", "Galaxy S22", "samsung-galaxy-s22"], ["Samsung", "Galaxy", "Galaxy S23", "samsung-galaxy-s23"], ["Samsung", "Galaxy", "Galaxy A55", "samsung-galaxy-a55"],
  ["Google", "Pixel", "Pixel 7", "google-pixel-7"], ["Google", "Pixel", "Pixel 8", "google-pixel-8"], ["Google", "Pixel", "Pixel 8a", "google-pixel-8a"],
]) await prisma.device.upsert({ where: { slug }, update: {}, create: { manufacturer, family, model, slug } });
for (const name of ["Screen", "Battery", "Charging", "Camera", "Speaker / Microphone", "Back Glass", "Software", "Diagnostics", "Other"]) {
  const slug = name.toLowerCase().replaceAll(" / ", "-").replaceAll(" ", "-");
  await prisma.repairCategory.upsert({ where: { slug }, update: {}, create: { name, slug } });
}
await prisma.$disconnect();
