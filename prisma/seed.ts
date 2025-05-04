import { Currency, OrgType } from '@prisma/client';
import { prisma } from '@/libraries/globals';
import { addMonth } from '@/libraries/utilities';

async function main() {
  // SETUP
  const CIC = await prisma.headquarters.create({
    data: {
      org: {
        create: {
          type: OrgType.Headquarters,
        },
      },
    },
  });
  const MY = await prisma.distributor.create({
    data: {
      headquarters: {
        connect: {
          id: CIC.id,
        },
      },
      org: {
        create: {
          type: OrgType.Distributor,
        },
      },
    },
  });
  const HATI = await prisma.vendor.create({
    data: {
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Vendor,
        },
      },
    },
  });
  const KUL = await prisma.service.create({
    data: {
      tag: 'KUL',
      distributorId: MY.id,
      vendorId: HATI.id,
    },
  });
  const TRU = await prisma.trustee.create({
    data: {
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Trustee,
        },
      },
    },
  });
  await prisma.trusteeship.create({
    data: {
      service: {
        connect: {
          id: KUL.id,
        },
      },
      trustee: {
        connect: {
          id: TRU.id,
        },
      },
      bankAccount: {
        create: {
          org: {
            connect: {
              id: TRU.id,
            },
          },
          remittanceReconciliationFrequency: '0 0,12 * * *',
          settlementScheduleFrequency: '0 1 * * *',
          settlementSimulation: {
            create: {
              settlementFrequency: '0 2 * * *',
            },
          },
          settlementReconciliationFrequency: '0 3 * * *',
        },
      },
    },
  });

  // TIMESTAMPS
  const threeMonth = addMonth(3);

  // MERCHANT 1
  const PAED = await prisma.charity.create({
    data: {
      name: 'Pulse Paediatric Foundation',
      slug: 'pulse',
      summary:
        'Dedicated to raising funds that directly support children in need, whether through youth programs or vital medical care',
      about:
        "We at Pulse paediatric are driven by a deep commitment to children. Whether it's through supporting youth programs or providing life-saving medical care, we work tirelessly to raise funds and make a real difference. We believe every child deserves the chance to thrive, and we're dedicated to easing the financial strain that often accompanies their challenges. We see the impact of our work every day, and that's what keeps us going.",
      url: 'pulsepaediatric.org',
      tag: 'PAED',
      featured: {
        create: {
          serviceId: KUL.id,
          endedAt: threeMonth,
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const MIRACLES = await prisma.campaign.create({
    data: {
      name: 'Miracles in Emergency',
      slug: 'miracles',
      summary:
        'Miracles in Emergency provides critical support for NICU newborns and their families, funding equipment, research, and essential programs',
      about:
        'Miracles in Emergency is a campaign dedicated to providing critical support for newborns facing life-threatening challenges in the Neonatal Intensive Care Unit (NICU). We strive to fund essential medical equipment, innovative research, and vital family support programs, ensuring that every tiny patient receives the best possible chance at a healthy future. By uniting community efforts, Miracles in Emergency aims to create a lifeline for these vulnerable infants and their families, transforming moments of crisis into stories of hope and resilience.',
      message:
        'Thank you for your generous donation to Miracles in Emergency. Your support brings hope and vital resources to newborns in the NICU and their families.',
      url: 'pulsepaediatric.org/miracles',
      cta: 'Learn more',
      tag: 'MIRACLES',
      featured: {
        create: {
          serviceId: KUL.id,
          endedAt: threeMonth,
        },
      },
      endedAt: threeMonth,
      target: 50000000,
      charityId: PAED.id,
    },
  });
  const MCG = await prisma.merchant.create({
    data: {
      name: 'Mcgyver',
      slug: 'mcgyver',
      summary:
        'McGyver is committed to crafting community through charitable giving and sustainable practices, alongside serving fast food',
      about:
        'McGyver is more than just a purveyor of delicious, convenient meals; we are a dedicated member of the communities we serve. We believe in building a stronger, healthier future by leveraging our resources and reach to make a tangible positive impact.',
      url: 'mcgyver.com/esg',
      tag: 'MCG',
      acknowledgementFrequency: '0 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 11 * * *',
        },
      },
      featured: {
        create: {
          serviceId: KUL.id,
          endedAt: threeMonth,
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const MUTMCG = await prisma.site.create({
    data: {
      name: 'McGyver Mutiara Damansara',
      tag: 'MUT',
      merchantId: MCG.id,
    },
  });
  await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: MUTMCG.id,
    },
  });
  await prisma.partnership.create({
    data: {
      message:
        "Thank you for your incredible support of McGyver's Miracles in Emergency campaign! Your generosity is directly helping provide critical care and support for newborns and their families in the NICU. Every contribution makes a true miracle happen",
      url: 'mcgyver.com/esg/miracles',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: MIRACLES.id,
      merchantId: MCG.id,
    },
  });

  // MERCHANT 2
  const BRIGHT = await prisma.charity.create({
    data: {
      name: 'Brightside Foundation',
      slug: 'brightside',
      summary:
        'The Brightside Foundation provides free after-school tuition in rural areas, empowering children with educational opportunities',
      about: `The Brightside Foundation, a beacon of educational hope, dedicates itself to illuminating the minds of children in underserved rural communities. Recognizing that access to quality education shouldn't be determined by geographical location, Brightside provides free, comprehensive after-school tuition.
Their mission is simple: to level the playing field. In areas where resources are scarce and educational opportunities limited, Brightside steps in. They establish vibrant learning hubs, transforming community centers and empty classrooms into spaces buzzing with intellectual curiosity.
Brightside's volunteer tutors, a mix of passionate educators, university students, and skilled professionals, bring a wealth of knowledge and enthusiasm. They offer tailored lessons in core subjects like mathematics, science, and language arts, as well as enriching extracurricular activities that foster creativity and critical thinking. Beyond academics, they act as mentors, inspiring confidence and nurturing a lifelong love of learning.
The foundation's impact extends beyond test scores. They believe in fostering holistic development, empowering children to become active, engaged members of their communities. Through Brightside's unwavering commitment, these rural children are given the tools and support they need to build brighter futures, breaking the cycle of educational disparity, one lesson at a time.`,
      url: 'brightside.org',
      tag: 'BRIGHT',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const RUNRISE = await prisma.campaign.create({
    data: {
      name: 'Run & Rise',
      slug: 'runrise',
      summary:
        'Run & Rise organizes charity runs to fund free afterschool tuition in rural areas, empowering children through education',
      about: `Run & Rise is a vibrant, community-driven charity campaign dedicated to bridging the educational gap in rural areas. We believe that every child deserves the opportunity to thrive, regardless of their geographical location or socioeconomic background. Our mission is to raise vital funds for free, high-quality afterschool tuition programs, empowering these young minds to reach their full potential.
We achieve this through exhilarating charity runs, bringing together individuals of all fitness levels and backgrounds to run for a cause. From scenic trails to bustling city streets, each Run & Rise event is a celebration of community, health, and the transformative power of education.`,
      message:
        'Thank you for your generous donation to Run & Rise! Your support directly empowers children in rural communities through free afterschool tuition, helping them rise to their full potential',
      url: 'facebook.com/runrise',
      cta: 'Learn more',
      tag: 'RUNRISE',
      target: 1000000,
      endedAt: threeMonth,
      charityId: BRIGHT.id,
    },
  });
  const CHRIS = await prisma.merchant.create({
    data: {
      name: 'Christopher Houdini',
      slug: 'chris',
      summary:
        'Charity run organiser to support afterschool tuition in rural areas, addressing educational inequality',
      about: `I'm a student here at college, and I've always been bothered by the inequalities in education. It just doesn't sit right with me that some kids have access to all the resources in the world, while others, just because of where they live, are left behind. That's why I decided to organize a little charity run here on campus.
It's nothing huge, just a few laps around the field, but every bit counts, right? I'm raising money for the Brightside Foundation. They do amazing work providing free afterschool tuition in rural areas, giving those kids a real shot at a brighter future. I figured, instead of just complaining about the problem, I could actually do something about it. So, I put on my running shoes, rallied some friends, and got to work. Hopefully, we can make a real difference, one step at a time.`,
      url: 'facebook.com/christopher-houdini',
      tag: 'CHRIS',
      acknowledgementFrequency: '12 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 23 * * *', // 12 hours late payment
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const WEBCHRIS = await prisma.site.create({
    data: {
      name: 'Christoper Houdini',
      tag: 'WEB',
      merchantId: CHRIS.id,
    },
  });
  await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: WEBCHRIS.id,
    },
  });
  await prisma.partnership.create({
    data: {
      message:
        'Thank you so much for participating in the charity run! Your steps and contributions are making a real difference in providing vital educational support to rural communities. We deeply appreciate your commitment to helping bridge the educational gap',
      url: 'facebook.com/christopher-houdini?postid=123456',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: RUNRISE.id,
      merchantId: CHRIS.id,
    },
  });

  // MERCHANT 3
  const WGATE = await prisma.charity.create({
    data: {
      name: 'Watergate Foundation',
      slug: 'watergate',
      summary:
        'The Watergate Foundation, a non-profit, reclaims a historically charged name to provide clean water solutions and promote transparency in underserved communities',
      about: `The Watergate Foundation is a unique non-profit dedicated to providing sustainable clean water solutions to vulnerable communities worldwide. The organization's name, deliberately chosen, serves as a powerful symbol: a reclamation of a term associated with past corruption, transforming it into a beacon of transparency and positive change. This foundation is committed to building and maintaining essential water infrastructure, like wells and filtration systems, while prioritizing community education on hygiene and sustainable water use.
Beyond infrastructure, the Watergate Foundation emphasizes ethical practices and accountability. They foster partnerships with local entities, ensuring long-term project viability. By investing in innovative, eco-friendly water technologies, they aim to create lasting solutions. While the name may initially raise eyebrows, the foundation strives to build trust through open communication and demonstrable results, proving their unwavering dedication to their vital mission.`,
      url: 'watergate.org',
      tag: 'WGATE',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const WELL = await prisma.campaign.create({
    data: {
      name: 'Hopewell',
      slug: 'hopewell',
      summary:
        'The Hopewell Campaign provides clean water to rural communities by building wells, thereby improving health and well-being',
      about: `The Hopewell Campaign is a dedicated initiative focused on providing access to clean water in rural communities. The campaign's core mission is the construction of wells in areas where access to safe drinking water is severely limited or nonexistent. By addressing this fundamental need, Hopewell aims to significantly improve the health and well-being of residents in these underserved regions.
The campaign operates through fundraising efforts, including online donations, community events, and partnerships with various organizations. These funds are directly invested in the construction and long-term maintenance of wells. Hopewell emphasizes a community-driven approach, often involving local residents in the well-building process to ensure sustainability and relevance. This ensures that the solutions are tailored to the specific needs of each community, fostering a sense of ownership and empowerment.`,
      message:
        'Thank you for choosing Verdant Spring bottled water! Your purchase directly supports the Hopewell Campaign and our mission to provide clean water to rural communities. Every bottle you buy helps us build and maintain wells, transforming lives and providing essential access to safe drinking water. Your generosity makes a real difference, and we are incredibly grateful for your support',
      url: 'besco.com/hopewell',
      cta: 'Learn more',
      tag: 'WELL',
      endedAt: threeMonth,
      target: 25000000,
      charityId: WGATE.id,
    },
  });
  const BESCO = await prisma.merchant.create({
    data: {
      name: 'Besco',
      slug: 'besco',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: `Besco Supermarket is committed to being a responsible and supportive member of the communities it serves. Recognizing that access to clean water is a fundamental human right, Besco actively participates in initiatives that address water scarcity and promote safe water practices. They partner with local organizations to fund and implement projects that improve water infrastructure and provide access to clean drinking water in underserved areas.
Beyond water access, Besco invests in programs that foster community resilience and well-being. This includes supporting local food banks and organizing food drives to combat food insecurity. They also work with schools and community centers to provide educational resources on nutrition and healthy living. Besco understands that a thriving community is built on the foundation of basic needs being met, and they strive to contribute to a healthier, more equitable environment for all.`,
      url: 'besco.com/csr',
      tag: 'BESCO',
      acknowledgementFrequency: '24 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 11 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const ALAMBESCO = await prisma.site.create({
    data: {
      name: 'Besco Sri Alam',
      tag: 'ALAM',
      merchantId: BESCO.id,
    },
  });
  await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: ALAMBESCO.id,
    },
  });
  await prisma.partnership.create({
    data: {
      message:
        "From the bottom of our hearts, thank you! Every bottle of Verdant Spring mineral water you've purchased has made a real difference. Your support is directly contributing to providing clean water access to communities in need, upholding the fundamental human right to safe drinking water. We are incredibly grateful for your partnership in this vital cause. Together, we are making waves of change and bringing the life-giving gift of clean water to those who need it most. Thank you for choosing Verdant Spring and for being a part of this important journey!",
      url: 'besco.com/hopewell/promo',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: WELL.id,
      merchantId: BESCO.id,
    },
  });

  // MERCHANT 4
  const NEIGH = await prisma.charity.create({
    data: {
      name: 'Neighbourly Network',
      slug: 'neighbourly',
      summary:
        'Neighbourly Network provides warm meals and support to urban communities through a network of welcoming soup kitchens.',
      about: `Neighbourly Network is a grassroots charity dedicated to combating hunger and fostering community in urban areas. They operate a network of soup kitchens, providing warm meals and a sense of belonging to those in need. Neighbourly Network's mission is to create a space where everyone feels welcome and supported, regardless of their circumstances.
The charity's soup kitchens are more than just places to eat; they are hubs of community where individuals can connect with others, access essential resources, and receive support. Neighbourly Network's volunteers, who are often residents of the neighbourhoods they serve, play a vital role in creating a welcoming and inclusive atmosphere.
Beyond providing meals, Neighbourly Network offers a range of additional services to support those in need. They connect individuals with essential resources, such as housing assistance, job training programs, and mental health support. Their goal is to empower individuals to overcome challenges and build a better future for themselves and their families.`,
      url: 'neighbourlynetwork.net',
      tag: 'NEIGH',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const MELODIES = await prisma.campaign.create({
    data: {
      name: 'Melodies for Meals: Charity Gala',
      slug: 'melodies',
      summary:
        'Melodies for Meals orchestrates elegant charity galas, blending music and philanthropy, to fund vital soup kitchen services',
      about: `Melodies for Meals is a vibrant, heartwarming charity campaign dedicated to combating food insecurity through the power of music. Their flagship event is an annual charity gala, a sophisticated evening that blends exquisite dining with captivating musical performances. The gala features a diverse lineup of talented artists, from classical musicians to contemporary vocalists, all donating their time and talent to the cause. Guests enjoy a curated menu, participate in silent and live auctions featuring unique experiences and items, and most importantly, contribute to the critical work of providing nourishing meals to those in need.
The funds raised by Melodies for Meals directly support local soup kitchens, ensuring they have the resources to operate efficiently and expand their reach. Beyond the gala, the campaign fosters community engagement through smaller, intimate musical events held throughout the year, raising awareness and deepening connections with their beneficiaries. They aim to create a sustainable impact, not just providing immediate relief, but also advocating for long-term solutions to address the root causes of hunger within their community.
Melodies for Meals believes in the transformative power of both music and compassion. By weaving together the universal language of melody with the fundamental need for sustenance, they create a unique and impactful platform for charitable giving. Their commitment to transparency and accountability ensures that every dollar raised translates into tangible support for those facing food insecurity, making a real difference in the lives of individuals and families within their service area.`,
      message:
        'Thank you for your generous contribution to Melodies for Meals! Your ticket purchase directly supports our mission to provide nourishing meals to those in need, and we look forward to welcoming you to an evening of beautiful music and impactful giving',
      url: 'melodiesformeals.com',
      cta: 'Learn more',
      tag: 'MELODIES',
      target: 10000000,
      endedAt: threeMonth,
      charityId: NEIGH.id,
    },
  });
  const M4M = await prisma.merchant.create({
    data: {
      name: 'Melodies for Meals',
      slug: 'm4m',
      summary: 'Elegant charity galas featuring dining and entertainment fund urban soup kitchens',
      about: `Melodies for Meals committees orchestrate elegant charity galas, transforming evenings into powerful fundraising events for urban soup kitchens. These events typically feature a blend of fine dining, live musical performances, and both silent and live auctions, all designed to engage attendees and encourage generous contributions. The atmosphere is carefully crafted to be both sophisticated and compassionate, fostering a sense of community and shared purpose among the guests.
These galas serve as vital lifelines for soup kitchens, providing essential financial support to sustain their operations. Funds raised directly contribute to the purchase of food, supplies, and the maintenance of facilities, ensuring that vulnerable individuals have access to warm, nutritious meals. Beyond the financial aspect, these events raise awareness about food insecurity in urban areas, highlighting the ongoing need for community support and fostering a culture of giving. The events often highlight stories of those who have been helped by the soup kitchens, creating a strong emotional connection with the attendees.
In essence, Melodies for Meals galas are more than just social gatherings; they are carefully planned initiatives that combine entertainment with philanthropy. By creating memorable experiences, these committees effectively mobilize resources and cultivate a spirit of generosity, making a tangible difference in the lives of those facing hunger in urban communities.`,
      url: 'melodiesformeals.com/about',
      tag: 'M4M',
      acknowledgementFrequency: '36 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 11 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const WEBM4M = await prisma.site.create({
    data: {
      name: 'Melodies for Meals',
      tag: 'WEB',
      merchantId: M4M.id,
    },
  });
  await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: WEBM4M.id,
    },
  });
  await prisma.partnership.create({
    data: {
      message:
        'Your generosity is the heart of our mission. Thank you for supporting our cause and helping us provide vital meals to those in need. Every contribution makes a real difference',
      url: 'melodiesformeals.com/updates',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: MELODIES.id,
      merchantId: M4M.id,
    },
  });

  // MERCHANT 5
  const USAGI = await prisma.charity.create({
    data: {
      name: 'Usagi Shelter',
      slug: 'usagi',
      summary:
        'Usage Shelter provides rescue, rehabilitation, and rehoming services for abandoned cats, ensuring their well-being and finding them loving homes',
      about: `Usage Shelter, a beacon of hope for abandoned felines, dedicates itself to providing a safe haven for cats awaiting their forever homes. The organization's core mission revolves around rescuing, rehabilitating, and rehoming cats in need. Their facilities are designed to prioritize the well-being of their furry residents, offering clean, comfortable environments where cats can recover from past traumas and socialize with both humans and other felines.
Beyond basic care, Usage Shelter emphasizes the importance of comprehensive veterinary attention. Each cat receives thorough health checks, vaccinations, and any necessary medical treatments. The shelter also works diligently to ensure that each cat is spayed or neutered, contributing to the reduction of feline overpopulation. Furthermore, the shelter promotes responsible pet ownership by educating potential adopters on the long-term commitments involved in caring for a cat.
The heart of Usage Shelter lies in its dedicated team of volunteers and staff, who provide unwavering love and support to the cats in their care. These individuals work tirelessly to create a nurturing atmosphere, fostering trust and companionship. Through their efforts, Usage Shelter not only provides temporary refuge but also strives to create lasting connections between cats and their future families.`,
      url: 'usagishelter.org',
      tag: 'USAGI',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const LUNA = await prisma.campaign.create({
    data: {
      name: 'Finding Luna',
      slug: 'luna',
      summary:
        'Finding Luna raises funds for cat shelters by promoting adoption and providing essential resources',
      about: `The Finding Luna campaign, are a heartwarming initiative designed to provide much-needed support to cat shelters across the nation. Our name, Finding Luna, evokes the image of a lost or abandoned cat, symbolizing the plight of countless felines awaiting loving homes. We aim to raise funds for essential resources, including food, medical care, and shelter improvements, enabling these organizations to better care for their furry residents.
We employ a multi-faceted approach to fundraising, incorporating online donations, local community events, and partnerships with pet-related businesses. Social media plays a crucial role, showcasing heartwarming stories and images of cats benefiting from the shelters' care. We emphasize the importance of adoption, encouraging potential pet owners to find their Luna and provide a forever home to a deserving feline. By fostering a sense of community and compassion, we strive to make a significant impact on the lives of vulnerable cat.`,
      message:
        "From the bottom of our hearts (and the purrs of our feline friends!), thank you for your incredible support of Usage Shelter. Your generosity helps us provide vital care, comfort, and loving homes for abandoned cats. We couldn't do it without you!",
      url: 'usagishelter.org/finding-luna',
      cta: 'Learn more',
      tag: 'LUNA',
      endedAt: threeMonth,
      target: 60000000,
      charityId: USAGI.id,
    },
  });
  const MOONBUCKS = await prisma.merchant.create({
    data: {
      name: 'Moonbucks',
      slug: 'moonbucks',
      summary:
        'Moonbucks is a socially responsible company committed to ethical sourcing, environmental sustainability, and community impact through charitable giving and employee volunteerism',
      about: `Moonbucks is deeply committed to fostering positive change within the communities it serves. Through strategic partnerships and innovative programs, the company prioritizes ethical sourcing of its coffee beans, ensuring fair wages and sustainable farming practices for growers around the globe. Moonbucks actively invests in environmental conservation, implementing eco-friendly initiatives across its operations, from reducing waste in its cafes to supporting reforestation projects. Furthermore, they provide extensive employee training and development, promoting a diverse and inclusive workplace that empowers individuals to thrive.
Beyond its core business, Moonbucks is dedicated to social impact. The company regularly donates a portion of its profits to local charities and non-profit organizations, supporting initiatives that address critical needs such as food security, education, and access to clean water. Moonbucks also encourages its employees to volunteer their time, organizing community service projects that make a tangible difference in the lives of those less fortunate. By integrating social responsibility into its business model, Moonbucks aims to create a lasting positive impact on both people and the planet.
Moonbucks believes in building strong, lasting relationships with its customers and communities. The company actively listens to feedback and engages in open dialogue to understand the needs and priorities of its stakeholders. This commitment to transparency and accountability ensures that Moonbucks remains a trusted and valued member of the communities it serves. By consistently striving to exceed expectations and uphold its ethical principles, Moonbucks demonstrates its unwavering dedication to making a difference.`,
      url: 'moonbucks.com/about/social-responsibility',
      tag: 'MOONBUCKS',
      acknowledgementFrequency: '48 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 11 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const BBMOONBUCKS = await prisma.site.create({
    data: {
      name: 'Moonbucks Bukit Bintang',
      tag: 'BB',
      merchantId: MOONBUCKS.id,
    },
  });
  await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: BBMOONBUCKS.id,
    },
  });
  await prisma.partnership.create({
    data: {
      message:
        'From the bottom of our hearts (and the purrs of countless grateful kitties!), thank you for using your Moonbucks rewards to support local cat shelters. Your generous point donations are making a real difference in providing food, shelter, and care to cats in need. We appreciate your compassion and commitment to our furry friends!',
      url: 'moonbucks.com/news/usagi-shelter-campaign-launch',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: LUNA.id,
      merchantId: MOONBUCKS.id,
    },
  });
}

// execute the main function
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // close Prisma Client at the end
    await prisma.$disconnect();
  });
