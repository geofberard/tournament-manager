export const adminCourtLayout = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr) auto 64px 20px',
    md: 'minmax(0, 1fr) 64px repeat(2, minmax(0, 3fr)) 72px 20px',
    lg: 'minmax(0, 1fr) 88px repeat(2, minmax(0, 2fr)) 80px 20px',
  },
  alignItems: 'center',
  columnGap: { xs: 1, md: 1.5, lg: 2 },
  rowGap: 0.5,
  px: { xs: 1.5, md: 2 },
  py: 1.25,
}
