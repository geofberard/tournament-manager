import { useEffect, useState } from 'react'
import { useMediaQuery, useTheme } from '@mui/material'
import flatMap from '../../assets/charles-milde-flat.png'
import isometricMap from '../../assets/charles-milde-isometric.png'
import './CourtMap.css'

// Percentages in the original images, before rotating the flat map.
const isometricLabels = [
  { left: '28.8%', top: '70.6%' },
  { left: '45.9%', top: '63.7%' },
  { left: '62.9%', top: '56.9%' },
  { left: '79.5%', top: '50.3%' },
]
const flatLabels = ['19.7%', '39.9%', '60.1%', '80.3%'].map(left => ({ left, top: '69%' }))

export const CourtMap = ({ className }: { className?: string }) => {
  const wantsMobile = !useMediaQuery(useTheme().breakpoints.up('md'))
  const [mobile, setMobile] = useState(wantsMobile)

  // Keep the current image, rotation and labels together until the next image is ready.
  useEffect(() => {
    if (mobile === wantsMobile) return

    let cancelled = false
    const next = new Image()
    next.src = wantsMobile ? flatMap : isometricMap
    next.decode().then(() => {
      if (!cancelled) setMobile(wantsMobile)
    }).catch(() => {
      // Keep the working map if the replacement cannot be loaded.
    })

    return () => { cancelled = true }
  }, [mobile, wantsMobile])

  const labels = mobile ? flatLabels : isometricLabels

  return (
    <div
      className={['court-map', mobile && 'court-map--vertical', className].filter(Boolean).join(' ')}
      role="img"
      aria-label="Plan des terrains"
      aria-description={`Gymnase Charles Mildé. Terrains 1 à 4 de ${mobile ? 'haut en bas' : 'gauche à droite'}.`}
    >
      <div className="court-map__floor" aria-hidden="true">
        <img src={mobile ? flatMap : isometricMap} alt="" width="1774" height="887" />
        {labels.map((position, index) => (
          <span key={index} style={position}>{index + 1}</span>
        ))}
      </div>
    </div>
  )
}
