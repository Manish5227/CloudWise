import '@fontsource-variable/inter'
import './globals.css'

export const metadata = {
  title: 'CloudWise · ABES Cloud cost advisor',
  description:
    'Compare five infrastructure plans and simulate hourly scaling using fictional ABES Cloud rates.',
}
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
