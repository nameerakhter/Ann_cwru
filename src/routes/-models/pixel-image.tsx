import { useEffect, useRef } from 'react'

import { toRgb } from '@/lib/dye'

type ComponentProps = {
  /** Square image, one byte per pixel, in base64. */
  pixels: string
  color: string
  /** Puts the first row at the bottom. */
  flip: boolean
}

export function PixelImage({ pixels, color, flip }: ComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bytes = Uint8Array.from(atob(pixels), (letter) => letter.charCodeAt(0))
  const side = Math.sqrt(bytes.length)

  useEffect(function paintPixels() {
    const context = canvasRef.current?.getContext('2d')
    if (!context) return
    const image = context.createImageData(side, side)
    const dye = toRgb(color)
    bytes.forEach((value, i) => {
      const row = Math.floor(i / side)
      const target = ((flip ? side - 1 - row : row) * side + (i % side)) * 4
      const share = value / 255
      for (let channel = 0; channel < 3; channel++) {
        const dark = [9, 20, 16][channel]
        image.data[target + channel] = dark + (dye[channel] * 255 - dark) * share
      }
      image.data[target + 3] = 255
    })
    context.putImageData(image, 0, 0)
  })

  return (
    <canvas
      ref={canvasRef}
      width={side}
      height={side}
      aria-hidden
      className="block aspect-square w-full [image-rendering:pixelated]"
    />
  )
}
