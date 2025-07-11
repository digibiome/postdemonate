'use client';
import { useEffect, useState } from 'react';
import Share from '../graphics/share';

export default function ShareButton({
  className,
  caption,
}: {
  className?: string;
  caption: string;
}) {
  const [shareable, setShareable] = useState(false);
  useEffect(() => {
    // Check if the Web Share API is supported
    if ('share' in navigator) {
      setShareable(true); // If the browser does not support the Web Share API, do not render the button
    }
  }, []);

  return (
    shareable && (
      <button
        type="button"
        className={className}
        onClick={() =>
          navigator
            .share({
              title: 'DonAid Report',
              text: caption,
              url: window.location.href,
            })
            .catch((error) => {
              console.error('Error sharing:', error);
            })
        }
        title="Share Report"
      >
        <Share className="size-[1em]" />
        <span className="sr-only">Share</span>
      </button>
    )
  );
}
