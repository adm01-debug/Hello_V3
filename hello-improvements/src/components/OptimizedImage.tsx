import { useState, useEffect } from 'react'

interface OptimizedImageProps {
  src: string
  alt: string
  width?: number
  height?: number
  lazy?: boolean
  placeholder?: string
}

export function OptimizedImage({
  src,
  alt,
  width,
  height,
  lazy = true,
  placeholder = 'data:image/svg+xml,...'
}: OptimizedImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [imageSrc, setImageSrc] = useState(placeholder)

  useEffect(() => {
    if (lazy) {
      const img = new Image()
      img.src = src
      img.onload = () => {
        setImageSrc(src)
        setLoaded(true)
      }
    } else {
      setImageSrc(src)
      setLoaded(true)
    }
  }, [src, lazy])

  return (
    <img
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      loading={lazy ? 'lazy' : 'eager'}
      className={loaded ? 'loaded' : 'loading'}
    />
  )
}
