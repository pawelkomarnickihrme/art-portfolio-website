'use client'

import type { CSSProperties } from 'react'
import Image from 'next/image'
import type { Artwork } from '@/lib/artworks'
import * as Ramka from '@ramka/react/lightbox'
import { workId } from './lightbox'
import styles from './catalog.module.css'

export function ArtworkFigure({ art, index }: { art: Artwork; index: number }) {
  return (
    <figure className={styles.work}>
      <Ramka.Trigger
        itemId={workId(index)}
        aria-label={`Look closely at ${art.title || `work ${index + 1}`}`}
        className="group block w-full cursor-zoom-in"
      >
        {({ imageRef, morphRef }) => (
          <div className={styles.surface}>
            {/* The frame is what lifts off the wall, not the whole row it hangs in. */}
            <div
              ref={morphRef}
              className={styles.canvas}
              style={{
                '--work-width': art.wcm,
                '--work-ratio': art.ratio ?? art.wcm / art.hcm,
              } as CSSProperties}
            >
              <Image
                ref={imageRef}
                src={art.src || '/placeholder.svg'}
                alt={art.alt || art.title}
                fill
                sizes="(max-width: 639px) 100vw, (max-width: 1023px) 30vw, (max-width: 1599px) 22vw, 350px"
                priority={index < 4}
                className={styles.image}
              />
            </div>
          </div>
        )}
      </Ramka.Trigger>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{art.title || 'Untitled'}</span>
        <span className={styles.dimensions}>{art.wcm} × {art.hcm} cm</span>
      </figcaption>
    </figure>
  )
}
