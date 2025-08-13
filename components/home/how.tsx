import Image from 'next/image';
export default function How() {
  const lists = [
    {
      hash: 'step-1',
      number: 1,
      name: 'Donate',
      selectedClass: 'group-has-[#step-1:checked]:visible',
      desc: 'The client completes their transaction, they are presented with a receipt that includes their unique donation receipt and tracking reference.',
    },
    {
      hash: 'step-2',
      number: 2,
      name: 'Receipt',
      selectedClass: 'group-has-[#step-2:checked]:visible',
      desc: 'Scanning the QR code, or clicking the embedded link, brings them directly to the tracking page.',
    },
    {
      hash: 'step-3',
      number: 3,
      name: 'Tracking',
      selectedClass: 'group-has-[#step-3:checked]:visible',
      desc: 'There, they can learn more about your charity: or about your corporate partners’ CSR initiatives.',
    },
    {
      hash: 'step-4',
      number: 4,
      name: 'Notification',
      selectedClass: 'group-has-[#step-4:checked]:visible',
      desc: 'And they can also register to receive proof of delivery, and any follow up messages you want to share with them.',
    },
  ];
  return (
    <section
      className="group grid grid-cols-1 grid-rows-[auto_1fr] gap-y-2 px-4 py-6 text-center"
      id="how"
    >
      <h2 className="text-2xl leading-[1.15] font-medium tracking-[-0.04em]">How it works</h2>
      <ul className="grid py-2 *:col-[1] *:row-[1]">
        {lists.map(({ hash, name, desc, selectedClass }) => (
          <li key={hash} className={`invisible grid grid-rows-[auto_1fr] gap-2 ${selectedClass}`}>
            <h3 className="sr-only">{name}</h3>
            <img
              className="h-auto w-full"
              src="https://placehold.co/360x240"
              alt=""
              width={360}
              height={240}
            />
            <p className="max-w-[42ch]">{desc}</p>
          </li>
        ))}
      </ul>
      <fieldset className="flex min-w-0 justify-center-safe gap-1 overflow-x-auto">
        {lists.map(({ hash, number, name }, index) => (
          <label
            key={hash}
            className="grid grid-flow-col rounded-md border border-stone-300 p-2 whitespace-nowrap has-[input:checked]:bg-stone-100"
          >
            <input
              className="peer sr-only"
              type="radio"
              name="menu"
              id={hash}
              defaultChecked={index === 0}
            />
            <span className="min-w-[1lh] rounded text-center peer-checked:bg-blue-600 peer-checked:text-blue-50">
              {number}
            </span>
            <span className="hidden ps-1.5 pe-1 font-medium peer-checked:inline">{name}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}
