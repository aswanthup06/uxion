"use client";

import Image from "next/image";
import { RiArrowRightUpLine, RiBriefcase2Fill } from "react-icons/ri";
import { Button } from "../Button";
import ctaPhotoLight from "../../../../public/cta-photo-light.jpg";
import ctaPhotoDark from "../../../../public/cta-photo-dark.jpg";

// Progressive blur: each layer has its own blur strength and a mask window
// along the fade direction. Strongest blur at the text side, clearing out
// toward the photo.
const BLUR_LAYERS = [
  { blur: "backdrop-blur-[12px]", mask: "black 0%, black 10%, transparent 30%" },
  { blur: "backdrop-blur-[6px]", mask: "transparent 0%, black 10%, black 20%, transparent 40%" },
  { blur: "backdrop-blur-[3px]", mask: "transparent 10%, black 20%, black 32%, transparent 52%" },
  { blur: "backdrop-blur-[1.5px]", mask: "transparent 20%, black 32%, black 45%, transparent 65%" },
];

// Eased fade so the photo dissolves into the card background with no visible band.
const IMAGE_FADE =
  "linear-gradient(var(--dir), transparent 0%, rgba(0,0,0,.04) 8%, rgba(0,0,0,.15) 16%, rgba(0,0,0,.35) 26%, rgba(0,0,0,.6) 38%, rgba(0,0,0,.85) 52%, black 68%)";

export default function BottomCta() {
  return (
    <section className="bg-surface-base py-12 sm:py-16">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="relative overflow-hidden rounded-panel bg-surface-card shadow-card lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
          <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:py-16">
            <span className="text-2xs font-semibold uppercase tracking-[0.12em] text-brand">
              Get started
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl lg:text-4xl">
              Ready for your next move?
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-text-secondary sm:text-base">
              Browse verified design and frontend roles across India, or post an
              opening to reach talent directly.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                href="/jobs"
                prefetch={true}
                variant="primary"
                size="lg"
                className="group gap-2.5 rounded-card font-semibold"
                rightIcon={
                  <RiArrowRightUpLine
                    size={15}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                }
              >
                Explore Jobs
              </Button>

              <Button
                href="/post-job"
                prefetch={true}
                variant="secondary"
                size="lg"
                className="gap-2 rounded-card font-semibold"
                leftIcon={<RiBriefcase2Fill size={15} />}
              >
                Post a Job
              </Button>
            </div>
          </div>

          {/* --dir = fade direction: top→bottom on mobile, left→right on desktop */}
          <div className="relative min-h-[260px] [--dir:to_bottom] sm:min-h-[320px] lg:-ml-24 lg:min-h-full lg:[--dir:to_right]">
            <Image
              src={ctaPhotoLight}
              alt="Designer working happily on a laptop in a bright workspace"
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover object-center dark:hidden"
              style={{ maskImage: IMAGE_FADE, WebkitMaskImage: IMAGE_FADE }}
            />
            <Image
              src={ctaPhotoDark}
              alt="Designer working happily on a laptop in a warm evening workspace"
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="hidden object-cover object-center dark:block"
              style={{ maskImage: IMAGE_FADE, WebkitMaskImage: IMAGE_FADE }}
            />

            {/* progressive blur over the same fade zone */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {BLUR_LAYERS.map(({ blur, mask }) => (
                <div
                  key={blur}
                  className={`absolute inset-0 ${blur}`}
                  style={{
                    maskImage: `linear-gradient(var(--dir), ${mask})`,
                    WebkitMaskImage: `linear-gradient(var(--dir), ${mask})`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}