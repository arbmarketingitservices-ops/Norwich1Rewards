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
const seedMerchants=await prisma.merchant.findMany({include:{locations:true},orderBy:{name:"asc"}});
const seedDevices=await prisma.device.findMany();
const deviceBySlug=new Map(seedDevices.map(x=>[x.slug,x]));
const catalogue=[
  {type:"DEVICE",slug:"iphone-14-128-excellent",title:"iPhone 14 128GB",category:"Apple",description:"Unlocked refurbished phone in excellent condition.",pricePence:44900,conditionLabel:"Excellent",warrantyMonths:12,stockQuantity:2,devices:["apple-iphone-14"]},
  {type:"DEVICE",slug:"galaxy-s23-256-very-good",title:"Samsung Galaxy S23 256GB",category:"Samsung",description:"Unlocked device, fully tested and locally available.",pricePence:39900,conditionLabel:"Very good",warrantyMonths:12,stockQuantity:1,devices:["samsung-galaxy-s23"]},
  {type:"DEVICE",slug:"pixel-8-128-refurbished",title:"Google Pixel 8 128GB",category:"Google",description:"Refurbished Pixel with battery and function checks.",pricePence:35900,conditionLabel:"Refurbished",warrantyMonths:6,stockQuantity:2,devices:["google-pixel-8"]},
  {type:"ACCESSORY",slug:"iphone-14-impact-case",title:"Impact Case",category:"Cases",description:"Protective smoke case with raised screen and camera edges.",pricePence:1900,stockQuantity:8,devices:["apple-iphone-14"]},
  {type:"ACCESSORY",slug:"usb-c-30w-charger",title:"30W USB-C Charger",category:"Chargers",description:"Fast-charge wall adapter with USB-C cable included.",pricePence:2400,stockQuantity:12,devices:["samsung-galaxy-s23","google-pixel-8"]},
  {type:"ACCESSORY",slug:"iphone-13-14-glass",title:"Tempered Glass Protector",category:"Screen Protectors",description:"Fitting available in store when collected.",pricePence:1200,stockQuantity:15,devices:["apple-iphone-13","apple-iphone-14"]},
  {type:"SPARE_PART",slug:"iphone-13-oled-assembly",title:"iPhone 13 Display Assembly",category:"Screens",description:"Premium OLED replacement display for repair professionals.",pricePence:7499,conditionLabel:"Premium OLED",tradeOnly:true,stockQuantity:4,devices:["apple-iphone-13"]},
  {type:"SPARE_PART",slug:"galaxy-s22-battery",title:"Galaxy S22 Battery",category:"Batteries",description:"Service battery for compatible Galaxy S22 models.",pricePence:3900,conditionLabel:"Service pack",stockQuantity:5,devices:["samsung-galaxy-s22"]},
  {type:"SPARE_PART",slug:"pixel-7-camera",title:"Pixel 7 Rear Camera",category:"Cameras",description:"Tested original-pull rear camera module.",pricePence:5400,conditionLabel:"Original pull",tradeOnly:true,stockQuantity:1,devices:["google-pixel-7"]}
];
for(let i=0;i<catalogue.length;i++){const seed=catalogue[i],merchant=seedMerchants[i%seedMerchants.length],location=merchant.locations[0];const item=await prisma.catalogItem.upsert({where:{slug:seed.slug},update:{stockQuantity:seed.stockQuantity},create:{merchantId:merchant.id,locationId:location.id,type:seed.type,slug:seed.slug,title:seed.title,category:seed.category,description:seed.description,pricePence:seed.pricePence,conditionLabel:seed.conditionLabel,warrantyMonths:seed.warrantyMonths,tradeOnly:seed.tradeOnly??false,stockQuantity:seed.stockQuantity}});for(const slug of seed.devices){const device=deviceBySlug.get(slug);if(device)await prisma.catalogCompatibility.upsert({where:{itemId_deviceId:{itemId:item.id,deviceId:device.id}},update:{},create:{itemId:item.id,deviceId:device.id}})}}
const carePlan=await prisma.membershipPlan.upsert({where:{slug:"norwich-one-care"},update:{},create:{slug:"norwich-one-care",name:"Norwich One Care",audience:"CUSTOMER",description:"Practical local phone care with clear usage limits.",pricePence:599,benefits:{create:[{name:"Device health check",description:"A professional device health check.",usageLimit:2,usagePeriodDays:365},{name:"Professional cleaning",description:"In-store device clean.",usageLimit:4,usagePeriodDays:365},{name:"Screen protector fitting",description:"Fitting when purchasing an eligible protector.",usageLimit:4,usagePeriodDays:365},{name:"Selected repair discount",description:"10% off labour on marked repairs.",usageLimit:2,usagePeriodDays:365}]}}});
await prisma.membershipPlan.upsert({where:{slug:"local-shop-partner"},update:{},create:{slug:"local-shop-partner",name:"Local Shop Partner",audience:"MERCHANT",description:"Marketplace listings, leads and offer publishing for local shops.",pricePence:2900,benefits:{create:[{name:"Marketplace presence",description:"Public profile and local catalogue visibility."},{name:"Lead access",description:"Eligible repair and device purchase leads."},{name:"Local offers",description:"Publish transparent local offers."}]}}});
for(let i=0;i<seedMerchants.length;i++){const merchant=seedMerchants[i];const offers=[{slug:`${merchant.slug}-health-check`,title:"Complimentary device health check",description:"A practical device check with an eligible repair booking.",terms:"One per customer. Subject to appointment availability.",requiredPlanId:null},{slug:`${merchant.slug}-member-accessory`,title:"Member accessory saving",description:"10% off selected cases, chargers and screen protectors.",terms:"Norwich One Care members only. Excludes clearance stock.",requiredPlanId:carePlan.id}];for(const offer of offers)await prisma.localOffer.upsert({where:{slug:offer.slug},update:{},create:{merchantId:merchant.id,...offer,redemptionLimit:50}})}
await prisma.$disconnect();
