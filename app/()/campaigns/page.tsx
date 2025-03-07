import Link from 'next/link';
import Image from 'next/image';

export default function Campaigns() {
  const featuredCampaign = {
    name: 'Miracles in Emergency',
    summary: 'Miracles ipsum dolor in amet emergency consectetur',
    slug: 'miracles',
    progress: 20,
    target: 100,
    charity: {
      name: 'Pulse Paediatric Foundation',
      slug: 'pulse',
    },
  };
  const charities = [
    { name: 'Mir', slug: 'mir', progress: 20, target: 100 },
    { name: 'Mir', slug: 'mir', progress: 20, target: 100 },
  ];
  return (
    <main>
      <h1 className="sr-only">Campaigns overview</h1>
      <section>
        <Image
          src={`/assets/campaigns/${featuredCampaign.slug}/hero.png`}
          alt=""
          width={720}
          height={240}
        />
        <div>
          <h2>Featured</h2>
          <h3>
            <Link href={`/campaigns/${featuredCampaign.slug}`}>{featuredCampaign.name}</Link>
          </h3>
          <Link href={`/charities/${featuredCampaign.charity.slug}`}>
            <Image
              src={`/assets/charities/${featuredCampaign.charity.slug}/logo.png`}
              alt=""
              width={32}
              height={32}
            />
            <span>{featuredCampaign.charity.name}</span>
          </Link>
          <p>{featuredCampaign.summary}</p>
        </div>
        <div>
          <meter value={featuredCampaign.progress} max={featuredCampaign.target}>
            {featuredCampaign.progress}
          </meter>
          <p>{`RM ${featuredCampaign.progress} collected`}</p>
          <p>{`raising RM ${featuredCampaign.target}`}</p>
        </div>
      </section>
      <section>
        <h2>Campaigns</h2>
        <ul>
          {charities.map((charity) => (
            <li key={charity.slug}>
              <h3>{charity.name}</h3>
              <figure>
                <Image src={`/assets/charities/${charity.slug}`} alt="" />
                <figcaption>{charity.slug}</figcaption>
              </figure>
              <meter value={charity.progress} max={charity.target}></meter>
              <p>{`RM ${charity.progress} collected`}</p>
              <p>{`raising RM ${charity.target}`}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
