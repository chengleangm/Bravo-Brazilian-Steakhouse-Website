import { pageMetadata } from '../lib/siteConfig'

export const generateMetadata = () => pageMetadata('/menu')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
