// export default function HowSection() {
//   const lists = [
//     {
//       hash: 'step-1',
//       number: 1,
//       name: 'Donate',
//       selectedClass: 'group-has-[#step-1:checked]:visible',
//       desc: 'Choose a Merchant site of your interest to start. Donations are simulated and thus you’re free to experiment with them as often as you like.',
//     },
//     {
//       hash: 'step-2',
//       number: 2,
//       name: 'Receipt',
//       selectedClass: 'group-has-[#step-2:checked]:visible',
//       desc: 'You may scan the QR code produced on the receipt to track your donation. You can also print, download or just click the link on the receipt to start tracking.',
//     },
//     {
//       hash: 'step-3',
//       number: 3,
//       name: 'Tracking',
//       selectedClass: 'group-has-[#step-3:checked]:visible',
//       desc: 'You’ll see confirmation of your donation: and its progress and delivery status. You can check back as often as you like. The tracking reference is unique to each small donation and consequently a granular audit trail.',
//     },
//     {
//       hash: 'step-4',
//       number: 4,
//       name: 'Notification',
//       selectedClass: 'group-has-[#step-4:checked]:visible',
//       desc: 'Conveniently, you can ask the system to send you updates of notifications.',
//     },
//   ];
//   return (
//     <section className="group">
//       <h2 className="px-4 pb-4 pt-8 text-3xl font-medium">
//         How to use <br />
//         DonAid Playground
//       </h2>
//       <fieldset className="flex min-w-0 gap-1 overflow-x-auto px-4">
//         {lists.map(({ hash, number, name }, index) => (
//           <label
//             key={hash}
//             className="inline-grid grid-cols-[auto_1fr] whitespace-nowrap rounded-md border border-stone-400 bg-stone-300 p-1 has-[input:checked]:bg-stone-50"
//           >
//             <input
//               className="peer sr-only"
//               type="radio"
//               name="menu"
//               id={hash}
//               defaultChecked={index === 0}
//             />
//             <span className="aspect-square rounded text-center peer-checked:bg-blue-700 peer-checked:text-blue-50">
//               {number}
//             </span>
//             <span className="mx-1 hidden peer-checked:inline">{name}</span>
//           </label>
//         ))}
//       </fieldset>
//       <ul className="grid *:col-[1] *:row-[1]">
//         {lists.map(({ hash, name, desc, selectedClass }) => (
//           <li
//             key={hash}
//             className={`invisible grid grid-rows-[auto_1fr] gap-2 px-4 pb-4 pt-2 ${selectedClass}`}
//           >
//             <h3 className="sr-only">{name}</h3>
//             <img src="https://placehold.co/360x240" alt="" />
//             <p>{desc}</p>
//             <a
//               href="#merchant-sites"
//               className="inline-flex justify-self-start rounded-md bg-blue-600 px-3 py-1 text-blue-100"
//             >
//               Choose a Merchant
//             </a>
//           </li>
//         ))}
//       </ul>
//     </section>
//   );
// }
