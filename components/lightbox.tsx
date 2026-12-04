'use client'

import { useRef, useState } from 'react'
import { useLightboxContext } from '@ramka/react'
import * as Ramka from '@ramka/react/lightbox'
import type { LightboxZoomRef } from '@ramka/react/lightbox'
import type { Artwork } from '@/lib/artworks'

/**
 * A work's key in the lightbox. Artworks carry no id of their own and the same
 * photograph may hang twice, so its place on the wall is what identifies it.
 */
export const workId = (index: number) => String(index)

export function Lightbox({
  artworks,
  children,
}: {
  artworks: Artwork[]
  children: React.ReactNode
}) {
  return (
    // The wall's copy of a work is the same photograph, already decoded, so
    // there is nothing to wait for before the work lifts off the wall.
    // "relaxed" is ramka's gentlest motion: a soft start and a long settle, so a
    // work goes back to the wall quietly instead of snapping there.
    <Ramka.Root loop awaitImageDecode={false} viewTransition="relaxed">
      {children}
      <Viewer artworks={artworks} />
    </Ramka.Root>
  )
}

function Viewer({ artworks }: { artworks: Artwork[] }) {
  const { activeIndex, setOpen } = useLightboxContext()
  const art = artworks[activeIndex]

  const zoomRef = useRef<LightboxZoomRef>(null)
  // Remembered with the work it belongs to, so a different work reads as fitted.
  const [zoom, setZoom] = useState({ index: -1, scale: 1 })
  const scale = zoom.index === activeIndex ? zoom.scale : 1
  const zoomed = scale > 1.001

  // A click on the wall beside the work puts it back. Where the press began is
  // kept so the end of a pan or a pull is not mistaken for one.
  const press = useRef<{ x: number; y: number } | null>(null)
  const onWall = (target: EventTarget) => !(target as Element).closest('img, button')

  const chrome = 'text-[0.9375rem] leading-none text-muted-foreground hover:text-foreground'

  return (
    <Ramka.Portal>
      <Ramka.Backdrop className="lb-backdrop fixed inset-0 z-50 bg-background" />
      <Ramka.Content
        aria-label={art?.title || 'Work'}
        className="lb-content fixed inset-0 z-50 flex flex-col text-foreground outline-none"
        /* Captured, so ramka's own gestures cannot swallow the press first. */
        onPointerDownCapture={(e) => {
          press.current = onWall(e.target) ? { x: e.clientX, y: e.clientY } : null
        }}
        onClickCapture={(e) => {
          const from = press.current
          press.current = null
          if (from && onWall(e.target) && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) {
            setOpen(false, { focusVisible: false })
          }
        }}
      >
        {/* The stage is the box a zoomed work pans within, so its edges stay
            reachable instead of sliding under the title and the counter. Those
            two bands hang off it rather than sitting beside it: ramka only
            answers arrow and zoom keys while focus is inside the stage, and
            they have to keep working after a click on ← or →. */}
        <Ramka.Stage className="relative mb-16 mt-[5.5rem] flex min-h-0 flex-1 flex-col">
          <div className="absolute inset-x-0 bottom-full flex items-start justify-between gap-6 px-6 py-5 md:px-10">
            <div className="min-w-0">
              <span className="block truncate text-[1rem] font-medium leading-snug">{art?.title}</span>
              {art && (
                <span className="measure mt-0.5 block text-[0.9375rem] text-muted-foreground">
                  {art.wcm} × {art.hcm} cm
                </span>
              )}
            </div>
            <Ramka.Close className={`shrink-0 pt-1 ${chrome}`}>Close</Ramka.Close>
          </div>

          <Ramka.Slides
            aria-label="Works"
            aria-roledescription="carousel"
            className="lb-slides min-h-0 flex-1"
          >
            {artworks.map((work, i) => {
              const ratio = work.ratio ?? work.wcm / work.hcm
              const height = Math.round(1000 / ratio)

              return (
                <Ramka.Slide
                  key={workId(i)}
                  className="box-border h-full min-w-full flex-[0_0_100%] p-6 md:p-10"
                >
                  <Ramka.Item
                    index={i}
                    itemId={workId(i)}
                    aria-roledescription="slide"
                    aria-label={`${i + 1} of ${artworks.length}`}
                  >
                    <Ramka.Zoom
                      ref={i === activeIndex ? zoomRef : undefined}
                      maxZoom={6}
                      scrollToZoom
                      onZoomChange={(next) => setZoom({ index: i, scale: next })}
                    >
                      <Ramka.Media width={1000} height={height}>
                        <img
                          src={work.full ?? work.src}
                          alt={work.alt}
                          width={1000}
                          height={height}
                          loading="eager"
                          draggable={false}
                          /* object-contain, like the wall: the whole photograph, never a crop. */
                          className="select-none object-contain ring-1 ring-inset ring-[var(--canvas-edge)]"
                        />
                      </Ramka.Media>
                    </Ramka.Zoom>
                  </Ramka.Item>
                </Ramka.Slide>
              )
            })}
          </Ramka.Slides>

          <div className="absolute inset-x-0 top-full flex items-center justify-between gap-6 px-6 py-5 md:px-10">
            <div className="flex items-center gap-5">
              <Ramka.Previous aria-label="Previous work" className={chrome}>
                ←
              </Ramka.Previous>
              <Ramka.Counter className="measure text-[0.9375rem] text-muted-foreground">
                {({ current, total }) =>
                  `${String(current).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
                }
              </Ramka.Counter>
              <Ramka.Next aria-label="Next work" className={chrome}>
                →
              </Ramka.Next>
            </div>

            <div className="flex items-center gap-5">
              <span className="measure text-[0.9375rem] text-muted-foreground">
                {/* The whole site is drawn in centimetres, so the zoom reads in them too. */}
                {zoomed && art
                  ? `Detail · ${Math.max(1, Math.round(art.wcm / scale))} cm across`
                  : 'Double-click to zoom'}
              </span>
              {zoomed && (
                <button type="button" onClick={() => zoomRef.current?.reset()} className={chrome}>
                  Fit
                </button>
              )}
            </div>
          </div>
        </Ramka.Stage>
      </Ramka.Content>
    </Ramka.Portal>
  )
}
