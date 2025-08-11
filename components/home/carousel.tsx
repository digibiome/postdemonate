'use client';
// import { partners as defaultPartners } from '@/components/home/partners';
// import clsx from 'clsx';
// import { JSX, useEffect, useRef, useState } from 'react';

// export default function Carousel() {
//   const [current, setCurrent] = useState(2);
//   const [partners, setPartners] = useState([...defaultPartners]);
//   const imageRef = useRef<HTMLImageElement>(null);
//   const labelRef = useRef<HTMLLabelElement>(null);
//   const ExtraCard = () => <div className="h-[640px] w-[50vw] shrink-0"></div>;
//   type Partner = {
//     hash: string;
//     name: string;
//     type: string;
//     text: string;
//     partnershipId: number;
//     pointId: number;
//     amount: number;
//     icon: JSX.Element;
//     cta: string;
//   };
//   function centeredArray(arr: Partner[], index: number) {
//     let left = arr.slice(0, 2);
//     let right = arr.slice(3, 4);
//     switch (index) {
//       case 0:
//         console.log('case 0');
//         left = arr.slice(3, 4);
//         right = arr.slice(0, 2);
//       case 1:
//         left = arr.slice(-1);
//         right = arr.slice(0, 3);
//       case 2:
//         left = arr.slice(0, 2);
//         right = arr.slice(3, 4);
//       case 3:
//         left = arr.slice(1, 4);
//         right = arr.slice(0);
//       case 4:
//         left = arr.slice(2, 4);
//         right = arr.slice(0, 1);
//       default:
//         return [...left, ...right];
//     }
//   }
//   useEffect(() => {
//     console.log(current);
//     console.dir(partners);
//     const currentImage = imageRef.current;
//     const currentLabel = labelRef.current;
//     // if (currentImage) {
//     //   currentImage.scrollIntoView({
//     //     behavior: 'smooth',
//     //     block: 'nearest',
//     //     inline: 'center',
//     //   });
//     // }
//     // centeredArray(current);
//     // setPartners(centeredArray(partners, current));
//     if (currentLabel) {
//       currentLabel.scrollIntoView({
//         behavior: 'smooth',
//         block: 'nearest',
//         inline: 'center',
//       });
//     }
//   }, [current]);
//   return (
//     <div className="grid grid-cols-1 grid-rows-[auto_1fr] overflow-x-hidden">
//       <div className="flex w-full max-w-full items-baseline gap-x-2 overflow-x-auto px-4 py-4 contain-inline-size">
//         {partners.map((partner, index) => (
//           <label
//             className="inline-flex shrink-0"
//             key={partner.hash}
//             ref={index === current ? labelRef : null}
//           >
//             <input
//               checked={index === current}
//               onChange={() => setCurrent(index)}
//               className="peer sr-only"
//               type="radio"
//               name="sites"
//             />
//             <span
//               className={clsx(
//                 'inline-block rounded border border-stone-300 px-1.5 py-1',
//                 'peer-checked:border-stone-400 peer-checked:px-2 peer-checked:py-1.5 peer-checked:font-medium',
//               )}
//             >
//               {partner.type}
//             </span>
//           </label>
//         ))}
//       </div>
//       {/* <div className="flex w-full max-w-full overflow-x-hidden contain-inline-size">
//         <ExtraCard />
//         {partners.map((partner, index) => (
//           <Image
//             ref={index === current ? imageRef : null}
//             key={partner.hash}
//             src={`/assets/donaid/${partner.hash}-start.jpg`}
//             alt={partner.name}
//             width={240}
//             height={640}
//             className={clsx(
//               'h-[640px] w-[240px] shrink-0 object-cover transition-opacity duration-300',
//               [index === current ? 'opacity-100' : 'opacity-50'],
//             )}
//           />
//         ))}
//         <ExtraCard />
//       </div> */}
//       <div className="grid grid-cols-1 grid-rows-1 [&>*]:col-[1] [&>*]:row-[1]">
//         {partners.map((partner, index) => (
//           <p
//             className={clsx('px-4', [index === current ? 'visible' : 'invisible'])}
//             key={partner.hash}
//           >
//             {partner.text}
//           </p>
//         ))}
//       </div>
//     </div>
//   );
// }
export default function Carousel() {
  return null;
}
