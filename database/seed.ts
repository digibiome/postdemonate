import { Currency, OrgType } from '@/database/resources/client';
import { prisma } from '@/libraries/prisma';
import { addMonth } from '@/libraries/temporal';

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
          tag: 'KULMBB',
          org: {
            connect: {
              id: TRU.id,
            },
          },
          reconciliationFrequency: '0 0 * * *',
          settlementAdviceFrequency: '0 1 * * *',
          overdueSettlementFrequency: '0 3 * * *',
          settlementSimulation: {
            create: {
              settlementFrequency: '0 2 * * *',
            },
          },
        },
      },
    },
  });

  // TIMESTAMPS
  const threeMonth = addMonth(3);

  // DEMO 1
  const LEARN = await prisma.charity.create({
    data: {
      name: 'The Learning Foundation',
      slug: 'learning',
      summary:
        'The Learning Foundation provides essential educational materials to children in need, ensuring equal access to learning resources.',
      about:
        "We at Learning Foundation are driven by a deep commitment to children. Whether it's through supporting youth programs or providing life-saving medical care, we work tirelessly to raise funds and make a real difference. We believe every child deserves the chance to thrive, and we're dedicated to easing the financial strain that often accompanies their challenges. We see the impact of our work every day, and that's what keeps us going.",
      url: 'tlf.org',
      tag: 'TLF',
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
  const BOOKS = await prisma.campaign.create({
    data: {
      name: 'School Books Project',
      slug: 'books',
      summary:
        'The School Books Project provides essential educational materials to children in need, ensuring equal access to learning resources and supporting their academic growth.',
      about:
        'The School Books Project is dedicated to bridging the educational gap by supplying school books and learning materials to underprivileged children. By partnering with local communities and organizations, the campaign ensures that every child has the resources they need to succeed in school. Through donations and fundraising, the project supports academic achievement, fosters a love of learning, and empowers children to build brighter futures.',
      message:
        'Thank you for your generous donation to the School Books Project. Your support helps provide vital educational resources to children in need, giving them the tools to succeed.',
      url: 'tlf.org/books',
      cta: 'Learn more',
      tag: 'BOOKS',
      featured: {
        create: {
          serviceId: KUL.id,
          endedAt: threeMonth,
        },
      },
      endedAt: threeMonth,
      target: 50000000,
      charityId: LEARN.id,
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
  const MUTIARA = await prisma.site.create({
    data: {
      name: 'McGyver Mutiara Damansara',
      tag: 'MUT',
      merchantId: MCG.id,
    },
  });
  const MCG_POINT = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: MUTIARA.id,
    },
  });
  const MCG_PARTNERSHIP = await prisma.partnership.create({
    data: {
      message:
        "Thank you for your incredible support of McGyver's School Books Project! Your generosity is directly helping provide essential educational materials to children in need, ensuring equal access to learning resources and supporting their academic growth.",
      url: 'mcgyver.com/esg/books',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: BOOKS.id,
      merchantId: MCG.id,
    },
  });
  await prisma.demoJourney.create({
    data: {
      key: 'mcgyver',
      position: 1,
      title: 'Over the counter',
      description:
        'A straightforward OTC donation, where everything runs smoothly, as seen from the donor’s perspective',
      receipt:
        'The till roll confirms the donation. But it also provides a link to donation tracking, and information about the Charity / CSR partnership.',
      currency: Currency.MYR,
      amounts: [8, 100, 500],
      generationMinCount: 175,
      generationMaxCount: 230,
      partnershipId: MCG_PARTNERSHIP.id,
      pointId: MCG_POINT.id,
    },
  });

  // DEMO 2
  const WATERGATE = await prisma.charity.create({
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
  const HOPEWELL = await prisma.campaign.create({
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
      tag: 'HOPE',
      endedAt: threeMonth,
      target: 25000000,
      charityId: WATERGATE.id,
    },
  });
  const VERDANT = await prisma.merchant.create({
    data: {
      name: 'Verdant Water',
      slug: 'verdant',
      summary:
        'Verdant Water is a leading manufacturer dedicated to producing high-quality bottled water sourced from natural springs, ensuring purity and sustainability.',
      about: `Verdant Water is committed to delivering clean, refreshing water to consumers while prioritizing environmental stewardship and responsible manufacturing practices. As a trusted manufacturer, Verdant Water utilizes advanced filtration and bottling technologies to maintain the highest standards of quality and safety. The company actively invests in sustainable sourcing, eco-friendly packaging, and community initiatives that promote access to safe drinking water. Verdant Water partners with local organizations to support water conservation efforts and educate the public on the importance of hydration and environmental responsibility. Through innovation and integrity, Verdant Water strives to make a positive impact on both people and the planet.`,
      url: 'verdant.com/csr',
      tag: 'VERDANT',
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
  const BESCOALAM = await prisma.site.create({
    data: {
      name: 'Besco Sri Alam',
      tag: 'BESCOALAM',
      merchantId: VERDANT.id,
    },
  });
  const BESCO_POINT = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: BESCOALAM.id,
    },
  });
  const BESCO_PARTNERSHIP = await prisma.partnership.create({
    data: {
      message:
        "From the bottom of our hearts, thank you! Every bottle of Verdant Spring mineral water you've purchased has made a real difference. Your support is directly contributing to providing clean water access to communities in need, upholding the fundamental human right to safe drinking water. We are incredibly grateful for your partnership in this vital cause. Together, we are making waves of change and bringing the life-giving gift of clean water to those who need it most. Thank you for choosing Verdant Spring and for being a part of this important journey!",
      url: 'besco.com/hopewell/promo',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: HOPEWELL.id,
      merchantId: VERDANT.id,
    },
  });
  await prisma.demoJourney.create({
    data: {
      key: 'besco',
      position: 2,
      title: 'Cause marketing',
      description:
        'A cause-related marketing campaign works hand-in-hand with Postdonate donation tracking',
      receipt:
        'Now, as part of their receipt, the shopper has a unique donation receipt code. Which will be proof of Verdant’s CRM fulfilment Scan the code (or click the text string beneath it) to see the tracking page.',
      currency: Currency.MYR,
      amounts: [100],
      generationMinCount: 10,
      generationMaxCount: 300,
      partnershipId: BESCO_PARTNERSHIP.id,
      pointId: BESCO_POINT.id,
    },
  });

  // DEMO 3
  const ORCHESTRA = await prisma.charity.create({
    data: {
      name: 'KL Orchestra',
      slug: 'orchestra',
      summary:
        'KL Orchestra is a leading symphony orchestra in Kuala Lumpur, dedicated to enriching the community through world-class musical performances and educational outreach.',
      about: `KL Orchestra brings together talented musicians from across Malaysia to perform classical and contemporary works, fostering a love for music in the heart of the city. The orchestra is committed to artistic excellence, cultural enrichment, and community engagement, offering regular concerts, workshops, and educational programs for audiences of all ages. Through collaborations with local artists and international guests, KL Orchestra aims to inspire, educate, and unite the community, making music accessible to everyone.`,
      url: 'klorchestra.net',
      tag: 'ORCHESTRA',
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
  const GALA = await prisma.campaign.create({
    data: {
      name: 'Charity Gala',
      slug: 'gala',
      summary:
        'Melodies for Meals orchestrates elegant charity galas, blending music and philanthropy, to fund vital soup kitchen services',
      about: `Melodies for Meals is a vibrant, heartwarming charity campaign dedicated to combating food insecurity through the power of music. Their flagship event is an annual charity gala, a sophisticated evening that blends exquisite dining with captivating musical performances. The gala features a diverse lineup of talented artists, from classical musicians to contemporary vocalists, all donating their time and talent to the cause. Guests enjoy a curated menu, participate in silent and live auctions featuring unique experiences and items, and most importantly, contribute to the critical work of providing nourishing meals to those in need.
The funds raised by Melodies for Meals directly support local soup kitchens, ensuring they have the resources to operate efficiently and expand their reach. Beyond the gala, the campaign fosters community engagement through smaller, intimate musical events held throughout the year, raising awareness and deepening connections with their beneficiaries. They aim to create a sustainable impact, not just providing immediate relief, but also advocating for long-term solutions to address the root causes of hunger within their community.
Melodies for Meals believes in the transformative power of both music and compassion. By weaving together the universal language of melody with the fundamental need for sustenance, they create a unique and impactful platform for charitable giving. Their commitment to transparency and accountability ensures that every dollar raised translates into tangible support for those facing food insecurity, making a real difference in the lives of individuals and families within their service area.`,
      message:
        'Thank you for your generous contribution to Melodies for Meals! Your ticket purchase directly supports our mission to provide nourishing meals to those in need, and we look forward to welcoming you to an evening of beautiful music and impactful giving',
      url: 'melodiesformeals.com',
      cta: 'Learn more',
      tag: 'GALA',
      target: 10000000,
      endedAt: threeMonth,
      charityId: ORCHESTRA.id,
    },
  });
  const MELODIES = await prisma.merchant.create({
    data: {
      name: 'Melodies for Meals',
      slug: 'melodies',
      summary:
        'Elegant charity galas featuring dining and entertainment fund KL Orchestra and music outreach',
      about: `Melodies for Meals committees orchestrate elegant charity galas, transforming evenings into powerful fundraising events for the KL Orchestra and its educational outreach programs. These events typically feature a blend of fine dining, live musical performances by orchestra members and guest artists, and both silent and live auctions, all designed to engage attendees and encourage generous contributions. The atmosphere is carefully crafted to be both sophisticated and inspiring, fostering a sense of community and shared appreciation for the arts.
Funds raised directly support the KL Orchestra’s mission to enrich the community through world-class musical performances and educational initiatives. Contributions help sustain concerts, workshops, and outreach activities, making music accessible to diverse audiences and nurturing the next generation of musicians. Beyond financial support, these events raise awareness about the importance of music education and cultural enrichment in Kuala Lumpur, highlighting the ongoing need for community involvement and fostering a culture of giving.
In essence, Melodies for Meals galas are more than just social gatherings; they are carefully planned initiatives that combine entertainment with philanthropy. By creating memorable experiences, these committees effectively mobilize resources and cultivate a spirit of generosity, making a tangible difference in the lives of those touched by the KL Orchestra’s music and outreach.`,
      url: 'melodiesformeals.com/about',
      tag: 'MELODIES',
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
  const MELODIESWEB = await prisma.site.create({
    data: {
      name: 'Melodies for Meals',
      tag: 'WEB',
      merchantId: MELODIES.id,
    },
  });
  const MELODIES_POINT = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: MELODIESWEB.id,
    },
  });
  const MELODIES_PARTNERSHIP = await prisma.partnership.create({
    data: {
      message:
        'Thank you for supporting KL Orchestra! Your contribution helps fund world-class musical performances and educational outreach, enriching our community through the power of music.',
      url: 'melodiesformeals.com/updates',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: GALA.id,
      merchantId: MELODIES.id,
    },
  });
  await prisma.demoJourney.create({
    data: {
      key: 'melodies',
      position: 3,
      title: 'Online campaign',
      description:
        'An online campaign such as a gala dinner can work with Postdonate. In this example, it’s a part of the table price going to support the KL Orchestra',
      receipt:
        'The supporter buys the table, and the donation receipt and tracking code are part of the ticket.',
      currency: Currency.MYR,
      amounts: [7500],
      generationMinCount: 3,
      generationMaxCount: 10,
      partnershipId: MELODIES_PARTNERSHIP.id,
      pointId: MELODIES_POINT.id,
    },
  });

  // DEMO 4
  const ORPHANAGE = await prisma.charity.create({
    data: {
      name: 'Penang Orphanage',
      slug: 'orphanage',
      summary:
        'Penang Orphanage provides shelter, education, and support for abandoned children, ensuring their well-being and future success',
      about: `Penang Orphanage, a beacon of hope for abandoned children, dedicates itself to providing a safe haven for kids awaiting their forever families. The organization's core mission revolves around rescuing, rehabilitating, and rehoming children in need. Their facilities are designed to prioritize the well-being of their young residents, offering clean, comfortable environments where children can recover from past traumas and socialize with both humans and other children.
Beyond basic care, Penang Orphanage emphasizes the importance of comprehensive educational attention. Each child receives thorough educational support, life skills training, and any necessary medical treatments. The orphanage also works diligently to ensure that each child is prepared for adoption, contributing to the reduction of child abandonment. Furthermore, the orphanage promotes responsible parenting by educating potential adopters on the long-term commitments involved in caring for a child.
The heart of Penang Orphanage lies in its dedicated team of volunteers and staff, who provide unwavering love and support to the children in their care. These individuals work tirelessly to create a nurturing atmosphere, fostering trust and companionship. Through their efforts, Penang Orphanage not only provides temporary refuge but also strives to create lasting connections between children and their future families.`,
      url: 'penangorphanage.org',
      tag: 'ORPHANAGE',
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
  const BREAKFAST = await prisma.campaign.create({
    data: {
      name: 'Breakfast School Program',
      slug: 'breakfast',
      summary:
        'The Breakfast School Program provides nutritious morning meals to orphans and children in need, supporting their health and academic success.',
      about: `The Breakfast School Program is a compassionate initiative dedicated to ensuring that orphans and underprivileged children start their day with a healthy, nourishing breakfast. Recognizing that hunger can be a significant barrier to learning and well-being, the program partners with local schools and shelters to deliver daily morning meals. These breakfasts are designed to meet essential nutritional requirements, helping children focus, learn, and thrive in the classroom.
The program relies on community donations, volunteer support, and partnerships with food suppliers to sustain its efforts. By addressing food insecurity, the Breakfast School Program not only improves physical health but also fosters a sense of belonging and hope among vulnerable children. Through ongoing outreach and advocacy, the initiative aims to expand its reach, ensuring that no child begins their school day hungry.`,
      message:
        'Thank you for supporting the Breakfast School Program! Your generosity helps provide nutritious meals to orphans and children in need, giving them the energy and opportunity to succeed in school.',
      url: 'penangorphanage.org/breakfast-school',
      cta: 'Learn more',
      tag: 'BREAKFAST',
      endedAt: threeMonth,
      target: 60000000,
      charityId: ORPHANAGE.id,
    },
  });
  const AIRMY = await prisma.merchant.create({
    data: {
      name: 'AirMalaysia',
      slug: 'airmalaysia',
      summary:
        'AirMalaysia is a socially responsible airline committed to ethical operations, environmental sustainability, and community impact through charitable giving and employee volunteerism',
      about: `AirMalaysia is deeply committed to fostering positive change within the communities it serves. Through strategic partnerships and innovative programs, the airline prioritizes ethical operations, ensuring fair treatment and sustainable practices for all stakeholders. AirMalaysia actively invests in environmental conservation, implementing eco-friendly initiatives across its operations, from reducing carbon emissions to supporting reforestation projects. Furthermore, they provide extensive employee training and development, promoting a diverse and inclusive workplace that empowers individuals to thrive.
Beyond its core business, AirMalaysia is dedicated to social impact. The airline regularly donates a portion of its profits to local charities and non-profit organizations, supporting initiatives that address critical needs such as food security, education, and access to clean water. AirMalaysia also encourages its employees to volunteer their time, organizing community service projects that make a tangible difference in the lives of those less fortunate. By integrating social responsibility into its business model, AirMalaysia aims to create a lasting positive impact on both people and the planet.
AirMalaysia believes in building strong, lasting relationships with its customers and communities. The airline actively listens to feedback and engages in open dialogue to understand the needs and priorities of its stakeholders. This commitment to transparency and accountability ensures that AirMalaysia remains a trusted and valued member of the communities it serves. By consistently striving to exceed expectations and uphold its ethical principles, AirMalaysia demonstrates its unwavering dedication to making a difference.`,
      url: 'air.my/about/social-responsibility',
      tag: 'AIRMY',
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
  const AIRMYAPP = await prisma.site.create({
    data: {
      name: 'AirMalaysia App',
      tag: 'APP',
      merchantId: AIRMY.id,
    },
  });
  const AIRMY_POINT = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: AIRMYAPP.id,
    },
  });
  const AIRMY_PARTNERSHIP = await prisma.partnership.create({
    data: {
      message:
        'Thank you for supporting the Breakfast School Program! Your AirMalaysia rewards help provide nutritious morning meals to orphans and children in need, giving them the energy and opportunity to succeed in school. We appreciate your generosity and commitment to making a difference in their lives.',
      url: 'air.my/news/penang-orphanage-campaign-launch',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: BREAKFAST.id,
      merchantId: AIRMY.id,
    },
  });
  await prisma.demoJourney.create({
    data: {
      key: 'airmalaysia',
      position: 4,
      title: 'Membership points',
      description:
        'Your supporters can donate more than just money. They can donate store card points, in-game currencies, and other things of value. Here we show how airmiles can be donated',
      receipt:
        'The airmiles donation is converted to a cash equivalent by the airline, with a commitment to forward that amount to the charity. The QR code is the start of the proof of fulfilment',
      currency: Currency.MYR,
      amounts: [771],
      generationMinCount: 0,
      generationMaxCount: 230,
      partnershipId: AIRMY_PARTNERSHIP.id,
      pointId: AIRMY_POINT.id,
    },
  });

  // DEMO 5
  const OUTREACH = await prisma.charity.create({
    data: {
      name: 'Education Outreach',
      slug: 'outreach',
      summary:
        'Education Outreach provides free after-school tuition in rural areas, empowering children with educational opportunities',
      about: `Education Outreach, a beacon of educational hope, dedicates itself to illuminating the minds of children in underserved rural communities. Recognizing that access to quality education shouldn't be determined by geographical location, Education Outreach provides free, comprehensive after-school tuition.
Their mission is simple: to level the playing field. In areas where resources are scarce and educational opportunities limited, Education Outreach steps in. They establish vibrant learning hubs, transforming community centers and empty classrooms into spaces buzzing with intellectual curiosity.
Education Outreach's volunteer tutors, a mix of passionate educators, university students, and skilled professionals, bring a wealth of knowledge and enthusiasm. They offer tailored lessons in core subjects like mathematics, science, and language arts, as well as enriching extracurricular activities that foster creativity and critical thinking. Beyond academics, they act as mentors, inspiring confidence and nurturing a lifelong love of learning.
The organization's impact extends beyond test scores. They believe in fostering holistic development, empowering children to become active, engaged members of their communities. Through Education Outreach's unwavering commitment, these rural children are given the tools and support they need to build brighter futures, breaking the cycle of educational disparity, one lesson at a time.`,
      url: 'outreach.edu',
      tag: 'OUTREACH',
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
  const FUNRUN = await prisma.campaign.create({
    data: {
      name: 'Fun Run',
      slug: 'funrun',
      summary:
        'Fun Run organizes charity runs to fund free afterschool tuition in rural areas, empowering children through education',
      about: `Fun Run is a vibrant, community-driven charity campaign dedicated to bridging the educational gap in rural areas. We believe that every child deserves the opportunity to thrive, regardless of their geographical location or socioeconomic background. Our mission is to raise vital funds for free, high-quality afterschool tuition programs, empowering these young minds to reach their full potential.
We achieve this through exhilarating charity runs, bringing together individuals of all fitness levels and backgrounds to run for a cause. From scenic trails to bustling city streets, each Fun Run event is a celebration of community, health, and the transformative power of education.`,
      message:
        'Thank you for your generous donation to Fun Run! Your support directly empowers children in rural communities through free afterschool tuition, helping them rise to their full potential',
      url: 'facebook.com/funrun',
      cta: 'Learn more',
      tag: 'FUNRUN',
      target: 1000000,
      endedAt: threeMonth,
      charityId: OUTREACH.id,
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
  const CHRISFORM = await prisma.site.create({
    data: {
      name: 'Christoper Houdini',
      tag: 'FORM',
      merchantId: CHRIS.id,
    },
  });
  const CHRIS_POINT = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: CHRISFORM.id,
    },
  });
  const CHRIS_PARTNERSHIP = await prisma.partnership.create({
    data: {
      message:
        'Thank you so much for participating in the charity run! Your steps and contributions are making a real difference in providing vital educational support to rural communities. We deeply appreciate your commitment to helping bridge the educational gap',
      url: 'facebook.com/christopher-houdini?postid=123456',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: FUNRUN.id,
      merchantId: CHRIS.id,
    },
  });
  await prisma.demoJourney.create({
    data: {
      key: 'chris',
      position: 5,
      title: 'Casual fundraising',
      description:
        'Postdonate allows you to partner with community and amateur fundraisers, without risking your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He accepts donations, but is slow to forward them. No problem. Postdonate can recognise and deal with that, or any other anomaly',
      receipt:
        'Now scan the QR, and register to “Follow” this donation, to see a simple example of the Postdonate audit trail in action',
      currency: Currency.MYR,
      amounts: [2500],
      generationMinCount: 3,
      generationMaxCount: 10,
      partnershipId: CHRIS_PARTNERSHIP.id,
      pointId: CHRIS_POINT.id,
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
