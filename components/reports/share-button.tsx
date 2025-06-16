'use client';

import clsx from 'clsx';
import { useEffect, useState } from 'react';

export default function ShareButton({
  className,
  caption,
}: {
  className?: string;
  caption: string;
}) {
  const [shareable, setShareable] = useState(true);
  const handleShare = () => {
    navigator
      .share({
        title: 'DonAid Report',
        text: caption,
        url: window.location.href,
      })
      .catch((error) => {
        console.error('Error sharing:', error);
      });
  };
  useEffect(() => {
    // Check if the Web Share API is supported
    if (!navigator.canShare()) {
      setShareable(false); // If the browser does not support the Web Share API, do not render the button
    }
  }, []);

  return (
    <button
      className={clsx(className, !shareable && 'hidden')}
      onClick={handleShare}
      title="Print Report"
    >
      Share
    </button>
  );
}
