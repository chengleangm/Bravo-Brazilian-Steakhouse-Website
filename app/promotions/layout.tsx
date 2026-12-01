import { pageMetadata } from '../lib/siteConfig'

export const generateMetadata = () => pageMetadata('/promotions')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
